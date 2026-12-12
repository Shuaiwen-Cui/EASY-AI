"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const { steps, rank, mix, config } = require("../docs/javascripts/svd.js");

const near = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const pair = (a, b) => a.forEach((v, i) => near(v, b[i]));
const dot = ([x, y], [a, b]) => x * a + y * b;
const sub = (v, w) => v.map((x, i) => x - w[i]);
const norm2 = (v) => dot(v, v);
const rad = (deg) => (deg * Math.PI) / 180;
const zh = (z) => z,
  en = (_, e) => e;

test("two clockwise turns and a stretch reproduce both columns and every input direction", () => {
  const h = 1 / Math.sqrt(2);
  pair(steps(0, 0).y, [1, 0]);
  pair(steps(100, 0).y, [h, -h]);
  pair(steps(200, 0).y, [3 * h, -h]);
  pair(steps(300, 0).y, [1, -2]);
  pair(steps(300, 90).y, [2, -1]);
  pair(steps(300, 45).y, [3 * h, -3 * h]);
  pair(steps(300, 135).y, [h, h]);
  for (let i = 0; i < 360; i++) {
    const {
      x: [x, y],
      y: pen,
    } = steps(300, i);
    pair(pen, [x + 2 * y, -2 * x - y]);
    near(norm2(pen), 1 + 8 * ((x + y) * h) ** 2);
  }
});

test("every interpolated frame keeps the axes orthogonal and transports the tracked point with the rim", () => {
  for (let i = 0; i <= 300; i++) {
    const { first, second, x, y } = steps(i, 17);
    near(dot(first, second), 0);
    const length = i <= 100 ? 1 : i >= 200 ? 3 : 1 + (i - 100) / 50;
    near(norm2(first), length ** 2);
    near(norm2(second), 1);
    near(first[0] * second[1] - first[1] * second[0], length);
    const a = (x[0] + x[1]) / Math.sqrt(2),
      b = (x[1] - x[0]) / Math.sqrt(2);
    pair(
      y,
      first.map((v, j) => a * v + b * second[j]),
    );
  }
});

test("the ruler gives perpendicular feet, preserves energy accounting and minimizes error at the leading axis", () => {
  for (const minor of [0, 1, 3]) {
    for (let phi = 0; phi <= 180; phi++) {
      const { dir, first, second, project, d1, d2, total, radius } = rank(phi, minor);
      for (const q of [first, second]) {
        const foot = project(q);
        const residual = sub(q, foot);
        near(dot(dir, residual), 0);
        pair(project(foot), foot);
        assert.ok(Math.hypot(...foot) <= radius + 1e-10);
        near(norm2(residual), q === first ? d1 : d2);
      }
      near(d1, 9 * Math.sin(rad(phi)) ** 2);
      near(d2, minor ** 2 * Math.cos(rad(phi)) ** 2);
      near(total + radius ** 2, 9 + minor ** 2);
      assert.ok(total >= minor ** 2 - 1e-12);
      // Independently score the entries relative to the two standard input columns.
      if (minor === 1) {
        const columns = [
          [1, -2],
          [2, -1],
        ];
        near(
          total,
          columns.reduce((s, v) => s + norm2(sub(v, project(v))), 0),
        );
        if (phi === 0) for (const v of columns) pair(project(v), [1.5, -1.5]);
      }
      if (minor === 3) near(total, 9);
    }
  }
  near(rank(0, 1).total, 1);
  near(rank(45, 1).total, 5);
  near(rank(90, 1).total, 9);
  near(rank(0, 0).total, 0);
  near(rank(90, 0).radius, 0);
});

test("changing 3 to 2 ties on worst single stroke but doubles the squared Frobenius cost", () => {
  let sum = 0;
  for (let i = 0; i < 360; i++) {
    const {
      x: [x, y],
      y: pen,
    } = steps(300, i);
    const residual = sub(pen, [x + y, -x - y]);
    near(norm2(residual), 1);
    if (i === 0 || i === 90) sum += norm2(residual);
  }
  near(sum, 2);
});

test("sample weights decide the best output line, with a tie in every direction at ten percent", () => {
  assert.deepEqual(mix(5), { keep1: 0.95, keep2: 0.45 });
  assert.deepEqual(mix(50), { keep1: 0.5, keep2: 4.5 });
  const lines = Array.from({ length: 181 }, (_, angle) => rank(angle, 1));
  for (let count = 0; count <= 100; count++) {
    const { keep1, keep2 } = mix(count);
    const scores = lines.map(({ d1, d2 }) => (count * d1 + (100 - count) * d2) / 100);
    near(Math.min(...scores), Math.min(keep1, keep2));
    near(scores[0], keep1);
    near(scores[90], keep2);
    if (count === 10) scores.forEach((v) => near(v, 0.9));
    if (count === 50) scores.forEach((v, i) => near(v, lines[i].total / 2));
    assert.equal(Math.sign(keep1 - keep2), Math.sign(10 - count));
  }
});

test("both languages produce labeled SVG, correct counts and finite readings at every setting", () => {
  for (const lang of [zh, en]) {
    const scenes = config(lang);
    assert.deepEqual(Object.keys(scenes), ["steps", "rank", "mix"]);
    for (const [key, info] of Object.entries(scenes)) {
      for (const option of info.extra.length ? info.extra : [undefined]) {
        for (let i = 0; i <= info.marks[info.marks.length - 1]; i++) {
          const { caption, plot, details } = info.draw(lang, i, option);
          assert.ok(caption.length > 0);
          assert.match(plot, /role="img" aria-label="[^"]+"/);
          assert.match(details, /sv-row/);
          assert.doesNotMatch(plot + details + caption, /NaN|undefined|Infinity|width:-|height:-/);
          const size = key === "mix" ? 210 : 276;
          assert.ok(plot.includes('viewBox="0 0 ' + size + " " + size + '"'));
          for (const [, s] of plot.matchAll(/\b(?:x|x1|x2|y|y1|y2|cx|cy)="([^"]+)"/g)) {
            assert.ok(+s >= 0 && +s <= size);
          }
          if (key === "rank") {
            const match = details.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/);
            assert.ok(match);
            near(+match[1], 28 + i);
            near(+match[2], 70 - 6.4 * rank(i, option).total, 0.00051);
            assert.ok(details.includes('viewBox="0 0 236 94" role="img" aria-label="'));
          }
          if (key === "mix") {
            assert.equal((plot.match(/<circle/g) || []).length, i);
            assert.equal((plot.match(/<rect/g) || []).length, 100 - i);
            assert.equal(details.includes(lang("所有方向打平", "Every line ties")), i === 10);
          }
          if (lang === en) assert.doesNotMatch(details + caption + plot, /[\u4e00-\u9fff]/);
        }
      }
    }
  }
});

test("manual input, replay, reduced motion, offscreen pause and page changes control all three players", () => {
  const source = readFileSync(require.resolve("../docs/javascripts/svd.js"), "utf8");
  for (const scene of ["steps", "rank", "mix"]) {
    for (const reduced of [false, true]) {
      let onView, onMotion, onPage, onVisibility, timer;
      const element = () => ({
        dataset: {},
        setAttribute(k, v) {
          this[k] = v;
        },
      });
      const controls = {};
      const get = (key) => (controls[key] ??= element());
      let marks;
      const root = {
        ...element(),
        dataset: { svd: scene },
        classList: { add() {} },
        querySelector: get,
        querySelectorAll() {
          marks = Array.from(
            this.innerHTML.matchAll(/data-sv="(\w+)" data-num="(\d+)"/g),
            ([_, sv, num]) => ({ ...element(), dataset: { sv, num } }),
          );
          return marks;
        },
      };
      const doc = {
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
      vm.runInNewContext(source, {
        document: doc,
        document$: {
          subscribe(fn) {
            onPage = fn;
            fn();
          },
        },
        window: { matchMedia: () => motion },
        IntersectionObserver: class {
          constructor(fn) {
            onView = fn;
          }
          observe() {}
          disconnect() {}
        },
        setTimeout(fn) {
          timer = fn;
          return 1;
        },
        clearTimeout() {
          timer = undefined;
        },
      });
      const play = get(".sv-play"),
        slider = get("input"),
        details = get(".sv-details");
      const move = (visible) => onView([{ isIntersecting: visible }]);
      const last = marks.filter((b) => b.dataset.sv === "v").pop();
      const original = details.innerHTML;
      assert.equal(timer, undefined);
      move(true);
      if (reduced) {
        assert.equal(timer, undefined);
        assert.equal(play.textContent, "Play");
        play.onclick();
      }
      assert.equal(details["aria-live"], "off");
      timer();
      assert.ok(slider.value > 0);
      move(false);
      assert.equal(timer, undefined);
      move(true);
      assert.equal(typeof timer, "function");
      doc.hidden = true;
      onVisibility();
      assert.equal(timer, undefined);
      doc.hidden = false;
      onVisibility();
      assert.equal(typeof timer, "function");
      slider.onfocus();
      assert.equal(timer, undefined);
      slider.value = "5";
      slider.oninput();
      assert.equal(play.textContent, "Play");
      assert.equal(details["aria-live"], "polite");
      assert.ok(slider["aria-valuetext"]);
      last.onclick();
      assert.equal(last["aria-pressed"], "true");
      assert.equal(slider.value, +last.dataset.num);
      play.onclick();
      timer();
      assert.equal(slider.value, 0);
      marks.at(-1).onclick();
      assert.equal(timer, undefined);
      get("[data-reset]").onclick();
      assert.equal(details.innerHTML, original);
      play.onclick();
      onMotion();
      assert.equal(timer, undefined);
      play.onclick();
      doc.querySelectorAll = () => [];
      onPage();
      assert.equal(timer, undefined);
      assert.equal(onMotion, null);
      assert.equal(onVisibility, null);
      move(true);
      assert.equal(timer, undefined);
    }
  }
});
