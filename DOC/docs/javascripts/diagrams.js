function diagrams() {
  const tr = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
  const fmt = (x, places = 3) =>
    Math.abs(x) < 0.5 * 10 ** -places ? (0).toFixed(places) : x.toFixed(places).replace("-", "−");
  const pct = (v) => (v === null ? "—" : fmt(100 * v, 0) + "%");
  const ink = "currentColor",
    violet = "var(--a-line)",
    teal = "var(--a-teal)",
    orange = "var(--a-tan)";
  const grid = "var(--a-grid)";
  const seg = (x, y, X, Y, c = grid, w = 1, dashed = false) =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" ${dashed ? 'stroke-dasharray="5 4"' : ""}/>`;
  const dot = (x, y, r, c = violet) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="var(--md-default-bg-color)" stroke-width="1.5"/>`;
  const text = (x, y, s, align = "middle") => `<text x="${x}" y="${y}" text-anchor="${align}">${s}</text>`;
  const svg = (w, h, label, body) =>
    `<svg role="img" aria-label="${label}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const values = (...pairs) =>
    '<div class="readings">' + pairs.map(([name, v]) => `<div>${name}<b>${v}</b></div>`).join("") + "</div>";
  function projection(deg, v, w) {
    const { x, y, cos } = EasyAI.projection(deg, v);
    const step = Math.min((w - 48) / 6, 77),
      mid = w / 2,
      base = step * 3 + 22;
    const fx = mid + x * step,
      fy = base - y * step;
    let g = seg(10, base, w - 10, base, ink) + seg(mid, 7, mid, base + 8);
    for (let k = -3; k <= 3; k++) {
      const a = mid + k * step;
      g += seg(a, base - 4, a, base + 4, ink) + text(a, base + 22, k);
    }
    for (let i = 1; i <= 3; i++) {
      g += `<path d="M${mid - i * step} ${base} a${i * step} ${i * step} 0 0 1 ${2 * i * step} 0" stroke="${grid}" fill="none"/>`;
    }
    g +=
      seg(mid, base, fx, base, teal, 6) +
      seg(fx, base, fx, fy, orange, 1.8, true) +
      seg(mid, base, fx, fy, violet, 3.2);
    const a = (deg * Math.PI) / 180;
    if (deg > 4 && deg < 176) {
      g += `<path d="M${mid + 24} ${base} A24 24 0 0 0 ${mid + 24 * Math.cos(a)} ${base - 24 * Math.sin(a)}" stroke="${orange}" fill="none" stroke-width="2"/>`;
    }
    g += dot(fx, base, 5, teal) + dot(mid, base, 4, ink) + dot(fx, fy, 5.5) + text(fx, fy - 10, "v");
    return (
      svg(w, base + 29, tr("旋转向量在水平轴的投影", "Projection onto the horizontal axis"), g) +
      values(
        [tr("向量长度", "Length"), v],
        [tr("水平投影 · 点积", "Signed projection"), fmt(x, 2)],
        [tr("余弦相似度", "Cosine similarity"), fmt(cos, 2)]
      )
    );
  }
  function lines(y, _, w, mini) {
    const { points, a, b } = EasyAI.regression(y);
    const h = mini ? 204 : 238,
      X = (x) => 26 + ((w - 78) * x) / 7,
      Y = (v) => h - 24 - (v * (h - 42)) / 14;
    let g = "";
    for (let t = 0; t <= 14; t += 2) g += seg(X(0), Y(t), X(7), Y(t)) + text(18, Y(t) + 4, t, "end");
    for (let i = 1; i <= 6; i++) g += seg(X(i), Y(0), X(i), Y(14)) + text(X(i), h - 5, i);
    g += seg(X(0), Y(0), X(7), Y(14), violet, 2.8) + text(X(7) + 6, Y(14) + 4, "2x", "start");
    g += seg(X(0), Y(2), X(7), Y(9), teal, 2.5, true) + text(X(7) + 6, Y(9) + 4, "x + 2", "start");
    for (const [dx, f, c] of [
      [-4, 10, violet],
      [4, 7, teal],
    ]) {
      g += seg(X(5) + dx, Y(y), X(5) + dx, Y(f), c, 3) + seg(X(5) + dx - 4, Y(f), X(5) + dx + 4, Y(f), c, 2);
    }
    points.forEach((p, i) => {
      g += dot(X(i + 1), Y(p), i === 4 ? 6 : 4.5, i === 4 ? orange : ink);
    });
    return (
      svg(w, h, tr("第五个点和两个预测值之间的距离", "Distances to the two predictions at x = 5"), g) +
      values(
        ["MSE · 2x", fmt(a.mse, 2)],
        ["MSE · x + 2", fmt(b.mse, 2)],
        ["MAE · 2x", fmt(a.mae, 2)],
        ["MAE · x + 2", fmt(b.mae, 2)]
      )
    );
  }
  function descent(k, rate, w) {
    const path = EasyAI.descent(rate, k),
      now = path[k];
    const X = (x) => 32 + ((x + 2) * (w - 57)) / 8,
      Y = (y) => 203 - 22 * y;
    let g = "";
    for (let y = 0; y <= 8; y += 2) g += seg(X(-2), Y(y), X(6), Y(y)) + text(21, Y(y) + 4, y);
    for (let x = -2; x <= 6; x += 2) g += text(X(x), 224, x);
    g += text(16, 14, "L") + text(w - 8, 224, "w");
    g += `<path d="M${X(-2)} ${Y(8)} Q${X(2)} ${Y(-8)} ${X(6)} ${Y(8)}" stroke="${violet}" stroke-width="2.6" fill="none"/>`;
    path.forEach(({ w: x, loss: y }, i) => {
      if (i) g += seg(X(path[i - 1].w), Y(path[i - 1].loss), X(x), Y(y), orange, 1.8, true);
      g += dot(X(x), Y(y), i === k ? 6 : 3.8, i === k ? orange : teal);
    });
    g += text(X(now.w), Y(now.loss) - 12, `k=${k}`);
    return (
      svg(
        w,
        230,
        tr("每个点表示一次参数更新，橙点为当前步骤", "Loss at each update. Orange marks the current step."),
        g
      ) +
      values(
        ["w", fmt(now.w)],
        ["L", fmt(now.loss)],
        [tr("梯度", "Gradient"), fmt(now.w - 2)],
        [tr("下一步 Δw", "Next Δw"), fmt(-rate * (now.w - 2))]
      )
    );
  }
  function classification(t, _, w) {
    const c = EasyAI.classification(t);
    const palette = { tp: teal, fp: orange, fn: "var(--a-red)", tn: "var(--a-faint)" };
    let cells = "";
    c.cells.forEach((s, i) => {
      const x = (i % 10) * 14 + 8,
        y = Math.floor(i / 10) * 14 + 8;
      cells +=
        s === "fn" || s === "tp"
          ? `<rect x="${x - 5.5}" y="${y - 5.5}" width="11" height="11" rx="1.4" fill="${palette[s]}"/>`
          : `<circle cx="${x}" cy="${y}" r="5.2" fill="${palette[s]}"/>`;
    });
    const rows = [
      ["tp", "找到猫", "Cat found"],
      ["fn", "漏掉猫", "Cat missed"],
      ["fp", "认错猫", "False match"],
      ["tn", "正确排除", "Correct rejection"],
    ];
    const matrix = rows
      .map(
        ([s, zh, en]) =>
          `<div style="--tint:${palette[s]}"><small>${tr(zh, en)} · ${s.toUpperCase()}</small><strong>${c[s]}</strong></div>`
      )
      .join("");
    const data = [100, 90, 80, 60, 40, ...Array.from({ length: 24 }, (_, i) => 24 - i)]
      .map(EasyAI.classification)
      .filter((o) => o.precision !== null);
    const X = (r) => 32 + (w - 53) * r,
      Y = (p) => 104 - 88 * p;
    let line = seg(X(0), Y(0), X(1), Y(0), ink) + seg(X(0), Y(0), X(0), Y(1), ink);
    for (const p of [0, 0.5, 1])
      line += text(24, Y(p) + 4, p, "end") + text(X(p), 121, p) + seg(X(0), Y(p), X(1), Y(p));
    line +=
      text(34, 12, tr("精确率", "Precision"), "start") + text(w - 38, 122, tr("召回率", "Recall"), "end");
    data.forEach((o) => {
      line += dot(X(o.recall), Y(o.precision), 3.5, teal);
    });
    const selected = c.tp + c.fp;
    if (selected) line += dot(X(c.recall), Y(c.precision), 6.5, orange);
    const note = selected
      ? tr(
          `选中 ${selected} 张，找到 ${c.tp} 张猫照。精确率 ${c.tp}/${selected}，召回率 ${c.tp}/2。`,
          `Selected ${selected} · With a cat ${c.tp} · Precision ${c.tp}/${selected} · Recall ${c.tp}/2`
        )
      : tr("没有选中照片，精确率分母为 0，暂不画橙点。", "No picks. Precision is undefined, so the orange point is hidden.");
    return (
      '<div class="confusion">' +
      svg(
        142,
        142,
        tr("按分数排序的 100 张照片，方形表示有猫", "100 photos by score. Squares show photos with a cat."),
        cells
      ) +
      '<div class="matrix">' +
      matrix +
      "</div></div>" +
      values(
        [tr("准确率", "Accuracy"), pct(c.accuracy)],
        [tr("精确率", "Precision"), pct(c.precision)],
        [tr("召回率", "Recall"), pct(c.recall)],
        ["F1", fmt((2 * c.tp) / (2 * c.tp + c.fp + c.fn), 3)],
        [tr("代价", "Cost"), c.cost]
      ) +
      svg(w, 130, tr("不同阈值的 PR 工作点", "Precision and recall at distinct thresholds"), line) +
      `<div class="step-note">${note}</div>`
    );
  }
  function distribution(mu, _, w) {
    const { groups, size, nonPositive } = EasyAI.distribution(mu);
    const dx = (w - 60) / 56,
      X = (i) => 35 + i * dx;
    const sampleBar = `<div class="sample-split">
      <div><b>${tr("输入", "Inputs")} · ${size}</b><span>x ≤ 0　${nonPositive}</span><span>x > 0　${size - nonPositive}</span></div>
      <i><i style="width:${(100 * nonPositive) / size}%"></i></i></div>`;
    return (
      sampleBar +
      groups
        .map((s) => {
          const max = Math.max(...s.bins);
          let g =
            seg(35, 69, w - 25, 69, ink) +
            seg(X(8), 4, X(8), 69, ink, 1, true) +
            text(29, 14, max, "end") +
            text(29, 69, 0, "end");
          for (let i = 0; i < s.bins.length; i++) {
            const n = s.bins[i],
              h = (60 * n) / max;
            if (!n) continue;
            g += `<rect x="${X(i)}" y="${69 - h}" width="${dx * 0.91}" height="${h}" fill="${violet}"><title>[${fmt(i / 8 - 1)}, ${fmt((i + 1) / 8 - 1)}) · ${n}</title></rect>`;
            if (i === 8 && s.zero) {
              const zeroHeight = (60 * s.zero) / max;
              g += `<rect x="${X(i)}" y="${69 - zeroHeight}" width="${dx * 0.91}" height="${zeroHeight}" fill="${orange}"><title>y = 0 · ${s.zero}</title></rect>`;
            }
          }
          for (const i of [0, 8, 16, 32, 48, 56]) g += text(X(i), 84, i / 8 - 1);
          return (
            `<div class="hist"><strong>${s.name}</strong><span>μ ${fmt(s.mean, 2)}　σ ${fmt(s.sd, 2)}</span><span>${tr("零输出", "Zeros")} ${s.zero}　${tr("小斜率", "Flat")} ${s.weak}</span></div>` +
            svg(w, 90, s.name + tr(" 输出直方图，最高柱计数 ", " output histogram. Peak count ") + max, g)
          );
        })
        .join("")
    );
  }
  function chain(k, choice) {
    const [weight, leak] = choice.split(",").map(Number);
    const r = EasyAI.chain(weight, leak);
    const labels = ["w", "z = 2w − 1", leak ? "LeakyReLU" : "ReLU", "L = ½(a−1)²", "∂L/∂a", "∂L/∂z", "∂L/∂w"];
    const nums = [weight, r.z, r.a, r.loss, r.da, r.dz, r.dw];
    const node = (i) =>
      `<div class="node ${i === k ? "current" : ""} ${i > k ? "later" : ""}"><span>${labels[i]}</span><b>${i <= k ? fmt(nums[i], i === 3 ? 3 : 2) : "·"}</b></div>`;
    const hints = [
      tr("固定输入 x = 2、偏置 b = −1、目标 t = 1。", "Hold x = 2, bias = −1 and target = 1 fixed."),
      "z = 2 × " + fmt(weight, 2) + " − 1 = " + fmt(r.z, 2),
      "a = " + labels[2] + "(" + fmt(r.z, 2) + ") = " + fmt(r.a, 2),
      "L = ½ × (" + fmt(r.a, 2) + " − 1)² = " + fmt(r.loss, 3),
      "∂L/∂a = a − 1 = " + fmt(r.da, 2),
      "∂L/∂z = " + fmt(r.da, 2) + " × " + fmt(r.local, 1) + " = " + fmt(r.dz, 2),
      "∂L/∂w = " + fmt(r.dz, 2) + " × 2 = " + fmt(r.dw, 2),
    ];
    return `<div class="chain"><b>${tr("前向计算 →", "Forward →")}</b><div>${node(0)}${node(1)}${node(2)}${node(3)}</div>
      <b>${tr("← 梯度传回", "← Backward")}</b><div>${node(6)}${node(5)}${node(4)}<span class="turn">↵</span></div>
      <div class="step-note">${hints[k]}</div></div>`;
  }
  function attention(k, choice) {
    const [flag, v] = choice.split(",").map(Number);
    const a = EasyAI.attention(Boolean(flag), v);
    const tokens = tr(["小猫", "正在", "追", "球"], ["Cat", "is", "chasing", "ball"]);
    const stages = tr(
      ["点积与缩放", flag ? "屏蔽未来" : "保留未来位置", "权重归一化", "加权求和"],
      [
        "Scale dot products",
        flag ? "Mask future keys" : "Keep the future key",
        "Normalize weights",
        "Sum contributions",
      ]
    );
    const headers = tr(
      ["词元", "分数", "掩码后", "权重", "贡献"],
      ["Token", "Score", "Masked", "Weight", "Term"]
    );
    const heads = headers
      .map((s, i) => '<b class="' + (i === k + 1 ? "active" : "") + '">' + s + "</b>")
      .join("");
    const rows = tokens
      .map((t, i) => {
        const masked = flag && i === 3 && k >= 1;
        const cells = [
          fmt(a.scores[i], 2),
          masked ? "−∞" : fmt(a.logits[i], 2),
          fmt(a.weights[i], 3),
          fmt(a.parts[i], 3),
        ];
        return (
          "<b>" +
          t +
          "</b>" +
          cells
            .map(
              (v, j) =>
                '<span class="' +
                (j === k ? "active " : "") +
                (masked && j >= 1 ? "blocked" : "") +
                '">' +
                (j > k ? "·" : v) +
                "</span>"
            )
            .join("")
        );
      })
      .join("");
    // A negative value reverses the contribution without changing its probability.
    const limit = Math.max(1, Math.ceil(Math.max(...a.parts.map(Math.abs))));
    const guide =
      k === 3
        ? tr(
            `贡献 = 权重 × 值。中线为 0，左端 −${limit}，右端 +${limit}。`,
            `Term = weight × value. Center 0, left −${limit}, right +${limit}.`
          )
        : k === 2
          ? tr("权重从 0 到 100%，四项相加为 1。", "Weights run from 0 to 100% and sum to 1.")
          : "";
    const bars = a.weights
      .map((p, i) => {
        if (k === 3) {
          const term = a.parts[i],
            extent = (50 * Math.abs(term)) / limit,
            left = term < 0 ? 50 - extent : 50,
            color = term < 0 ? "var(--a-tan)" : teal;
          return `<div><small>${tokens[i]}</small>
            <span aria-hidden="true" style="position:relative">
              <i style="margin-left:${left}%;width:${extent}%;background:${color}"></i>
              <i style="position:absolute;left:50%;top:-.15rem;height:.72rem;width:1px;background:currentColor"></i>
            </span><b>${fmt(term, 3)}</b></div>`;
        }
        const score = `(${a.q.join(", ")}) · (${a.keys[i].join(", ")}) / √2`;
        const mask =
          flag && i === 3
            ? tr("未来位置，替换为 −∞", "Future key, replace with −∞")
            : tr("保留分数 ", "Keep score ") + fmt(a.scores[i], 2);
        const detail = k === 0 ? score : k === 1 ? mask : `<i style="width:${p * 100}%"></i>`;
        const value =
          k < 2
            ? Number.isFinite(a.logits[i]) || k === 0
              ? fmt(a.scores[i], 2)
              : "−∞"
            : fmt(100 * p, 1) + "%";
        return `<div><small>${tokens[i]}</small><span>${detail}</span><b>${value}</b></div>`;
      })
      .join("");
    return `<div class="attn"><strong>${k + 1} / 4　${stages[k]}</strong>
      <div class="heat">${heads}${rows}</div>${guide ? `<small>${guide}</small>` : ""}
      <div class="bars ${k < 2 ? "working" : ""}">${bars}</div>
      <div class="step-note">V = [${a.values.join(", ")}]　 ${tr("输出", "Output")} = ${k === 3 ? fmt(a.output, 3) : "?"}</div></div>`;
  }
  function windows(s, _, w) {
    const { overlap, gap } = EasyAI.windows(s);
    const col = (w - 10) / 20,
      X = (i) => 5 + i * col;
    let g = "";
    for (let i = 0; i < 20; i++) {
      const shared = i >= s && i < 8;
      if (shared)
        g += `<rect x="${X(i)}" y="32" width="${col}" height="102" fill="${orange}" opacity=".14"/>`;
      if (w > 440 || i % 2 === 0) g += text(X(i + 0.5), 153, i);
      for (const [j, begin, color] of [
        [0, 0, violet],
        [1, s, teal],
      ]) {
        const fill = shared ? orange : i >= begin && i < begin + 8 ? color : grid;
        g += `<rect x="${X(i) + 1}" y="${35 + j * 70}" width="${col - 2}" height="26" rx="2" fill="${fill}"/>`;
      }
    }
    g +=
      text(5, 23, tr("训练窗", "Training") + "  [0, 8)", "start") +
      text(5, 92, tr("测试窗", "Test") + "  [" + s + ", " + (s + 8) + ")", "start");
    return (
      svg(w, 165, tr("橙色表示两组都用到的日期", "Orange marks days shared by both windows"), g) +
      values(
        [tr("重合天数", "Shared"), overlap + " / 8"],
        [tr("重合比例", "Overlap"), fmt((100 * overlap) / 8, 1) + "%"],
        [tr("空隙", "Gap"), gap]
      )
    );
  }
  return { projection, lines, descent, classification, distribution, chain, attention, windows };
}
