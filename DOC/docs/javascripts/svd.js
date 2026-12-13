/* Every position uses the same coordinates as the derivation. No charting runtime. */
(() => {
  "use strict";
  const angle = (deg) => (Math.PI * deg) / 180;
  const unit = (deg) => [Math.cos(angle(deg)), Math.sin(angle(deg))];
  const scale = (a, v) => v.map((x) => x * a);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const rot = ([x, y], deg) => {
    const [c, s] = unit(deg);
    return [x * c - y * s, x * s + y * c];
  };
  const clip = (t) => Math.max(0, Math.min(1, t));
  const fmt = (v, n = 2) => String(+v.toFixed(n)).replace("-", "−");
  const pair = (v) => "(" + v.map((x) => fmt(x)).join(", ") + ")";
  const U1 = unit(-45),
    U2 = unit(45),
    V1 = unit(45),
    V2 = unit(135);
  function steps(t, probe) {
    const a = -45 * clip(t / 100),
      stretch = 1 + 2 * clip(t / 100 - 1),
      b = -45 * clip(t / 100 - 2);
    const transform = (v) => {
      const [x, y] = rot(v, a);
      return rot([stretch * x, y], b);
    };
    const x = unit(probe);
    return { a, stretch, b, x, y: transform(x), first: transform(V1), second: transform(V2), transform };
  }
  function rank(phi, minor) {
    const dir = unit(phi - 45);
    const project = (v) => scale(dot(dir, v), dir);
    const first = scale(3, U1),
      second = scale(minor, U2);
    const loss = (v) => Math.max(0, dot(v, v) - dot(dir, v) ** 2);
    const d1 = loss(first),
      d2 = loss(second);
    return {
      dir,
      project,
      first,
      second,
      d1,
      d2,
      total: d1 + d2,
      radius: Math.hypot(dot(dir, first), dot(dir, second)),
    };
  }
  function mix(count) {
    return { keep1: (100 - count) / 100, keep2: (9 * count) / 100 };
  }

  const purple = "var(--sv-p)",
    teal = "var(--sv-t)",
    amber = "var(--sv-o)",
    bg = "var(--sv-bg)";
  const px = (x) => +(138 + 40 * x).toFixed(3),
    py = (y) => px(-y);
  const line = (v, w, col, weight, extra = "") =>
    `<line x1="${px(v[0])}" y1="${py(v[1])}" x2="${px(w[0])}" y2="${py(w[1])}" stroke="${col}" stroke-width="${weight}" ${extra}/>`;
  const point = (v, col, size, shape = "circle", fill = col) => {
    const x = px(v[0]),
      y = py(v[1]);
    const attr = `fill="${fill}" stroke="${col}" stroke-width="1.8"`;
    if (shape === "circle") return `<circle cx="${x}" cy="${y}" r="${size}" ${attr}/>`;
    return `<rect x="${x - size}" y="${y - size}" width="${2 * size}" height="${2 * size}" transform="rotate(${shape === "square" ? 0 : 45} ${x} ${y})" ${attr}/>`;
  };
  const rule = (v, col, shape, extra = "") =>
    line(scale(-1, v), v, col, 1, 'opacity=".45"') +
    line([0, 0], v, col, 2.6, extra) +
    point(v, col, 4, shape);
  function plane(body, description) {
    let grid = "";
    for (let i = -3; i <= 3; i++) {
      const c = i ? "var(--sv-grid)" : "currentColor",
        attr = i ? 'opacity=".58"' : 'opacity=".38"';
      grid += line([i, -3.2], [i, 3.2], c, 1, attr) + line([-3.2, i], [3.2, i], c, 1, attr);
    }
    return `<svg viewBox="0 0 276 276" role="img" aria-label="${description}">
      ${grid}<path d="M261 134l6 4 -6 4 M134 15l4 -6 4 6" fill="none" stroke="currentColor" opacity=".6"/>
      <text x="179" y="152" text-anchor="middle">1</text><text x="130" y="102" text-anchor="end">1</text>
      ${body}
    </svg>`;
  }
  // The two image vectors are columns in the v basis. Their image of a
  // circle is an ellipse or, when one stretch vanishes, a line segment.
  function rim(first, second) {
    const at = (deg) => {
      const [c, s] = unit(deg);
      return first.map((x, i) => x * c + second[i] * s);
    };
    const arc = Array.from({ length: 120 }, (_, i) => {
      const [x, y] = at(i * 3);
      return `${i ? "L" : "M"}${px(x)} ${py(y)}`;
    }).join("");
    const beads = Array.from({ length: 16 }, (_, i) =>
      point(at(22.5 * i), "currentColor", 1.4, "circle", bg),
    ).join("");
    return `<path d="${arc}Z" fill="${teal}" fill-opacity=".08" stroke="currentColor" stroke-opacity=".65" stroke-width="1.5"/><g opacity=".66">${beads}</g>`;
  }
  const row = (label, value, col = "currentColor") =>
    `<div class="sv-row"><span style="color:${col}">${label}</span><b>${value}</b></div>`;
  const track = (segments) =>
    `<div class="sv-track" aria-hidden="true">${segments.map(([v, c]) => `<span style="width:${v * 100}%;background:${c}"></span>`).join("")}</div>`;

  function stages(t, v, probe) {
    const { a, stretch, b, x, y, first, second } = steps(v, probe);
    const phase = Math.ceil(v / 100);
    const caption = [
      t("从单位圆出发", "Start on the unit circle"),
      t("Vᵀ · 转动输入", "Vᵀ · Turn the input"),
      t("Σ · 横向伸长", "Σ · Stretch across"),
      t("U · 转动输出", "U · Turn the output"),
    ][phase];
    const nums = [fmt(a, 1) + "°", "×" + fmt(stretch), fmt(b, 1) + "°"];
    const bands = ["Vᵀ", "Σ", "U"]
      .map((m, i) => `<div class="${phase === i + 1 ? "sv-now" : ""}">${m}<b>${nums[i]}</b></div>`)
      .join("");
    const body =
      `<circle cx="138" cy="138" r="40" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="3 4"/>` +
      rim(first, second) +
      rule(first, purple, "circle") +
      rule(second, teal, "square", 'stroke-dasharray="6 3"') +
      point(y, amber, 6.8, "diamond", "none");
    const alt =
      t("圆点在", "Circle at") +
      " " +
      pair(first) +
      ", " +
      t("方块在", "square at") +
      " " +
      pair(second) +
      ", " +
      t("菱形在", "diamond at") +
      " " +
      pair(y);
    return {
      caption,
      plot: plane(body, alt),
      details:
        `<div class="sv-bands">${bands}</div>` +
        row(t("● 第一根长度", "● First length"), fmt(Math.hypot(...first)), purple) +
        row(t("■ 第二根长度", "■ Second length"), fmt(Math.hypot(...second)), teal) +
        row(t("◇ 输入", "◇ Input"), pair(x), amber) +
        row(t("◇ 当前点", "◇ Current"), pair(y), amber),
    };
  }
  function lossCurve(t, phi, minor, total) {
    // Keep a fixed vertical scale even when both singular values coincide.
    const y = (v) => +(70 - 6.4 * v).toFixed(3);
    const arc = Array.from({ length: 91 }, (_, i) => {
      const [c, s] = unit(2 * i);
      return `${i ? "L" : "M"}${28 + 2 * i} ${y((3 * s) ** 2 + (minor * c) ** 2)}`;
    }).join("");
    const alt =
      t("转角与误差平方和", "Angle and sum of squares") +
      " " +
      phi +
      "° → " +
      fmt(total, 4) +
      ", " +
      t("最小", "min") +
      " " +
      minor ** 2 +
      ", " +
      t("最大", "max") +
      " 9";
    return `<svg class="sv-curve" viewBox="0 0 236 94" role="img" aria-label="${alt}">
      <path d="M28 12.4H208M118 12.4V70M28 41.2H208" fill="none" stroke="currentColor" opacity=".26" stroke-dasharray="2 3"/>
      <path d="M28 8V70H212" fill="none" stroke="currentColor" opacity=".6"/>
      <g text-anchor="middle"><text x="14" y="17">9</text><text x="14" y="74">0</text>
        <text x="28" y="87">0°</text><text x="118" y="87">90°</text><text x="208" y="87">180°</text></g>
      <path d="${arc}" fill="none" stroke="${amber}" stroke-width="2.2"/>
      <path d="M${28 + phi} ${y(total)}V70" stroke="currentColor" stroke-dasharray="3 2"/>
      <circle cx="${28 + phi}" cy="${y(total)}" fill="${bg}" stroke="${amber}" stroke-width="2.8" r="4"/>
    </svg>`;
  }
  function shadow(t, phi, minor) {
    const { dir, project, first, second, d1, d2, total, radius } = rank(phi, minor);
    let body =
      rim(first, second) +
      rule(first, purple, "circle") +
      rule(second, teal, "square", 'stroke-dasharray="6 3"');
    body +=
      line(scale(-3.25, dir), scale(3.25, dir), amber, 1.5, 'stroke-dasharray="3 3"') +
      line(scale(-radius, dir), scale(radius, dir), amber, 5, 'opacity=".76" stroke-linecap="round"');
    for (const [q, c, shape] of [
      [first, purple, "circle"],
      [second, teal, "square"],
    ]) {
      const foot = project(q);
      const delta = q.map((x, i) => x - foot[i]);
      const length = Math.hypot(...delta);
      if (length > 0.42) {
        const normal = scale(0.21 / length, delta);
        const along = scale(dot(dir, q) >= 0 ? -0.21 : 0.21, dir);
        const a = foot.map((x, i) => x + normal[i]);
        const b = foot.map((x, i) => x + along[i]);
        const corner = a.map((x, i) => x + along[i]);
        body += line(a, corner, c, 1.4) + line(corner, b, c, 1.4);
      }
      body += line(q, foot, c, 2, 'stroke-dasharray="3 2"') + point(foot, c, 3.5, shape, bg);
    }
    const alt =
      t("投影轴从 u₁ 逆时针转过", "Ruler turned counterclockwise from u₁ by") +
      " " +
      phi +
      "°, " +
      t("两个垂足", "Projected points") +
      " " +
      pair(project(first)) +
      ", " +
      pair(project(second));
    const caption = t("只能沿橙线输出", "Keep only the orange line");
    return {
      caption,
      plot: plane(body, alt),
      details:
        row(t("● 距离²", "● Distance²"), fmt(d1, 4), purple) +
        row(t("■ 距离²", "■ Distance²"), fmt(d2, 4), teal) +
        row(t("误差平方和", "Sum of squares"), fmt(total, 4)) +
        track([
          [d1 / (9 + minor ** 2), purple],
          [d2 / (9 + minor ** 2), teal],
        ]) +
        row(t("总能量", "Total energy"), 9 + minor ** 2) +
        row(t("保留比例", "Retained"), fmt((100 * radius ** 2) / (9 + minor ** 2), 2) + "%") +
        `<div class="sv-unit">${t("误差平方和随转角变化", "Sum of squares by angle")}</div>` +
        lossCurve(t, phi, minor, total),
    };
  }
  function sample(t, count) {
    const { keep1, keep2 } = mix(count);
    const cells = Array.from({ length: 100 }, (_, i) => {
      const x = (i % 10) * 21 + 10.5,
        y = Math.floor(i / 10) * 21 + 10.5;
      return i < count
        ? `<circle cx="${x}" cy="${y}" r="6.6" fill="${purple}"/>`
        : `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="1" fill="${teal}"/>`;
    }).join("");
    const alt = t("100 次落笔中", "Out of 100 strokes,") + " " + count + " × v₁, " + (100 - count) + " × v₂";
    const verdict =
      keep1 === keep2
        ? t("所有方向打平", "Every line ties")
        : t("误差最小", "Minimum loss") + " · " + (keep1 < keep2 ? "u₁" : "u₂");
    return {
      caption: t("100 次落笔", "100 strokes"),
      plot: `<svg viewBox="0 0 210 210" role="img" aria-label="${alt}">${cells}</svg>`,
      details:
        row("● v₁", count, purple) +
        row("■ v₂", 100 - count, teal) +
        `<div class="sv-unit">${t("平均误差平方 · 0 到 9", "Mean squared loss · 0 to 9")}</div>` +
        row(t("留 u₁", "Keep u₁"), "1 × " + fmt(1 - count / 100) + " = " + fmt(keep1)) +
        track([[keep1 / 9, teal]]) +
        row(t("留 u₂", "Keep u₂"), "9 × " + fmt(count / 100) + " = " + fmt(keep2)) +
        track([[keep2 / 9, purple]]) +
        `<div class="sv-verdict">${verdict}</div>`,
    };
  }

  const config = (t) => ({
    steps: {
      draw: stages,
      name: t("圆怎样变成椭圆", "From circle to ellipse"),
      label: t("变换进度", "Transformation progress"),
      marks: [0, 100, 200, 300],
      titles: [t("起点", "Start"), "Vᵀ", "Σ", "U"],
      extra: [0, 45, 90, 135],
      extraLabel: t("◇ 输入角", "◇ Input angle"),
      suffix: "°",
      start: 0,
      value: (v) => fmt(v / 100) + " / 3",
      delay: 42,
      step: 2,
    },
    rank: {
      draw: shadow,
      name: t("保留一条输出直线", "Keep one output line"),
      label: t("直线相对第一根轴的转角", "Line rotation from the first axis"),
      marks: [0, 45, 90, 135, 180],
      extra: [1, 0, 3],
      extraLabel: "σ₂",
      suffix: "",
      start: 1,
      value: (v) => v + "°",
      delay: 45,
      step: 1,
    },
    mix: {
      draw: sample,
      name: t("输入比例改变最佳直线", "The input mix changes the best line"),
      label: t("输入 v₁ 的比例", "Share of v₁"),
      marks: [0, 5, 10, 50, 100],
      extra: [],
      value: (v) => v + "%",
      delay: 68,
      step: 1,
    },
  });
  if (typeof module !== "undefined" && module.exports) module.exports = { steps, rank, mix, config };
  if (typeof document === "undefined") return;
  function mount(root) {
    const zh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const key = root.dataset.svd,
      info = config(t)[key];
    const { name, label, marks, extra, draw } = info;
    const max = marks[marks.length - 1],
      state = { v: 0, extra: info.start };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      active = true,
      timer;
    const group = (name, field, values, title) =>
      `<div class="sv-set" role="group" aria-label="${name}">${field === "extra" ? `<b>${name}</b>` : ""}${values.map((v, i) => `<button type="button" data-sv="${field}" data-num="${v}">${title(v, i)}</button>`).join("")}</div>`;
    root.classList.add("ai-act");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", name);
    root.innerHTML = `
       <div class="sv-head">
         <button class="sv-play" type="button"></button>
         <label><b></b><input type="range" min="0" max="${max}" step="1" aria-label="${label}"></label>
         <button data-reset type="button">${t("复位", "Reset")}</button>
       </div>
       <div class="sv-controls">
         ${group(label, "v", marks, (v, i) => (info.titles ? info.titles[i] : info.value(v)))}
         ${extra.length ? group(info.extraLabel, "extra", extra, (v) => v + info.suffix) : ""}
       </div>
       <div class="sv-caption"></div>
       <div class="sv-box">
         <div class="sv-plot"></div>
         <div class="sv-details"></div>
       </div>`;
    const get = (s) => root.querySelector(s);
    const play = get(".sv-play"),
      slider = get("input"),
      title = get(".sv-caption"),
      value = get(".sv-head b"),
      plot = get(".sv-plot"),
      details = get(".sv-details"),
      buttons = root.querySelectorAll("[data-sv]");
    function render() {
      slider.value = state.v;
      value.textContent = (key === "mix" ? "v₁ · " : key === "rank" ? "φ = " : "") + info.value(state.v);
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(state[b.dataset.sv] === +b.dataset.num)));
      const frame = draw(t, state.v, state.extra);
      if (title.textContent !== frame.caption) title.textContent = frame.caption;
      slider.setAttribute("aria-valuetext", frame.caption + ", " + value.textContent);
      plot.innerHTML = frame.plot;
      details.innerHTML = frame.details;
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      details.setAttribute("aria-live", playing ? "off" : "polite");
      if (!active || !playing || document.hidden || !visible) return;
      const delay = marks.includes(state.v) ? (state.v === max ? 3300 : 1800) : info.delay;
      timer = setTimeout(() => {
        state.v = state.v === max ? 0 : Math.min(max, state.v + info.step - (state.v % info.step));
        render();
        sync();
      }, delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.onpointerdown = slider.onfocus = pause;
    slider.oninput = () => {
      pause();
      state.v = +slider.value;
      render();
    };
    buttons.forEach(
      (b) =>
        (b.onclick = () => {
          pause();
          state[b.dataset.sv] = +b.dataset.num;
          render();
        }),
    );
    get("[data-reset]").onclick = () => {
      pause();
      state.v = 0;
      state.extra = info.start;
      render();
    };
    const observer = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => extra.length ? [state.v, state.extra] : [state.v],
      valid: ([v, option]) => v >= 0 && v <= max && (!extra.length || extra.includes(option)),
      restore([v, option]) {
        pause();
        state.v = v;
        state.extra = option;
        render();
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-svd]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
