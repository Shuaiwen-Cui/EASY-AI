"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const { diary, spike, predict, score, run, validate, config } = require("../docs/javascripts/series.js");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " vs " + b);
const zh = (a) => a,
  en = (_, b) => b;
test("week alignment, signed differences and the least-squares correction", () => {
  const week3 = predict(diary.slice(0, 22), 22, 3);
  assert.equal(week3.anchor, 15);
  assert.deepEqual(
    week3.pairs.map((x) => [x.lower, x.upper, x.diff]),
    [
      [12, 19, 1],
      [13, 20, 3],
      [14, 21, 2],
    ],
  );
  assert.equal(week3.pred, 5);
  near(predict(diary.slice(0, 22), 22, 7).pred, 3 + 3 / 7);
  const changed = diary.slice();
  changed[22] = 900;
  near(score(changed, 22, 3).pred, week3.pred);
  near(score(changed, 23, 3).pred - score(diary, 23, 3).pred, (900 - 6) / 3);
  for (const data of [diary, spike])
    for (let d = 22; d <= 35; d++)
      for (const w of [3, 7]) {
        const row = score(data, d, w);
        const xs = row.pairs.map((r) => r.diff);
        assert.equal(row.cut, d - 1);
        assert.ok(row.pairs.every((r) => r.upper - r.lower === 7 && r.upper < d));
        near(
          xs.reduce((sum, v) => sum + v - row.b, 0),
          0,
        );
        const loss = (b) => xs.reduce((s, x) => s + (x - b) ** 2, 0);
        for (const v of [-2.5, -1, 0, 4.2]) near(loss(v) - loss(row.b), w * (v - row.b) ** 2);
      }
  for (const [cut, d, w] of [
    [21, 21, 3],
    [21, 29, 3],
    [9, 10, 3],
    [21, 22, -1],
    [21, 22, 1.5],
  ])
    assert.throws(() => predict(diary.slice(0, cut + 1), d, w), RangeError);
  const constant = Array(15).fill(5);
  for (const w of [0, 3, 7]) near(predict(constant, 21, w).pred, 5);
});
function compare(data, first, w, weekly, delay, scale, numerators, expected) {
  const result = run(data, first, 7, w, weekly, delay);
  const errors = numerators.map((n, i) => Math.abs(data[first + i] * scale - n));
  result.rows.forEach((r, i) => {
    near(r.pred, numerators[i] / scale);
    near(r.err, errors[i] / scale);
    assert.equal(r.day, first + i);
    assert.equal(r.origin, weekly ? first - 1 : first + i - 1);
    assert.equal(r.cut, r.origin - Number(delay && r.origin >= 29));
  });
  near(result.mae, expected);
  near(errors.reduce((a, b) => a + b, 0) / (scale * 7), expected);
}
test("exact forecasts and MAE for every validation day and both versions of week 5", () => {
  compare(diary, 22, 0, false, false, 1, [3, 6, 5, 6, 7, 14, 17], 17 / 7);
  compare(diary, 22, 3, false, false, 3, [15, 26, 22, 27, 29, 49, 56], 23 / 21);
  compare(diary, 22, 7, false, false, 7, [24, 49, 44, 57, 66, 115, 135], 9 / 7);
  for (const data of [diary, spike]) {
    compare(data, 29, 0, false, false, 1, [6, 8, 9, 8, 8, 16, 20], data === diary ? 3 : 20 / 7);
    compare(data, 29, 3, true, false, 1, [8, 10, 11, 10, 10, 18, 22], data === diary ? 5 : 6 / 7);
  }
  compare(diary, 29, 3, false, false, 3, [24, 26, 23, 15, 16, 40, 51], 13 / 7);
  compare(diary, 29, 3, false, true, 3, [24, 30, 29, 20, 15, 40, 52], 16 / 7);
  compare(spike, 29, 3, false, false, 3, [24, 37, 40, 36, 30, 54, 66], 38 / 21);
  compare(spike, 29, 3, false, true, 3, [24, 30, 40, 37, 36, 54, 66], 38 / 21);
});
test("choice of window and weekly predictions cannot read held-out labels", () => {
  const guarded = new Proxy(diary, {
    get(arr, key) {
      if (typeof key === "string" && Number(key) >= 29) assert.fail("read day " + key);
      return arr[key];
    },
  });
  assert.equal(validate(guarded), 3);
  assert.equal(validate(spike), 3);
  assert.equal(validate(Array(29).fill(4)), 7);
  const altered = diary.slice();
  altered[30] += 90;
  for (let d = 29; d <= 35; d++) {
    near(score(altered, d, 3, 28).pred, score(diary, d, 3, 28).pred);
    for (const lag of [false, true]) {
      const delta = score(altered, d, 3, d - 1, lag).pred - score(diary, d, 3, d - 1, lag).pred;
      near(delta, d >= 31 + Number(lag) && d <= 33 + Number(lag) ? 30 : 0);
    }
  }
  // Filling an unavailable row can make the error shrink or grow.
  assert.ok(score(diary, 31, 3).err < score(diary, 31, 3, 30, true).err);
  assert.ok(score(diary, 32, 3).err > score(diary, 32, 3, 31, true).err);
});
test("calendar hides future values and preserves the dual role of the weekly anchor", () => {
  for (const t of [zh, en])
    for (const w of [3, 7])
      for (let step = 1; step <= 7; step++) {
        const render = (reveal) => config(t).fit.draw(t, { step, w, reveal });
        const hidden = render(0),
          shown = render(1);
        assert.deepEqual(hidden.f, shown.f);
        for (const [reveal, { plot, detail }] of [hidden, shown].entries()) {
          assert.equal((plot.match(/ts-unseen/g) || []).length, 8 - step - reveal);
          assert.equal((plot.match(/ts-anchor/g) || []).length, 1);
          assert.equal((plot.match(/ts-both/g) || []).length, w === 7 ? 1 : 0);
          assert.equal((plot.match(/ts-pair /g) || []).length, 2 * w - Number(w === 7));
          assert.equal((plot.match(/ts-target/g) || []).length, 1);
          assert.equal(detail.includes("?"), !reveal);
          if (t === en) assert.doesNotMatch(plot + detail, /\p{Script=Han}/u);
        }
      }
});
function auditSvg(plot) {
  const [W, H] = plot
    .match(/viewBox="0 0 (\d+) (\d+)" aria-label="[^"]+"/)
    .slice(1)
    .map(Number);
  assert.ok(W >= 220 && W <= 540);
  const boxes = [];
  for (const [, x, y, align, label] of plot.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)">([^<]+)<\/text>/g,
  )) {
    const span = label.length * 8;
    const a = +x - (align === "end" ? span : span / 2),
      b = a + span;
    assert.ok(a >= 0 && b <= W && +y >= 12 && +y + 3 <= H);
    for (const r of boxes) assert.ok(Math.abs(+y - r.y) >= 12 || a > r.b || b < r.a);
    boxes.push({ a, b, y: +y });
  }
  assert.equal(boxes.length, 11);
  for (const [, x, y, w, h] of plot.matchAll(
    /<rect [^>]*x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g,
  )) {
    assert.ok(+x >= 23 && +x + +w <= W && +y >= 0 && +y + +h <= H - 26);
  }
  for (const [, x, y, r] of plot.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    assert.ok(+x - r > 20 && +x + +r < W && +y - r > 0 && +y + +r < H - 21);
  }
  return { W, H };
}
test("chart geometry, per-day score and fixed versus rolling paths in both languages", () => {
  for (const t of [zh, en])
    for (const key of ["walk", "horizon"]) {
      const scene = config(t)[key];
      const options = scene.groups.reduce(
        (states, [field, , choices]) => states.flatMap((s) => choices.map(([v]) => ({ ...s, [field]: v }))),
        [scene.start],
      );
      for (const initial of options)
        for (let step = 1; step <= 7; step++)
          for (const width of [215, 245, 265, 320, 520, 720]) {
            const state = { ...initial, step };
            const frame = scene.draw(t, state, width),
              { plot, detail } = frame;
            assert.doesNotMatch(plot + detail, /undefined|NaN|Infinity|height="-|width="-/);
            if (t === en) assert.doesNotMatch(plot + detail, /\p{Script=Han}/u);
            const { W, H } = auditSvg(plot);
            if (key === "walk") {
              const bars = [...plot.matchAll(/data-day="(\d+)" data-method="(\d+)"[^>]+height="([^"]+)"/g)];
              assert.equal(bars.length, (state.test ? 2 : 3) * step);
              for (const [, day, w, h] of bars) {
                const r = score(diary, +day, +w);
                assert.ok(+day <= scene.first(state) + step - 1);
                assert.ok(!state.test || +w !== 7);
                assert.ok(Math.abs(+h - ((H - 40) * r.err) / 6) < 0.001);
              }
            } else {
              assert.equal((plot.match(/class="ts-used"/g) || []).length, 3);
              assert.equal(plot.includes('class="ts-waiting"'), !!state.late && step > 1);
              assert.equal(detail.includes("ts-leak"), !!state.late && step > 1);
              const lines = [...plot.matchAll(/<polyline points="([^"]+)"/g)];
              const expected = [
                frame.weekly.map((r) => r.pred),
                frame.daily.rows.map((r) => r.pred),
                frame.daily.rows.map((r) => r.actual),
              ];
              assert.equal(lines.length, 3);
              lines.forEach(([, coords], j) => {
                const points = coords.split(" ").map((p) => p.split(",").map(Number));
                assert.equal(points.length, j === 0 ? 7 : step);
                points.forEach(([x, y], i) => {
                  assert.ok(x > 22 && x < W - 8 && y > 8 && y < H - 24);
                  assert.ok(Math.abs(y - (H - 26 - ((H - 40) * expected[j][i]) / 24)) < 0.001);
                });
              });
            }
          }
    }
});

test("autoplay, keyboard, hidden tabs, reduced motion and reset keep all controls consistent", () => {
  const source = readFileSync(require.resolve("../docs/javascripts/series.js"), "utf8");
  for (const key of ["fit", "walk", "horizon"])
    for (const reduced of [false, true]) {
      let init, visible, visibility, motionChange, resize, timer, buttons;
      const parts = {};
      const element = () => ({
        dataset: {},
        clientWidth: 265,
        classList: { add() {} },
        setAttribute(k, v) {
          this[k] = v;
        },
      });
      const get = (s) => (parts[s] ??= element());
      const root = {
        ...element(),
        dataset: { series: key },
        querySelector: get,
        querySelectorAll() {
          return (buttons = Array.from(
            this.innerHTML.matchAll(/data-ts="([^"]+)" data-num="([^"]+)"/g),
            ([, ts, num]) => ({ ...element(), dataset: { ts, num } }),
          ));
        },
      };
      const document = {
        documentElement: { lang: "en" },
        hidden: false,
        querySelectorAll: () => [root],
        addEventListener(_, fn) {
          visibility = fn;
        },
        removeEventListener() {
          visibility = null;
        },
      };
      const motion = {
        matches: reduced,
        addEventListener(_, fn) {
          motionChange = fn;
        },
        removeEventListener() {
          motionChange = null;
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
            init = fn;
            fn();
          },
        },
        window: { matchMedia: () => motion },
        IntersectionObserver: class extends Observer {
          constructor(cb) {
            super();
            visible = (v) => cb([{ isIntersecting: v }]);
          }
        },
        ResizeObserver: class extends Observer {
          constructor(cb) {
            super();
            resize = cb;
          }
        },
        setTimeout(fn) {
          timer = fn;
          return 1;
        },
        clearTimeout() {
          timer = undefined;
        },
      });
      const play = get(".ts-play"),
        slider = get("input"),
        detail = get(".ts-reading"),
        plot = get(".ts-plot");
      const click = (key, n) => buttons.find((b) => b.dataset.ts === key && +b.dataset.num === n).onclick();
      const start = detail.innerHTML;
      assert.equal(timer, undefined);
      visible(true);
      if (reduced) {
        assert.equal(play.textContent, "Play");
        assert.equal(timer, undefined);
        play.onclick();
      }
      timer();
      if (key === "fit") {
        assert.equal(slider.value, 1);
        assert.ok(!detail.innerHTML.includes("?"));
        timer();
      }
      assert.equal(slider.value, 2);
      visible(false);
      assert.equal(timer, undefined);
      visible(true);
      document.hidden = true;
      visibility();
      assert.equal(timer, undefined);
      document.hidden = false;
      visibility();
      assert.equal(typeof timer, "function");
      slider.onfocus();
      assert.equal(timer, undefined);
      assert.equal(detail["aria-live"], "polite");
      slider.value = "5";
      slider.oninput();
      assert.equal(slider["aria-valuetext"], key === "horizon" ? "Day 33" : "Day 26");
      plot.clientWidth = 515;
      resize();
      if (key !== "fit") assert.match(plot.innerHTML, /viewBox="0 0 495 /);
      click("step", 7);
      if (key === "fit") {
        click("w", 7);
        click("reveal", 1);
        assert.ok(plot.innerHTML.includes("ts-both"));
      }
      if (key === "walk") {
        click("test", 1);
        assert.equal(slider["aria-valuetext"], "Day 35");
        assert.match(detail.innerHTML, /1\.86/);
      }
      if (key === "horizon") {
        click("late", 1);
        assert.match(detail.innerHTML, /2\.29/);
        click("shock", 1);
        assert.match(detail.innerHTML, /0\.86/);
      }
      play.onclick();
      timer();
      assert.equal(slider.value, 1);
      get("[data-reset]").onclick();
      assert.equal(start, detail.innerHTML);
      assert.equal(timer, undefined);
      play.onclick();
      motionChange();
      assert.equal(timer, undefined);
      play.onclick();
      document.querySelectorAll = () => [];
      init();
      visible(true);
      assert.equal(timer, undefined);
      assert.equal(motionChange, null);
      assert.equal(visibility, null);
    }
});
