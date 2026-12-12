const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { example, merge, summarize, tileAt } = require("../docs/javascripts/streaming.js");

function near(got, want, tolerance = 1e-12) {
  assert.ok(Math.abs(got - want) < tolerance, "Expected " + want + " but got " + got);
}

test("lesson 29 row, local sums, rescaled contributions and the wrong answer", () => {
  const e = example();
  const [a, b] = e.local;
  near(a.m, Math.SQRT1_2);
  near(a.l, 1 + Math.exp(-Math.SQRT2));
  near(a.u, 2);
  near(b.m, Math.SQRT2);
  near(b.l, 1);
  near(b.u, 1);
  near(e.scaled[0].factor, Math.exp(-Math.SQRT1_2));
  near(e.scaled[1].factor, 1);
  near(e.scaled[0].l, 0.612941941499002);
  near(e.scaled[0].u, 0.98613738279048);
  near(e.total.l, 1.612941941499002);
  near(e.total.u, 1.98613738279048);
  near(e.output, 1.2313756197229548);
  near(e.wrong, 1.3374248223228096);
  near(e.scaled[0].factor / e.total.l, 0.3056952501753607, 1e-7);
});

test("all mask and score-shift settings match a direct softmax of unshifted scores", () => {
  for (const mask of [true, false]) {
    const { scores, values } = example(mask);
    const weights = scores.map((x) => Math.exp(x));
    const direct = weights.reduce((s, w, i) => s + w * values[i], 0) / weights.reduce((s, w) => s + w, 0);
    for (const shift of [0, 1000]) {
      const e = example(mask, shift);
      near(e.output, direct);
      near(e.output, mask ? 1.2313756197229548 : 6.811750044384885);
      if (shift) assert.equal(Math.exp(e.scores[0]), Infinity);
      for (const { factor } of e.scaled) assert.ok(factor > 0 && factor <= 1);
      near(e.wrong, example(mask).wrong);
    }
  }
});

test("empty or entirely masked tiles are identities, including an all-masked row", () => {
  assert.equal(summarize([], []), null);
  const empty = summarize([-Infinity, -Infinity], [1, 2]);
  assert.equal(empty, null);
  assert.equal(merge(empty, empty), null);
  const valid = summarize([3], [9]);
  assert.deepEqual(merge(empty, valid), valid);
  assert.deepEqual(merge(valid, empty), valid);
  assert.deepEqual(summarize([3, -Infinity], [9, -100]), valid);
});

test("signed values, multiple maxima, underflow, partition widths and reading orders", () => {
  const s = [-Infinity, -Infinity, 1000, 1000, -400, 1002, 1000, 1003, -Infinity, 1001, 1003];
  const v = [-20, 99, 6, 2, -3, 10, 0, -9, 7, -1, -8];
  const ref = summarize(s, v);
  for (let width = 1; width <= s.length; width++) {
    const parts = [];
    for (let i = 0; i < s.length; i += width)
      parts.push(summarize(s.slice(i, i + width), v.slice(i, i + width)));
    for (const order of [parts, [...parts].reverse()]) {
      const x = order.reduce(merge, null);
      near(x.m, ref.m);
      near(x.u, ref.u);
      near(x.l, ref.l);
      near(x.u / x.l, ref.u / ref.l);
    }
  }
});

test("finite precision can lose a small contribution when the order changes", () => {
  const divide = (values) => {
    const state = values.map((v) => summarize([0], [v])).reduce(merge, null);
    return state.u / state.l;
  };
  assert.equal(divide([1e16, 1, -1e16]), 0);
  assert.equal(divide([1e16, -1e16, 1]), 1 / 3);
});

test("both diagrams cover every score once, the tiled scratch buffer stays constant", () => {
  for (const n of [256, 512, 1024]) {
    for (const b of [64, 128]) {
      const cells = new Set();
      const { steps } = tileAt(n, b, 0);
      for (let i = 0; i < steps; i++) {
        const t = tileAt(n, b, i);
        assert.equal(t.width, n / b);
        assert.equal(t.row, Math.floor(i / t.width) + 1);
        assert.equal(t.col, (i % t.width) + 1);
        cells.add([t.row, t.col].join(","));
        assert.equal(t.stored, (i + 1) * b * b);
        assert.equal(t.scratch, b * b);
      }
      assert.equal(cells.size, (n / b) ** 2);
      assert.equal(tileAt(n, b, steps - 1).stored, n * n);
    }
  }
  assert.equal((tileAt(256, 64, 15).stored * 2) / 1024, 128);
  assert.equal((tileAt(512, 64, 63).stored * 2) / 1024, 512);
});

test("bilingual articles exercise the same two scenes and reproducible Python experiment", () => {
  const snippets = ["en", "zh"].map((lang) => {
    const source = readFileSync(resolve(__dirname, "../docs/TOPICS/attention." + lang + ".md"), "utf8");
    assert.deepEqual(
      [...source.matchAll(/^## .+ \{ #([a-z]+) \}/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...source.matchAll(/data-streaming="(\w+)"/g)].map((m) => m[1]),
      ["row", "tiles"]
    );
    const keys = source.match(/<div class="ai-quiz"[\s\S]+?<\/div>/g)
      .map(group => group.match(/<button[^>]*>/g).map(b => b.includes('data-correct="true"')));
    assert.deepEqual(keys, [[false, true, false], [false, false, true], [true, false, false]]);
    const python = source.match(/```python\r?\n([\s\S]+?)```/);
    assert.ok(python && python[1].includes("assert isclose"));
    return python[1];
  });
  assert.equal(snippets[0], snippets[1]);
});
