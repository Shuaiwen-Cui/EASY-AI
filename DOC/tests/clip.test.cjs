"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { batch, evaluate, initial, advance, select, render, layout, mount } = require("../docs/javascripts/clip.js");

const langs = [(zh) => zh, (_, en) => en];
const kinds = ["pairs", "temperature", "labels"];
const count = (a) => a.reduce((s, n) => s + n, 0);
const indexes = [0, 1, 2];
const near = (x, y, tol = 1e-11) => assert.ok(Math.abs(x - y) < tol, x + " vs " + y);
const fmt = (n) => String(+n.toFixed(4)).replace("-", "−");

test("cosines use unit directions, even when the raw image vectors triple", () => {
  const a = batch(),
    b = batch({ scale: 3 });
  assert.deepEqual(a.cosine, [
    [1, 0, -1],
    [0.6, 0.8, -0.6],
    [-1, 0, 1],
  ]);
  assert.deepEqual(b.raw[1], [9, 12]);
  assert.deepEqual(a.images, b.images);
  assert.deepEqual(a.z, b.z);
  assert.deepEqual(a.grad, b.grad);
  for (const v of [...a.images, ...a.texts]) near(Math.hypot(...v), 1);
  assert.throws(() => batch({ scale: 0 }), RangeError);
  for (const mask of [
    [
      [1, 0, 0],
      [0, 0, 0],
      [0, 0, 1],
    ],
    [
      [1, 0, 0],
      [1, 0, 0],
      [0, 0, 1],
    ],
  ])
    assert.throws(() => evaluate(a.z, mask), RangeError);
});
test("the two questions about A1 share a numerator, with different denominators", () => {
  const a = batch();
  near(a.row[0].p[0], 4 / 7);
  near(a.row[0].p[1], 2 / 7);
  near(a.col[0].p[0], 2 / (2 + 2 ** 0.6 + 0.5));
  near(a.row[0].loss, Math.log(7 / 4));
  near(a.col[0].loss, Math.log((2 + 2 ** 0.6 + 0.5) / 2));
  near(a.loss, 0.6415347284449746);
  for (const v of [...a.row, ...a.col]) {
    near(count(v.p), 1);
    near(count(v.target), 1);
  }
  near(batch({ b: 0 }).loss, Math.log(3));
  near(
    evaluate(
      a.z.map((row) => row.map((v) => v + 900)),
      a.yes
    ).loss,
    a.loss
  );
});
test("temperature preserves ranking while the runner-up can gain and then lose share", () => {
  near(batch({ b: 5 }).row[1].p[1], 128 / 193);
  for (const setup of [0, 1]) {
    const choices = [1, 2, 5].map((b) => batch({ setup, b }));
    const ranking = (a) => indexes.slice().sort((i, j) => a[j] - a[i]);
    for (const [k, model] of choices.entries()) {
      const b = [1, 2, 5][k];
      const scores = setup ? [0.8, 0.6, -0.8] : [0.6, 0.8, -0.6];
      assert.deepEqual(model.cosine[1], scores);
      assert.deepEqual(ranking(model.row[1].p), setup ? [0, 1, 2] : [1, 0, 2]);
      const w = scores.map((v) => 2 ** (b * v));
      near(model.row[1].p[1], w[1] / count(w));
    }
    const [lo, mid, hi] = choices;
    assert.ok(lo.loss > mid.loss && mid.loss > hi.loss);
    assert.ok(lo.row[1].loss > mid.row[1].loss);
    if (setup) {
      assert.ok(hi.row[1].loss > lo.row[1].loss);
      near(hi.row[1].p[1], 128 / 385);
      near(hi.col[1].p[1], 0.8);
    } else assert.ok(hi.row[1].loss < mid.row[1].loss);
  }
});
test("collapsed unit vectors give perfect positive cosines and chance-level loss for every b", () => {
  for (const b of [1, 2, 5]) {
    const a = batch({ b, setup: 2 });
    assert.ok(a.cosine.flat().every((n) => n === 1));
    for (const q of [...a.row, ...a.col]) for (const v of q.p) near(v, 1 / 3);
    near(a.loss, Math.log(3));
  }
});
test("a newly valid pair changes two target distributions and no predictions", () => {
  const [x, y, z] = indexes.map((mask) => batch({ mask }));
  assert.deepEqual(x.z, y.z);
  assert.deepEqual(
    x.col.map((a) => a.p),
    y.col.map((a) => a.p)
  );
  assert.deepEqual(
    x.row.map((a) => a.p),
    y.row.map((a) => a.p)
  );
  assert.deepEqual(y.row[0].target, [0.5, 0.5, 0]);
  assert.deepEqual(y.col[1].target, [0.5, 0.5, 0]);
  assert.deepEqual(y.row[1].target, [0, 1, 0]);
  assert.ok(x.grad[0][1] > 0 && y.grad[0][1] < 0);
  assert.ok(y.grad[1][0] > 0 && z.grad[1][0] < 0);
  assert.ok(z.grad[0][0] > 0 && z.yes[0][0] === 1);
  near(x.grad[0][1], (2 / 7 + 1 / (2 + 2 ** 0.8)) / 6);
  near(y.grad[0][1] - x.grad[0][1], -1 / 6);
  near(y.grad[1][1] - x.grad[1][1], 1 / 12);
  near(y.grad[0][0] - x.grad[0][0], 1 / 12);
  near(z.grad[1][0] - y.grad[1][0], -1 / 6);
});

// Independent reference for small scores: gather the probability at each
// accepted pair, avoiding the production code's matrix transpose and logsumexp.
function reference(z, mask) {
  let result = 0;
  for (const i of indexes)
    for (const j of indexes) {
      if (!mask[i][j]) continue;
      const rowZ = count(z[i].map(Math.exp));
      const colZ = count(indexes.map((k) => Math.exp(z[k][j])));
      const rowCount = count(mask[i]);
      const colCount = count(indexes.map((k) => mask[k][j]));
      result -= Math.log(Math.exp(z[i][j]) / rowZ) / rowCount;
      result -= Math.log(Math.exp(z[i][j]) / colZ) / colCount;
    }
  return result / 6;
}
test("all nine logit derivatives agree with central differences across mask, tilt and temperature", () => {
  const h = 1e-5;
  for (const b of [1, 2, 5])
    for (const mask of indexes)
      for (const setup of [0, 1, 2])
        for (const angle of [0, 0.01]) {
          const { z, grad, yes, loss } = batch({ b, mask, setup, angle });
          near(reference(z, yes), loss);
          near(count(grad.flat()), 0);
          for (const i of indexes)
            for (const j of indexes) {
              const v = z[i][j];
              z[i][j] = v + h;
              const plus = reference(z, yes);
              z[i][j] = v - h;
              const minus = reference(z, yes);
              z[i][j] = v;
              near((plus - minus) / (2 * h), grad[i][j], 1e-8);
            }
        }
});
test("a shared caption rotation can raise A2 and lower the total despite a positive A2 slope", () => {
  const base = batch(),
    plus = batch({ angle: 0.01 }),
    minus = batch({ angle: -0.01 });
  const h = 1e-5,
    g = base.grad;
  const slope = Math.LN2 * (g[0][1] + 0.6 * g[1][1] - g[2][1]);
  near(g[0][1], g[2][1]);
  near((batch({ angle: h }).loss - batch({ angle: -h }).loss) / (2 * h), slope, 1e-8);
  assert.equal(slope.toFixed(4), "-0.0756");
  assert.ok(g[0][1] > 0 && plus.z[0][1] > 0 && plus.z[2][1] < 0 && plus.loss < base.loss);
  assert.ok(minus.z[0][1] < 0 && minus.loss > base.loss);
  assert.equal(plus.loss.toFixed(5), "0.64079");
});

function checkPlot(html, m, i, j) {
  const body = html.match(/<svg viewBox="0 0 164 164"[\s\S]+?<\/svg>/)[0];
  const circles = [...body.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)];
  assert.equal(circles.length, 4);
  for (const [, x, y, r] of circles) for (const q of [+x, +y]) assert.ok(q - r >= 0 && q + Number(r) <= 164);
  for (const [, x, y, u, v] of body.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    for (const q of [x, y, u, v]) assert.ok(q >= 0 && q <= 164);
  }
  const toVector = ([, x, y]) => [(x - 82) / 68, (82 - y) / 68];
  const image = toVector(circles[1]),
    foot = toVector(circles[2]),
    text = m.texts[j];
  for (let d = 0; d < 2; d++) {
    near(image[d], m.images[i][d]);
    near(foot[d], m.cosine[i][j] * text[d]);
  }
  near((image[0] - foot[0]) * text[0] + (image[1] - foot[1]) * text[1], 0);
}
function states(kind) {
  const result = [];
  for (let cell = 0; cell < 9; cell++) {
    if (kind === "pairs") for (const scale of [1, 3]) result.push({ cell, scale });
    if (kind === "labels")
      for (const mask of indexes) for (const angle of [0, 0.01]) result.push({ cell, mask, angle });
  }
  if (kind === "temperature")
    for (const axis of [0, 1])
      for (const pick of indexes)
        for (const setup of [0, 1, 2]) for (const b of [1, 2, 5]) result.push({ axis, pick, setup, b });
  return result;
}
test("every selectable cell, projection foot, probability bar and target tick matches the numbers in both languages", () => {
  for (const t of langs)
    for (const kind of kinds) {
      const body = layout(kind, t);
      assert.equal([...body.matchAll(/data-cell="/g)].length, 9);
      assert.match(body, /role="status" aria-live="polite"/);
      for (const s of states(kind)) {
        const model = batch(s);
        const view = render(kind, s, t);
        assert.ok(view.note.length && view.spoken.length);
        assert.doesNotMatch(JSON.stringify(view), /undefined|NaN|Infinity/);
        assert.equal(view.cells.filter((c) => c.active).length, kind === "temperature" ? 3 : 1);
        for (const [k, cell] of view.cells.entries()) {
          const i = Math.floor(k / 3),
            j = k % 3;
          const n = kind === "labels" ? model.grad[i][j] : model.cosine[i][j];
          assert.ok(cell.aria.includes(fmt(n)));
          assert.ok(cell.markup.includes("<b>" + fmt(n) + "</b>"));
          assert.equal(cell.yes, !!model.yes[i][j]);
          if (kind !== "labels") {
            const [, w, x] = cell.markup.match(/width:([^%]+)%;left:([^%]+)%/);
            near(+x, 50 + Math.min(0, n * 50));
            near(+w, 50 * Math.abs(n));
            assert.ok(+x >= 0 && +x + +w <= 100);
          }
        }
        const i = Math.floor(s.cell / 3),
          j = s.cell % 3;
        const bars = [...view.art.matchAll(/<i style="width:([^%]+)%/g)].map((m) => m[1] / 100);
        if (kind === "pairs") checkPlot(view.art, model, i, j);
        else if (kind === "labels") {
          assert.equal(bars.length, 2);
          near(bars[0], model.row[i].p[j]);
          near(bars[1], model.col[j].p[i]);
          const ticks = [...view.art.matchAll(/<em style="left:([^%]+)%/g)].map((m) => m[1] / 100);
          assert.deepEqual(ticks, [model.row[i].target[j], model.col[j].target[i]]);
          assert.ok(view.art.includes(fmt(model.grad[i][j])));
        } else {
          const d = (s.axis ? model.col : model.row)[s.pick];
          assert.equal(bars.length, 3);
          bars.forEach((v, i) => near(v, d.p[i]));
          assert.ok(view.art.includes(fmt(d.loss)) && view.art.includes(fmt(model.loss)));
        }
      }
    }
});
test("playback loops back exactly and selecting a score honors the active direction", () => {
  for (const kind of kinds) {
    let s = initial(kind);
    const visited = new Set();
    for (let i = 0; i < (kind === "pairs" ? 9 : 6); i++) {
      assert.ok(!visited.has(JSON.stringify(s)));
      visited.add(JSON.stringify(s));
      const next = advance(kind, s, 1);
      assert.deepEqual(advance(kind, next, -1), s);
      s = next;
    }
    assert.deepEqual(s, initial(kind));
  }
  const s = initial("temperature");
  assert.equal(select("temperature", s, 5).pick, 1);
  assert.equal(select("temperature", { ...s, axis: 1 }, 5).pick, 2);
  assert.equal(select("labels", initial("labels"), 8).cell, 8);
});

// Exercise the actual controls without a DOM package. Only mount's button,
// event and timer surface is needed. No wall-clock delays in this test.
test("reduced motion, page policy, visibility, manual stepping and keyboard changes compose", () => {
  const saved = {};
  for (const key of [
    "document",
    "matchMedia",
    "EasyMotion",
    "IntersectionObserver",
    "setInterval",
    "clearInterval",
  ])
    saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  try {
    for (const kind of kinds)
      for (const [reduced, paused] of [
        [false, false],
        [true, false],
        [false, true],
      ]) {
        const media = Object.assign(new EventTarget(), { matches: reduced });
        const doc = Object.assign(new EventTarget(), { documentElement: { lang: "en" }, hidden: false });
        let visibility,
          tick = null;
        Object.assign(globalThis, {
          document: doc,
          EasyMotion: { paused },
          matchMedia: () => media,
          IntersectionObserver: class {
            constructor(fn) {
              visibility = (v) => fn([{ isIntersecting: v }]);
            }
            observe() {}
            disconnect() {
              visibility = null;
            }
          },
          setInterval(fn) {
            assert.equal(tick, null);
            tick = fn;
            return 1;
          },
          clearInterval() {
            tick = null;
          },
        });
        function element(dataset = {}) {
          return {
            dataset,
            classList: { toggle() {} },
            setAttribute(k, v) {
              this[k] = v;
            },
            focus() {
              this.focused = true;
            },
            click() {
              this.onclick();
            },
          };
        }
        const parts = new Map(),
          cells = Array.from({ length: 9 }, () => element());
        const options = [...layout(kind, langs[1]).matchAll(/data-key="([^"]+)" data-value="([^"]+)"/g)].map(
          ([, key, value]) => element({ key, value })
        );
        const root = Object.assign(new EventTarget(), {
          dataset: { clip: kind },
          querySelector(q) {
            if (!parts.has(q)) parts.set(q, element());
            return parts.get(q);
          },
          querySelectorAll(q) {
            return q === "[data-cell]" ? cells : options;
          },
        });
        const cleanup = mount(root);
        const action = (name) => parts.get('[data-action="' + name + '"]');
        const play = action("play"),
          art = () => parts.get(".clp-art").innerHTML;
        const first = art();
        assert.equal(tick, null);
        assert.equal(play.dataset.playing, String(!reduced && !paused));
        visibility(true);
        if (reduced || paused) {
          assert.equal(tick, null);
          play.click(); // explicit opt-in to this figure
        }
        tick();
        assert.notEqual(art(), first);
        visibility(false);
        assert.equal(tick, null);
        visibility(true);
        assert.equal(typeof tick, "function");
        doc.hidden = true;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(tick, null);
        doc.hidden = false;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(typeof tick, "function");
        action("prev").click();
        assert.equal(tick, null);
        assert.equal(art(), first);
        assert.equal(play.dataset.playing, "false");
        action("next").click();
        assert.notEqual(art(), first);
        action("reset").click();
        assert.equal(art(), first);
        options[1].click();
        assert.equal(options[1]["aria-pressed"], "true");
        play.click();
        cells[0].onkeydown({ key: "ArrowRight", preventDefault() {} });
        assert.equal(cells[1].focused, true);
        assert.equal(cells[1]["aria-pressed"], "true");
        assert.equal(tick, null);
        assert.ok(parts.get(".clp-live").textContent.length);
        play.click();
        media.dispatchEvent(new Event("change"));
        assert.equal(play.dataset.playing, "false");
        play.click();
        cleanup();
        assert.equal(tick, null);
        assert.equal(visibility, null);
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(tick, null);
      }
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
