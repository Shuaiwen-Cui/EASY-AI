(function ctcLesson() {
  "use strict";
  const symbols = ["A", "B", "·"];
  const choices = {
    collapse: ["A·A", "AAA", "ABB", "···"],
    forward: ["A", "AA", "AB"],
    decode: [4, 6, 8],
  };
  const outputs = ["A", "AA", "B", "BB", "AB", "BA", "ABA", "BAB", ""];
  const blank = "·";
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const fixed = (v, d = 3) => String(Number(v.toFixed(d)));
  const percent = (n) => fixed(n / 10) + "%";
  const symbolColor = (s) => (s === "A" ? "a" : s === "B" ? "b" : "muted");
  const label = (s) => s || "∅";

  // All three rows use integer tenths. Three independent selections therefore
  // have exact integer masses out of 1000, including every partial sum shown.
  function rowsFor(a = 6) {
    const side = { A: a, B: 1, [blank]: 9 - a };
    return [side, { A: 2, B: 3, [blank]: 5 }, side];
  }
  function merge(path) {
    return Array.from(path)
      .filter((s, i) => i === 0 || s !== path[i - 1])
      .join("");
  }
  const clear = (s) => s.split(blank).join("");
  const collapse = (path) => clear(merge(path));
  const factors = (path, rows) => Array.from(path, (c, t) => rows[t][c]);
  function paths(a = 6) {
    const rows = rowsFor(a);
    const result = [];
    for (const u of symbols)
      for (const v of symbols)
        for (const w of symbols) {
          const raw = u + v + w;
          const parts = factors(raw, rows);
          result.push({ raw, y: collapse(raw), parts, mass: parts.reduce((p, n) => p * n, 1) });
        }
    // The original A, B, blank order breaks ties consistently.
    return result.sort((l, r) => r.mass - l.mass);
  }
  function count(a, k) {
    const sorted = paths(a);
    const totals = Object.fromEntries(outputs.map((s) => [s, 0]));
    const counts = { ...totals };
    for (const p of sorted.slice(0, k + 1)) {
      totals[p.y] += p.mass;
      counts[p.y]++;
    }
    const best = Math.max(...Object.values(totals));
    const leaders = outputs.filter((s) => totals[s] === best);
    return {
      totals,
      counts,
      best,
      leaders,
      seen: sum(Object.values(totals)),
      current: sorted[k],
      greedy: sorted[0],
    };
  }

  // Index 0 is the leading blank. An extra time column before any input
  // carries unit mass. Each alignment has just one walk through these slots.
  function forward(target, a = 6) {
    const rows = rowsFor(a);
    const slots = [blank, ...Array.from(target, (c) => [c, blank]).flat()];
    const sources = slots.map((c, j) => {
      const prev = [j];
      if (j >= 1) prev.push(j - 1);
      if (j >= 2 && c !== blank && c !== slots[j - 2]) prev.push(j - 2);
      return prev;
    });
    const mass = [slots.map((_, j) => (j === 0 ? 1000 : 0))];
    for (const [i, row] of rows.entries()) {
      mass.push(slots.map((c, j) => (sum(sources[j].map((k) => mass[i][k])) * row[c]) / 10));
    }
    const total = sum(mass[3].slice(-2));
    // Split at frame 2. A suffix contains frame 3 only, excluding the split
    // itself. Read every legal last step into a terminal slot backwards.
    const joint = { A: 0, B: 0, [blank]: 0 };
    for (let end = Math.max(0, slots.length - 2); end < slots.length; end++) {
      for (const j of sources[end]) joint[slots[j]] += (mass[2][j] * rows[2][slots[end]]) / 10;
    }
    const posterior = total ? symbols.map((s) => joint[s] / total) : null;
    const gradient = posterior?.map((q, i) => rows[1][symbols[i]] / 10 - q) ?? null;
    return { rows, slots, sources, mass, total, joint, posterior, gradient };
  }
  // Only the second frame's scores move. The rest of each valid path stays
  // fixed, so its joint mass changes by new probability / old probability.
  function trainOne(f) {
    if (!f.total) return null;
    const prior = symbols.map((s) => f.rows[1][s] / 10);
    const weights = prior.map((p, i) => p * Math.exp(-f.gradient[i]));
    const norm = sum(weights),
      after = weights.map((w) => w / norm);
    const before = f.total / 1000;
    const updated = sum(symbols.map((s, i) => (f.joint[s] * after[i]) / prior[i])) / 1000;
    return { prior, after, before, updated, loss: -Math.log(before), newLoss: -Math.log(updated) };
  }
  const initial = (kind) => ({ choice: kind === "decode" ? 1 : 0, frame: 0 });
  const last = (kind, state) =>
    kind === "collapse" ? 5 : kind === "decode" ? 26 : 3 * (2 * choices.forward[state.choice].length + 1) + 3;
  const tint = (c) => `var(--ctc-${c})`;
  function txt(x, y, s, c = "ink", bold = false, anchor = "middle") {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${tint(c)}"${bold ? ' font-weight="700"' : ""}>${s}</text>`;
  }
  function box(x, y, w, h, c = "soft", opacity = 1, r = 5, stroke = "none") {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tint(c)}" fill-opacity="${opacity}" stroke="${stroke === "none" ? "none" : tint(stroke)}" stroke-width="1.5"/>`;
  }
  function line(x, y, X, Y, c = "muted", dashed = false, weight = 1.6) {
    return `<path d="M${x} ${y}L${X} ${Y}" stroke="${tint(c)}" stroke-width="${weight}" ${dashed ? 'stroke-dasharray="3 2"' : ""}/>`;
  }
  function arrow(x, y, X, Y, c) {
    const d = Math.hypot(X - x, Y - y),
      a = (X - x) / d,
      b = (Y - y) / d;
    const u = X - 5 * a,
      v = Y - 5 * b;
    return (
      line(x, y, X, Y, c, false, 2) +
      `<path d="M${X} ${Y}L${u + 3 * b} ${v - 3 * a}L${u - 3 * b} ${v + 3 * a}Z" fill="${tint(c)}"/>`
    );
  }
  function scene(height, marks, stats, note, description) {
    const spoken = description + ". " + stats.map(([k, v]) => k + " " + v).join(". ") + ". " + note;
    return {
      svg: `<svg viewBox="0 0 282 ${height}" role="img" aria-label="${description}">${marks}</svg>`,
      stats,
      note,
      spoken,
    };
  }
  function pronounce(s, t) {
    return s ? Array.from(s, (c) => (c === blank ? t("空白", "blank") : c)).join(" ") : t("空串", "empty");
  }

  function collapseView(state, t) {
    const k = state.frame,
      raw = choices.collapse[state.choice],
      rows = rowsFor();
    const parts = factors(raw, rows),
      upto = Math.min(3, k),
      run = parts.slice(0, upto);
    const mass = run.reduce((acc, n) => (acc * n) / 10, 1000);
    const kept = merge(raw),
      target = collapse(raw),
      wrong = merge(clear(raw));
    const x = (i) => 67 + 84 * i;
    let marks = "";
    for (const [j, c] of symbols.entries()) {
      marks += txt(14, 44 + 28 * j, c, symbolColor(c), true);
    }
    for (let i = 0; i < 3; i++) {
      const cx = x(i),
        active = i < upto;
      marks += txt(cx, 16, t("帧 ", "Frame ") + (i + 1), "ink", true);
      for (const [j, c] of symbols.entries()) {
        const value = rows[i][c],
          cy = 39 + 28 * j,
          picked = raw[i] === c && active;
        marks +=
          box(cx - 36, cy - 11, 72, 23, "panel", 1, 5, picked ? symbolColor(c) : "none") +
          box(cx - 34, cy - 8, value * 6.8, 17, symbolColor(c), picked ? 0.15 : 0.08, 3) +
          txt(cx, cy + 5, value / 10, picked ? symbolColor(c) : "ink", picked);
      }
      if (active) {
        const y = 121;
        marks +=
          box(cx - 22, y - 10, 44, 23, symbolColor(raw[i]), 0.12, 6, symbolColor(raw[i])) +
          txt(cx, y + 6, raw[i], symbolColor(raw[i]), true);
      } else marks += txt(cx, 127, "?", "muted");
      if (i < 2) marks += txt(cx + 42, 127, "→", "muted");
    }
    const formula = run.map((n) => n / 10).join(" × ");
    marks +=
      box(7, 143, 268, 27, "panel") +
      txt(
        141,
        162,
        upto ? formula + " = " + fixed(mass / 1000) : t("一帧选一个符号", "Choose one per frame"),
        "ink",
        true
      );
    const strips = [
      [t("合相邻", "Merge"), kept, 4, "a"],
      [t("去空白", "Drop ·"), label(target), 5, "c"],
      [t("反过来", "Reverse"), label(wrong), 5, target === wrong ? "muted" : "warn"],
    ];
    strips.forEach(([name, value, from, color], j) => {
      const y = 192 + j * 33;
      marks += txt(8, y + 5, name, color, true, "start");
      if (k < from) marks += line(85, y, 270, y, "soft", true);
      else {
        const step = 53;
        [...value].forEach((s, i) => {
          const X = 178 + (i - (value.length - 1) / 2) * step;
          marks += box(X - 22, y - 12, 44, 25, color, 0.11, 6, color) + txt(X, y + 5, s, color, true);
        });
      }
    });
    let note;
    if (!k)
      note = t(
        "每列合计为 1。紫色 A 是鼓，橙色 B 是铃，圆点表示这帧不写字。",
        "Each column sums to 1. Purple A means drum, orange B means bell. A dot emits no label."
      );
    else if (k <= 3) {
      note = t(
        `第 ${k} 帧选 ${pronounce(raw[k - 1], t)}。前 ${k} 帧这样选的概率是 ${percent(mass)}。`,
        `Pick ${pronounce(raw[k - 1], t)} at frame ${k}. This prefix of length ${k} has probability ${percent(mass)}.`
      );
    } else if (k === 4)
      note =
        kept.length < 3
          ? t(
              "相邻相同的符号合成一格，包括连续的空白。这一步还保留空白。",
              "Merge adjacent identical symbols, including runs of blanks. Keep one blank for each such run."
            )
          : t(
              "两个 A 中间有空白，不相邻。这一步一个都不合并。",
              "A blank separates the two As. No identical symbols are adjacent, so nothing merges."
            );
    else
      note =
        wrong !== target
          ? t(
              "先合并再去空白，两个 A 都留下。红行先去空白，误把两次敲鼓当成了一次。",
              "Merge first, then drop blanks. Both As survive. Dropping blanks first wrongly combines two drumbeats."
            )
          : !target
            ? t(
                "三格都是空白，最后得到空串 ∅。空串也有自己的概率。",
                "All three frames are blank. The empty transcript ∅ also has a probability."
              )
            : t(
                "在这条路径上，颠倒顺序碰巧结果相同。换到 A·A 检查区别。",
                "Reversing the order happens to agree here. Try A·A to see why the order matters."
              );
    const caption =
      t("三帧概率", "Frame probabilities") +
      " " +
      rows.map((r) => pronounce("AB·", t) + " " + symbols.map((c) => r[c] / 10).join(", ")).join(". ") +
      ". " +
      t("路径 ", "Path ") +
      pronounce(raw, t) +
      (k >= 4 ? ". " + t("合并后 ", "Merged ") + pronounce(kept, t) : "") +
      (k === 5 ? ". " + t("反过来 ", "Reversed ") + pronounce(wrong, t) : "");
    return scene(
      278,
      marks,
      [
        [t("已读", "Read"), upto + " / 3"],
        [t("累计概率", "So far"), percent(mass)],
        [t("转写", "Output"), k < 5 ? "—" : label(target)],
      ],
      note,
      caption
    );
  }

  function forwardView(state, t) {
    const k = state.frame,
      target = choices.forward[state.choice];
    const original = forward(target);
    const { slots, mass, total, sources, rows, joint, posterior, gradient } = original;
    const n = slots.length,
      ending = 3 * n + 1,
      done = k >= ending,
      teach = k > ending;
    const result = k === ending + 2 ? trainOne(original) : null;
    const stamp = done ? 3 : Math.ceil(k / n),
      j = k && !done ? (k - 1) % n : 0;
    const incoming = k > 0 && !done ? sources[j] : [];
    const hues = ["a", "c", "b"];
    const X = (i) => 63 + 62 * i,
      Y = (j) => 49 + 36 * j;
    let marks =
      txt(
        7,
        17,
        result ? t("原表 · 千分数", "Original / 1000") : t("每格 · 千分之一", "Units · 1/1000"),
        "muted",
        false,
        "start"
      ) + txt(275, 17, t("目标 ", "Target ") + target, "a", true, "end");
    for (let i = 0; i < 4; i++) marks += txt(X(i), 35, "t=" + i, i === stamp ? "a" : "ink", i === stamp);
    const top = 9;
    const y = (j) => Y(j) + top;
    const blocked = j >= 2 && slots[j] !== blank && slots[j] === slots[j - 2];
    if (k && !done) {
      if (blocked) {
        const a = X(stamp - 1) + 22,
          b = X(stamp) - 22,
          m = (a + b) / 2;
        marks +=
          line(a, y(j - 2), b, y(j), "warn", true) +
          box(m - 7, y(j - 1) - 8, 14, 16, "paper") +
          txt(m, y(j - 1) + 5, "×", "warn", true);
      }
      for (const i of incoming) {
        marks += arrow(X(stamp - 1) + 22, y(i), X(stamp) - 22, y(j), hues[j - i]);
      }
    }
    const rowsSpoken = [];
    for (const [s, h] of slots.entries()) {
      const row = ["s" + s + " " + pronounce(h, t)];
      marks +=
        txt(4, y(s) + 5, "s" + s, "muted", false, "start") + txt(31, y(s) + 5, h, symbolColor(h), true);
      for (let i = 0; i < 4; i++) {
        const shown = i === 0 || (i - 1) * n + s + 1 <= k;
        const focus = !done && i === stamp && s === j;
        const source = i === stamp - 1 && incoming.includes(s);
        const terminal = done && i === 3 && s >= n - 2;
        const middle =
          teach && i === 2 && sources.slice(-2).some((allowed) => allowed.includes(s)) && mass[i][s] > 0;
        const color = terminal || focus ? "c" : source ? hues[j - s] : middle ? symbolColor(h) : "none";
        const x = X(i),
          v = mass[i][s];
        marks += box(
          x - 20,
          y(s) - 13,
          40,
          26,
          color === "none" ? "panel" : color,
          color === "none" ? (shown ? 1 : 0.36) : 0.14,
          6,
          color
        );
        if (shown) {
          row.push(v);
          marks += txt(
            x,
            y(s) + 5,
            v,
            color === "none" ? (v ? "ink" : "muted") : color,
            focus || source || terminal || middle
          );
        }
      }
      rowsSpoken.push(row.join(", "));
    }
    const base = y(n - 1) + 27;
    let note, detail, summary;
    if (!k) {
      detail = t("起点", "Start") + "     1 × 1000 = 1000";
      summary = t("还没读入声音", "No frames yet");
      note = t(
        "第 0 列是读入前。全部 1000 份从最上方开始。每向右移动一列，就多读一帧。",
        "Before frame 1 all 1000 units start at the top. Moving one column right reads one more frame."
      );
    } else if (!done) {
      const nums = incoming.map((i) => mass[stamp - 1][i]);
      const subtotal = sum(nums);
      detail = nums.join(" + ") + (nums.length > 1 ? " = " + subtotal : "");
      summary = `${subtotal} × ${rows[stamp - 1][slots[j]] / 10} = ${mass[stamp][j]}`;
      note = blocked
        ? t(
            "两个 A 之间不能跳过空白。红叉挡住了跨两格的路线，否则它们会被合成一个 A。",
            "Consecutive As require a blank. The red cross rules out the two-slot jump that would merge them into one A."
          )
        : incoming.length === 3
          ? t(
              "A 和 B 不同，可以直接从 A 跳到 B。橙箭头送来的份数也要加上。",
              "A and B differ, so a jump from A to B is legal. Include the units on the orange arrow."
            )
          : j === 0
            ? t(
                "还在开头的空白，只能从原位来。乘上这一帧选空白的概率。",
                "The leading blank can only follow itself. Multiply by this frame’s blank probability."
              )
            : slots[j] === blank
              ? t(
                  "进入空白只有两种来源，留在这里或从上一格过来。再乘这一帧的空白概率。",
                  "A blank can stay or follow the previous slot. Multiply their total by this frame’s blank probability."
                )
              : t(
                  "紫箭头留在当前位置，青箭头从前一格过来。先相加，再乘这一帧对应字母的概率。",
                  "Purple stays in this slot. Teal comes from the previous slot. Add the units, then multiply by the letter probability."
                );
    } else {
      detail = mass[3].slice(-2).join(" + ") + " = " + total;
      summary = t("目标概率 ", "Target probability ") + percent(total);
      note = t(
        "只加最后两个框。读完目标后，末帧既可以还在末字，也可以已经转到尾部空白。",
        "Add only the last two cells. A complete transcript may finish at its last letter or at the trailing blank."
      );
    }
    let cap =
      t("每列从上到下读位置，表中每行按时间列出千分数", "Rows show slot values in thousandths over time") +
      ". " +
      rowsSpoken.join(". ") +
      ". " +
      detail +
      ". " +
      summary;
    if (teach) {
      marks +=
        txt(7, base + 12, t("帧 2", "Frame 2"), "ink", true, "start") +
        txt(119, base + 12, t("原概率", "Prior"), "muted", true) +
        txt(220, base + 12, result ? t("更新后", "Updated") : t("符合目标时", "Given target"), "c", true);
      symbols.forEach((s, i) => {
        const cy = base + 33 + i * 25;
        const p = rows[1][s] / 10,
          q = result ? result.after[i] : posterior[i];
        marks +=
          txt(29, cy + 5, s, symbolColor(s), true) +
          box(72, cy - 10, 94, 21, "panel") +
          box(72, cy - 10, 94 * p, 21, "muted", 0.22, 3) +
          txt(119, cy + 5, fixed(p * 100) + "%", "ink", true) +
          box(173, cy - 10, 94, 21, "panel") +
          box(173, cy - 10, 94 * q, 21, "c", 0.23, 3) +
          txt(220, cy + 5, fixed(q * 100, 2) + "%", "ink", true);
        cap += ". " + pronounce(s, t) + " " + fixed(p * 100) + "% → " + fixed(q * 100, 2) + "%";
      });
      if (result) {
        const compare =
          "P(" +
          target +
          ")    " +
          fixed(result.before * 100, 2) +
          "% → " +
          fixed(result.updated * 100, 2) +
          "%";
        marks += txt(141, base + 116, compare, "c", true);
        cap += ". " + compare;
        note = t(
          "上表保留原数。固定首尾两帧，步长为 1。只更新第 2 帧的三个分数，重新归一化后，目标转写的概率上升了。",
          "The table keeps the original counts. Update just the middle frame’s three scores at step size 1, then normalize again. The target becomes more likely."
        );
      } else {
        const breakdown = symbols.map((s) => joint[s]).join(" + ") + " = " + total;
        marks += txt(141, base + 116, breakdown, "c", true);
        note = t(
          `按第 2 帧把合格路径分组。A、B、空白各占 ${symbols.map((s) => joint[s]).join("、")} 份。每组除以 ${total}，就得到右列。`,
          `Group valid paths by frame 2. A, B and blank contribute ${symbols.map((s) => joint[s]).join(", ")} units respectively. Divide by ${total} for the right column.`
        );
      }
    } else {
      marks +=
        box(6, base, 270, 57, "panel") +
        txt(141, base + 22, detail, "ink", true) +
        txt(141, base + 45, summary, "c", true);
      if (done) marks += txt(141, base + 87, t("下一步 · 看第 2 帧", "Next · revisit frame 2"), "a", true);
      else {
        const legend = t(["留在原位", "前进一格", "跳过空白"], ["Stay", "Move", "Skip ·"]);
        legend.forEach((name, i) => {
          const x = 47 + 94 * i;
          marks +=
            box(x - 41, base + 70, 82, 41, hues[i], 0.08) +
            txt(x, base + 86, name, hues[i], true) +
            txt(x, base + 104, incoming.includes(j - i) ? mass[stamp - 1][j - i] : "—", hues[i], true);
        });
      }
    }
    return scene(
      base + 128,
      marks,
      result
        ? [
            [t("目标", "Target"), target],
            [t("原损失", "Old loss"), fixed(result.loss, 5)],
            [t("新损失", "New loss"), fixed(result.newLoss, 5)],
          ]
        : [
            [t("目标", "Target"), target],
            [
              teach ? t("A 的后验", "A posterior") : t("当前位置", "Slot"),
              teach ? fixed(posterior[0], 4) : done ? "✓" : "s" + j,
            ],
            [
              teach ? t("A 的梯度", "A gradient") : t("目标概率", "Target prob."),
              teach ? fixed(gradient[0], 4) : done ? percent(total) : "—",
            ],
          ],
      note,
      cap
    );
  }

  function decodeView(state, t) {
    const a = choices.decode[state.choice],
      k = state.frame;
    const { totals, counts, leaders, current, seen, greedy } = count(a, k);
    const top = leaders.map(label).join(" = ");
    const tail = t("首尾", "Ends") + "    A " + a / 10 + "   B 0.1   · " + (9 - a) / 10;
    let marks = txt(141, 16, tail, "muted", true);
    const item = current.y;
    for (let i = 0; i < 3; i++) {
      const s = current.raw[i],
        x = 32 + i * 66;
      marks +=
        box(x - 24, 26, 48, 27, symbolColor(s), 0.1, 6, symbolColor(s)) +
        txt(x, 45, s, symbolColor(s), true) +
        txt(x, 71, fixed(current.parts[i] / 10), "ink");
      if (i < 2) marks += txt(x + 33, 71, "×", "muted");
    }
    marks +=
      arrow(193, 40, 212, 40, "c") +
      box(218, 26, 58, 27, "c", 0.1, 6, "c") +
      txt(247, 45, label(item), "c", true) +
      txt(203, 71, "=", "muted") +
      txt(247, 71, fixed(current.mass / 1000), "c", true);
    const old = totals[item] - current.mass;
    const equation = label(item) + "    " + old + " + " + current.mass + " = " + totals[item];
    marks += box(6, 81, 270, 26, "panel") + txt(141, 99, equation, "ink", true);
    marks +=
      txt(28, 127, t("结果", "Text"), "muted", true) +
      txt(78, 127, t("条数", "Paths"), "muted", true) +
      txt(265, 127, t("累计 · 千分数", "Total / 1000"), "muted", true, "end");
    const start = 104,
      end = 231,
      scale = (end - start) / 400;
    for (const [i, s] of outputs.entries()) {
      const y = 148 + i * 24,
        v = totals[s],
        here = s === item,
        wins = leaders.includes(s);
      const before = here ? old : v;
      if (here) marks += box(3, y - 11, 276, 22, "b", 0.1, 6);
      if (wins) marks += box(5, y - 10, 46, 21, "c", 0.1, 5, "c");
      marks +=
        txt(28, y + 5, label(s), wins ? "c" : "ink", wins) +
        txt(78, y + 5, counts[s], "muted") +
        box(start, y - 6, end - start, 12, "panel", 1, 2);
      if (before) marks += box(start, y - 6, before * scale, 12, "a", 0.77, 0);
      if (here) marks += box(start + before * scale, y - 6, current.mass * scale, 12, "b", 0.96, 0);
      marks += txt(274, y + 5, v, wins ? "c" : here ? "b" : "ink", wins || here, "end");
    }
    const win = leaders.includes(greedy.y);
    const note =
      k === 0
        ? t(
            "第一条路径把每一帧最可能的符号连起来。只凭这一条就交卷，会漏掉谁？",
            "The first path uses each frame’s most likely symbol. What could we miss if we stopped here?"
          )
        : k === 26
          ? win
            ? t(
                "27 条路径已全部加完。这一次贪心答案与总概率最高的转写一致。把首尾改回 0.6 试试。",
                "All 27 paths are included. Greedy agrees with the top transcript here. Change the ends back to 0.6."
              )
            : t(
                "27 条路径已全部加完。贪心选出的转写输了。比较各行的累计概率，别只数路径条数。",
                "All 27 paths are included. Greedy loses here. Compare accumulated probabilities, not just path counts."
              )
          : leaders.length > 1
            ? t(
                "目前并列。继续把尚未计入的路径按转写分组，看看哪一行先增加。",
                "A tie so far. Keep grouping the remaining paths by transcript. Which row grows next?"
              )
            : t(
                `橙段给${pronounce(item, t)}加 ${current.mass} 份。青框标记暂时领先的一行，仍有 ${26 - k} 条路径没计入。`,
                `Orange adds ${current.mass} units to ${pronounce(item, t)}. Teal marks the current leader. ${26 - k} paths remain.`
              );
    const cap =
      t("首尾帧 A、B、空白概率 ", "Outer frames A, B, blank ") +
      [a / 10, 0.1, (9 - a) / 10].join(", ") +
      ". " +
      pronounce(current.raw, t) +
      " → " +
      pronounce(item, t) +
      ". " +
      current.parts.map((v) => v / 10).join(" × ") +
      " = " +
      fixed(current.mass / 1000) +
      ". " +
      t("结果、路径条数、千分数", "Text, paths, units per 1000") +
      ". " +
      outputs.map((s) => pronounce(s, t) + " " + counts[s] + ", " + totals[s]).join(". ");
    return scene(
      357,
      marks,
      [
        [t("贪心", "Greedy"), label(greedy.y)],
        [t("暂时领先", "Leading"), top],
        [t("已计入", "Counted"), percent(seen)],
      ],
      note,
      cap
    );
  }

  function draw(kind, state, zh) {
    return { collapse: collapseView, forward: forwardView, decode: decodeView }[kind](state, (cn, en) =>
      zh ? cn : en
    );
  }
  function jump(kind, choice, index) {
    const end = last(kind, { choice });
    if (kind === "forward") {
      const n = 2 * choices.forward[choice].length + 1;
      return [2 * n - 1, 3 * n - 1, end - 2, end - 1][index];
    }
    return [0, 4, end][index];
  }

  function mount(root) {
    const kind = root.dataset.ctc;
    if (!Object.hasOwn(choices, kind)) return;
    const first = kind === "collapse",
      second = kind === "forward",
      third = kind === "decode";
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind),
      playing = !media.matches && !globalThis.EasyMotion?.paused;
    let visible = false,
      timer,
      disposed = false;
    const button = (key, label, aria = "") =>
      `<button type="button" data-ctc-op="${key}"${aria ? ' aria-label="' + aria + '"' : ""}>${label}</button>`;
    const group = (key, heading, values) =>
      `<div class="ctc-menu" role="group" aria-label="${heading}"><span>${heading}</span><div style="--ctc-n:${values.length}">${values.map((label, i) => button(key + i, label, first ? pronounce(label, t) : "")).join("")}</div></div>`;
    const jumps = second
      ? t(["第 2 帧", "第 3 帧", "求和", "训练"], ["Frame 2", "Frame 3", "Sum", "Train"])
      : t(["第 1 条", "第 5 条", "全部"], ["Path 1", "Path 5", "All"]);
    const names = {
      collapse: t("先合并，再去空白", "Merge before dropping blanks"),
      forward: t("汇合路径与训练信号", "Forward sums and learning signals"),
      decode: t("逐帧选择和按转写求和", "Greedy paths and transcript sums"),
    };
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", names[kind]);
    root.innerHTML = `<div class="ctc-tools">${button("play", "")}${button("back", t("上一步", "Back"))}${button("next", t("下一步", "Next"))}${button("reset", t("复位", "Reset"))}</div>
    <div class="ctc-rail"><input type="range" step="1" min="0" aria-label="${t("动画进度", "Animation step")}"><b></b></div>
    <div class="ctc-settings">${group("choose", first ? t("逐帧路径", "Path") : second ? t("目标转写", "Transcript") : t("首尾两帧的 A 概率", "A in first and last frames"), third ? choices.decode.map((n) => n / 10) : choices[kind])}
    ${first ? "" : group("jump", second ? t("看末字或结果", "Last letter or result") : t("按概率从大到小", "Largest path first"), jumps)}</div>
    <div class="ctc-plot"></div><div class="ctc-stats"></div><div class="ctc-note"></div><div class="ctc-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const one = (selector) => root.querySelector(selector);
    const btn = (op) => one(`[data-ctc-op="${op}"]`);
    const play = btn("play"),
      rail = one("input");
    const size = () => last(kind, state);
    function step(delta) {
      state.frame = (state.frame + delta + size() + 1) % (size() + 1);
    }
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      if (!playing || !visible || !root.isConnected || document.hidden) return;
      const focus =
        state.frame === jump(kind, state.choice, 0) || state.frame === jump(kind, state.choice, 1);
      const delay =
        state.frame === size()
          ? 4700
          : first
            ? 2300
            : second
              ? state.frame === size() - 1
                ? 4500
                : focus || state.frame === size() - 2
                  ? 3200
                  : 1350
              : state.frame === 0 || state.frame === 4
                ? 2700
                : 805;
      timer = setTimeout(() => {
        if (disposed || !visible || document.hidden || !playing || !root.isConnected) return;
        step(1);
        render();
      }, delay);
    }
    function render(manual = false) {
      if (manual) playing = false;
      const shown = draw(kind, state, zh);
      const k = state.frame;
      const heading = first
        ? t("步骤 ", "Step ") + (k + 1) + " / 6"
        : second
          ? t("步骤 ", "Step ") + k + " / " + size()
          : t("路径 ", "Path ") + (k + 1) + " / 27";
      choices[kind].forEach((_, i) =>
        btn("choose" + i).setAttribute("aria-pressed", String(i === state.choice))
      );
      if (!first)
        jumps.forEach((_, i) =>
          btn("jump" + i).setAttribute("aria-pressed", String(k === jump(kind, state.choice, i)))
        );
      rail.max = size();
      rail.value = k;
      rail.setAttribute("aria-valuetext", heading);
      one(".ctc-rail b").textContent = heading;
      one(".ctc-plot").innerHTML = shown.svg;
      one(".ctc-stats").innerHTML = shown.stats
        .map(([name, value]) => `<div>${name}<b>${value}</b></div>`)
        .join("");
      one(".ctc-note").textContent = shown.note;
      if (manual) one(".ctc-live").textContent = heading + ". " + shown.spoken;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      if (playing && state.frame === size()) state.frame = 0;
      render(!playing);
    };
    btn("back").onclick = () => {
      step(-1);
      render(true);
    };
    btn("next").onclick = () => {
      step(1);
      render(true);
    };
    btn("reset").onclick = () => {
      state = initial(kind);
      render(true);
    };
    choices[kind].forEach((_, i) => {
      btn("choose" + i).onclick = () => {
        const updated = state.frame === size();
        const anchor = second ? jumps.findIndex((_, j) => state.frame === jump(kind, state.choice, j)) : -1;
        state.choice = i;
        state.frame = second && !updated ? jump(kind, i, Math.max(0, anchor)) : size();
        render(true);
      };
    });
    if (!first)
      jumps.forEach((_, i) => {
        btn("jump" + i).onclick = () => {
          state.frame = jump(kind, state.choice, i);
          render(true);
        };
      });
    rail.oninput = () => {
      state.frame = Number(rail.value);
      render(true);
    };
    const pause = () => {
      playing = false;
      sync();
    };
    const reduce = () => {
      if (media.matches) pause();
    };
    const focus = (event) => {
      if (event.target !== play && playing) pause();
    };
    rail.onpointerdown = pause;
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    root.addEventListener("focusin", focus);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", reduce);
    render();
    observer.observe(root);
    globalThis.EasyScenes?.register(root, {
      read: () => [state.frame, state.choice],
      valid: ([frame, choice]) =>
        choice >= 0 && choice < choices[kind].length && frame >= 0 && frame <= last(kind, { choice }),
      restore: ([frame, choice]) => {
        state = { frame, choice };
        render(true);
      },
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener("focusin", focus);
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", reduce);
    };
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      choices,
      outputs,
      symbols,
      rowsFor,
      paths,
      collapse,
      count,
      forward,
      trainOne,
      initial,
      last,
      draw,
      jump,
      mount,
    };
  if (typeof document === "undefined") return;
  let cleanups = [];
  function init() {
    cleanups.forEach((clean) => clean());
    cleanups = Array.from(document.querySelectorAll("[data-ctc]"), mount).filter(Boolean);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
