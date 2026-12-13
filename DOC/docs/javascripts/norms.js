(function () {
  "use strict";
  const eps = 1e-5;
  const kinds = ["axes", "geometry", "running"];
  // Logical order is clip N, time T, channel C. The view always uses this
  // order, including the deliberately swapped-axis counterexample.
  const data = [
    [1, 3, 3, -1, 5, -1, 7, 1],
    [1, 3, -9, -1, 5, -1, 7, 1],
  ];
  const ids = ["A1", "A2", "B1", "B2"];
  const methods = ["BN", "LN", "RMSNorm", "LN(T,C)", "BN(T)"];
  const vectors = [
    [1, 3],
    [5, 7],
    [2, 6],
    [-1, -3],
    [-1, 1],
    [2, 2],
    [0, 0],
    [0.001, 0.003],
  ];
  const rates = [0.5, 1, 0.1, null];
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  function normalize(values, center = true, epsilon = eps) {
    const mu = mean(values);
    const offset = center ? mu : 0;
    const residual = values.map((x) => x - offset);
    const squares = residual.map((x) => x * x);
    const q = mean(squares),
      den = Math.sqrt(q + epsilon);
    const output = residual.map((x) => x / den);
    return { mu, offset, residual, squares, q, den, output };
  }
  function group(batch, mode, cell) {
    const x = data[batch];
    const by = (index) => {
      if (mode === 0) return index % 2; // BN over N,T at a fixed C
      if (mode === 3) return index >> 2; // LN over T,C
      if (mode === 4) return (index >> 1) % 2; // BN with T as channels
      return index >> 1;
    };
    const inside = x.map((_, i) => i).filter((i) => by(i) === by(cell));
    const values = inside.map((i) => x[i]);
    const stats = normalize(values, mode !== 2);
    return { ...stats, inside, values, result: stats.output[inside.indexOf(cell)] };
  }
  function geometry(example, large, shift = 0) {
    const input = vectors[example].map((v) => v + shift),
      epsilon = large ? 1 : eps;
    return { input, epsilon, ln: normalize(input, true, epsilon), rms: normalize(input, false, epsilon) };
  }
  // The two training calls update a cache. The two evaluation calls only read it.
  // Replaying from the beginning ensures that stepping backwards cannot train twice.
  function history(reverse = 0, rate = 0) {
    const a = rates[rate],
      tracking = a !== null;
    let cache = tracking ? { mu: 0, v: 1, parts: [1, 0, 0] } : null;
    return [reverse, 1 - reverse, 0, 1].map((batch, index) => {
      const train = index < 2,
        fresh = group(batch, 0, 0);
      const before = cache;
      const corrected = (fresh.q * fresh.values.length) / (fresh.values.length - 1);
      if (train && tracking) {
        const mix = (x, y) => (1 - a) * x + a * y;
        cache = {
          mu: mix(before.mu, fresh.mu),
          v: mix(before.v, corrected),
          parts: before.parts.map((v, j) => mix(v, +(j === batch + 1))),
        };
      }
      const useBatch = train || !tracking;
      const mu = useBatch ? fresh.mu : cache.mu,
        v = useBatch ? fresh.q : cache.v;
      const result = (fresh.values[0] - mu) / Math.sqrt(v + eps);
      return { train, batch, fresh, before, corrected, cache, useBatch, mu, v, result, a };
    });
  }
  function initial(kind) {
    if (kind === "axes") return { cell: 0, batch: 0, mode: 0 };
    if (kind === "geometry") return { example: 0, large: 0, shift: 0 };
    return { reverse: 0, rate: 0, phase: 0 };
  }
  function advance(kind, state, change) {
    if (kind === "axes") {
      const size = 2 * methods.length;
      const pos = (2 * state.mode + state.batch + change + size) % size;
      return { ...state, mode: Math.floor(pos / 2), batch: pos % 2 };
    }
    const key = kind === "geometry" ? "example" : "phase";
    const n = kind === "geometry" ? vectors.length : 4;
    const next = { ...state, [key]: (state[key] + change + n) % n };
    if (kind === "geometry") next.shift = 0;
    return next;
  }
  const format = (x, d = 4) => {
    if (x === 0) return "0";
    if (Math.abs(x) < 0.0001) {
      const [m, e] = x.toExponential(2).split("e");
      return (Number(m) + "e" + e).replaceAll("-", "−");
    }
    return String(+x.toFixed(d)).replace("-", "−");
  };
  const array = (a) => "(" + a.map((n) => format(n)).join(", ") + ")";
  const tag = (i) => ids[i >> 1] + " · C" + ((i % 2) + 1);
  const which = (b) => (b ? "V" : "U");
  const row = (items, css = "") =>
    `<div class="nrm-stats ${css}">${items.map(([s, v]) => `<span>${s}<strong>${v}</strong></span>`).join("")}</div>`;
  function axes(s, t) {
    const { cell, batch, mode } = s,
      z = group(batch, mode, cell);
    const other = group(1 - batch, mode, cell),
      here = tag(cell);
    const changed = cell === 2,
      seen = z.inside.includes(2);
    const rules = t(
      [
        "固定特征，跨片段和帧",
        "同一帧的两个特征",
        "同一帧，不减均值",
        "同一片段的两帧一起算",
        "把帧号当成了通道",
      ],
      [
        "Fix a feature, pool clips and frames",
        "Use two features in one frame",
        "One frame, skip centering",
        "Pool both frames in one clip",
        "Frame number treated as channel",
      ]
    );
    const center = mode === 2 ? t("不减均值", "No centering") : t("减均值 ", "Subtract ") + format(z.mu);
    const dataLabels = t(["原值", "差值", "平方"], ["Input", "Offset", "Square"]);
    if (mode === 2) dataLabels[1] = t("原样", "As is");
    const cells = data[batch].map((value, i) => {
      const active = i === cell,
        member = z.inside.includes(i);
      return {
        active,
        member,
        value: format(value),
        label: [tag(i), format(value), member ? t("参与统计", "Included") : t("不参与", "Excluded")].join(
          " · "
        ),
      };
    });
    const line = (a, i) =>
      `<div class="nrm-values"><span>${dataLabels[i]}</span>${a.map((v, j) => `<b class="${z.inside[j] === cell ? "nrm-focus" : ""}">${format(v)}</b>`).join("")}</div>`;
    const title = methods[mode] + " · " + rules[mode];
    const art = `<div class="nrm-rule">${title}</div>
      <div class="nrm-values-block" style="--nrm-n:${z.values.length}">${line(z.values, 0)}${line(z.residual, 1)}${line(z.squares, 2)}</div>
      ${row(
        [
          [center, "m = " + format(z.offset)],
          [t("平方均值", "Mean square"), "q = " + format(z.q)],
        ],
        "nrm-two"
      )}
      <div class="nrm-eq">${here} · ${format(z.residual[z.inside.indexOf(cell)])} / ${format(z.den)} ≈ <b>${format(z.result)}</b></div>`;
    const pair = [format(batch ? other.result : z.result), format(batch ? z.result : other.result)];
    const note =
      "U → V · " +
      pair.join(" → ") +
      t("。", " · ") +
      (changed
        ? t(
            "选中了被改写的格子。改选 A1 的 C1 看间接影响。",
            "You selected the edited cell. Choose A1 C1 to see its indirect effect."
          )
        : seen
          ? t(
              "A2 的 C1 参与这次统计，目标值本身没有变。",
              "The group includes A2 C1. The selected input itself stays fixed."
            )
          : t("A2 的 C1 在这组之外，改动传不过来。", "The group excludes A2 C1, so its change stays out."));
    const spoken = [title, which(batch), here, array(z.values), center, "q = " + format(z.q), note].join(
      " · "
    );
    return { cells, art, note, spoken };
  }
  // Orthogonal axes use identical scales. No input point is clipped to the circle.
  function plane(ln, rms, oldL, oldR, label) {
    const pt = (v) => [112 + 58 * v[0], 112 - 58 * v[1]];
    const lnColor = "var(--nrm-v)",
      rmsColor = "var(--nrm-t)";
    function marker(v, rms, ghost) {
      const [x, y] = pt(v);
      const color = rms ? rmsColor : lnColor;
      const style = ghost
        ? 'fill="none" stroke-dasharray="3 2" opacity=".65"'
        : rms
          ? 'fill="' + color + '"'
          : 'fill="none"';
      const radius = ghost ? 11 : 9;
      return rms
        ? `<polygon points="${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}" stroke="${color}" stroke-width="1.6" ${style}/>`
        : `<circle cx="${x}" cy="${y}" r="${radius}" stroke="${color}" stroke-width="${ghost ? 1.6 : 3}" ${style}/>`;
    }
    const ray = (v, c, dash) =>
      `<line x1="112" y1="112" x2="${pt(v)[0]}" y2="${pt(v)[1]}" stroke="${c}" stroke-dasharray="${dash}" stroke-width="2.4"/>`;
    return `<svg role="img" aria-label="${label}" class="nrm-plane" viewBox="0 0 224 224">
      <circle cx="112" cy="112" r="${58 * Math.SQRT2}" fill="currentColor" fill-opacity=".026" stroke="currentColor" stroke-opacity=".38" stroke-width="1.35"/>
      <path d="M 11 112 H 214 M 209 108 L 214 112 209 116 M112 213 V10 M108 15 L112 10 116 15
               M54 108 V116 M170 108 V116 M108 54 H116 M108 170 H116" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.4"/>
      <path d="M22 22 L202 202" stroke="${lnColor}" stroke-dasharray="3 4" opacity=".5" stroke-width="1.4"/>
      <text x="210" y="101" text-anchor="middle" fill="currentColor">z₁</text>
      <text x="129" y="17" text-anchor="middle" fill="currentColor">z₂</text>
      ${marker(oldL, false, true)}${marker(oldR, true, true)}
      ${ray(ln, lnColor, "none")}${ray(rms, rmsColor, "4 3")}
      ${marker(ln, false, false)}${marker(rms, true, false)}
    </svg>`;
  }
  function points(s, t) {
    const { input, ln, rms } = geometry(s.example, s.large, s.shift),
      ref = geometry(0, s.large);
    const inputLabel = t("输入 ", "Input ") + array(input);
    const label = [inputLabel, "LN " + array(ln.output), "RMSNorm " + array(rms.output)].join(" · ");
    const signs = ["○ LN", "◆ RMSNorm"];
    const details = [ln, rms]
      .map(
        ({ output, q }, i) => `<div class="nrm-output">
      <b>${signs[i]}</b><span>q = ${format(q)}</span><strong>${array(output)}</strong></div>`
      )
      .join("");
    const art = `<div class="nrm-rule">${inputLabel}</div><div class="nrm-points">
      ${plane(ln.output, rms.output, ref.ln.output, ref.rms.output, label)}
      <div class="nrm-legend">${details}</div></div>
      <div class="nrm-help">${t("两轴刻度为 ±1。虚线轮廓标出原向量的结果。", "Axis ticks mark ±1. Dotted outlines mark the original outputs.")}</div>`;
    const notes = t(
      [
        "LN 先减 2，第一项变负。RMSNorm 沿输入方向缩放。",
        "两项都加 4，LN 的圆圈不动。RMSNorm 的菱形换了方向。",
        "正倍缩放保持方向。比较两种 ε 下的长度。",
        "整体变号，两个输出都翻到原点对面。",
        "这一对的均值为 0。菱形与圆圈同心。",
        "两个 2 去均值后都变成 0，RMSNorm 还保留共同分量。",
        "输入全是 0。分母由 ε 撑住，两种结果都在原点。",
        "输入很小，ε 的影响显现。留意两点离灰圆有多远。",
      ],
      [
        "LN subtracts 2, making the first entry negative. RMSNorm follows the input direction.",
        "Adding 4 to both entries keeps the LN ring fixed. The RMSNorm diamond turns.",
        "A positive factor preserves direction. Compare lengths at both settings of ε.",
        "Negating the input sends both outputs across the origin.",
        "The input mean is zero. The ring and diamond share a center.",
        "Centering two 2s gives zeros. RMSNorm retains the common component.",
        "All inputs are zero. With ε in each denominator, both outputs are zero.",
        "For tiny inputs ε matters. Compare both points with the gray circle.",
      ]
    );
    const note = s.shift
      ? t(
          "给选中的一对数同时加 " + format(s.shift) + "，LN 减去的均值也多了同样的量。紫圈不动。",
          "Shift both entries by " +
            format(s.shift) +
            ". LN subtracts a mean shifted by exactly that amount, so the ring stays put."
        )
      : notes[s.example];
    return { art, note, spoken: [label, note].join(" · ") };
  }
  function records(s, t) {
    const trial = history(s.reverse, s.rate),
      state = trial[s.phase];
    const { train, cache, fresh, batch, corrected, before, a, useBatch, result, mu, v } = state;
    const phase = train ? t("训练 ", "Train ") + (s.phase + 1) : t("评估", "Eval");
    const title = phase + " · " + which(batch) + " " + array(fresh.values);
    const status = useBatch ? t("用本批", "This batch") : t("读缓存", "Use cache");
    const labels = t(["初始", "U", "V"], ["Start", "U", "V"]);
    const fields = t(["旧值", "本批估计", "新值"], ["Old", "Estimate", "New"]);
    const part = cache ? cache.parts : [0, +(batch === 0), +(batch === 1)];
    const shares = part.map((p) => format(p * 100, 2) + "%");
    const ribbon = cache
      ? `<div class="nrm-help">${t("更新后各自的权重", "Shares in the saved estimates")}</div>
      <div class="nrm-ribbon">${part.map((p) => `<span style="width:${100 * p}%"></span>`).join("")}</div>
      <div class="nrm-parts">${shares.map((p, i) => `<b>${labels[i]} ${p}</b>`).join("")}</div>`
      : "";
    const table =
      cache && train
        ? `<div class="nrm-flow">
      <span></span>${fields.map((s) => `<b>${s}</b>`).join("")}
      <b>μ</b><span>${format(before.mu, 3)}</span><span>${format(fresh.mu, 3)}</span><b>${format(cache.mu, 3)}</b>
      <b>v</b><span>${format(before.v, 3)}</span><span>${format(corrected, 3)}</span><b>${format(cache.v, 3)}</b>
      </div><div class="nrm-help">${t("新值", "New")} = ${format(1 - a)} × ${fields[0]} + ${format(a)} × ${fields[1]}</div>`
        : cache
          ? `<div class="nrm-saved">${t("评估沿用第二次更新后的值。此时只读取，不更新。", "Evaluation keeps both saved estimates fixed after the second training step.")}</div>`
          : `<div class="nrm-saved">${t("不保存任何统计量。训练和评估都看当前四个数。", "No saved statistics. Both training and evaluation read the current four numbers.")}</div>`;
    const boxes = (
      name,
      m,
      var0,
      active
    ) => `<div class="nrm-source${active ? " nrm-active" : ""}"><b>${active ? "✓ " : ""}${name}</b>
        <span>μ = ${m == null ? "–" : format(m)}</span><span>v = ${var0 == null ? "–" : format(var0)}</span></div>`;
    const art = `<div class="nrm-rule">${title}</div>
      <div class="nrm-sources">${boxes(t("本批", "Batch"), fresh.mu, fresh.q, useBatch)}${boxes(t("缓存", "Saved"), cache?.mu, cache?.v, !useBatch)}</div>
      <div class="nrm-eq">${status} · A1 C1 → <b>${format(result)}</b></div>
      ${table}${ribbon}`;
    const note = !cache
      ? t("换一批评估，A1 的输出也会变。", "Switch the evaluation batch and A1’s output changes too.")
      : train
        ? t(
            "本批方差除以 4。送去更新缓存的估计除以 3。",
            "The batch variance divides by 4. The estimate sent to the cache divides by 3."
          )
        : t(
            "U、V 的同伴不同。评估读取同一份缓存，A1 的输出相同。",
            "U and V have different companions. The same saved statistics give A1 the same output."
          );
    return {
      art,
      note,
      spoken: [
        title,
        status,
        "μ " + format(mu),
        "v " + format(v),
        "A1 C1 " + format(result),
        cache ? t("缓存 ", "Saved ") + array([cache.mu, cache.v]) : "",
        note,
      ].join(" · "),
    };
  }
  const render = (kind, s, t) => ({ axes, geometry: points, running: records })[kind](s, t);

  // The two time slices share the same oblique projection. Move their
  // origins apart to see the four entries hidden behind the front face.
  function block(i) {
    const n = i >> 2, frame = (i >> 1) % 2, c = i % 2;
    const at = (x, y) => [100 * x / 316 + "%", 100 * y / 262 + "%"];
    const [x,y] = at(32 + 125*frame + 56*c, 96 - 65*frame + 69*n + 12*c);
    const [u,v] = at(84 + 25*frame + 48*c, 83 - 13*frame + 44*n + 10*c);
    return `<button type="button" data-cell="${i}" style="--x:${x};--y:${y};--u:${u};--v:${v};--order:${8 - 4*frame - n*2 + c}">
      <svg viewBox="0 0 75 69" aria-hidden="true">
        <path class="nrm-lid" d="M1 14L26 1L74 11L49 24Z"/>
        <path class="nrm-edge" d="M49 24L74 11V55L49 68Z"/>
        <path class="nrm-face" d="M1 14L49 24V68L1 58Z"/>
        <path class="nrm-glint" d="M2 14L49 24L73 11M49 24V67" fill="none"/>
        <text x="25" y="47" text-anchor="middle"></text>
        ${i === 2 ? '<circle cx="39" cy="30" r="5" fill="#ff8e35" stroke="#fff" stroke-width="2"/>' : ""}
      </svg></button>`;
  }
  function tensor(t) {
    const name = t("选择张量中的一个数", "Select an entry in the tensor");
    return `<div class="nrm-model">
        <div class="nrm-grid" role="group" aria-label="${name}">
          <svg class="nrm-guide" viewBox="0 0 316 262" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 4" opacity=".55">
              <path d="M33 110l125 -65M137 132l125 -65M33 223l125 -65M137 245l125 -65"/>
            </g>
            <g text-anchor="middle" fill="currentColor" font-size="16" font-weight="600">
              <text x="14" y="141">A1</text><text x="14" y="210">B1</text>
              <text x="300" y="76">A2</text><text x="300" y="145">B2</text>
              <text x="57" y="250">C1</text><text x="113" y="261">C2</text>
              <text x="195" y="22">C1</text><text x="251" y="34">C2</text>
            </g>
          </svg>
          ${data[0].map((_, i) => block(i)).join("")}
        </div>
        <button type="button" class="nrm-fold"></button>
      </div>`;
  }
  // Every output is one component of a normalized vector of length at
  // most sqrt(group size) <= 2. Use the same axis for all five rules.
  function comparison(s) {
    return methods.map((name, mode) => {
      const pair = [0, 1].map(batch => group(batch, mode, s.cell).result);
      const position = x => (x+2)*25;
      return { name, pair, left:position(Math.min(...pair)), width:Math.abs(pair[0]-pair[1])*25,
        current:position(pair[s.batch]), value:format(pair[s.batch], 3) };
    });
  }
  function tracks(t) {
    return `<div class="nrm-tracks" role="group" aria-label="${t("按计算范围比较输出", "Compare outputs by rule")}">
      <div class="nrm-scale"><strong></strong><span><i>−2</i><i>0</i><i>+2</i></span><b>${t("输出","Output")}</b></div>
      ${methods.map((name, i) => `<button type="button" data-key="mode" data-value="${i}">
        <span>${name}</span><span class="nrm-track"><i></i><b></b></span><strong></strong>
        </button>`).join("")}
      <div class="nrm-track-key">${t("线段连接 U 和 V，圆点是当前值。","Line between U and V · dot at current value")}</div>
    </div>`;
  }

  function layout(kind, t) {
    const names = {
      axes: t("谁和谁一起算？", "Which entries count?"),
      geometry: t("同一个点，两种方向", "Two directions"),
      running: t("本批和缓存", "Batch and cache"),
    };
    const option = (key, title, labels) => `<div class="nrm-options" role="group" aria-label="${title}">
      ${labels.map((label, i) => `<button type="button" data-key="${key}" data-value="${i}">${label}</button>`).join("")}</div>`;
    const art = '<div class="nrm-art"></div>';
    let body;
    if (kind === "axes") {
      body = `<div class="nrm-input">${t("只改 A2 的 C1", "Edit A2 · C1 only")}
        ${option("batch", t("改动第二帧", "Edit frame two"), ["U · 3", "V · −9"])}</div>
        <div class="nrm-axis">${tensor(t)}${tracks(t)}</div>
        <div class="nrm-help"><span>${t("目标","Target")}</span><span>${t("参与统计","Included")}</span><span>${t("改动位置","Edited entry")}</span></div>
        ${art}`;
    } else if (kind === "geometry") {
      body =
        option(
          "example",
          t("变换输入", "Transform input"),
          t(
            ["原值", "+4", "×2", "变号", "零均值", "常数", "全零", "极小"],
            ["Original", "+4", "×2", "Negate", "Zero mean", "Equal", "Zeros", "Tiny"]
          )
        ) +
        option("large", t("分母中的常数", "Denominator constant"), ["ε = 10⁻⁵", "ε = 1"]) +
        `<label class="nrm-shift"><span>${t("共同平移", "Common shift")}</span><input type="range" min="-4" max="4" step="0.1" value="0" aria-label="${t("共同平移", "Common shift")}"><b></b></label>` +
        art;
    } else {
      body =
        option("reverse", t("训练批次顺序", "Training order"), ["U → V", "V → U"]) +
        option("rate", t("新数据占比", "Weight on new data"), [
          "α = 0.5",
          "α = 1",
          "α = 0.1",
          t("不缓存", "No cache"),
        ]) +
        option(
          "phase",
          t("训练和评估", "Training and evaluation"),
          t(["训练 1", "训练 2", "评估 U", "评估 V"], ["Train 1", "Train 2", "Eval U", "Eval V"])
        ) +
        art;
    }
    return `<div class="nrm-head"><strong>${names[kind]}</strong><div class="nrm-buttons">
      <button type="button" data-action="prev" aria-label="${t("上一帧", "Previous frame")}">←</button>
      <button type="button" data-action="play"></button>
      <button type="button" data-action="next" aria-label="${t("下一帧", "Next frame")}">→</button>
      <button type="button" data-action="reset">${t("复位", "Reset")}</button>
      </div></div><div class="nrm-body">${body}<div class="nrm-note"></div>
      <span role="status" aria-atomic="true" aria-live="polite" class="nrm-live"></span></div>`;
  }
  function mount(root) {
    const kind = root.dataset.norms;
    if (!kinds.includes(kind)) return () => {};
    const t = (cn, en) => (document.documentElement.lang.startsWith("zh") ? cn : en);
    root.innerHTML = layout(kind, t);
    const $ = (sel) => root.querySelector(sel);
    const options = [...root.querySelectorAll("[data-key]")],
      cells = [...root.querySelectorAll("[data-cell]")];
    const button = $('[data-action="play"]'),
      pref = matchMedia("(prefers-reduced-motion: reduce)");
    let s = initial(kind),
      playing = !pref.matches && !globalThis.EasyMotion?.paused;
    const shift = kind === "geometry" ? $(".nrm-shift input") : null;
    let folded = false, firstView = true;
    function fold(value) {
      folded = value;
      $(".nrm-model").classList.toggle("nrm-closed", folded);
      $(".nrm-fold").textContent = folded ? t("展开两帧", "Separate frames") : t("合成立方体", "Join frames");
    }
    if (kind === "axes") {
      fold(false);
      $(".nrm-fold").onclick = () => { pause(); fold(!folded); };
    }
    let ticks = 0,
      sweep = false;
    let visible = typeof IntersectionObserver === "undefined",
      timer = null;
    const delay = { axes: 3900, geometry: 3800, running: 5100 }[kind];
    function paint(speak = false) {
      const view = render(kind, s, t);
      options.forEach((el) =>
        el.setAttribute("aria-pressed", String(s[el.dataset.key] === +el.dataset.value))
      );
      cells.forEach((el, i) => {
        const cell = view.cells[i];
        el.setAttribute("aria-pressed", String(cell.active));
        el.setAttribute("aria-label", cell.label);
        el.classList.toggle("nrm-in", cell.member);
        el.querySelector("text").textContent = cell.value;
      });
      if (kind === "axes") {
        $(".nrm-scale strong").textContent = tag(s.cell);
        comparison(s).forEach(({ name, pair, left, width, current, value }, i) => {
          const line = $(`[data-key="mode"][data-value="${i}"]`);
          line.style.setProperty("--from", left + "%");
          line.style.setProperty("--span", width + "%");
          line.style.setProperty("--dot", current + "%");
          line.querySelector("strong").textContent = value;
          line.setAttribute("aria-label", name + " · " + tag(s.cell) + " · U " + format(pair[0]) + " · V " + format(pair[1]));
        });
      }
      if (shift) {
        shift.value = s.shift;
        $(".nrm-shift b").textContent = "t = " + format(s.shift);
      }
      $(".nrm-art").innerHTML = view.art;
      $(".nrm-note").textContent = view.note;
      if (speak) $(".nrm-live").textContent = view.spoken;
    }
    function sync() {
      clearInterval(timer);
      button.dataset.playing = String(playing);
      button.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      const glide = shift && !pref.matches;
      if (visible && playing && !document.hidden)
        timer = setInterval(
          () => {
            if (glide) {
              // Show the original for 1.8 s, then shift it to (5,7).
              // Pause/resume retains the intermediate point.
              if (ticks === 0) sweep = s.example === 0 && s.shift === 0;
              ticks++;
              if (ticks < 38) {
                if (sweep && ticks > 18) {
                  s = { ...s, shift: (ticks - 18) / 5 };
                  paint();
                }
                return;
              }
              ticks = 0;
            }
            s = advance(kind, s, 1);
            paint();
          },
          glide ? 100 : delay
        );
    }
    function pause() {
      playing = false;
      if (kind === "axes") $(".nrm-model").classList.toggle("nrm-reveal", false);
      sync();
    }
    function change(state) {
      pause();
      if (kind === "axes") fold(false);
      s = state;
      ticks = 0;
      paint(true);
    }
    button.onclick = () => {
      if (playing) return pause();
      if (kind === "axes") fold(false);
      playing = true;
      sync();
    };
    $('[data-action="reset"]').onclick = () => change(initial(kind));
    $('[data-action="next"]').onclick = () => change(advance(kind, s, 1));
    $('[data-action="prev"]').onclick = () => change(advance(kind, s, -1));
    if (shift) shift.oninput = () => change({ ...s, shift: +shift.value });
    options.forEach(
      (el) =>
        (el.onclick = () => {
          const next = { ...s, [el.dataset.key]: +el.dataset.value };
          if (el.dataset.key === "example") next.shift = 0;
          change(next);
        })
    );
    cells.forEach((el, i) => {
      el.onclick = () => change({ ...s, cell: i });
      el.onkeydown = (event) => {
        const dx = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[event.key];
        if (!dx || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        const next = cells[(i + dx + 8) % 8];
        next.focus();
        next.click();
      };
    });
    const focus = (e) => {
      if (e.target !== button && playing) pause();
    };
    root.addEventListener("focusin", focus);
    pref.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && firstView && kind === "axes") {
              firstView = false;
              $(".nrm-model").classList.toggle("nrm-reveal", playing && !pref.matches);
            }
            sync();
          });
    observer?.observe(root);
    paint();
    sync();
    const fields = Object.keys(s);
    const scale = (key) => key === "shift" ? 10 : 1;
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map((key) => Math.round(s[key] * scale(key))),
      valid: (values) => fields.every((key, i) => {
        const n = values[i];
        if (key === "cell") return n >= 0 && n < cells.length;
        if (key === "shift") return n >= -40 && n <= 40;
        return options.some((el) => el.dataset.key === key && +el.dataset.value * scale(key) === n);
      }),
      restore: (values) =>
        change(Object.fromEntries(fields.map((key, i) => [key, values[i] / scale(key)]))),
    });
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      pref.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
      root.removeEventListener("focusin", focus);
    };
  }
  if (typeof module !== "undefined") {
    module.exports = {
      data,
      eps,
      normalize,
      group,
      comparison,
      geometry,
      history,
      initial,
      advance,
      render,
      layout,
      mount,
    };
    return;
  }
  let dispose = [];
  const start = () => {
    dispose.forEach((fn) => fn());
    dispose = [...document.querySelectorAll("[data-norms]")].map(mount);
  };
  if (typeof document$ !== "undefined") document$.subscribe(start);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
