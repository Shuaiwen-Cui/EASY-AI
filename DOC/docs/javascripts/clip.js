(function () {
  "use strict";
  // A row is an image, a column a caption. The two towers below are fixed
  // lookups for this example. Their projected vectors are the inputs to this demonstration.
  const ids = "ABC",
    idx = [0, 1, 2],
    kinds = ["pairs", "temperature", "labels"];
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const dot = (a, b) => sum(a.map((x, i) => x * b[i]));
  function unit(a) {
    const length = Math.hypot(...a);
    if (!length) throw new RangeError("A zero vector has no direction");
    return a.map((x) => x / length);
  }
  const table = (fn) => idx.map((i) => idx.map((j) => fn(i, j)));
  const swap = (a) => table((i, j) => a[j][i]);
  function direction(z, mask) {
    const count = sum(mask);
    if (!count) throw new RangeError("Each row and column needs a positive pair");
    const target = mask.map((y) => y / count);
    const m = Math.max(...z),
      exp = z.map((x) => Math.exp(x - m)),
      den = sum(exp);
    const p = exp.map((v) => v / den);
    return {
      p,
      target,
      loss:
        Math.log(den) -
        dot(
          target,
          z.map((x) => x - m)
        ),
    };
  }
  function evaluate(z, mask) {
    const row = z.map((r, i) => direction(r, mask[i]));
    const ct = swap(mask),
      col = swap(z).map((r, j) => direction(r, ct[j]));
    const avg = (a) => sum(a.map((x) => x.loss)) / 3;
    const loss = (avg(row) + avg(col)) / 2;
    const grad = table((i, j) => (row[i].p[j] - row[i].target[j] + (col[j].p[i] - col[j].target[i])) / 6);
    return { row, col, loss, grad };
  }
  function batch({ b = 1, mask = 0, setup = 0, scale = 1, angle = 0 } = {}) {
    const collapsed = setup === 2;
    const raw = [[5, 0], setup === 1 ? [4, 3] : [3, 4], [-5, 0]].map((a) =>
      (collapsed ? [5, 0] : a).map((x) => x * scale)
    );
    const images = raw.map(unit);
    const texts = collapsed
      ? idx.map(() => [1, 0])
      : [
          [1, 0],
          [Math.sin(angle), Math.cos(angle)],
          [-1, 0],
        ];
    const cosine = table((i, j) => dot(images[i], texts[j]));
    const z = table((i, j) => cosine[i][j] * b * Math.LN2);
    const yes = table((i, j) =>
      Number(i === j || (mask >= 1 && i === 0 && j === 1) || (mask === 2 && i === 1 && j === 0))
    );
    return { raw, images, texts, cosine, z, yes, ...evaluate(z, yes) };
  }
  // Each playback step changes which scores or labels are under inspection.
  const rounds = [
    [1, 0],
    [1, 1],
    [4, 0],
    [4, 1],
    [3, 1],
    [3, 2],
  ];
  function initial(kind) {
    if (kind === "pairs") return { cell: 0, scale: 1 };
    if (kind === "temperature") return { pick: 0, axis: 0, b: 1, setup: 0 };
    return { cell: 1, mask: 0, angle: 0 };
  }
  function advance(kind, s, n) {
    if (kind === "pairs") return { ...s, cell: (s.cell + 9 + n) % 9 };
    if (kind === "temperature") {
      const k = (2 * s.pick + s.axis + 6 + n) % 6;
      return { ...s, pick: Math.floor(k / 2), axis: k % 2 };
    }
    const index = rounds.findIndex(([cell, mask]) => s.cell === cell && s.mask === mask);
    const [cell, mask] = rounds[index < 0 ? (n === 1 ? 0 : 5) : (index + n + 6) % 6];
    return { ...s, cell, mask };
  }
  function select(kind, s, k) {
    if (kind === "temperature") return { ...s, pick: s.axis ? k % 3 : Math.floor(k / 3) };
    return { ...s, cell: k };
  }
  const fmt = (x, d = 4) => String(+x.toFixed(d)).replace("-", "−");
  const vec = (a) => "(" + a.map((x) => fmt(x)).join(", ") + ")";
  const pct = (x) => (x * 100).toFixed(1) + "%";
  const sign = (x) => (x < 0 ? "(" + fmt(x) + ")" : fmt(x));
  const card = (label, value) => `<span>${label}<b>${value}</b></span>`;
  const shape = (i, alt = false) => {
    const form =
      i === 0 || (i === 1 && alt)
        ? '<circle cx="24" cy="24" r="19"/><path d="M11 21Q14 11 24 11" />'
        : i === 1
          ? '<rect x="6" y="6" width="36" height="36" rx="4"/><path d="M12 24V12H25"/>'
          : '<path d="M24 3L46 42H2Z"/><path d="M13 34L24 14"/>';
    return `<svg aria-hidden="true" viewBox="0 0 48 48" class="clp-shape clp-s${i}">${form}</svg>`;
  };
  const names = (t, alt) => ({
    images: t(
      ["绿圆片", alt ? "蓝圆片" : "蓝方块", "橙三角"],
      ["Green disc", alt ? "Blue disc" : "Blue square", "Orange triangle"]
    ),
    captions: t(
      ["绿圆片", alt ? "圆片" : "蓝方块", "橙三角"],
      ["Green disc", alt ? "Disc" : "Blue square", "Orange triangle"]
    ),
  });

  function compass(a, b, s, label) {
    const R = 68;
    const p = (v) => [82 + v[0] * R, 82 - v[1] * R];
    const [x, y] = p(a),
      [u, v] = p(b),
      [h, k] = p(b.map((c) => c * s));
    const line = (x, y, u, v, c, w, d = "") =>
      `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${w}" ${d}/>`;
    return `<svg viewBox="0 0 164 164" class="clp-compass" role="img" aria-label="${label}">
        <circle cx="82" cy="82" r="68" fill="none" stroke="currentColor" stroke-opacity=".33" stroke-dasharray="3 3"/>
        <g opacity=".23">${line(2, 82, 162, 82, "currentColor", 1.5)}${line(82, 2, 82, 162, "currentColor", 1.5)}</g>
        ${line(x, y, h, k, "currentColor", 1.8, 'stroke-dasharray="4 3"')}
        ${line(82, 82, x, y, "var(--clp-i)", 7)}
        <circle cx="${x}" cy="${y}" r="8" fill="var(--clp-i)"/>
        ${line(82, 82, u, v, "var(--clp-t)", 3, 'stroke-dasharray="6 3"')}
        <rect x="${u - 5}" y="${v - 5}" width="10" height="10" stroke="var(--md-default-bg-color)" stroke-width="1.7" fill="var(--clp-t)"/>
        <circle cx="${h}" cy="${k}" r="11" fill="none" stroke="var(--clp-p)" stroke-width="3"/>
        <circle cx="82" cy="82" r="3.8" fill="currentColor"/>
      </svg>`;
  }
  const chip = (text, hot = false) => `<span class="clp-chip${hot ? " clp-strong" : ""}">${text}</span>`;
  function pairs(s, m, t, i, j, names) {
    const a = m.images[i],
      b = m.texts[j],
      v = m.cosine[i][j],
      id = ids[i] + (j + 1);
    const label =
      t("图向量", "Image") +
      " " +
      vec(a) +
      " · " +
      t("文向量", "Text") +
      " " +
      vec(b) +
      " · " +
      t("投影", "Projection") +
      " " +
      fmt(v);
    const product = idx
      .slice(0, 2)
      .map((k) => sign(a[k]) + "×" + sign(b[k]))
      .join(" + ");
    const art = `<div class="clp-towers">
       <div class="clp-tower">${shape(i)}<strong>${ids[i]} · ${names.images[i]}</strong>
       <span>${vec(m.raw[i])}</span><b>↓ ${vec(a)}</b></div>
       ${compass(a, b, v, label)}
       <div class="clp-tower"><div class="clp-bubble">${names.captions[j]}</div>
       <strong>${t("句 ", "Text ")}${j + 1}</strong><span>${vec(b)}</span><b>↓ ${vec(b)}</b></div>
    </div><div class="clp-eqn">${chip(id)} ${product} = <b>${fmt(v)}</b></div>`;
    const note =
      v === 1
        ? t("两根线重合，投影落在文字端点。", "The two directions coincide. The ring lands on the text tip.")
        : v === 0
          ? t("两根线垂直。紫圈回到原点。", "The directions are perpendicular. The ring is at the origin.")
          : v < 0
            ? t(
                "紫圈在文字方向的反面，分数为负。",
                "The ring falls behind the origin along the text axis, giving a negative score."
              )
            : t(
                "从图像端点向文字轴作垂线，紫圈标出投影。",
                "Drop a perpendicular from the image tip to the text axis. The ring marks the projection."
              );
    return { art, note, spoken: id + " · " + label + " · " + note };
  }
  function temperature(s, m, t) {
    const k = s.pick,
      vertical = !!s.axis;
    const id = vertical ? String(k + 1) : ids[k];
    const data = vertical ? m.col[k] : m.row[k];
    const name = (vertical ? t("第 ", "Column ") : t("第 ", "Row ")) + id + t(vertical ? " 列" : " 行", "");
    const score = vertical ? swap(m.cosine)[k] : m.cosine[k];
    const values = score.map((c) => 2 ** (c * s.b));
    const numbers = data.p
      .map((p, a) => {
        const tag = vertical ? ids[a] : a + 1;
        return `<div class="clp-weight${a === k ? " clp-key" : ""}">
        <b>${tag}</b><span>${fmt(values[a], 4)}</span>
        <span class="clp-track"><i style="width:${100 * p}%"></i></span><b>${pct(p)}</b></div>`;
      })
      .join("");
    const title =
      chip(name, true) +
      " " +
      t("权重", "Weight") +
      " = 2<sup>b × S</sup> · " +
      t("总和 ", "Sum ") +
      fmt(sum(values), 4);
    const facts = [t("配对概率", "Pair"), t("此题损失", "This loss"), t("六题平均", "Mean loss")];
    const art = `<div class="clp-eqn">${title}</div>${numbers}
      <div class="clp-stats">${card(facts[0], fmt(data.p[k]))}${card(facts[1], fmt(data.loss))}${card(facts[2], fmt(m.loss))}</div>`;
    const note =
      s.setup === 2
        ? t(
            "所有图文都指向右。每题均分，改温度也分不开。",
            "All vectors point right. The three choices stay tied at every temperature."
          )
        : data.p[k] < Math.max(...data.p)
          ? t(
              "标注的配对落后了。比较三种 b，它的概率一直在降吗？",
              "The labeled pair trails a rival. Does its probability fall at every step as b rises?"
            )
          : vertical
            ? t(
                "同一句话在三张图中选。青条标出原配。",
                "One caption chooses among three images. Teal marks its partner."
              )
            : t(
                "同一张图在三句话中选。青条标出原配。",
                "One image chooses among three captions. Teal marks its partner."
              );
    return {
      art,
      note,
      spoken: [
        name,
        "b = " + s.b,
        data.p.map(pct).join(", "),
        facts[1] + " " + fmt(data.loss),
        facts[2] + " " + fmt(m.loss),
      ].join(" · "),
    };
  }
  function labels(s, m, t, i, j, names) {
    const id = ids[i] + (j + 1),
      g = m.grad[i][j];
    const q = m.row[i].target[j],
      u = m.col[j].target[i],
      p = m.row[i].p[j],
      r = m.col[j].p[i];
    const direction = g < 0 ? t("提高", "Raise") : t("压低", "Lower");
    const slope = (id, v, target) => `<div class="clp-measure"><b>${id}</b>
      <span class="clp-track"><i style="width:${v * 100}%"></i><em style="left:${target * 100}%"></em></span>
      <span>${fmt(v)} − ${fmt(target)}</span></div>`;
    const note =
      i === 0 && j === 1
        ? s.mask === 0
          ? t(
              "绿圆片也是圆片。只认原配会压低这个真匹配。",
              "A green disc is a disc. The original labels penalize this valid match."
            )
          : t(
              "把 A2 也算对，行和列各给它一半目标。",
              "Accept A2 too. The row and column each give it half of the target."
            )
        : i === 1 && j === 0 && s.mask === 2
          ? t(
              "蓝圆片不是绿圆片。误收 B1 又引入一个错标。",
              "A blue disc is not green. Accepting B1 introduces a false positive."
            )
          : i === 1 && j === 1 && s.mask === 1
            ? t(
                "图 B 仍只认句 2。句 2 现在也认图 A，列目标减半。",
                "B still accepts only caption 2. Caption 2 now also accepts A, so the column target halves."
              )
            : i === 0 && j === 0 && s.mask === 2
              ? t(
                  "这格仍有勾，预测却高于两边目标的平均，斜率变正。",
                  "This pair is still accepted, yet its mean prediction exceeds its mean target. Its slope turns positive."
                )
              : t(
                  "单独提高一格分数。若斜率为负，损失会先下降。",
                  "Vary one score alone. A small increase lowers the loss when the slope is negative."
                );
    const link = id + " · " + names.images[i] + " ↔ " + names.captions[j];
    const diff = t("预测 − 目标", "Prediction − target");
    const zA = fmt(m.z[0][1]),
      zC = fmt(m.z[2][1]),
      total = fmt(m.loss, 5);
    const art = `<div class="clp-stats">${card("z A2", zA)}${card("z C2", zC)}${card(t("总损失", "Mean loss"), total)}</div>
      <div class="clp-eqn">${link}</div><div class="clp-guide">${diff}</div>
      ${slope(t("行", "Row"), p, q)}${slope(t("列", "Col"), r, u)}
      <div class="clp-eqn">${t("斜率", "Slope")} ${chip(fmt(g))} → ${chip(direction + " " + id, true)}</div>`;
    return {
      art,
      note,
      spoken: [
        link,
        "z A2 " + zA,
        "z C2 " + zC,
        "L " + total,
        diff,
        fmt(p) + " − " + fmt(q),
        fmt(r) + " − " + fmt(u),
        fmt(g),
        direction,
        note,
      ].join(" · "),
    };
  }

  function render(kind, s, t) {
    const m = batch(s),
      n = names(t, kind === "labels");
    const i = Math.floor((s.cell ?? 0) / 3),
      j = (s.cell ?? 0) % 3;
    const view = { pairs, temperature, labels }[kind](s, m, t, i, j, n);
    const cells = table((r, c) => {
      const id = ids[r] + (c + 1);
      const active = kind === "temperature" ? (s.axis ? c : r) === s.pick : 3 * r + c === s.cell;
      const v = m.cosine[r][c],
        yes = !!m.yes[r][c];
      const header = [id, n.images[r], n.captions[c]].join(" · ");
      const pair = yes ? t("标为匹配", "Labeled match") : t("未标为匹配", "Labeled negative");
      const pick =
        kind === "temperature" ? (s.axis ? t("看列", "Inspect column") : t("看行", "Inspect row")) : "";
      if (kind === "labels") {
        return {
          active,
          yes,
          aria: [header, pair, t("斜率 ", "Slope ") + fmt(m.grad[r][c])].join(" · "),
          markup: `<span>${yes ? "✓" : "–"}</span><b>${fmt(m.grad[r][c])}</b>`,
        };
      }
      const x = 50 + v * 50,
        width = Math.abs(v) * 50;
      const rail = `<span class="clp-meter"><i style="width:${width}%;left:${Math.min(50, x)}%"></i></span>`;
      return {
        active,
        yes,
        aria: [header, t("余弦 ", "Cosine ") + fmt(v), pair, pick].filter(Boolean).join(" · "),
        markup: `<b>${fmt(v)}</b>${rail}`,
      };
    }).flat();
    return { ...view, cells };
  }
  function layout(kind, t) {
    const opt = (key, title, items) =>
      `<div class="clp-options" role="group" aria-label="${title}">${items
        .map(
          ([index, label]) =>
            `<button type="button" data-key="${key}" data-value="${index}">${label}</button>`
        )
        .join("")}</div>`;
    const titles = {
      pairs: t("从两塔到九个分数", "Two towers, nine scores"),
      temperature: t("一格，两道选择题", "One pair, two questions"),
      labels: t("检查配对标签", "Check the pair labels"),
    };
    const suffix = kind === "labels";
    const n = names(t, suffix);
    const buttons = {
      pairs: opt("scale", t("图像原向量", "Raw image vector"), [
        [1, t("图向量 ×1", "Image ×1")],
        [3, t("图向量 ×3", "Image ×3")],
      ]),
      temperature:
        opt("axis", t("检索方向", "Direction"), [
          [0, t("图找句", "Find text")],
          [1, t("句找图", "Find image")],
        ]) +
        opt(
          "b",
          t("温度倒数的倍数", "Scale multiplier"),
          [1, 2, 5].map((v) => [v, "b = " + v])
        ) +
        opt("setup", t("图文方向", "Vector directions"), [
          [0, "B (3, 4)"],
          [1, "B (4, 3)"],
          [2, t("全部向右", "All rightward")],
        ]),
      labels:
        opt("mask", t("哪些配对算对", "Accepted pairs"), [
          [0, t("只认原配", "Original")],
          [1, t("加 A2", "Add A2")],
          [2, t("再加 B1", "Both extras")],
        ]) +
        opt("angle", t("句 2 的转角", "Rotation of caption 2"), [
          [0, t("原方向", "Original axis")],
          [0.01, t("转 0.01 弧度", "Turn 0.01 rad")],
        ]),
    }[kind];
    const legend =
      kind === "temperature"
        ? t("点数字选行或列。下方青条标出原配。", "Pick a row or column. Teal below marks the labeled pair.")
        : suffix
          ? t("✓ 为接受的配对，G 是损失对该格的斜率。", "✓ marks accepted pairs. G gives the loss slopes.")
          : t("点一个分数看两根线，竖线表示零。", "Pick a score to compare directions. The tick marks zero.");
    const grid = `<div class="clp-guide">${legend}</div><div class="clp-matrix" role="group" aria-label="${legend}">
       <span class="clp-corner">${suffix ? "G" : "S"}</span>
       ${n.captions.map((w, c) => `<span class="clp-name"><b>${c + 1}</b>${w}</span>`).join("")}
       ${idx
         .map(
           (r) =>
             `<span class="clp-name">${shape(r, suffix)}<b>${ids[r]}</b></span>` +
             idx.map((c) => `<button type="button" data-cell="${3 * r + c}"></button>`).join("")
         )
         .join("")}
      </div>`;
    const art = '<div class="clp-art"></div>';
    const header = `<div class="clp-top"><strong>${titles[kind]}</strong>
        <div class="clp-controls">
          <button type="button" data-action="prev" aria-label="${t("上一帧", "Previous frame")}">←</button>
          <button type="button" data-action="play"></button>
          <button type="button" data-action="next" aria-label="${t("下一帧", "Next frame")}">→</button>
          <button type="button" data-action="reset">${t("复位", "Reset")}</button>
        </div></div>`;
    return (
      header +
      `<div class="clp-body">${buttons}${kind === "pairs" ? art + grid : grid + art}
      <div class="clp-note"></div><span class="clp-live" role="status" aria-live="polite" aria-atomic="true"></span></div>`
    );
  }

  function mount(root) {
    const kind = root.dataset.clip;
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
    let visible = typeof IntersectionObserver === "undefined",
      timer = null;
    function paint(speak = false) {
      const view = render(kind, s, t);
      options.forEach((b) => b.setAttribute("aria-pressed", String(s[b.dataset.key] === +b.dataset.value)));
      cells.forEach((b, k) => {
        const cell = view.cells[k];
        b.setAttribute("aria-pressed", String(cell.active));
        b.setAttribute("aria-label", cell.aria);
        b.classList.toggle("clp-yes", cell.yes);
        b.innerHTML = cell.markup;
      });
      $(".clp-art").innerHTML = view.art;
      $(".clp-note").textContent = view.note;
      if (speak) $(".clp-live").textContent = view.spoken;
    }
    function sync() {
      clearInterval(timer);
      button.dataset.playing = String(playing);
      button.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      if (visible && playing && !document.hidden)
        timer = setInterval(
          () => {
            s = advance(kind, s, 1);
            paint();
          },
          kind === "pairs" ? 2900 : 4300
        );
    }
    function pause() {
      playing = false;
      sync();
    }
    function change(state) {
      pause();
      s = state;
      paint(true);
    }
    button.onclick = () => {
      playing = !playing;
      sync();
    };
    $('[data-action="reset"]').onclick = () => change(initial(kind));
    $('[data-action="next"]').onclick = () => change(advance(kind, s, 1));
    $('[data-action="prev"]').onclick = () => change(advance(kind, s, -1));
    options.forEach((b) => (b.onclick = () => change({ ...s, [b.dataset.key]: +b.dataset.value })));
    cells.forEach((b, k) => {
      b.onclick = () => change(select(kind, s, k));
      b.onkeydown = (event) => {
        const n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[event.key];
        if (!n || event.ctrlKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        const next = cells[(k + n + 9) % 9];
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
            sync();
          });
    observer?.observe(root);
    paint();
    sync();
    const fields = Object.keys(s);
    const scale = (key) => key === "angle" ? 100 : 1;
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map((key) => Math.round(s[key] * scale(key))),
      valid: (values) => fields.every((key, i) => {
        const n = values[i];
        if (key === "cell") return n >= 0 && n < cells.length;
        if (key === "pick") return n >= 0 && n < idx.length;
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
    module.exports = { batch, evaluate, initial, advance, select, layout, render, mount };
    return;
  }
  let dispose = [];
  const start = () => {
    dispose.forEach((fn) => fn());
    dispose = [...document.querySelectorAll("[data-clip]")].map(mount);
  };
  if (typeof document$ !== "undefined") document$.subscribe(start);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
