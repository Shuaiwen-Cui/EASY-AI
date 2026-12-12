const assert = require("node:assert/strict");
const test = require("node:test");
const { quantize, signal, layer, wave, waterfall } = require("../docs/javascripts/quantization.js");

function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-10, String(a) + " differs from " + String(b));
}

test("signed integer codes use odd symmetry, half ties away from zero and a separate clipping rule", () => {
  for (const bits of [2, 3, 4]) {
    const k = 2 ** (bits - 1) - 1;
    for (let tick = 3; tick <= 12; tick++) {
      const A = tick / 2;
      for (let n = -48; n <= 48; n++) {
        const x = n / 8;
        const cell = quantize(x, A, bits);
        assert.ok(Number.isInteger(cell.code) && Math.abs(cell.code) <= k);
        near(cell.code * cell.step, cell.restored);
        near(quantize(-x, A, bits).restored, -cell.restored);
        assert.equal(cell.clipped, Math.abs(x) > A);
        if (cell.clipped) near(Math.abs(cell.error), Math.abs(x) - A);
        else assert.ok(Math.abs(cell.error) <= A / (2 * k) + 1e-12);
      }
    }
    for (let j = 0; j < k; j++) {
      assert.equal(quantize(j + 0.5, k, bits).code, j + 1);
      assert.equal(quantize(-j - 0.5, k, bits).code, -(j + 1));
    }
  }
  assert.throws(() => quantize(1, 0, 3), RangeError);
  assert.throws(() => quantize(1, 1.5, 1), RangeError);
});

test("protecting the loudest sample lowers global MSE but damages quiet ones", () => {
  const soft = signal(1.5),
    mid = signal(3),
    full = signal(6);
  assert.deepEqual([soft.clipped, mid.clipped, full.clipped], [1, 1, 0]);
  assert.deepEqual([soft.quiet, mid.quiet, full.quiet], [0, 0.1875, 0.4375]);
  near(soft.mse, 2.25);
  near(mid.mse, 10.5 / 9);
  near(full.mse, 3.5 / 9);
  assert.deepEqual(
    full.samples.flatMap((d, i) => (d.code === 0 ? [i + 1] : [])),
    [1, 3, 7, 9],
  );
  near(signal(1.5, 3, false).mse, 0);
  near(signal(6, 3, false).quiet, full.quiet);
  near(signal(1.5, 4).samples[0].restored, 3 / 7);
  near(signal(1.5, 4).samples[4].restored, 1.5);
});

test("channel rescaling changes no real product, and signed error contributions telescope", () => {
  for (const first of [8, 2, -2]) {
    for (let s = 1; s <= 24; s++) {
      const data = layer(s, first);
      near(data.step, Math.max(1, s / 12));
      near(data.exact, 0.25 * first + 4.5);
      near(data.result - data.exact, data.error);
      data.terms.forEach((item, index) => {
        near(item.value * item.input, item.original);
        near(item.product - item.original, item.delta);
        near(item.start + item.delta, item.end);
        near(item.start, index ? data.terms[index - 1].end : 0);
        assert.ok(Math.abs(item.delta) <= (data.step * Math.abs(item.input)) / 2 + 1e-12);
      });
      near(data.terms.at(-1).end, data.error);
    }
  }
  assert.deepEqual(
    layer(1, 8).terms.map((d) => d.delta),
    [-2, 0.5, 0],
  );
  assert.deepEqual(
    layer(1, 2).terms.map((d) => d.delta),
    [-0.5, 0.5, 0],
  );
  near(layer(1, -2).error, 1);
  assert.deepEqual(
    layer(24).terms.map((d) => d.delta),
    [0, 0.5, 1],
  );
  assert.throws(() => layer(0), RangeError);
});

test("smaller effective weight errors need not mean smaller output errors", () => {
  const scales = [1, 2, 4, 18, 24];
  assert.deepEqual(
    scales.map((s) => layer(s, 8).error),
    [-1.5, 2.5, 0.5, 0, 1.5],
  );
  assert.deepEqual(
    scales.map((s) => layer(s, 2).error),
    [0, 1, 0.5, 0, 1.5],
  );
  const weightLoss = (s) =>
    layer(s).terms.reduce((acc, q, i) => acc + (q.effective - [0.25, 1.5, 3][i]) ** 2, 0);
  near(weightLoss(1), 0.3125);
  near(weightLoss(4), 0.25);
  const loss = (s, p) => p * layer(s, 8).error ** 2 + (1 - p) * layer(s, 2).error ** 2;
  near(loss(1, 1 / 9), loss(4, 1 / 9));
  assert.ok(loss(1, 0.05) < loss(4, 0.05));
  assert.ok(loss(1, 0.5) > loss(4, 0.5));
});

test("a second output row or quantized input breaks the special exact fit at scale 18", () => {
  const data = layer(18, 8);
  const both = data.terms.reduce((acc, term) => acc + term.restored * quantize(term.input, 3, 3).restored, 0);
  near(both - data.exact, -2);
  const row2 = [9, -1, 2].map((w) => quantize(w, 9, 3).restored);
  assert.deepEqual(row2, [9, 0, 3]);
  near(row2.reduce((acc, v, i) => acc + v * data.terms[i].input, 0) - (0.5 * 8 - 1 + 2), 2);
});

test("all frames and tracked samples render at phone and desktop widths in both languages", () => {
  function check({ plot, details }, W) {
    assert.match(plot, /role="img" aria-label="[^"]+"/);
    assert.match(details, /qt-readings/);
    assert.doesNotMatch(plot + details, /NaN|undefined|Infinity|width="-|height="-/);
    assert.ok(plot.includes('viewBox="0 0 ' + W + " "));
    for (const [, k] of plot.matchAll(/\b(?:x|x1|x2|cx)="([^"]+)"/g)) assert.ok(+k >= 0 && +k <= W);
  }
  for (const tr of [(zh) => zh, (_, en) => en]) {
    for (const W of [240, 270, 680]) {
      for (const bits of [2, 3, 4]) {
        for (const peak of [true, false]) {
          for (let limit = 1.5; limit <= 6; limit += 0.5) {
            const data = signal(limit, bits, peak);
            for (let i = 0; i < 9; i++) check(wave(tr, data, i, W), W);
          }
        }
      }
      for (const first of [8, 2, -2]) {
        for (let s = 1; s <= 24; s++) check(waterfall(tr, layer(s, first), W), W);
      }
    }
  }
});

const { readFileSync } = require("node:fs");
const vm = require("node:vm");

test("visibility, reduced motion, manual controls and page changes govern the timer", () => {
  // Simulate only the DOM events used by the player. Geometry is covered separately.
  const src = readFileSync(require.resolve("../docs/javascripts/quantization.js"), "utf8");
  for (const scene of ["signal", "layer"]) {
    for (const reduced of [false, true]) {
      let onView, onVisibility, onMotion, timer, onPage;
      const controls = {};
      const element = () => ({
        clientWidth: 270,
        dataset: {},
        style: { setProperty() {} },
        setAttribute(k, v) {
          this[k] = v;
        },
      });
      const get = (key) => (controls[key] ??= element());
      const root = {
        ...element(),
        dataset: { quantization: scene },
        classList: { add() {}, toggle() {} },
        querySelector: get,
        querySelectorAll() {
          return [];
        },
      };
      const motion = {
        matches: reduced,
        addEventListener(_, fn) {
          onMotion = fn;
        },
        removeEventListener() {},
      };
      const doc = {
        documentElement: { lang: "en" },
        hidden: false,
        querySelectorAll() {
          return [root];
        },
        addEventListener(_, fn) {
          onVisibility = fn;
        },
        removeEventListener() {},
      };
      class Observer {
        observe() {}
        disconnect() {}
      }
      vm.runInNewContext(src, {
        document: doc,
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
      const play = get(".qt-play"),
        slider = get("input");
      assert.equal(timer, undefined);
      onView([{ isIntersecting: true }]);
      if (reduced) {
        assert.equal(timer, undefined);
        play.onclick();
      }
      const start = slider.value;
      timer();
      assert.ok(slider.value > start);
      onView([{ isIntersecting: false }]);
      assert.equal(timer, undefined);
      onView([{ isIntersecting: true }]);
      assert.equal(typeof timer, "function");
      doc.hidden = true;
      onVisibility();
      assert.equal(timer, undefined);
      doc.hidden = false;
      onVisibility();
      assert.equal(typeof timer, "function");
      slider.value = "4";
      slider.oninput();
      assert.equal(timer, undefined);
      assert.equal(play.textContent, "Play");
      get("[data-reset]").onclick();
      assert.equal(slider.value, start);
      play.onclick();
      onMotion();
      assert.equal(timer, undefined);
      play.onclick();
      doc.querySelectorAll = () => [];
      onPage();
      assert.equal(timer, undefined);
    }
  }
});
