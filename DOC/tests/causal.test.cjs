"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const script = join(__dirname, "../docs/javascripts/causal.js");
const { facts, mix, standardize, worlds, createScene } = require(script);

test("the reversal uses the same 50 players in each filter", () => {
  assert.deepEqual(
    facts.map((f) => [f.easy, f.hint, f.n, f.y]),
    [
      [true, true, 5, 4],
      [true, false, 20, 12],
      [false, true, 20, 8],
      [false, false, 5, 1],
    ],
  );
  assert.deepEqual(
    [0, 1, 2].map((i) => mix(i).rows.map((d) => [d.y, d.n, d.rate])),
    [
      [
        [12, 25, 48],
        [13, 25, 52],
      ],
      [
        [4, 5, 80],
        [12, 20, 60],
      ],
      [
        [8, 20, 40],
        [1, 5, 20],
      ],
    ],
  );
  assert.deepEqual(
    [0, 1, 2].map((i) => mix(i).delta),
    [-4, 20, 20],
  );
  for (const zh of [true, false]) {
    const html = createScene("mix", zh).html;
    const groups = Array.from(html.matchAll(/<div class="cs-people">(.*?)<\/div>/g), (m) => m[1]);
    assert.equal(groups.length, 2);
    for (const [i, grid] of groups.entries()) {
      const marks = Array.from(grid.matchAll(/class="cs-(a|b) cs-(won|open)"/g), (m) => [m[1], m[2]]);
      assert.equal(marks.length, 25);
      for (const [key, j] of [
        ["a", 0],
        ["b", 2],
      ]) {
        const cells = marks.filter((m) => m[0] === key),
          d = facts[i + j];
        assert.equal(cells.length, d.n);
        assert.equal(cells.filter((x) => x[1] === "won").length, d.y);
      }
    }
  }
});

test("each adjustment moves one of twenty columns in each grid", () => {
  const chart = createScene("standardize", false);
  assert.equal(chart.steps, 7);
  const heights = Array.from(chart.html.matchAll(/height:(\d+)%/g), (m) => Number(m[1]));
  assert.deepEqual(heights, [80, 40, 60, 20]);
  for (let s = 0; s < chart.steps; s++) {
    const { rows, delta } = standardize(s);
    const { vars, values } = chart.frame(s);
    const leftColumns = 4 + s;
    const rightColumns = 16 - s;
    // Independent cell counts, counting rows instead of multiplying rates.
    for (const [j, easy, filledEasy, filledHard] of [
      [0, leftColumns, 4, 2],
      [1, rightColumns, 3, 1],
    ]) {
      const row = rows[j];
      assert.equal(row.q, 5 * easy);
      assert.equal(row.left, easy * filledEasy);
      assert.equal(row.right, (20 - easy) * filledHard);
      assert.equal(row.rate, row.left + row.right);
      assert.equal(vars["q" + j], row.q + "%");
      assert.equal(values["a" + j], row.left);
      assert.equal(values["b" + j], row.right);
      assert.equal(values["rate" + j], row.rate + "%");
    }
    assert.equal(delta, -4 + 4 * s);
    assert.equal(rows[0].rate === rows[1].rate, s === 1);
    assert.equal(rows[0].q === rows[1].q, s === 6);
  }
  // Regardless of the shared target, the within-stratum effects agree.
  for (let k = 0; k <= 100; k++) {
    const one = 80 * k + 40 * (100 - k),
      zero = 60 * k + 20 * (100 - k);
    assert.equal((one - zero) / 100, 20);
  }
});

test("all worlds preserve every person's observed result and can be paired exactly", () => {
  const expected = [
    [null, null],
    [30, 20],
    [25, 25],
    [20, 30],
    [12, 38],
    [37, 13],
  ];
  for (const [s, target] of expected.entries()) {
    const { rows, counts, delta } = worlds(s);
    assert.deepEqual(counts, target);
    assert.equal(delta, [null, 20, 0, -20, -52, 48][s]);
    let helped = 0,
      harmed = 0;
    const observed = [];
    for (const [i, pair] of rows.entries()) {
      const f = facts[i];
      const actual = f.hint ? 0 : 1;
      assert.equal(pair[actual], f.y);
      if (s === 0) {
        assert.equal(pair[1 - actual], null);
        continue;
      }
      const people = Array.from({ length: f.n }, (_, j) => pair.map((count) => Number(j < count)));
      assert.deepEqual(
        [0, 1].map((j) => people.filter((row) => row[j]).length),
        pair,
      );
      observed.push(...people.map((row) => row[actual]));
      helped += people.filter(([a, b]) => a > b).length;
      harmed += people.filter(([a, b]) => a < b).length;
      if (s === 1) {
        const opposite = facts[i % 2 ? i - 1 : i + 1];
        assert.equal(pair[1 - actual] * opposite.n, opposite.y * f.n);
      }
    }
    if (!s) continue;
    assert.deepEqual(
      observed,
      facts.flatMap((f) => Array.from({ length: f.n }, (_, j) => Number(j < f.y))),
    );
    assert.equal(2 * (helped - harmed), delta);
    if ([1, 2, 5].includes(s)) assert.equal(harmed, 0);
    if ([2, 3, 4].includes(s)) assert.equal(helped, 0);
  }
});

test("one slider tick changes only one counterfactual by exactly two points", () => {
  const chart = createScene("worlds", false);
  for (let s = 1; s < 6; s++) {
    const base = worlds(s);
    for (let n = 0; n <= 20; n++) {
      const edited = worlds(s, n);
      const change = n - base.rows[1][0];
      assert.equal(edited.delta, base.delta + 2 * change);
      assert.equal(edited.counts[1], base.counts[1]);
      assert.equal(edited.rows[1][0], n);
      for (const i of [0, 2, 3]) assert.deepEqual(edited.rows[i], base.rows[i]);
      const f = chart.frame(s, n);
      assert.equal(f.edited, change !== 0);
      assert.equal(f.guess, n);
      assert.equal(f.values.c10, n + "/20");
      assert.equal(f.vars.w10, n * 5 + "%");
      assert.deepEqual(worlds(s), base);
    }
  }
  assert.equal(worlds(1, 6).delta, 0);
  assert.equal(worlds(1, 5).delta, -2);
});

test("exhaustive finite bounds, no-harm and both sensitivity exercises", () => {
  const sets = [new Set(), new Set(), new Set(), new Set()];
  const baseline = [3, 16, 4, 2];
  let combinations = 0;
  for (let a = 0; a <= 5; a++)
    for (let b = 0; b <= 20; b++)
      for (let c = 0; c <= 20; c++)
        for (let d = 0; d <= 5; d++) {
          combinations++;
          const u = b + d,
            v = a + c;
          const tau = 2 * (u - v - 1);
          const dev = Math.max(...[a, b, c, d].map((n, i) => (100 * Math.abs(n - baseline[i])) / facts[i].n));
          sets[0].add(tau);
          if (dev <= 20) sets[1].add(tau);
          if (dev <= 40) sets[2].add(tau);
          if (a <= 4 && b >= 12 && c <= 8 && d >= 1) sets[3].add(tau);
        }
  assert.equal(combinations, 15876);
  assert.deepEqual(
    sets.map((s) => [Math.min(...s), Math.max(...s), s.size]),
    [
      [-52, 48, 51],
      [0, 40, 21],
      [-20, 44, 33],
      [0, 48, 25],
    ],
  );
  assert.equal(Math.min(...sets[0]), worlds(4).delta);
  assert.equal(Math.max(...sets[0]), worlds(5).delta);
});

test("the score correction has the intended expected value and a concrete failure", () => {
  const score = (m, p) =>
    Array.from({ length: 25 }, (_, i) => m + (i < 5 ? (Number(i < 4) - m) / p : 0)).reduce((a, b) => a + b, 0) /
    25;
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12);
  close(score(0.5, 0.2), 0.8);
  close(score(0.5, 0.4), 0.65);
  close(score(0.8, 0.4), 0.8);
  for (const m of [0, 0.5, 0.8, 1])
    for (const p of [0.1, 0.2, 0.4, 0.5, 1]) close(score(m, p) - 0.8, (1 - 0.2 / p) * (m - 0.8));
  const prob = (o) => o / (1 + o);
  close(prob(0.25 / 2), 1 / 9);
  close(prob(0.25 * 2), 1 / 3);
});

const keys = ["mix", "standardize", "worlds"];
test("bilingual fields, cell fractions and the effect marker stay in bounds", () => {
  for (const key of keys) {
    for (const zh of [true, false]) {
      const scene = createScene(key, zh);
      const tags = Array.from(scene.html.matchAll(/data-cs-value="(\w+)"/g), (m) => m[1]);
      assert.equal(new Set(tags).size, tags.length);
      for (let s = 0; s < scene.steps; s++) {
        const { values, vars, summary } = scene.frame(s);
        assert.deepEqual(Object.keys(values).sort(), tags.slice().sort());
        assert.doesNotMatch(summary, /undefined|NaN|Infinity|null/);
        assert.ok(summary.includes(values.gap));
        for (const v of Object.values(vars)) {
          assert.ok(v.endsWith("%"));
          assert.ok(parseFloat(v) >= 0 && parseFloat(v) <= 100);
        }
        if (key !== "worlds") continue;
        assert.equal(vars.zero, "52%");
        assert.equal(vars.marker, [52, 72, 52, 32, 0, 100][s] + "%");
        const state = worlds(s);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const n = state.rows[i][j],
              size = facts[i].n;
            assert.equal(values["c" + i + j], (n ?? "?") + "/" + size);
            assert.equal(vars["w" + i + j], (100 * (n ?? 0)) / size + "%");
          }
      }
    }
  }
});

// Geometry check for the compact grid. Rate numbers are below the boards.
// Only small integer counts are placed directly in the colored areas.
test("at 265px the 5x5 marks and the smallest 20% areas can hold their contents", () => {
  for (const rem of [16, 18, 20]) {
    const inner = 265 - 2 - 0.9 * rem;
    const grid = (0.95 * inner) / 2;
    const mark = (grid - 4 * 0.04 * grid) / 5;
    assert.ok(mark >= 18);
    const h = 5.5 * rem;
    const counts = createScene("standardize", false);
    for (let i = 0; i < counts.steps; i++) {
      const { rows } = standardize(i);
      for (const row of rows) {
        for (const [width, count] of [
          [row.q, row.left],
          [100 - row.q, row.right],
        ]) {
          const minWidth = String(count).length * 0.77 * rem;
          const minHeight = 1.15 * 0.77 * rem;
          assert.ok((inner * width) / 100 - 2 > minWidth);
          assert.ok((h * count) / width > minHeight);
        }
      }
    }
    const column = (inner - 0.54 * rem) / 3.18;
    assert.ok(column > 3 * rem);
  }
});

// A small DOM double exercises the real event handlers, including teardown
// after navigation. Manual changes stay paused even when a tab is restored.
function player(key, zh, reduced, paused) {
  const listeners = {},
    fields = new Map(),
    picks = [];
  let init,
    notify,
    timer,
    disconnected = false;
  function control() {
    return {
      dataset: {},
      setAttribute(k, v) {
        this[k] = v;
      },
    };
  }
  const el = (selector) => {
    if (selector === "input" && key !== "standardize") return null;
    if (!fields.has(selector)) fields.set(selector, control());
    return fields.get(selector);
  };
  const root = {
    ...control(),
    dataset: { causal: key },
    style: {
      setProperty(k, v) {
        this[k] = v;
      },
    },
    querySelector: el,
    querySelectorAll(selector) {
      if (selector === "[data-cs-pick]") {
        for (const m of this.innerHTML.matchAll(/data-cs-pick="(\d+)"/g)) picks.push(el("pick" + m[1]));
        return picks;
      }
      assert.equal(selector, "[data-cs-value]");
      return Array.from(this.innerHTML.matchAll(/data-cs-value="(\w+)"/g), (m) => {
        const x = el("field" + m[1]);
        x.dataset.csValue = m[1];
        return x;
      });
    },
  };
  const events = {
    addEventListener(name, fn) {
      listeners[name] = fn;
    },
    removeEventListener(name, fn) {
      assert.equal(fn, listeners[name]);
      delete listeners[name];
    },
  };
  const document = {
    ...events,
    hidden: false,
    documentElement: { lang: zh ? "zh-CN" : "en" },
    querySelectorAll: () => [root],
  };
  vm.runInNewContext(readFileSync(script, "utf8"), {
    document,
    document$: {
      subscribe(fn) {
        init = fn;
      },
    },
    EasyMotion: { paused },
    matchMedia: () => ({ ...events, matches: reduced }),
    setTimeout(fn) {
      assert.equal(timer, undefined);
      timer = fn;
      return 7;
    },
    clearTimeout() {
      timer = undefined;
    },
    IntersectionObserver: class {
      constructor(cb) {
        notify = cb;
      }
      observe(r) {
        assert.equal(r, root);
      }
      disconnect() {
        disconnected = true;
      }
    },
  });
  init();
  const seen = (visible) => notify([{ isIntersecting: visible }]);
  const play = el("[data-cs-play]");
  const on = () => play.dataset.playing === "true";
  const current = () => +root.dataset.csStep;
  assert.equal(on(), !reduced && !paused);
  assert.equal(timer, undefined);
  seen(true);
  if (reduced || paused) {
    assert.equal(timer, undefined);
    play.onclick();
  }
  assert.equal(typeof timer, "function");
  timer();
  assert.equal(current(), 1);
  seen(false);
  assert.equal(timer, undefined);
  seen(true);
  document.hidden = true;
  listeners.visibilitychange();
  assert.equal(timer, undefined);
  document.hidden = false;
  listeners.visibilitychange();
  assert.equal(typeof timer, "function");
  if (key === "standardize") {
    const slider = el("input");
    slider.onfocus();
    assert.equal(timer, undefined);
    slider.value = 6;
    slider.oninput();
    assert.equal(current(), 6);
    assert.equal(el("fieldgap").textContent, "+20 pp");
    assert.match(slider["aria-valuetext"], /50%/);
  } else {
    if (key === "worlds") {
      const slider = el("[data-cs-guess]");
      picks[0].onclick();
      assert.equal(slider.disabled, true);
      picks[1].onclick();
      assert.equal(slider.disabled, false);
      assert.equal(slider.value, 16);
      slider.value = "6";
      slider.oninput();
      assert.equal(el("fieldgap").textContent, "0 pp");
      assert.equal(picks[1]["aria-pressed"], "false");
      assert.equal(slider["aria-valuetext"], "6/20");
      slider.value = 5;
      slider.oninput();
      assert.equal(el("fieldgap").textContent, "−2 pp");
      picks[1].onclick();
      assert.equal(slider.value, 16);
      assert.equal(el("fieldgap").textContent, "+20 pp");
    }
    picks[2].onclick();
    assert.equal(current(), 2);
    assert.equal(picks[2]["aria-pressed"], "true");
  }
  assert.equal(on(), false);
  assert.equal(el(".cs-readout")["aria-live"], "polite");
  seen(false);
  seen(true);
  assert.equal(timer, undefined);
  el("[data-cs-reset]").onclick();
  assert.equal(current(), 0);
  el("[data-cs-back]").onclick();
  assert.equal(current(), createScene(key, zh).steps - 1);
  el("[data-cs-next]").onclick();
  assert.equal(current(), 0);
  play.onclick();
  assert.equal(on(), true);
  assert.equal(el(".cs-readout")["aria-live"], "off");
  listeners.change();
  assert.equal(timer, undefined);
  assert.equal(play.dataset.playing, "false");
  play.onclick();
  play.onclick();
  assert.equal(timer, undefined);
  play.onclick();
  document.querySelectorAll = () => [];
  init();
  seen(true);
  assert.equal(timer, undefined);
  assert.equal(disconnected, true);
  assert.deepEqual(listeners, {});
}
test("manual controls, global pause, reduced motion, offscreen and page changes", () => {
  for (const key of keys)
    for (const zh of [false, true])
      for (const [reduce, pause] of [
        [false, false],
        [true, false],
        [false, true],
        [true, true],
      ])
        player(key, zh, reduce, pause);
});
