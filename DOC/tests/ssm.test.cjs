"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const source = "../docs/javascripts/ssm.js";
const { tapes, kinds, initial, end, transition, apply, join, trace, kernel, blocks, render, layout } = require(
  source
);
const languages = [(cn) => cn, (_, en) => en];
const states = function* (kind) {
  for (let tick = 1; tick <= end[kind]; tick++)
    for (const mode of [0, 1, 2])
      for (const v of kind === "kernel" ? [0, 1] : [0, 4]) {
        if (kind === "tape") yield { tick, pattern: mode, start: v };
        else if (kind === "kernel") yield { tick, pattern: mode, skip: v };
        else yield { tick, mode, start: v };
      }
};
// Direct averaging at beats marked present. The mask stays fixed even
// when a unit pulse replaces the original numbers at the input.
function run(x, blank, h = 0) {
  return x.map((v, j) => {
    if (!blank[j]) h = (h + v) / 2;
    return h;
  });
}
test("a blank is a separate signal and the order of actual commands matters", () => {
  assert.deepEqual(tapes, [
    [8, null, 2, 0],
    [8, 0, 2, 0],
    [8, 2, null, 0],
  ]);
  assert.deepEqual(transition(null, true), [1, 0]);
  assert.deepEqual(transition(0, true), [0.5, 0]);
  assert.deepEqual(trace(tapes[0], false).states, [0, 4, 2, 2, 1]);
  assert.deepEqual(trace(tapes[0], true).states, [0, 4, 4, 3, 1.5]);
  assert.deepEqual(trace(tapes[2], false).states, [0, 4, 3, 1.5, 0.75]);
  assert.deepEqual(trace(tapes[2], true).states, [0, 4, 3, 3, 1.5]);
  assert.equal(trace([8, 0], true).states.at(-1), trace([0, 4], true).states.at(-1));
  assert.equal(trace([5], true, 1.5).states.at(-1), 3.25);
  assert.equal((0.999 ** 1000).toFixed(4), "0.3677");
});
test("all 16 blank patterns agree with direct evaluation, isolated pulses and the compressed sequence", () => {
  for (let mask = 0; mask < 16; mask++)
    for (const skip of [0, 1]) {
      const tape = [8, 2, -6, 4].map((x, i) => (mask & (1 << i) ? null : x));
      const blank = tape.map((x) => Boolean(skip && x === null)),
        x = tape.map((n) => n ?? 0);
      const { K, out, parts, rates } = kernel(tape, skip);
      assert.deepEqual(out, run(x, blank));
      for (let j = 0; j < 4; j++) {
        const unit = x.map((_, i) => Number(i === j));
        assert.deepEqual(
          K.map((row) => row[j]),
          run(unit, blank)
        );
        assert.deepEqual(
          parts.map((row) => row[j] + 0),
          run(
            unit.map((u) => u * x[j]),
            blank
          )
        );
        if (!skip) for (let t = 0; t < 4; t++) assert.equal(K[t][j], t < j ? 0 : 0.5 ** (t - j + 1));
      }
      for (const start of [0, 4]) {
        const actual = trace(tape, skip, start).states.slice(1);
        assert.deepEqual(actual, run(x, blank, start));
        assert.deepEqual(
          actual,
          out.map((v, i) => v + rates.slice(0, i + 1).reduce((s, n) => s * n, start))
        );
        const kept = x.filter((_, j) => !blank[j]);
        assert.deepEqual(
          actual.filter((_, j) => !blank[j]),
          run(kept, [], start)
        );
      }
    }
});
test("same lag has unequal weights and doubling real commands still doubles the output", () => {
  const { K } = kernel(tapes[0], true);
  assert.equal(K[1][0], 0.5);
  assert.equal(K[3][2], 0.25);
  assert.deepEqual(
    K.map((row) => row[1]),
    [0, 0, 0, 0]
  );
  assert.equal(kernel([16, null, 4, 0], true).out[3], 3);
});
test("ordered composition is associative and each chunk needs the state entering it", () => {
  const cards = [
    [0.5, 4],
    [1, 0],
    [0.5, 1],
    [0.5, 0],
    [-1, 2],
    [0, 0.5],
  ];
  for (const a of cards)
    for (const b of cards)
      for (const c of cards) {
        assert.deepEqual(join(join(a, b), c), join(a, join(b, c)));
        for (const z of [-1, 0, 4]) assert.equal(apply(join(a, b), z), apply(b, apply(a, z)));
      }
  assert.deepEqual(blocks(0, 0).total, [0.125, 1.5]);
  assert.deepEqual(blocks(2, 0).total, [0.125, 4.25]);
  for (const start of [0, 4])
    for (const mode of [0, 1, 2]) {
      const { values, reference, boundary, carry, total, chunks } = blocks(mode, start);
      const left = [8, null],
        right = [2, 0];
      const [a, b] = mode === 2 ? [right, left] : [left, right];
      const calc = (arr, z) =>
        run(
          arr.map((x) => x ?? 0),
          arr.map((x) => x === null),
          z
        );
      const first = calc(a, start),
        second = calc(b, mode === 1 ? 0 : first[1]);
      assert.equal(boundary, first[1]);
      assert.equal(carry, mode === 1 ? 0 : first[1]);
      assert.deepEqual(values, first.concat(second));
      assert.deepEqual(reference, calc([...left, ...right], start));
      assert.equal(apply(total, start), values[3]);
      for (const [i, block] of chunks.entries()) {
        const incoming = i ? carry : start;
        assert.deepEqual(
          block.local.map((t) => apply(t, incoming)),
          i ? second : first
        );
      }
    }
});

const shown = (s) => String(s);
const frac = (v) => (0 < v && v < 1 ? "1/" + 1 / v : String(v));
function geometry(art) {
  assert.doesNotMatch(art, /undefined|Infinity|NaN|(?:height|width)="-/);
  assert.match(art, /role="img" aria-label="[^"]+"/);
  const h = +art.match(/viewBox="0 0 272 (\d+)"/)[1];
  const inside = (x, y) => assert.ok(+x >= 0 && +x <= 272 && +y >= 0 && +y <= h, [x, y, h].join());
  for (const [, x, y, X, Y] of art.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(x, y);
    inside(X, Y);
  }
  for (const [, x, y, r] of art.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  const cards = [];
  for (const m of art.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)) {
    const [x, y, w, h] = m.slice(1).map(Number);
    assert(w > 0 && h > 0);
    inside(x, y);
    inside(x + w, y + h);
    cards.push({ x, y, w, h });
  }
  const labels = [];
  for (const [, X, Y, str] of art.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g)) {
    const x = +X,
      y = +Y;
    const len = [...str].reduce(
      (s, c) =>
        s + (/\p{Script=Han}/u.test(c) ? 13.5 : /[ .,(\/)]/.test(c) ? 5.2 : /[AaBCHGRTL]/.test(c) ? 10 : 8.6),
      0
    );
    const l = x - len / 2,
      r = x + len / 2;
    inside(l, y - 13);
    inside(r, y + 4);
    for (const prev of labels)
      if (Math.abs(prev.y - y) < 16) assert.ok(prev.r < l || prev.l > r, str + " touches " + prev.str);
    for (const box of cards)
      if (box.x < x && x < box.x + box.w && box.y < y && y < box.y + box.h)
        assert.ok(box.x <= l && r <= box.x + box.w, str + " outside " + box.w);
    labels.push({ x, y, l, r, str });
  }
  return { cards, labels };
}
test("156 SVG frames keep labels apart and align numeric evidence with the plotted paths", () => {
  let n = 0;
  for (const t of languages)
    for (const kind of kinds) {
      const form = layout(kind, t);
      for (const key of ["play", "reset", "prev", "next"])
        assert.equal(form.split('data-ssm-action="' + key + '"').length, 2);
      assert.match(form, /type="range".+aria-label="/);
      assert.match(form, /aria-live="polite"/);
      for (const s of states(kind)) {
        const { art, note, spoken } = render(kind, s, t),
          { cards, labels } = geometry(art);
        assert.ok(note.length > 10 && spoken.includes(note));
        const at = (x, y) => labels.find((l) => l.x === x && l.y === y)?.str;
        if (kind === "tape") {
          const a = trace(tapes[s.pattern], false, s.start),
            b = trace(tapes[s.pattern], true, s.start);
          const squares = cards.filter((box) => box.w === 8);
          const rings = [...art.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)];
          assert.equal(rings.length, s.tick + 1);
          assert.equal(squares.length, s.tick + 1);
          for (let i = 0; i <= s.tick; i++) {
            assert.equal(squares[i].x + 4, 31 + 54 * i);
            assert.equal(squares[i].y + 4, 196 - 16 * a.states[i]);
            assert.equal(+rings[i][1], 31 + 54 * i);
            assert.equal(+rings[i][2], 196 - 16 * b.states[i]);
          }
        } else {
          const displayed = [...art.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
          assert.equal(displayed.length, 12);
          if (kind === "kernel") {
            const { K, out, parts } = kernel(tapes[s.pattern], s.skip),
              j = s.tick - 1;
            for (let i = 0; i < 4; i++) {
              for (let col = 0; col < 4; col++)
                assert.equal(at(43 + 46 * col, 81 + 39 * i), col > i ? "–" : frac(K[i][col]));
              assert.equal(at(241, 81 + 39 * i), String(out[i]));
            }
            assert.deepEqual(displayed, [
              ...K.map((row) => frac(row[j])),
              ...parts.map((row) => shown(row[j])),
              ...K.map((row) => shown(8 * row[j])),
            ]);
          } else {
            const { chunks, values, carry, total } = blocks(s.mode, s.start);
            const local = chunks.flatMap((block) => block.local);
            assert.deepEqual(
              displayed.slice(0, 4),
              local.map((pair) => (s.tick >= 2 ? shown(pair[1]) : "…"))
            );
            assert.deepEqual(
              displayed.slice(4, 8),
              local.map(([r], i) => (s.tick >= (i < 2 ? 3 : 4) ? shown((i < 2 ? s.start : carry) * r) : "…"))
            );
            assert.deepEqual(
              displayed.slice(8),
              values.map((v, i) => (s.tick >= (i < 2 ? 3 : 4) ? shown(v) : "…"))
            );
            if (s.tick === 5)
              assert.ok(at(136, 207).includes("(" + frac(total[0]) + ", " + frac(total[1]) + ")"));
          }
        }
        n++;
      }
    }
  assert.equal(n, 156);
});

// No browser or real timers. Exercise the controller with the bilingual DOM
// selectors it creates and a deterministic viewport and clock.
function player(kind, reduced = false, paused = false) {
  const media = Object.assign(new EventTarget(), { matches: reduced });
  const document = Object.assign(new EventTarget(), { documentElement: { lang: "en" }, hidden: false });
  const element = () =>
    Object.assign(new EventTarget(), {
      dataset: {},
      attrs: {},
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
    });
  const nodes = new Map(),
    root = Object.assign(element(), { dataset: { ssm: kind }, isConnected: true });
  root.querySelector = (q) => {
    if (!nodes.has(q)) nodes.set(q, element());
    return nodes.get(q);
  };
  const choices = [];
  root.querySelectorAll = (q) => {
    assert.equal(q, "[data-ssm-key]");
    for (const [, key, value] of root.innerHTML.matchAll(/data-ssm-key="([^"]+)" data-ssm-value="([^"]+)"/g)) {
      const el = element();
      el.dataset = { ssmKey: key, ssmValue: value };
      choices.push(el);
    }
    return choices;
  };
  const pending = new Map();
  let api,
    counter = 0,
    visible;
  const ctx = {
    module: { exports: {} },
    document,
    matchMedia: () => media,
    EasyMotion: { paused },
    EasyScenes: {
      register(el, methods) {
        assert.equal(el, root);
        assert.equal(api, undefined);
        api = methods;
      },
    },
    setTimeout(fn) {
      pending.set(++counter, fn);
      return counter;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    IntersectionObserver: class {
      constructor(fn) {
        visible = (on) => fn([{ isIntersecting: on }]);
      }
      observe(el) {
        assert.equal(el, root);
      }
      disconnect() {}
    },
  };
  runInNewContext(readFileSync(require.resolve(source), "utf8"), ctx);
  const stop = ctx.module.exports.mount(root);
  const q = root.querySelector,
    button = (key) => q('[data-ssm-action="' + key + '"]');
  const step = () => {
    assert.equal(pending.size, 1);
    const [k, cb] = [...pending][0];
    pending.delete(k);
    cb();
  };
  return {
    button,
    q,
    choices,
    pending,
    step,
    visible,
    stop,
    api,
    media,
    document,
    read: () => Array.from(api.read()),
  };
}
test("every bookmark restores controls, stops autoplay and leaves manual navigation usable", () => {
  for (const kind of kinds) {
    const { button, q, choices, pending, visible, stop, api, read } = player(kind);
    visible(true);
    assert.equal(pending.size, 1);
    for (const s of states(kind)) {
      const v = Object.freeze(Object.values(s));
      const old = read(),
        before = q(".ssm-art").innerHTML;
      assert.ok(api.valid(v));
      for (let i = 0; i < v.length; i++) {
        for (const bad of [-1, 999, 0.5]) {
          const invalid = v.slice();
          invalid[i] = bad;
          assert.equal(api.valid(invalid), false);
        }
      }
      assert.equal(api.valid(v.slice(1)), false);
      assert.equal(api.valid([end[kind] + 1, v[1], v[2]]), false);
      assert.equal(api.valid([v[0], v[1], kind === "kernel" ? 4 : 1]), false);
      assert.deepEqual(read(), old);
      assert.equal(q(".ssm-art").innerHTML, before);
      api.restore(v);
      assert.deepEqual(read(), v);
      assert.equal(pending.size, 0);
      assert.equal(button("play").dataset.playing, "false");
      assert.equal(+q("input").value, s.tick);
      assert.equal(q(".ssm-art").innerHTML, render(kind, s, languages[1]).art);
      assert(q(".ssm-live").textContent.includes(q(".ssm-note").textContent));
      for (const el of choices)
        assert.equal(el.attrs["aria-pressed"], String(s[el.dataset.ssmKey] === +el.dataset.ssmValue));
      button("next").onclick();
      assert.equal(read()[0], Math.min(s.tick + 1, end[kind]));
      q("input").value = "1";
      q("input").oninput();
      assert.equal(read()[0], 1);
    }
    button("reset").onclick();
    assert.deepEqual(read(), Object.values(initial(kind)));
    choices.at(-1).onclick();
    assert.equal(read().at(-1), kind === "kernel" ? 1 : 4);
    stop();
  }
});
test("motion preferences, visibility and manual controls never leave an active timer behind", () => {
  for (const kind of kinds)
    for (const [reduced, paused] of [
      [false, false],
      [true, false],
      [false, true],
    ]) {
      const { pending, step, visible, stop, button, document, media, read } = player(kind, reduced, paused);
      const toggle = button("play"),
        click = () => toggle.onclick();
      assert.equal(pending.size, 0);
      visible(true);
      assert.equal(toggle.dataset.playing, String(!reduced && !paused));
      if (paused || reduced) {
        assert.equal(pending.size, 0);
        click();
      }
      step();
      assert.equal(read()[0], 2);
      visible(false);
      assert.equal(pending.size, 0);
      visible(true);
      document.hidden = true;
      document.dispatchEvent(new Event("visibilitychange"));
      assert.equal(pending.size, 0);
      document.hidden = false;
      document.dispatchEvent(new Event("visibilitychange"));
      assert.equal(pending.size, 1);
      for (let i = 1; i < end[kind]; i++) step();
      assert.equal(read()[0], 1);
      media.matches = true;
      media.dispatchEvent(new Event("change"));
      assert.equal(pending.size, 0);
      click();
      button("next").onclick();
      assert.equal(pending.size, 0);
      click();
      stop();
      assert.equal(pending.size, 0);
    }
});
