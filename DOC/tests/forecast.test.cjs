const test = require("node:test");
const assert = require("node:assert/strict");
const { forecasts, losses, fitState } = require("../docs/javascripts/forecast.js");

test("the fifth observation is the last input available to both forecasts", () => {
  const history = [2, 5, 5, 7, 11];
  assert.deepEqual(forecasts(history), {
    fitted: [2, 4, 6, 8, 10], train: 0.8, line: 12, bend: 15,
  });
  assert.equal(forecasts([2, 5, 5, 7, 9]).bend, 11);
});

test("the two fixed forecasts trade places as the hidden outcome changes", () => {
  for (let n = 0; n <= 100; n++) {
    const p = n / 100;
    const { optimum, minimum, straight, broken } = losses(p, 0);
    assert.ok(Math.abs(optimum - (12 + 3 * p)) < 1e-10);
    assert.ok(Math.abs(minimum - 9 * p * (1 - p)) < 1e-10);
    assert.equal(Math.sign(straight - broken), Math.sign(n - 50));
    for (let a = 11; a <= 16; a += 0.25) {
      const { risk } = losses(p, a);
      assert.ok(Math.abs(risk - minimum - (a - optimum) ** 2) < 1e-10);
    }
  }
  assert.equal(losses(.5, 13.5).risk, 2.25);
  assert.equal(losses(.5, 14).risk, 2.5);
});

test("the linked fit, loss and tangent agree at every slider position", () => {
  for (let n = 100; n <= 300; n++) {
    const w = n / 100;
    const { pred, loss, grad } = fitState(w);
    assert.deepEqual(pred, [1, 2, 3, 4, 5].map(x => w * x));
    assert.ok(Math.abs(loss - (11 * (w - 2) ** 2 + 0.8)) < 1e-10);
    assert.ok(Math.abs(grad - 22 * (w - 2)) < 1e-10);
  }
});
