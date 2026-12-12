// A scalar graph, its two linear maps, and independent difference checks.
(() => {
  "use strict";

  const ink = "currentColor",
    paper = "var(--md-default-bg-color)",
    violet = "var(--autodiff-purple)",
    teal = "var(--autodiff-teal)",
    amber = "var(--autodiff-amber)",
    red = "var(--autodiff-red)",
    edge = "var(--autodiff-edge)";
  const fmt = (x) => (x == null ? "·" : String(x).replace("-", "−"));
  const sign = (x) => (x < 0 ? fmt(x) : "+" + fmt(x));
  const factor = (x) => (x < 0 ? "(" + fmt(x) + ")" : fmt(x));
  const text = (x, y, s, color = ink, bold = false, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-weight="${bold ? 680 : 450}">${s}</text>`;
  const line = (x, y, X, Y, c = ink, dash = "", opacity = 1, width = 1) =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-dasharray="${dash}" stroke-width="${width}" opacity="${opacity}"/>`;
  const box = (x, y, w, h, c, alpha = 0.1, stroke = "none", r = 5) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" fill-opacity="${alpha}" stroke="${stroke}" stroke-width="1.5"/>`;
  const dot = (x, y, c, r = 4, hollow = false) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${hollow ? paper : c}" stroke="${hollow ? c : paper}" stroke-width="1.6"/>`;
  const path = (d, c, width = 2, opacity = 1, dash = "", active = false) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}"${active ? ' class="autodiff-flow"' : ""}/>`;
  const svg = (w, h, desc, body) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${desc}">${body}</svg>`;
  const key = (items) =>
    '<div class="autodiff-key">' +
    items.map(([c, label]) => `<span style="color:${c}">${label}</span>`).join("") +
    "</div>";
  const note = (s) => `<p class="autodiff-caption">${s}</p>`;
  const readings = (items) =>
    '<div class="autodiff-values">' +
    items
      .map(
        ([label, val, color = ink]) =>
          `<div><span>${label}</span><strong style="color:${color}">${val}</strong></div>`
      )
      .join("") +
    "</div>";

  const cases = [
    [2, 3],
    [-1, 2],
    [2, -2],
    [2, 3],
  ];
  function evaluate(x, y) {
    const a = x * y,
      b = x + y;
    return { x, y, a, b, L: a * b };
  }
  function trace(step, mode) {
    const { x, y, a, b, L } = evaluate(...cases[mode]);
    const bad = mode === 3;
    const g = { x: null, y: null, a: null, b: null, L: null };
    const inputs = { x, y, a: step >= 1 ? a : null, b: step >= 2 ? b : null, L: step >= 3 ? L : null };
    const viaA = [y * b, x * b],
      viaB = [a, a];
    if (step >= 4) Object.assign(g, { x: 0, y: 0, a: 0, b: 0, L: 1 });
    if (step >= 5) {
      g.a += b;
      g.b += a;
    }
    if (step >= 6) {
      g.x += viaB[0];
      g.y += viaB[1];
    }
    if (step >= 7) {
      g.x = (bad ? 0 : g.x) + viaA[0];
      g.y = (bad ? 0 : g.y) + viaA[1];
    }
    return { inputs, g, viaA, viaB, bad };
  }
  function wire(x, y, X, Y, c, on) {
    const mid = (y + Y) / 2;
    const d = `M ${x} ${y} C ${x} ${mid} ${X} ${mid} ${X} ${Y}`;
    const tip = Y + Math.sign(y - Y) * 7;
    const point = `M ${X - 4} ${tip} L ${X} ${Y} L ${X + 4} ${tip}`;
    return (
      path(d, paper, 7) +
      path(d, c, on ? 3 : 1.6, on ? 0.34 : 0.19) +
      (on ? path(d, c, 2.4, 1, "4 8", true) : "") +
      path(point, c, 2, on ? 1 : 0.38)
    );
  }
  function fork(n, mode, w, tr) {
    const { inputs, g, viaA, viaB, bad } = trace(n, mode);
    const { x, y, a, b, L } = inputs;
    const rev = n >= 4,
      done = n === 7,
      wrong = bad && done;
    const x1 = w * 0.25,
      x2 = w * 0.75,
      mid = w / 2,
      W = Math.min(155, w * 0.43),
      gap = W * 0.245;
    const stage = rev ? tr("回传", "Reverse") : tr("求值", "Evaluate");
    const h = 56,
      top = 30,
      row = 164,
      base = 286;
    let d =
      box(5, 5, w - 10, 19, rev ? violet : teal, 0.08) +
      text(mid, 19, (rev ? "↑ " : "↓ ") + stage, rev ? violet : teal, true);
    function arc(from, ys, to, ye, on, content) {
      const args = rev ? [to, ye - 2, from, ys + 2] : [from, ys + 2, to, ye - 2];
      const c = wrong ? red : rev ? violet : teal;
      wires[+on] += wire(...args, c, on);
      if (on) badges.push([rev ? from : to, rev ? ys + 19 : ye - 19, content, c]);
    }
    const badges = [],
      wires = ["", ""];
    arc(x1 - gap, top + h, x1 - gap, row, n === 1 || done, rev ? sign(viaA[0]) : fmt(x));
    arc(x2 + gap, top + h, x2 + gap, row, n === 2 || n === 6, rev ? sign(viaB[1]) : fmt(y));
    arc(x2 - gap, top + h, x1 + gap, row, n === 1 || done, rev ? sign(viaA[1]) : fmt(y));
    arc(x1 + gap, top + h, x2 - gap, row, n === 2 || n === 6, rev ? sign(viaB[0]) : fmt(x));
    arc(x1, row + h, mid - W * 0.3, base, n === 3 || n === 5, rev ? sign(b) : fmt(a));
    arc(x2, row + h, mid + W * 0.3, base, n === 3 || n === 5, rev ? sign(a) : fmt(b));
    d += wires.join("");
    for (const [cx, cy, s, c] of badges)
      d += box(cx - 17, cy - 10, 34, 20, paper, 1, c, 9) + text(cx, cy + 4, s, c, true);
    function node(id, cx, cy, expr, active) {
      const hasValue = inputs[id] != null;
      const stroke = !active ? edge : wrong ? red : rev ? violet : teal;
      const gradientColor = wrong && cy === top ? red : violet;
      const value = expr + " = " + (hasValue ? fmt(inputs[id]) : "?");
      const deriv = rev ? "g[" + id + "] = " + fmt(g[id]) : "–";
      d +=
        box(cx - W / 2, cy, W, h, hasValue ? teal : ink, 0.065, stroke, 9) +
        line(cx - W / 2 + 6, cy + h / 2, cx + W / 2 - 6, cy + h / 2, edge) +
        text(cx, cy + 18, value, hasValue ? teal : ink, true) +
        text(cx, cy + 46, deriv, rev ? gradientColor : ink, rev);
    }
    node("x", x1, top, "x", n === 0 || n >= 6);
    node("y", x2, top, "y", n === 0 || n >= 6);
    node("a", x1, row, "a = xy", n === 1 || n === 5 || done);
    node("b", x2, row, "b = x+y", n === 2 || n === 5 || n === 6);
    node("L", mid, base, "L = ab", n === 3 || n === 4);
    const notes = [
      tr(
        "x 和 y 各被用两次。沿同一列向下看，再找斜着走的另一条路。",
        "Both inputs are used twice. Follow a vertical edge, then the other path across the graph."
      ),
      tr("先乘。", "Multiply. ") + `a = ${fmt(x)} × ${factor(y)} = ${fmt(a)}`,
      tr("再加。", "Add. ") + `b = ${fmt(x)} ${sign(y)} = ${fmt(b)}`,
      tr("保留 a、b，回传要用。", "Keep a and b for the reverse pass. ") +
        `L = ${fmt(a)} × ${factor(b)} = ${fmt(L)}`,
      tr(
        "L 每变 1，自己就变 1。把 L 的导数设为 1，其余先记 0。",
        "L changes one for one with itself. Seed L with 1 and set all other accumulators to 0."
      ),
      tr("乘法把另一项当斜率。", "Multiply by the opposite factor. ") +
        `∂L/∂a = b = ${fmt(b)}${tr("，", ", ")}∂L/∂b = a = ${fmt(a)}`,
      tr(
        "经 b 回传。加法两边局部斜率都是 1，x 和 y 各收到 ",
        "Via b, both local slopes are 1. Each input gets "
      ) +
        fmt(a) +
        tr("。还差 a 那一路。", ". The path through a is still pending."),
      wrong
        ? tr(
            "故意写错。用 = 覆盖了两份 6，只剩 15 和 10。切回 (2, 3) 比较。",
            "Deliberate bug. Assignment erased both sixes, leaving 15 and 10. Switch to (2, 3) to compare."
          )
        : tr("加上经 a 送回的贡献。", "Add the contributions via a. ") +
          `g[x] = ${fmt(a)} + ${factor(b)}×${factor(y)} = ${fmt(g.x)}${tr("，", ", ")}g[y] = ${fmt(a)} + ${factor(b)}×${factor(x)} = ${fmt(g.y)}`,
    ];
    const labels = [
      tr("数值", "Value"),
      wrong ? tr("误写", "Bug") : done ? tr("梯度", "Gradient") : tr("暂存", "So far"),
    ];
    const first = tr("上格是数值", "Value above"),
      second = bad ? tr("错例 · 覆盖", "Bug · overwrite") : tr("下格累加斜率", "Slope sum below");
    const summary = Object.keys(inputs)
      .map((id) => id + " = " + fmt(inputs[id]) + (rev ? ", g[" + id + "] = " + fmt(g[id]) : ""))
      .join(". ");
    return (
      key([
        [teal, first],
        [bad ? red : violet, second],
      ]) +
      svg(w, 352, stage + ". " + summary, d) +
      readings([
        [labels[0] + " L", fmt(L), teal],
        [labels[1] + " x", fmt(g.x), wrong ? red : violet],
        [labels[1] + " y", fmt(g.y), wrong ? red : violet],
      ]) +
      note(notes[n])
    );
  }

  const seeds = [
    { v: [1, -1], u: [1, -2, 3] },
    { v: [1, 0], u: [1, 0, 0] },
    { v: [1, 1], u: [1, 0, 0] },
    { v: [0, 1], u: [1, -8, 0] },
  ];
  const inner = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  // This pass only needs the saved scalar values. We build J separately for comparison.
  function linearize(x, y, v, u) {
    const { a, b } = evaluate(x, y);
    const da = y * v[0] + x * v[1],
      db = v[0] + v[1];
    const ga = b * u[0] + u[1],
      gb = a * u[0] + u[2];
    const jv = [b * da + a * db, da, db],
      jtu = [y * ga + gb, x * ga + gb];
    return { jv, jtu, left: inner(u, jv), right: inner(v, jtu) };
  }
  function jacobian(x, y) {
    const { a, b } = evaluate(x, y);
    return [
      [b * y + a, b * x + a],
      [y, x],
      [1, 1],
    ];
  }
  const tuple = (a) => "(" + a.map(fmt).join(", ") + ")";
  const equation = (f, g) =>
    f
      .map((z, i) => (i ? (z < 0 ? " − " : " + ") : z < 0 ? "−" : "") + Math.abs(z) + "×" + factor(g[i]))
      .join("") +
    " = " +
    fmt(inner(f, g));
  function products(n, mode, w, tr) {
    const { v, u } = seeds[mode],
      J = jacobian(2, 3);
    const { jv, jtu, left, right } = linearize(2, 3, v, u);
    const row = n >= 1 && n <= 3 ? n - 1 : -1,
      col = n === 4 || n === 5 ? n - 4 : -1,
      end = n === 6;
    const W = Math.min(w * 0.16, 86),
      x = [0.409 * w, 0.591 * w],
      y = [101, 146, 191],
      sx = 0.112 * w,
      rx = 0.888 * w;
    const labels = ["L", "a", "b"],
      results = jv.map((v, i) => (n > i ? v : null)),
      back = jtu.map((v, i) => (n > i + 3 ? v : null));
    let d = "";
    function cell(cx, cy, val, c, lit) {
      d +=
        box(cx - W / 2, cy - 15, W, 30, c, val == null ? 0.035 : lit ? 0.16 : 0.055, lit ? c : edge, 6) +
        text(cx, cy + 4, fmt(val), c, lit);
    }
    if (row >= 0) {
      const l = x[0] - W / 2 - 4,
        r = rx + W / 2 + 4;
      d +=
        box(l, y[row] - 19, r - l, 38, teal, 0.07) +
        path(`M ${x[1] + W / 2} ${y[row]} L ${w * 0.69} ${y[row]}`, teal, 2.3, 1, "4 8", true);
    }
    if (col >= 0) {
      d +=
        box(x[col] - W / 2 - 4, y[0] - 19, W + 8, 185, violet, 0.07) +
        path(`M ${x[col]} ${y[2] + 15} L ${x[col]} 216`, violet, 2.3, 1, "4 8", true);
    }
    d +=
      text(sx, 48, "v  →", teal, true) +
      text(sx, 77, "u", violet, true) +
      text(rx, 77, "Jv", teal, true) +
      text(w / 2, 77, "J", ink, true) +
      text(sx, 253, "Jᵀu", violet, true);
    x.forEach((cx, j) => {
      d += text(cx, 17, j ? "y" : "x", ink, true);
      cell(cx, 44, v[j], teal, row >= 0 || end);
      cell(cx, 249, back[j], violet, col === j || end);
    });
    y.forEach((cy, i) => {
      d += text(w * 0.259, cy + 4, labels[i], ink, true);
      cell(sx, cy, u[i], violet, col >= 0 || end);
      cell(rx, cy, results[i], teal, row === i || end);
      d += text(w * 0.738, cy + 4, "→", row === i || end ? teal : ink, row === i);
      J[i].forEach((z, j) =>
        cell(x[j], cy, z, row === i ? teal : col === j ? violet : ink, row === i || col === j)
      );
    });
    x.forEach((cx, j) => (d += text(cx, 229, "↓", col === j || end ? violet : ink, col === j)));
    const formula =
      row >= 0
        ? equation(J[row], v)
        : col >= 0
          ? equation(
              J.map((r) => r[col]),
              u
            )
          : end
            ? `uᵀ(Jv) = ${fmt(left)} = vᵀ(Jᵀu)`
            : tr("行对应输出，列对应输入", "Outputs in rows, inputs in columns");
    const c = row >= 0 ? teal : col >= 0 ? violet : ink;
    d += box(6, 276, w - 12, 31, c, 0.065) + text(w / 2, 296, formula, c, true);
    const summary = `v = ${tuple(v)}, u = ${tuple(u)}. J = ${J.map(tuple).join(", ")}. ${formula}`;
    const caption =
      row >= 0
        ? tr(
            "第 " + (row + 1) + " 行与 v 点乘，得到 " + labels[row] + " 的变化率。",
            "Row " + (row + 1) + " dotted with v gives the rate of change of " + labels[row] + "."
          )
        : col >= 0
          ? tr(
              "第 " + (col + 1) + " 列与 u 点乘，得到加权总分对 " + (col ? "y" : "x") + " 的偏导。",
              "Column " +
                (col + 1) +
                " dotted with u gives the partial derivative of the weighted score with respect to " +
                (col ? "y" : "x") +
                "."
            )
          : end
            ? tr(
                "从输出或输入一侧算，同一个方向导数。",
                "The same directional derivative, calculated from either side."
              )
            : tr(
                "上方 v 指定输入怎么动，左侧 u 指定各输出的权重。",
                "The top vector v sets input rates. The left vector u weights the outputs."
              );
    return (
      key([
        [teal, tr("按行算 Jv", "Rows → Jv")],
        [violet, tr("按列算 Jᵀu", "Columns → Jᵀu")],
      ]) +
      svg(w, 316, summary, d) +
      readings([
        ["Jv", tuple(results), teal],
        ["Jᵀu", tuple(back), violet],
      ]) +
      note(
        (end
          ? `uᵀ(Jv) = ${equation(u, jv)}. vᵀ(Jᵀu) = ${equation(v, jtu)}. `
          : `v = ${tuple(v)}, u = ${tuple(u)}. `) +
          caption +
          (row >= 0 || col >= 0 ? " " + formula + "." : "")
      )
    );
  }

  const power = (n) => "10" + Array.from(String(n), (c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c])).join("");
  const compact = (x) =>
    x === 0 ? "0" : Math.abs(x) < 0.001 ? x.toExponential(1).replace("e-", "e−") : fmt(+x.toPrecision(6));
  function difference(n, mode) {
    const h = 10 ** -n;
    const f = (t) => {
      if (!mode) return evaluate(2 + t, 3 + t).L;
      const pos = Math.max(0, t),
        neg = Math.max(0, -t);
      return mode === 1 ? pos - neg : pos + neg;
    };
    const minus = f(-h),
      plus = f(h),
      zero = f(0);
    const left = (zero - minus) / h,
      right = (plus - zero) / h,
      center = (plus - minus) / (2 * h);
    // The local rule returns zero at a ReLU kink. The inner minus sign
    // contributes a factor of -1 on the second branch in both programs.
    const slope = (t) => (t > 0 ? 1 : 0);
    const ad = mode
      ? slope(0) + (mode === 1 ? -1 : 1) * slope(-0) * -1
      : inner([1, 1], linearize(2, 3, [1, 1], [1, 0, 0]).jtu);
    return { h, minus, plus, left, right, center, ad, error: Math.abs(center - ad) };
  }
  function errorPlot(n, w, tr) {
    const x = (k) => 54 + ((w - 72) * k) / 17;
    const byLog = (l) => 38 + (2 - l) * 13;
    const errorY = (e) => byLog(Math.max(-11, Math.log10(e)));
    const coords = Array.from({ length: 18 }, (_, k) => [x(k), errorY(difference(k, 0).error)]);
    const track = coords.map(([X, Y], i) => (i ? "L " : "M ") + X + " " + Y);
    let d = text(w / 2, 18, tr("绝对误差 · 对数刻度", "Absolute error · log scale"), ink, true);
    for (const t of [2, -1, -4, -7, -10]) {
      d += text(47, byLog(t) + 4, power(t), ink, false, "end") + line(53, byLog(t), w - 11, byLog(t), edge);
    }
    for (const k of [0, 4, 8, 12, 17]) {
      d += text(x(k), 226, k, ink, false) + line(x(k), 208, x(k), 213, ink);
    }
    const cut = (11 + Math.log10(2)) / 2;
    d +=
      line(x(0), byLog(Math.log10(2)), x(cut), byLog(-11), amber, "5 4", 1, 3.5) +
      path(track.join(" "), teal, 2, 0.32) +
      line(x(n), 29, x(n), 207, violet, "2 4", 0.95, 1.7) +
      text(w / 2, 247, tr("指数 n 越大，步长越小 →", "Larger n, smaller h →"));
    if (n) d += path(track.slice(0, n + 1).join(" "), teal, 2);
    for (const [i, [X, Y]] of coords.entries())
      d += dot(X, Y, i === n ? violet : teal, i === n ? 5.7 : 2.8, i > n);
    return d;
  }
  function reluPlot(n, mode, w, tr) {
    const cx = w / 2,
      cy = 115,
      dx = Math.min(w * 0.35, 147),
      dy = 65;
    const a = mode === 1 ? 1 : -1;
    let d =
      text(cx, 16, (mode === 1 ? "R(t) − R(−t)" : "R(t) + R(−t)") + " · h = " + power(-n), ink, true) +
      line(cx, 31, cx, 199, edge, "", 1, 2) +
      line(cx - dx, cy, cx - dx, cy + a * dy, edge, "3 5") +
      line(cx + dx, cy, cx + dx, cy - dy, edge, "3 5") +
      line(cx - dx - 20, cy, cx + dx + 20, cy, red, "6 4", 0.88, 2) +
      text(cx - dx, cy + (mode === 1 ? -10 : 19), "−h") +
      text(cx + dx, cy + 19, "+h") +
      text(cx + 11, cy + 17, "0") +
      text(cx - dx, cy + a * (dy + 17), a > 0 ? "−h" : "+h", teal, true) +
      text(cx + dx, cy - dy - 14, "+h", teal, true) +
      path(`M ${cx - dx} ${cy + a * dy} L ${cx} ${cy} L ${cx + dx} ${cy - dy}`, teal, 2.8) +
      dot(cx - dx, cy + a * dy, teal) +
      dot(cx + dx, cy - dy, teal) +
      dot(cx, cy, red, 4.3) +
      text(cx, 221, tr("横轴 t，纵轴 g(t)", "Horizontal t, vertical g(t)")) +
      text(cx, 241, tr("放大倍数", "Zoom") + " × " + power(n), violet, true);
    return d;
  }
  function check(n, mode, w, tr) {
    const { h, minus, plus, left, right, center, ad, error } = difference(n, mode);
    const heading = mode
      ? [
          [teal, tr("函数 g", "Function g")],
          [red, tr("AD 给的斜率", "AD slope")],
        ]
      : [
          [teal, tr("实测", "Measured")],
          [amber, tr("理论 2h²", "Exact 2h²")],
          [violet, tr("当前", "Selected")],
        ];
    const minusText = mode ? (mode === 1 ? "−" : "") + power(-n) : fmt(minus),
      plusText = mode ? power(-n) : fmt(plus);
    const d =
      (mode ? reluPlot(n, mode, w, tr) : errorPlot(n, w, tr)) +
      box(6, 259, w - 12, 55, teal, 0.055) +
      text(15, 279, "g(−h)", ink, true, "start") +
      text(w - 15, 279, minusText, teal, true, "end") +
      text(15, 302, "g(+h)", ink, true, "start") +
      text(w - 15, 302, plusText, teal, true, "end");
    const values = mode
      ? [
          [tr("左斜率", "Left"), fmt(left)],
          [tr("中心差分", "Centered"), fmt(center), teal],
          [tr("右斜率", "Right"), fmt(right)],
          ["AD", fmt(ad), red],
        ]
      : [
          ["AD", fmt(ad), violet],
          [
            tr("中心差分", "Centered"),
            (+center.toPrecision(6) === center ? "" : "≈") + compact(center),
            teal,
          ],
          [tr("绝对误差", "Abs. error"), compact(error), teal],
        ];
    let caption;
    if (mode === 1)
      caption = tr(
        "左右斜率都是 1，函数就是 t。两个 ReLU 在零点各传回 0，AD 得 0。",
        "Both slopes are 1 and g(t) = t. Each ReLU sends back 0 at zero, so AD gives 0."
      );
    else if (mode === 2)
      caption = tr(
        "左右斜率一负一正，没有导数。中心差分与 AD 都给 0。",
        "The left and right slopes disagree. The derivative does not exist even though the centered difference and AD both give 0."
      );
    else if (minus === plus)
      caption = tr(
        "两次扰动在输入端就被舍入掉。两次都算出 30，差分为 0。",
        "Rounding erased both input perturbations. Both evaluations return 30, so the difference is zero."
      );
    else if (n <= 4)
      caption =
        tr(
          "缩小步长能压低三次项造成的误差。此处理论误差为 ",
          "Smaller steps reduce the cubic term’s contribution. The exact arithmetic error here is "
        ) +
        compact(2 * h * h) +
        ".";
    else
      caption =
        tr(
          "两个很接近的数相减，舍入影响被小分母放大。中心差分的更多位数为 ",
          "Subtracting nearly equal values and dividing by tiny 2h exposes rounding. More digits of the centered estimate give "
        ) +
        fmt(+center.toPrecision(13)) +
        ".";
    const desc =
      `h = ${power(-n)}, g(−h) = ${minusText}, g(+h) = ${plusText}. ` +
      values.map(([k, v]) => k + (v.startsWith("≈") ? " " : " = ") + v).join(". ");
    return key(heading) + svg(w, 322, desc, d) + readings(values) + note(caption);
  }
  if (typeof module !== "undefined")
    module.exports = { trace, evaluate, linearize, jacobian, seeds, difference, fork, products, check };
  if (typeof document === "undefined") return;

  function mount(root) {
    const tr = (cn, en) => (document.documentElement.lang.startsWith("zh") ? cn : en);
    const scene = root.dataset.autodiff;

    const step = { label: tr("步骤", "Step"), show: (i) => String(i), read: (i) => tr("步骤 ", "Step ") + i };
    const settings = {
      fork: {
        ...step,
        title: tr("顺着求值，倒着收梯度", "Values down, gradients up"),
        modeName: tr("输入 (x, y) 与覆盖错例", "Inputs (x, y) and overwrite bug"),
        max: 7,
        render: fork,
        stops: [0, 1, 2, 3, 4, 5, 6, 7],
        options: ["(2, 3)", "(−1, 2)", "(2, −2)", tr("错例 · 覆盖", "Bug · overwrite")],
      },
      products: {
        ...step,
        title: tr("两种读法，同一张表", "One matrix, two products"),
        modeName: tr("输入方向和输出权重", "Input direction and output weights"),
        max: 6,
        render: products,
        stops: [0, 1, 2, 3, 4, 5, 6],
        options: [
          tr("一增一减", "Opposite"),
          tr("只动 x", "Only x"),
          tr("一起增加", "Both up"),
          tr("相消", "Cancel"),
        ],
      },
      check: {
        title: tr("步长越小越准吗？", "Are smaller steps better?"),
        label: tr("步长指数 n", "Step exponent n"),
        modeName: tr("被检查的函数", "Function to check"),
        max: 17,
        render: check,
        stops: [0, 1, 5, 8, 14, 17],
        options: [tr("三次函数", "Cubic"), "R(t) − R(−t)", "R(t) + R(−t)"],
        show: (i) => "n=" + i,
        read: (i) => "h = " + power(-i),
      },
    };
    if (!Object.hasOwn(settings, scene)) return () => {};
    const { title, label, modeName, max, render, stops, show, read, options } = settings[scene];
    const panel = document.createElement("section");
    panel.className = "autodiff-panel";
    panel.setAttribute("aria-label", title);
    panel.innerHTML = `<div class="autodiff-head"><strong>${title}</strong><button class="autodiff-expand" type="button"></button></div>
  <div class="autodiff-run"><button class="autodiff-play" type="button"></button>
  <label><b></b><input type="range" min="0" max="${max}" step="1" aria-label="${label}"></label></div>
  <div class="autodiff-options" role="group" aria-label="${modeName}">${options.map((name, i) => `<button type="button" data-mode="${i}">${name}</button>`).join("")}</div>
  <div class="autodiff-art"></div>
  <span class="autodiff-announce" role="status" aria-live="polite" aria-atomic="true"></span>
  <div class="autodiff-keys" role="group" aria-label="${label}">${stops.map((i) => `<button type="button" data-n="${i}" aria-label="${label} ${i}">${show(i)}</button>`).join("")}</div>
  <div class="autodiff-keys">
    <button type="button" data-by="-1">${tr("上一步", "Back")}</button>
    <button type="button" data-by="1">${tr("下一步", "Next")}</button>
    <button type="button" class="autodiff-replay">${tr("重播", "Replay")}</button>
    <button type="button" class="autodiff-reset">${tr("复位", "Reset")}</button>
  </div>`;
    const modal = document.createElement("dialog");
    modal.className = "autodiff-modal";
    modal.setAttribute("aria-label", title);
    root.replaceChildren(panel, modal);
    const one = (sel) => panel.querySelector(sel),
      all = (sel) => [...panel.querySelectorAll(sel)];
    const art = one(".autodiff-art"),
      slider = one("input"),
      play = one(".autodiff-play"),
      expand = one(".autodiff-expand");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let n = 0,
      mode = 0,
      width = 0,
      playing = !reduced.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer = null;
    const plotWidth = () => Math.max(240, Math.min(760, art.clientWidth));
    function draw() {
      width = plotWidth();
      one(".autodiff-run b").textContent = read(n);
      slider.value = n;
      all("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.mode === mode)));
      all("[data-n]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
      all("[data-by]").forEach(
        (b) => (b.disabled = n + Number(b.dataset.by) < 0 || n + Number(b.dataset.by) > max)
      );
      art.innerHTML = render(n, mode, width, tr);
      const values = all(".autodiff-values div").map(
        (d) => d.firstElementChild.textContent + " " + d.lastElementChild.textContent
      );
      const status = [
        scene === "check" ? "n = " + n + ", h = 10^" + -n : read(n),
        options[mode],
        ...values,
        one(".autodiff-caption").textContent,
      ].join(". ");
      slider.setAttribute("aria-valuetext", status);
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      expand.textContent = modal.open ? tr("收起", "Close") : tr("放大", "Enlarge");
      const active = playing && (visible || modal.open) && !document.hidden && root.isConnected;
      panel.classList.toggle("autodiff-running", active);
      if (!active) return;
      const delay =
        n === max
          ? 4500
          : scene === "fork"
            ? 2700
            : scene === "products"
              ? 2850
              : stops.includes(n)
                ? 2100
                : 520;
      timer = setTimeout(() => {
        n = n === max ? 0 : n + 1;
        draw();
        sync();
      }, delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    const manually = (fn) => () => {
      pause();
      fn();
      draw();
      if (document.activeElement !== slider)
        one(".autodiff-announce").textContent = slider.getAttribute("aria-valuetext");
    };
    slider.onpointerdown = pause;
    slider.onfocus = pause;
    slider.oninput = manually(() => (n = +slider.value));
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    all("[data-mode]").forEach((b) => (b.onclick = manually(() => (mode = +b.dataset.mode))));
    all("[data-n]").forEach((b) => (b.onclick = manually(() => (n = +b.dataset.n))));
    all("[data-by]").forEach(
      (b) => (b.onclick = manually(() => (n = Math.max(0, Math.min(max, n + Number(b.dataset.by))))))
    );
    one(".autodiff-reset").onclick = manually(() => {
      n = mode = 0;
    });
    one(".autodiff-replay").onclick = () => {
      n = 0;
      playing = true;
      draw();
      sync();
    };
    expand.onclick = () => {
      if (modal.open) {
        modal.close();
        return;
      }
      root.style.minHeight = root.offsetHeight + "px";
      modal.append(panel);
      modal.showModal();
      draw();
      sync();
      expand.focus({ preventScroll: true });
    };
    modal.onclose = () => {
      root.prepend(panel);
      root.style.minHeight = "";
      draw();
      sync();
      expand.focus({ preventScroll: true });
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.close();
    };
    const viewport = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      sync();
    });
    const size = new ResizeObserver(() => {
      if (plotWidth() !== width) draw();
    });
    draw();
    sync();
    viewport.observe(root);
    size.observe(art);
    globalThis.EasyScenes?.register(root, {
      read: () => [n, mode],
      valid: ([x, m]) => x >= 0 && x <= max && m >= 0 && m < options.length,
      restore: (values) => manually(() => { [n, mode] = values; })(),
    });
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    return () => {
      pause();
      if (modal.open) modal.close();
      viewport.disconnect();
      size.disconnect();
      reduced.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let clean = [];
  function init() {
    clean.forEach((stop) => stop());
    clean = [...document.querySelectorAll("[data-autodiff]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
