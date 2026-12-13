// Run from the repository root with node --test DOC/tests/models.test.cjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../docs/javascripts/models.js");

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}

test("the reading plot and lesson 08 agree for every slider value", () => {
  const { loss, gradient, step, pages, predict } = model.reading;
  assert.deepEqual(pages.map((y, i) => predict(2, i) - y), [0, -1, 1, 1, -1]);
  for (let i = 0; i <= 300; i++) {
    const w = i / 100;
    close(loss(w), 0.8 + 11 * (w - 2) ** 2);
    close(gradient(w), 22 * (w - 2));
    close(step(w) - 2, (w - 2) / 2);
  }
});

test("positive rescaling preserves the angle, reversing the projection flips its sign", () => {
  const unit = model.projection(60, 1);
  const long = model.projection(60, 3);
  close(unit.cos, long.cos);
  close(long.x, 1.5);
  close(model.projection(90, 3).x, 0);
  close(model.projection(120, 3).x, -long.x);
});

test("the squared-error ranking flips at 35/6, absolute error never flips", () => {
  for (let i = 0; i <= 140; i++) {
    const t = i / 10;
    const { a, b } = model.regression(t);
    close(6 * (a.mse - b.mse), 35 - 6 * t);
    assert.ok(a.mae < b.mae);
  }
  const tie = model.regression(35 / 6);
  close(tie.a.mse, tie.b.mse);
  const { a, b } = model.regression(5);
  close(a.mse, 29 / 6);
  close(b.mse, 4);
  close(a.mae, 1.5);
  close(b.mae, 10 / 6);
});

test("each descent step scales the signed distance by 1 minus the learning rate", () => {
  for (const rate of [0.4, 1, 1.6, 2, 2.1]) {
    const path = model.descent(rate, 6);
    assert.equal(path.length, 7);
    path.forEach(({ w, loss }, k) => {
      close(w - 2, -2 * (1 - rate) ** k);
      close(loss, 2 * (1 - rate) ** (2 * k));
    });
  }
});

test("cutoffs include ties and preserve the two real anomalies", () => {
  const high = model.classification(95);
  const low = model.classification(40);
  assert.deepEqual([high.accuracy, high.precision, high.recall, high.cost], [0.98, null, 0, 20]);
  assert.deepEqual([low.accuracy, low.precision, low.recall, low.cost], [0.98, 0.5, 1, 2]);
  assert.equal(model.classification(41).recall, 0.5);
  let previous = 1;
  for (let cutoff = 0; cutoff <= 100; cutoff++) {
    const c = model.classification(cutoff);
    assert.equal(c.tp + c.fn, 2);
    assert.equal(c.tn + c.fp, 98);
    assert.ok(c.recall <= previous);
    previous = c.recall;
    for (const name of ["tp", "fp", "tn", "fn"]) {
      assert.equal(c.cells.filter((cell) => cell === name).length, c[name]);
    }
  }
});

test("analytic activation slopes agree with finite differences away from the corner", () => {
  const h = 1e-5;
  for (const [name, f, slope] of model.activations) {
    for (const x of [-4, -2, -0.001, 0, 0.001, 2, 4]) {
      if (name === "ReLU" && x === 0) assert.equal(slope(x), null);
      else close(slope(x), (f(x + h) - f(x - h)) / (2 * h));
    }
  }
  assert.deepEqual(
    model.activations.map(([, , slope]) => slope(0)),
    [0.25, 1, null, 0.5]
  );
});

test("every histogram accounts for the same 256 inputs, separating exact zeros", () => {
  for (let i = -40; i <= 40; i++) {
    const { groups, size, nonPositive } = model.distribution(i / 20);
    assert.equal(size, 256);
    for (const row of groups) {
      assert.equal(row.bins.length, 56);
      assert.equal(
        row.bins.reduce((a, b) => a + b),
        size
      );
      assert.ok(row.bins[8] >= row.zero);
      if (row.name === "ReLU") assert.equal(row.zero, nonPositive);
    }
  }
  const centered = model.distribution(0);
  assert.equal(centered.nonPositive, 128);
  assert.equal(centered.groups.find((row) => row.name === "ReLU").bins[8], 141);
  const shifted = model.distribution(-2);
  assert.equal(shifted.nonPositive, 248);
  assert.equal(shifted.groups.find((row) => row.name === "Sigmoid").weak, 52);
  assert.deepEqual(model.distribution(0), centered);
});

test("gradients include the input factor and match changes in the actual loss", () => {
  for (const [w, leak, target] of [
    [0.75, 0, -1],
    [0, 0, 0],
    [0, 0.1, -0.22],
    [1, 0, 0],
    [1.5, 0, 2],
  ]) {
    const h = 1e-5;
    const { dw } = model.chain(w, leak);
    close(dw, target);
    close(dw, (model.chain(w + h, leak).loss - model.chain(w - h, leak).loss) / (2 * h));
  }
  close(model.chain(0.85, 0).loss, 0.045);
});

test("a future value affects only the unmasked output", () => {
  for (const mask of [true, false]) {
    const plus = model.attention(mask, 9);
    const minus = model.attention(mask, -9);
    close(
      plus.weights.reduce((a, b) => a + b),
      1
    );
    assert.deepEqual(plus.weights, minus.weights);
    close(plus.output - minus.output, 18 * plus.weights[3]);
    close(plus.output, mask ? 1.231 : 6.812, 0.0005);
    close(minus.output, mask ? 1.231 : -6.118, 0.0005);
  }
  assert.equal(model.attention(true, 9).weights[3], 0);
});

test("sample reuse agrees with intersecting the original index sets", () => {
  for (let stride = 1; stride <= 12; stride++) {
    const train = Array.from({ length: 8 }, (_, i) => i);
    const test = train.map((i) => i + stride);
    const { overlap, gap } = model.windows(stride);
    assert.equal(overlap, train.filter((i) => test.includes(i)).length);
    assert.equal(8 - overlap + gap, stride);
  }
});
