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

test("one shared kernel visits all three sites before a gradient step", () => {
  const expected = [
    [0, 0, -1],
    [0, -1, -2],
    [0, -1, -2],
    [0, 0, -0.5],
    [0, -0.25, -0.75],
    [0.75, 0.5, 0],
  ];
  for (let i = 0; i < 6; i++) {
    const k = i + (i < 3 ? 1 : 2),
      state = model.filterStep(k, true);
    assert.deepEqual(state.weights, i < 3 ? [0, 0, 0] : [0, 0.25, 0.5]);
    assert.deepEqual(state.subtotal, expected[i]);
  }
  const first = model.filterStep(4, true);
  assert.equal(first.subtotal, null);
  assert.equal(first.loss, 0.4375);
  assert.deepEqual(
    first.patches.map((p) => p.prediction),
    [0.5, 0.75, 0.75]
  );
  const second = model.filterStep(8, true);
  assert.deepEqual(second.weights, [-0.1875, 0.125, 0.5]);
  assert.equal(second.patches[2].prediction, 0.4375);
  assert.equal(second.loss, 0.291015625);
  assert.equal(model.filterStep(0, true).loss, 1);
});

test("every spatial subtotal matches a finite difference of the selected patch losses", () => {
  const h = 1e-5;
  for (const useFlat of [false, true]) {
    for (const k of [1, 2, 3, 5, 6, 7]) {
      const { subtotal, weights, count } = model.filterStep(k, useFlat);
      const partial = ([a, b, c]) =>
        [(c - 1) ** 2, (b + c - 1) ** 2, useFlat ? (a + b + c) ** 2 : 0]
          .slice(0, count)
          .reduce((s, u) => s + 0.5 * u, 0);
      for (let j = 0; j < 3; j++) {
        const probe = (delta) => partial(weights.map((v, i) => v + (i === j ? delta : 0)));
        close(subtotal[j], (probe(h) - probe(-h)) / (2 * h));
      }
    }
  }
});

test("an unsupervised bright patch still has an output but supplies no gradient", () => {
  const missing = model.filterStep(7, false);
  assert.deepEqual(missing.subtotal, [0, -0.25, -0.75]);
  assert.equal(missing.patches[2].target, null);
  assert.equal(missing.patches[2].contribution, null);
  assert.equal(missing.patches[2].error, null);
  assert.equal(missing.patches[2].prediction, 0.75);
  assert.deepEqual(model.filterStep(8, false).weights, [0, 0.3125, 0.6875]);
  for (const a of [-3, 0, 4]) {
    const state = model.filterProbe([a, 0, 1], false);
    assert.equal(state.loss, 0);
    assert.equal(state.patches[2].prediction, 1 + a);
    assert.equal(model.filterProbe([a, 0, 1], true).loss, (a + 1) ** 2 / 2);
  }
});

test("the fast-forward repeats 128 real updates, and test targets never affect weights", () => {
  for (const useFlat of [true, false]) {
    let a = 0,
      b = 0,
      c = 0;
    for (let n = 0; n < 128; n++) {
      const A = c - 1,
        B = b + c - 1,
        C = useFlat ? a + b + c : 0;
      a -= C / 4;
      b -= (B + C) / 4;
      c -= (A + B + C) / 4;
    }
    const trained = model.filterStep(9, useFlat),
      flipped = model.filterStep(10, useFlat);
    assert.equal(trained.updates, 128);
    trained.weights.forEach((v, i) => close(v, [a, b, c][i]));
    assert.ok(trained.loss > 0 && trained.loss < 1e-9);
    assert.deepEqual(flipped.weights, trained.weights);
    assert.deepEqual(flipped.pixels, [1, 1, 1, 0, 0]);
    assert.deepEqual(
      flipped.patches.map((p) => p.target),
      [0, -1, -1]
    );
    assert.ok(flipped.patches.every((p) => p.contribution === null));
    const expected = useFlat ? [0, -1, -1] : [1, 0, 0];
    flipped.patches.forEach((p, i) => close(p.prediction, expected[i], 1e-5));
    close(flipped.loss, useFlat ? 0 : 1.5, 1e-5);
  }
});

test("the b25a player can restore every gradient, update and test frame in either language", () => {
  const { frames } = require("../docs/javascripts/models.js");
  for (const {
    b25a: { options: o, draw },
  } of [english, chinese]) {
    assert.deepEqual(
      o.choices.map((pair) => pair[1]),
      [true, false]
    );
    assert.deepEqual(o.stops, [4, 7, 9, 10]);
    assert.equal(o.initial, 0);
    for (let k = 0; k <= 10; k++) {
      for (const [mode, [, choice]] of o.choices.entries()) {
        const url = new URL(frames.url("https://example.org/BASICS/25/", "b25a", k, mode));
        assert.equal(url.hash, "#figure-b25a");
        assert.deepEqual(frames.read(url.search, "b25a", o), { x: k, mode });
        const s = model.filterStep(k, choice);
        for (const w of [240, 265, 300, 680, 860]) {
          const html = draw(k, choice, w);
          assert.match(html, /<svg role="img" aria-label="[^"]+"/);
          assert.doesNotMatch(html, /NaN|Infinity|undefined|(?:width|height)="-/);
          const n = s.count - (s.count === 3 && !choice ? 1 : 0);
          assert.equal((html.match(/<path d="M [^"]+ C /g) || []).length, 3 + n);
          for (const [, x, y, width, height] of html.matchAll(
            /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
          )) {
            assert.ok(
              +x >= 1 && +y >= 1 && Number(x) + Number(width) <= w - 1 && Number(y) + Number(height) <= 302
            );
          }
          // Even the longest numeric label stays inside its top weight box.
          for (const [, width] of html.matchAll(/<rect x="[^"]+" y="23" width="([^"]+)" height="28"/g)) {
            assert.ok(+width >= 40);
          }
          const top = [...html.matchAll(/<rect x="([^"]+)" y="23" width="([^"]+)" height="28"/g)].slice(-3);
          assert.ok(+top[0][2] >= 52);
          if (k === 7 && choice) assert.match(html, /−0\.5 − 0\.25 \+ 0\.75 = 0/);
          if (k === 8 && !choice) assert.match(html, /0\.6875/);
          if (k === 9) assert.match(html, /&lt;0\.0001/);
          if (k === 10 && !choice) assert.match(html, /≈ 1\.5/);
        }
      }
    }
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

test("a constant rate stalls near ησ²/(2−η)/2 while decayed schedules settle lower", () => {
  const sigma = 0.3, eta = 0.5;
  const flat = model.scheduleRun("constant");
  const theory = (eta * sigma * sigma) / (2 - eta) / 2;
  close(flat.expected[100], theory, 1e-9);
  // The single noisy run should hover around the same plateau once the start is forgotten.
  const tail = flat.loss.slice(30);
  const mean = tail.reduce((a, b) => a + b, 0) / tail.length;
  assert.ok(mean > theory / 2 && mean < theory * 2, `${mean} vs ${theory}`);
  // Uniform noise on [−σ√3, σ√3] has variance σ², so the recursion matches a Monte Carlo average.
  let seed = 7, acc = 0;
  for (let r = 0; r < 4000; r++) {
    let w = 4;
    for (let t = 0; t < 100; t++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      w -= model.scheduleRate("cosine", t) * (w + sigma * Math.sqrt(3) * (2 * (seed / 2 ** 32) - 1));
    }
    acc += (w * w) / 2;
  }
  const cos = model.scheduleRun("cosine").expected[100];
  assert.ok(Math.abs(acc / 4000 - cos) < 0.15 * cos, `${acc / 4000} vs ${cos}`);
  for (const kind of ["step", "cosine"]) {
    const run = model.scheduleRun(kind);
    assert.ok(run.tail < flat.tail / 4, kind);
    assert.equal(run.eta.length, 100);
    assert.ok(run.eta.every((e) => e >= 0 && e <= 0.5));
  }
  assert.equal(model.scheduleRate("cosine", 0), 0.05);
  assert.equal(model.scheduleRate("cosine", 9), 0.5);
  assert.ok(model.scheduleRate("cosine", 99) < 0.001);
  for (const lab of [english, chinese])
    for (const [, kind] of lab.b23c.options.choices)
      for (const t of [0, 10, 50, 99, 100]) assert.doesNotMatch(lab.b23c.draw(t, kind, 320), /NaN|undefined|Infinity/);
});

test("clipping by norm keeps direction, clipping by value bends it, both cap the spike", () => {
  const spike = model.clipGradients[3];
  const n = model.clip(spike, 3, "norm"), v = model.clip(spike, 3, "value");
  close(Math.hypot(...n), 3);
  close(n[1] / n[0], spike[1] / spike[0]);
  assert.deepEqual(v, [2, 3]);
  assert.deepEqual(model.clip([0.6, 0.8], 3, "norm"), [0.6, 0.8]);
  for (const lab of [english, chinese])
    for (const [, m] of lab.b24c.options.choices)
      for (const c of [0.5, 3, 9]) assert.doesNotMatch(lab.b24c.draw(c, m, 300), /NaN|undefined|Infinity|height="-/);
});

test("separable convolution counts k²C_in + C_in·C_out weights and draws one cell per kernel", () => {
  for (const k of [3, 5])
    for (const c of [1, 4, 16]) {
      const view = english.b26c.draw(c, k, 420);
      const values = [...view.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
      assert.deepEqual(values.slice(0, 2).map(Number), [k * k * 4 * c, k * k * 4 + 4 * c]);
      close(Number(values[2]), 1 / c + 1 / (k * k), 6e-4);
      assert.equal((view.match(/<rect /g) || []).length, 4 * c + 4);
      assert.doesNotMatch(chinese.b26c.draw(c, k, 260), /NaN|undefined/);
    }
});

test("IoU, greedy NMS and COCO-style AP agree with hand calculations", () => {
  close(model.iou([0, 0, 2, 2], [1, 0, 3, 2]), 1 / 3);
  close(model.iou([15, 11, 47, 45], [27, 13, 59, 47]), 640 / 1536);
  const { close: near, apart } = model.detectionScenes;
  assert.deepEqual(model.nms(near.boxes, 0.3).kept, [0]);
  assert.deepEqual(model.nms(near.boxes, 0.5).kept, [0, 3]);
  assert.equal(model.nms(near.boxes, 0.7).kept.length, 5);
  assert.deepEqual(model.nms(apart.boxes, 0.3).kept, [0, 3]);
  // Every kept box at t = 0.5 matches a different cat; at t = 0.7 three are extras.
  const hits = (t) => model.matchBoxes(near.boxes, model.nms(near.boxes, t).kept, near.truth).filter((m) => m.object >= 0).length;
  assert.deepEqual([hits(0.3), hits(0.5), hits(0.7)], [1, 2, 2]);
  close(model.averagePrecision(0.5).ap, 1);
  close(model.averagePrecision(0.75).ap, 2 / 3);
  close(model.cocoAP(), (1 + 5 * (2 / 3) + 3 * (1 / 3)) / 10);
  for (const lab of [english, chinese]) {
    for (const [, scene] of lab.b26d.options.choices)
      for (const t of [0.1, 0.45, 0.9]) assert.doesNotMatch(lab.b26d.draw(t, scene, 300) + lab.b26d.draw(t, scene, 680), /NaN|undefined|width="-/);
    for (const t of [0.3, 0.5, 0.95]) assert.doesNotMatch(lab.b26e.draw(t, null, 300) + lab.b26e.draw(t, null, 680), /NaN|undefined|width="-/);
  }
});

test("float formats match IEEE limits, round half to even and agree with Math.fround", () => {
  const fp16 = model.floatLimits("fp16");
  assert.equal(fp16.max, 65504);
  assert.equal(fp16.minNormal, 2 ** -14);
  assert.equal(fp16.minSub, 2 ** -24);
  assert.equal(model.roundFloat(65519, "fp16").value, 65504);
  assert.equal(model.roundFloat(65520, "fp16").kind, "overflow");
  assert.equal(model.roundFloat(2 ** -25, "fp16").kind, "underflow");
  assert.equal(model.roundFloat(1.5 * 2 ** -25, "fp16").value, 2 ** -24);
  assert.equal(model.roundFloat(Math.PI, "bf16").value, 3.140625);
  assert.equal(model.floatBits(1, "fp16").join(""), "0011110000000000");
  assert.equal(model.floatBits(65504, "fp16").join(""), "0111101111111111");
  assert.equal(model.floatBits(1, "bf16").join(""), "0011111110000000");
  for (let k = -40; k <= 38; k += 0.37) {
    const x = 1.2345 * 10 ** k;
    assert.equal(model.roundFloat(x, "fp32").value, Math.fround(x), String(x));
  }
  // A weight of 1 cannot absorb an update of 1e-4 in FP16: the spacing near 1 is 2^-10.
  assert.equal(model.roundFloat(1 + 1e-4, "fp16").value, 1);
  assert.notEqual(model.roundFloat(1 + 1e-4, "fp32").value, 1);
});

test("loss scaling moves FP16 gradients out of underflow until the largest ones overflow", () => {
  const at = (k, f = "fp16") => model.scaledGradients(f, k);
  assert.ok(at(0).under > 0.1 && at(0).subnormal > 0.8);
  assert.ok(at(16).under < 1e-6 && at(16).over < 1e-6 && at(16).normal > 0.99);
  assert.ok(at(30).over > 0.05);
  for (const k of [0, 16, 30]) assert.equal(at(k, "bf16").normal, 1);
  for (const k of [0, 8, 16, 24, 30]) {
    const f = at(k);
    assert.ok(Math.abs(f.under + f.subnormal + f.normal + f.over - 1) < 1e-12);
  }
});

test("the linear VAE closed form minimizes the β-ELBO and collapses at β = v", () => {
  for (const beta of [0.01, 0.3, 1, 3, 4.9, 5, 8]) {
    const m = model.linearVAE(beta);
    const best = model.vaeLoss(m.a, m.b, m.s2, beta);
    // No nearby setting does better.
    for (const [da, db, ds] of [[0.01, 0, 0], [-0.01, 0, 0], [0, 0.01, 0], [0, -0.01, 0], [0, 0, 0.01], [0, 0, -0.005], [0.01, 0.01, 0]])
      assert.ok(model.vaeLoss(m.a + da, m.b + db, Math.max(1e-6, m.s2 + ds), beta) >= best - 1e-12, beta + "");
    // Reconstruction error βσ² and KL ½ln(v/β) before collapse.
    if (beta < 5) {
      assert.ok(Math.abs(m.recon - beta) < 1e-12);
      assert.ok(Math.abs(m.kl - 0.5 * Math.log(5 / beta)) < 1e-12);
      // The average code distribution keeps the prior's variance.
      assert.ok(Math.abs(m.a * m.a * m.v + m.s2 - 1) < 1e-12);
    } else assert.ok(m.collapsed && m.kl === 0 && m.recon === 5);
  }
});

test("rotation augmentation helps a rotation-invariant label and destroys one that is not", () => {
  const acc = (t, k) => model.augAccuracy(t, k);
  assert.equal(acc("radius", 0), 0.56);
  assert.equal(acc("radius", 11), 0.9475);
  assert.equal(acc("half", 0), 0.8625);
  assert.ok(acc("half", 11) < 0.55 && acc("half", 6) < 0.5);
  // Augmented copies keep the original label.
  const pts = model.augmented("half", 6);
  assert.equal(pts.length, 18 * 7);
  assert.ok(pts.some((o) => o.label === 1 && o.p[1] < 0));
  // Over twelve 30° copies, exactly half of the angular range lands on the wrong side.
  const flipped = Array.from({ length: 12 }, (_, j) => Math.min(j, 12 - j) / 6);
  assert.equal(flipped.reduce((a, b) => a + b, 0) / 12, 0.5);
});
