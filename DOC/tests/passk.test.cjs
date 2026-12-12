"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const { tickets, pool, risk, config } = require("../docs/javascripts/passk.js");
const near = (v, w, tol = 1e-12) => assert.ok(Math.abs(v - w) < tol, `${v} vs ${w}`);
const zh = (x) => x,
  en = (_, x) => x;

test("a correct card survives after the selected answer becomes wrong", () => {
  const prefixes = (mode) => [1, 2, 3, 4, 5, 6].map((k) => tickets(k, mode));
  assert.deepEqual(
    prefixes(0).map((v) => v.hit),
    [false, true, true, true, true, true],
  );
  assert.deepEqual(
    prefixes(0).map((v) => v.pick.id),
    [1, 2, 2, 4, 4, 4],
  );
  assert.deepEqual(
    prefixes(1).map((v) => v.pick.value),
    [14, 14, 11, 14, 14, 14],
  );
  assert.deepEqual(
    prefixes(2).map((v) => v.pick.id),
    [1, 2, 2, 2, 2, 2],
  );
  assert.deepEqual([...tickets(4, 1).votes.values()], [2, 2]);
  assert.equal(tickets(4, 2).cards[3].score, 6);
  assert.equal(tickets(4, 0).cards[3].score, 9);
  for (let k = 1; k <= 6; k++) {
    for (let mode = 0; mode < 3; mode++) {
      const { plot } = config(en).tickets.draw(en, { k, mode });
      assert.equal((plot.match(/pk-hidden/g) || []).length, 6 - k);
      assert.equal((plot.match(/pk-current/g) || []).length, 1);
      assert.equal((plot.match(/aria-label="Not yet shown"/g) || []).length, 6 - k);
      assert.equal((plot.match(/aria-label="\d+ (?:Correct|Incorrect)"/g) || []).length, k);
      assert.match(plot, /aria-label="\d+, winning"/);
      for (const [, w] of plot.matchAll(/width:([\d.]+)%/g)) assert.ok(+w >= 0 && +w <= 100);
    }
  }
});

const choose = (n, k) => (k === 0 ? 1 : k > n ? 0 : choose(n - 1, k) + choose(n - 1, k - 1));
test("all pool sizes agree with combinations and independent bit-mask enumeration", () => {
  const expected = [
    [2, 0, 4],
    [7, 2, 6],
    [9, 7, 4],
    [5, 9, 1],
    [1, 5, 0],
    [0, 1, 0],
  ];
  for (const [batch, [n, c]] of [
    [6, 2],
    [3, 1],
    [6, 0],
    [6, 6],
  ].entries()) {
    for (let k = 1; k <= n; k++) {
      const v = pool(k, batch);
      assert.equal(v.n, n);
      assert.equal(v.c, c);
      assert.equal(v.total, choose(n, k));
      near(v.hit, 1 - choose(n - c, k) / choose(n, k));
      assert.ok(v.selected <= v.hit);
      near(v.plug, 1 - (1 - c / n) ** k);
      const seen = new Set();
      const totals = [0, 0, 0];
      for (let mask = 1; mask < 2 ** n; mask++) {
        const row = v.cards.filter((_, i) => (mask >> i) & 1);
        if (row.length !== k) continue;
        const key = row.map((a) => a.id).join("");
        seen.add(key);
        const best = row.slice().sort((a, b) => b.score - a.score)[0];
        const kind = best.value === 11 ? 0 : row.some((a) => a.value === 11) ? 1 : 2;
        const entry = v.groups.find((g) => g.ids.join("") === key);
        assert.equal(entry.pick.id, best.id);
        assert.equal(entry.kind, kind);
        totals[kind]++;
      }
      assert.equal(seen.size, v.groups.length);
      assert.deepEqual(v.counts, totals);
      if (batch === 0) assert.deepEqual(v.counts, expected[k - 1]);
    }
  }
  assert.throws(() => pool(4, 1), RangeError);
  assert.throws(() => pool(0, 0), RangeError);
  assert.throws(() => pool(2.5, 0), RangeError);
  near(pool(2).hit, 0.6);
  near(pool(2).plug, 5 / 9);
  near(pool(2, 1).hit, 2 / 3);
});

test("averaging over independent logs yields the advertised estimand, with the k=2 plug-in bias", () => {
  for (const p of [0, 0.25, 1 / 3, 1]) {
    for (const n of [3, 6])
      for (let k = 1; k <= n; k++) {
        let expected = 0,
          plug = 0;
        for (let c = 0; c <= n; c++) {
          const weight = choose(n, c) * p ** c * (1 - p) ** (n - c);
          expected += weight * (1 - choose(n - c, k) / choose(n, k));
          plug += weight * (1 - (1 - c / n) ** k);
        }
        near(expected, 1 - (1 - p) ** k);
        if (k === 2) near(expected - plug, (p * (1 - p)) / n);
      }
  }
});

function enumerate(k, p, q, copy) {
  const draws = 8 ** (copy ? 1 : k);
  let hits = 0,
    selected = 0;
  for (let code = 0; code < draws; code++) {
    let any = false,
      trap = false;
    for (let j = 0; j < k; j++) {
      const id = copy ? code : Math.floor(code / 8 ** j) % 8;
      if (id < 8 * p) any = true;
      else if (id < 8 * (p + q)) trap = true;
    }
    hits += Number(any);
    selected += Number(any && !trap);
  }
  return [hits / draws, selected / draws];
}
test("exact octet enumeration checks the sampling mixture, endpoints and rank failures", () => {
  for (const p of [1 / 8, 2 / 8, 4 / 8])
    for (const q of [0, 1 / 8, 2 / 8, 4 / 8]) {
      for (let k = 1; k <= 4; k++) {
        const iid = enumerate(k, p, q, false),
          copy = enumerate(k, p, q, true);
        for (const r of [0, 0.5, 1]) {
          const v = risk(k, p, q, r);
          near(v.hit, (1 - r) * iid[0] + r * copy[0]);
          near(v.selected, (1 - r) * iid[1] + r * copy[1]);
          near(v.miss + v.none + v.selected, 1);
          if (!q) near(v.miss, 0);
        }
      }
    }
  near(risk(16, 1, 0, 0).selected, 1);
  near(risk(16, 0, 1, 0).hit, 0);
  const curve = Array.from({ length: 16 }, (_, i) => risk(i + 1, 0.25, 0.125, 0));
  assert.equal(curve[1].hit, 28 / 64);
  assert.equal(curve[1].selected, 24 / 64);
  assert.equal(curve[3].selected, 111 / 256);
  assert.equal(curve[3].hit, 175 / 256);
  assert.equal(
    curve.findIndex((v) => v.selected === Math.max(...curve.map((x) => x.selected))),
    3,
  );
  near(risk(2, 0.25, 0.125, 0.5).hit, 0.34375);
  near(risk(2, 0.25, 0.125, 0.5).selected, 0.3125);
  for (let k = 2; k <= 16; k++) {
    assert.ok(curve[k - 1].hit > curve[k - 2].hit);
    near(risk(k, 0.25, 0.125, 1).selected, 0.25);
  }
});

test("pairwise independence does not imply the three-draw failure rate", () => {
  const fair = ["000", "011", "101", "110"];
  for (const hidden of [0, 1, 2]) {
    const pair = fair.map((s) => s.slice(0, hidden) + s.slice(hidden + 1));
    assert.deepEqual(pair.sort(), ["00", "01", "10", "11"]);
  }
  assert.equal(fair.filter((s) => !s.includes("1")).length / fair.length, 1 / 4);
  assert.equal(risk(3, 0.5, 0, 0).none, 1 / 8);
});

test("the final quiz has a witness with two gained hits and one displaced winner", () => {
  // Each letter stands for an answer ranked T (trap) above C (correct) above L (low).
  const batches = ["C", "C", "C", "C", "C", "C", "CT", "L", "L", "L"].map((old, i) => {
    const extra = i === 5 ? "T" : i === 7 || i === 8 ? "CT" : "L";
    return old.padEnd(4, "L") + extra.padEnd(12, "L");
  });
  for (const [k, hits, picks] of [
    [4, 7, 6],
    [16, 9, 5],
  ]) {
    const successful = batches.map((s) => s.slice(0, k)).filter((s) => s.includes("C"));
    assert.equal(successful.length, hits);
    assert.equal(successful.filter((s) => !s.includes("T")).length, picks);
  }
});

test("English and Chinese panels fit narrow chart coordinates, mark all subsets and avoid false certainty", () => {
  for (const t of [zh, en]) {
    const scenes = config(t);
    for (const [scene, info] of Object.entries(scenes)) {
      const settings = info.controls.reduce(
        (all, [field, , choices]) => all.flatMap((state) => choices.map(([v]) => ({ ...state, [field]: v }))),
        [info.start],
      );
      for (const state of settings)
        for (let k = 1; k <= info.max(state); k++) {
          for (const w of [225, 244, 310, 680]) {
            const { plot, details, data } = info.draw(t, { ...state, k }, w);
            assert.doesNotMatch(plot + details, /NaN|undefined|Infinity|width="-|height="-/);
            if (t === en) assert.doesNotMatch(plot + details, /\p{Script=Han}/u);
            if (scene === "pool") {
              assert.equal((plot.match(/data-set=/g) || []).length, data.total);
              const cols = +plot.match(/--pk-cols:(\d+)/)[1];
              // Four columns on a 265 px phone leave over 50 px per cell.
              assert.ok((245 - (cols - 1) * 5) / cols >= (k + 2) * 9);
              for (const g of data.groups) assert.ok(plot.includes(g.ids.join("")));
            }
            if (scene !== "risk") continue;
            const [W, H] = plot
              .match(/viewBox="0 0 (\d+) (\d+)" role="img" aria-label="[^"]+"/)
              .slice(1)
              .map(Number);
            assert.ok(W <= 500 && W >= 226);
            const parsed = [...plot.matchAll(/<polyline points="([^"]+)"/g)];
            assert.equal(parsed.length, 2);
            const expected = risk(k, state.p, state.q, state.rho);
            for (const [i, [, coords]] of parsed.entries()) {
              const points = coords.split(" ").map((pair) => pair.split(",").map(Number));
              assert.equal(points.length, 16);
              for (const [x, y] of points) assert.ok(x > 8 && x < W - 8 && y > 8 && y < H - 8);
              const [, y] = points[k - 1];
              near(y, H - 28 - (H - 44) * (i ? expected.selected : expected.hit), 0.00051);
            }
            const boxes = [];
            for (const [, X, Y, align, s] of plot.matchAll(
              /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]*)<\/text>/g,
            )) {
              const width = s.length * 8;
              const a = X - width * (align === "end" ? 1 : 0.5),
                b = a + width;
              assert.ok(a >= 0 && b <= W && Y >= 12 && +Y + 3 <= H);
              for (const r of boxes) assert.ok(Math.abs(Y - r.y) >= 12 || a > r.b || b < r.a);
              boxes.push({ a, b, y: Y });
            }
          }
        }
    }
    const tiny = scenes.risk.draw(t, { k: 16, p: 0.5, q: 0.5, rho: 0 }, 244);
    assert.match(tiny.details, /&gt;99\.99%/);
    assert.match(tiny.details, /&lt;0\.01%/);
  }
});

test("native controls, inspecting subsets, visibility and reduced motion govern the player", () => {
  const source = readFileSync(require.resolve("../docs/javascripts/passk.js"), "utf8");
  for (const key of ["tickets", "pool", "risk"])
    for (const reduced of [false, true]) {
      let onPage, onVisibility, onMotion, onView, timer, buttons;
      const controls = {};
      const element = () => ({
        dataset: {},
        clientWidth: 265,
        classList: {
          add() {},
          toggle(name, on) {
            this[name] = on;
          },
        },
        setAttribute(k, v) {
          this[k] = v;
        },
      });
      const get = (s) => (controls[s] ??= element());
      const root = {
        ...element(),
        dataset: { passk: key },
        querySelector: get,
        querySelectorAll() {
          buttons = Array.from(
            this.innerHTML.matchAll(/data-pk="(\w+)" data-num="([^"]+)"/g),
            ([, pk, num]) => ({ ...element(), dataset: { pk, num } }),
          );
          return buttons;
        },
      };
      const document = {
        documentElement: { lang: "en" },
        hidden: false,
        querySelectorAll: () => [root],
        addEventListener(_, fn) {
          onVisibility = fn;
        },
        removeEventListener() {
          onVisibility = null;
        },
      };
      const motion = {
        matches: reduced,
        addEventListener(_, fn) {
          onMotion = fn;
        },
        removeEventListener() {
          onMotion = null;
        },
      };
      class Observer {
        observe() {}
        disconnect() {}
      }
      vm.runInNewContext(source, {
        document,
        document$: {
          subscribe(fn) {
            onPage = fn;
            fn();
          },
        },
        window: { matchMedia: () => motion },
        IntersectionObserver: class extends Observer {
          constructor(fn) {
            super();
            onView = fn;
          }
        },
        ResizeObserver: Observer,
        setTimeout(fn) {
          timer = fn;
          return 1;
        },
        clearTimeout() {
          timer = undefined;
        },
      });
      const play = get(".pk-play"),
        slider = get("input"),
        plot = get(".pk-plot"),
        detail = get(".pk-details");
      const view = (visible) => onView([{ isIntersecting: visible }]);
      const start = slider.value,
        original = detail.innerHTML;
      assert.equal(timer, undefined);
      view(true);
      if (reduced) {
        assert.equal(play.textContent, "Play");
        assert.equal(timer, undefined);
        play.onclick();
      }
      timer();
      assert.equal(slider.value, start + 1);
      assert.equal(detail["aria-live"], "off");
      view(false);
      assert.equal(timer, undefined);
      view(true);
      assert.equal(typeof timer, "function");
      document.hidden = true;
      onVisibility();
      assert.equal(timer, undefined);
      document.hidden = false;
      onVisibility();
      slider.onfocus();
      assert.equal(timer, undefined);
      assert.equal(detail["aria-live"], "polite");
      slider.value = slider.max;
      slider.oninput();
      play.onclick();
      timer();
      assert.equal(slider.value, 1);
      const press = (pk, n) => buttons.find((b) => b.dataset.pk === pk && +b.dataset.num === n).onclick();
      if (key === "pool") {
        press("k", 6);
        press("batch", 1);
        assert.equal(slider.value, 3);
        assert.ok(buttons.filter((b) => b.dataset.pk === "k" && +b.dataset.num > 3).every((b) => b.disabled));
        press("batch", 0);
        press("k", 2);
        const set = pool(2).groups.findIndex((g) => g.ids.join("") === "24");
        const cell = { ...element(), dataset: { set: String(set) } };
        const cards = Array.from({ length: 6 }, (_, i) => ({ ...element(), dataset: { id: String(i + 1) } }));
        plot.querySelectorAll = (s) => (s === "[data-set]" ? [cell] : cards);
        play.onclick();
        plot.onfocusin();
        plot.onclick({ target: { closest: () => cell } });
        assert.equal(timer, undefined);
        assert.equal(cell["aria-pressed"], "true");
        assert.equal(cards[3].classList["pk-winner"], true);
        assert.equal(cards[1].classList["pk-active"], true);
        assert.match(get(".pk-focus").textContent, /pick #4.*14.*Missed a hit/);
      } else buttons.at(-1).onclick();
      assert.equal(timer, undefined);
      get("[data-reset]").onclick();
      assert.equal(slider.value, start);
      assert.equal(detail.innerHTML, original);
      play.onclick();
      onMotion();
      assert.equal(timer, undefined);
      play.onclick();
      document.querySelectorAll = () => [];
      onPage();
      view(true);
      assert.equal(timer, undefined);
      assert.equal(onVisibility, null);
      assert.equal(onMotion, null);
    }
});
