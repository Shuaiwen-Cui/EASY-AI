// Scores for a finite vocabulary. The same probabilities drive all visible annotations.
(function () {
  "use strict";
  const truth = [0.5, 0.25, 0.25];
  const forecast = (q, drop = false) => (drop ? [q, 1 - q, 0] : [q, (1 - q) / 2, (1 - q) / 2]);
  const scale = (unit) => (unit === "nat" ? Math.LN2 : 1);
  const cost = (q, unit = "bit") => (q === 0 ? Infinity : q === 1 ? 0 : -Math.log2(q) * scale(unit));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  function stats(P, Q, unit = "bit") {
    if (
      P.length !== Q.length ||
      [P, Q].some(
        (row) => row.some((x) => !Number.isFinite(x) || x < 0 || x > 1) || Math.abs(sum(row) - 1) > 1e-12
      )
    ) {
      throw new RangeError("Expected probability distributions on the same finite set");
    }
    const terms = P.map((p, i) => {
      const q = Q[i],
        baseline = cost(p, unit),
        actual = cost(q, unit);
      // Skip absent events before multiplying. Both 0 * infinity and infinity - infinity are invalid.
      const entropy = p === 0 ? 0 : p * baseline;
      const cross = p === 0 ? 0 : p * actual;
      return { p, q, baseline, actual, entropy, cross, gap: cross - entropy };
    });
    return {
      terms,
      entropy: sum(terms.map((row) => row.entropy)),
      cross: sum(terms.map((row) => row.cross)),
      kl: sum(terms.map((row) => row.gap)),
    };
  }
  function softmax(z, T) {
    const m = Math.max(...z),
      ex = z.map((x) => Math.exp((x - m) / T)),
      total = sum(ex);
    return ex.map((x) => x / total);
  }
  const teacherLogits = [Math.log(4), Math.log(2), 0];
  const studentLogits = [Math.log(4), 0, Math.log(2)];
  function distill(T, match) {
    const P = softmax(teacherLogits, T),
      Q = softmax(match ? teacherLogits : studentLogits, T);
    const { entropy, cross, kl } = stats(P, Q, "nat");
    const gradient = Q.map((q, i) => (q - P[i]) / T);
    return { P, Q, gradient, entropy, cross, kl };
  }
  const purple = "var(--if-purple)",
    teal = "var(--if-teal)",
    amber = "var(--if-amber)",
    ink = "currentColor",
    paper = "var(--md-default-bg-color)",
    muted = "var(--md-default-fg-color--light)";
  const colors = [purple, teal, amber];
  const fmt = (x, k = 3) =>
    !Number.isFinite(x)
      ? "∞"
      : (x !== 0 && Math.abs(x) < 0.5 * 10 ** -k ? x.toExponential(1) : x.toFixed(k)).replaceAll("-", "−");
  const signed = (x) => (x > 0 ? "+" : "") + fmt(x);
  const pct = (p) => String(+(100 * p).toFixed(1)) + "%";
  const labels = (tr) => tr(["球", "鱼", "光"], ["Ball", "Fish", "Light"]);
  const label = (x, y, s, c = ink, align = "middle", bold = false) =>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${align}" font-weight="${bold ? 650 : 400}">${s}</text>`;
  const line = (x, y, X, Y, c = ink, dash = "", o = 1, r = 1) =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${r}" stroke-dasharray="${dash}" opacity="${o}"/>`;
  const rect = (x, y, w, h, c = purple, o = 1, r = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${o}" rx="${r}"/>`;
  const dot = (x, y, c, r = 5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="${paper}" stroke-width="1.4" fill="${c}"/>`;
  const poly = (pts, c, dash = "", r = 2.35) =>
    `<polyline points="${pts.map((p) => p.map((x) => +x.toFixed(3)).join(",")).join(" ")}" stroke="${c}" fill="none" stroke-dasharray="${dash}" stroke-width="${r}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const up = (x, y, c) =>
    poly(
      [
        [x - 4, y + 6],
        [x, y],
        [x + 4, y + 6],
      ],
      c
    );
  const svg = (w, height, alt, art) =>
    `<svg role="img" aria-label="${alt}" viewBox="0 0 ${w} ${height}">${art}</svg>`;
  const key = (items) =>
    '<div class="if-key">' +
    items.map(([swatch, title]) => `<span style="color:${swatch}">${title}</span>`).join("") +
    "</div>";
  const caption = (message) => `<p class="if-caption">${message}</p>`;
  const readings = (items) =>
    '<div class="if-values">' +
    items
      .map(
        ([title, value, color = ink]) =>
          `<div><span>${title}</span><strong style="color:${color}">${value}</strong></div>`
      )
      .join("") +
    "</div>";
  const prob = (k) => (k === 7 ? 0 : 2 ** -k);

  function surprise(k, unit, w, tr) {
    const q = prob(k),
      value = cost(q, unit);
    const area = Math.min(0.43 * w, 146),
      spacing = (area - 10) / 8;
    const left = area + 24,
      right = w - 14;
    const X = (p) => left + p * (right - left),
      Y = (b) => 159 - 22 * b;
    let g = label(area / 2 + 3, 18, tr("可能的位置", "Possible slots"), muted);
    const nx = 8 / 2 ** Math.ceil(k / 2),
      ny = 8 / 2 ** Math.floor(k / 2);
    const edge = spacing * 0.84,
      top = 28 + (136 - 8 * spacing) / 2;
    for (let i = 0; i < 64; i++) {
      const x = i % 8,
        y = Math.floor(i / 8),
        active = q > 0 && x < nx && y < ny;
      g += rect(
        8 + x * spacing,
        top + y * spacing,
        edge,
        edge,
        active ? purple : ink,
        active ? 0.94 : 0.1,
        2
      );
    }
    g += label(3 + area / 2, 185, `${64 * q} / 64`, purple, "middle", true);
    for (const i of [0, 2, 4, 6])
      g +=
        line(left, Y(i), right, Y(i), ink, "", 0.15) +
        label(left - 5, Y(i) + 4, unit === "bit" ? i : fmt(i * scale(unit), 1), muted, "end");
    for (const t of [0, 0.5, 1]) g += label(X(t), 178, t, muted);
    g += label(X(0.5), 194, "q", muted);
    g += label((left + right) / 2, 18, tr("代价", "Cost") + " · " + unit, muted);
    g += poly(
      Array.from({ length: 151 }, (_, i) => [X(2 ** (-i / 25)), Y(i / 25)]),
      purple
    );
    if (q === 0) {
      g +=
        line(X(0), Y(0), X(0), Y(6), amber, "3 3", 1, 2) +
        up(X(0), Y(6), amber) +
        label(X(0) + 14, Y(6) + 7, "∞", amber);
    } else {
      g += line(X(q), Y(0), X(q), Y(k), amber, "4 3", 1, 2) + dot(X(q), Y(k), amber, 5.5);
    }
    const desc =
      q === 0
        ? tr(
            "结果发生了，但预测给它零概率。代价没有有限上限。",
            "An observed event received zero probability. No finite cost covers it."
          )
        : tr(
            `允许的位置只剩 ${64 * q} 个。每减半一次，多付 ${fmt(scale(unit))} ${unit}。`,
            `${64 * q} of 64 slots remain. Each halving adds ${fmt(scale(unit))} ${unit}.`
          );
    return (
      svg(w, 199, desc, g) +
      readings([
        [tr("概率 q", "Probability q"), q ? (k ? "1/" + 2 ** k : "1") : "0", purple],
        [tr("减半次数", "Halvings"), q ? k : "—"],
        [tr("代价", "Cost") + " · " + unit, fmt(value), amber],
      ]) +
      caption(desc)
    );
  }

  function ledger(n, unit, w, tr) {
    const q = n / 100,
      Q = forecast(q),
      s = stats(truth, Q, unit);
    const names = labels(tr),
      S = scale(unit);
    const X = (p) => 30 + (w - 43) * p,
      Y = (x) => 231 - (21 * x) / S;
    let g = label(13, 15, "P", muted) + label(13, 33, "Q", muted);
    for (const y of [0, 2, 4, 6, 8])
      g +=
        line(X(0), Y(y * S), X(1), Y(y * S), ink, "", 0.14) +
        label(25, Y(y * S) + 4, unit === "bit" ? y : fmt(y * S, 1), muted, "end");
    let offset = 0;
    s.terms.forEach(({ p, q, baseline, actual, gap }, i) => {
      const l = X(offset),
        r = X(offset + p),
        x = (l + r) / 2;
      const base = Y(baseline),
        y = Y(Math.min(actual, baseline)),
        high = Y(Math.max(actual, baseline));
      const c = gap > 0 ? amber : gap < 0 ? teal : ink;
      g += label(x, 15, pct(p), ink, "middle", true) + label(x, 33, pct(q), purple, "middle", true);
      g += rect(l + 1, y, r - l - 2, Y(0) - y, purple, 0.32);
      if (Number.isFinite(actual)) {
        if (gap) g += rect(l + 1, high, r - l - 2, y - high, c, 0.52);
        g += line(l + 1, Y(actual), r - 1, Y(actual), purple, "", 1, 2.5);
      } else {
        g +=
          line(x, base, x, 78, amber, "4 3", 1, 2.6) +
          up(x, 78, amber) +
          label(x, 67, "∞", amber, "middle", true);
      }
      g += line(l, 51, l, Y(0), ink, "", 0.18) + line(l, base, r, base, ink, "4 3", 0.92, 1.75);
      g += label(x, 249, names[i], ink, "middle", true) + label(x, 268, signed(gap), c, "middle", true);
      offset += p;
    });
    g += line(X(1), 51, X(1), Y(0), ink, "", 0.18);
    const message = !Number.isFinite(s.kl)
      ? tr(
          "至少一种会发生的结果分到了零概率。橙色箭头表示无穷大。",
          "A possible outcome got zero probability. An orange arrow means infinity."
        )
      : q === 0.5
        ? tr(
            "每个预测都吻合。两条线重合，额外代价为零。",
            "Every prediction matches. The lines coincide and the extra cost vanishes."
          )
        : tr(
            "下方的数是各项加权差。橙色多付，青色少付。",
            "Signed values are weighted changes. Orange adds cost, teal saves it."
          );
    const alt = s.terms
      .map((x, i) => names[i] + " P " + pct(x.p) + ", Q " + pct(x.q) + ", Δ " + signed(x.gap))
      .join(". ");
    return (
      key([
        [ink, tr("┄ 真实代价", "┄ Cost under P")],
        [purple, tr("━ 预测代价", "━ Cost under Q")],
        [ink, unit],
      ]) +
      svg(w, 279, alt, g) +
      readings([
        [tr("熵 H(P)", "Entropy"), fmt(s.entropy)],
        [tr("多付 KL", "Extra KL"), fmt(s.kl), amber],
        [tr("交叉熵", "Cross-entropy"), fmt(s.cross), purple],
      ]) +
      caption(message)
    );
  }

  // Both axes scale together on a unit change. Cache the two fixed curves
  // at the current width and recompute only the moving points on each tick.
  const curves = new Map();
  function traces(w, drop, X) {
    const cached = curves.get(!!drop);
    if (cached?.width === w) return cached.svg;
    const forward = [],
      reverse = [];
    for (let i = 0; i <= 300; i++) {
      const p = i / 300,
        Q = forecast(p, drop);
      if (!drop && i > 0 && i < 300) forward.push([X(p), 245 - 46 * stats(truth, Q).kl]);
      reverse.push([X(p), 245 - 46 * stats(Q, truth).kl]);
    }
    const svg = (drop ? "" : poly(forward, purple)) + poly(reverse, teal, "6 3");
    curves.set(!!drop, { width: w, svg });
    return svg;
  }
  function direction(n, unit, w, tr, drop) {
    const q = n / 300,
      Q = forecast(q, drop),
      S = scale(unit),
      d = stats(truth, Q, unit),
      r = stats(Q, truth, unit);
    const names = labels(tr);
    const X = (p) => 29 + (w - 48) * p,
      Y = (y) => 245 - (46 * y) / S;
    let g = "";
    [truth, Q].forEach((dist, j) => {
      const y = 6 + j * 32;
      g += label(13, y + 17, j ? "Q" : "P", ink, "middle", true);
      let pos = 0;
      dist.forEach((p, i) => {
        const l = X(pos),
          right = X(pos + p);
        g += rect(l, y, right - l, 24, colors[i], 0.22) + rect(l, y, right - l, 3, colors[i]);
        if (right - l > 38) g += label((right + l) / 2, y + 17, pct(p), ink);
        pos += p;
      });
    });
    for (let i = 0; i <= 3; i++)
      g +=
        line(X(0), Y(i * S), X(1), Y(i * S), ink, "", 0.16) +
        label(25, Y(i * S) + 4, unit === "bit" ? i : fmt(i * S, 1), muted, "end");
    for (const p of [0, 0.25, 0.5, 0.75, 1]) g += label(X(p), 263, pct(p), muted);
    g += label(14, 89, "D", muted) + label(13, 263, "q", muted) + traces(w, drop, X);
    if (!drop) {
      for (const p of [0, 1]) g += up(X(p), Y(3 * S) - 12, purple);
    } else g += label(X(0.5), 98, tr("P → Q  始终为 ∞", "P → Q stays infinite"), purple, "middle", true);
    g += line(X(q), 78, X(q), Y(0), ink, "3 4", 0.64, 1.4);
    if (Number.isFinite(d.kl)) g += dot(X(q), Y(d.kl), purple, 6.4);
    else if (!drop) g += label(X(q) + (q ? -14 : 14), 92, "∞", purple);
    g += dot(X(q), Y(r.kl), teal, 4.1);
    const probText = names.map((nm, i) => nm + " " + pct(Q[i])).join(" · ");
    const captionText = tr("Q 给出的概率为 ", "Q assigns ") + probText;
    return (
      key(names.map((title, i) => [colors[i], "■ " + title])) +
      svg(w, 275, captionText, g) +
      readings([
        ["━ D(P ∥ Q)", fmt(d.kl) + " " + unit, purple],
        ["┄ D(Q ∥ P)", fmt(r.kl) + " " + unit, teal],
      ]) +
      caption(captionText)
    );
  }
  function teacher(n, _, w, tr, match) {
    const T = n / 2,
      { P, Q, gradient, entropy, cross, kl } = distill(T, match);
    const X = (p) => 45 + p * (w - 100),
      names = labels(tr);
    let g = "";
    for (const t of [0, 0.5, 1])
      g += line(X(t), 21, X(t), 204, ink, "", 0.15) + label(X(t), 13, pct(t), muted);
    names.forEach((name, i) => {
      const top = 27 + 60 * i;
      g += label(3, top + 24, name, ink, "start", true);
      [P[i], Q[i]].forEach((p, j) => {
        const y = top + 21 * j,
          c = j ? teal : purple;
        g += rect(X(0), y, X(p) - X(0), 16, c, 0.78, 3) + label(w - 6, y + 13, pct(p), c, "end", true);
      });
      if (Math.abs(P[i] - Q[i]) > 1e-14) {
        g += line(X(P[i]), top + 16, X(P[i]), top + 39, purple, "3 3", 0.9);
      }
    });
    const desc = names.map((name, i) => name + " P " + pct(P[i]) + ", Q " + pct(Q[i])).join(". ");
    const message =
      tr("鱼的分数梯度", "Fish logit gradient") +
      "　" +
      fmt(gradient[1], 4) +
      "　·　× T²　" +
      fmt(gradient[1] * T * T, 4);
    return (
      key([
        [purple, tr("教师 P", "Teacher P")],
        [teal, tr("学生 Q", "Student Q")],
        [ink, "nat"],
      ]) +
      svg(w, 207, desc, g) +
      readings([
        [tr("教师熵", "Entropy"), fmt(entropy, 4), purple],
        [tr("软交叉熵", "Soft CE"), fmt(cross, 4)],
        [tr("差额 KL", "Extra KL"), fmt(kl, 4), amber],
      ]) +
      caption(message)
    );
  }
  if (typeof module !== "undefined")
    module.exports = {
      truth,
      forecast,
      scale,
      cost,
      stats,
      softmax,
      teacherLogits,
      studentLogits,
      distill,
      surprise,
      ledger,
      direction,
      teacher,
    };
  if (typeof document === "undefined") return;

  function mount(root) {
    const tr = (a, b) => (document.documentElement.lang.startsWith("zh") ? a : b);
    const scene = root.dataset.information;
    const settings = {
      surprise: {
        title: tr("每次减半，多付多少？", "The price of halving"),
        label: tr("预测概率 q", "Forecast probability q"),
        initial: 0,
        min: 0,
        max: 7,
        render: surprise,
        stops: [0, 1, 3, 6, 7],
        show: (n) => (prob(n) === 0 ? "0" : n ? "1/" + 2 ** n : "1"),
      },
      cost: {
        title: tr("同一批词，两份账单", "Two bills for the same words"),
        label: tr("预测球的概率 q", "Probability q of Ball"),
        initial: 75,
        min: 0,
        max: 100,
        render: ledger,
        stops: [0, 25, 50, 75, 100],
        show: (n) => pct(n / 100),
      },
      direction: {
        title: tr("谁在抽样，谁在打分？", "Who draws the words?"),
        label: tr("预测球的概率 q", "Probability q of Ball"),
        initial: 150,
        min: 0,
        max: 300,
        render: direction,
        stops: [0, 150, 200, 225, 300],
        show: (n) => (n === 200 ? "2/3" : pct(n / 300)),
        options: [tr("鱼和光平分", "Split the rest"), tr("不给光", "No Light")],
      },
      teacher: {
        title: tr("模仿老师的第二选择", "Learning the second choice"),
        label: tr("温度 T", "Temperature T"),
        initial: 2,
        min: 1,
        max: 16,
        render: teacher,
        stops: [1, 2, 4, 8, 16],
        show: (n) => String(n / 2),
        options: [tr("交换鱼和光", "Swap Fish and Light"), tr("完全匹配", "Exact match")],
      },
    };
    if (!Object.hasOwn(settings, scene)) return () => {};
    const { title, label, initial, min, max, render, stops, show, options } = settings[scene];
    const units = scene === "teacher" ? null : ["bit", "nat"];
    const controls = (name, choices, title) =>
      choices
        ? `<div class="if-options" role="group" aria-label="${title}">${choices.map((c, i) => `<button type="button" data-${name}="${i}">${c}</button>`).join("")}</div>`
        : "";
    const panel = document.createElement("section");
    panel.className = "if-panel";
    panel.setAttribute("aria-label", title);
    panel.innerHTML = `<div class="if-head"><strong>${title}</strong><button type="button" class="if-expand"></button></div>
    <div class="if-run"><button type="button" class="if-play"></button>
      <label><b></b><input type="range" min="${min}" max="${max}" step="1" aria-label="${label}"></label></div>
    <div class="if-bar">${controls("mode", options, tr("预测方式", "Prediction rule"))}${controls("unit", units, tr("单位", "Units"))}</div>
    <div class="if-art"></div>
    <span class="if-announce" role="status" aria-live="polite" aria-atomic="true"></span>
    <div class="if-keys" role="group" aria-label="${label}">${stops.map((i) => `<button type="button" data-n="${i}">${show(i)}</button>`).join("")}</div>
    <div class="if-keys"><button type="button" class="if-replay">${tr("重播", "Replay")}</button>
      <button type="button" class="if-reset">${tr("复位", "Reset")}</button></div>`;
    const modal = document.createElement("dialog");
    modal.className = "if-modal";
    modal.setAttribute("aria-label", title);
    root.replaceChildren(panel, modal);
    const one = (selector) => panel.querySelector(selector),
      all = (selector) => [...panel.querySelectorAll(selector)];
    const art = one(".if-art"),
      slider = one("input"),
      play = one(".if-play"),
      expand = one(".if-expand");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let n = initial,
      mode = 0,
      unit = 0,
      width = 0;
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer = null;
    const plotWidth = () => Math.max(236, Math.min(820, art.clientWidth));
    function draw() {
      width = plotWidth();
      const read = (scene === "teacher" ? "T" : "q") + " = " + show(n);
      one(".if-run b").textContent = read;
      slider.value = n;
      all("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.mode === mode)));
      all("[data-unit]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.unit === unit)));
      all("[data-n]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
      art.innerHTML = render(n, units?.[unit] || "nat", width, tr, !!mode);
      const values = all(".if-values div")
        .map((d) => d.firstElementChild.textContent + " " + d.lastElementChild.textContent)
        .join(", ");
      slider.setAttribute(
        "aria-valuetext",
        [read, units?.[unit], options?.[mode], values, one(".if-caption").textContent]
          .filter(Boolean)
          .join(". ")
      );
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      expand.textContent = modal.open ? tr("收起", "Close") : tr("放大", "Expand");
      if (!playing || !(visible || modal.open) || document.hidden || !root.isConnected) return;
      const delay =
        scene === "surprise"
          ? 1500
          : stops.includes(n)
            ? 1750
            : scene === "teacher"
              ? 520
              : scene === "cost"
                ? 77
                : 49;
      timer = setTimeout(() => {
        if (n === max) n = min;
        else if (scene === "direction") {
          // Include exact 2/3 and 3/4 on the way through the probability grid.
          n = Math.min(
            n + 2,
            stops.find((i) => i > n)
          );
        } else n++;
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
        one(".if-announce").textContent = slider.getAttribute("aria-valuetext");
    };
    slider.onpointerdown = pause;
    slider.onfocus = pause;
    slider.oninput = manually(() => (n = +slider.value));
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    all("[data-mode]").forEach((b) => (b.onclick = manually(() => (mode = +b.dataset.mode))));
    all("[data-unit]").forEach((b) => (b.onclick = manually(() => (unit = +b.dataset.unit))));
    all("[data-n]").forEach((b) => (b.onclick = manually(() => (n = +b.dataset.n))));
    one(".if-reset").onclick = manually(() => {
      n = initial;
      mode = unit = 0;
    });
    one(".if-replay").onclick = () => {
      n = min;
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
    globalThis.EasyScenes?.register(root, {
      read: () => [n, mode, unit],
      valid: ([x,m,u]) => x>=min && x<=max && m>=0 && m<(options?.length ?? 1)
        && u>=0 && u<(units?.length ?? 1),
      restore: ([x,m,u]) => {
        pause();
        n=x; mode=m; unit=u;
        draw();
      },
    });
    viewport.observe(root);
    size.observe(art);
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
    clean = [...document.querySelectorAll("[data-information]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
