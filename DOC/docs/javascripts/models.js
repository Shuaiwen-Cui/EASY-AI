// All panels and checks use the same small, deterministic examples.
const EasyAI = (() => {
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));
  const activations = [
    ["Sigmoid", sigmoid, (x) => sigmoid(x) * (1 - sigmoid(x))],
    ["Tanh", Math.tanh, (x) => 1 - Math.tanh(x) ** 2],
    ["ReLU", (x) => Math.max(x, 0), (x) => (x === 0 ? null : Number(x > 0))],
    ["SiLU", (x) => x * sigmoid(x), (x) => sigmoid(x) * (1 + x * (1 - sigmoid(x)))],
  ];
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => sum(a) / a.length;
  // The same five reading sessions appear in the introduction and in lesson 08.
  const reading = {
    pages: [2, 5, 5, 7, 11],
    predict: (w, i) => w * (i + 1),
    loss: (w) => mean(reading.pages.map((y, i) => (reading.predict(w, i) - y) ** 2)),
    gradient: (w) => mean(reading.pages.map((y, i) => 2 * (reading.predict(w, i) - y) * (i + 1))),
    step: (w) => w - reading.gradient(w) / 44,
  };
  function std(a) {
    const m = mean(a);
    return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
  }
  function projection(angle, length) {
    const rad = (angle * Math.PI) / 180;
    const cos = angle === 90 ? 0 : Math.cos(rad);
    return { x: length * cos, y: length * Math.sin(rad), cos };
  }
  function regression(fifth) {
    const points = [2, 5, 5, 9, fifth, 11];
    const measure = (predict) => {
      const errors = points.map((y, i) => y - predict(i + 1));
      return { mse: mean(errors.map((d) => d * d)), mae: mean(errors.map(Math.abs)), errors };
    };
    return { points, a: measure((x) => 2 * x), b: measure((x) => x + 2) };
  }
  function descent(rate, steps) {
    const path = [];
    let w = 0;
    for (let k = 0; k <= steps; k++) {
      path.push({ w, loss: (w - 2) ** 2 / 2 });
      w -= rate * (w - 2);
    }
    return path;
  }
  // Two positives and 98 negatives. Use integer hundredths for exact ties.
  const scores = [90, 80, 60, 40, ...Array.from({ length: 96 }, (_, i) => 24 - Math.floor(i / 4))];
  function classification(threshold) {
    const counts = { tp: 0, fp: 0, fn: 0, tn: 0 };
    const cells = scores.map((score, i) => {
      const positive = i === 0 || i === 3;
      const group = score >= threshold ? (positive ? "tp" : "fp") : positive ? "fn" : "tn";
      counts[group]++;
      return group;
    });
    const { tp, fp, fn, tn } = counts;
    return {
      ...counts,
      cells,
      accuracy: (tp + tn) / scores.length,
      precision: tp + fp ? tp / (tp + fp) : null,
      recall: tp / (tp + fn),
      cost: fp + 10 * fn,
    };
  }
  // 128 Box–Muller draws and their reflections. Fix the sample, not just its size.
  function sample() {
    let seed = 173;
    const unit = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
    const z = [];
    for (let i = 0; i < 128; i++) {
      const v = Math.sqrt(-2 * Math.log(unit())) * Math.cos(2 * Math.PI * unit());
      z.push(v, -v);
    }
    const scale = std(z);
    return z.map((x) => x / scale);
  }
  const base = sample();
  const inputBatch = (mu = 0) => base.map((z) => z + mu);
  function distribution(mu) {
    const inputs = inputBatch(mu);
    const groups = activations.map(([name, f, df]) => {
      const ys = inputs.map(f);
      const bins = Array(56).fill(0);
      for (const y of ys) bins[Math.floor((y + 1) * 8)]++;
      return {
        name,
        bins,
        mean: mean(ys),
        sd: std(ys),
        zero: ys.filter((y) => y === 0).length,
        weak: inputs.filter((x) => df(x) !== null && Math.abs(df(x)) < 0.05).length,
      };
    });
    return { groups, size: inputs.length, nonPositive: inputs.filter((x) => x <= 0).length };
  }
  function chain(weight, leak) {
    const z = 2 * weight - 1;
    const a = z > 0 ? z : leak * z;
    const da = a - 1;
    // At the kink the demonstration chooses the left derivative.
    const local = z > 0 ? 1 : leak;
    return { z, a, loss: (da * da) / 2, da, local, dz: da * local, dw: 2 * da * local };
  }
  function attention(masked, lastValue) {
    const q = [1, 1],
      keys = [
        [1, 0],
        [-1, 0],
        [1, 1],
        [2, 2],
      ],
      values = [2, 0, 1, lastValue];
    const scores = keys.map((k) => sum(q.map((x, j) => x * k[j])) / Math.sqrt(q.length));
    const logits = scores.map((s, i) => (masked && i > 2 ? -Infinity : s));
    const exp = logits.map((s) => Math.exp(s - Math.max(...logits)));
    const weights = exp.map((v) => v / sum(exp));
    const parts = weights.map((v, i) => v * values[i]);
    return { q, keys, values, scores, logits, weights, parts, output: sum(parts) };
  }
  function windows(stride, length = 8) {
    return { overlap: Math.max(0, length - stride), gap: Math.max(0, stride - length) };
  }
  // Figure URLs carry only the diagram identity, its input and the selected
  // option. Keep links portable across translation, theme and server path.
  const frames = {
    read(search, name, options) {
      const query = new URLSearchParams(search);
      const raw = query.get("x"), mode = query.get("mode") ?? "0";
      if (query.get("lab") !== name || !raw || !/^-?\d+(\.\d+)?$/.test(raw) || !/^\d+$/.test(mode))
        return null;
      const x = Number(raw);
      const steps = (x-options.min) / options.step;
      if (!Number.isFinite(x) || x < options.min || x > options.max
          || Math.abs(steps - Math.round(steps)) > 1e-6
          || Number(mode) >= (options.choices?.length ?? 1)) return null;
      return { x, mode: Number(mode) };
    },
    url(href, name, x, mode = 0) {
      const url = new URL(href);
      url.search = "";
      url.username = url.password = "";
      url.searchParams.set("lab", name);
      url.searchParams.set("x", String(x));
      if (mode) url.searchParams.set("mode", String(mode));
      url.hash = "figure-" + name;
      return url.href;
    },
  };
  return {
    activations,
    frames,
    reading,
    projection,
    regression,
    descent,
    classification,
    inputBatch,
    distribution,
    chain,
    attention,
    windows,
  };
})();
if (typeof module !== "undefined") module.exports = EasyAI;
