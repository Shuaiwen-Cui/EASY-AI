(function () {
  "use strict";
  // t is dimensionless. Trigonometric functions use radians throughout.
  const PI = Math.PI,
    C = Math.cos,
    S = Math.sin;
  const kinds = ["spring", "fit", "grid"],
    end = { spring: 128, fit: 12, grid: 64 };
  const observed = [0.2, 0, -0.2],
    laws = [0, 0.4],
    penalties = [0, 1, 3];
  const frequency = [2, 4],
    strength = [0.2, 0.05, 0];
  // Integers in units of pi/64. The third set adds a single off-grid test
  // to the second. None of these changes the curve under examination.
  const nodes = [
    [0, 32, 64],
    [0, 16, 32, 48, 64],
    [0, 8, 16, 32, 48, 64],
    [0, 8, 16, 24, 32, 40, 48, 56, 64],
  ];
  const initial = (kind) =>
    ({
      spring: { tick: 0, model: 1, launch: 0 },
      fit: { tick: 0, measurement: 0, law: 0, penalty: 1 },
      grid: { tick: 16, mesh: 0, freq: 0, amp: 0 },
    })[kind];
  function oscillator(t, model, launch = 0) {
    const base = C(t),
      x = base + launch * S(t),
      vx = -S(t) + launch * base;
    const [u, v, acc] = [
      [base, -S(t), -base],
      [base + 0.5 * S(t), -S(t) + 0.5 * base, -base - 0.5 * S(t)],
      [0, 0, 0],
      [C(2 * t), -2 * S(2 * t), -4 * C(2 * t)],
    ][model];
    return { x, vx, u, v, acc, expected: -u, r: acc + u, error: u - x };
  }
  // u_a = a+(1-a)cos t. All candidates satisfy the initial conditions.
  function trajectory(t, a) {
    const x = C(t),
      u = a + (1 - a) * x,
      v = -(1 - a) * S(t),
      acc = -(1 - a) * x;
    return { x, u, v, acc };
  }
  function training({ tick, measurement, law, penalty }) {
    const y = observed[measurement],
      b = laws[law],
      lambda = penalties[penalty];
    const loss = (a) => 0.5 * ((a - y) ** 2 + lambda * (a - b) ** 2);
    const best = (y + lambda * b) / (1 + lambda),
      eta = 0.25;
    const path = [];
    let a = 0.4;
    for (let i = 0; i <= tick; i++) {
      const datum = a - y,
        physics = a - b,
        grad = datum + lambda * physics;
      const next = a - eta * grad;
      path.push({ a, datum, physics, grad, next, L: loss(a) });
      a = next;
    }
    const now = path.at(-1);
    const hidden = trajectory(PI, now.a),
      quarter = trajectory(PI / 2, now.a);
    return {
      y,
      b,
      lambda,
      loss,
      best,
      eta,
      path,
      ...now,
      hidden: hidden.u,
      error: hidden.u - hidden.x,
      dv: quarter.v + 1,
    };
  }
  function disturbance(t, m, A) {
    const s = S(m * t),
      c = C(m * t);
    const dx = A * s ** 4;
    const dv = 4 * A * m * s ** 3 * c;
    const da = 4 * A * m * m * (3 * s * s * c * c - s ** 4);
    return { u: C(t) + dx, v: -S(t) + dv, dx, dv, da, r: dx + da };
  }
  const time = (k) => (k * PI) / 64;
  function probe({ tick, mesh, freq, amp }) {
    const m = frequency[freq],
      A = strength[amp];
    const samples = nodes[mesh].map((k) => ({ k, ...disturbance(time(k), m, A) }));
    const peak = Math.max(...samples.map((p) => Math.abs(p.r)));
    const mse = samples.reduce((z, p) => z + p.r ** 2, 0) / samples.length;
    return {
      m,
      A,
      samples,
      peak,
      mse,
      sampled: nodes[mesh].includes(tick),
      ...disturbance(time(tick), m, A),
    };
  }
  const fmt = (x, n = 4) => String(+x.toFixed(Math.abs(x) >= 10 ? Math.min(3, n) : n)).replace("-", "−");
  function angle(k) {
    if (!k) return "0";
    let d = 64;
    while (k % 2 === 0 && d > 1) {
      k /= 2;
      d /= 2;
    }
    return (k === 1 ? "" : k) + "π" + (d === 1 ? "" : "/" + d);
  }
  const teal = "var(--phy-teal)",
    violet = "var(--phy-ink)",
    orange = "var(--phy-orange)",
    faint = "var(--phy-line)",
    ink = "currentColor",
    bg = "var(--md-default-bg-color)";
  const num = (x) => +x.toFixed(3);
  const svg = (h, label, content, cls = "") =>
    `<svg class="phy-svg ${cls}" viewBox="0 0 276 ${h}" role="img" aria-label="${label}" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  const txt = (x, y, label, color = ink, anchor = "middle") =>
    `<text x="${num(x)}" y="${num(y)}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
  const line = (x, y, X, Y, c = faint, dash = "", width = 1.15) =>
    `<line x1="${num(x)}" y1="${num(y)}" x2="${num(X)}" y2="${num(Y)}" stroke="${c}" stroke-width="${width}"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`;
  const dot = (x, y, c, r = 3.4, open = false) =>
    `<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${open ? bg : c}" stroke="${open ? c : bg}" stroke-width="${open ? 1.8 : 1.15}"/>`;
  const coords = (X, Y) => num(X) + "," + num(Y);
  const curve = (f, count, c, dash = "", width = 2.2) => {
    const points = Array.from({ length: count + 1 }, (_, i) => coords(...f(i / count))).join(" ");
    return `<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${width}"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`;
  };
  const values = (pairs, cls = "") =>
    `<div class="phy-stats ${cls}">${pairs.map(([label, v, color = ink]) => `<div><span>${label}</span><strong style="color:${color}">${v}</strong></div>`).join("")}</div>`;
  const read = (pairs) => pairs.map(([key, v]) => key + " " + v).join(" · ");
  const legend = (entries) =>
    `<div class="phy-key">${entries.map(([s, c]) => `<span style="color:${c}">${s}</span>`).join("")}</div>`;
  const tag = (label, detail) => `<div class="phy-summary"><b>${label}</b><span>${detail}</span></div>`;

  // The rail and time graph use the same displacement values. The coils
  // change pitch with displacement, while wheel and cart dimensions stay fixed.
  function rail(x, u, vx, vu, label) {
    const X = (value) => 151 + 68 * value;
    let g = line(151, 5, 151, 109, faint, "3 3", 1.7);
    for (const n of [-1, 0, 1]) g += line(X(n), 101, X(n), 108, ink) + txt(X(n), 123, fmt(n));
    for (const [i, v] of [x, u].entries()) {
      const c = i ? violet : teal,
        y = i ? 81 : 28,
        xc = X(v),
        terminal = xc - 14;
      const spring = curve(
        (z) => [36 + (terminal - 40) * z - 1.65 * S(14 * PI * z), y + 8 * S(14 * PI * z)],
        126,
        c,
        "",
        1.9
      );
      g += line(24, y + 15, 263, y + 15, faint, "", 2) + line(24, y - 13, 24, y + 15, ink, "", 2);
      g += txt(10, y + 4, i ? "u" : "x", c);
      for (const j of [-8, -1, 6, 13]) g += line(19, y + j, 24, y + j - 4, ink);
      g += line(24, y, 36, y, c, "", 1.8) + spring + line(terminal - 4, y, terminal, y, c, "", 1.8);
      g += `<rect x="${num(terminal)}" y="${y - 10}" width="28" height="19" rx="5" fill="${c}" fill-opacity=".14" stroke="${c}" stroke-width="2"/>`;
      g += dot(xc - 8, y + 12, c, 3, true) + dot(xc + 8, y + 12, c, 3, true);
      g += line(xc, y - 6, xc, y + 5, c, "", 2.1);
      // Arrow endpoints share a 22 px per velocity unit scale.
      const vel = i ? vu : vx,
        py = y - 18,
        tail = xc,
        tip = xc + 22 * vel;
      g += dot(tail, py, c, 2.35);
      if (Math.abs(vel) > 1e-9) {
        const head = Math.min(4, Math.abs(tip - tail) * 0.46);
        g += line(tail, py, tip, py, c, "", 2);
        for (const side of [-1, 1])
          g += line(tip, py, tip - Math.sign(vel) * head, py + side * head * 0.8, c, "", 1.8);
      }
    }
    return svg(130, label, g, "phy-rail");
  }
  const screenX = (z) => 32 + 221 * z,
    screenY = (v) => 63 - 42 * v;
  function motionPlot(t, fn, label, fit = null, launch = 0) {
    const reference = (z) => C(z) + launch * S(z);
    const end = fit ? PI : 2 * PI,
      X = (value) => screenX(value / end),
      Y = fit ? (v) => 61 - 36 * v : screenY;
    let g = "";
    if (fit)
      g += `<rect x="${X(PI / 2)}" y="9" width="110.5" height="108" fill="${violet}" fill-opacity=".065"/>`;
    for (const y of [-1, 0, 1]) g += line(29, Y(y), 257, Y(y)) + txt(20, Y(y) + 4, fmt(y), ink, "end");
    for (let i = 0; i <= 4; i++) {
      const x = screenX(i / 4);
      g += line(x, 9, x, 117, faint, "3 3") + txt(x, 134, angle(i * (fit ? 16 : 32)));
    }
    g += curve((z) => [screenX(z), Y(fn(z * end))], 144, violet);
    g += curve((z) => [screenX(z), Y(reference(z * end))], 144, teal, "4 4", 2);
    const cx = X(t),
      cy = Y(fn(t)),
      truth = Y(reference(t));
    if (fit) {
      const mx = X(PI / 2),
        my = Y(fit.y);
      g += line(mx, my, mx, Y(fit.a), orange, "", 2.8);
      g += dot(mx, Y(fit.a), violet, 3.6);
      g += `<rect x="${mx - 3.5}" y="${num(my - 3.5)}" width="7" height="7" transform="rotate(45 ${mx} ${num(my)})" fill="${orange}" stroke="${bg}" stroke-width="1.3"/>`;
      g += line(cx, cy, cx, truth, orange, "", 3.4);
    } else g += line(cx, 7, cx, 118, ink, "3 3");
    g += dot(cx, truth, teal, 5.5, true) + dot(cx, cy, violet, 3.7);
    return svg(142, label, g, fit ? "" : "phy-probe");
  }
  function spring(s, t) {
    const at = time(s.tick),
      launch = s.launch || 0,
      state = oscillator(at, s.model, launch);
    const { x, vx, u, v, acc, expected, r, error } = state,
      start = oscillator(0, s.model);
    const eq = ["u = cos t", "u = cos t + 0.5 sin t", "u = 0", "u = cos(2t)"][s.model];
    const begin = "u(0) = " + fmt(start.u) + " · u′(0) = " + fmt(start.v);
    const pairs = [
      [t("真位置 x", "True x"), fmt(x), teal],
      [t("预测 u", "Model u"), fmt(u), violet],
      [t("速度 u′", "Velocity u′"), fmt(v)],
      [t("算出 u″", "Model u″"), fmt(acc)],
      [t("应有 −u", "Required −u"), fmt(expected)],
      [t("残差 r", "Residual r"), fmt(r), orange],
    ];
    const hints = t(
      [
        "初始位置与速度都对。两条曲线整段重合。",
        "起点相同，紫车多了一点初速度。它也始终服从方程。",
        "停在原点也符合方程。松手时的初始位置却错了。",
        "初值都对，紫车振得太快。它经过原点时残差也会短暂为零。",
      ],
      [
        "Both initial values match. The two curves coincide throughout.",
        "Same start, extra initial velocity for purple. It still obeys the equation throughout.",
        "Staying at rest at zero satisfies the equation but misses the release position.",
        "Both initial values match, yet purple oscillates too fast. Its residual briefly vanishes at each zero crossing.",
      ]
    );
    if (launch) {
      hints[0] = t(
        "紫车仍按静止松手来预测。残差依旧为零，但它漏掉了青车的初速度。",
        "Purple still predicts release from rest. Its residual stays at zero, yet it misses the initial push."
      );
      hints[1] = t(
        "两辆车都从 1 出发，初速度都是 0.5。这次两条轨迹重合。",
        "Both start at 1 with velocity 0.5. This time their trajectories coincide."
      );
      hints[3] = t(
        "紫车既漏掉了初速度，也用了错误的频率。",
        "Purple misses the initial velocity and uses the wrong frequency."
      );
    }
    const actual = "x′(0) = " + fmt(launch),
      diff = "Δx = u − x = " + fmt(error);
    const status = eq + ". " + begin + ". " + actual + ". " + read(pairs) + ". " + diff;
    const art =
      tag(eq, begin) +
      legend([
        [t("┄ x 真值", "┄ x Reference"), teal],
        [t("━ u 预测", "━ u Model"), violet],
      ]) +
      `<div class="phy-duo">${rail(x, u, vx, v, t("上方真值，下方预测", "Reference above, model below") + ". " + read(pairs.slice(0, 2)) + " · x′ = " + fmt(vx) + " · u′ = " + fmt(v))}${motionPlot(at, (v) => oscillator(v, s.model).u, status, null, launch)}</div>` +
      values(pairs) +
      tag(actual, diff);
    return { art, note: hints[s.model], spoken: status };
  }

  function lossPlot(f, label) {
    const X = (a) => 38 + (a + 0.25) * 288;
    const limit = Math.ceil(20 * Math.max(f.loss(-0.25), f.loss(0.5))) / 20;
    const Y = (L) => 112 - (91 * L) / limit;
    let g = "";
    for (const y of [0, limit]) g += line(36, Y(y), 258, Y(y)) + txt(31, Y(y) + 4, fmt(y), ink, "end");
    for (const a of [-0.2, 0, 0.2, 0.4]) {
      g += line(X(a), 17, X(a), 115, faint, "3 3") + txt(X(a), 134, fmt(a));
    }
    g += txt(255, 134, "a", ink, "end");
    g += curve(
      (z) => {
        const a = -0.25 + 0.75 * z;
        return [X(a), Y(f.loss(a))];
      },
      96,
      violet
    );
    g += line(X(f.best), 12, X(f.best), 116, teal, "3 3", 1.7);
    g += dot(X(f.best), Y(f.loss(f.best)), teal, 6, true);
    g += `<g opacity=".55">${f.path
      .slice(0, -1)
      .map((p) => dot(X(p.a), Y(p.L), violet, 2.6))
      .join("")}</g>`;
    // Local tangent segment drawn in true plot coordinates.
    const segment = [-0.05, 0.05].map((d) => {
      const a = Math.max(-0.25, Math.min(0.5, f.a + d));
      return [X(a), Y(f.L + f.grad * (a - f.a))];
    });
    g += line(...segment[0], ...segment[1], orange, "", 2.6);
    g += dot(X(f.a), Y(f.L), violet, 4.5);
    return svg(142, label, g);
  }
  function fit(s, t) {
    const f = training(s);
    const pairs = [
      [t("参数 a", "Current a"), fmt(f.a), violet],
      [t("最优 a*", "Best a*"), fmt(f.best), teal],
      ["L(a)", fmt(f.L)],
      ["a − y", fmt(f.datum)],
      ["a − b", fmt(f.physics)],
      ["dL/da", fmt(f.grad), orange],
      ["u(π)", fmt(f.hidden), violet],
      ["Δx(π)", fmt(f.error)],
      ["Δv(π/2)", fmt(f.dv)],
    ];
    const formula =
      fmt(f.a) + " − 0.25 × " + (f.grad < 0 ? "(" + fmt(f.grad) + ")" : fmt(f.grad)) + " ≈ " + fmt(f.next);
    const status = read(pairs);
    const left = t("拟合轨迹 · 阴影留出", "Motion · holdout shaded");
    const right = t("损失 · 橙线是切线", "Loss · orange tangent");
    const art =
      legend([
        [t("┄ 真值", "┄ Truth"), teal],
        [t("━ 预测", "━ Model"), violet],
        [t("◆ 观测 y", "◆ Sample y"), orange],
      ]) +
      `<div class="phy-duo">
        <div class="phy-panel"><b>${left}</b>${motionPlot(PI, (v) => trajectory(v, f.a).u, left + ". " + read(pairs.slice(6)), f)}</div>
        <div class="phy-panel"><b>${right}</b>${lossPlot(f, right + ". " + read(pairs.slice(0, 6)))}</div>
      </div>` +
      values(pairs) +
      tag(t("下一步 a", "Next a"), formula);
    const note =
      f.lambda === 0
        ? t(
            "方程不参与更新。最优参数跟着那一次观测走。",
            "With no physics penalty, the optimum follows the single measurement."
          )
        : f.b
          ? t(
              "假设的平衡位置偏了 0.4。方程把参数往 0.4 拉，留出误差可能增大。",
              "The assumed equilibrium is off by 0.4. Pulling a toward 0.4 can hurt the held-out prediction."
            )
          : f.y === 0
            ? t(
                "观测与方程都指向 0。改动 λ 只改变靠近它的过程。",
                "The sample and equation both favor zero. Changing λ only alters the approach."
              )
            : t(
                "观测把 a 拉向 y，方程把它拉向 0。青圈是两股作用平衡的位置。",
                "The sample pulls a toward y and the equation toward zero. The teal ring marks their balance."
              );
    return { art, note, spoken: status + ". " + t("下一步", "Next") + " " + formula };
  }

  function checkPlot(s, z, residual, label) {
    // Keep the vertical scale fixed when changing the amplitude. Limits
    // cover the largest allowed amplitude at the chosen frequency.
    const X = (k) => 50 + (205 * k) / 64;
    const limit = residual ? 0.2 * (4 * z.m * z.m - 1) : 0.2;
    const Y = (v) => (residual ? 65 - (48 * v) / limit : 113 - (96 * v) / limit);
    const get = (o) => (residual ? o.r : o.dx),
      color = residual ? orange : violet;
    let g = "";
    for (const v of residual ? [-limit, 0, limit] : [0, 0.1, 0.2]) {
      g += line(X(0), Y(v), X(64), Y(v)) + txt(43, Y(v) + 4, fmt(v), ink, "end");
    }
    for (const k of [0, 16, 32, 48, 64]) g += txt(X(k), 135, angle(k));
    for (const p of z.samples) g += line(X(p.k), 10, X(p.k), 118, teal, "2 4", 1.35);
    g += curve((v) => [X(v * 64), Y(get(disturbance(v * PI, z.m, z.A)))], 256, color);
    for (const p of z.samples) g += dot(X(p.k), Y(get(p)), teal, 4.4, true);
    const cx = X(s.tick),
      cy = Y(get(z));
    g += line(cx, 7, cx, 120, ink, "4 3", 1.5) + dot(cx, cy, color, 3.5);
    return svg(143, label, g, "phy-probe");
  }
  function grid(s, t) {
    const z = probe(s);
    const probeTag = z.sampled ? t("探针在配点上", "On a sample") : t("探针在配点之间", "Between samples");
    const pairs = [
      ["Δx", fmt(z.dx), violet],
      ["Δv", fmt(z.dv)],
      ["r", fmt(z.r), orange],
    ];
    const scores = [
      [t("配点最大 |r|", "Sample max |r|"), fmt(z.peak), teal],
      [t("配点平均 r²", "Sample mean r²"), fmt(z.mse), teal],
    ];
    const upper = t("位置误差 Δx", "Position error Δx"),
      lower = t("方程残差 r", "Equation residual r");
    const label = z.samples.map((p) => angle(p.k) + " → " + fmt(p.r)).join(", ");
    const art =
      legend([
        [t("○ 配点", "○ Checked"), teal],
        [t("┊ 当前探针", "┊ Probe"), ink],
      ]) +
      `<div class="phy-duo">
      <div class="phy-panel"><b>${upper}</b>${checkPlot(s, z, false, upper + " · " + fmt(z.dx))}</div>
      <div class="phy-panel"><b>${lower}</b>${checkPlot(s, z, true, lower + " · " + label)}</div>
      </div>` +
      values(scores, "phy-double") +
      tag(probeTag, "t = " + angle(s.tick)) +
      values(pairs);
    const note =
      z.A === 0
        ? t(
            "扰动关掉了。参考轨迹在整段上都满足方程。",
            "The perturbation is off. The reference solves the equation everywhere."
          )
        : z.peak < 1e-10
          ? t(
              "所有青圈都在零线上。移动探针，看看两点之间。",
              "All teal rings lie on zero. Move the probe between them."
            )
          : t(
              "有配点撞上了波峰或波谷。换网格只改变检查位置，不会重训曲线。",
              "A check detects the perturbation. Changing the grid tests the same curve without retraining it."
            );
    return { art, note, spoken: read(scores) + ". " + probeTag + ". " + read(pairs) };
  }
  const render = (kind, s, t) => ({ spring, fit, grid })[kind](s, t);

  function layout(kind, t) {
    const title = {
      spring: t("弹簧上的两辆车", "Two carts"),
      fit: t("更新一个参数", "One parameter"),
      grid: t("探查配点之间", "Between checks"),
    }[kind];
    const stepName = kind === "fit" ? t("更新次数", "Updates") : t("时间 t", "Time t");
    const button = (action, label, aria = "") =>
      `<button type="button" data-phy-action="${action}"${aria ? ' aria-label="' + aria + '"' : ""}>${label}</button>`;
    const options = (
      name,
      caption,
      labels,
      indices = null
    ) => `<div class="phy-options" role="group" aria-label="${caption}">
      <b>${caption}</b><div>${labels.map((v, i) => `<button type="button" data-phy-key="${name}" data-phy-value="${indices ? indices[i] : i}">${v}</button>`).join("")}</div></div>`;
    let controls;
    if (kind === "spring") {
      controls =
        options("launch", t("青车初速度", "Teal launch"), [0, 0.5], [0, 0.5]) +
        options(
          "model",
          t("紫车预测", "Purple model"),
          t(["松手", "轻推", "静止", "两倍频率"], ["Release", "Push", "At rest", "Double frequency"])
        );
    } else if (kind === "fit") {
      controls =
        options(
          "measurement",
          t("观测 y", "Sample y"),
          observed.map((n) => fmt(n))
        ) +
        options("law", t("方程右边 b", "Right side b"), laws) +
        options("penalty", t("物理权重 λ", "Penalty λ"), penalties);
    } else {
      controls =
        options(
          "mesh",
          t("配点", "Samples"),
          t(["3 点", "5 点", "5 点加 π/8", "9 点"], ["3", "5", "5 plus π/8", "9"])
        ) +
        options("freq", t("频率 m", "Frequency m"), frequency) +
        options("amp", t("幅度 A", "Amplitude A"), strength);
    }
    const marks = {
      spring: [0, 16, 32, 64, 96, 128],
      fit: [0, 1, 2, 4, 8, 12],
      grid: [0, 8, 16, 24, 32, 64],
    }[kind];
    const stops = options(
      "tick",
      kind === "fit" ? t("定格", "Step") : t("定格", "Jump"),
      kind === "fit" ? marks : marks.map(angle),
      marks
    );
    return `<div class="phy-head"><strong>${title}</strong><div>${button("play", "")}${button("reset", t("复位", "Reset"))}</div></div>
      <div class="phy-content">
        <div class="phy-settings">${controls}</div>
        <div class="phy-tools">
          ${button("prev", "−", t("上一步", "One step back"))}
          <label><span class="phy-readout"></span>
          <input type="range" min="0" max="${end[kind]}" step="1" aria-label="${stepName}"></label>
          ${button("next", "+", t("下一步", "One step forward"))}
        </div>
        ${stops}
        <div class="phy-art"></div><div class="phy-note"></div>
        <span class="phy-live" role="status" aria-live="polite" aria-atomic="true"></span>
      </div>`;
  }
  function mount(root) {
    const kind = root.dataset.physics;
    if (!kinds.includes(kind)) return () => {};
    const t = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind);
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused && root.dataset.autoplay !== "false";
    let visible = typeof IntersectionObserver === "undefined",
      timer;
    root.innerHTML = layout(kind, t);
    const q = (sel) => root.querySelector(sel),
      action = (key) => q('[data-phy-action="' + key + '"]');
    const choices = [...root.querySelectorAll("[data-phy-key]")],
      play = action("play"),
      input = q("input"),
      art = q(".phy-art"),
      note = q(".phy-note");
    function paint(announce = false) {
      const { tick } = state;
      input.value = tick;
      const timeLabel = kind === "fit" ? t("更新次数 ", "Updates ") + tick : "t = " + angle(tick);
      q(".phy-readout").textContent = timeLabel;
      input.setAttribute("aria-valuetext", timeLabel);
      action("prev").setAttribute("aria-disabled", String(tick === 0));
      action("next").setAttribute("aria-disabled", String(tick === end[kind]));
      choices.forEach((el) =>
        el.setAttribute("aria-pressed", String(state[el.dataset.phyKey] === +el.dataset.phyValue))
      );
      const view = render(kind, state, t);
      art.innerHTML = view.art;
      note.textContent = view.note;
      if (announce) q(".phy-live").textContent = timeLabel + ". " + view.spoken;
    }
    function sync() {
      clearInterval(timer);
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      if (!visible || !playing || document.hidden) return;
      const quiet = reduced.matches || kind === "fit";
      const interval = quiet ? 1850 : kind === "spring" ? 62 : 110;
      timer = setInterval(() => {
        const step = quiet && kind !== "fit" ? 8 : 1;
        state.tick = state.tick === end[kind] ? 0 : Math.min(end[kind], state.tick + step);
        paint();
      }, interval);
    }
    function pause() {
      playing = false;
      sync();
    }
    function update(key, value) {
      pause();
      state[key] = key === "tick" ? Math.min(end[kind], Math.max(0, value)) : value;
      paint(true);
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    action("reset").onclick = () => {
      pause();
      state = initial(kind);
      paint(true);
    };
    action("prev").onclick = () => update("tick", state.tick - 1);
    action("next").onclick = () => update("tick", state.tick + 1);
    input.onpointerdown = pause;
    input.oninput = () => update("tick", +input.value);
    if (kind !== "fit") {
      // Capture on the persistent wrapper. Repainting replaces the SVG.
      let drag = null;
      function scrub(event) {
        if (!drag || event.pointerId !== drag.id) return;
        const px = (276 * (event.clientX - drag.rect.left)) / drag.rect.width;
        const fraction = kind === "spring" ? (px - 32) / 221 : (px - 50) / 205;
        const tick = Math.round(end[kind] * Math.max(0, Math.min(1, fraction)));
        if (tick !== state.tick) update("tick", tick);
      }
      art.onpointerdown = (event) => {
        if (event.button !== 0 || event.isPrimary === false) return;
        const plot = event.target.closest("svg.phy-probe");
        if (!plot) return;
        pause();
        drag = { id: event.pointerId, rect: plot.getBoundingClientRect() };
        art.setPointerCapture(event.pointerId);
        scrub(event);
      };
      art.onpointermove = scrub;
      art.onpointerup =
        art.onpointercancel =
        art.onlostpointercapture =
          (event) => {
            if (drag && event.pointerId === drag.id) drag = null;
          };
    }
    choices.forEach((el) => (el.onclick = () => update(el.dataset.phyKey, +el.dataset.phyValue)));
    const focus = (e) => {
      if (e.target !== play && playing) pause();
    };
    root.addEventListener("focusin", focus);
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([event]) => {
            visible = event.isIntersecting;
            sync();
          });
    observer?.observe(root);
    paint();
    sync();
    // The launch speed uses half units. The other settings already use indices.
    const fields = Object.keys(initial(kind));
    const scale = key => key === "launch" ? 2 : 1;
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map(key => state[key] * scale(key)),
      valid: values => fields.every((key,i) => key === "tick"
        ? values[i] >= 0 && values[i] <= end[kind]
        : choices.some(el => el.dataset.phyKey === key && +el.dataset.phyValue * scale(key) === values[i])),
      restore: values => {
        pause();
        fields.forEach((key,i) => { state[key] = values[i] / scale(key); });
        paint(true);
      },
    });
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      root.removeEventListener("focusin", focus);
      reduced.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  if (typeof module !== "undefined") {
    module.exports = {
      initial,
      oscillator,
      trajectory,
      training,
      disturbance,
      probe,
      angle,
      render,
      layout,
      mount,
    };
    return;
  }
  let active = [];
  const start = () => {
    active.forEach((stop) => stop());
    active = [...document.querySelectorAll("[data-physics]")].map(mount);
  };
  if (typeof document$ !== "undefined") document$.subscribe(start);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
