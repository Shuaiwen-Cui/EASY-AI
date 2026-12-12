// Matrix and trajectory calculations are independent of the document.
(function () {
  "use strict";
  const adapters = {
    one: { A: [[1, 0]], B: [[0], [1]] },
    two: {
      A: [
        [1, 0],
        [0, 1],
      ],
      B: [
        [0, -1],
        [1, 0],
      ],
    },
    parallel: {
      A: [
        [1, 0],
        [0, 1],
      ],
      B: [
        [0, 0],
        [1, 1],
      ],
    },
  };
  const matvec = (W, x) => W.map((row) => row.reduce((s, v, i) => s + v * x[i], 0));
  const add = (x, y) => x.map((v, i) => v + y[i]);
  const multiply = (B, A) => B.map((row) => A[0].map((_, j) => row.reduce((s, v, i) => s + v * A[i][j], 0)));
  const identity = [
    [1, 0],
    [0, 1],
  ];
  const desired = [
    [0, -1],
    [1, 0],
  ];
  function merge(W, A, B, scale = 1) {
    const change = multiply(B, A);
    return W.map((row, i) => row.map((v, j) => v + scale * change[i][j]));
  }
  function orbit(mode, theta) {
    const { A, B } = adapters[mode];
    const radians = (theta * Math.PI) / 180;
    const x = [Math.cos(radians), Math.sin(radians)].map((v) => (Math.abs(v) < 1e-12 ? 0 : v));
    const h = matvec(A, x),
      delta = matvec(B, h),
      target = matvec(desired, x);
    const gap = target.reduce((s, v, i) => s + (v - delta[i]) ** 2, 0);
    // Over a unit circle E[xxᵀ] = I / 2.
    const deltaW = multiply(B, A);
    const det = deltaW[0][0] * deltaW[1][1] - deltaW[0][1] * deltaW[1][0];
    const diff = deltaW.flatMap((row, i) => row.map((v, j) => v - desired[i][j]));
    return {
      x,
      h,
      delta,
      target,
      y: add(x, delta),
      goal: add(x, target),
      gap,
      average: diff.reduce((s, v) => s + v * v, 0) / 2,
      rank: det ? 2 : deltaW.flat().some(Boolean) ? 1 : 0,
    };
  }
  const starts = { normal: [1, 0], zero: [0, 0], reverse: [0, 1], small: [0.5, 0] };
  function train(mode, count) {
    let [a, b] = starts[mode];
    const path = [];
    for (let k = 0; k <= count; k++) {
      const error = a * b - 1,
        da = error * b,
        db = error * a;
      path.push({ a, b, da, db, value: a * b, loss: error ** 2 / 2 });
      // Both updates use the old pair.
      [a, b] = [a - 0.25 * da, b - 0.25 * db];
    }
    return path;
  }
  const offset = 120,
    unit = 48;
  const coord = ([u, v]) => [offset + u * unit, offset - v * unit];
  const pt = (arr) => arr.map((v) => Number(v.toFixed(2))).join(",");
  const poly = (pts) => pts.map(pt).join(" ");
  const fmt = (x, n = 2) => (Math.abs(x) < 0.5 * 10 ** -n ? "0" : String(+x.toFixed(n)).replace("-", "−"));
  const pair = (v) => "(" + v.map((x) => fmt(x)).join(", ") + ")";
  function columnSum(B, h) {
    return h
      .map((value, j) => {
        const sign = j === 0 ? "" : value < 0 ? " − " : " + ";
        const factor = fmt(j === 0 ? value : Math.abs(value));
        return sign + factor + " × " + pair(B.map((row) => row[j]));
      })
      .join("");
  }
  const dot = (p, c, r = 5) =>
    `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}" stroke="var(--md-default-bg-color)" stroke-width="1.8"/>`;
  const dash = (a, b) =>
    `<path d="M${pt(a)}L${pt(b)}" stroke="var(--lo-goal)" fill="none" stroke-dasharray="3 3" stroke-width="1.7"/>`;
  const curve = (pts, c, w = 2, dash = "") =>
    `<polyline points="${poly(pts)}" stroke="${c}" stroke-width="${w}" fill="none" stroke-dasharray="${dash}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const planeGrid = () => {
    let g = "";
    for (let k = -2; k <= 2; k++) {
      const p = offset + k * unit;
      g += `<path d="M${p} 16V224 M16 ${p}H224" stroke="currentColor" opacity="${k === 0 ? 0.42 : 0.1}" fill="none"/>`;
      if (k) g += `<text x="${p}" y="238">${k}</text><text x="9" y="${p + 4}">${-k}</text>`;
    }
    return g;
  };
  const move = "var(--lo-update)",
    base = "var(--lo-base)",
    goal = "var(--lo-goal)";
  function arrow(p, q, c) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      len = Math.hypot(dx, dy);
    if (len < 1) return "";
    const u = dx / len,
      v = dy / len;
    const tip = [q[0] - 6 * u, q[1] - 6 * v],
      left = [q[0] - 13 * u + 4 * v, q[1] - 13 * v - 4 * u],
      right = [q[0] - 13 * u - 4 * v, q[1] - 13 * v + 4 * u];
    return curve([p, q], c, 2.6) + (len > 20 ? curve([left, tip, right], c, 2.6) : "");
  }
  function orbitBackground(mode, output) {
    const points = Array.from({ length: 121 }, (_, i) => {
      const s = orbit(mode, i * 3);
      return coord(output ? s.y : s.delta);
    });
    return (
      planeGrid() +
      (output
        ? `<circle cx="120" cy="120" r="48" stroke="${base}" opacity=".45" stroke-width="1.6" fill="none"/>`
        : "") +
      `<circle cx="120" cy="120" r="${unit * (output ? Math.SQRT2 : 1)}" stroke="${goal}" opacity=".7" fill="none" stroke-dasharray="5 5" stroke-width="1.7"/>` +
      `<g opacity=".58">${curve(points, move, 2.4)}</g>`
    );
  }
  function orbitMarks(state, output) {
    const start = coord(output ? state.x : [0, 0]),
      end = coord(output ? state.y : state.delta),
      target = coord(output ? state.goal : state.target);
    const [x, y] = target;
    return (
      dash(target, end) +
      arrow(start, end, move) +
      (output ? dot(start, base, Math.hypot(...state.delta) < 0.08 ? 9 : 5.5) : "") +
      `<path d="M${x} ${y - 9}l9 9-9 9-9-9Z" stroke="${goal}" stroke-width="2.2" fill="none"/>` +
      dot(end, move, 5.2)
    );
  }
  const trainPoint = (a, b) => [28 + 123 * a, 212 - 123 * b];
  function trainingBackground() {
    let g = "";
    for (let i = 0; i <= 3; i++) {
      const [x, y] = trainPoint(i / 2, i / 2);
      g += `<path d="M${x} 18V212 M28 ${y}H221" stroke="currentColor" opacity="${i === 0 ? 0.4 : 0.13}" fill="none"/>
        <text x="${x}" y="230">${i / 2}</text><text x="12" y="${y + 4}">${i / 2}</text>`;
    }
    g += '<text x="232" y="216">a</text><text x="28" y="12">b</text>';
    for (const n of [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75]) {
      const pts = Array.from({ length: 61 }, (_, i) => {
        const a = n / 1.5 + ((1.5 - n / 1.5) * i) / 60;
        return trainPoint(a, n / a);
      });
      g += n === 1 ? curve(pts, move, 3) : `<g opacity=".18">${curve(pts, base, 1.1)}</g>`;
    }
    return g;
  }
  function trainingMarks(path, k) {
    const seen = path.slice(0, k + 1).map((p) => trainPoint(p.a, p.b)),
      last = seen.at(-1),
      next = path[k + 1];
    let marks = curve(seen, base, 2.3) + seen.map((p) => dot(p, base, 3.6)).join("");
    if (next) marks += arrow(last, trainPoint(next.a, next.b), goal);
    return marks + dot(last, base, 6);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      adapters,
      identity,
      desired,
      matvec,
      add,
      merge,
      columnSum,
      orbit,
      train,
      orbitBackground,
      orbitMarks,
      trainingBackground,
      trainingMarks,
    };
  }
  if (typeof document === "undefined") return;
  const tr = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
  const sceneName = (training) =>
    training ? tr("训练轨迹", "Training path") : tr("修正方向", "Update directions");
  function chart(title, background) {
    return `<div class="lo-chart"><b>${title}</b>
      <svg role="img" aria-label="${title}" viewBox="0 0 240 244"><g class="lo-scaffold">${background}</g><g class="lo-mark"></g></svg></div>`;
  }
  function metric(name, key) {
    return `<div><span>${name}</span><b data-read="${key}"></b></div>`;
  }
  function template(training) {
    const options = training
      ? [
          ["normal", "a=1, b=0"],
          ["zero", "a=b=0"],
          ["reverse", "a=0, b=1"],
          ["small", "a=½, b=0"],
        ]
      : [
          ["one", tr("一列", "One column")],
          ["two", tr("两列 · 独立", "Two · independent")],
          ["parallel", tr("两列 · 同向", "Two · parallel")],
        ];
    const range = training ? tr("更新次数", "Updates") : tr("输入角度", "Input angle");
    const buttons = training ? [-1, 1] : [0, 90, 180, 270];
    const legend = training
      ? tr(["当前位置", "零损失", "下一步"], ["Current", "Zero loss", "Next step"])
      : tr(["原输出", "实际", "目标"], ["Base", "Actual", "Target"]);
    const figures = training
      ? chart(tr("参数平面", "Parameter plane"), trainingBackground()) +
        `<div class="lo-train"><b>${tr("当前梯度", "Current gradients")}</b>
        <div class="lo-metrics">${metric("∂L / ∂a", "da")}${metric("∂L / ∂b", "db")}</div>
        <div class="lo-hint"></div>
        <div class="lo-bars"><span>ab</span><div><i></i></div><span data-read="value"></span></div>
        <div class="lo-bars"><span>${tr("目标", "Goal")}</span><div><i></i></div><span>1</span></div>
        </div>`
      : chart(tr("修正量 Δy", "Correction Δy"), "") + chart(tr("相加后 y", "After addition y"), "");
    return `<div class="lo-head">
      <button type="button" class="lo-toggle"></button>
      <label>${training ? "k" : "θ"} = <b></b><input type="range" aria-label="${range}" min="0" max="${training ? 10 : 360}" step="1" value="0"></label>
      <button type="button" class="lo-zoom"></button>
      </div>
      <div class="lo-presets" role="group" aria-label="${training ? tr("起点", "Initial values") : tr("矩阵 B", "Matrix B")}">
      ${options.map(([key, name]) => `<button type="button" data-mode="${key}">${name}</button>`).join("")}</div>
      <div class="lo-key">${legend.map((s) => `<span>${s}</span>`).join("")}</div>
      <div class="lo-figures">${figures}</div>
      ${training ? "" : '<div class="lo-sum"></div>'}
      <div class="lo-metrics">${
        training
          ? metric("a", "a") + metric("b", "b") + metric(tr("损失 L", "Loss L"), "loss")
          : metric("x", "x") + metric("Ax", "h") + metric("B(Ax)", "delta")
      }</div>
      <div class="lo-info"></div>
      <div class="lo-jump">${buttons.map((n) => `<button type="button" data-jump="${n}">${training ? (n < 0 ? tr("上一步", "Back") : tr("下一步", "Next")) : n + "°"}</button>`).join("")}</div>`;
  }
  function mount(root) {
    const training = root.dataset.lora === "train";
    const panel = document.createElement("div");
    panel.className = "lo-panel";
    panel.innerHTML = template(training);
    root.replaceChildren(panel);
    const modal = document.createElement("dialog");
    modal.className = "lo-modal";
    modal.setAttribute("aria-label", sceneName(training));
    root.appendChild(modal);
    const get = (selector) => panel.querySelector(selector);
    const read = (key, value) => {
      get(`[data-read="${key}"]`).textContent = value;
    };
    const slider = get("input"),
      play = get(".lo-toggle"),
      zoom = get(".lo-zoom");
    const modes = [...panel.querySelectorAll("[data-mode]")],
      jumps = [...panel.querySelectorAll("[data-jump]")];
    const marks = panel.querySelectorAll(".lo-mark");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let mode = modes[0].dataset.mode,
      path,
      step = 0,
      elapsed = 0,
      playing = !reduced.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      raf = 0,
      last = 0;
    function draw(value) {
      step = value;
      slider.value = value;
      get(".lo-head label b").textContent = training ? String(value) : value + "°";
      if (training) {
        const s = path[step];
        read("a", fmt(s.a, 4));
        read("b", fmt(s.b, 4));
        read("da", fmt(s.da, 4));
        read("db", fmt(s.db, 4));
        read("loss", fmt(s.loss, 6));
        read("value", fmt(s.value, 4));
        get(".lo-bars i").style.width = 100 * s.value + "%";
        marks[0].innerHTML = trainingMarks(path, step);
        get(".lo-hint").textContent =
          mode === "zero"
            ? tr("两边的乘数都是 0，动不了。", "Both multipliers are zero. No update.")
            : step === 0
              ? mode === "reverse"
                ? tr("只有 a 先动。", "Only a moves first.")
                : tr("只有 b 先动。", "Only b moves first.")
              : tr("两个梯度都用更新前的 a、b 计算。", "Both gradients use the same old pair.");
        get(".lo-info").textContent = `L = ½ × (${fmt(s.value, 4)} − 1)² ≈ ${fmt(s.loss, 6)}`;
        jumps[0].disabled = step === 0;
        jumps[1].disabled = step === 10;
      } else {
        const s = orbit(mode, step);
        read("x", pair(s.x));
        read("h", pair(s.h));
        read("delta", pair(s.delta));
        get(".lo-sum").textContent = "Δy ≈ " + columnSum(adapters[mode].B, s.h);
        marks[0].innerHTML = orbitMarks(s, false);
        marks[1].innerHTML = orbitMarks(s, true);
        get(".lo-info").textContent = tr(
          `实际秩 ${s.rank}　当前误差² ${fmt(s.gap, 3)}　整圈均值 ${s.average}`,
          `Rank ${s.rank} · Error² ${fmt(s.gap, 3)} · Orbit mean ${s.average}`
        );
      }
      slider.setAttribute(
        "aria-valuetext",
        get(".lo-head label b").textContent + " · " + get(".lo-info").textContent
      );
    }
    function select(key, value = training ? 0 : step) {
      mode = key;
      for (const btn of modes) btn.setAttribute("aria-pressed", String(key === btn.dataset.mode));
      if (training) path = train(mode, 10);
      else
        panel
          .querySelectorAll(".lo-scaffold")
          .forEach((el, i) => (el.innerHTML = orbitBackground(mode, i === 1)));
      draw(value);
    }
    function animate(now) {
      raf = 0;
      if (!playing || document.hidden || (!visible && !modal.open) || !root.isConnected) return;
      if (last) elapsed += Math.min(100, now - last);
      last = now;
      if (training) {
        if (elapsed >= (step === 10 ? 3300 : step < 2 ? 2300 : 1500)) {
          elapsed = 0;
          draw((step + 1) % 11);
        }
      } else {
        while (elapsed >= (step % 90 === 0 ? 1100 : 31)) {
          elapsed -= step % 90 === 0 ? 1100 : 31;
          draw((step + 1) % 360);
        }
      }
      raf = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = 0;
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      play.dataset.active = String(playing);
      zoom.textContent = modal.open ? tr("收起", "Close") : tr("放大", "Expand");
      if (playing && (visible || modal.open) && !document.hidden) raf = requestAnimationFrame(animate);
    }
    function pause() {
      playing = false;
      elapsed = 0;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.onpointerdown = pause;
    slider.oninput = () => {
      pause();
      draw(Number(slider.value));
    };
    modes.forEach(
      (btn) =>
        (btn.onclick = () => {
          pause();
          select(btn.dataset.mode);
        })
    );
    jumps.forEach(
      (btn) =>
        (btn.onclick = () => {
          pause();
          const n = Number(btn.dataset.jump);
          draw(training ? Math.max(0, Math.min(10, step + n)) : n);
        })
    );
    zoom.onclick = () => {
      if (modal.open) {
        modal.close();
        return;
      }
      root.style.minHeight = root.offsetHeight + "px";
      modal.appendChild(panel);
      modal.showModal();
      sync();
      zoom.focus({ preventScroll: true });
    };
    modal.onclose = () => {
      root.prepend(panel);
      root.style.minHeight = "";
      sync();
      zoom.focus({ preventScroll: true });
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.close();
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      sync();
    });
    select(mode);
    sync();
    observer.observe(root);
    globalThis.EasyScenes?.register(root, {
      read: () => [step, modes.findIndex((btn) => btn.dataset.mode === mode)],
      valid: ([x, m]) => x >= 0 && x <= +slider.max && m >= 0 && m < modes.length,
      restore: ([x, m]) => {
        pause();
        select(modes[m].dataset.mode, x);
      },
    });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", pause);
    return () => {
      pause();
      observer.disconnect();
      if (modal.open) modal.close();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", pause);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((stop) => stop());
    cleanup = [...document.querySelectorAll("[data-lora]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else init();
})();
