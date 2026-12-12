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
  return { xor, training, rateAt, optimize, loss, norm, conv, filterProbe, filterStep, pool, memory };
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
  // Use a logarithmic vertical axis so tiny nonzero gradients remain visible.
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
  };
}
