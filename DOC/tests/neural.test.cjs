const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../docs/javascripts/neural.js");
const { activations, chain } = require("../docs/javascripts/models.js");
const { activationValue } = require("../docs/javascripts/activation.js");
const fmt = (x, places = 3) => (Math.abs(x) < 0.5 * 10 ** -places ? 0 : x).toFixed(places).replace("-", "−");
const english = model.neuralLabs({ tr: (_, en) => en, fmt });
const chinese = model.neuralLabs({ tr: (zh) => zh, fmt });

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

test("XOR shows the two-off score and names the wrong input for assistive technology", () => {
  for (const labs of [english, chinese]) {
    const linear = labs.b19.draw(100, false, 300);
    const relu = labs.b19.draw(100, true, 680);
    assert.match(linear, /aria-label="[^"]*\(0,0\)"/);
    assert.match(linear, /\(0,0\) · u−2v<b>2\.00/);
    assert.match(relu, /aria-label="[^"]*(All correct|全部正确)"/);
    assert.match(relu, /\(0,0\) · u−2v<b>0\.00/);
    assert.match(labs.b19.draw(80, true, 300), /aria-label="[^"]*\(0,1\)"/);
  }
});

test("small SiLU slopes and input gradients retain their sign on every slider position", () => {
  const [, , slope] = activations.find(([name]) => name === "SiLU");
  assert.equal(activationValue(slope(-1.28), fmt), "−0.000334");
  assert.equal(activationValue(-2 * slope(-1.28), fmt), "0.000668");
  assert.equal(activationValue(0, fmt), "0");
  for (let i = -400; i <= 400; i++) {
    for (const g of [-2, 0, 1]) {
      const value = g * slope(i / 100);
      const shown = Number(activationValue(value, fmt).replaceAll("−", "-"));
      assert.equal(Math.sign(shown), Math.sign(value || 0));
    }
  }
});

test("bias and weight gradients change together between the two activation presets", () => {
  for (const [w, leak, db, dw] of [
    [0, 0.1, -0.11, -0.22],
    [0.75, 0, -0.5, -1],
  ]) {
    const actual = chain(w, leak);
    const lossAtBias = (b) => {
      const z = 2 * w + b;
      return ((z > 0 ? z : leak * z) - 1) ** 2 / 2;
    };
    const h = 1e-5;
    close(actual.dz, (lossAtBias(-1 + h) - lossAtBias(-1 - h)) / (2 * h));
    close(actual.dz, db);
    close(actual.dw, dw);
  }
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
    assert.equal(log[4].loss, 2);
    assert.equal(log[4].lossAfter, 0.5);
    assert.equal(log[6].g, reset ? 0 : -2);
    assert.equal(log[8].delta, 1 - target);
    assert.equal(log[9].w, expected);
    assert.equal(log[8].lossAfter, null);
    assert.equal(log[9].loss, 0.5);
    assert.equal(log[9].lossAfter, (expected - target) ** 2 / 2);
    assert.equal(log[9].g, log[8].g);
  }
  const frame = english.b22.draw(9, 0, 300);
  assert.match(frame, /L before/);
  assert.match(frame, /L after = 0\.125/);
  assert.match(frame, /L after = 1\.125/);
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

test("halving the rate on step two preserves the first step and the second velocity", () => {
  const schedule = english.b23.options.choices.find(([label]) => String(label).includes("→"))[1];
  assert.equal(model.rateAt(schedule, 1), 0.1);
  assert.equal(model.rateAt(schedule, 24), 0.05);
  for (const method of ["sgd", "momentum", "adam"]) {
    const base = model.optimize(2, 0.1, method);
    const half = model.optimize(2, schedule, method);
    assert.deepEqual(base[1], half[1]);
    for (const j of [0, 1]) close(half[2][j], (base[1][j] + base[2][j]) / 2);
  }
  for (const [rate, v, y] of [
    [0.1, 2.4, -0.84],
    [schedule, 2.4, -0.72],
    [0.05, 15.2, -0.56],
  ]) {
    const frame = english.b23.draw(2, rate, 300);
    assert.ok(frame.includes("v<sub>y</sub> = " + fmt(v) + " · y = " + fmt(y)));
  }
});

test("a second sample can change batch normalization but leaves row statistics alone", () => {
  close(model.norm(1, false).output, 0);
  close(model.norm(3, false).output, -1, 0.00001);
  for (let b = 1; b <= 9; b++) close(model.norm(b, true).output, -1 / Math.sqrt(2 / 3 + 1e-5));
});

test("BatchNorm exposes the small-variance regime while LayerNorm stays unchanged", () => {
  const { options, draw } = english.b24a;
  assert.ok(options.stops.includes(1.001));
  assert.equal(options.display(1.001), "1.001");
  const near = model.norm(1.001, false);
  close(near.variance, 2.5e-7, 1e-15);
  close(near.output, -1 / Math.sqrt(41));
  close(model.norm(0, false).output, 1, 0.00003);
  close(model.norm(1.001, true).output, model.norm(9, true).output);
  const frame = draw(1.001, "bn", 300);
  assert.match(frame, /2\.50e-7/);
  assert.match(frame, /−0\.156/);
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
