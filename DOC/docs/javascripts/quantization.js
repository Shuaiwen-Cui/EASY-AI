(() => {
  "use strict";
  // Symmetric signed codebook. Skip the most negative two's-complement code.
  // Use |x| for half-step ties so negative and positive values behave alike.
  function quantize(value, limit, bits) {
    if (!Number.isFinite(value) || !Number.isFinite(limit) || limit <= 0) {
      throw new RangeError("A finite value and positive finite limit are required");
    }
    if (![2, 3, 4].includes(bits)) throw new RangeError("Use 2, 3 or 4 bits");
    const K = 2 ** (bits - 1) - 1;
    const step = limit / K;
    const saturated = Math.min(limit, Math.max(-limit, value));
    const magnitude = Math.floor((Math.abs(saturated) * K) / limit + 0.5);
    const code = magnitude === 0 ? 0 : Math.sign(saturated) * magnitude;
    const restored = (limit * code) / K;
    return {
      value,
      step,
      code,
      restored,
      K,
      clipped: value !== saturated,
      error: restored - value,
      saturated,
    };
  }

  function signal(limit, bits = 3, peak = true) {
    const values = [0.5, -1, 0.5, -1.5, peak ? 6 : 1.5, 1, -0.5, 1.5, -0.5];
    const samples = values.map((v) => quantize(v, limit, bits));
    const mse = (items) => items.reduce((sum, item) => sum + item.error ** 2, 0) / items.length;
    return {
      limit,
      bits,
      peak,
      samples,
      step: samples[0].step,
      K: samples[0].K,
      mse: mse(samples),
      quiet: mse(samples.filter((_, i) => i !== 4)),
      clipped: samples.filter((item) => item.clipped).length,
    };
  }

  function layer(scale, first = 8) {
    if (!Number.isInteger(scale) || scale < 1 || scale > 24) {
      throw new RangeError("The scale must be an integer from 1 to 24");
    }
    const weights = [0.25, 1.5, 3];
    const activations = [first, 1, 1];
    const scaled = [scale * weights[0], weights[1], weights[2]];
    const limit = Math.max(...scaled);
    let exact = 0,
      result = 0,
      error = 0;
    const terms = scaled.map((v, i) => {
      const s = i === 0 ? scale : 1;
      const cell = quantize(v, limit, 3);
      const input = activations[i] / s;
      const original = weights[i] * activations[i];
      const product = cell.restored * input;
      const start = error;
      const delta = product - original;
      exact += original;
      result += product;
      error += delta;
      return { ...cell, original, product, input, start, delta, end: error, effective: cell.restored / s };
    });
    return { scale, first, terms, limit, step: limit / 3, exact, result, error };
  }

  const fmt = (v, digits = 3) => String(+v.toFixed(digits)).replace("-", "−");
  const signed = (v) => (v > 0.0005 ? "+" : "") + fmt(v);
  const purple = "var(--qt-p)",
    teal = "var(--qt-t)",
    orange = "var(--qt-o)";
  const grid = "var(--qt-grid)",
    ink = "currentColor",
    bg = "var(--qt-bg)";
  const line = (x, y, u, v, color, w = 1, attrs = "") =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${w}" ${attrs}/>`;
  const txt = (x, y, text, color = ink, side = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${side}" style="color:${color}">${text}</text>`;
  const svg = (W, H, body, description) =>
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${description}">${body}</svg>`;
  const stat = (label, value, color = ink) => `<div>${label}<b style="color:${color}">${value}</b></div>`;
  const dash = 'stroke-dasharray="4 3"';
  const shape = (x, y, size, color, open) =>
    open
      ? `<circle cx="${x}" cy="${y}" r="${size}" stroke="${color}" stroke-width="2" fill="${bg}"/>`
      : `<rect x="${x - size}" y="${y - size}" width="${size * 2}" height="${size * 2}" rx="1" fill="${color}" stroke="${bg}" stroke-width=".7"/>`;

  function wave(t, data, sample, width) {
    const { samples, limit, K, step } = data;
    const W = Math.max(width, 226),
      left = 36,
      dx = (W - left - 8) / 9;
    const x = (i) => left + (i + 0.5) * dx;
    const y = (v) => 114 - 16 * v;
    let chart = `<g class="qt-levels"><rect x="${left}" y="${y(limit)}" width="${dx * 9}" height="${limit * 32}" rx="3" fill="${teal}" opacity=".065"/>`;
    for (let j = -K; j <= K; j++) {
      const edge = Math.abs(j) === K;
      const h = y(j * step);
      chart += line(
        left,
        h,
        W - 8,
        h,
        edge ? teal : j === 0 ? ink : grid,
        j === 0 ? 1.3 : 1,
        edge ? dash : "",
      );
      if (edge || !j) chart += txt(left - 5, h + 4, fmt(j * step), edge ? teal : ink, "end");
    }
    chart += `</g><rect x="${x(sample) - dx * 0.43}" y="6" width="${dx * 0.86}" height="216" rx="3" fill="${purple}" opacity=".1"/>`;
    const points = (key) => samples.map((v, i) => x(i) + "," + y(v[key])).join(" ");
    chart += `<polyline fill="none" stroke="${purple}" stroke-width="1.7" points="${points("value")}"/>`;
    chart += `<polyline fill="none" stroke="${teal}" stroke-width="1.8" ${dash} points="${points("restored")}"/>`;
    let desc = [];
    samples.forEach((v, i) => {
      const X = x(i),
        Y = y(v.value),
        target = y(v.restored);
      chart += line(X, Y, X, target, v.clipped ? orange : ink, v.clipped ? 3 : 1.1);
      chart += shape(X, Y, i === sample ? 6 : 5, purple, true);
      chart += shape(X, target, i === sample ? 3.9 : 3.1, teal, false);
      if (v.clipped) chart += txt(X + 8, Y - 5, "!", orange);
      chart += txt(X, 239, i + 1, i === sample ? purple : ink);
      desc.push(`${i + 1} · ${fmt(v.value)} → ${fmt(v.restored)}`);
    });
    const item = samples[sample];
    const reason = item.clipped
      ? t("截断", "Clipped")
      : Math.abs(item.error) < 1e-8
        ? t("正好落在格点", "Exact")
        : t("舍入", "Rounded");
    const metrics = [
      stat(t("步长 Δ", "Step Δ"), fmt(step), teal),
      stat(t("其余 8 点 MSE", "Other 8 · MSE"), fmt(data.quiet), purple),
      stat(t("全部 9 点 MSE", "All 9 · MSE"), fmt(data.mse), ink),
    ].join("");
    return {
      plot: `<div class="qt-line"><b>${t("振幅", "Amplitude")} · ${2 * K + 1} ${t("档", "levels")}</b>
        <span style="color:${orange}">${t("截断", "Clipped")} ${data.clipped} / 9</span></div>
        ${svg(W, 247, chart, t("采样点，原值到还原值。", "Samples, original to restored. ") + desc.join(", "))}`,
      details: `<div class="qt-line"><strong>${t("第 ", "Sample ")}${sample + 1}${t(" 点", "")} · ${reason}</strong><span>${t("误差", "Error")} ${signed(item.error)}</span></div>
       <div class="qt-chain">
         ${stat(t("原值", "Original"), fmt(item.value), purple)}
         ${stat(t("限幅后", "Clamped"), fmt(item.saturated), orange)}
         ${stat(t("整数码", "Code"), item.code)}
         ${stat(t("还原值", "Restored"), fmt(item.restored), teal)}
       </div>
       <div class="qt-readings">${metrics}</div>`,
    };
  }

  function waterfall(t, data, width) {
    const { terms, step, limit, result, exact, error } = data;
    const W = Math.max(width, 226);
    const X = (e) => 20 + ((e + 3) * (W - 40)) / 6;
    const Y = (i) => 22 + i * 35;
    const color = (v) => (v < 0 ? purple : teal);
    let chart = "";
    for (let v = -3; v <= 3; v++) {
      chart += line(X(v), 4, X(v), 149, v === 0 ? ink : grid, v === 0 ? 1.4 : 1, v === 0 ? dash : "");
      chart += txt(X(v), 165, signed(v));
    }
    const items = [...terms, { start: 0, end: error, delta: error }];
    items.forEach(({ start, end, delta }, i) => {
      const a = X(start),
        b = X(end),
        y = Y(i);
      chart += `<g class="qt-arrival" style="--qt-order:${i}">`;
      const c = i === 3 ? orange : color(delta);
      const direction = delta > 0 ? 1 : -1;
      if (i < 2) chart += line(b, y, b, Y(i + 1), ink, 1, dash);
      if (i === 2) chart += line(b, y, b, Y(3), orange, 1, dash);
      chart += txt(8, y + 4, i === 3 ? "Σ" : i + 1);
      if (Math.abs(delta) < 1e-8) chart += shape(a, y, 4, c, true);
      else {
        const tip = Math.min(6, Math.abs(a - b) * 0.62);
        chart += line(a, y, b - direction * tip * 0.55, y, c, i === 3 ? 8 : 4);
        chart += `<path d="M${b} ${y} l${-direction * tip} -5 v10 Z" fill="${c}"/>`;
      }
      const right = (delta >= 0 && b + 45 < W) || (delta < 0 && b - 45 < 0);
      chart += txt(right ? b + 7 : b - 7, y - 7, signed(delta), c, right ? "start" : "end");
      chart += "</g>";
    });
    const description = terms.map((v, i) => `${i + 1} · ${signed(v.delta)}`).join(", ");
    const row = (a, b, c, d) => `<span>${a}</span><span>${b}</span><span>${c}</span><span>${d}</span>`;
    const table = terms
      .map((v, i) =>
        row(
          i + 1,
          `${fmt(v.value)} → ${fmt(v.restored)}`,
          fmt(v.input),
          `${fmt(v.original)} → ${fmt(v.product)}`,
        ),
      )
      .join("");
    return {
      plot: `<div class="qt-line"><b>${t("权重上限", "Weight limit")} ${fmt(limit)}</b>
       <b style="color:${teal}">Δ = ${fmt(step)}</b></div>
       <div class="qt-terms">${row(t("路", "ID"), t("缩放 → 还原", "Scaled → Q"), t("输入", "Input"), t("原积 → 新积", "Term → new"))}${table}</div>
       <div class="qt-line"><b>${t("各路误差相加", "Add the signed errors")}</b><span style="color:${orange}">Σ ${t("总误差", "Total")}</span></div>
       ${svg(W, 174, chart, t("各路误差", "Errors by channel") + " " + description + ", Σ " + signed(error))}`,
      details: `<div class="qt-readings">
       ${stat(t("原输出", "Original"), fmt(exact), purple)}
       ${stat(t("量化后", "Quantized"), fmt(result), teal)}
       ${stat(t("总误差", "Total error"), signed(error), orange)}
      </div>
      <div class="qt-note">${t("第一路", "Channel 1")} · ${fmt(terms[0].restored)} × (${fmt(data.first)} / ${data.scale}) = ${fmt(terms[0].product)}</div>`,
    };
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = { quantize, signal, layer, wave, waterfall };
  if (typeof document === "undefined") return;

  function mount(root) {
    const signalScene = root.dataset.quantization === "signal";
    const zh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const name = signalScene ? t("幅度上限 A", "Limit A") : t("缩放倍数 s", "Scale s");
    const presets = signalScene ? [1.5, 3, 6] : [1, 2, 4, 12, 18, 24];
    const min = presets[0],
      max = presets[presets.length - 1],
      stride = signalScene ? 0.5 : 1;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const defaults = { v: min, bits: 3, peak: true, sample: 0, first: 8 };
    const state = { ...defaults };
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer,
      active = true;
    root.classList.add("ai-act");
    root.setAttribute("role", "group");
    root.setAttribute(
      "aria-label",
      signalScene
        ? t("声音采样的均匀量化", "Uniform quantization of a sound wave")
        : t("通道缩放和输出误差", "Channel scaling and output error"),
    );
    const buttons = (values, field, caption) =>
      values
        .map((v) => `<button type="button" data-qt="${field}" data-pick="${v}">${caption(v)}</button>`)
        .join("");
    const group = (label, items) => `<div class="qt-group" role="group" aria-label="${label}">${items}</div>`;
    const signalOptions =
      group(
        t("位数", "Bits"),
        buttons([2, 3, 4], "bits", (v) => v + t(" 位", " bits")),
      ) +
      `<label>${t("第 5 点", "Sample 5")}<select data-peak><option value="6">6</option><option value="1.5">1.5</option></select></label>
       <label>${t("跟踪点", "Track")}<select data-sample>${Array.from({ length: 9 }, (_, i) => `<option value="${i}">${i + 1}</option>`).join("")}</select></label>`;
    const layerOptions = group(
      t("输入向量", "Input vector"),
      buttons([8, 2, -2], "first", (v) => `x = (${fmt(v)}, 1, 1)`),
    );
    root.innerHTML = `
      <div class="qt-header">
        <button class="qt-play" type="button"></button>
        <label><b></b><input type="range" aria-label="${name}" min="${min}" max="${max}" step="${stride}"></label>
        <button data-reset type="button">${t("复位", "Reset")}</button>
      </div>
      <div class="qt-controls">
        ${group(
          name,
          buttons(presets, "v", (v) => `${signalScene ? "A" : "s"}=${v}`),
        )}
        ${signalScene ? signalOptions : layerOptions}
      </div>
      ${
        signalScene
          ? `<div class="qt-key">
        <span style="color:${purple}">○ ${t("原值", "Original")}</span>
        <span style="color:${teal}">■ ${t("还原值", "Restored")}</span>
        <span style="color:${orange}">! ${t("超出范围", "Clipped")}</span></div>`
          : ""
      }
      <div class="qt-plot"></div>
      <div class="qt-details"></div>`;
    const get = (selector) => root.querySelector(selector);
    const play = get(".qt-play"),
      slider = get("input"),
      plot = get(".qt-plot"),
      details = get(".qt-details");
    const head = get(".qt-header b"),
      marks = root.querySelectorAll("[data-qt]");
    const peak = get("[data-peak]"),
      sample = get("[data-sample]");
    function render() {
      slider.value = state.v;
      head.textContent = (signalScene ? "A" : "s") + " = " + state.v;
      marks.forEach((b) => b.setAttribute("aria-pressed", String(state[b.dataset.qt] === +b.dataset.pick)));
      if (signalScene) {
        peak.value = state.peak ? "6" : "1.5";
        sample.value = String(state.sample);
      }
      const frame = signalScene
        ? wave(t, signal(state.v, state.bits, state.peak), state.sample, plot.clientWidth)
        : waterfall(t, layer(state.v, state.first), plot.clientWidth);
      plot.innerHTML = frame.plot;
      details.innerHTML = frame.details;
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      details.setAttribute("aria-live", playing ? "off" : "polite");
      root.classList.toggle("qt-live", playing && visible && !document.hidden);
      if (!playing || !visible || document.hidden) return;
      const delay = presets.includes(state.v) ? 2400 : 1050;
      timer = setTimeout(() => {
        const old = state.v;
        state.v = old === max ? min : old + stride;
        plot.style.setProperty("--qt-ratio", old === max ? 1 : old / state.v);
        render();
        sync();
      }, delay);
    }
    function pause() {
      playing = false;
      plot.style.setProperty("--qt-ratio", "1");
      sync();
    }
    function pauseForControl() {
      if (playing) pause();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.onpointerdown = pauseForControl;
    slider.oninput = () => {
      pause();
      state.v = +slider.value;
      render();
    };
    marks.forEach(
      (b) =>
        (b.onclick = () => {
          pause();
          state[b.dataset.qt] = +b.dataset.pick;
          render();
        }),
    );
    if (signalScene) {
      sample.onpointerdown = peak.onpointerdown = pauseForControl;
      sample.onchange = () => {
        pause();
        state.sample = +sample.value;
        render();
      };
      peak.onchange = () => {
        pause();
        state.peak = peak.value === "6";
        render();
      };
    }
    get("[data-reset]").onclick = () => {
      pause();
      Object.assign(state, defaults);
      render();
    };
    const observer = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    let width = plot.clientWidth;
    const resize = new ResizeObserver(() => {
      if (active && width !== plot.clientWidth) {
        width = plot.clientWidth;
        plot.style.setProperty("--qt-ratio", "1");
        render();
      }
    });
    observer.observe(root);
    resize.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    // Encode the slider as an integer count of half units or whole units.
    globalThis.EasyScenes?.register(root, {
      read: () => signalScene
        ? [state.v / stride, state.bits, +state.peak, state.sample]
        : [state.v, state.first],
      valid: ([x, a, high, index]) =>
        x * stride >= min && x * stride <= max && (signalScene
          ? [2, 3, 4].includes(a) && [0, 1].includes(high) && index >= 0 && index < 9
          : [8, 2, -2].includes(a)),
      restore: ([x, a, high, index]) => {
        pause();
        state.v = x * stride;
        if (signalScene) Object.assign(state, { bits: a, peak: Boolean(high), sample: index });
        else state.first = a;
        render();
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-quantization]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
