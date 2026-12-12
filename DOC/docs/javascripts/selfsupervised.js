(function () {
  "use strict";
  const kinds = ["views", "spread", "covariance"];
  const scales = [0, 0.25, 0.5, 0.75, 1, 1.25];
  const mixing = [1, 0.8, 0.6, 0, -0.6, -0.8, -1];
  const end = { views: 5, spread: scales.length, covariance: mixing.length };
  const initial = () => ({ tick: 1, mode: 0 });
  const shape = [-1, -1, 1, 1],
    size = [-1, 1, -1, 1];
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const mean = (xs) => sum(xs) / xs.length;
  const square = (x) => x * x;
  const eps = 0.0001;
  // Autoplay samples the same rules between stops. Bookmarks always use
  // integer stops and pausing completes the current movement.
  function parameter(values, tick) {
    const n = Math.floor(tick),
      fraction = tick - n;
    return fraction ? +(values[n - 1] + fraction * (values[n] - values[n - 1])).toFixed(4) : values[n - 1];
  }
  // One branch, two columns. Sample covariance uses n - 1. Only the
  // standard deviations use epsilon, and only the off-diagonals enter c.
  function statistics(rows) {
    const x = rows.map((v) => v[0]),
      y = rows.map((v) => v[1]);
    const mx = mean(x),
      my = mean(y);
    const dx = x.map((v) => v - mx),
      dy = y.map((v) => v - my),
      denom = rows.length - 1;
    const products = dx.map((v, i) => v * dy[i]);
    const xx = sum(dx.map(square)) / denom,
      yy = sum(dy.map(square)) / denom,
      xy = sum(products) / denom;
    const sx = Math.sqrt(xx + eps),
      sy = Math.sqrt(yy + eps);
    const v = (Math.max(0, 1 - sx) + Math.max(0, 1 - sy)) / 2;
    return { xx, xy, yy, sx, sy, products, v, c: xy * xy };
  }
  // Follow F.mse_loss and the variance reduction in VICReg.forward.
  function score(A, B) {
    const I = mean(A.flatMap((row, i) => row.map((v, j) => square(v - B[i][j]))));
    const left = statistics(A),
      right = statistics(B),
      V = (left.v + right.v) / 2,
      C = left.c + right.c;
    return { A, B, I, V, C, left, right, loss: 25 * I + 25 * V + C };
  }
  function views(tick, mode) {
    const b = parameter([1, 0.75, 0.5, 0.25, 0], tick),
      s = mode ? b : 1;
    const codes = (sign) => shape.map((p, i) => [s * p, s * size[i] + sign * b]);
    return { ...score(codes(-1), codes(1)), s, b };
  }
  function spread(tick, mode) {
    const a = parameter(scales, tick);
    const rows = shape.map((p, i) => [a * p, a * [p, size[i], 0][mode]]);
    return { ...score(rows, rows), a };
  }
  function covariance(tick, mode) {
    const r = parameter(mixing, tick),
      w = Math.sqrt(1 - r * r);
    const xs = mode ? [-Math.SQRT2, 0, 0, Math.SQRT2] : shape;
    const ys = mode ? [1, -1, -1, 1] : size;
    const rows = xs.map((x, i) => [x, r * x + w * ys[i]]);
    return { ...score(rows, rows), r, w };
  }
  const fmt = (v, d = 3) => String(+v.toFixed(d)).replace("-", "−");
  const pair = (v) => v.map((x) => fmt(x)).join(", ");
  const read = (rows, t) =>
    rows
      .map(
        (row, i) =>
          t(["小圆", "大圆", "小方", "大方"], ["small circle", "large circle", "small square", "large square"])[
            i
          ] +
          " (" +
          pair(row) +
          ")"
      )
      .join(". ");
  const color = (c) => (c === "fg" ? "currentColor" : "var(--ssl-" + c + ")");
  const text = (x, y, v, c = "fg", bold = false, side = "middle") =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    color(c) +
    '" font-weight="' +
    (bold ? 680 : 450) +
    '" text-anchor="' +
    side +
    '">' +
    v +
    "</text>";
  const box = (x, y, w, h, c, opacity = 0.11, border = false, r = 5) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    color(c) +
    '" fill-opacity="' +
    opacity +
    '"' +
    (border ? ' stroke="' + color(c) + '" stroke-width="1.6"' : "") +
    "/>";
  const line = (x, y, u, v, c = "edge", d = 1, dash = false) =>
    '<line x1="' +
    x +
    '" y1="' +
    y +
    '" x2="' +
    u +
    '" y2="' +
    v +
    '" stroke="' +
    color(c) +
    '" stroke-width="' +
    d +
    '"' +
    (dash ? ' stroke-dasharray="4 3"' : "") +
    "/>";
  function arrow(x, y, u, v, c = "main") {
    const rad = Math.atan2(v - y, u - x);
    const side = (k) => line(u, v, u - 6 * Math.cos(rad + k), v - 6 * Math.sin(rad + k), c, 1.8);
    return line(x, y, u, v, c, 1.8) + side(0.56) + side(-0.56);
  }
  function view(height, marks, parts, note, spoken) {
    const label = spoken.join(". ");
    const art =
      '<svg role="img" aria-label="' +
      label +
      '" viewBox="0 0 272 ' +
      height +
      '">' +
      marks +
      "</svg>" +
      '<div class="ssl-data">' +
      parts +
      "</div>";
    return { art, note, spoken: label + ". " + note };
  }

  const dot = (x, y, r, c, ring = false) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    (ring ? "none" : color(c)) +
    '"' +
    (ring ? ' stroke="' + color(c) + '" stroke-width="2"' : "") +
    "/>";
  function glyph(i, x, y, c) {
    const r = i % 2 ? 8 : 5;
    return i < 2 ? dot(x, y, r, c) : box(x - r, y - r, 2 * r, 2 * r, c, 1, false, 1.4);
  }
  function meter(label, value, max, c, threshold = false) {
    return (
      '<div class="ssl-meter ssl-' +
      c +
      '"><strong>' +
      label +
      "</strong><b>" +
      fmt(value) +
      "</b><div" +
      (threshold ? ' class="ssl-target"' : "") +
      '><i style="width:' +
      Math.min(100, (100 * value) / max) +
      '%"></i></div></div>'
    );
  }

  function drawViews({ tick, mode }, t) {
    const { A, B, I, b, s } = views(tick, mode);
    let art =
      text(57, 17, "A · (x, y)", "main", true) +
      text(215, 17, "B · (x, y)", "good", true) +
      text(136, 17, "|Δy|", "warm", true);
    for (let i = 0; i < 4; i++) {
      const y = 43 + 41 * i;
      art +=
        box(2, y - 17, 108, 34, "main", 0.08) +
        box(162, y - 17, 108, 34, "good", 0.08) +
        glyph(i, 16, y, "main") +
        glyph(i, 256, y, "good") +
        text(68, y + 4.5, pair(A[i]), "main", true) +
        text(204, y + 4.5, pair(B[i]), "good", true) +
        line(136 - 17 * b, y, 136 + 17 * b, y, "warm", 2) +
        dot(136 - 17 * b, y, 4, "main") +
        dot(136 + 17 * b, y, 6, "good", true);
    }
    art +=
      text(50, 207, "s = " + fmt(s), "fg", true) +
      text(136, 207, "2b = " + fmt(2 * b), "warm", true) +
      text(222, 207, "b = " + fmt(b), "fg", true);
    const parts =
      meter(t("配对误差 I", "Pair error I"), I, 2, "warm") +
      meter(t("A 内 x 极差", "Range of x in A"), 2 * s, 2, "main") +
      meter(t("A 内 y 极差", "Range of y in A"), 2 * s, 2, "good");
    const note =
      b === 0
        ? mode
          ? t(
              "每对都重合，四张图也全都变成 (0, 0)。只看配对误差，分不出这种坍塌。",
              "Every pair matches. All four images also map to (0, 0). Pair error alone misses the collapse."
            )
          : t(
              "圆和方仍相隔 2，小和大也相隔 2。两种颜色给出相同坐标。",
              "Circle and square still differ by 2, as do small and large. Both colors give the same coordinates."
            )
        : t("横线长短表示同一图的 y 差。", "The line shows the gap in y for each pair. ") +
          t("误差为 ", "Error is ") +
          fmt(2 * b) +
          "² / 2 = " +
          fmt(I) +
          t("。停在这一步切换做法，比较两条极差。", ". Switch rules here and compare the two ranges.");
    return view(218, art, parts, note, [
      "s = " + fmt(s) + ", b = " + fmt(b),
      "A. " + read(A, t),
      "B. " + read(B, t),
      "I = " + fmt(I),
    ]);
  }

  function drawSpread({ tick, mode }, t) {
    const { a, A, left, V } = spread(tick, mode);
    let art = "",
      rows = "";
    for (const [i, row] of A.entries()) {
      const y = 64 + 32 * i;
      rows += glyph(i, 12, y, "fg");
      for (const [j, x] of [80, 207].entries()) {
        const z = x + 37 * row[j],
          c = j ? "good" : "main";
        rows += line(x - 50, y, x + 50, y, "edge", 1.5) + line(x, y, z, y, c, 3.5) + glyph(i, z, y, c);
      }
    }
    for (const [j, x] of [80, 207].entries()) {
      const c = j ? "good" : "main";
      art += text(x, 16, j ? ["y = ap", "y = aq", "y = 0"][mode] : "x = ap", c, true);
      for (const u of [-1, 0, 1]) {
        art += text(x + 37 * u, 39, fmt(u), c) + line(x + 37 * u, 45, x + 37 * u, 181, c, 1, true);
      }
    }
    art +=
      rows +
      text(80, 204, a ? "±" + fmt(a) : "0", "main", true) +
      text(207, 204, !a || mode === 2 ? "0" : "±" + fmt(a), "good", true);
    const parts =
      meter(t("标准差 Sx", "Spread Sx"), left.sx, 1.5, "main", true) +
      meter(t("标准差 Sy", "Spread Sy"), left.sy, 1.5, "good", true) +
      meter(t("平均缺口 V", "Mean shortfall V"), V, 1, "warm");
    const note = !a
      ? t(
          "四行都在 0 上。加上小常数后，两列的读数都是 0.01，离目标 1 还差 0.99。",
          "All four rows read zero. With the stabilizer, both columns read 0.01, leaving a gap of 0.99 to the target 1."
        )
      : left.sx < 1
        ? t(
            "竖刻线标出标准差目标 1。每列只罚没够到的部分，最后取平均。",
            "The vertical mark on each spread bar is the target 1. Average the two shortfalls, counting only deficits."
          )
        : [
            t(
              "两列都达标，却一模一样。光看每列的标准差，发现不了大小信息已经消失。",
              "Both columns clear the target, yet they are copies. Standard deviations alone miss the loss of size."
            ),
            t(
              "两列都达标。x 记形状，y 记大小，每张图都能分开。",
              "Both clear the target. Shape on x and size on y distinguish all four images."
            ),
            t(
              "x 达标也抵不了 y 的缺口。平均缺口仍有 (0 + 0.99) / 2 = 0.495。",
              "Extra spread on x cannot pay for y. The mean shortfall is still (0 + 0.99) / 2 = 0.495."
            ),
          ][mode];
    return view(217, art, parts, note, [
      "a = " + fmt(a),
      read(A, t),
      "Sx = " + fmt(left.sx) + ", Sy = " + fmt(left.sy) + ", V = " + fmt(V),
    ]);
  }

  function drawCovariance({ tick, mode }, t) {
    const { r, w, left, A, C } = covariance(tick, mode);
    const { xx, xy, yy, products } = left;
    const X = (x) => 136 + 51 * x,
      Y = (y) => 126 - 51 * y;
    let art = text(48, 16, "r = " + fmt(r), "main", true) + text(224, 16, "w = " + fmt(w), "good", true);
    for (const u of [-1, 0, 1]) {
      if (u) art += line(41, Y(u), 230, Y(u), "edge", 1.2, true) + line(X(u), 32, X(u), 221, "edge", 1.2, true);
      art += text(24, Y(u) + 4, fmt(u)) + text(X(u), 239, fmt(u));
    }
    art +=
      arrow(41, Y(0), 236, Y(0), "main") +
      text(250, Y(0) + 4, "x", "main", true) +
      arrow(X(0), 221, X(0), 26, "good") +
      text(X(0), 16, "y", "good", true);
    if (mode) {
      const path = Array.from({ length: 81 }, (_, k) => {
        const x = Math.SQRT2 * (k / 40 - 1),
          y = r * x + w * (x * x - 1);
        return X(x) + "," + Y(y);
      });
      art +=
        '<polyline fill="none" stroke="' +
        color("warm") +
        '" stroke-width="1.7" stroke-dasharray="4 3" points="' +
        path.join(" ") +
        '"/>';
    }
    const bins = new Map();
    A.forEach(([x, y], i) => {
      const k = x + "," + y;
      if (!bins.has(k)) bins.set(k, { x: X(x), y: Y(y), indices: [] });
      bins.get(k).indices.push(i);
    });
    for (const { x, y, indices } of bins.values()) {
      if (indices.length === 1) art += glyph(indices[0], x, y, "main");
      else art += dot(x, y, 13, "paper") + dot(x, y, 13, "warm", true) + text(x, y + 4.5, "×2", "warm", true);
    }
    const productsRow =
      '<div class="ssl-row ssl-main"><strong>' +
      t("逐行乘 x × y", "Row products x × y") +
      "</strong><div>" +
      products.map((v) => "<span>" + fmt(v) + "</span>").join("") +
      "</div></div>";
    const matrix =
      '<div class="ssl-row ssl-good"><strong>' +
      t("样本协方差矩阵", "Sample covariance") +
      '</strong><div class="ssl-matrix">' +
      [xx, xy, xy, yy]
        .map((v, i) => "<span" + (i === 1 || i === 2 ? ' class="ssl-off"' : "") + ">" + fmt(v) + "</span>")
        .join("") +
      "</div></div>";
    const parts = productsRow + matrix + meter(t("两支的惩罚 C", "Both branches C"), C, 32 / 9, "warm");
    const note = mode
      ? r === 0
        ? t(
            "大圆和小方块重合。虽然 C = 0，知道 x 就能用 x² − 1 算出 y。",
            "The large circle and small square coincide. C = 0, yet x determines y through x² − 1."
          )
        : t(
            "虚线给出 y = rx + w(x² − 1)。两行共用 x = 0，怎样调整 r 都分不开。",
            "The dashed curve is y = rx + w(x² − 1). Two rows have x = 0 and stay together for every r."
          )
      : !w
        ? t(
            "×2 表示两张图共用一个点。反号复制与原样复制的惩罚相同。",
            "Each ×2 marks two images at one point. Copying with a sign flip costs as much as copying directly."
          )
        : r === 0
          ? t(
              "四个乘积相加得 0。两列标准差都达标，也没有线性重复。",
              "The four products sum to 0. Both columns clear the spread target and have zero covariance."
            )
          : t(
              "两列均值都为 0。四个乘积的和除以 3，得到 ",
              "Both means are 0. Add the four products and divide by 3 to get "
            ) +
            fmt(xy) +
            t("。两支的惩罚为它的平方乘 2。", ". Square this and double it for both branches.");
    return view(247, art, parts, note, [
      "r = " + fmt(r) + ", w = " + fmt(w),
      read(A, t),
      t("协方差 ", "Covariance ") + fmt(xy) + ", C = " + fmt(C),
    ]);
  }
  function render(kind, state, t) {
    return { views: drawViews, spread: drawSpread, covariance: drawCovariance }[kind](state, t);
  }

  function layout(kind, t) {
    const title = {
      views: t("同图换色", "Recolor a pair"),
      spread: t("按列看分散度", "Column spread"),
      covariance: t("看两列的关系", "Column pairs"),
    }[kind];
    const action = (op, value, label = value) =>
      '<button type="button" data-ssl-action="' + op + '" aria-label="' + label + '">' + value + "</button>";
    const options = (key, heading, entries) =>
      '<div class="ssl-opt" role="group" aria-label="' +
      heading +
      '"><b>' +
      heading +
      "</b><div>" +
      entries
        .map(
          ([n, v]) =>
            '<button type="button" data-ssl-key="' + key + '" data-ssl-value="' + n + '">' + v + "</button>"
        )
        .join("") +
      "</div></div>";
    const settings = {
      views: [t("做法", "Rule"), [t("只去颜色", "Drop tint"), t("一起缩小", "Shrink all")]],
      spread: [t("第二列", "Column y"), [t("复制", "Copy"), t("大小", "Size"), t("清零", "Zero")]],
      covariance: [t("构造", "Data"), [t("形状与大小", "Shape and size"), t("平方关系", "Square law")]],
    }[kind];
    const set = options(
      "mode",
      settings[0],
      settings[1].map((v, i) => [i, v])
    );
    const label = { views: t("步骤", "Step"), spread: "a", covariance: "r" }[kind];
    return (
      '<div class="ssl-head"><strong>' +
      title +
      "</strong><div>" +
      action("play", "", t("播放", "Play")) +
      action("reset", t("复位", "Reset")) +
      "</div></div>" +
      '<div class="ssl-opts">' +
      set +
      '</div><div class="ssl-seek">' +
      action("prev", "←", t("上一步", "Back")) +
      "<label><span>" +
      label +
      ' <b></b></span><input type="range" min="1" max="' +
      end[kind] +
      '" step="1" aria-label="' +
      label +
      '"></label>' +
      action("next", "→", t("下一步", "Next")) +
      "</div>" +
      '<div class="ssl-art"></div><div class="ssl-note"></div><span class="ssl-live" role="status" aria-live="polite" aria-atomic="true"></span>'
    );
  }
  function mount(root) {
    const kind = root.dataset.selfsupervised;
    if (!kinds.includes(kind)) return () => {};
    const t = (cn, en) => (document.documentElement.lang.startsWith("zh") ? cn : en);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind),
      playing = !reduced.matches && !globalThis.EasyMotion?.paused && root.dataset.autoplay !== "false";
    let visible = typeof IntersectionObserver === "undefined",
      timer,
      disposed = false;
    root.innerHTML = layout(kind, t);
    const $ = (sel) => root.querySelector(sel);
    const action = (key) => $('[data-ssl-action="' + key + '"]');
    const play = action("play"),
      slider = $("input");
    const choices = [...root.querySelectorAll("[data-ssl-key]")],
      fields = Object.keys(state);
    function paint(speak = false) {
      const v = render(kind, state, t),
        k = state.tick;
      choices.forEach((b) =>
        b.setAttribute("aria-pressed", String(state[b.dataset.sslKey] === +b.dataset.sslValue))
      );
      action("prev").setAttribute("aria-disabled", String(k === 1));
      action("next").setAttribute("aria-disabled", String(k === end[kind]));
      slider.value = k;
      const described =
        kind === "views" ? k + " / " + end[kind] : fmt((kind === "spread" ? scales : mixing)[k - 1]);
      slider.setAttribute("aria-valuetext", described);
      $(".ssl-seek b").textContent = described;
      $(".ssl-art").innerHTML = v.art;
      $(".ssl-note").textContent = v.note;
      if (speak) $(".ssl-live").textContent = v.spoken;
    }
    let motion;
    function finish() {
      if (motion === undefined) return;
      cancelAnimationFrame(motion);
      motion = undefined;
      if (!disposed) paint();
    }
    function advance() {
      finish();
      state.tick = state.tick === end[kind] ? 1 : state.tick + 1;
      if (state.tick === 1 || reduced.matches || typeof requestAnimationFrame !== "function") {
        paint();
        return;
      }
      // Holding the text while the diagrams move avoids a stream of announcements.
      const count = kind === "covariance" ? 15 : 5;
      let start,
        shown = 0;
      const sample = (now) => {
        start ??= now;
        const n = Math.min(count, Math.floor((count * (now - start)) / 360));
        if (n === count || disposed || !playing || !visible || document.hidden || !root.isConnected) {
          motion = undefined;
          if (!disposed) paint();
          return;
        }
        if (n > shown) {
          shown = n;
          const snap = { ...state, tick: state.tick - 1 + n / count };
          $(".ssl-art").innerHTML = render(kind, snap, t).art;
        }
        motion = requestAnimationFrame(sample);
      };
      motion = requestAnimationFrame(sample);
    }
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      if (!playing || !visible || document.hidden || !root.isConnected) finish();
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.setAttribute("aria-label", play.textContent);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      const delay = kind === "covariance" ? 3350 : 2450;
      timer = setTimeout(
        () => {
          if (disposed || !playing || !visible || document.hidden || !root.isConnected) return;
          advance();
          sync();
        },
        delay + (state.tick === end[kind] ? 1300 : 0)
      );
    }
    function pause() {
      playing = false;
      sync();
    }
    function change(values) {
      pause();
      state = values;
      paint(true);
    }
    function seek(n) {
      change({ ...state, tick: Math.min(end[kind], Math.max(1, n)) });
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    action("reset").onclick = () => change(initial(kind));
    action("prev").onclick = () => seek(state.tick - 1);
    action("next").onclick = () => seek(state.tick + 1);
    slider.oninput = () => seek(+slider.value);
    slider.onpointerdown = pause;
    choices.forEach((b) => (b.onclick = () => change({ ...state, [b.dataset.sslKey]: +b.dataset.sslValue })));
    const focus = (e) => {
      if (e.target !== play && playing) pause();
    };
    root.addEventListener("focusin", focus);
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    const viewport =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          });
    viewport?.observe(root);
    paint();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map((k) => state[k]),
      valid: (v) =>
        v.length === fields.length &&
        v.every(Number.isSafeInteger) &&
        fields.every((k, i) =>
          k === "tick"
            ? v[i] >= 1 && v[i] <= end[kind]
            : choices.some((b) => b.dataset.sslKey === k && +b.dataset.sslValue === v[i])
        ),
      restore: (v) => change(Object.fromEntries(fields.map((key, i) => [key, v[i]]))),
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      finish();
      viewport?.disconnect();
      root.removeEventListener("focusin", focus);
      reduced.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  if (typeof module !== "undefined") {
    module.exports = {
      kinds,
      initial,
      end,
      statistics,
      score,
      views,
      spread,
      covariance,
      render,
      layout,
      mount,
    };
    return;
  }
  let clean = [];
  function boot() {
    clean.forEach((dispose) => dispose());
    clean = [...document.querySelectorAll("[data-selfsupervised]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(boot);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
