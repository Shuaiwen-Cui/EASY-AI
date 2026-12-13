// Small deterministic networks. The same values drive the diagrams and the numerical checks.
const NeuralMath = (() => {
  function xor(t, nonlinear) {
    return [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ].map(([a, b]) => {
      const s = a + b,
        u = (1 - t) * a + t * s;
      const v = (1 - t) * b + t * (nonlinear ? Math.max(0, s - 1) : s - 1);
      return { a, b, u, v, score: u - 2 * v, positive: a !== b };
    });
  }
  function training(step, target, reset) {
    let w = 0,
      g = 0,
      old = 0,
      delta = null,
      loss = null;
    const records = [];
    for (let i = 0; i <= step; i++) {
      const part = i % 5,
        y = i < 5 ? 2 : target;
      if (part === 0) {
        old = w;
        delta = null;
        loss = null;
      }
      if (part === 1 && reset) g = 0;
      if (part === 2) loss = (w - y) ** 2 / 2;
      if (part === 3) {
        delta = w - y;
        g += delta;
      }
      if (part === 4) w -= 0.5 * g;
      // Compare the same batch before and after the step, without accumulating another gradient.
      const lossAfter = part === 4 ? (w - y) ** 2 / 2 : null;
      records.push({ w, g, old, delta, loss, lossAfter, y, part });
    }
    return records;
  }
  const rateAt = (schedule, step) => (schedule === "half" ? (step < 2 ? 0.1 : 0.05) : schedule);
  // Two batches with a supplied scalar data gradient. Batch 2 explicitly has
  // g = 0 and zero decay. The old moment estimates are deliberately retained.
  function decayTrial(mode) {
    const [g1, lambda1] = {
      split: [-0.05, 0.05],
      flat: [0, 0.05],
      cancel: [-0.1, 0.05],
      strong: [-0.2, 0.05],
      bare: [-0.05, 0],
      tiny: [-1e-10, 0.05],
    }[mode];
    const eta = 0.1,
      eps = 1e-8;
    function history(separate) {
      let theta = 2,
        m = 0,
        v = 0;
      return [1, 2].map((t) => {
        const old = theta,
          g = t === 1 ? g1 : 0,
          lambda = t === 1 ? lambda1 : 0;
        const pull = lambda * old;
        const a = separate ? g : g + pull;
        m = 0.9 * m + 0.1 * a;
        v = 0.999 * v + 0.001 * a * a;
        const mh = m / (1 - 0.9 ** t),
          vh = v / (1 - 0.999 ** t);
        const rms = Math.sqrt(vh);
        const adaptive = (-eta * mh) / (rms + eps);
        const shrink = separate ? -eta * pull : 0;
        const delta = adaptive + shrink;
        theta = old + delta;
        return { old, g, lambda, pull, a, m, v, mh, vh, rms, adaptive, shrink, delta, theta };
      });
    }
    return {
      eta,
      eps,
      g1,
      lambda1,
      coupled: history(false),
      separate: history(true),
      sgd: 2 - eta * (g1 + 2 * lambda1),
    };
  }

  function optimize(steps, schedule, method) {
    let xy = [2, 1],
      m = [0, 0],
      v = [0, 0];
    const path = [xy];
    for (let k = 1; k <= steps; k++) {
      const eta = rateAt(schedule, k);
      xy = xy.map((x, i) => {
        const g = (i === 0 ? 1 : 16) * x;
        if (method === "sgd") return x - eta * g;
        if (method === "momentum") {
          m[i] = 0.75 * m[i] + g;
          return x - eta * m[i];
        }
        m[i] = 0.9 * m[i] + 0.1 * g;
        v[i] = 0.999 * v[i] + 0.001 * g * g;
        const grad = m[i] / (1 - 0.9 ** k) / (Math.sqrt(v[i] / (1 - 0.999 ** k)) + 1e-8);
        return x * (1 - 0.05 * eta) - eta * grad;
      });
      path.push(xy);
    }
    return path;
  }
  const loss = ([x, y]) => (x * x + 16 * y * y) / 2;
  function norm(v, byRow) {
    const input = [
      [1, 2, 3],
      [v, 4, 6],
    ];
    const stats = byRow ? input[0] : input.map((row) => row[0]);
    const mu = stats.reduce((a, b) => a + b, 0) / stats.length;
    const variance = stats.reduce((a, b) => a + (b - mu) ** 2, 0) / stats.length;
    return { input, mu, variance, output: (1 - mu) / Math.sqrt(variance + 1e-5) };
  }
  // Slide a 3x3 kernel across one input channel. Both settings give a 3x3 output.
  function conv(k, padded) {
    const m = padded ? 7 : 5,
      stride = padded ? 2 : 1;
    const input = Array.from({ length: m * m }, (_, i) => {
      const x = (i % m) - Number(padded),
        y = Math.floor(i / m) - Number(padded);
      return x >= 0 && x < 5 && y >= 0 && y < 5 ? Number(x >= 2) : null;
    });
    const kernel = [-1, 0, 1, -1, 0, 1, -1, 0, 1];
    const patches = Array.from({ length: 9 }, (_, i) => {
      const x = (i % 3) * stride,
        y = Math.floor(i / 3) * stride;
      const cells = kernel.map((_, j) => (y + Math.floor(j / 3)) * m + x + (j % 3));
      const dots = cells.map((id, j) => (input[id] ?? 0) * kernel[j]);
      return { x, y, cells, dots, result: dots.reduce((a, b) => a + b, 0) };
    });
    return { input, kernel, m, stride, patches, now: patches[k] };
  }
  // One row of the image from b25. A missing target removes its loss term,
  // but the shared kernel still computes the output at that position.
  function filterProbe(weights, useFlat, reverse = false) {
    const pixels = reverse ? [1, 1, 1, 0, 0] : [0, 0, 1, 1, 1];
    const targets = reverse ? [0, -1, -1] : [1, 1, useFlat ? 0 : null];
    const patches = targets.map((target, i) => {
      const x = pixels.slice(i, i + 3);
      const prediction = x.reduce((sum, value, j) => sum + value * weights[j], 0);
      const error = target === null ? null : prediction - target;
      const contribution = error === null || reverse ? null : x.map((value) => value * error || 0);
      return { x, prediction, target, error, contribution };
    });
    const loss = patches.reduce((v, p) => v + (p.error ?? 0) ** 2 / 2, 0);
    return { weights, pixels, patches, loss };
  }

  function filterSum(patches, count) {
    return [0, 1, 2].map((j) =>
      patches.slice(0, count).reduce((v, patch) => v + (patch.contribution?.[j] ?? 0), 0)
    );
  }

  function filterStep(k, useFlat) {
    // The first two passes stop at each position. Fast-forward repeats exactly
    // the same update. Frame 10 scores a different row without updating.
    const updates = k >= 9 ? 128 : Math.floor(k / 4);
    const reverse = k === 10,
      count = k >= 8 ? 0 : k % 4;
    let state = filterProbe([0, 0, 0], useFlat);
    for (let i = 0; i < updates; i++) {
      const gradient = filterSum(state.patches, 3);
      const weights = state.weights.map((w, j) => w - 0.25 * gradient[j]);
      state = filterProbe(weights, useFlat);
    }
    if (reverse) state = filterProbe(state.weights, useFlat, true);
    const subtotal = count ? filterSum(state.patches, count) : null;
    return { ...state, updates, count, reverse, subtotal };
  }

  function pool(pos, mode) {
    const input = Array.from({ length: 16 }, (_, i) => (i === pos ? 9 : 1));
    const stride = mode === "overlap" ? 1 : 2,
      m = stride === 1 ? 3 : 2;
    const output = Array.from({ length: m * m }, (_, i) => {
      const start = (Math.floor(i / m) * 4 + (i % m)) * stride;
      const a = [0, 1, 4, 5].map((j) => input[start + j]);
      return mode === "mean" ? a.reduce((s, x) => s + x, 0) / 4 : Math.max(...a);
    });
    return { input, output, stride, m };
  }
  function memory(steps, gate) {
    let r = 1,
      c = 1,
      h = 1;
    const path = [[r, c, h]];
    for (let t = 1; t <= steps; t++) {
      r = Math.tanh(0.7 * r);
      c *= gate;
      h *= 0.8;
      path.push([r, c, h]);
    }
    return path;
  }
  // A controlled scalar LSTM. Only the second forget gate can depend on h1.
  // For a perturbation right after the first write, keep the reference fixed.
  function memoryTrial(mode, delta = 0) {
    const candidate = mode === "cancel" ? -0.4 : mode === "replace" ? -0.8 : 0;
    const gain = mode === "feedback" ? -16 : 0;
    const gate = mode === "quiet" ? 0.02 : 0.9;
    const reference = 0.5 * Math.tanh(0.75 * 0.8);
    function tick(old, f, g, o, shift = 0) {
      const i = 0.75;
      const kept = f * old;
      const write = i * g;
      const c = kept + write + shift;
      return { old, f, i, g, o, kept, write, c, h: o * Math.tanh(c) };
    }
    const first = tick(0, 0.5, 0.8, 0.5, delta);
    const f2 = 1 / (1 + Math.exp(-gain * (first.h - reference)));
    const second = tick(first.c, f2, candidate, 0.02);
    const third = tick(second.c, 0.8, 0, gate);
    // Total derivatives with respect to the perturbed c1. h1 must also change.
    const dh1 = first.o * (1 - Math.tanh(first.c) ** 2);
    const df2 = f2 * (1 - f2) * gain * dh1;
    const direct = third.f * f2;
    const viaGate = third.f * first.c * df2;
    const dc3 = direct + viaGate;
    const readSlope = third.o * (1 - Math.tanh(third.c) ** 2);
    return {
      steps: [first, second, third],
      gain,
      reference,
      dh1,
      df2,
      direct,
      viaGate,
      dc3,
      readSlope,
      dh3: readSlope * dc3,
    };
  }
  // Learning-rate schedules on L(w) = w²/2 with a fixed, repeatable noise sequence in every gradient.
  function scheduleRate(kind, t, peak = 0.5, total = 100, warm = 10) {
    if (kind === "constant") return peak;
    if (kind === "step") return peak * (t < 50 ? 1 : t < 75 ? 0.1 : 0.01);
    if (t < warm) return (peak * (t + 1)) / warm;
    return (peak * (1 + Math.cos((Math.PI * (t - warm)) / (total - warm)))) / 2;
  }
  function scheduleRun(kind, total = 100, sigma = 0.3) {
    let seed = 20261213,
      w = 4;
    const eta = [],
      weights = [w],
      noise = [];
    for (let t = 0; t < total; t++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const xi = sigma * Math.sqrt(3) * (2 * (seed / 2 ** 32) - 1);
      const rate = scheduleRate(kind, t);
      w -= rate * (w + xi);
      eta.push(rate);
      noise.push(xi);
      weights.push(w);
    }
    const loss = weights.map((v) => (v * v) / 2);
    // Expected loss over all noise draws: E[w²] obeys (1−η)²E[w²] + η²σ² exactly.
    const expected = [8];
    for (const rate of eta) expected.push((1 - rate) ** 2 * expected.at(-1) + (rate * sigma) ** 2 / 2);
    const tail = expected.slice(-10).reduce((a, b) => a + b, 0) / 10;
    return { eta, noise, weights, loss, expected, tail };
  }
  // Eight gradients; the fourth is a spike. Both clipping rules act on each step independently.
  const clipGradients = [[0.6, 0.8], [0.8, 0], [0, 1.2], [2, 8], [0.9, 0], [0.66, 0.88], [0, 0.7], [0.6, 0.8]];
  function clip(g, c, method) {
    if (method === "value") return g.map((v) => Math.max(-c, Math.min(c, v)));
    if (method === "norm") {
      const n = Math.hypot(...g);
      return n > c ? g.map((v) => (v * c) / n) : g.slice();
    }
    return g.slice();
  }
  // Boxes are [x1, y1, x2, y2] on a 100 × 60 image; predictions carry a score as a fifth value.
  function iou(a, b) {
    const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])),
      h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const inter = w * h,
      area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
    return inter / (area(a) + area(b) - inter);
  }
  const detectionScenes = {
    apart: {
      truth: [[8, 10, 40, 46], [60, 14, 92, 50]],
      boxes: [[9, 11, 41, 45, 0.95], [14, 15, 46, 51, 0.8], [2, 4, 36, 40, 0.4], [59, 15, 91, 49, 0.9], [63, 9, 95, 45, 0.55]],
    },
    close: {
      truth: [[14, 10, 46, 46], [28, 12, 60, 48]],
      boxes: [[15, 11, 47, 45, 0.95], [20, 15, 52, 51, 0.8], [8, 4, 42, 40, 0.4], [27, 13, 59, 47, 0.9], [29, 7, 61, 43, 0.55]],
    },
  };
  // Greedy NMS: walk down the scores and drop a box whose IoU with any kept box exceeds t.
  function nms(boxes, t) {
    const order = boxes.map((_, i) => i).sort((i, j) => boxes[j][4] - boxes[i][4]);
    const kept = [],
      rows = [];
    for (const i of order) {
      const overlaps = kept.map((j) => iou(boxes[i], boxes[j]));
      const worst = overlaps.length ? Math.max(...overlaps) : 0;
      const keep = worst <= t;
      rows.push({ i, worst, keep, against: overlaps.length ? kept[overlaps.indexOf(worst)] : null });
      if (keep) kept.push(i);
    }
    return { kept, rows };
  }
  // Match kept boxes to objects in score order; IoU ≥ 0.5 with an unmatched object is a hit.
  function matchBoxes(boxes, kept, truth, need = 0.5) {
    const used = new Set();
    return kept.map((i) => {
      let best = -1,
        score = need;
      truth.forEach((g, j) => {
        const v = iou(boxes[i], g);
        if (!used.has(j) && v >= score) [best, score] = [j, v];
      });
      if (best >= 0) used.add(best);
      return { i, object: best, iou: best >= 0 ? score : null };
    });
  }
  // Six predictions on three cats, already sorted by score: [score, IoU with its best cat, cat].
  const apPredictions = [[0.96, 0.91, 0], [0.9, 0.78, 1], [0.81, 0.52, 2], [0.7, 0.6, 0], [0.62, 0.35, 2], [0.45, 0, -1]];
  function averagePrecision(tau, preds = apPredictions, objects = 3) {
    const used = new Set();
    let hits = 0;
    const rows = preds.map(([score, overlap, cat], n) => {
      const hit = cat >= 0 && overlap >= tau && !used.has(cat);
      if (hit) {
        used.add(cat);
        hits++;
      }
      return { score, overlap, cat, hit, precision: hits / (n + 1), recall: hits / objects };
    });
    // All-point interpolation: precision at recall r is the best precision at any recall ≥ r.
    let ap = 0,
      last = 0;
    rows.forEach((r, n) => {
      if (!r.hit) return;
      const best = Math.max(...rows.slice(n).map((q) => q.precision));
      ap += (r.recall - last) * best;
      last = r.recall;
    });
    return { rows, ap, recall: hits / objects };
  }
  const cocoTaus = Array.from({ length: 10 }, (_, i) => +(0.5 + 0.05 * i).toFixed(2));
  const cocoAP = () => cocoTaus.reduce((a, t) => a + averagePrecision(t).ap, 0) / cocoTaus.length;
  // Binary floating point with e exponent bits and m stored mantissa bits, rounded to nearest even.
  const floatFormats = { fp32: [8, 23], bf16: [8, 7], fp16: [5, 10] };
  function floatLimits(name) {
    const [e, m] = floatFormats[name],
      bias = 2 ** (e - 1) - 1;
    return {
      e,
      m,
      bias,
      max: (2 - 2 ** -m) * 2 ** bias,
      minNormal: 2 ** (1 - bias),
      minSub: 2 ** (1 - bias - m),
      // Anything at or above this rounds to infinity.
      overflowAt: (2 - 2 ** -(m + 1)) * 2 ** bias,
    };
  }
  function roundFloat(x, name) {
    const L = floatLimits(name),
      a = Math.abs(x),
      sign = x < 0 ? 1 : 0;
    if (a === 0) return { value: 0, kind: "zero", sign, exponent: 0, mantissa: 0 };
    let E = Math.floor(Math.log2(a));
    if (2 ** E > a) E--;
    if (2 ** (E + 1) <= a) E++;
    E = Math.max(E, 1 - L.bias);
    const ulp = 2 ** (E - L.m),
      q = a / ulp;
    let f = Math.floor(q);
    if (q - f > 0.5 || (q - f === 0.5 && f % 2)) f++;
    const v = f * ulp;
    if (v > L.max) return { value: sign ? -Infinity : Infinity, kind: "overflow", sign, exponent: 2 ** L.e - 1, mantissa: 0 };
    if (v === 0) return { value: 0, kind: "underflow", sign, exponent: 0, mantissa: 0 };
    if (v < L.minNormal) return { value: sign ? -v : v, kind: "subnormal", sign, exponent: 0, mantissa: v / L.minSub };
    let k = Math.floor(Math.log2(v));
    if (2 ** k > v) k--;
    if (2 ** (k + 1) <= v) k++;
    return { value: sign ? -v : v, kind: "normal", sign, exponent: k + L.bias, mantissa: (v / 2 ** k - 1) * 2 ** L.m };
  }
  function floatBits(x, name) {
    const L = floatLimits(name),
      r = roundFloat(x, name);
    const field = (n, width) => Array.from({ length: width }, (_, i) => Math.floor(n / 2 ** (width - 1 - i)) % 2);
    return [r.sign, ...field(r.exponent, L.e), ...field(Math.round(r.mantissa), L.m)];
  }
  // Gradient magnitudes are log-normal: log10|g| ~ N(−6, 1.2²). Loss scaling multiplies all of them by S.
  function erf(x) {
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
    return x < 0 ? -y : y;
  }
  const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  const gradientSpread = { mean: -6, sd: 1.2 };
  function scaledGradients(name, log2S) {
    const L = floatLimits(name),
      mu = gradientSpread.mean + log2S * Math.log10(2),
      cdf = (v) => Phi((Math.log10(v) - mu) / gradientSpread.sd);
    const under = cdf(L.minSub / 2),
      subnormal = cdf(L.minNormal) - under,
      over = 1 - cdf(L.overflowAt);
    return { mu, under, subnormal, over, normal: 1 - under - subnormal - over };
  }
  // Linear Gaussian VAE: z = a·x + s·ε, x̂ = b·z, decoder noise σ². Data are four points with variance v.
  const vaeData = [-3, -1, 1, 3];
  function linearVAE(beta, sigma2 = 1) {
    const v = vaeData.reduce((t, x) => t + x * x, 0) / vaeData.length;
    if (beta * sigma2 >= v) return { v, a: 0, b: 0, s2: 1, recon: v, kl: 0, collapsed: true };
    const b = Math.sqrt(v - beta * sigma2);
    return { v, a: b / v, b, s2: (beta * sigma2) / v, recon: beta * sigma2, kl: 0.5 * Math.log(v / (beta * sigma2)), collapsed: false };
  }
  // The β-weighted negative ELBO, averaged over the data, for checking the closed form.
  function vaeLoss(a, b, s2, beta, sigma2 = 1) {
    const v = vaeData.reduce((t, x) => t + x * x, 0) / vaeData.length;
    return ((1 - a * b) ** 2 * v + b * b * s2) / (2 * sigma2) + (beta / 2) * (a * a * v + s2 - 1 - Math.log(s2));
  }
  // Rotation augmentation for 1-nearest-neighbor on a disk. Training points sit in one 90° sector.
  const augTasks = { radius: (p) => (Math.hypot(p[0], p[1]) < 1.1 ? 1 : 0), half: (p) => (p[1] > 0 ? 1 : 0) };
  const augData = (() => {
    let s = 11,
      t = 99;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) + 0.5) / 2 ** 32;
    const r2 = () => ((t = (Math.imul(t, 1664525) + 1013904223) >>> 0) + 0.5) / 2 ** 32;
    const train = Array.from({ length: 18 }, () => {
      const a = ((-40 + 90 * r()) * Math.PI) / 180,
        rad = 0.25 + 1.65 * Math.sqrt(r());
      return [rad * Math.cos(a), rad * Math.sin(a)];
    });
    const test = [];
    while (test.length < 400) {
      const x = 4 * r2() - 2,
        y = 4 * r2() - 2;
      if (x * x + y * y <= 4) test.push([x, y]);
    }
    return { train, test };
  })();
  // Copy j rotates every training point by 30°·j and keeps its original label.
  function augmented(task, copies) {
    const out = [];
    for (let j = 0; j <= copies; j++) {
      const c = Math.cos((j * Math.PI) / 6),
        s = Math.sin((j * Math.PI) / 6);
      for (const p of augData.train) out.push({ p: [c * p[0] - s * p[1], s * p[0] + c * p[1]], label: augTasks[task](p), copy: j });
    }
    return out;
  }
  function nearestLabel(points, q) {
    let best = Infinity,
      label = 0;
    for (const { p, label: l } of points) {
      const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
      if (d < best) {
        best = d;
        label = l;
      }
    }
    return label;
  }
  const augCache = {};
  function augAccuracy(task, copies) {
    const key = task + copies;
    if (key in augCache) return augCache[key];
    const pts = augmented(task, copies);
    return (augCache[key] = augData.test.filter((q) => nearestLabel(pts, q) === augTasks[task](q)).length / augData.test.length);
  }
  return {
    augTasks,
    augData,
    augmented,
    nearestLabel,
    augAccuracy,
    vaeData,
    linearVAE,
    vaeLoss,
    floatLimits,
    roundFloat,
    floatBits,
    scaledGradients,
    gradientSpread,
    Phi,
    apPredictions,
    averagePrecision,
    cocoAP,
    iou,
    nms,
    matchBoxes,
    detectionScenes,
    clip,
    clipGradients,
    scheduleRate,
    scheduleRun,
    xor,
    training,
    rateAt,
    optimize,
    loss,
    norm,
    conv,
    filterProbe,
    filterStep,
    pool,
    memory,
    memoryTrial,
    decayTrial,
  };
})();
if (typeof module !== "undefined") module.exports = { ...NeuralMath, neuralLabs };

function neuralLabs({ tr, fmt }) {
  const violet = "var(--a-line)",
    teal = "var(--a-teal)",
    orange = "var(--a-tan)",
    grid = "var(--a-grid)",
    ink = "currentColor",
    bg = "var(--md-default-bg-color)";
  const svg = (w, h, label, body) =>
    `<svg role="img" aria-label="${label}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const text = (x, y, str, c = ink, align = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${align}" style="fill:${c};opacity:1">${str}</text>`;
  const line = (x, y, X, Y, c = grid, thick = 1, dash = "") =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${thick}" stroke-dasharray="${dash}"/>`;
  const dot = (x, y, c, r = 4) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${bg}" stroke-width="1.4"/>`;
  const rect = (x, y, w, h, c, opacity = 0.12, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="2"/>`;
  const note = (txt) => `<div class="step-note">${txt}</div>`;
  const readings = (rows) =>
    '<div class="readings">' +
    rows.map(([label, n, color = ink]) => `<div style="color:${color}">${label}<b>${n}</b></div>`).join("") +
    "</div>";
  const seq = (max, choice, choices, label = tr("步骤", "Step"), min = 0, seconds = 1.45) => ({
    min,
    max,
    initial: min,
    step: 1,
    seconds,
    label,
    choice,
    choices,
  });
  function trace(points, color, r = 4, dash = "") {
    const [x, y] = points.at(-1);
    return (
      `<polyline points="${points.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="2.1" stroke-dasharray="${dash}"/>` +
      points
        .slice(0, -1)
        .map(([u, v]) => dot(u, v, color, 2.4))
        .join("") +
      dot(x, y, color, r)
    );
  }
  function xor(percent, nonlinear, w) {
    const entries = NeuralMath.xor(percent / 100, nonlinear);
    const X = (x) => 42 + (x * (w - 76)) / 2,
      Y = (y) => (nonlinear ? 171 - 136 * y : 119 - 84 * y);
    let g = "";
    for (let j = 0; j <= 2; j++) g += line(X(j), 19, X(j), 209) + text(X(j), 225, j);
    for (const j of nonlinear ? [0, 0.5, 1] : [-1, -0.5, 0, 0.5, 1])
      g +=
        line(X(0) - 8, Y(j), X(2) + 9, Y(j), j === 0 ? ink : grid) + text(X(0) - 12, Y(j) + 4, j, ink, "end");
    const boundary = (x) => Y((x - 0.5) / 2);
    g +=
      line(X(0), boundary(0), X(2), boundary(2), teal, 2.2, "5 4") +
      text(X(2) + 17, 225, "u") +
      text(17, 16, "v");
    for (const { a, b, u, v } of entries) g += line(X(a), Y(b), X(u), Y(v), ink, 1, "2 3");
    for (const { u, v, positive, score } of entries) {
      const x = X(u),
        y = Y(v),
        c = positive ? teal : violet;
      if (score > 0.5 !== positive)
        g += `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${orange}" stroke-width="2"/>`;
      g += positive ? dot(x, y, c, 7) : rect(x - 6, y - 6, 12, 12, c, 1);
    }
    if (percent === 100) g += text(X(1) + 13, Y(0) - 12, "×2", teal, "start");
    const errors = entries.filter((p) => p.score > 0.5 !== p.positive);
    const status = errors.length
      ? tr("误判输入 ", "Misclassified inputs ") + errors.map(({ a, b }) => `(${a},${b})`).join(", ")
      : tr("全部正确", "All correct");
    return (
      note(tr("青圆 = 1　紫方 = 0　橙圈 = 误判", "Teal dot = 1 · Purple square = 0 · Ring = wrong")) +
      svg(
        w,
        249,
        tr("虚线下方预测 1，虚线上及上方预测 0。", "Predict one below the dashed line and zero elsewhere. ") +
          status,
        g
      ) +
      readings([
        [tr("正确", "Correct"), entries.length - errors.length + "/4"],
        ["(0,0) · u−2v", fmt(entries[0].score, 2)],
        ["(0,1) · u−2v", fmt(entries[2].score, 2)],
        ["(1,1) · u−2v", fmt(entries[3].score, 2)],
      ])
    );
  }
  function training(k, y2, w) {
    const titles = tr(
      ["取数据", "清梯度", "前向", "反向", "更新"],
      ["Load", "Reset", "Forward", "Backward", "Update"]
    );
    const part = k % 5,
      a = NeuralMath.training(k, y2, true).at(-1),
      b = NeuralMath.training(k, y2, false).at(-1);
    const strip = titles
      .map((s, i) => `<div class="node ${i === part ? "current" : ""}">${s}</div>`)
      .join("");
    const fields = tr(
      ["权重 w", "更新前 L", "新增梯度", "梯度缓存"],
      ["Weight", "L before", "New grad", "Buffer"]
    );
    const lane = (state, clear) => {
      const c = clear ? teal : orange;
      const body = [state.w, state.loss, state.delta, state.g]
        .map(
          (v, i) =>
            `<div class="node"><span>${fields[i]}</span><b style="color:${c}">${v === null ? "·" : fmt(v, i === 1 ? 3 : 2)}</b></div>`
        )
        .join("");
      const name = clear ? tr("每批清零", "Reset every batch") : tr("漏掉清零", "Skip reset");
      const comparison =
        state.lossAfter === null ? "" : tr(" · 更新后 L = ", " · L after = ") + fmt(state.lossAfter, 3);
      return `<b style="color:${c}">${name}${comparison}</b><div>${body}</div>`;
    };
    let g = "";
    const X = (x) => 23 + ((x + 1) * (w - 46)) / 4;
    for (let n = -1; n <= 3; n++) g += line(X(n), 3, X(n), 68) + text(X(n), 82, n);
    [a, b].forEach(({ w: x, old }, i) => {
      const y = 16 + 35 * i,
        c = i ? orange : teal;
      g +=
        line(X(-1), y, X(3), y) +
        line(X(old), y, X(x), y, c, 4) +
        dot(X(old), y, ink, 3) +
        dot(X(x), y, c, 6);
    });
    const notes = [
      tr("预测值等于 w，输入恒为 1。", "The input is 1, so prediction equals w."),
      tr("看两条路径的梯度缓存。", "Compare the two gradient buffers."),
      `L = ½ × (${a.old} − ${a.y})²`,
      `g ← g + (${a.old} − ${a.y})`,
      "w ← w − 0.5 × g",
    ];
    return (
      note(`${tr("批次", "Batch")} ${k < 5 ? 1 : 2}　 y = ${a.y}`) +
      `<div class="chain"><div style="grid-template-columns:repeat(5,1fr);font-size:.60rem">${strip}</div>${lane(a, true)}${lane(b, false)}${svg(w, 90, tr("两种训练流程的权重位置", "Weight on each training path"), g)}${note(notes[part])}</div>`
    );
  }
  function optimize(k, schedule, w) {
    const X = (x) => 31 + ((x + 1.55) * (w - 56)) / 3.95,
      Y = (y) => 137 - 89 * y;
    let g = "";
    for (const x of [-1, 0, 1, 2]) g += line(X(x), 15, X(x), 248, x ? grid : ink) + text(X(x), 264, x);
    for (const y of [-1, 0, 1])
      g += line(24, Y(y), w - 12, Y(y), y ? grid : ink) + text(18, Y(y) + 4, y, ink, "end");
    for (const r of [0.25, 0.5, 1, 1.5, 2, 3, 4, 4.47])
      g += `<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${X(r) - X(0)}" ry="${(89 * r) / 4}" stroke="${violet}" stroke-opacity=".22" fill="none" />`;
    g += text(w - 13, 130, "x") + text(X(0) + 11, 18, "y") + dot(X(0), Y(0), ink, 3);
    const losses = [];
    let momentum;
    [
      ["sgd", "SGD", violet],
      ["momentum", "Momentum", teal],
      ["adam", "AdamW", orange],
    ].forEach(([method, name, c], i) => {
      const path = NeuralMath.optimize(k, schedule, method);
      if (method === "momentum") {
        const eta = NeuralMath.rateAt(schedule, k);
        const y = path[k][1];
        const velocity = k ? (path[k - 1][1] - y) / eta : 0;
        momentum = `Momentum · η = ${k ? eta : "—"} · v<sub>y</sub> = ${fmt(velocity)} · y = ${fmt(y)}`;
      }
      g += trace(
        path.map(([x, y]) => [X(x), Y(y)]),
        c,
        6 - i,
        i === 1 ? "5 3" : ""
      );
      losses.push([name, fmt(NeuralMath.loss(path.at(-1)), 4), c]);
    });
    return (
      note(momentum) +
      svg(w, 276, tr("同一狭长谷底上的三条优化路径", "Three paths along the same elongated valley"), g) +
      note(tr("当前位置的损失 L", "Current loss L")) +
      readings(losses)
    );
  }
  // NMS on one image. Left: kept and removed boxes. Right: each box's largest overlap with a kept one.
  function detection(t, scene, w) {
    const { truth, boxes } = NeuralMath.detectionScenes[scene];
    const { kept, rows } = NeuralMath.nms(boxes, t);
    const matches = NeuralMath.matchBoxes(boxes, kept, truth);
    const found = matches.filter((m) => m.object >= 0).length,
      extra = matches.length - found;
    const wide = w >= 520,
      side = wide ? w * 0.5 : w - 16,
      k = Math.min(3.1, (side - 20) / 100),
      ox = 10,
      oy = 22;
    const R = ([x1, y1, x2, y2]) => [ox + k * x1, oy + k * y1, k * (x2 - x1), k * (y2 - y1)];
    let g = text(ox, 14, tr("图中的框 · 虚线为真实位置", "Boxes · dashed outlines are the true cats"), ink, "start");
    g += `<rect x="${ox}" y="${oy}" width="${100 * k}" height="${60 * k}" rx="6" fill="${ink}" fill-opacity=".04" stroke="${grid}"/>`;
    truth.forEach((b, j) => {
      const [x, y, bw, bh] = R(b);
      g += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${teal}" fill-opacity=".1" stroke="${teal}" stroke-width="2" stroke-dasharray="6 4"/>`;
      g += text(j ? x + bw - 4 : x + 4, y + bh - 5, tr("猫 ", "Cat ") + "AB"[j], teal, j ? "end" : "start");
    });
    const order = rows.map((r) => r.i);
    order
      .slice()
      .reverse()
      .forEach((i) => {
        const b = boxes[i],
          on = kept.includes(i);
        const [x, y, bw, bh] = R(b);
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="none" stroke="${on ? violet : ink}" stroke-opacity="${on ? 1 : 0.28}" stroke-width="${on ? 2.6 : 1.3}" stroke-dasharray="${on ? "" : "3 3"}"/>`;
        if (on) g += rect(x, y - 13, 30, 13, violet, 0.92).replace('rx="3"', 'rx="2"') + `<text x="${x + 15}" y="${y - 3}" text-anchor="middle" style="fill:${bg};font-size:10px;font-weight:700">${fmt(b[4], 2)}</text>`;
      });
    // The list sits beside the image when there is room, otherwise below it.
    const lx = wide ? ox + 100 * k + 26 : ox,
      ly = wide ? oy : oy + 60 * k + 34,
      lw = (wide ? w - lx - 10 : w - 20) - 96,
      bar = (v) => lw * Math.min(v, 1);
    g += text(lx, ly - 8, tr("按分数从高到低 · 与已保留框的最大 IoU", "By score · largest IoU with a kept box"), ink, "start");
    rows.forEach((r, n) => {
      const y = ly + 8 + n * 30,
        c = r.keep ? violet : ink;
      g += text(lx, y + 13, fmt(boxes[r.i][4], 2), c, "start");
      g += rect(lx + 38, y + 2, lw, 14, ink, 0.05);
      if (r.against !== null) g += rect(lx + 38, y + 2, bar(r.worst), 14, r.keep ? teal : orange, 0.75);
      g += text(lx + 44 + lw, y + 13, r.against === null ? tr("最高分", "top") : fmt(r.worst, 2), ink, "start");
      g += text(lx + 82 + lw, y + 13, r.keep ? tr("保留", "keep") : tr("删除", "drop"), r.keep ? violet : orange, "start");
    });
    const tx = lx + 38 + bar(t);
    g += line(tx, ly, tx, ly + 8 + rows.length * 30, orange, 1.6, "4 3") + text(tx, ly + 22 + rows.length * 30, "t = " + fmt(t, 2), orange);
    const height = wide ? Math.max(oy + 60 * k + 12, ly + 30 + rows.length * 30) : ly + 30 + rows.length * 30;
    const words =
      found < 2
        ? tr("阈值太低：另一只猫的框和最高分的框重叠较多，被当成重复框删掉了。", "Too strict: the box on the other cat overlaps the top box enough to be deleted as a duplicate.")
        : extra
          ? tr("阈值太高：同一只猫身上留下了不止一个框，多出的框都算误报。", "Too loose: more than one box survives on the same cat, and every extra one counts as a false positive.")
          : tr("每只猫恰好留下一个框。", "Exactly one box remains on each cat.");
    return (
      note(words) +
      svg(w, height, tr("非极大值抑制", "Non-maximum suppression"), g) +
      readings([
        [tr("保留的框", "Boxes kept"), kept.length, violet],
        [tr("找到的猫", "Cats found"), found + " / 2", teal],
        [tr("重复或误报", "Duplicates"), extra, orange],
      ])
    );
  }
  // Left: each prediction's IoU against the match threshold. Right: the precision–recall staircase.
  function detectionAP(tau, _, w) {
    const { rows, ap, recall } = NeuralMath.averagePrecision(tau);
    const wide = w >= 520,
      half = wide ? (w - 30) / 2 : w - 20;
    const lx = 10,
      lw = half - 120,
      bar = (v) => lw * v;
    let g = text(lx, 14, tr("按分数排序的 6 个预测框", "Six predictions by score"), ink, "start");
    rows.forEach((r, n) => {
      const y = 26 + n * 30,
        c = r.hit ? teal : orange;
      g += text(lx, y + 13, fmt(r.score, 2), ink, "start");
      g += rect(lx + 36, y + 2, lw, 14, ink, 0.05) + rect(lx + 36, y + 2, Math.max(bar(r.overlap), 0.01), 14, c, 0.75);
      g += text(lx + 42 + lw, y + 13, fmt(r.overlap, 2), ink, "start");
      const why = r.hit
        ? "TP"
        : r.cat < 0
          ? tr("背景", "bkgd")
          : r.overlap < tau
            ? tr("偏了", "loose")
            : tr("重复", "dup");
      g += text(lx + 76 + lw, y + 13, why, c, "start");
    });
    const tx = lx + 36 + bar(tau);
    g += line(tx, 22, tx, 26 + rows.length * 30, orange, 1.6, "4 3") + text(tx, 40 + rows.length * 30, "τ = " + fmt(tau, 2), orange);
    // Precision–recall staircase.
    const px = wide ? half + 34 : 40,
      py = wide ? 22 : 26 + rows.length * 30 + 58,
      pw = (wide ? w - px - 14 : w - 60),
      ph = 150;
    const X = (r) => px + pw * r,
      Y = (p) => py + ph * (1 - p);
    let h = text(px, py - 8, tr("精确率–召回率", "Precision–recall"), ink, "start");
    for (const v of [0, 0.5, 1]) h += line(px, Y(v), px + pw, Y(v)) + text(px - 5, Y(v) + 4, v, ink, "end") + text(X(v), py + ph + 16, v);
    let area = "",
      lastR = 0;
    rows.forEach((r, n) => {
      if (!r.hit) return;
      const best = Math.max(...rows.slice(n).map((q) => q.precision));
      area += rect(X(lastR), Y(best), X(r.recall) - X(lastR), Y(0) - Y(best), violet, 0.22).replace('rx="3"', 'rx="0"');
      lastR = r.recall;
    });
    h += area;
    const pts = rows.map((r) => [X(r.recall), Y(r.precision)]);
    h += `<polyline points="${[[X(0), Y(1)], ...pts].map((p) => p.join(",")).join(" ")}" fill="none" stroke="${violet}" stroke-width="2"/>`;
    rows.forEach((r, n) => (h += dot(pts[n][0], pts[n][1], r.hit ? teal : orange, 4.5)));
    const height = wide ? Math.max(48 + rows.length * 30, py + ph + 24) : py + ph + 24;
    return (
      note(
        tr(
          "IoU 达到 τ 且这只猫还没被别的框认领，才算命中。紫色面积就是 AP。",
          "A box is a hit only if its IoU reaches τ and its cat is not already claimed. The violet area is AP.",
        ),
      ) +
      svg(w, height, tr("不同 IoU 阈值下的平均精确率", "Average precision at an IoU threshold"), g + h) +
      readings([
        ["AP@" + fmt(tau, 2), fmt(ap, 3), violet],
        [tr("召回率", "Recall"), fmt(recall, 3), teal],
        ["AP@[.50:.95]", fmt(NeuralMath.cocoAP(), 3)],
      ])
    );
  }
  // Each cell is one k×k kernel. Standard: C_in × C_out cells. Separable: one column + single weights.
  function separable(cout, k, w) {
    const cin = 4,
      cell = Math.min(28, (w - 100) / 17.6),
      x0 = 74;
    const grids = [];
    const kernel = (x, y, c, opacity) => {
      const size = cell - 3;
      for (let i = 1; i < k; i++) {
        const d = (size * i) / k;
        grids.push(`M${x + d},${y}v${size}M${x},${y + d}h${size}`);
      }
      return rect(x, y, size, size, c, opacity, c).replace('rx="3"', 'rx="1"').replace('stroke-width="2"', 'stroke-width="1"');
    };
    let g = text(10, 18, tr("标准卷积 · 每格一个 k×k×1 核", "Standard · one k×k×1 kernel per cell"), ink, "start");
    const top = 30;
    for (let r = 0; r < cin; r++) for (let c = 0; c < cout; c++) g += kernel(x0 + c * cell, top + r * cell, violet, 0.28);
    g += text(x0 - 8, top + 2 * cell + 4, "C<tspan dy='3' font-size='9'>in</tspan><tspan dy='-3'> = 4</tspan>", ink, "end");
    g += text(x0 + (cout * cell) / 2, top + cin * cell + 14, "C<tspan dy='3' font-size='9'>out</tspan><tspan dy='-3'> = " + cout + "</tspan>");
    const mid = top + cin * cell + 42;
    g += text(10, mid - 6, tr("深度可分离 · 先逐通道 k×k，再 1×1 混合", "Separable · per-channel k×k, then 1×1 mixing"), ink, "start");
    const y1 = mid + 6;
    for (let r = 0; r < cin; r++) g += kernel(x0 - cell - 10, y1 + r * cell, teal, 0.32);
    g += text(x0 - 6, y1 + 2 * cell + 4, "→", ink, "middle");
    for (let r = 0; r < cin; r++)
      for (let c = 0; c < cout; c++) g += dot(x0 + 4 + c * cell + (cell - 3) / 2, y1 + r * cell + (cell - 3) / 2, orange, Math.max(1.6, cell / 6));
    g += `<path d="${grids.join("")}" stroke="currentColor" stroke-opacity=".35" stroke-width=".6" fill="none"/>`;
    const standard = k * k * cin * cout,
      split = k * k * cin + cin * cout;
    const height = y1 + cin * cell + 10;
    return (
      note(
        tr(
          "紫格每个都有 k² 个参数。可分离版本只有青色一列 k×k 核，橙点每个只有 1 个参数。",
          "Every violet cell holds k² weights. The separable version keeps one teal column of k×k kernels, and each orange dot is a single weight.",
        ),
      ) +
      svg(w, height, tr("标准卷积与深度可分离卷积的参数", "Weights in standard and separable convolution"), g) +
      readings([
        [tr("标准卷积", "Standard"), standard, violet],
        [tr("深度可分离", "Separable"), split, orange],
        [tr("比例", "Ratio"), fmt(split / standard, 3)],
      ])
    );
  }
  // Left: the spike and its clipped version. Right: the length of all eight steps.
  function clipping(c, method, w) {
    const G = NeuralMath.clipGradients,
      spike = G[3],
      cut = NeuralMath.clip(spike, c, method);
    const s = 21,
      ox = 26,
      oy = 212,
      P = ([x, y]) => [ox + s * x, oy - s * y];
    let g = line(ox, oy, ox + s * 4.2, oy, ink) + line(ox, oy, ox, oy - s * 9, ink);
    g += text(ox + s * 4.2, oy + 14, "g₁", ink, "end") + text(ox - 4, oy - s * 9 + 4, "g₂", ink, "end");
    if (method !== "none") {
      const r = s * c;
      g +=
        method === "norm"
          ? `<path d="M${ox + r},${oy} A${r},${r} 0 0 0 ${ox},${oy - r}" fill="${violet}" fill-opacity=".12" stroke="${violet}" stroke-width="1.6"/>`
          : rect(ox, oy - r, r, r, violet, 0.12, violet);
    }
    const arrow = (v, c2, thick, dash = "") => {
      const [x, y] = P(v);
      return line(ox, oy, x, y, c2, thick, dash) + dot(x, y, c2, 4.5);
    };
    g += arrow(spike, ink, 1.4, "4 3") + text(P(spike)[0] + 8, P(spike)[1] + 4, "(2, 8)", ink, "start");
    if (method !== "none") g += arrow(cut, orange, 3);
    const x0 = Math.max(ox + s * 4.2 + 26, w * 0.45),
      bw = (w - 12 - x0) / 8,
      H = (v) => 20 * v;
    g += line(x0, oy, w - 8, oy, ink);
    G.forEach((v, i) => {
      const raw = Math.hypot(...v),
        kept = Math.hypot(...NeuralMath.clip(v, c, method));
      const x = x0 + i * bw + bw * 0.18;
      g += rect(x, oy - H(raw), bw * 0.64, H(raw), ink, 0.06, grid);
      g += rect(x, oy - H(kept), bw * 0.64, H(kept), i === 3 ? orange : violet, 0.85);
      g += text(x + bw * 0.32, oy + 14, i + 1);
    });
    if (method !== "none") g += line(x0, oy - H(c), w - 8, oy - H(c), orange, 1.2, "4 3") + text(w - 8, oy - H(c) - 5, "c", orange, "end");
    g += text((x0 + w) / 2, 14, tr("每一步的步长", "Length of each step"));
    const angle = (v) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
    const turn = Math.abs(angle(cut) - angle(spike));
    const total = G.map((v) => NeuralMath.clip(v, c, method)).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
    const words = {
      none: tr(
        "不裁剪时，第 4 步一下走出 8.25，比其他 7 步加起来还远。",
        "Without clipping, step 4 alone travels 8.25, farther than the other seven combined.",
      ),
      norm: tr(
        "按范数裁剪：整支箭头等比例缩到圆内，方向不变。",
        "Clip by norm: the whole arrow shrinks into the circle, keeping its direction.",
      ),
      value: tr(
        "按坐标裁剪：每个分量各自截到 [−c, c]，箭头会被掰弯。",
        "Clip by value: each component is cut to [−c, c] separately, which bends the arrow.",
      ),
    }[method];
    return (
      note(words) +
      svg(w, 232, tr("梯度裁剪", "Gradient clipping"), g) +
      readings([
        [tr("尖峰裁剪后长度", "Spike after clipping"), fmt(Math.hypot(...cut), 2), orange],
        [tr("方向偏转", "Direction change"), fmt(turn, 1) + "°", orange],
        [tr("8 步总位移", "Net move in 8 steps"), fmt(Math.hypot(...total), 2), violet],
      ])
    );
  }
  const sup = (k) => String(k).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  function sci(x) {
    if (!isFinite(x)) return "∞";
    if (x === 0) return "0";
    let k = Math.floor(Math.log10(Math.abs(x)));
    let mant = x / 10 ** k;
    if (Math.abs(+mant.toFixed(3)) >= 10) {
      k++;
      mant /= 10;
    }
    return k === 0 ? mant.toFixed(3) : mant.toFixed(3) + "×10" + sup(k);
  }
  // The disk on the left, accuracy against the number of rotated copies on the right.
  function augment(k, task, w) {
    const pts = NeuralMath.augmented(task, k),
      acc = NeuralMath.augAccuracy(task, k);
    const D = Math.min(200, w * 0.46),
      cx = 14 + D / 2,
      cy = 112,
      S = D / 4;
    const P = (p) => [cx + S * p[0], cy - S * p[1]];
    let g = "";
    const n = 28,
      cell = 4 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const q = [-2 + (i + 0.5) * cell, -2 + (j + 0.5) * cell];
        if (q[0] ** 2 + q[1] ** 2 > 4.1) continue;
        const [x, y] = P([q[0] - cell / 2, q[1] + cell / 2]);
        g += `<rect x="${x}" y="${y}" width="${S * cell + 0.3}" height="${S * cell + 0.3}" fill="${NeuralMath.nearestLabel(pts, q) ? teal : violet}" fill-opacity="0.2"/>`;
      }
    g += `<circle cx="${cx}" cy="${cy}" r="${2 * S}" fill="none" stroke="${ink}" stroke-width="1.2"/>`;
    g +=
      task === "radius"
        ? `<circle cx="${cx}" cy="${cy}" r="${1.1 * S}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 4"/>`
        : line(cx - 2 * S, cy, cx + 2 * S, cy, ink, 1.6, "5 4");
    for (const o of pts) {
      const [x, y] = P(o.p),
        c = o.label ? teal : violet;
      g += o.copy
        ? `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="${c}" stroke-width="1.4"/>`
        : dot(x, y, c, 4.2);
    }
    // Accuracy curves: the chosen task solid, the other faint.
    const x0 = 2 * cx + 30,
      x1 = w - 14,
      X = (j) => x0 + ((x1 - x0) * j) / 11,
      Y = (a) => 196 - 300 * (a - 0.4);
    if (x1 - x0 > 80) {
      for (const a of [0.5, 0.75, 1]) g += line(x0, Y(a), x1, Y(a), grid, 1) + text(x0 - 4, Y(a) + 4, fmt(100 * a, 0) + "%", ink, "end");
      for (const j of [0, 3, 6, 9, 11]) g += text(X(j), 212, j, ink);
      g += text(x1, 226, tr("旋转副本数", "Rotated copies"), ink, "end");
      for (const t of ["radius", "half"]) {
        const curve = Array.from({ length: 12 }, (_, j) => X(j) + "," + Y(NeuralMath.augAccuracy(t, j))).join(" ");
        g += `<polyline points="${curve}" fill="none" stroke="${t === task ? teal : ink}" stroke-width="${t === task ? 2.6 : 1.2}" stroke-dasharray="${t === task ? "" : "4 3"}" opacity="${t === task ? 1 : 0.5}"/>`;
      }
      g += dot(X(k), Y(acc), orange, 5.5);
    }
    const words =
      task === "radius"
        ? k === 0
          ? tr(
              "训练样本只在右侧约 90° 的扇形里。离扇形远的地方，最近的样本常常半径差得很远，判断几乎靠猜。",
              "Training points sit only in a sector about 90° wide on the right. Far from it, the nearest sample often has a very different radius, so predictions are nearly guesses.",
            )
          : tr(
              "每个副本把样本转 30°。标签只取决于半径，旋转不改标签，副本把空着的方向补上了，分界越来越接近虚线圆。",
              "Each copy rotates the samples by 30°. The label depends only on radius, so rotation keeps it, and the copies fill the empty directions until the boundary approaches the dashed circle.",
            )
        : k === 0
          ? tr(
              "这个任务按上下分类。扇形里的样本跨过了分界线，在扇形附近判断得不错。",
              "This task splits top from bottom. The samples in the sector straddle the dividing line, so predictions near the sector are good.",
            )
          : tr(
              "旋转会把上半的样本转到下半，标签却没跟着变。增强在制造错误标签，准确率一路跌向一半。",
              "Rotation carries top samples into the bottom half without changing their labels. The augmentation manufactures wrong labels and accuracy falls toward one half.",
            );
    return (
      note(words) +
      svg(w, 232, tr("旋转增强", "Rotation augmentation"), g) +
      readings([
        [tr("测试准确率", "Test accuracy"), fmt(100 * acc, 0) + "%", orange],
        [tr("训练样本", "Training samples"), 18 * (k + 1)],
      ])
    );
  }
  // Latent codes on top, data and reconstructions below.
  function vae(x, _, w) {
    const beta = 10 ** x,
      m = NeuralMath.linearVAE(beta),
      s = Math.sqrt(m.s2);
    const Z = (z) => 40 + ((w - 80) * (z + 3.5)) / 7,
      H = (d) => Math.max(14, 112 - 110 * d);
    const pdf = (z, mu, v) => Math.exp(-((z - mu) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
    const zs = Array.from({ length: 351 }, (_, i) => -3.5 + i / 50);
    const agg = (z) => NeuralMath.vaeData.reduce((t, d) => t + pdf(z, m.a * d, m.s2), 0) / NeuralMath.vaeData.length;
    let g = line(Z(-3.5), 112, Z(3.5), 112, ink, 1.2);
    g += `<polygon points="${Z(-3.5)},112 ${zs.map((z) => Z(z) + "," + H(agg(z))).join(" ")} ${Z(3.5)},112" fill="${teal}" fill-opacity="0.35" stroke="${teal}" stroke-width="2"/>`;
    g += `<polyline points="${zs.map((z) => Z(z) + "," + H(pdf(z, 0, 1))).join(" ")}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    for (const d of NeuralMath.vaeData) g += line(Z(m.a * d), 112, Z(m.a * d), 118, violet, 2);
    for (const z of [-3, -2, -1, 0, 1, 2, 3]) g += text(Z(z), 130, z, ink);
    g += text(Z(-3.5), 12, tr("潜空间 z：青色是所有编码合起来，虚线是先验 N(0, 1)", "Latent z: teal is all codes together, dashed is the prior N(0, 1)"), ink, "start");
    // Data axis: where each point is reconstructed.
    const Xd = (v) => 40 + ((w - 80) * (v + 4)) / 8,
      y0 = 176;
    let h = line(Xd(-4), y0, Xd(4), y0, ink, 1.2);
    for (const v of [-4, -2, 0, 2, 4]) h += text(Xd(v), y0 + 30, v, ink);
    h += text(Xd(-4), 150, tr("数据 x：紫点是样本，青点是重构的平均位置", "Data x: violet are samples, teal are mean reconstructions"), ink, "start");
    for (const d of NeuralMath.vaeData) {
      const r = m.b * m.a * d;
      h += line(Xd(d), y0 - 8, Xd(r), y0 + 8, grid, 1.4) + dot(Xd(d), y0 - 8, violet, 5) + dot(Xd(r), y0 + 8, teal, 5);
    }
    const words = m.collapsed
      ? tr(
          "β ≥ 5：KL 的代价超过了重构的收益，编码器干脆忽略输入，所有样本都编码成 N(0, 1)，全部重构成 0。这叫后验坍缩。",
          "β ≥ 5: the KL cost outweighs the reconstruction gain, so the encoder ignores its input, codes every sample as N(0, 1) and reconstructs everything as 0. This is posterior collapse.",
        )
      : beta < 0.15
        ? tr(
            "β 很小：每个样本的编码几乎是一个点，彼此之间留着空隙。从先验里随机取一个 z，常落在空隙里。",
            "With a small β, each sample’s code is almost a point and gaps separate them. A random z from the prior often lands in a gap.",
          )
        : tr(
            "编码彼此重叠，合起来接近先验 N(0, 1)。从先验采样也能落在有数据的地方，代价是重构向 0 收缩、变得模糊。",
            "The codes overlap and together resemble the prior N(0, 1). Samples from the prior land where data lives, at the cost of reconstructions shrinking toward 0 and blurring.",
          );
    return (
      note(words) +
      svg(w, 214, tr("线性 VAE", "A linear VAE"), g + h) +
      readings([
        [tr("重构误差", "Reconstruction error"), fmt(m.recon, 2), teal],
        ["KL", fmt(m.kl, 2), violet],
        [tr("编码标准差 s", "Code spread s"), fmt(s, 2)],
      ])
    );
  }
  const formatNames = { fp32: "FP32", bf16: "BF16", fp16: "FP16" };
  // Three number formats on one log axis, then the bits the chosen format stores.
  function formats(v, name, w) {
    const x = 10 ** v,
      r = NeuralMath.roundFloat(x, name),
      L = NeuralMath.floatLimits(name);
    const X = (d) => 62 + ((w - 80) * (d + 10)) / 16;
    let g = "";
    ["fp32", "bf16", "fp16"].forEach((f, i) => {
      const y = 24 + 34 * i,
        F = NeuralMath.floatLimits(f),
        chosen = f === name,
        c = chosen ? violet : ink;
      const lo = Math.max(-10, Math.log10(F.minSub)),
        mid = Math.max(-10, Math.log10(F.minNormal)),
        hi = Math.min(6, Math.log10(F.max));
      g += line(X(-10), y + 9, X(6), y + 9, grid, 1);
      if (mid > lo) g += rect(X(lo), y + 2, X(mid) - X(lo), 14, c, chosen ? 0.22 : 0.1);
      g += rect(X(mid), y + 2, X(hi) - X(mid), 14, c, chosen ? 0.55 : 0.25, chosen ? c : "none");
      if (hi >= 6) g += text(X(6) + 2, y + 13, "→", c, "start");
      g += `<text x="54" y="${y + 13}" text-anchor="end" style="fill:${c};font-weight:${chosen ? 700 : 400}">${formatNames[f]}</text>`;
    });
    for (const d of [-9, -6, -3, 0, 3, 6]) g += text(X(d), 134, "10" + sup(d), ink);
    g += line(X(v), 16, X(v), 122, orange, 2.2);
    // Bit layout: sign, exponent field, mantissa field.
    const bits = NeuralMath.floatBits(x, name),
      n = bits.length,
      bw = Math.min(22, (w - 40) / n),
      x0 = (w - n * bw) / 2,
      y0 = 150;
    bits.forEach((bit, i) => {
      const c = i === 0 ? ink : i <= L.e ? violet : teal;
      g += rect(x0 + i * bw + 0.5, y0, bw - 1, 20, c, bit ? 0.8 : 0.12);
      if (bw >= 12) g += text(x0 + (i + 0.5) * bw, y0 + 14, bit, bit ? bg : ink);
    });
    g += text(x0 + bw / 2, y0 + 36, tr("符号", "sign"), ink);
    g += text(x0 + bw * (1 + L.e / 2), y0 + 36, tr("指数 " + L.e + " 位", L.e + " exponent bits"), violet);
    g += text(x0 + bw * (1 + L.e + L.m / 2), y0 + 36, tr("尾数 " + L.m + " 位", L.m + " mantissa bits"), teal);
    const err = r.kind === "overflow" ? "∞" : sci(Math.abs(r.value - x) / x);
    const status = {
      normal: tr("正常", "Normal"),
      subnormal: tr("次正规", "Subnormal"),
      underflow: tr("下溢为 0", "Underflow to 0"),
      overflow: tr("上溢为 ∞", "Overflow to ∞"),
    }[r.kind];
    const words = {
      normal: tr(
        `落在 ${formatNames[name]} 的正常范围内，只丢了尾数放不下的低位。相对误差不超过 2${sup(-(L.m + 1))}。`,
        `Inside the normal range of ${formatNames[name]}. Only the low bits that do not fit in the mantissa are lost, so the relative error is at most 2${sup(-(L.m + 1))}.`,
      ),
      subnormal: tr(
        "进入次正规区：指数已经最小，只能用尾数的高位补 0 来表示，有效位变少，相对误差变大。",
        "In the subnormal range the exponent is already at its minimum, so leading mantissa bits become zeros. Fewer significant bits remain and the relative error grows.",
      ),
      underflow: tr(
        "比最小次正规数的一半还小，直接舍入为 0。梯度落在这里会整个消失。",
        "Smaller than half the smallest subnormal number, so it rounds to 0. A gradient here vanishes completely.",
      ),
      overflow: tr(
        "超过最大有限值，变成 ∞。之后的计算会一路传出 ∞ 或无意义的结果。",
        "Above the largest finite value, so it becomes ∞. Later arithmetic spreads ∞ or meaningless results.",
      ),
    }[r.kind];
    return (
      note(words) +
      svg(w, 196, tr("三种浮点格式的范围", "Ranges of three floating-point formats"), g) +
      readings([
        [tr("要存的数", "Value"), sci(x), orange],
        [tr("实际存成", "Stored as"), sci(r.value)],
        [tr("相对误差", "Relative error"), err],
        [tr("状态", "Status"), status],
      ])
    );
  }
  // Loss scaling shifts the whole gradient histogram right on a log axis.
  function lossScaling(k, name, w) {
    const L = NeuralMath.floatLimits(name),
      f = NeuralMath.scaledGradients(name, k),
      sd = NeuralMath.gradientSpread.sd;
    const X = (d) => 30 + ((w - 46) * (d + 12)) / 20,
      base = 150,
      Y = (p) => base - 300 * p;
    const pdf = (d) => Math.exp(-(((d - f.mu) / sd) ** 2) / 2) / (sd * Math.sqrt(2 * Math.PI));
    const under = Math.log10(L.minSub / 2),
      normal = Math.log10(L.minNormal),
      over = Math.log10(L.overflowAt);
    let g = "";
    if (under > -12) g += rect(X(-12), 18, X(under) - X(-12), base - 18, orange, 0.1) + text((X(-12) + X(under)) / 2, 32, tr("变成 0", "→ 0"), orange);
    if (normal > -12) g += rect(X(Math.max(-12, under)), 18, X(normal) - X(Math.max(-12, under)), base - 18, ink, 0.05) + text((X(Math.max(-12, under)) + X(normal)) / 2, 32, tr("次正规", "subnormal"), ink);
    if (over < 8) g += rect(X(over), 18, X(8) - X(over), base - 18, orange, 0.1) + text((X(over) + X(8)) / 2, 32, "∞", orange);
    // Fill the density piece by piece so each region keeps its own color.
    const cuts = [-12, under, normal, over, 8].map((d) => Math.max(-12, Math.min(8, d)));
    const colors = [orange, ink, teal, orange],
      alpha = [0.75, 0.3, 0.55, 0.75];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      if (b - a < 1e-6) continue;
      const xs = Array.from({ length: 41 }, (_, j) => a + ((b - a) * j) / 40);
      g += `<polygon points="${X(a)},${base} ${xs.map((d) => X(d) + "," + Y(pdf(d))).join(" ")} ${X(b)},${base}" fill="${colors[i]}" fill-opacity="${alpha[i]}"/>`;
    }
    g += line(X(-12), base, X(8), base, ink, 1.2);
    for (const d of [-12, -8, -4, 0, 4, 8]) g += text(X(d), base + 16, "10" + sup(d), ink);
    g += text(w - 16, base + 32, tr("|梯度| × S", "|gradient| × S"), ink, "end");
    const words =
      name === "bf16"
        ? tr(
            "BF16 的指数位和 FP32 一样多，这段坐标轴整个都在正常范围内。S 取多少都不会下溢或上溢，代价是尾数只有 7 位。",
            "BF16 has as many exponent bits as FP32, so this whole axis is in its normal range. No S causes underflow or overflow. The price is a 7-bit mantissa.",
          )
        : f.over > 1e-4
          ? tr(
              "S 太大：最大的一批梯度溢出成 ∞。只要有一个 ∞，这一步就得作废，动态缩放会把 S 减半。",
              "S is too large: the biggest gradients overflow to ∞. A single ∞ ruins the step, so dynamic scaling skips it and halves S.",
            )
          : f.under > 1e-3
            ? tr(
                "S 还不够大：一部分梯度直接变成 0，还有很多挤在次正规区，精度很差。",
                "S is not large enough yet: some gradients become exactly 0 and many more are squeezed into the subnormal range with poor precision.",
              )
            : tr(
                "几乎所有梯度都落在正常范围。更新参数前再除以 S，数值就还原了。",
                "Almost every gradient now sits in the normal range. Divide by S before the update and the values are restored.",
              );
    const pct = (p) => fmt(100 * Math.max(0, p), 1) + "%";
    return (
      note(words) +
      svg(w, 186, tr("损失缩放", "Loss scaling"), g) +
      readings([
        ["S", "2" + sup(k)],
        [tr("下溢为 0", "Underflow to 0"), pct(f.under), orange],
        [tr("次正规", "Subnormal"), pct(f.subnormal)],
        [tr("上溢为 ∞", "Overflow to ∞"), pct(f.over), orange],
      ])
    );
  }
  // One time axis: the schedule on top, the noisy loss below on a log scale.
  function schedule(t, kind, w) {
    const run = NeuralMath.scheduleRun(kind),
      flat = NeuralMath.scheduleRun("constant");
    const X = (k) => 46 + ((w - 62) * k) / 100,
      E = (e) => 86 - 128 * e,
      floor = 1e-5,
      L = (l) => 118 + (1 - Math.log10(Math.max(l, floor))) * 24;
    let g = text(X(0) + 6, 13, "η", ink, "start");
    for (const e of [0, 0.25, 0.5]) g += line(X(0), E(e), X(100), E(e), e ? grid : ink) + text(40, E(e) + 4, e, ink, "end");
    for (const p of [1, -1, -3, -5])
      g += line(X(0), L(10 ** p), X(100), L(10 ** p), grid) + text(40, L(10 ** p) + 4, "10" + (p === 1 ? "" : "<tspan dy='-5' font-size='9'>" + p + "</tspan>"), ink, "end");
    for (const k of [0, 25, 50, 75, 100]) g += text(X(k), 282, k);
    g += text(w - 14, 270, "t", ink, "end") + text(X(100), 108, tr("期望损失 · 淡线为一次带噪运行", "Expected loss · faint line is one noisy run"), ink, "end");
    const curve = (values, f, c, width = 2.2, dash = "") =>
      `<polyline points="${values.map((v, k) => X(k) + "," + f(v)).join(" ")}" fill="none" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"/>`;
    g += `<g opacity=".28">${curve(run.loss, L, violet, 1)}</g>`;
    if (kind !== "constant") g += curve(flat.eta, E, ink, 1.2, "4 3") + curve(flat.expected, L, ink, 1.4, "4 3");
    g += curve(run.eta, E, violet, 2.6) + curve(run.expected, L, violet, 2.6);
    const k = Math.min(t, 99);
    g += line(X(t), 10, X(t), 262, orange, 1.2, "4 3") + dot(X(k), E(run.eta[k]), orange, 5) + dot(X(t), L(run.expected[t]), orange, 5);
    const sci = (v) => (v < 1e-4 ? v.toExponential(1) : v < 0.01 ? fmt(v, 4) : fmt(v, 3));
    const words = {
      constant: tr(
        "学习率一直是 0.5。期望损失很快下降，之后停在 0.015 的平台上，不再变低。",
        "The rate stays at 0.5. Expected loss drops fast, then sits on a plateau at 0.015.",
      ),
      step: tr(
        "第 50、75 步把学习率降为原来的十分之一。每降一次，噪声平台就跟着下沉一截。",
        "At steps 50 and 75 the rate falls tenfold. Each cut lowers the noise plateau.",
      ),
      cosine: tr(
        "前 10 步线性预热，之后沿余弦曲线平滑降到 0。步子越来越小，噪声也越来越推不动参数。",
        "Ten warmup steps, then a smooth cosine decay to 0. Smaller steps let noise move the weight less and less.",
      ),
    }[kind];
    return (
      note(words) +
      svg(w, 290, tr("学习率调度与损失", "Learning-rate schedule and loss"), g) +
      readings([
        [tr("第 t 步 η", "η at step t"), fmt(run.eta[k], 3), violet],
        [tr("期望损失", "Expected loss"), sci(run.expected[t]), violet],
        [tr("最后 10 步平均", "Mean of last 10"), sci(run.tail), violet],
        [tr("恒定 0.5 对照", "Constant 0.5"), sci(flat.tail)],
      ])
    );
  }
  // Use a logarithmic vertical axis so tiny nonzero gradients remain visible.
  function decay(k, mode, width) {
    const trial = NeuralMath.decayTrial(mode);
    const step = k <= 5 ? 1 : 2,
      phase = k - 5 * (step - 1);
    const rows = [trial.coupled, trial.separate],
      now = rows[0][step - 1];
    const completed = Math.floor(k / 5);
    const w = Math.max(240, width),
      mid = w / 2,
      span = Math.min(w - 26, 506);
    const x1 = mid - span / 4,
      x2 = mid + span / 4,
      card = span / 2 - 8;
    const left = mid - span / 2,
      right = mid + span / 2;
    function show(v, digits = 5) {
      if (v === 0) return "0";
      let s;
      if (Math.abs(v) < 0.0001) {
        const [m, e] = v.toExponential(2).split("e");
        s = +m + "e" + e;
      } else s = String(+v.toFixed(digits));
      return s.replaceAll("-", "−");
    }
    const number = (name, v, seen = true) => {
      if (!seen) return name + " = ?";
      const value = show(v);
      const exact = Math.abs(Number(value.replaceAll("−", "-")) - v) <= Math.abs(v) * 1e-12;
      const op = exact ? "=" : "≈";
      return name + (value.includes("e") ? op : " " + op + " ") + value;
    };
    const stages = [
      tr("先猜方向", "Predict"),
      tr("送入梯度", "Route gradients"),
      tr("更新两项平均", "Update averages"),
      tr("修正初始偏差", "Correct bias"),
      tr("算两项位移", "Find both moves"),
      tr("合计并移动", "Add and move"),
    ];
    const title = tr("第 " + step + " 步", "Step " + step) + " · " + stages[phase];
    const summary = [title];
    let g = "";
    [
      [x1, "g", now.g, ink],
      [x2, "λθ", now.pull, orange],
    ].forEach(([x, label, v, c]) => {
      const value = number(label, v);
      g += rect(x - card / 2, 4, card, 27, c, 0.07, c) + text(x, 22, value, c);
      summary.push(value);
    });
    function head(x, y, c) {
      return line(x - 3.8, y - 5, x, y, c, 1.9) + line(x, y, x + 3.8, y - 5, c, 1.9);
    }
    const path = (d, c, dash = "") =>
      `<path d="${d}" stroke="${c}" stroke-dasharray="${dash}" fill="none" stroke-width="2"/>`;
    // Solid arrows enter the averages. The dashed bypass reaches only W's direct move.
    const main = phase >= 1 ? ink : grid,
      branch = phase >= 1 && now.pull ? orange : grid;
    const end1 = x1 + card * 0.19,
      end2 = x2 - card * 0.19,
      from = x1 - card * 0.15;
    g += line(from, 32, from, 58, main, 2) + head(from, 58, main);
    g += path(`M ${x1 + 7} 32 C ${x1 + 7} 49 ${end2} 37 ${end2} 58`, main) + head(end2, 58, main);
    g += path(`M ${x2 - 7} 32 C ${x2 - 7} 49 ${end1} 37 ${end1} 58`, branch) + head(end1, 58, branch);
    const bend = right + 8,
      dest = right - 4;
    g += path(
      `M ${x2 + card * 0.25} 32 Q ${bend} 32 ${bend} 45 L ${bend} 262 Q ${bend} 272 ${dest} 272`,
      branch,
      "5 3"
    );
    g += line(dest + 5, 268, dest, 272, branch, 2) + line(dest + 5, 276, dest, 272, branch, 2);

    rows.forEach((history, j) => {
      const x = j ? x2 : x1,
        color = j ? teal : violet,
        title = j ? "AdamW" : "Adam + L₂";
      const r = history[step - 1],
        carry = step === 2 && phase < 2,
        state = carry ? history[0] : r;
      const fields = [
        [title, number("a", r.a, phase >= 1)],
        [
          number(carry ? "m₁" : "m", state.m, phase >= 2 || carry),
          number(carry ? "v₁" : "v", state.v, phase >= 2 || carry),
        ],
        [number("m̂", r.mh, phase >= 3), number("r", r.rms, phase >= 3)],
      ];
      fields.forEach(([v, u], index) => {
        const y = 61 + index * 53,
          focus = phase === index + 1,
          arrived = phase > index;
        g += rect(x - card / 2, y, card, 42, color, focus ? 0.14 : 0.044, focus ? color : grid);
        g +=
          text(x, y + 16, v, index === 0 || arrived ? color : ink) +
          text(x, y + 34, u, arrived ? color : ink);
        const arrow = phase >= index + 2 ? color : grid;
        g += line(x, y + 42, x, y + 50, arrow, 1.6) + head(x, y + 50, arrow);
        summary.push(v, u);
      });
      const ready = phase >= 4;
      g += rect(x - card / 2, 220, card, 77, color, phase === 4 ? 0.11 : 0.035, phase === 4 ? color : grid);
      // The two bars share a centered scale from −0.11 to +0.11 on both sides.
      [
        [r.adaptive, "A", color],
        [r.shrink, "D", j ? orange : ink],
      ].forEach(([v, label, c], f) => {
        const top = 235 + f * 36,
          baseline = top + 10,
          half = card / 2 - 8;
        const value = number(label, v, ready);
        g += text(x, top, value, ready ? c : ink);
        g +=
          line(x - half, baseline, x + half, baseline, grid, 4) +
          line(x, baseline - 5, x, baseline + 5, ink, 1);
        if (ready && v !== 0) {
          const end = x + (half * v) / 0.11;
          g += line(x, baseline, end, baseline, c, 4.5) + line(end, baseline - 3, end, baseline + 3, c, 1.8);
        }
        summary.push(value);
      });
      const total = number("Δθ", r.delta, phase === 5);
      g += text(x, 314, total, phase === 5 ? color : ink);
      summary.push(total);
    });

    // Both tracks use the same parameter scale, distinct from the bars above.
    const a = left + 28,
      b = right - 7,
      p = (v) => a + ((b - a) * (v - 1.8)) / 0.4;
    for (const tick of [1.8, 1.9, 2, 2.1, 2.2]) {
      const x = p(tick);
      g += line(x, 323, x, 368, tick === 2 ? ink : grid, tick === 2 ? 1.3 : 1, "3 3");
      g += text(x, 383, show(tick));
    }
    const latest = [];
    rows.forEach((history, j) => {
      const y = j ? 356 : 334,
        c = j ? teal : violet,
        name = j ? "W" : "L₂";
      const position = completed ? history[completed - 1].theta : 2;
      g += text(left + 5, y + 4, name, c) + line(a, y, b, y, grid, 1.8);
      let prev = 2;
      for (let i = 0; i < completed; i++) {
        const next = history[i].theta;
        g += line(p(prev), y, p(next), y, c, 3) + dot(p(prev), y, c, 2.6);
        prev = next;
      }
      g += dot(p(position), y, c, 4.6);
      summary.push(number(name + " θ", position));
      latest.push(show(position));
    });
    const sgd = completed ? trial.sgd : 2;
    const tips = [
      tr(
        "两边都从 θ = 2 出发。数据梯度 g 相同，观察橙线在哪里汇入。",
        "Both start at θ = 2 with the same data gradient g. Follow the orange path."
      ),
      tr(
        "左侧 a = g + λθ。右侧 a = g，虚线绕过两项平均。",
        "Left, a = g + λθ. Right, a = g. The dashed path bypasses both averages."
      ),
      tr("m 平均带符号的输入，v 平均输入的平方。", "m averages signed inputs. v averages their squares."),
      tr(
        "第一步修正后，m̂ 回到 a，r 回到它的绝对值。",
        "At step one, bias correction recovers a for m̂ and its magnitude for r."
      ),
      tr(
        "A 是自适应位移。右侧另算 D = −ηλθ。竖线为 0，向右增加。",
        "A is the adaptive move. The right lane also applies D = −ηλθ. Right of the tick means positive."
      ),
      {
        split: tr(
          "左边减小，右边增大。数据梯度相同，进入平均的数却一正一负。",
          "Left falls, right rises. The two inputs to the averages have opposite signs."
        ),
        flat: tr(
          "g 为 0。左边仍把 0.1 送进平均，右边只按比例收缩。",
          "With g = 0, the left still averages 0.1. The right only shrinks the parameter."
        ),
        cancel: tr(
          "左边的输入恰好抵消。右边仍记住了负梯度。",
          "The left input cancels exactly. The right still remembers a negative gradient."
        ),
        strong: tr(
          "两边都向右。左侧输入仍为负，右侧额外扣掉 0.01。",
          "Both move right. The left input stays negative and the right loses an extra 0.01."
        ),
        bare: tr("λ 为 0，输入与更新完全相同。", "With λ = 0 the two inputs and updates agree."),
        tiny: tr(
          "负梯度远小于 ε。右侧 A 的增量小于 D 的收缩量。",
          "The negative gradient is tiny next to ε. On the right, the increase from A cannot offset D."
        ),
      }[mode],
      tr(
        "新一步，g 和 λ 都是 0。先看上一步留下的 m₁、v₁。",
        "Now g and λ are zero. Look at the saved m₁ and v₁ before updating."
      ),
      tr(
        "a 为 0，m 变成旧值的 90%，v 变成旧值的 99.9%。",
        "With a = 0, m keeps 90% of its old value and v keeps 99.9%."
      ),
      tr(
        "计数已到 2。修正时仍要算上第一次收到的输入。",
        "The step count is two. Bias correction still accounts for the first input."
      ),
      tr(
        "两边 D 都是 0。只有过去留下的方向能让参数移动。",
        "Both D terms are zero. Only a remembered direction can move the parameter."
      ),
      mode === "split"
        ? tr(
            "相反的历史又把两点各推开约 0.067。普通 SGD 停在原处。",
            "Opposite histories move each point about 0.067 farther out. Plain SGD stays put."
          )
        : tr(
            "回看第 5 帧。哪个位置仍在变化？检查它的 m 是否为 0。",
            "Compare frame 5. Which positions still move? Check whether m is zero."
          ),
    ];
    return (
      note(title) +
      svg(w, 392, summary.join(". "), g) +
      readings([
        ["Adam + L₂", latest[0], violet],
        ["AdamW", latest[1], teal],
        ["SGD", show(sgd), ink],
      ]) +
      note(tips[k])
    );
  }

  function stability(n, a, w) {
    const X = (x) => 46 + ((w - 65) * x) / 12,
      Y = (b) => 52 - 19 * b;
    const factors = [a, 1 + a],
      colors = [violet, teal];
    let g = "";
    for (const y of [2, 0, -2, -4, -6, -8])
      g += line(X(0), Y(y), X(12), Y(y), y ? grid : ink) + text(40, Y(y) + 4, "10^" + y, ink, "end");
    for (let i = 0; i <= 12; i += 2) g += text(X(i), 242, i);
    g += line(X(n), 10, X(n), 226, orange, 1.2, "4 3");
    factors.forEach((f, j) => {
      g += trace(
        Array.from({ length: n + 1 }, (_, i) => [X(i), Y(i * Math.log10(Math.abs(f)))]),
        colors[j]
      );
    });
    const val = (x) => (Math.abs(x) < 0.001 ? x.toExponential(2) : fmt(x, 4));
    return (
      note(tr("纵轴 · 梯度绝对值　横轴 · 层数", "Gradient magnitude by depth")) +
      svg(w, 254, tr("直接相乘与残差路径的梯度", "Plain and residual gradients"), g) +
      readings([
        ["aⁿ", val(a ** n), violet],
        ["(1+a)ⁿ", val((1 + a) ** n), teal],
      ])
    );
  }
  function norm(v, mode, w) {
    const byRow = mode === "ln",
      { input, mu, variance, output } = NeuralMath.norm(v, byRow);
    const cw = Math.min(95, (w - 70) / 3),
      left = (w - 3 * cw) / 2;
    let g = "";
    for (let j = 0; j < 3; j++) g += text(left + (j + 0.5) * cw, 22, "F" + (j + 1));
    input.forEach((row, i) => {
      const y = 34 + 44 * i;
      g += text(left - 10, y + 23, i ? "B" : "A");
      row.forEach((a, j) => {
        const x = left + j * cw,
          included = byRow ? i === 0 : j === 0;
        g +=
          rect(
            x + 1,
            y,
            cw - 3,
            40,
            included ? teal : ink,
            included ? 0.18 : 0.04,
            !i && !j ? violet : "none"
          ) + text(x + cw / 2, y + 24, a, i && !j ? orange : ink);
      });
    });
    return (
      note(tr("紫框是目标，青色格一起计算统计量", "Purple outline = target · Teal = values used")) +
      svg(w, 132, tr("比较沿列与沿行归一化", "Compare column and row normalization"), g) +
      readings([
        ["μ", fmt(mu, 4)],
        ["σ²", variance > 0 && variance < 0.001 ? variance.toExponential(2) : fmt(variance, 4)],
        ["A₁", fmt(output, 3), violet],
      ])
    );
  }

  function tile(x, y, size, value, color, shade, frame = "none") {
    const label = value === null ? "0" : value;
    return (
      rect(x + 1, y + 1, size - 2, size - 2, color, shade, frame) +
      text(x + size / 2, y + size / 2 + 4, label, value === null ? "var(--a-faint)" : ink)
    );
  }
  function conv(k, pad, w) {
    const { input, kernel, m, stride, patches, now } = NeuralMath.conv(k, pad);
    const d = Math.min(36, (w - 43) / 10),
      x0 = (w - 10 * d - 24) / 2,
      x1 = x0 + 7 * d + 24;
    const top = 31,
      px = x0 + ((7 - m) * d) / 2,
      py = top + ((7 - m) * d) / 2;
    let g =
      text(x0 + 3.5 * d, 19, tr("输入", "Input") + " " + m + "×" + m) +
      text(x1 + 1.5 * d, 19, tr("卷积核", "Kernel"));
    input.forEach((v, i) => {
      const selected = now.cells.includes(i);
      g += tile(
        px + (i % m) * d,
        py + Math.floor(i / m) * d,
        d,
        v,
        selected ? orange : violet,
        v ? 0.31 : 0.06
      );
    });
    g += rect(px + now.x * d, py + now.y * d, 3 * d, 3 * d, orange, 0.03, orange);
    kernel.forEach((v, i) => {
      const x = x1 + (i % 3) * d,
        y = top + Math.floor(i / 3) * d;
      g += tile(x, y, d, v, v < 0 ? orange : teal, v ? 0.22 : 0.06);
      const active = i === k;
      g += tile(
        x,
        y + 4 * d,
        d,
        i <= k ? patches[i].result : "·",
        teal,
        i <= k ? Math.abs(patches[i].result) * 0.1 + 0.04 : 0.03,
        active ? teal : "none"
      );
    });
    g += text(x1 + 1.5 * d, top + 3.5 * d + 4, tr("输出", "Output"));
    const sums = [0, 1, 2].map((i) => now.dots.slice(i * 3, i * 3 + 3).reduce((a, b) => a + b, 0));
    return (
      svg(
        w,
        40 + 7 * d,
        tr(
          "橙框内九个数与右上角卷积核逐项相乘",
          "The orange patch multiplies the top-right kernel elementwise"
        ),
        g
      ) +
      note(
        tr("逐行点积", "Row sums") +
          "　" +
          sums.map((v) => (v < 0 ? "(" + v + ")" : v)).join(" + ") +
          " = " +
          now.result
      ) +
      readings([
        [tr("步幅", "Stride"), stride],
        [tr("填充", "Padding"), Number(pad)],
        [tr("输出坐标", "Output index"), "(" + Math.floor(k / 3) + ", " + (k % 3) + ")", teal],
      ])
    );
  }
  function learnFilter(k, useFlat, w) {
    const { pixels, weights, patches, updates, count, subtotal, loss, reverse } = NeuralMath.filterStep(
      k,
      useFlat
    );
    const num = (n) => (n === null ? "—" : String(+n.toFixed(4)).replace("-", "−"));
    const names = ["A", "B", "C"];
    const letters = ["a", "b", "c"];
    const near = k >= 9;
    const amount = (n) => (near ? (n < 0.0001 ? "&lt;0.0001" : "≈ " + num(n)) : num(n));
    const span = Math.min(w - 12, 540),
      left = (w - span) / 2;
    const rail = 46,
      column = (span - rail) / 3;
    const X = (i) => left + rail + (i + 0.5) * column;
    const strip = Math.max(70, Math.min(142, span - 166)),
      gap = Math.min(42, span * 0.04);
    // Leave room for the sign and four decimal places in the first cell.
    const start = left + strip + gap,
      available = span - strip - gap,
      first = Math.max(56, available / 3),
      other = (available - first) / 2;
    const W = (j) => start + (j ? first + (j - 0.5) * other : first / 2);
    const d = Math.min((column - 9) / 3, 29);
    const pixel = (x, y, width, value) =>
      rect(x - width / 2 + 1, y, width - 2, 22, value ? "#f4f6fb" : "#283046", 1, "var(--a-faint)") +
      text(x, y + 15, value, value ? "#202538" : "#ffffff");
    // The upper paths show a single coefficient reused in all three windows.
    // Below, each residual sends its contribution back to that same coefficient.
    const arrow = (x, y, end, bottom, active) => {
      const mid = (y + bottom) / 2;
      return `<path d="M ${x} ${y} C ${x} ${mid} ${end} ${mid} ${end} ${bottom - 2}" stroke="${violet}" fill="none" opacity="${active ? 1 : 0.36}" stroke-width="${active ? 2.1 : 1.2}"/><path d="M ${end - 3.4} ${bottom - 5.5} L ${end} ${bottom} L ${end + 3.4} ${bottom - 5.5}" fill="none" stroke="${violet}" stroke-width="1.5"/>`;
    };
    let g = text(left + strip / 2, 16, tr("像素", "Pixels"));
    pixels.forEach((p, i) => (g += pixel(left + ((i + 0.5) * strip) / 5, 26, strip / 5, p)));
    if (count)
      g += rect(left + ((count - 1) * strip) / 5 - 1, 23, (3 * strip) / 5 + 2, 28, orange, 0, orange);
    weights.forEach((v, i) => {
      const unit = i === 0 ? first : other;
      const c = i === 2 ? violet : ink;
      g +=
        text(W(i), 16, letters[i], c) +
        rect(W(i) - unit / 2 + 2, 23, unit - 4, 28, c, 0.09, i === 2 ? c : grid) +
        text(W(i), 41, num(v), c);
    });
    const labels = [
      tr("窗口", "Patch"),
      tr("位置", "Site"),
      tr("目标", "Target"),
      tr("预测", "Output"),
      tr("误差", "Error"),
      count ? "e × R" : "e² / 2",
    ];
    [102, 126, 149, 172, 195, 220].forEach(
      (y, i) => (g += text(left + rail / 2, y, labels[i], i === 5 && count ? violet : ink))
    );
    for (const y of [134, 157, 180, 203]) g += line(left, y, left + span, y);
    const received = [];
    patches.forEach(({ x, target, prediction, error, contribution }, i) => {
      const center = X(i),
        active = count === i + 1,
        collected = i < count && contribution !== null;
      if (active) g += rect(center - column / 2 + 2, 80, column - 4, 152, orange, 0.06, orange);
      g += arrow(W(2), 52, center + d, 83, !count || active);
      x.forEach((v, j) => (g += pixel(center + (j - 1) * d, 87, d, v)));
      g += rect(center + d - d / 2, 86, d, 24, violet, 0, violet);
      g += text(center, 126, names[i], active ? orange : ink);
      g += text(center, 149, num(target), teal) + text(center, 172, num(prediction));
      g += text(center, 195, num(error), error > 0 ? orange : error < 0 ? teal : ink);
      const value = count
        ? !contribution
          ? "—"
          : collected
            ? num(contribution[2])
            : "·"
        : error === null
          ? "—"
          : near
            ? "≈ " + num((error * error) / 2)
            : num((error * error) / 2);
      g += rect(center - column / 2 + 5, 206, column - 10, 21, violet, collected ? 0.16 : 0.045);
      g += text(center, 221, value, count ? violet : ink);
      if (collected) received.push(i);
    });
    let hint;
    if (count) {
      for (const i of received) g += arrow(X(i), 229, X(2) + (i - 1) * 11, 255, i === count - 1);
      g += text(left + rail / 2, 276, tr("累计", "Sum"));
      subtotal.forEach((v, j) => {
        const c = j === 2 ? violet : ink;
        g += rect(X(j) - column / 2 + 2, 258, column - 4, 37, c, 0.09, j === 2 ? c : grid);
        g += text(X(j), 272, letters[j], c) + text(X(j), 289, num(v), c);
      });
      const p = patches[count - 1];
      hint = p.contribution
        ? names[count - 1] + " → c　" + num(p.error) + " × " + p.x[2] + " = " + num(p.contribution[2])
        : tr("C 没有标签，保留预测，跳过梯度。", "C has no label. Keep its output and skip its gradient.");
      if (k === 7 && useFlat) hint = "∂L/∂c = −0.5 − 0.25 + 0.75 = 0";
    } else {
      let formula;
      if (k === 0) {
        formula = tr("三个权重都从 0 开始", "All three weights start at 0");
        hint = tr(
          "沿紫线看同一个 c 乘上三处最右侧的像素。",
          "Follow c to the rightmost pixel in each patch."
        );
      } else if (k === 4 || k === 8) {
        const previous = NeuralMath.filterStep(k - 1, useFlat);
        const j = k === 8 && useFlat ? 0 : 2,
          v = previous.subtotal[j];
        formula =
          letters[j] +
          " ← " +
          num(previous.weights[j]) +
          " − ¼ × " +
          (v < 0 ? "(" + num(v) + ")" : num(v)) +
          " = " +
          num(weights[j]);
        hint =
          k === 4
            ? tr("第一次更新后，整片亮处也有了响应。", "After one update even the flat patch responds.")
            : useFlat
              ? tr("c 不动，a 变负，亮区误报减弱。", "c stays put. A negative a reduces the false response.")
              : tr("a 仍为 0，整片亮处也报出 1。", "a is still 0. The flat patch now scores 1.");
      } else {
        formula =
          (reverse ? tr("翻转测试", "Flip test") : tr("训练结束", "After training")) +
          "　≈ [" +
          weights.map(num).join(", ") +
          "]";
        hint = reverse
          ? tr(
              "权重已固定。看 A 的亮区和 B、C 的反向边缘。",
              "Weights are frozen. Compare flat A with the falling edges at B and C."
            )
          : tr("已做 128 次更新，数值取近似值。", "128 updates completed. Values are rounded.");
      }
      g += rect(left + 2, 251, span - 4, 37, violet, 0.08) + text(w / 2, 274, formula, violet);
    }
    const alt = [
      tr("卷积核", "Kernel") + " " + weights.map(num).join(", "),
      ...patches.map(
        (p, i) =>
          names[i] +
          " " +
          p.x.join("") +
          " " +
          tr("预测", "output") +
          " " +
          num(p.prediction) +
          " " +
          tr("目标", "target") +
          " " +
          num(p.target)
      ),
      subtotal
        ? tr("累计梯度", "Gradient so far") + " " + subtotal.map(num).join(", ")
        : tr("未累加梯度", "No gradient accumulation"),
    ].join(". ");
    return (
      svg(w, 303, alt, g) +
      note(hint) +
      readings([
        [tr("更新次数", "Updates"), updates],
        [reverse ? tr("测试损失", "Test loss") : tr("训练损失", "Train loss"), amount(loss), teal],
        [tr("亮区输出", "Flat score"), (near ? "≈ " : "") + num(patches[reverse ? 0 : 2].prediction), orange],
      ])
    );
  }
  function pool(pos, mode, w) {
    const { input, output, stride, m } = NeuralMath.pool(pos, mode);
    const d = Math.min(46, (w - 58) / 7),
      x0 = (w - 7 * d - 29) / 2,
      x1 = x0 + 4 * d + 29;
    let g =
      text(x0 + 2 * d, 19, tr("输入", "Input")) +
      text(x1 + 1.5 * d, 19, tr("池化", "Pool")) +
      text(x0 + 4 * d + 15, 31 + 2 * d, "→");
    input.forEach((v, i) => {
      g += tile(
        x0 + (i % 4) * d,
        30 + Math.floor(i / 4) * d,
        d,
        v,
        i === pos ? orange : violet,
        v === 9 ? 0.32 : 0.08
      );
    });
    output.forEach((v, i) => {
      const X = x1 + ((3 - m) * d) / 2 + (i % m) * d,
        Y = 30 + ((4 - m) * d) / 2 + Math.floor(i / m) * d;
      if (v > 1)
        g += rect(
          x0 + (i % m) * stride * d,
          30 + Math.floor(i / m) * stride * d,
          d * 2,
          d * 2,
          teal,
          0.025,
          teal
        );
      g += tile(X, Y, d, v, teal, v > 1 ? 0.28 : 0.05);
    });
    return (
      svg(
        w,
        43 + 4 * d,
        tr("图中所有包含峰值的池化窗口都用框标出", "Every pooling window containing the peak is outlined"),
        g
      ) +
      note(
        tr("含峰值的窗口", "Windows containing the peak") +
          "　" +
          output.filter((a) => a > 1).length +
          " / " +
          output.length
      ) +
      readings([
        [tr("步幅", "Stride"), stride],
        [tr("输出尺寸", "Output"), m + " × " + m],
        [tr("最大输出", "Peak"), Math.max(...output), teal],
      ])
    );
  }
  function residual(alpha, _, w) {
    const x = [1, 1, 1, 9, 1, 1, 1];
    const branch = x.map((v, i) => alpha * (v - ((x[i - 1] ?? v) + (x[i + 1] ?? v)) / 2));
    const y = x.map((v, i) => v + branch[i]);
    const X = (i) => 32 + ((w - 52) * i) / 6,
      Y = (v) => 192 - 9 * v;
    let g = "";
    for (const v of [-4, 0, 4, 8, 12, 16])
      g += line(29, Y(v), w - 15, Y(v), v === 0 ? ink : grid) + text(23, Y(v) + 4, v, ink, "end");
    x.forEach((_, i) => {
      g += line(X(i), Y(x[i]), X(i), Y(y[i]), orange, 6);
      g += text(X(i), 249, i);
    });
    g += trace(
      x.map((v, i) => [X(i), Y(v)]),
      violet,
      5,
      "4 3"
    );
    g += trace(
      y.map((v, i) => [X(i), Y(v)]),
      teal
    );
    return (
      note(tr("紫色虚线是原信号，橙段为修正，青线为输出", "Purple input · Orange correction · Teal output")) +
      svg(w, 260, tr("残差分支对信号的修正", "Change from adding the residual branch"), g) +
      readings([
        ["x₃", 9, violet],
        ["F₃", fmt(branch[3], 2), orange],
        ["x₃ + F₃", fmt(y[3], 2), teal],
      ])
    );
  }
  function memory(k, f, w) {
    const path = NeuralMath.memory(k, f),
      end = path.at(-1);
    const X = (x) => 34 + ((w - 53) * x) / 12,
      Y = (y) => 223 - 192 * y;
    let g = "";
    for (const y of [0, 0.25, 0.5, 0.75, 1])
      g += line(X(0), Y(y), X(12), Y(y)) + text(30, Y(y) + 4, y, ink, "end");
    for (let j = 0; j <= 12; j += 2) g += text(X(j), 242, j);
    g += line(X(k), 24, X(k), 228, ink, 1, "3 3");
    const colors = [violet, teal, orange];
    colors.forEach((c, i) => {
      g += trace(
        path.map((p, j) => [X(j), Y(p[i])]),
        c,
        6 - i,
        i === 2 ? "5 3" : ""
      );
    });
    return (
      note(tr("时刻 0 写入 1，随后不再写入新内容", "Store 1 at t = 0, then add no new content")) +
      svg(w, 252, tr("横轴是经过的步数，纵轴是状态值", "State value by time step"), g) +
      readings([
        ["RNN · h", fmt(end[0], 4), violet],
        ["LSTM · c", fmt(end[1], 4), teal],
        ["GRU · h", fmt(end[2], 4), orange],
      ]) +
      note(k === 0 ? "c₀ = 1" : `c${k} = ${f} × ${fmt(path[k - 1][1], 4)} ≈ ${fmt(end[1], 4)}`)
    );
  }
  function memoryCell(k, mode, width) {
    const trial = NeuralMath.memoryTrial(mode);
    const { steps, direct, viaGate, dc3, dh3, readSlope, df2 } = trial;
    const checking = k >= 10,
      full = k === 11;
    const index = Math.max(0, Math.min(2, Math.floor((k - 1) / 3)));
    const stage = k - 3 * index;
    const row = steps[index],
      t = index + 1;
    const sub = "₀₁₂₃";
    const number = (x, digits = 4) => String(+x.toFixed(digits)).replace("-", "−");
    const product = (x, y) => number(x) + "×" + (y < 0 ? "(" + number(y) + ")" : number(y));
    const tokens = [tr("写入", "Write"), tr("保留", "Hold"), tr("读出", "Read")];
    const w = Math.max(232, width),
      span = Math.min(w - 12, 582);
    const mid = w / 2,
      left = mid - span / 2,
      col = span / 3;
    const feedback = mode === "feedback";
    // Compare interventions at the same perturbation. Step 10 holds f2 fixed.
    const probe = checking ? NeuralMath.memoryTrial(feedback && !full ? "keep" : mode, 0.1) : null;
    const current = checking
      ? full
        ? tr("合并两条路", "Combine paths")
        : tr("只沿直通路", "Direct path only")
      : [tr("初始", "Start"), tr("保留", "Keep"), tr("写入", "Write"), tr("读取", "Read")][stage];
    const title = checking ? current + " · c₁ → c₃" : "t = " + t + " · " + tokens[index] + " · " + current;
    const summary = [title];
    let g = "";
    // Paired bars share a signed scale. Values are revealed only after their operation.
    const zero = 88,
      barWidth = Math.min(23, col * 0.19);
    function bar(x, v, c) {
      const end = zero - 86 * v;
      return (
        rect(x - barWidth / 2, Math.min(zero, end), barWidth, Math.abs(end - zero), c, 0.7) +
        line(x - barWidth / 2, end, x + barWidth / 2, end, c, 1.8)
      );
    }
    steps.forEach(({ c, h }, j) => {
      const x = left + (j + 0.5) * col,
        now = !checking && index === j;
      const saved = k >= 3 * j + 2,
        read = k >= 3 * j + 3;
      const name = j + 1 + " · " + tokens[j];
      const memoryText = "c " + (saved ? number(c) : "·"),
        readText = "h " + (read ? number(h) : "·");
      summary.push(name + ", " + memoryText + ", " + readText);
      g += rect(
        x - col / 2 + 2,
        5,
        col - 4,
        154,
        now ? violet : ink,
        now ? 0.055 : 0.018,
        now ? violet : grid
      );
      g += text(x, 21, name, now ? violet : ink);
      g += line(x - col / 2 + 7, zero, x + col / 2 - 7, zero, ink, 1);
      if (saved) g += bar(x - barWidth * 0.72, c, violet);
      if (read) g += bar(x + barWidth * 0.72, h, teal);
      if (probe) {
        const shifted = probe.steps[j].c;
        const mark = zero - 86 * shifted;
        g +=
          line(x - barWidth * 1.38, mark, x - barWidth * 0.06, mark, bg, 4) +
          line(x - barWidth * 1.38, mark, x - barWidth * 0.06, mark, orange, 2.5);
        summary.push(tr("试改后 c ", "Perturbed c ") + number(shifted));
      }
      g += text(x, 134, memoryText, violet) + text(x, 151, readText, teal);
    });

    // A pair of incoming paths and their sum, first for values, then for sensitivities.
    const cardWidth = span / 2 - 9,
      offset = span / 4;
    const rail = (x, y, size, p, color) =>
      rect(x, y, size, 4, color, 0.14) + rect(x, y, size * p, 4, color, 0.9);
    const cards = checking
      ? [
          [tr("直通", "Direct"), product(steps[2].f, steps[1].f), "= " + number(direct), violet, null],
          [
            tr("经门 f₂", "Via f₂"),
            full ? product(steps[2].f * steps[0].c, df2) : "h₁ → f₂",
            full ? (feedback ? "≈ " : "= ") + number(viaGate) : "?",
            orange,
            null,
          ],
        ]
      : [
          [
            tr("保留 f", "Keep f"),
            product(row.f, row.old),
            stage >= 1 ? "= " + number(row.kept) : "?",
            violet,
            row.f,
          ],
          [
            tr("写入 i", "Write i"),
            product(row.i, row.g),
            stage >= 2 ? "= " + number(row.write) : "?",
            orange,
            row.i,
          ],
        ];
    cards.forEach(([label, op, value, color, level], j) => {
      const x = mid + (j ? offset : -offset),
        at = x - cardWidth / 2;
      const active = checking ? full || !j : stage === j + 1;
      const arrived = checking ? full || !j : stage >= j + 1;
      const dest = mid + (j ? 1 : -1) * Math.min(60, offset * 0.68);
      summary.push(label + " " + op + " " + value);
      g += rect(at, 171, cardWidth, 72, color, active ? 0.125 : 0.043, active ? color : grid);
      g += text(x, 188, label, color) + text(x, 207, op) + text(x, 226, value, arrived ? color : ink);
      if (level != null) g += rail(at + 7, 234, cardWidth - 14, level, color);
      const c = arrived ? color : grid;
      g += `<path d="M ${x} 244 C ${x} 254 ${dest} 252 ${dest} 263 M ${dest - 3.5} 258 L ${dest} 264 L ${dest + 3.5} 258" stroke="${c}" stroke-width="1.9" fill="none"/>`;
    });
    g += text(mid, 254, "+", ink);
    const cell = checking
      ? "dc₃/dc₁ " + (full ? "≈ " + number(dc3) : "= ?")
      : "c" + sub[t] + " = " + (stage >= 2 ? number(row.c) : "?");
    const read = checking
      ? "dh₃/dc₁ " + (full ? "≈ " + number(dh3) : "= ?")
      : "h" + sub[t] + " " + (stage >= 3 ? "≈ " + number(row.h) : "= ?");
    const formula = checking
      ? "o₃ × (1 − tanh²(c₃)) × dc₃/dc₁"
      : "o × tanh(c)" + (stage >= 2 ? " ≈ " + product(row.o, Math.tanh(row.c)) : "");
    const bw = Math.min(282, span - 12),
      on = checking ? full : stage === 3;
    g +=
      rect(mid - bw / 2, 267, bw, 28, violet, 0.07, stage === 2 || full ? violet : grid) +
      text(mid, 285, cell, violet);
    g +=
      line(mid, 295, mid, 310, on ? teal : grid, 2) +
      line(mid - 4, 305, mid, 311, on ? teal : grid, 2) +
      line(mid + 4, 305, mid, 311, on ? teal : grid, 2);
    g +=
      rect(mid - bw / 2, 314, bw, 56, teal, on ? 0.115 : 0.04, on ? teal : grid) +
      text(mid, 331, formula) +
      text(mid, 352, read, teal);
    if (!checking) g += rail(mid - bw / 2 + 7, 361, bw - 14, row.o, teal);
    summary.push(cell, formula, read);

    const values = checking
      ? [
          [tr("直通", "Direct"), number(direct), violet],
          ["df₂/dc₁", full ? number(df2) : "?", orange],
          ["dh₃/dc₃", number(readSlope), teal],
        ]
      : [
          ["f · " + tr("保留", "Keep"), number(row.f), violet],
          ["i · " + tr("写入", "Write"), number(row.i), orange],
          ["o · " + tr("读取", "Read"), number(row.o), teal],
        ];
    const last = {
      keep: tr(
        "线索仍在。打开输出门，h₃ 升至约 0.212。",
        "The clue survives. A wider output gate raises h₃ to about 0.212."
      ),
      quiet: tr(
        "c₃ 仍是 0.24。输出门只放过 2%，h₃ 很小。",
        "The cell still holds 0.24. The output gate passes only 2%, keeping h₃ tiny."
      ),
      cancel: tr(
        "输出门开到 90%，读到的仍是 0。先看上一步的相消。",
        "Even a 90% output gate reads zero. Look back at the cancellation."
      ),
      replace: tr(
        "读到负值。旧线索仍贡献 +0.24，干扰贡献 −0.48。",
        "The readout is negative. The old clue contributes +0.24 and interference contributes −0.48."
      ),
      feedback: tr(
        "前向值和正常读取相同。让 c₁ 略增，f₂ 会怎样变？",
        "The values match the Read trial. What happens to f₂ if c₁ grows slightly?"
      ),
    }[mode];
    const notes = [
      tr(
        "从 c₀ = 0 开始。每个词先保留旧值，再写入，最后读取。",
        "Start at c₀ = 0. At each word, keep part of the old value, write and read."
      ),
      tr("初始记忆为空。即使保留一半，仍是 0。", "There is no old content. Keeping half still gives zero."),
      tr("候选为 0.8，输入门允许写入其中的 75%。", "The input gate writes 75% of the candidate 0.8."),
      tr(
        "记忆是 0.6。先经过 tanh，再让输出门放过一半。",
        "The cell holds 0.6. Apply tanh, then pass half through the output gate."
      ),
      feedback
        ? tr(
            "h₁ 正好等于参照值，遗忘门仍为 0.5。",
            "Here h₁ equals the reference, so the forget gate still gives 0.5."
          )
        : tr(
            "先留下 0.6 的一半。输入门还没写入。",
            "First keep half of 0.6. The new write is still pending."
          ),
      row.g < 0
        ? tr("负写入与刚留下的 +0.3 相加。", "Add a negative write to the retained +0.3.")
        : tr(
            "候选为 0，即便输入门打开也没有新内容。",
            "A zero candidate writes nothing, even with the input gate open."
          ),
      tr(
        "输出门只放过 2%。比较上面的 c 和 h。",
        "Only 2% passes through the output gate. Compare c and h above."
      ),
      tr("把上一步的记忆乘以 0.8，使用的是 c₂。", "Keep 80% of the previous cell value c₂."),
      tr(
        "没有新写入。现在试试切换实验，再看 c₃。",
        "No new write. Switch trials and check c₃ before reading it."
      ),
      last,
      tr(
        "只沿 c₁ → c₂ → c₃，乘两个遗忘门。暂时不让门跟着变。",
        "Follow c₁ → c₂ → c₃ alone. Multiply the two forget gates while holding them fixed."
      ),
      feedback
        ? tr(
            "c₁ 增加还会压低 f₂。两路相加，完整斜率翻成负值。",
            "A larger c₁ also lowers f₂. Adding both paths makes the total slope negative."
          )
        : tr(
            "门固定，经门的贡献为 0。换到“门有反馈”对照。",
            "Fixed gates give no extra contribution. Compare with Feedback."
          ),
    ];
    const compare = probe
      ? tr("橙线标出 c₁ 改为 0.7 后的结果，c₃", "Orange marks start at c₁ = 0.7. Then c₃") +
        (full && feedback ? " ≈ " : " = ") +
        number(probe.steps[2].c) +
        tr("。", ". ")
      : "";
    return note(title) + svg(w, 380, summary.join(". "), g) + readings(values) + note(compare + notes[k]);
  }
  // The two accumulation rules share one fixed-weight pass. Only the
  // third lane performs a fresh forward/backward pass after every step.
  function microbatches(k, split, width) {
    const w = Math.max(width, 236),
      span = Math.min(w - 12, 612),
      left = (w - span) / 2,
      right = left + span;
    const x = (f) => left + span * f,
      show = (n) => String(n).replace("-", "−");
    const eta = 0.5,
      start = 1,
      targets = [3, 0, 0, 0];
    const swap = split === "swap",
      cut = swap ? 1 : split;
    const rows = [
      ["A", targets.slice(0, cut)],
      ["B", targets.slice(cut)],
    ];
    if (swap) rows.reverse();
    const sum = (a) => a.reduce((s, v) => s + v, 0);
    let seen = 0;
    const slots = [];
    const batches = rows.map(([name, ys]) => {
      const items = ys.map((y, j) => {
        const id = ++seen;
        const item = { name: name + (j + 1), y, g: start - y, id, share: 1 / (rows.length * ys.length) };
        slots.push(item);
        return item;
      });
      const active = items.filter((p) => p.id <= k);
      const n = active.length,
        total = sum(active.map((p) => p.g));
      return {
        name,
        items,
        n,
        total,
        mean: n === items.length ? total / n : null,
        target: sum(ys) / ys.length,
      };
    });
    const rawSum = sum(batches.map((b) => b.total));
    const meanSum = k >= 4 ? sum(batches.map((b) => b.mean)) : null;
    const perToken = k >= 6 ? start - (eta * rawSum) / slots.length : start;
    const perBatch = k >= 6 ? start - (eta * meanSum) / batches.length : start;
    let current = start;
    const sequential = batches.slice(0, Math.max(0, k - 6)).map((b) => {
      const before = current;
      const gradient = before - b.target;
      current -= eta * gradient;
      return { name: b.name, target: b.target, before, gradient, after: current };
    });
    const colors = [teal, orange, violet],
      weights = [perToken, perBatch, current];
    const names = tr(["按位置", "按小批", "逐批"], ["Tokens", "Batches", "Steps"]);
    const active = k >= 1 && k <= 4 ? slots[k - 1] : null;
    const recent = sequential.at(-1);
    const title = active
      ? active.name + " · g = 1 − " + active.y + " = " + show(active.g)
      : recent
        ? tr("逐批更新 · ", "Separate steps · ") +
          recent.name +
          " · g = " +
          show(recent.before) +
          " − " +
          show(recent.target) +
          " = " +
          show(recent.gradient)
        : k === 0
          ? tr("固定 w = 1，斜线格不计入损失", "Hold w at 1. Skip the slashed cells.")
          : k === 5
            ? tr("除以 4 个位置，还是 2 个小批？", "Divide by 4 tokens or 2 batches?")
            : tr("各更新一次 · w = 1 − 0.5 × G", "One update each · w = 1 − 0.5 × G");
    const narration = [title];
    let g = text(x(0.282), 17, "w = 1 · y ↓ g");
    const cols = [0.615, 0.749, 0.895];
    ["n", "S", "S/n"].forEach((h, i) => {
      g += text(x(cols[i]), 17, h);
    });
    // Each input card shows the target, then its gradient at w = 1.
    batches.forEach((b, i) => {
      const y = 24 + 50 * i;
      const focused = active && b.items.includes(active);
      g += text(x(0.032), y + 26, b.name, focused ? violet : ink);
      for (let j = 0; j < 3; j++) {
        const cx = x(0.134 + 0.16 * j),
          d = 0.16 * span - 5;
        const p = b.items[j];
        if (!p) {
          g +=
            rect(cx - d / 2, y, d, 43, grid, 0.5) +
            '<g opacity=".5">' +
            line(cx - d / 2 + 4, y + 37, cx + d / 2 - 4, y + 6, ink, 1.5) +
            "</g>";
        } else {
          const on = p.id <= k,
            hot = p === active;
          g += rect(cx - d / 2, y, d, 43, on ? violet : ink, hot ? 0.16 : 0.055, hot ? violet : "none");
          g += text(cx, y + 15, p.y) + line(cx - d / 2 + 3, y + 21, cx + d / 2 - 3, y + 21);
          g += text(cx, y + 36, on ? show(p.g) : "·", violet);
        }
      }
      const cells = [b.n, show(b.total), b.mean === null ? "·" : show(b.mean)];
      cells.forEach((value, j) => {
        g += rect(
          x(cols[j]) - (j === 2 ? 0.077 : 0.058) * span,
          y,
          (j === 2 ? 0.154 : 0.116) * span,
          43,
          j ? colors[j - 1] : ink,
          0.065
        );
        g += text(x(cols[j]), y + 26, value, j ? colors[j - 1] : ink);
      });
      narration.push(
        b.name +
          " · y = " +
          b.items.map((p) => p.y).join(", ") +
          " · g = " +
          b.items.map((p) => (p.id <= k ? show(p.g) : "·")).join(", ") +
          " · n = " +
          b.n +
          " · S = " +
          show(b.total) +
          " · S/n = " +
          cells[2]
      );
    });
    // A ribbon partitions unit mass. Its widths never depend on the
    // instantaneous gradient values, including those not yet revealed.
    for (const lane of [0, 1]) {
      const y = 140 + 68 * lane,
        c = colors[lane];
      const terms = batches.map((b) => (lane ? b.mean : b.total));
      const [a, b] = terms;
      const numerator = lane ? meanSum : rawSum,
        divisor = lane ? batches.length : slots.length;
      const add =
        (a === null ? "·" : show(a)) + (b === null ? " + ·" : b < 0 ? " − " + show(-b) : " + " + show(b));
      const eq =
        k >= 5
          ? "G = " + show(numerator) + " ÷ " + divisor + " = " + show(numerator / divisor)
          : add + (k === 4 ? " = " + show(numerator) : "");
      g += text(left + 2, y, names[lane], c, "start") + text(right - 2, y, eq, c, "end");
      let offset = 0;
      const pieces = [];
      for (const p of slots) {
        // Remove the gaps before apportioning width. A half is
        // exactly three times as wide as a sixth, even on a phone.
        const track = span - 4 * slots.length;
        const mass = lane ? p.share : 1 / slots.length,
          cx = left + 2 + 4 * (p.id - 1) + track * (offset + mass / 2);
        const d = mass * track,
          hot = p === active,
          done = p.id <= k;
        const fraction = "1/" + Math.round(1 / mass);
        g += rect(cx - d / 2, y + 8, d, 39, done ? c : ink, done ? 0.135 : 0.045, hot ? violet : "none");
        g += rect(cx - d / 2, y + 43, d, 4, done ? c : grid, done ? 1 : 0.45);
        g += text(cx, y + 21, p.name) + text(cx, y + 37, fraction, c);
        offset += mass;
        pieces.push(p.name + " × " + fraction);
      }
      narration.push(names[lane] + " · " + eq + " · " + pieces.join(", "));
    }
    // Plot every weight on one scale. Offset the second segment so a
    // trip back to the starting point is still visible.
    const X = (value) => left + 63 + ((span - 114) * value) / 2;
    g += text(left + 2, 279, "SGD", ink, "start") + text(right - 2, 279, "w", ink, "end");
    for (const v of [0, 1, 2]) g += text(X(v), 279, v) + line(X(v), 285, X(v), 380, grid, 1.4, "3 3");
    weights.forEach((v, i) => {
      const y = 301 + 32 * i,
        c = colors[i];
      g += text(left + 2, y + 4, names[i], c, "start") + text(right - 2, y + 4, show(v), c, "end");
      g += line(X(0), y, X(2), y, grid, 1.6);
      if (i === 2 && sequential.length) {
        const mid = X(sequential[0].after);
        g += line(X(start), y - 6, mid, y - 6, c, 3);
        if (sequential.length === 2) {
          g += line(mid, y - 6, mid, y + 6, c, 1.6, "3 2") + dot(mid, y - 6, c, 4);
          g += line(mid, y + 6, X(v), y + 6, c, 3);
        }
        g += dot(X(v), sequential.length === 1 ? y - 6 : y + 6, c, 5);
      } else {
        g += line(X(start), y, X(v), y, c, 3) + dot(X(v), y, c, 5);
      }
      narration.push(names[i] + " · w = " + show(v));
    });
    const noteText = recent
      ? recent.name +
        " · w = " +
        show(recent.before) +
        " − 0.5 × " +
        (recent.gradient < 0 ? "(" + show(recent.gradient) + ")" : show(recent.gradient)) +
        " = " +
        show(recent.after)
      : k === 0
        ? tr(
            "每格上方是目标 y。先猜每个位置会占多大份额。",
            "Each cell starts with its target y. Guess the weight of each token."
          )
        : k < 4
          ? tr(
              "n 记录已读位置数，S 累加梯度。读完一行再算该批均值。",
              "n counts tokens read so far. S adds gradients. Finish a row before taking its mean."
            )
          : k === 4
            ? tr("青色把两行的和相加。橙色把两行的均值相加。", "Teal adds row sums. Orange adds row means.")
            : k === 5
              ? tr(
                  "两排色带各合计为 1。每格的宽度就是这个位置的权重。",
                  "Each strip totals 1. A tile’s width shows that token’s weight."
                )
              : perToken === perBatch
                ? tr(
                    "两批一样长，两个分法给每个位置的权重相同。",
                    "With equal counts both rules give each token the same weight."
                  )
                : perBatch > start
                  ? tr(
                      "同一组目标，青点向左，橙点向右。",
                      "Same targets, but teal moves left while orange moves right."
                    )
                  : tr(
                      "方向相同，步幅不同。找找哪个位置占了橙带的一半。",
                      "Same direction, different distances. Which token gets half the orange strip?"
                    );
    return note(title) + svg(w, 390, narration.join(". "), g) + note(noteText);
  }
  const b22a = {
    options: {
      ...seq(
        8,
        tr("有效位置", "Tokens"),
        [
          ["1 + 3", 1],
          ["2 + 2", 2],
          ["3 + 1", 3],
          [tr("互换 1 + 3", "Swap 1 + 3"), "swap"],
        ],
        "k",
        0,
        2.25
      ),
      stops: [1, 4, 5, 6],
    },
    draw: microbatches,
  };
  const b19a = {
    options: {
      ...seq(
        7,
        tr("缩放与步长", "Scale and rate"),
        [
          ["×2 · η = 0.5", "double"],
          ["×½ · η = 0.5", "half"],
          ["×2 · η = 0.25", "small"],
          [tr("×2 · 配平步长", "×2 · Matched rates"), "matched"],
        ],
        "k",
        0,
        2.3
      ),
      stops: [1, 2, 3, 5],
    },
    draw: function rescaleXor(k, mode, width) {
      const w = Math.max(width, 236),
        span = Math.min(w - 10, 482),
        left = (w - span) / 2,
        right = left + span;
      const show = (n, d = 5) => String(+n.toFixed(d)).replace("-", "−");
      const pair = (a, b) => "(" + show(a) + ", " + show(b) + ")";
      const c = mode === "half" ? 0.5 : 2,
        eta = mode === "small" ? 0.25 : 0.5;
      // Only the 11 example is used. Hold both gradients fixed while displaying
      // intermediate fractions of ONE simultaneous gradient step.
      const fraction = Math.max(0, (k - 3) / 4);
      const lanes = [1, c].map((scale, i) => {
        const a = scale,
          b = 1 / scale,
          delta = 2 - b * Math.max(a, 0);
        const ga = -b * delta,
          gb = -a * delta;
        const rateA = mode === "matched" ? eta * scale ** 2 : eta;
        const rateB = mode === "matched" ? eta / scale ** 2 : eta;
        const da = -rateA * ga,
          db = -rateB * gb;
        const u = a + fraction * da,
          v = b + fraction * db;
        const score = (s) => Math.max(s, 0) - v * Math.max(u * (s - 1), 0);
        const q = score(2),
          loss = (q * q) / 2;
        const hits = [0, 1, 1, 2].filter((s) => score(s) > 0.5 === (s === 1)).length;
        return {
          name: i ? "B" : "A",
          color: i ? orange : teal,
          a,
          b,
          ga,
          gb,
          da,
          db,
          u,
          v,
          score,
          q,
          loss,
          hits,
          rateA,
          rateB,
        };
      });
      const titles = tr(
        ["起点 · 宽 a × 高 b", "输入 11 · 分数 2 − ab", "反传 · 两边的斜率", "用旧梯度算出整步改变量"],
        [
          "Start · width a × height b",
          "Input 11 · score 2 − ab",
          "Backward · the two slopes",
          "Full changes from the old gradients",
        ]
      );
      const title = k < 4 ? titles[k] : tr("同一次更新 · ", "One update · ") + fraction * 100 + "%";
      const spoken = [title];
      // Square corners preserve the area identity even for the small cross term.
      const patch = (x, y, d, h, color, opacity, edge = "none", dash = "") =>
        `<rect x="${x}" y="${y}" width="${d}" height="${h}" fill="${color}" fill-opacity="${opacity}" stroke="${edge}" stroke-width="1.5"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`;
      const unit = Math.min(29, (span / 2 - 26) / 3);
      let g = line(w / 2, 6, w / 2, 219);
      lanes.forEach(({ name, color, a, b, ga, gb, da, db, u, v, q, loss, hits, rateA, rateB }, i) => {
        const mx = left + (span * (1 + 2 * i)) / 4;
        const px = mx - 1.5 * unit,
          py = 118;
        const X = (n) => px + unit * n,
          Y = (n) => py - unit * n;
        const rates = rateA === rateB ? "η " + show(rateA) : "η " + show(rateA) + ", " + show(rateB);
        g += text(mx, 17, name + " · " + rates, color);
        for (let j = 0; j <= 3; j++) {
          g += line(X(j), Y(3), X(j), py, j ? grid : ink);
          g += line(px, Y(j), X(3), Y(j), j ? grid : ink);
        }
        g += text(px - 7, Y(3) + 5, "b") + text(X(3) + 7, py + 4, "a");
        g += patch(px, Y(b), a * unit, b * unit, color, 0.16);
        if (k === 3) g += patch(px, Y(b + db), (a + da) * unit, (b + db) * unit, color, 0.04, color, "3 3");
        if (fraction) {
          g += patch(X(a), Y(b), (u - a) * unit, b * unit, color, 0.38);
          g += patch(px, Y(v), a * unit, (v - b) * unit, color, 0.38);
          g += patch(X(a), Y(v), (u - a) * unit, (v - b) * unit, violet, 0.64);
          g += patch(px, Y(b), a * unit, b * unit, "none", 0, ink, "3 3");
        }
        g += patch(px, Y(v), u * unit, v * unit, "none", 0, color);
        if (k === 2) {
          g += line(X(a), py, X(a), Y(b), violet, 3.2) + line(px, Y(b), X(a), Y(b), violet, 3.2);
        }
        g += text(mx, 139, show(u) + " × " + show(v), color);
        g += text(mx, 158, "ab = " + show(u * v, 6), color);
        const grad = k >= 2 ? "g " + pair(ga, gb) : "g ·";
        const step = k >= 3 ? "Δ " + pair(da, db) : "Δ ·";
        g += rect(mx - span / 4 + 3, 166, span / 2 - 6, 51, ink, 0.045);
        g += text(mx, 186, grad, k === 2 ? violet : ink) + text(mx, 206, step, k === 3 ? violet : ink);
        spoken.push(
          [
            name,
            rates,
            "a " + show(u),
            "b " + show(v),
            "ab " + show(u * v, 6),
            grad,
            step,
            tr("11 分数 ", "11 score ") + show(q, 6),
            "L " + show(loss),
            hits + "/4",
          ].join(". ")
        );
      });
      // The graph spans every real switch sum from 0 to 2. Its two straight
      // segments are exact as the positive incoming scales retain the same kink.
      const X = (s) => left + 32 + (s * (span - 54)) / 2,
        Y = (q) => 292 - 38 * q;
      g += text(left + 3, 236, tr("分数", "Score"), ink, "start");
      g += patch(X(0), Y(1), X(2) - X(0), Y(0.5) - Y(1), teal, 0.055);
      for (const v of [-1, 0, 0.5, 1]) {
        g += line(X(0), Y(v), X(2), Y(v), v === 0.5 ? violet : grid, 1.15, v === 0.5 ? "2 3" : "");
        g += text(X(0) - 6, Y(v) + 4, show(v), v === 0.5 ? violet : ink, "end");
      }
      for (const s of [0, 1, 2]) g += line(X(s), Y(1), X(s), Y(-1.55)) + text(X(s), 370, s);
      g += text(right - 5, 370, "s");
      if (k === 1) g += line(X(2), Y(0), X(2), Y(1), violet, 3.4, "4 3");
      for (const i of [1, 0]) {
        const z = lanes[i],
          dash = i ? "" : "5 4",
          legendX = right - 101 + 56 * i;
        g +=
          line(legendX, 232, legendX + 18, 232, z.color, 2.5, dash) +
          text(legendX + 29, 236, z.name, z.color);
        for (const s of [0, 1])
          g += line(X(s), Y(z.score(s)), X(s + 1), Y(z.score(s + 1)), z.color, i ? 3 : 2.3, dash);
        g += i
          ? dot(X(2), Y(z.q), z.color, 4.7)
          : `<circle cx="${X(2)}" cy="${Y(z.q)}" r="6.4" fill="none" stroke="${z.color}" stroke-width="2"/>`;
      }
      const tips = tr(
        [
          "A 与 B 的形状不同，面积都是 1。下方打分曲线重合。",
          "11 应该灭。两个分数都是 1，高于紫色虚线 0.5。",
          "右边的长度 b 决定加宽时面积变多少。上边的长度 a 决定加高时面积变多少。",
          "顶部的 η 依次用于 a、b。只写一个时两者共用。彩色虚框预告终点。",
          "只走了整步的四分之一。深色条带是两边各自添上的面积。",
          "虚线保留旧边界。紫色小角来自宽和高同时增加。",
          "接近目标分数 0 后，继续往下走还会更好吗？",
        ],
        [
          "Different shapes, same area of 1. The score curves coincide.",
          "11 should be off. Both scores are 1, above the purple threshold of 0.5.",
          "The right edge b controls how much area a wider rectangle gains. The top edge a does the same for height.",
          "Rates η apply to a and b in order. A single rate applies to both. The dashed frame previews the endpoint.",
          "One quarter of the step. The darker strips are the two gains in area.",
          "The dashed lines keep the old edges. Purple comes from increasing both sides together.",
          "Once the score nears zero, will moving lower still help?",
        ]
      );
      const final =
        mode === "matched"
          ? tr("配平后，两种形状的面积又相同了。", "Matched rates restore equal areas.")
          : mode === "small"
            ? tr(
                "减小步长后，B 的分数比 A 更接近 0。",
                "With the smaller rate, B finishes closer to zero than A."
              )
            : tr(
                "两边都答对 4/4，B 的损失却比起点的 0.5 更大。",
                "Both get 4/4 correct, yet B’s loss exceeds its starting value of 0.5."
              );
      const stats = lanes.flatMap((z) => [
        [z.name + " · " + z.hits + "/4 · q₁₁", show(z.q, 6), z.color],
        [z.name + " · " + tr("损失", "Loss"), show(z.loss), z.color],
      ]);
      return (
        note(title) + svg(w, 382, spoken.join(". "), g) + readings(stats) + note(k === 7 ? final : tips[k])
      );
    },
  };
  const b21a = {
    options: {
      ...seq(
        8,
        tr("学习率 η", "Rate η"),
        [0.5, 0.4, 0.25, 0.1].map((v) => [String(v), v]),
        "k",
        0,
        2.6
      ),
      stops: [2, 4, 5],
    },
    draw: function versionedWeights(k, eta, width) {
      // All three paths take the SAME step in v. Only the two factors read for
      // w differ. The final three frames preview fractions of one fixed update.
      const w0 = 1.5,
        v0 = 0.5,
        activation = (w) => Math.max(0, 2 * w - 1),
        a = activation(w0);
      const e0 = v0 * a,
        gv = e0 * a,
        v1 = v0 - eta * gv,
        e1 = v1 * a;
      const phase = [0, 0, 0, 0, 0, 0, 0.25, 0.5, 1][k];
      const vPlot = k < 2 ? v0 : v1,
        loss = (w) => (vPlot * activation(w)) ** 2 / 2;
      const show = (x, d = 4) => String(+x.toFixed(d)).replace("-", "−");
      const sign = (x) => (x > 1e-10 ? "+" + show(x) : show(x));
      const value = (x, known) => (known ? show(x) : "…");
      const steps = tr(
        [
          "固定 w，先从输入 2 走到误差 e。",
          "对 v 求导，只用到误差和隐藏值。",
          "写下候选 v₁，暂时不动 w。",
          "A 同步更新。沿原路传回旧误差。",
          "B 混用。保留旧误差，却提前换了乘数。",
          "C 分步重算。换掉 v 以后，再算一次误差。",
          "试走前层改变量的 1/4。",
          "走到一半。看圆点相对虚线的位置。",
          "完成一步。用最终的两个权重核对损失。",
        ],
        [
          "Hold w fixed. Follow input 2 to the error e.",
          "The slope for v uses the error and the hidden value.",
          "Write down the candidate v₁. Keep w fixed.",
          "A updates jointly. Use both original values.",
          "B mixes an old error with a new multiplier.",
          "C updates in stages. Recompute the error after changing v.",
          "Preview a quarter of the change in w.",
          "Halfway. Compare the dots with the dashed lines.",
          "One step complete. Check the loss with both final weights.",
        ]
      );
      const tips = tr(
        [
          "目标是 0，所以误差就是输出。下方三条曲线先画出原来的损失。",
          "a = 2。把 v 增大一点，误差的改变量是它的两倍。",
          "曲线现在固定 v₁。虚线仍标着 w = 1.5。",
          "下标 0 表示从原前向计算保留下来的数。",
          "对照 B 的两个下标。哪一次前向计算同时给出了它们？",
          "比较三个 g。每行圆点接下来按 −ηg 移动。",
          "粗线标出本次移动。每行只算一次 g，途中不重新求导。",
          "三条曲线共用刻度。横轴是 w，圆点的高度是损失。",
        ],
        [
          "The target is 0, so the error equals the output. All three curves show the original loss.",
          "With a = 2, a small change in v changes the error by twice that amount.",
          "The curves now hold v₁ fixed. The dashed lines still mark w = 1.5.",
          "A subscript 0 marks a value saved from the original forward pass.",
          "Look at the two subscripts in B. Which forward pass produced both factors?",
          "Compare the three values of g. Each dot will move by −ηg.",
          "The thick segment shows the move. Each row uses just one g throughout.",
          "The scales match across all rows. Horizontal position gives w and height gives loss.",
        ]
      );
      const last =
        eta === 0.5
          ? tr(
              "B 把梯度符号算反，损失从 0.5 升到 1.125。",
              "B reverses the gradient sign. Loss rises from 0.5 to 1.125."
            )
          : eta === 0.4
            ? tr(
                "B 仍向右走。它比换 v 后的起点更差，却比最初的 0.5 好。",
                "B still goes right. Its loss exceeds the value just after changing v, yet beats the original 0.5."
              )
            : eta === 0.25
              ? tr("v₁ 恰好为 0。此时 w 不管取什么值，输出都为 0。", "At v₁ = 0 every w gives output 0.")
              : tr(
                  "三个 g 都是正数，步幅却各不相同。",
                  "All three values of g are positive. The step sizes differ."
                );
      const tip = k === 8 ? last : tips[k];
      const w = Math.max(236, width),
        wide = w >= 530,
        half = wide ? Math.floor(w / 2) - 7 : w;
      const ch = wide ? 72 : 104,
        top = 104,
        height = top + 3 * ch + 12;
      const right = wide ? w - half : 0,
        start = right + 14,
        end = w - 104;
      const x = (p) => start + (p - 1) * (end - start);
      let g =
        text(7, 16, "w₀ = " + show(w0), ink, "start") +
        text(w * 0.45, 16, "a = " + show(a)) +
        text(w - 7, 16, "∂L/∂v = " + value(gv, k >= 1), ink, "end");
      const saved = "v₀ = " + show(v0),
        resid = "e₀ = " + show(e0);
      const candidate = "v₁ = " + value(v1, k >= 2),
        updated = "e₁ = " + value(e1, k >= 5);
      [
        [saved, resid, teal],
        [candidate, updated, violet],
      ].forEach(([left, right, c], i) => {
        const X = w * (0.25 + 0.5 * i);
        g += rect((i * w) / 2 + 5, 25, w / 2 - 10, 47, c, 0.1) + text(X, 43, left, c) + text(X, 62, right, c);
      });
      g +=
        text(7, 92, "g = 2 × e × v", ink, "start") +
        text(w - 6, 92, k < 2 ? "L(w, v₀)" : "L(w, v₁)", ink, "end");
      const spoken = [steps[k].replace(/[。.]$/, ""), "w₀ = 1.5", "a = 2", saved, resid, candidate, updated];
      if (k >= 1) spoken.push("∂L/∂v = " + show(gv));
      const stats = [[tr("起点 L", "Initial L"), show((e0 * e0) / 2)]];
      const rows = [
        ["A", tr("同步", "Joint"), false, false, teal],
        ["B", tr("混用", "Mixed"), false, true, orange],
        ["C", tr("重算", "Fresh"), true, true, violet],
      ];
      rows.forEach(([letter, method, newE, newV, color], i) => {
        const base = top + i * ch,
          mid = base + (wide ? 36 : 20);
        const e = newE ? e1 : e0,
          v = newV ? v1 : v0;
        const grad = 2 * e * v,
          active = k >= 3 + i,
          delta = -phase * eta * grad,
          p = w0 + delta,
          L = loss(p);
        const name = letter + " " + method,
          gradient = value(grad, active);
        const lw = "w = " + show(p),
          ll = "L " + (Math.abs(+L.toFixed(4) - L) < 1e-10 ? "= " : "≈ ") + show(L);
        const pos = (n) => (half * n) / 236;
        const factor = (X, label, z, fresh) => {
          const c = fresh ? violet : teal;
          return (
            rect(X - 19, mid - 19, 38, 38, c, active ? 0.12 : 0.035) +
            text(X, mid - 5, label + (fresh ? "₁" : "₀"), c) +
            text(X, mid + 12, value(z, active), c)
          );
        };
        g +=
          line(5, base - 3, w - 5, base - 3) +
          text(5, mid + 4, name, color, "start") +
          text(pos(72), mid + 4, "2 ×") +
          factor(pos(105), "e", e, newE) +
          text(pos(130), mid + 4, "×") +
          factor(pos(155), "v", v, newV) +
          text(pos(181), mid + 4, "=") +
          text(pos(211), mid + 4, gradient, color);
        const axis = base + (wide ? 60 : 92),
          y = (l) => axis - (wide ? 46 : 39) * l;
        // All plotted w lie on the active side. A quadratic Bézier is exact
        // on the full interval and on the highlighted part of the same curve.
        const segment = (u, v, thick) => {
          const m = (u + v) / 2,
            c = 2 * loss(m) - (loss(u) + loss(v)) / 2;
          return `<path d="M${x(u)} ${y(loss(u))}Q${x(m)} ${y(c)} ${x(v)} ${y(loss(v))}" stroke="${color}" stroke-width="${thick}" stroke-opacity="${thick === 2 ? 0.62 : 1}" fill="none"/>`;
        };
        g +=
          line(start, axis, end, axis, grid, 1.4) +
          line(x(w0), axis + 3, x(w0), axis - (wide ? 55 : 48), ink, 1, "3 3") +
          segment(1, 2, 2) +
          (delta ? segment(w0, p, 5) : "") +
          line(x(p), axis, x(p), y(L), color, 1.5) +
          dot(x(p), y(L), color, 4.8) +
          text(w - 6, axis - 24, lw, ink, "end") +
          text(w - 6, axis - 5, ll, color, "end");
        if (i === 2) for (const tick of [1, 1.5, 2]) g += text(x(tick), axis + 18, show(tick));
        spoken.push(
          name,
          "2 × " + (newE ? "e₁" : "e₀") + " × " + (newV ? "v₁" : "v₀") + " = " + gradient,
          lw,
          ll
        );
        stats.push([letter + " · Δw", sign(delta), color]);
      });
      return note(steps[k]) + svg(w, height, spoken.join(". "), g) + readings(stats) + note(tip);
    },
  };

  return {
    b19: {
      options: {
        min: 0,
        max: 100,
        step: 1,
        initial: 0,
        label: tr("变换", "Blend"),
        display: (x) => x + "%",
        speed: 18,
        stops: [0, 50, 100],
        choice: tr("隐层", "Hidden"),
        choices: [
          ["ReLU", true],
          [tr("线性", "Linear"), false],
        ],
      },
      draw: xor,
    },
    b19a,
    b21a,
    b22: {
      options: seq(
        9,
        tr("第二批目标", "Second target"),
        [
          ["0", 0],
          ["2", 2],
        ],
        tr("步骤", "Step"),
        0,
        1.65
      ),
      draw: training,
    },
    b22a,
    b23: {
      options: seq(
        24,
        "η",
        [
          [0.1, 0.1],
          [0.05, 0.05],
          [0.12, 0.12],
          ["0.1 → 0.05 (k ≥ 2)", "half"],
        ],
        "k",
        0,
        0.68
      ),
      draw: optimize,
    },
    b23a: {
      options: {
        ...seq(
          10,
          tr("第一步", "First step"),
          [
            [tr("反向 −0.05", "Split −0.05"), "split"],
            [tr("零梯度 0", "Zero 0"), "flat"],
            [tr("相消 −0.1", "Cancel −0.1"), "cancel"],
            [tr("更强 −0.2", "Stronger −0.2"), "strong"],
            [tr("关掉衰减", "No decay"), "bare"],
            [tr("极小 −10⁻¹⁰", "Tiny −10⁻¹⁰"), "tiny"],
          ],
          "k",
          0,
          2.25
        ),
        stops: [1, 3, 5, 8, 10],
      },
      draw: decay,
    },
    b23c: {
      options: {
        ...seq(
          100,
          tr("调度", "Schedule"),
          [
            [tr("恒定", "Constant"), "constant"],
            [tr("阶梯衰减", "Step decay"), "step"],
            [tr("预热 + 余弦", "Warmup + cosine"), "cosine"],
          ],
          "t",
          0,
          0.09
        ),
        stops: [10, 50, 75, 100],
      },
      draw: schedule,
    },
    b24: {
      options: seq(
        12,
        "a",
        [
          ["0.2", 0.2],
          ["−0.2", -0.2],
          ["−0.5", -0.5],
        ],
        "n",
        0,
        0.93
      ),
      draw: stability,
    },
    b24a: {
      options: {
        min: 0,
        max: 9,
        step: 0.001,
        display: String,
        initial: 3,
        label: "B₁",
        speed: 1.8,
        stops: [0, 1, 1.001, 3, 9],
        choice: tr("归一化", "Normalize"),
        choices: [
          ["BatchNorm", "bn"],
          ["LayerNorm", "ln"],
        ],
      },
      draw: norm,
    },
    b24c: {
      options: {
        min: 0.5,
        max: 9,
        step: 0.1,
        display: (x) => fmt(x, 1),
        initial: 9,
        label: "c",
        speed: 1.6,
        stops: [1, 2, 3, 6, 9],
        choice: tr("方式", "Rule"),
        choices: [
          [tr("按范数", "By norm"), "norm"],
          [tr("按坐标", "By value"), "value"],
          [tr("不裁剪", "None"), "none"],
        ],
      },
      draw: clipping,
    },
    b25c: {
      options: {
        min: 0,
        max: 11,
        step: 1,
        initial: 0,
        speed: 2.5,
        display: (x) => String(x),
        label: tr("旋转副本数", "Rotated copies"),
        stops: [0, 3, 6, 11],
        choice: tr("任务", "Task"),
        choices: [
          [tr("按半径分类", "By radius"), "radius"],
          [tr("按上下分类", "Top or bottom"), "half"],
        ],
      },
      draw: augment,
    },
    b19c: {
      options: {
        min: -2,
        max: 1,
        step: 0.05,
        initial: -2,
        speed: 0.6,
        display: (x) => fmt(10 ** x, x < -1 ? 2 : 1),
        label: "β",
        stops: [-2, -1, 0, 0.5, 0.7, 1],
      },
      draw: vae,
    },
    b24d: {
      options: {
        min: -9,
        max: 6,
        step: 0.05,
        initial: 0.5,
        speed: 3,
        display: (x) => "10" + sup(+x.toFixed(2)),
        label: tr("数值", "Value"),
        stops: [-8.5, -6, -3, 0.5, 4.7, 5],
        choice: tr("格式", "Format"),
        choices: [
          ["FP16", "fp16"],
          ["BF16", "bf16"],
          ["FP32", "fp32"],
        ],
      },
      draw: formats,
    },
    b24e: {
      options: {
        min: 0,
        max: 30,
        step: 1,
        initial: 0,
        speed: 6,
        display: (x) => "2" + sup(x),
        label: tr("损失缩放 S", "Loss scale S"),
        stops: [0, 8, 16, 24, 30],
        choice: tr("格式", "Format"),
        choices: [
          ["FP16", "fp16"],
          ["BF16", "bf16"],
        ],
      },
      draw: lossScaling,
    },
    b25: {
      options: seq(
        8,
        tr("步幅与填充", "Stride / pad"),
        [
          ["1 / 0", false],
          ["2 / 1", true],
        ],
        "k"
      ),
      draw: conv,
    },
    b25a: {
      options: {
        ...seq(
          10,
          tr("训练位置", "Train on"),
          [
            ["A, B, C", true],
            [tr("只用 A, B", "A, B only"), false],
          ],
          "k",
          0,
          1.95
        ),
        stops: [4, 7, 9, 10],
      },
      draw: learnFilter,
    },
    b26: {
      options: seq(
        15,
        tr("池化与步幅", "Pool / stride"),
        [
          ["max / 2", "max"],
          ["mean / 2", "mean"],
          ["max / 1", "overlap"],
        ],
        tr("峰位置", "Peak"),
        0,
        1.15
      ),
      draw: pool,
    },
    b26a: {
      options: { label: "α", min: 0, max: 1, step: 0.05, initial: 0, speed: 0.22, stops: [0, 0.25, 1] },
      draw: residual,
    },
    b26c: {
      options: {
        min: 1,
        max: 16,
        step: 1,
        initial: 1,
        seconds: 0.55,
        label: tr("输出通道", "Out channels"),
        choice: tr("核大小", "Kernel"),
        choices: [
          ["3×3", 3],
          ["5×5", 5],
        ],
        stops: [1, 4, 8, 16],
      },
      draw: separable,
    },
    b26d: {
      options: {
        min: 0.1,
        max: 0.9,
        step: 0.05,
        initial: 0.1,
        speed: 0.12,
        display: (x) => fmt(x, 2),
        label: tr("IoU 阈值 t", "IoU threshold t"),
        stops: [0.3, 0.45, 0.5, 0.7],
        choice: tr("两只猫", "Two cats"),
        choices: [
          [tr("挨得很近", "Overlapping"), "close"],
          [tr("相隔较远", "Apart"), "apart"],
        ],
      },
      draw: detection,
    },
    b26e: {
      options: {
        min: 0.3,
        max: 0.95,
        step: 0.05,
        initial: 0.3,
        speed: 0.1,
        display: (x) => fmt(x, 2),
        label: tr("匹配阈值 τ", "Match threshold τ"),
        stops: [0.5, 0.55, 0.75, 0.95],
      },
      draw: detectionAP,
    },
    b27: {
      options: seq(
        12,
        tr("遗忘门 f", "Forget f"),
        [
          ["0.95", 0.95],
          ["0.50", 0.5],
          ["0.99", 0.99],
        ],
        "t",
        0,
        1.05
      ),
      draw: memory,
    },
    b27a: {
      options: {
        ...seq(
          11,
          tr("实验", "Trial"),
          [
            [tr("正常读取", "Read"), "keep"],
            [tr("压低输出", "Quiet"), "quiet"],
            [tr("恰好抵消", "Cancel"), "cancel"],
            [tr("反向覆盖", "Replace"), "replace"],
            [tr("门有反馈", "Feedback"), "feedback"],
          ],
          "k",
          0,
          2.2
        ),
        stops: [3, 6, 9, 11],
      },
      draw: memoryCell,
    },
  };
}
