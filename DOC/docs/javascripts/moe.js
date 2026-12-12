// Scores and routing offsets are integer hundredths, including the exact tie at 5.
(function () {
  "use strict";
  const names = ["A", "B", "C"];
  const affinities = [60, 30, 20],
    outputs = [3, -3, 7];
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const top = (values, k) =>
    values
      .map((_, i) => i)
      .sort((a, b) => values[b] - values[a] || a - b)
      .slice(0, k);
  function combine(source, selected) {
    const denominator = sum(selected.map((i) => source[i]));
    const weights = source.map((value, i) => (selected.includes(i) ? value / denominator : 0));
    const terms = weights.map((w, i) => w * outputs[i]);
    return { selected, denominator, weights, terms, y: sum(terms) };
  }
  function route(d = 0, k = 2, shifted = false) {
    const bias = [0, -d || 0, d];
    const rank = affinities.map((v, i) => v + bias[i]);
    const selected = top(rank, k);
    return { bias, rank, ...combine(shifted ? rank : affinities, selected) };
  }

  // Hypothetical repeated three-token batch. The first token is the one shown above.
  function cohort(d) {
    const rows = [affinities, [60, 45, 15], [10, 80, 50]];
    const delta = [0, -d, d];
    const choices = rows.map((row) =>
      top(
        row.map((s, i) => s + delta[i]),
        2
      ).sort((a, b) => a - b)
    );
    const loads = names.map((_, i) => choices.filter((pair) => pair.includes(i)).length);
    return { choices, loads };
  }

  // Independent example. Each row is a full top-1 router distribution in percent.
  const busy = [
    [40, 35, 25],
    [40, 25, 35],
    [20, 60, 20],
    [40, 35, 25],
    [20, 20, 60],
    [40, 25, 35],
  ];
  const even = [
    [45, 30, 25],
    [45, 25, 30],
    [20, 60, 20],
    [35, 40, 25],
    [20, 20, 60],
    [35, 25, 40],
  ];
  function balance(rows) {
    // Count argmax requests BEFORE applying any capacity limit. Alpha is factored out.
    const T = rows.length,
      N = rows[0].length;
    const wins = rows.map((row) => top(row, 1)[0]);
    const demand = rows[0].map((_, i) => wins.filter((j) => j === i).length);
    const f = demand.map((n) => n / T);
    const means = rows[0].map((_, i) => sum(rows.map((row) => row[i])) / (100 * T));
    const loss = N * sum(means.map((v, i) => v * f[i]));
    const derivative = rows.map((row) => {
      const dot = sum(row.map((v, i) => v * f[i])) / 100;
      return row.map((v, i) => (((N / T) * v) / 100) * (f[i] - dot));
    });
    return { wins, demand, f, means, loss, derivative };
  }
  function dispatch(step, mode) {
    const cap = [2, 3, 4, 2][mode],
      rows = mode === 3 ? even : busy;
    const stats = balance(rows),
      { wins } = stats;
    const bins = names.map(() => []),
      over = names.map(() => []);
    const events = wins.slice(0, step).map((i, j) => {
      const rejected = bins[i].length >= cap;
      const list = rejected ? over[i] : bins[i];
      const slot = list.push(j + 1) - 1;
      return { expert: i, rejected, slot, token: j + 1 };
    });
    const skipped = sum(over.map((row) => row.length)),
      served = step - skipped;
    return { cap, rows, bins, over, events, skipped, served, idle: cap * names.length - served, stats };
  }

  const ink = "currentColor",
    paper = "var(--md-default-bg-color)",
    violet = "var(--moe-purple)",
    teal = "var(--moe-teal)",
    amber = "var(--moe-amber)",
    red = "var(--moe-red)",
    edge = "var(--moe-edge)";
  const colors = [violet, teal, amber];
  const num = (x, k = 3) => String(+x.toFixed(k)).replace("-", "−");
  const decimal = (x) => (x / 100).toFixed(2).replace("-", "−");
  const signed = (n) => (n > 0 ? "+" : "") + num(n);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function fraction(a, b) {
    const g = gcd(a, b);
    return a === b ? "1" : a / g + "/" + b / g;
  }
  const chosen = (list) => list.map((i) => names[i]).join(" + ");
  const text = (x, y, s, color = ink, bold = false, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-weight="${bold ? 680 : 450}">${s}</text>`;
  const line = (x, y, X, Y, c = ink, dash = "", opacity = 1, width = 1) =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-dasharray="${dash}" stroke-width="${width}" opacity="${opacity}"/>`;
  const box = (x, y, w, h, c, alpha = 0.1, stroke = "none", r = 5) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" fill-opacity="${alpha}" stroke="${stroke}" stroke-width="1.5"/>`;
  const dot = (x, y, c, r = 4, hollow = false) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${hollow ? paper : c}" stroke="${hollow ? c : paper}" stroke-width="1.6"/>`;
  const path = (d, c, width = 2, opacity = 1, dash = "", active = false) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}"${active ? ' class="moe-flow"' : ""}/>`;
  function link(x, y, X, Y, c, on, width = 2) {
    const mid = (y + Y) / 2,
      d = `M ${x} ${y} C ${x} ${mid} ${X} ${mid} ${X} ${Y}`;
    return path(d, c, width, on ? 0.5 : 0.14) + (on ? path(d, c, 2, 1, "3 9", true) : "");
  }
  const mark = (x, y, w, p, c) =>
    box(x, y, w, 5, c, 0.13, "none", 2.5) + box(x, y, p * w, 5, c, 0.85, "none", 2.5);
  const svg = (w, h, desc, body) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${desc}">${body}</svg>`;
  const key = (items) =>
    '<div class="moe-key">' +
    items.map(([c, label]) => `<span style="color:${c}">${label}</span>`).join("") +
    "</div>";
  const note = (s) => `<p class="moe-caption">${s}</p>`;
  const readings = (items) =>
    '<div class="moe-values">' +
    items
      .map(
        ([label, val, color = ink]) =>
          `<div><span>${label}</span><strong style="color:${color}">${val}</strong></div>`
      )
      .join("") +
    "</div>";

  function mix(step, mode, w, tr) {
    const k = [2, 1, 3][mode];
    const { denominator, selected, weights, terms, y } = route(0, k);
    const cx = w / 2,
      col = (w - 10) / 3,
      X = (i) => 5 + (i + 0.5) * col,
      b = Math.min(col - 9, 174);
    let g =
      box(cx - 67, 6, 134, 31, violet, 0.12, violet, 16) +
      text(cx, 26, tr("“球” → 路由器", "“ball” → Router"), violet, true);
    const hidden = tr("未选中", "Skipped");
    const caption = [
      tr("三个分数分别衡量匹配程度，总和可以超过 1。", "All three receive scores. They need not sum to one."),
      tr("按分数从大到小选 " + k + " 个。名单为 ", "Keep the top " + k + " by score. Selected experts are ") +
        chosen(selected) +
        ".",
      tr("只在入选者之间分配权重，每个原分都除以 ", "Divide each selected score by their sum, ") +
        decimal(denominator) +
        ".",
      tr(
        "运行入选的网络。这里跟踪输出向量中的同一格。",
        "Run the selected networks. Follow one coordinate of each output."
      ),
      selected
        .map(
          (i) =>
            fraction(affinities[i], denominator) +
            " × " +
            (outputs[i] < 0 ? "(" + num(outputs[i]) + ")" : outputs[i])
        )
        .join(" + ") +
        (k === 3 ? " ≈ " : " = ") +
        num(y),
    ][step];
    const alt = [];
    names.forEach((name, i) => {
      const x = X(i),
        left = x - b / 2,
        c = colors[i],
        active = selected.includes(i),
        visible = step === 0 || active;
      const gate = fraction(affinities[i], denominator);
      const id = step === 0 ? name : active ? "✓ " + name : "× " + name;
      g += link(cx, 37, x, 64, c, visible);
      g += box(left, 64, b, 57, c, visible ? 0.1 : 0.035, visible ? c : edge, 8);
      g += text(x, 81, id, c, true) + text(x, 99, "s " + decimal(affinities[i]), ink);
      g += mark(left + 8, 107, b - 16, affinities[i] / 100, c);
      g += link(x, 121, x, 147, c, active && step >= 1, active && step >= 2 ? 2 + 5 * weights[i] : 2);
      const weight = step < 2 ? "·" : active ? gate : "0";
      g += box(
        left + 3,
        147,
        b - 6,
        27,
        c,
        step >= 2 && active ? 0.17 : 0.04,
        step === 2 && active ? c : "none",
        14
      );
      g += text(x, 165, "g = " + weight, active ? c : ink, true);
      g += line(x, 175, x, 191, c, active ? "" : "2 3", active && step >= 2 ? 1 : 0.2, 1.8);
      const result = !visible ? hidden : step < 3 ? "E(x)" : "E = " + signed(outputs[i]);
      g += box(left, 191, b, 52, c, active && step >= 3 ? 0.13 : 0.04, active && step >= 3 ? c : edge, 7);
      g += text(x, 210, result, ink, active && step >= 3);
      g += text(x, 231, active && step === 4 ? signed(terms[i]) : "·", c, true);
      g += link(x, 244, cx, 275, c, active && step === 4, 2 + 4 * (step === 4 ? weights[i] : 0));
      alt.push(
        name +
          " " +
          decimal(affinities[i]) +
          (step < 1
            ? ""
            : !active
              ? " " + hidden
              : (step > 1 ? ", g " + gate : " ✓") +
                (step >= 3 ? ", E " + num(outputs[i]) : "") +
                (step === 4 ? ", gE " + num(terms[i]) : ""))
      );
    });
    g +=
      box(cx - 58, 275, 116, 28, violet, 0.13, step === 4 ? violet : "none", 14) +
      text(cx, 294, "y " + (step === 4 ? (k === 3 ? "≈ " : "= ") + num(y) : "= …"), violet, true);
    return (
      key([
        [ink, tr("s · 原分", "s · Score")],
        [violet, tr("g · 权重", "g · Gate")],
        [teal, tr("E · 输出", "E · Output")],
      ]) +
      svg(w, 310, alt.join(". ") + ". " + caption, g) +
      readings([
        [tr("名单", "Selected"), step ? chosen(selected) : "…", violet],
        [tr("分母", "Divisor"), step >= 2 ? decimal(denominator) : "…"],
        [tr("合成值", "Mixture"), step === 4 ? num(y) : "…", teal],
      ]) +
      note(caption)
    );
  }

  function capacity(step, mode, w, tr) {
    const { cap, rows, bins, over, events, skipped, served, idle, stats } = dispatch(step, mode);
    const col = (w - 54) / 3,
      X = (i) => 46 + (i + 0.5) * col,
      Y = (j) => 42 + 24 * j,
      slotY = (j) => 220 + 23 * j;
    const cell = col - 15,
      now = events.at(-1);
    let g = text(23, 18, tr("词元", "Token"), ink, true);
    const rowdesc = [];
    names.forEach((name, i) => {
      const x = X(i),
        c = colors[i];
      g += text(x, 18, name, c, true);
      g += line(x - cell / 2, 25, x + cell / 2, 25, c, "", 0.9, 2);
    });
    rows.forEach((row, j) => {
      const y = Y(j),
        event = events[j],
        current = j === step - 1;
      if (current) g += box(3, y - 11, w - 6, 22, ink, 0.055, "none", 5);
      g += text(23, y + 4, "t" + (j + 1), current ? colors[now.expert] : ink, current);
      row.forEach((v, i) => {
        const x = X(i),
          selected = event?.expert === i,
          c = colors[i];
        g += box(x - cell / 2, y - 9.5, cell, 19, c, selected ? 0.19 : 0.035, selected ? c : "none", 4);
        g += text(x, y + 4, v + "%", selected ? c : ink, !!selected);
      });
      rowdesc.push(
        "t" +
          (j + 1) +
          " " +
          row.map((value, i) => names[i] + " " + value + "%").join(", ") +
          (event ? " → " + names[event.expert] + (event.rejected ? tr(" 跳过", " skipped") : "") : "")
      );
    });
    g += line(6, 180, w - 6, 180, ink, "", 0.2) + text(23, 198, tr("请求", "Asked"), ink, true);
    for (let j = 0; j < 4; j++) g += text(23, slotY(j) + 4, j < cap ? j + 1 : "·", ink);
    g += text(23, 323, tr("跳过", "Skip"), red, true);
    const detail = [];
    names.forEach((name, i) => {
      const x = X(i),
        c = colors[i],
        calls = bins[i].length + over[i].length;
      g += text(x, 198, name + " × " + calls, c, true);
      for (let j = 0; j < 4; j++) {
        const y = slotY(j),
          id = bins[i][j];
        if (j >= cap) g += line(x - 6, y, x + 6, y, ink, "", 0.23);
        else {
          g += box(x - cell / 2, y - 9, cell, 18, c, id ? 0.18 : 0.035, id === step ? c : edge, 4);
          g += text(x, y + 4, id ? "t" + id : "·", id ? c : ink, !!id);
        }
      }
      g += line(x - cell / 2, slotY(cap - 1) + 11, x + cell / 2, slotY(cap - 1) + 11, c, "4 3", 0.9, 1.5);
      if (over[i].length) g += box(x - cell / 2, 308, cell, 22, red, 0.08, red);
      const missed = over[i].map((n) => "t" + n).join(" ");
      g += text(x, 323, missed || "·", red, true);
      detail.push(
        name +
          " " +
          tr("已接收 ", "served ") +
          (bins[i].map((n) => "t" + n).join(", ") || "0") +
          ", " +
          tr("跳过 ", "skipped ") +
          (missed || "0")
      );
    });
    if (now) {
      const i = now.expert,
        x = X(i) - cell / 2 - 1,
        y = Y(step - 1),
        end = now.rejected ? 319 : slotY(now.slot);
      const c = now.rejected ? red : colors[i];
      const d = `M ${x} ${y} h -5 V ${end} h 5`;
      g +=
        path(d, c, 2, 0.45) +
        path(d, c, 2.6, 1, "4 8", true) +
        dot(x - 5, y, c, 3.8) +
        dot(x - 5, end, c, 3.8);
    }
    const { means, demand, loss } = stats;
    const caption =
      step === rows.length
        ? tr(
            "A 获胜 " +
              demand[0] +
              "/6，平均概率 " +
              num(100 * means[0], 1) +
              "%。均衡项 J = " +
              num(loss) +
              "。",
            "A wins " +
              demand[0] +
              "/6. Its mean probability is " +
              num(100 * means[0], 1) +
              "%. Balance term J = " +
              num(loss) +
              "."
          )
        : !now
          ? tr(
              "每行是一组概率。每个专家都有 " + cap + " 个位置。",
              "Each row gives probabilities. Each expert has " + cap + " slots."
            )
          : "t" +
            step +
            " → " +
            names[now.expert] +
            (now.rejected
              ? tr(
                  " 已满。跳过专家分支，词元沿残差路径继续。",
                  " is full. The token bypasses the expert via the residual path."
                )
              : tr(
                  " 的第 " + (now.slot + 1) + " 格。虚线标出容量上限。",
                  ", slot " + (now.slot + 1) + ". The dashed line marks capacity."
                ));
    return (
      key([
        [ink, tr("上方 · 路由概率", "Above · Probabilities")],
        [teal, tr("下方 · 名额", "Below · Slots")],
      ]) +
      svg(w, 337, rowdesc.join(". ") + ". " + detail.join(". "), g) +
      readings([
        [tr("接收", "Served"), served, teal],
        [tr("跳过", "Skipped"), skipped, red],
        [tr("空位", "Empty"), idle],
      ]) +
      note(caption)
    );
  }

  // Two one-sided traces meet at a ranking tie. Never connect across the jump.
  function bias(step, mode, w, tr) {
    const actual = route(step),
      other = route(step, 2, true);
    const current = mode === 0 ? actual : other;
    const col = (w - 48) / 3,
      X = (i) => 40 + (i + 0.5) * col,
      b = col - 9;
    let g =
      text(21, 37, "s", ink, true) +
      text(21, 61, "b", ink, true) +
      text(21, 87, "s+b", ink, true) +
      text(21, 115, "g", ink, true);
    const alt = [];
    names.forEach((name, i) => {
      const x = X(i),
        c = colors[i],
        active = current.selected.includes(i);
      g += text(x, 14, name, c, true);
      g +=
        text(x, 37, decimal(affinities[i])) +
        text(x, 61, (current.bias[i] > 0 ? "+" : "") + decimal(current.bias[i]), ink);
      g += box(x - b / 2, 71, b, 22, c, active ? 0.15 : 0.025, active ? c : "none");
      g += text(x, 87, decimal(current.rank[i]), active ? c : ink, active);
      g +=
        text(x, 115, num(current.weights[i]), active ? c : ink, active) +
        mark(x - b / 2, 121, b, current.weights[i], c);
      alt.push(
        name +
          " s " +
          decimal(affinities[i]) +
          ", b " +
          decimal(current.bias[i]) +
          ", s+b " +
          decimal(current.rank[i]) +
          ", g " +
          num(current.weights[i])
      );
    });
    const L = 30,
      R = w - 30,
      px = (d) => L + (d / 20) * (R - L),
      py = (y) => 317 - 30 * y;
    g += box(px(0), 137, px(5) - px(0), 180, violet, 0.04) + box(px(5), 137, px(20) - px(5), 180, teal, 0.04);
    g += text(px(2.5), 153, "A+B", violet, true) + text(px(12.5), 153, "A+C", teal, true);
    for (let y = 0; y <= 5; y++)
      g += line(L, py(y), R, py(y), ink, "", 0.15) + text(L - 8, py(y) + 4, y, ink, false, "end");
    for (const d of [0, 5, 10, 15, 20]) g += text(px(d), 337, decimal(d));
    g += text(13, 151, "y", ink, true) + text(w - 9, 337, "δ", ink, true);
    g += line(px(5), 138, px(5), py(0), ink, "2 4", 0.48, 1.3);
    function trace(shifted, c) {
      const on = Boolean(mode) === shifted;
      const source = shifted ? route(5).rank : affinities;
      const limit = combine(source, [0, 2]).y;
      const curve = (a, b) =>
        path(
          Array.from({ length: (b - a) * 4 + 1 }, (_, i) => {
            const d = a + i / 4,
              y = d === 5 && a === 5 ? limit : route(d, 2, shifted).y;
            return (i ? "L" : "M") + " " + px(d) + " " + py(y);
          }).join(" "),
          c,
          on ? 2.8 : 1.95,
          on ? 1 : 0.75,
          shifted ? "5 4" : ""
        );
      g +=
        curve(0, 5) +
        curve(5, 20) +
        (on ? dot(px(5), py(limit), c, 3.2, true) + dot(px(5), py(route(5, 2, shifted).y), c, 3.2) : "");
    }
    trace(false, violet);
    trace(true, amber);
    g += line(px(step), py(5), px(step), py(0), ink, "4 3", 0.86, 1.5);
    g += dot(px(step), py(current.y), mode === 0 ? violet : amber, 4.6);
    const { choices, loads } = cohort(step);
    const split = w * 0.4,
      origin = split + 28,
      span = w - origin - 30;
    g += line(7, 349, w - 7, 349, ink, "", 0.17);
    g +=
      text(split / 2, 368, tr("入选组合", "Pairs"), ink, true) +
      text((w + split) / 2, 368, tr("请求数 · 目标 2", "Load · target 2"), ink, true);
    names.forEach((name, i) => {
      const y = 388 + i * 24;
      g += text(
        split / 2,
        y + 4,
        ["u", "v", "w"][i] + " → " + chosen(choices[i]),
        i === 0 ? violet : ink,
        i === 0
      );
      g += text(split + 12, y + 4, name, colors[i], true);
      g +=
        box(origin, y - 6, span, 12, colors[i], 0.1) +
        box(origin, y - 6, (span * loads[i]) / 3, 12, colors[i], 0.72);
      g += text(w - 15, y + 4, loads[i], ink, true);
    });
    const target = origin + (2 * span) / 3;
    g += line(target, 376, target, 447, ink, "3 2", 0.86, 1.5);
    const loadText = tr("A、B、C 请求数 ", "A, B, C loads ") + loads.join(", ");
    alt.push(loadText);
    const caption =
      step === 5
        ? tr(
            "B 和 C 同为 0.25。此例按字母顺序选 B。空心点表示右极限。",
            "B and C tie at 0.25. B wins alphabetically here. The open point is the right limit."
          )
        : mode === 0
          ? tr(
              "实线只用偏置排名。权重来自入选者的原分。",
              "Solid line. Bias affects selection only. Weights use the original scores."
            )
          : tr(
              "虚线是反事实。把偏置也算进权重，名单不变时输出也会动。",
              "Dashed counterfactual. Biased weights change the output even with the same pair."
            );
    return (
      key([
        [violet, tr("━ 原分加权", "━ Original gates")],
        [amber, tr("┄ 偏置也加权", "┄ Biased gates")],
      ]) +
      svg(
        w,
        454,
        alt.join(". ") +
          ". " +
          tr("实线 ", "Solid ") +
          num(actual.y) +
          ", " +
          tr("虚线 ", "dashed ") +
          num(other.y),
        g
      ) +
      readings([
        [tr("名单", "Selected"), chosen(current.selected)],
        [tr("实线 y", "Solid y"), num(actual.y), violet],
        [tr("虚线 y", "Dashed y"), num(other.y), amber],
      ]) +
      note(caption)
    );
  }
  if (typeof module !== "undefined")
    module.exports = {
      affinities,
      outputs,
      top,
      combine,
      route,
      cohort,
      busy,
      even,
      balance,
      dispatch,
      mix,
      capacity,
      bias,
    };
  if (typeof document === "undefined") return;

  function mount(root) {
    const tr = (cn, en) => (document.documentElement.lang.startsWith("zh") ? cn : en);
    const scene = root.dataset.moe;
    const settings = {
      mix: {
        title: tr("一个词元，三条路", "One token, three paths"),
        label: tr("步骤", "Step"),
        modeName: tr("选择几个专家", "Experts to select"),
        max: 4,
        render: mix,
        stops: [0, 1, 2, 3, 4],
        options: ["k = 2", "k = 1", "k = 3"],
        show: (i) => String(i),
        read: (i) => tr("步骤 ", "Step ") + i,
      },
      capacity: {
        title: tr("哪些词元会被跳过？", "Who misses a slot?"),
        label: tr("已到达的词元数", "Tokens seen"),
        modeName: tr("分布与每位专家的容量", "Batch and slots per expert"),
        max: 6,
        render: capacity,
        stops: [0, 3, 4, 5, 6],
        options: [
          tr("集中 · 2 格", "Busy · 2"),
          tr("集中 · 3 格", "Busy · 3"),
          tr("集中 · 4 格", "Busy · 4"),
          tr("均匀 · 2 格", "Even · 2"),
        ],
        show: (i) => String(i),
        read: (i) => i + " / 6",
      },
      bias: {
        title: tr("偏置加在哪里？", "Where does bias enter?"),
        label: tr("路由偏置幅度 δ", "Routing offset δ"),
        modeName: tr("权重来源", "Source of weights"),
        max: 20,
        render: bias,
        stops: [0, 4, 5, 6, 10, 20],
        options: [tr("原分加权", "Original scores"), tr("对照 · 加偏后加权", "Test biased scores")],
        show: decimal,
        read: (i) => "δ = " + decimal(i),
      },
    };
    if (!Object.hasOwn(settings, scene)) return () => {};
    const { title, label, modeName, max, render, stops, show, read, options } = settings[scene];
    const panel = document.createElement("section");
    panel.className = "moe-panel";
    panel.setAttribute("aria-label", title);
    panel.innerHTML = `<div class="moe-head"><strong>${title}</strong><button class="moe-expand" type="button"></button></div>
  <div class="moe-run"><button class="moe-play" type="button"></button>
  <label><b></b><input type="range" min="0" max="${max}" step="1" aria-label="${label}"></label></div>
  <div class="moe-options" role="group" aria-label="${modeName}">${options.map((name, i) => `<button type="button" data-mode="${i}">${name}</button>`).join("")}</div>
  <div class="moe-art"></div>
  <span class="moe-announce" role="status" aria-live="polite" aria-atomic="true"></span>
  <div class="moe-keys" role="group" aria-label="${label}">${stops.map((i) => `<button type="button" data-n="${i}" aria-label="${label} ${show(i)}">${show(i)}</button>`).join("")}</div>
  <div class="moe-keys">
    <button type="button" data-by="-1">${tr("上一步", "Back")}</button>
    <button type="button" data-by="1">${tr("下一步", "Next")}</button>
    <button type="button" class="moe-replay">${tr("重播", "Replay")}</button>
    <button type="button" class="moe-reset">${tr("复位", "Reset")}</button>
  </div>`;
    const modal = document.createElement("dialog");
    modal.className = "moe-modal";
    modal.setAttribute("aria-label", title);
    root.replaceChildren(panel, modal);
    const one = (sel) => panel.querySelector(sel),
      all = (sel) => [...panel.querySelectorAll(sel)];
    const art = one(".moe-art"),
      slider = one("input"),
      play = one(".moe-play"),
      expand = one(".moe-expand");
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
      one(".moe-run b").textContent = read(n);
      slider.value = n;
      all("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.mode === mode)));
      all("[data-n]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
      all("[data-by]").forEach(
        (b) => (b.disabled = n + Number(b.dataset.by) < 0 || n + Number(b.dataset.by) > max)
      );
      art.innerHTML = render(n, mode, width, tr);
      const values = all(".moe-values div").map(
        (d) => d.firstElementChild.textContent + " " + d.lastElementChild.textContent
      );
      if (scene === "bias") values.push(tr("A、B、C 请求数 ", "A, B, C loads ") + cohort(n).loads.join(", "));
      const status = [read(n), options[mode], ...values, one(".moe-caption").textContent].join(". ");
      slider.setAttribute("aria-valuetext", status);
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      expand.textContent = modal.open ? tr("收起", "Close") : tr("放大", "Enlarge");
      const active = playing && (visible || modal.open) && !document.hidden && root.isConnected;
      panel.classList.toggle("moe-running", active);
      if (!active) return;
      const delay =
        n === max
          ? 3600
          : scene === "mix"
            ? 2000
            : scene === "capacity"
              ? 1450
              : stops.includes(n)
                ? 1700
                : 295;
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
        one(".moe-announce").textContent = slider.getAttribute("aria-valuetext");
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
    one(".moe-reset").onclick = manually(() => {
      n = mode = 0;
    });
    one(".moe-replay").onclick = () => {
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
      valid: ([step, choice]) => step >= 0 && step <= max && choice >= 0 && choice < options.length,
      restore: ([step, choice]) => manually(() => {
        n = step;
        mode = choice;
      })(),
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
    clean = [...document.querySelectorAll("[data-moe]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
