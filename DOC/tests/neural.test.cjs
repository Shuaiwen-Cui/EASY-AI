const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../docs/javascripts/neural.js");

function close(a, b, atol = 1e-9) {
  assert.ok(Math.abs(a - b) < atol, `${a} != ${b}`);
}

test("ReLU gives the XOR truth table and the linear hidden layer fails on 00", () => {
  assert.deepEqual(
    model.xor(1, true).map((d) => d.score),
    [0, 1, 1, 0]
  );
  assert.equal(model.xor(1, false)[0].score, 2);
});

test("skipping reset reverses the second SGD update or causes overshoot", () => {
  for (const [target, reset, expected] of [
    [0, true, 0.5],
    [0, false, 1.5],
    [2, true, 1.5],
    [2, false, 2.5],
  ]) {
    const log = model.training(9, target, reset);
    assert.equal(log[4].w, 1);
    assert.equal(log[6].g, reset ? 0 : -2);
    assert.equal(log[8].delta, 1 - target);
    assert.equal(log[9].w, expected);
  }
});

test("quadratic optimizer trajectories match independent PyTorch computations", () => {
  for (const [name, first, last] of [
    ["sgd", 4.5, 0.0127],
    ["momentum", 4.5, 0.0012],
    ["adam", 8.19425, 0.2822],
  ]) {
    const path = model.optimize(24, 0.1, name);
    close(model.loss(path[1]), first, 1e-7);
    close(model.loss(path[24]), last, 0.00005);
  }
  close(model.optimize(2, 0.1, "momentum")[2][1], -0.84);
});

test("a second sample can change batch normalization but leaves row statistics alone", () => {
  close(model.norm(1, false).output, 0);
  close(model.norm(3, false).output, -1, 0.00001);
  for (let b = 1; b <= 9; b++) close(model.norm(b, true).output, -1 / Math.sqrt(2 / 3 + 1e-5));
});

test("both convolution settings produce nine patches with different boundary responses", () => {
  for (const [pad, expected] of [
    [false, [3, 3, 0, 3, 3, 0, 3, 3, 0]],
    [true, [0, 2, -2, 0, 3, -3, 0, 2, -2]],
  ]) {
    const { input, patches } = model.conv(0, pad);
    assert.deepEqual(
      patches.map((p) => p.result),
      expected
    );
    for (const p of patches) assert.ok(p.cells.every((i) => i >= 0 && i < input.length));
  }
});

test("changing the pooling stride changes spatial information", () => {
  assert.deepEqual(model.pool(0, "max").output, model.pool(1, "max").output);
  assert.deepEqual(model.pool(2, "max").output, [1, 9, 1, 1]);
  assert.equal(model.pool(0, "mean").output[0], 3);
  assert.equal(model.pool(5, "overlap").output.filter((x) => x === 9).length, 4);
});

test("retention is multiplicative, and changing f only changes the LSTM cell", () => {
  for (const f of [0.5, 0.95, 0.99]) {
    const [r, c, h] = model.memory(12, f)[12];
    close(c, f ** 12);
    close(h, 0.8 ** 12);
    close(r, 0.010746757279922909);
  }
});
