function systemsLabs({ tr, fmt }) {
  const purple = "var(--a-line)",
    teal = "var(--a-teal)",
    amber = "var(--a-tan)",
    grid = "var(--a-grid)",
    ink = "currentColor";
  const text = (x, y, s, c = ink, anchor = "middle", bold = false) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:${c};opacity:1;font-weight:${bold ? 650 : 400}">${s}</text>`;
  const rect = (x, y, w, h, c, opacity = 1, r = 3) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${opacity}"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const line = (x, y, X, Y, c = grid, dashed = false, weight = 1.5) =>
    `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${weight}" ${dashed ? 'stroke-dasharray="4 3"' : ""}/>`;
  const plot = (w, h, title, marks, note, pairs = []) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${marks}</svg>
    <div class="step-note">${note}</div>` +
    (pairs.length
      ? `<div class="readings">${pairs.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join("")}</div>`
      : "");
  const pct = (n) => fmt(n * 100, 1) + "%";
  const series = (min, max, initial, speed, stops) => ({ min, max, initial, speed, step: 1, stops });
  const steps = (min, max, seconds) => ({ min, max, initial: min, seconds, step: 1 });
  const index = tr("步骤", "Step");

  function tokens(k, merged, w) {
    const ids = merged ? [3, 2, 3] : [0, 1, 2, 0, 1],
      chars = ["小", "猫", "追", "小猫"],
      E = [
        [1, 0],
        [0, 2],
        [2, 1],
        [1, 2],
      ];
    const x = (i) => 10 + (i * (w - 20)) / 5,
      dx = x(1) - x(0);
    let offset = 0,
      pos = 0;
    let g = text(12, 20, tr("字位", "Character"), ink, "start");
    [..."小猫追小猫"].forEach((ch, i) => {
      const active = i === k - 1;
      g +=
        rect(x(i) + 2, 30, dx - 4, 30, active ? amber : grid, active ? 0.22 : 0.75) +
        text(x(i + 0.5), 50, ch, active ? amber : ink, "middle", active);
    });
    ids.forEach((id, i) => {
      const n = chars[id].length,
        active = k - 1 >= offset && k - 1 < offset + n;
      if (active) pos = i;
      const center = x(offset + n / 2),
        c = active ? purple : ink;
      g +=
        rect(x(offset) + 2, 82, n * dx - 4, 50, active ? purple : grid, active ? 0.17 : 0.8) +
        text(center, 101, chars[id], c, "middle", active) +
        text(center, 121, "ID " + id, c);
      for (let j = 0; j < n; j++) g += line(x(offset + j + 0.5), 60, center, 82, active ? purple : grid);
      g += text(center, 151, "i = " + i, c);
      offset += n;
    });
    const id = ids[pos],
      [a, b] = E[id],
      p = pos / 2;
    const c1 = w * 0.17,
      c2 = w * 0.5,
      c3 = w * 0.83;
    [
      [c1, "E[" + id + "]", a, b, purple],
      [c2, "P[" + pos + "]", 0, p, teal],
      [c3, "X[" + pos + "]", a, b + p, amber],
    ].forEach(([x0, label, v, t, c]) => {
      g +=
        text(x0, 181, label, c, "middle", true) +
        rect(x0 - w * 0.136, 190, w * 0.272, 34, c, 0.13) +
        text(x0, 212, `(${v}, ${t})`, c, "middle", true);
    });
    g += text(w * 0.335, 211, "+") + text(w * 0.665, 211, "=");
    return plot(
      w,
      238,
      tr("字到词元，查表后加位置", "Character to token, lookup and position"),
      g,
      tr(`第 ${k} 个字 → ${chars[id]} → 位置 ${pos}`, `Character ${k} → ${chars[id]} → position ${pos}`),
      [
        [tr("词元数", "Tokens"), ids.length],
        [tr("输入形状", "Input shape"), `${ids.length} × 2`],
      ]
    );
  }

  // A teaching BPE over the three BMP characters 小, 猫, 追. Rows are separate
  // chunks. A rule joins whole tokens, never a substring of an earlier merge.
  function bpeMerge(parts, [left, right]) {
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === left && parts[i + 1] === right) {
        out.push(left + right);
        i++;
      } else out.push(parts[i]);
    }
    return out;
  }

  function bpeRound(rows) {
    const counts = new Map();
    for (const { parts, copies } of rows) {
      for (let i = 1; i < parts.length; i++) {
        const pair = [parts[i - 1], parts[i]];
        const key = pair.join(" + ");
        if (!counts.has(key)) counts.set(key, { pair, key, count: 0 });
        counts.get(key).count += copies;
      }
    }
    const entries = [...counts.values()];
    // Keep the first maximum in row order, then left to right within the row.
    const best = entries.reduce((a, b) => (b.count > a.count ? b : a));
    return { rows, entries, best };
  }

  function bpeExperiment(weights) {
    const [a, c] = weights.split(",").map(Number);
    const rounds = [
      bpeRound(
        ["小猫", "小猫追", "猫追"].map((word, i) => ({
          parts: [...word],
          copies: [a, 1, c][i],
        }))
      ),
    ];
    const test = "小猫追小猫";
    const inputs = [[...test]];
    const vocab = [...new Set(rounds[0].rows.flatMap((row) => row.parts))];
    const rules = [];
    for (let i = 0; i < 2; i++) {
      const { rows, best } = rounds[i];
      const rule = best.pair;
      rules.push(rule);
      vocab.push(rule.join(""));
      rounds.push(bpeRound(rows.map(({ parts, copies }) => ({ parts: bpeMerge(parts, rule), copies }))));
    }
    for (const rule of rules) inputs.push(bpeMerge(inputs[inputs.length - 1], rule));
    // A deliberately different tokenizer, using the very same five strings.
    const longest = [];
    const sorted = [...vocab].sort((u, v) => v.length - u.length);
    for (let i = 0; i < test.length; ) {
      const part = sorted.find((token) => test.startsWith(token, i));
      longest.push(part);
      i += part.length;
    }
    return { rounds, rules, inputs, longest, initialSize: vocab.length - rules.length };
  }

  function bpe(k, weights, w) {
    const { rounds, rules, inputs, longest, initialSize } = bpeExperiment(weights);
    const learned = Math.min(2, Math.floor(k / 2));
    const applied = Math.max(0, k - 5);
    const { rows, entries, best } = rounds[learned];
    const input = inputs[applied];
    const colors = [purple, teal];
    const pending = k === 1 || k === 3;
    const total = rows.reduce((sum, row) => sum + row.copies * row.parts.length, 0);
    const phase = tr(
      ["选第 1 对", "重新计数", "选第 2 对", "训练完成"],
      ["Pick pair 1", "Recount", "Pick pair 2", "Training done"]
    )[Math.min(k, 4) - 1];
    let g =
      text(9, 17, phase, ink, "start", true) +
      text(w - 9, 17, tr(`训练集 · ${total} 词元`, `Train · ${total} tokens`), ink, "end");

    // Width tracks character spans. In a merged tile the internal boundary disappears.
    function strip(parts, y, start, dx, offset, focus, joined) {
      let cursor = offset;
      for (const part of parts) {
        const x = start + cursor * dx;
        const size = part.length * dx;
        const rank = rules.findIndex((rule) => rule.join("") === part);
        const color = rank < 0 ? ink : colors[rank];
        const strong = part === joined;
        g += rect(x + 2, y, size - 4, 24, rank < 0 ? grid : color, rank < 0 ? 0.8 : strong ? 0.24 : 0.12, 5);
        g += text(x + size / 2, y + 16, part, ink, "middle", strong);
        cursor += part.length;
      }
      if (focus == null) return;
      const [left, right] = rules[focus];
      let i = offset;
      parts.forEach((part, j) => {
        if (part === left && parts[j + 1] === right) {
          const x = start + i * dx,
            end = x + (left.length + right.length) * dx;
          const color = colors[focus];
          g +=
            line(x + 4, y + 26, end - 4, y + 26, color, false, 2.4) +
            dot(x + 4, y + 26, 2.2, color) +
            dot(end - 4, y + 26, 2.2, color);
        }
        i += part.length;
      });
    }

    rows.forEach(({ parts, copies }, j) => {
      const y = 25 + j * 31;
      g += text(10, y + 16, "ABC"[j] + " × " + copies, ink, "start", true);
      strip(
        parts,
        y,
        57,
        (w - 64) / 3,
        j === 2 ? 1 : 0,
        pending ? learned : null,
        k === 2 || k === 4 ? rules[learned - 1].join("") : ""
      );
    });

    g +=
      text(9, 133, tr("当前相邻对", "Adjacent pair"), ink, "start", true) +
      text(w - 9, 133, tr("次数", "Count"), ink, "end", true);
    entries.forEach((entry, j) => {
      const y = 141 + j * 23,
        width = w - 117;
      const active = pending && entry === best;
      const color = active ? colors[learned] : ink;
      g +=
        text(10, y + 13, entry.key, color, "start", active) +
        rect(81, y + 2, width, 12, grid) +
        rect(81, y + 2, (width * entry.count) / 4, 12, color, active ? 0.92 : 0.43) +
        text(w - 11, y + 13, entry.count, color, "end", active);
    });
    if (learned === 2) g += text(w / 2, 178, tr("训练上限 · 2 轮", "Training stops after 2 rounds."));
    for (let i = 0; i < 2; i++) {
      const span = (w - 38) / 2,
        x = i === 0 ? 8 : w - 8 - span;
      const show = i < learned || (i === learned && pending);
      const focus = k <= 4 ? Math.floor((k - 1) / 2) === i : (k === 7 ? 1 : 0) === i;
      const color = show ? colors[i] : ink;
      g +=
        rect(x, 190, span, 29, show ? color : grid, show ? (focus ? 0.2 : 0.09) : 0.65, 6) +
        text(x + span / 2, 209, `${i + 1} · ${show ? rules[i].join(" + ") : "…"}`, ink, "middle", show);
      if (focus) g += line(x + 6, 219, x + span - 6, 219, color, false, 2.4);
    }
    g += text(w / 2, 209, "→", ink, "middle", true) + line(8, 230, w - 8, 230);
    g +=
      text(9, 249, tr("新句", "New text"), ink, "start", true) +
      text(w - 9, 249, tr(`已用 ${applied}/2 条`, `Applied ${applied}/2`), ink, "end");
    const dx = (w - 14) / 5;
    strip(input, 257, 7, dx, 0, k === 5 ? 0 : k === 6 ? 1 : null, applied ? rules[applied - 1].join("") : "");
    g +=
      text(9, 304, tr("最长优先", "Longest first"), ink, "start", true) +
      text(w - 9, 304, tr("从左到右", "Left to right"), ink, "end");
    if (learned === 2) strip(longest, 312, 7, dx, 0, null, "");
    else
      g +=
        rect(9, 312, w - 18, 24, grid, 0.6, 5) +
        text(w / 2, 328, tr("等词表建好再比较", "Wait for the full vocabulary"));
    // A dot under each first boundary lets readers compare the two splits.
    if (k === 7) {
      g += dot(7 + dx * input[0].length, 286, 3.4, amber);
      g += dot(7 + dx * longest[0].length, 341, 3.4, amber);
    }
    const first = rules[0].join(""),
      second = rules[1].join("");
    const tied = rounds[0].entries.every((e) => e.count === rounds[0].best.count);
    const inTest = inputs[0].filter(
      (part, i) => part === rules[0][0] && inputs[0][i + 1] === rules[0][1]
    ).length;
    const notes = [
      tied
        ? tr(
            "两对各出现 3 次。按本例约定，先看到 A 行的“小 + 猫”，它先合并。",
            "Both pairs occur 3 times. Our tie rule picks 小 + 猫 because row A comes first."
          )
        : tr(
            `紫线连接第 1 轮胜出的相邻对。每行要按左边的份数计数，合计 ${rounds[0].best.count} 次。`,
            `Purple joins the winning pair. Count every copy of each row to get ${rounds[0].best.count} matches.`
          ),
      tr(
        `B 行的“猫”已并入“${first}”。原来的另一对少了 1 次，现在只剩 ${rounds[1].best.count} 次。`,
        `Row B now contains ${first}. Its 猫 cannot enter the other pair, so that count falls by one to ${rounds[1].best.count}.`
      ),
      tr(
        `青线标出第 2 轮胜出的“${second}”。B 行的新组合只出现 1 次。`,
        `Teal marks the second winner, ${second}. The new pair in row B occurs only once.`
      ),
      tr(
        `保留 3 个单字，再加入“${first}”和“${second}”。下方用这 5 项从左取最长，供稍后比较。`,
        `Keep the 3 characters and add ${first} and ${second}. The bottom row takes the longest match from the left using these 5 entries.`
      ),
      tr(
        `换到新句。先找规则 1 的“${first}”，共 ${inTest} 处。无需在新句上重新排规则。`,
        `Read the new text using rule 1 first. It matches ${first} at ${inTest} ${inTest === 1 ? "site" : "sites"}. Keep the learned order.`
      ),
      inputs[1].length === inputs[2].length
        ? tr(
            "两处“小猫”已合并。第 2 条需要独立的“猫”和“追”，找不到就跳过。",
            "Both copies of 小猫 have merged. Rule 2 needs separate 猫 and 追 tokens. There is no match."
          )
        : tr(
            "紫色词元已合并。青线只连着句尾的一处“小 + 猫”。",
            "The purple merge is complete. Only the final 小 + 猫 remains on the teal line."
          ),
      input.join("|") === longest.join("|")
        ? tr(
            "橙点对齐，这次两种切法相同。保持第 7 步，换成 2 · 3 比较边界。",
            "The orange dots line up. The splits agree. Stay on step 7 and switch to 2 · 3 to compare."
          )
        : tr(
            "两行各有 3 个词元。橙点标出第一道分界，上面在“小”后，下面在“小猫”后。",
            "Both give 3 tokens. Orange dots mark the first boundary, after 小 above and 小猫 below."
          ),
    ];
    const label = [
      phase,
      ...rows.map(({ parts, copies }, j) => "ABC"[j] + " × " + copies + " · " + parts.join(" / ")),
      ...entries.map((e) => e.key + " × " + e.count),
      ...rules
        .slice(0, learned + Number(pending))
        .map((rule, i) => tr("规则 ", "Rule ") + (i + 1) + " · " + rule.join(" + ")),
      tr("新句 ", "New text ") + input.join(" / "),
      ...(learned === 2 ? [tr("最长优先 ", "Longest first ") + longest.join(" / ")] : []),
    ].join(". ");
    return plot(w, 346, label, '<g style="font-size:13px">' + g + "</g>", notes[k - 1], [
      [tr("训练词元数", "Train tokens"), total],
      [tr("词表大小", "Vocabulary"), initialSize + learned],
      [tr("新句词元数", "Text tokens"), input.length],
    ]);
  }

  function sample(t, u, w) {
    const names = tr(["球", "鱼", "光"], ["ball", "fish", "light"]),
      colors = [purple, teal, amber];
    const ex = [0, -1, -2].map((s) => Math.exp(s / t)),
      p = ex.map((v) => v / (ex[0] + ex[1] + ex[2]));
    const selected = u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2;
    let g =
      text(12, 20, tr("候选 · 分数", "Token · score"), ink, "start") +
      text(w - 12, 20, tr("概率", "Probability"), ink, "end");
    let edge = 0;
    for (let j = 0; j < 3; j++) {
      const y = 36 + 39 * j,
        c = colors[j];
      g +=
        text(12, y + 15, `${names[j]} · ${2 - j}`, c, "start", true) +
        rect(82, y, w - 148, 21, grid) +
        rect(82, y, (w - 148) * p[j], 21, c) +
        text(w - 10, y + 15, pct(p[j]), c, "end", true);
      g += rect(14 + edge * (w - 28), 182, (w - 28) * p[j], 23, c, 1, 0);
      edge += p[j];
    }
    const sx = 14 + u * (w - 28);
    g +=
      line(sx, 171, sx, 212, ink, false, 2) +
      dot(sx, 172, 4, ink) +
      text(sx, 162, "u = " + u, ink, u > 0.86 ? "end" : "middle") +
      text(14, 224, 0) +
      text(w - 14, 224, 1);
    return plot(
      w,
      237,
      tr("温度决定采样区间的宽度", "Temperature and probability intervals"),
      g,
      tr(`落入「${names[selected]}」的区间`, `Draw lands on “${names[selected]}”`),
      [
        [tr("最高分", "Top token"), names[0]],
        [tr("采样结果", "Sample"), names[selected]],
        [tr("球的损失", "Loss for ball"), fmt(-Math.log(p[0]))],
      ]
    );
  }

  // Equal step costs. Queue ties use insertion order, after h for A*.
  const maze = ["S..#...G", ".#.#.#..", ".#...#..", "...#....", ".#.#.#..", "........"];
  function search(informed) {
    const h = (i) => (informed ? 7 - (i % 8) + Math.floor(i / 8) : 0);
    const cost = [0],
      parent = [],
      front = [0],
      seen = new Set(),
      frames = [{ front: [0], seen: [], route: [] }];
    while (front.length) {
      front.sort((a, b) => cost[a] + h(a) - cost[b] - h(b) || h(a) - h(b));
      const v = front.shift(),
        row = Math.floor(v / 8),
        col = v % 8;
      seen.add(v);
      let route = [];
      if (v === 7) {
        for (let i = v; i != null; i = parent[i]) route.push(i);
      } else {
        for (const [r, c] of [
          [row, col + 1],
          [row + 1, col],
          [row, col - 1],
          [row - 1, col],
        ]) {
          const j = r * 8 + c;
          if (!maze[r]?.[c] || maze[r][c] === "#" || seen.has(j) || cost[j] <= cost[v] + 1) continue;
          cost[j] = cost[v] + 1;
          parent[j] = v;
          if (!front.includes(j)) front.push(j);
        }
      }
      frames.push({ front: [...front], seen: [...seen], v, route, d: cost[v], h: h(v) });
      if (v === 7) break;
    }
    return frames;
  }
  const bfs = search(false),
    astar = search(true),
    limit = Math.max(bfs.length, astar.length) - 1;
  function explore(k, heur, w) {
    const narrow = w < 460,
      zone = narrow ? w : w / 2,
      d = Math.min(34, (zone - 22) / 8),
      span = d * 6 + 64;
    const left = bfs[Math.min(k, bfs.length - 1)],
      right = heur ? astar[Math.min(k, astar.length - 1)] : left;
    // The SVG is a single accessible image, so describe this frame in its name.
    const describe = (name, state) => {
      if (!state.seen.length)
        return tr(`${name} 从 S 出发，尚未取出格子。`, `${name} starts at S. No cells popped yet.`);
      const row = Math.floor(state.v / 8) + 1,
        col = (state.v % 8) + 1,
        status = state.route.length
          ? tr("已到达终点", "goal reached")
          : tr("尚未到达终点", "still searching");
      return tr(
        `${name} 已取出 ${state.seen.length} 格，当前在第 ${row} 行第 ${col} 列，代价 ${state.d}，${status}。`,
        `${name} popped ${state.seen.length} cell${state.seen.length === 1 ? "" : "s"}. Row ${row}, column ${col}, cost ${state.d}, ${status}.`
      );
    };
    let g = "";
    [left, right].forEach((state, idx) => {
      const dx = (zone - d * 8) / 2 + (narrow ? 0 : idx * zone),
        dy = 32 + (narrow ? idx * span : 0);
      const X = (i) => dx + (i % 8) * d,
        Y = (i) => dy + Math.floor(i / 8) * d;
      const name = idx ? "A*" : "BFS";
      g +=
        text(dx, dy - 12, name + (idx && !heur ? " · h=0" : ""), ink, "start", true) +
        text(dx + 8 * d, dy - 12, `${state.seen.length} ${tr("已取出", "popped")}`, ink, "end");
      for (let j = 0; j < 48; j++) {
        const tile = maze[Math.floor(j / 8)][j % 8],
          wall = tile === "#";
        const current = state.v === j,
          open = state.front.includes(j),
          used = state.seen.includes(j);
        const c = wall ? ink : current ? amber : open ? teal : used ? purple : grid;
        g += rect(X(j) + 1, Y(j) + 1, d - 2, d - 2, c, wall ? 0.68 : used || open ? 0.22 : 0.7);
        if (open) g += dot(X(j) + d / 2, Y(j) + d / 2, 2.7, teal);
        if (current) g += rect(X(j) + 1, Y(j) + 1, d - 2, d - 2, amber, 0.45);
        if (tile === "S" || tile === "G")
          g += text(X(j) + d / 2, Y(j) + d / 2 + 4, tile, ink, "middle", true);
      }
      state.route.forEach((j, i, r) => {
        if (i)
          g += line(X(j) + d / 2, Y(j) + d / 2, X(r[i - 1]) + d / 2, Y(r[i - 1]) + d / 2, amber, false, 2.5);
      });
      const eq = state.route.length
        ? `${tr("最短路", "Shortest")} · ${state.d}`
        : k === 0
          ? tr("从 S 出发", "Start at S")
          : idx
            ? `f = ${state.d} + ${state.h} = ${state.d + state.h}`
            : `g = ${state.d}`;
      g += text(dx + 4 * d, dy + 6 * d + 19, eq, ink, "middle", true);
    });
    return plot(
      w,
      narrow ? 2 * span : span,
      describe("BFS", left) + " " + describe(heur ? "A*" : "A* (h = 0)", right),
      g,
      tr(
        "青点待取 · 紫格已取 · 橙色为当前格或最终路径",
        "Teal dot = queued · purple = popped · orange = current or final path"
      )
    );
  }

  // Replaying from S makes jumps between rules or bookmarked steps independent.
  function junction(k, mode, w) {
    const roads = [
      ["S", "A", 3],
      ["S", "B", 1],
      ["B", "A", 1],
      ["A", "G", 3],
    ];
    const h = { S: 3, A: mode === "fix" ? 3 : 0, B: mode === "over" ? 6 : 4, G: 0 };
    const reopen = mode === "reopen" || mode === "over";
    const g = { S: 0 },
      paths = { S: "S" },
      open = ["S"],
      closed = new Set(),
      pops = [];
    const f = (v) => g[v] + h[v];
    let current, blocked, previousGoal;
    for (let i = 0; i < k; i++) {
      previousGoal = g.G;
      current = open.shift();
      pops.push(current);
      if (current === "G") break;
      closed.add(current);
      for (const [u, v, cost] of roads) {
        if (u !== current) continue;
        const offer = g[u] + cost;
        if (offer >= (g[v] ?? Infinity)) continue;
        if (closed.has(v) && !reopen) {
          blocked = u + v;
          continue;
        }
        closed.delete(v);
        g[v] = offer;
        // Keep a snapshot per offer. Reopening A does not yet improve G.
        paths[v] = paths[u] + v;
        if (!open.includes(v)) open.push(v);
      }
      open.sort((u, v) => f(u) - f(v) || h[u] - h[v]);
    }
    const finished = current === "G";
    const path = finished ? paths.G.split("").join(" → ") : "";
    const queue = open.map((v) => v + " · " + f(v));
    const red = "var(--a-red)";
    const shade = (v) => (v === current ? amber : open.includes(v) ? teal : closed.has(v) ? purple : ink);
    const nodes = Object.keys(h);
    const entries = nodes.map((v) => [
      v,
      g[v] ?? "—",
      h[v],
      paths[v] ? f(v) : "—",
      paths[v]?.slice(-2, -1) || "—",
    ]);
    let sum,
      change,
      note,
      accent = teal;
    if (!current) {
      sum = "f(S) = 0 + 3 = 3";
      change = tr("先取 S", "Pop S first");
      note = tr(
        "从 S 出发，花费为 0。先把每条路线的票价加起来，哪条更便宜？",
        "Start at S with cost 0. Add the edge costs along each route. Which is cheaper?"
      );
    } else if (current === "S") {
      sum = `f(A) = ${f("A")}   ·   f(B) = ${f("B")}`;
      change = tr(`下一个取 ${open[0]}`, `Next up · ${open[0]}`);
      note =
        open[0] === "A"
          ? tr(
              `去 A 花 3，比去 B 多花 2。加上剩余估计，A 的总分 3 却小于 B 的 ${f("B")}。`,
              `A costs 3 to reach, two more than B. Add the estimates and A scores 3, below B’s ${f("B")}.`
            )
          : tr(
              "把 A 的估计补到 3，A 的总分升到 6。B 以 5 先出队，路线的实际代价没有变。",
              "Raising A’s estimate to 3 lifts its score to 6. B goes first at 5. Both routes still cost the same as before."
            );
    } else if (current === "B") {
      sum = "B → A   ·   " + g.B + " + 1 = 2";
      if (blocked) {
        accent = red;
        change = tr("拒绝更新 · g(A) 仍为 3", "Blocked · g(A) stays 3");
        note = tr(
          "经 B 只花 2 就能到 A，但 A 已关闭。虚线标出被拒绝的改进。试着在这一步切到允许重开。",
          "B offers a cheaper way to A for 2. The dashed edge shows the rejected improvement. Try Reopen at this step."
        );
      } else if (pops.includes("A")) {
        change = tr("重开 A · g(A) 从 3 到 2", "Reopen A · g(A)  3 → 2");
        note = tr(
          "A 改从 B 到达，带着总分 2 回到队首。G 还记着旧路线的 6。再取一次 A 才会更新 G。",
          "A now comes via B and heads the queue at 2. G still holds the old cost 6. Pop A again to update G."
        );
      } else {
        change = tr("更新队中 A · 3 → 2", "A in queue · 3 → 2");
        note = tr(
          "A 还在排队。到 A 的代价降到 2，总分变成 2 + 3 = 5。这里没有重开任何点。",
          "A is still waiting. Its cost falls to 2 and its score becomes 2 + 3 = 5. No node needed reopening."
        );
      }
    } else if (current === "A") {
      sum = "A → G   ·   " + g.A + " + 3 = " + g.G;
      change = `g(G)    ${previousGoal ?? "—"} → ${g.G}`;
      note =
        open[0] === "B"
          ? tr(
              "看见 G 了，先别停。B 的总分 5 小于 G 的 6。经 B 再到 A 会花多少？",
              "G is visible. Keep going. B scores 5, below G’s 6. How much would it cost to reach A via B?"
            )
          : mode === "over"
            ? tr(
                "B 的总分是 1 + 6 = 7。G 以 6 排在前面，允许重开还有机会起作用吗？",
                "B scores 1 + 6 = 7. G leads at 6. Will the chance to reopen A ever come?"
              )
            : tr(
                "到 A 花 2，沿最后一条边再花 3。G 以总分 5 排在队首，下一步才取出它。",
                "Pay 2 to reach A and 3 for the last edge. G leads at 5. It will be popped on the next step."
              );
    } else {
      sum = path + "     · " + g.G;
      accent = g.G === 5 ? teal : red;
      change = tr(`取出 G · 共 ${pops.length} 次出队`, `Stop · G on pop ${pops.length}`);
      note =
        mode === "over"
          ? tr(
              "B 还在队里，搜索已经结束。高估把 B 挤到了 G 后面，重开规则没有机会生效。",
              "B is still waiting when the search stops. An overestimate put B behind G. Reopening never had a chance."
            )
          : blocked
            ? tr(
                "取出 G，返回 6。经 B 只需 5，省下的 1 在拒绝更新 A 时丢掉了。",
                "G returns 6. The route via B costs 5. Refusing to update A lost the saving of 1."
              )
            : reopen
              ? tr(
                  "得到代价 5。A 出队两次，实际路线只经过它一次。对照上面的两行记录。",
                  "Cost 5. A was popped twice but appears just once on the route. Compare the pop history with the route."
                )
              : tr(
                  "得到代价 5。B 比 A 更早出队，A 第一次出队时就已拿到最便宜的路线。",
                  "Cost 5. B came before A, so A already had its cheapest route on its first pop."
                );
    }
    // Early finishes use the remaining frames for an audit, never extra pops.
    const audit = finished && k > pops.length;
    if (audit && k === 4) {
      sum = "h(B) = 6   ·   1 + 3 = 4";
      change = tr("高估了 2", "Too high by 2");
      note = tr(
        "搜索已停止。沿 B 到 G 的两条边只需 4，估计却是 6。B 的总分也多了 2。",
        "Search has stopped. The two edges from B to G cost only 4. Estimating 6 inflated B’s score by 2."
      );
    } else if (audit) {
      sum = "S → B → A → G     · 5";
      change = tr(`最优 5 · 返回 ${g.G}`, `Best 5 · Returned ${g.G}`);
      note =
        g.G === 5
          ? tr(
              "搜索已停止。沿青线相加，1 + 1 + 3 = 5。试试允许重开，比较两种方案取出 A 的次数。",
              "Search has stopped. Teal route costs 1 + 1 + 3 = 5. Switch to Reopen and count how often A was popped."
            )
          : tr(
              "搜索已停止。青线标出被错过的最优路线，1 + 1 + 3 = 5。表里保留实际返回的 6。",
              "Search has stopped. Teal traces the missed route for 1 + 1 + 3 = 5. The table keeps the returned 6."
            );
    }

    // Two panels stack on a phone. Edge labels sit outside the shaft, even at 235 px.
    const stack = w < 500,
      zone = stack ? w : Math.round(w / 2),
      left = stack ? 0 : zone + 4;
    const top = stack ? 210 : 0,
      right = w - left;
    const cx = zone / 2,
      dx = Math.min(192, cx - 24);
    const pos = { S: [cx - dx, 77], A: [cx, 24], B: [cx, 130], G: [cx + dx, 77] };
    let marks = "";
    for (const [u, v, cost] of roads) {
      const [x, y] = pos[u],
        [X, Y] = pos[v];
      const len = Math.hypot(X - x, Y - y),
        a = (X - x) / len,
        b = (Y - y) / len;
      const ex = X - 19 * a,
        ey = Y - 19 * b;
      const denied = !finished && blocked === u + v;
      const active = audit
        ? (k === 4 ? "BAG" : "SBAG").includes(u + v)
        : finished
          ? paths.G.includes(u + v)
          : u === current;
      const color = denied ? red : active ? teal : ink;
      const offset = v === "B" || u === "B" ? 14 : -14;
      marks +=
        `<g opacity="${active ? 1 : 0.5}">` +
        line(x + 18 * a, y + 18 * b, ex, ey, color, denied, active ? 3 : 1.5) +
        `<path d="M${ex} ${ey}L${ex - 8 * a + 4 * b} ${ey - 8 * b - 4 * a}L${ex - 8 * a - 4 * b} ${ey - 8 * b + 4 * a}Z" fill="${color}"/></g>` +
        text(
          (x + X) / 2 - offset * b,
          (y + Y) / 2 + offset * a + 4,
          cost,
          active ? color : ink,
          "middle",
          true
        );
    }
    for (const v of nodes) {
      const [x, y] = pos[v],
        color = shade(v);
      marks +=
        dot(x, y, 15, "var(--md-code-bg-color)") +
        `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${color}" stroke-width="${v === current ? 3 : 1.5}"/>` +
        text(x, y + 4, v, ink, "middle", true);
    }
    const lane = (y, title, items, n, color) => {
      const unit = Math.min((zone - 83) / n, 265 / n);
      const offset = (zone - 83 - unit * n) / 2;
      marks += text(6 + offset, y, title, ink, "start", true);
      for (let i = 0; i < n; i++) {
        const active = i < items.length,
          fill = n === 5 && i === items.length - 1 ? amber : color;
        const x = 76 + offset + i * unit;
        marks += rect(x + 1, y - 15, unit - 3, 21, active ? fill : grid, active ? 0.16 : 0.45, 5);
        if (active) marks += text(x + unit / 2, y, items[i], ink, "middle", true);
      }
    };
    lane(169, tr("已取出", "Popped"), pops, 5, purple);
    lane(196, tr("队列 · f", "Queue · f"), queue, 2, teal);
    if (!stack) marks += line(left - 2, 6, left - 2, 199);
    const cols = [0.1, 0.29, 0.47, 0.65, 0.88].map((p) => left + right * p);
    const header = [tr("点", "Node"), "g", "h", "f", tr("来自", "Via")];
    header.forEach((name, i) => (marks += text(cols[i], top + 19, name, ink, "middle", true)));
    entries.forEach((row, j) => {
      const y = top + 43 + 26 * j,
        v = row[0],
        c = shade(v);
      marks +=
        rect(left + 5, y - 16, right - 10, 23, c, paths[v] ? 0.09 : 0.03, 5) +
        rect(left + 5, y - 16, 3, 23, c, paths[v] ? 1 : 0.3);
      row.forEach(
        (s, i) =>
          (marks += text(
            cols[i],
            y,
            s,
            i === 3 && open.includes(v) ? teal : ink,
            "middle",
            i === 0 || i === 3
          ))
      );
    });
    marks +=
      rect(left + 5, top + 140, right - 10, 62, accent, 0.09, 7) +
      text(left + right / 2, top + 165, sum, ink, "middle", true) +
      text(left + right / 2, top + 189, change, accent, "middle", true);
    const spoken = [
      tr("各段票价", "Edge costs") + " S→A 3, S→B 1, B→A 1, A→G 3",
      tr("已取出", "Popped") + " " + (pops.join(" ") || "—"),
      tr("队列与总分", "Queue and scores") + " " + (queue.join(", ") || "—"),
      header.join(", "),
      ...entries.map((row) => row.join(", ")),
      sum,
      change,
    ].join(". ");
    return plot(w, top + 209, spoken, `<g style="font-size:13px">` + marks + "</g>", note, [
      [tr("最优代价", "Optimal"), 5],
      [tr("G 的记录", "G so far"), g.G ?? "—"],
      [tr("重复取出", "Repops"), pops.length - new Set(pops).size],
    ]);
  }

  function returns(gamma, n, w) {
    const stride = (w - 64) / n,
      X = (j) => 32 + j * stride;
    const g0 = 8 * gamma ** (n - 1);
    let g = text(
      12,
      19,
      tr("走远路 · 各格剩余回报", "Long route · return from each cell"),
      ink,
      "start",
      true
    );
    for (let j = 0; j <= n; j++) {
      if (j < n) g += line(X(j), 73, X(j + 1), 73, teal);
      g +=
        rect(X(j) - 18, 55, 36, 36, j === n ? amber : teal, 0.19) +
        text(X(j), 78, j === n ? "+8" : j === 0 ? "S" : j, ink, "middle", true);
      if (j < n) g += text(X(j), 45, fmt(8 * gamma ** (n - j - 1), 2), teal);
    }
    for (const [i, val, label, c] of [
      [0, 4, tr("近", "Near"), purple],
      [1, g0, tr("远", "Far"), teal],
    ]) {
      const y = 118 + 43 * i;
      g +=
        text(12, y + 16, label, c, "start", true) +
        rect(55, y, w - 113, 22, grid) +
        rect(55, y, ((w - 113) * val) / 8, 22, c) +
        text(w - 10, y + 16, fmt(val, 2), c, "end", true);
    }
    g += line(55 + (w - 113) / 2, 106, 55 + (w - 113) / 2, 192, ink, true);
    return plot(
      w,
      205,
      tr("折扣让远处奖励的现值下降", "Discounting future rewards"),
      g,
      `G = 8 × ${fmt(gamma, 2)}<sup>${n - 1}</sup> = ${fmt(g0)}`,
      [
        [tr("近路步数", "Near steps"), 1],
        [tr("远路步数", "Far steps"), n],
        [tr("优先选择", "Prefer"), g0 > 4 ? tr("远", "Far") : g0 < 4 ? tr("近", "Near") : tr("相同", "Tie")],
      ]
    );
  }

  // Start from V0=0 each time so a copied frame needs only k and p.
  // Each candidate reads the preceding row, including when A changes its action.
  function bellman(k, chance, w) {
    const [numerator, denominator = 1] = chance.split("/").map(Number);
    const prize = (8 * numerator) / denominator;
    const rows = [{ values: [0, 0, 0] }];
    const exits = [4, 3];
    for (let j = 1; j <= k; j++) {
      const [, a, b] = rows[j - 1].values;
      const go = [0.8 * a, 0.8 * b];
      rows.push({ go, values: [Math.max(4, go[0]), Math.max(3, go[1]), prize] });
    }
    const { values, go } = rows[k];
    const old = rows[Math.max(0, k - 1)].values;
    // All six settings give exact values to at most two decimal places.
    const show = (n) => String(Number(n.toFixed(2)));
    const order = (n, e) => (Math.abs(n - e) < 1e-9 ? 0 : Math.sign(n - e));
    const action = (i) => {
      if (!k) return "—";
      const cmp = order(go[i], exits[i]);
      if (!cmp) return tr("都可", "Either");
      if (i === 0) return cmp > 0 ? tr("远路", "Far") : tr("近路", "Near");
      return cmp > 0 ? tr("继续", "Go on") : tr("领取", "Cash out");
    };
    const arrow = (x, y, x2, y2, color, bold) => {
      const angle = Math.atan2(y2 - y, x2 - x);
      const tip = (d) => [x2 - 6 * Math.cos(angle + d), y2 - 6 * Math.sin(angle + d)];
      const [xL, yL] = tip(-0.52),
        [xR, yR] = tip(0.52);
      return (
        line(x, y, x2, y2, color, false, bold ? 2.7 : 1.5) +
        `<path d="M${xL} ${yL}L${x2} ${y2}L${xR} ${yR}" fill="none" stroke="${color}" stroke-width="${bold ? 2.5 : 1.5}" stroke-linecap="round"/>`
      );
    };
    const names = ["S", "A", "B"];
    const inactive = "var(--md-default-fg-color--light)";
    const stride = (w - 32) / 3,
      box = Math.min(110, 0.6 * stride);
    const X = (i) => 26 + (i + 0.5) * stride;
    const Y = (j) => 130 + 29 * j;
    const focus = 3 - k; // B at k=1, A at k=2, S at k=3.
    let g = "";

    // Arrows in the map are real moves. A downward move ends the game.
    names.forEach((s, i) => {
      const x = X(i),
        active = i === focus,
        c = active ? amber : purple;
      const cash = k > 0 && (i === 2 || order(go[i], exits[i]) <= 0);
      g +=
        rect(x - box / 2, 8, box, 42, c, active ? 0.18 : 0.09, 8) +
        text(x, 24, s, c, "middle", true) +
        text(x, 42, show(values[i]), c, "middle", true) +
        arrow(x, 51, x, 64, cash ? teal : inactive, cash) +
        rect(x - box / 2, 67, box, 22, cash ? teal : grid, cash ? 0.14 : 0.6, 10) +
        text(x, 82, i === 2 ? tr("8 或 0", "8 or 0") : "+" + exits[i], cash ? teal : ink, "middle", cash);
      if (i < 2) {
        const more = k > 0 && order(go[i], exits[i]) >= 0;
        g +=
          arrow(x + box / 2 + 2, 34, X(i + 1) - box / 2 - 3, 34, more ? teal : inactive, more) +
          text(x + stride / 2, 26, 0, more ? teal : ink, "middle", more);
      }
    });

    // In the table the information flows in the opposite direction.
    g += line(7, 96, w - 7, 96) + text(14, 113, "k", ink, "middle", true);
    names.forEach((name, i) => {
      g += text(X(i), 113, `V(${name})`, ink, "middle", true);
    });
    for (let r = 0; r <= 4; r++) {
      const y = Y(r);
      if (r === k) g += rect(4, y - 11, w - 8, 23, purple, 0.08, 6);
      g += text(14, y + 4, r, r === k ? purple : ink, "middle", r === k);
      names.forEach((_, i) => {
        const highlight = r === k && i === focus;
        const shown = r <= k ? show(rows[r].values[i]) : "·";
        if (highlight) g += rect(X(i) - 19, y - 10, 38, 21, amber, 0.19, 5);
        g += text(X(i), y + 4, shown, highlight ? amber : r === k ? purple : ink, "middle", r === k);
      });
    }
    for (let r = 2; r <= Math.min(k, 3); r++) {
      const i = 3 - r;
      g += arrow(X(i + 1) - 19, Y(r - 1) + 3, X(i) + 21, Y(r) - 3, amber, r === k);
    }

    const equations = [];
    g += line(7, 266, w - 7, 266);
    if (!k) {
      g +=
        text(w / 2, 303, tr("还没有可用的步数", "No moves left"), purple, "middle", true) +
        text(w / 2, 328, "V(S) = V(A) = V(B) = 0");
    } else {
      for (const i of [2, 1, 0]) {
        const y = 285 + (2 - i) * 27;
        let formula = `8 × ${chance} = ${show(prize)}`;
        if (i < 2) {
          const cmp = order(go[i], exits[i]);
          const compare = cmp ? (cmp > 0 ? "&gt; " : "&lt; ") + exits[i] : tr("（平局）", "(tie)");
          formula = `0.8 × ${show(old[i + 1])} = ${show(go[i])} ${compare}`;
        }
        const c = i === focus ? amber : ink;
        equations.push(names[i] + " · " + formula);
        if (i === focus) g += rect(6, y - 15, w - 12, 23, amber, 0.1, 5);
        g += text(w / 2, y, equations.at(-1), c, "middle", i === focus);
      }
    }
    const note = [
      tr("从全零表开始。下移就结束，右移得 0 分。", "Start at zero. Down ends the game. Right pays 0."),
      tr("只看一步，S 和 A 都会立即领取。", "With one move left, S and A both cash out."),
      tr(
        "A 读上一行的 B。S 还在读上一行的 3。",
        "A reads B from the previous row. S still reads 3 from that row."
      ),
      tr(
        `S 读到 A 的 ${show(old[1])}。现在能比较完整路线。`,
        `S reads ${show(old[1])} from A. It can now compare complete routes.`
      ),
      tr(
        "整行都没变。这里的最长路线只有三步。",
        "The whole row is unchanged. Even the longest route takes just three moves."
      ),
    ][k];
    const title =
      tr(`第 ${k} 轮，中奖概率 ${chance}。`, `Round ${k}, prize probability ${chance}. `) +
      names.map((s, i) => `V(${s}) = ${show(values[i])}`).join(", ") +
      ". " +
      equations.join(". ");
    return plot(w, 353, title, g, note, [
      [tr("S 的动作", "At S"), action(0)],
      [tr("A 的动作", "At A"), action(1)],
      [tr("起点价值", "V(S)"), show(values[0])],
    ]);
  }

  const draws = [0.6, 0.1, 0.5, 0.15, 0.7, 0.3, 0.9, 0.1, 0.5, 0.6, 0.25, 0.13],
    randomPicks = [0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0];
  function learn(k, eps, w) {
    const q = [0, 0],
      history = [];
    let visits = 0,
      total = 0;
    for (let j = 0; j < k; j++) {
      const trial = draws[j] < eps,
        a = trial ? randomPicks[j] : Number(q[1] > q[0]);
      const r = a ? (visits++ === 0 ? 0 : 6) : 2,
        old = q[a];
      total += r;
      q[a] += 0.5 * (r - q[a]);
      history.push({ trial, a, r, old });
    }
    const last = history[k - 1],
      X = (i) => 18 + ((w - 36) * i) / (draws.length - 1);
    let g = text(12, 20, tr("每局奖励 · 圆点为探索", "Rewards · dots mark exploration"), ink, "start", true);
    g += line(12, 121, w - 12, 121);
    draws.forEach((_, i) => {
      const hit = history[i],
        c = hit?.a ? teal : purple;
      if (hit) {
        g += rect(X(i) - 7, 119 - 11 * hit.r, 14, 11 * hit.r + 2, c);
        g += text(X(i), 113 - 11 * hit.r, hit.r, c);
        if (hit.trial) g += dot(X(i), 96 - 11 * hit.r, 4, amber);
        g += text(X(i), 139, hit.a ? "B" : "A", c, "middle", true);
      } else g += text(X(i), 139, i + 1);
    });
    q.forEach((v, i) => {
      const y = 158 + 32 * i,
        c = i ? teal : purple;
      g +=
        text(12, y + 15, i ? "Q(B)" : "Q(A)", c, "start") +
        rect(54, y, w - 120, 19, grid) +
        rect(54, y, ((w - 120) * v) / 6, 19, c) +
        text(w - 12, y + 15, fmt(v), c, "end", true);
    });
    return plot(
      w,
      222,
      tr("探索与利用的十二局记录", "Twelve episodes of exploration and exploitation"),
      g,
      `Q(${last.a ? "B" : "A"}) = ${fmt(last.old)} + ½ × (${last.r} − ${fmt(last.old)})`,
      [
        [`u = ${draws[k - 1]}`, last.trial ? tr("探索", "Explore") : tr("利用", "Greedy")],
        [tr("本局", "Reward"), last.r],
        [tr("累计", "Total"), total],
      ]
    );
  }
  function snapshot(delay, cut, w) {
    const X = (t) => 38 + (t * (w - 65)) / 14;
    let g = text(12, 20, tr("● 关卡结束　◆ 分数公布", "● Round ends　◆ Score appears"), ink, "start", true);
    for (let t = 0; t <= 14; t += 2) {
      g += line(X(t), 41, X(t), 207) + text(X(t), 224, t);
    }
    g += line(X(cut), 34, X(cut), 207, purple, true, 2) + text(X(cut), 28, "t = " + cut, purple);
    let naive, available;
    [
      [1, 2, 4],
      [4, 5, 6],
      [7, 7 + delay, 9],
      [11, 12, 3],
    ].forEach(([t, a, v], i) => {
      const y = 65 + 41 * i,
        c = t > cut ? ink : a > cut ? amber : teal;
      if (t <= cut) naive = v;
      if (a <= cut) available = v;
      g += text(10, y + 4, "x=" + v, c, "start", true) + line(X(t), y, X(a), y, c, false, 3);
      g += `<path d="M${X(a)} ${y - 7}l7 7 -7 7 -7 -7z" stroke="${c}" stroke-width="2" fill="var(--md-default-bg-color)"/>`;
      g += dot(X(t), y, t === a ? 2.5 : 5, c);
      if (a === cut) g += rect(X(a) - 9, y - 23, 18, 14, "var(--md-default-bg-color)");
      g += text(X(a), y - 12, a, c);
    });
    return plot(
      w,
      234,
      tr("预测时刻能看到哪些关卡的成绩", "Scores available at prediction time"),
      g,
      delay === 0
        ? tr(
            "第 7 分钟结束就公布了 9 分。圆点在菱形内，表示同时发生。",
            "The round ends and the 9 appears at minute 7. The dot inside the diamond marks a tie."
          )
        : tr(
            `9 分在第 ${7 + delay} 分钟公布，${available === 9 ? "已可见" : "预测时还看不到"}`,
            `Score 9 appears at minute ${7 + delay}, ${available === 9 ? "in time" : "too late"}`
          ),
      [
        [tr("只看结束时间", "Round end only"), naive],
        [tr("当时可见", "Visible then"), available],
        [tr("差值", "Gap"), naive - available],
      ]
    );
  }
  function batching(t, choice, w) {
    const [b, dt] = choice.split(",").map(Number),
      X = (x) => 34 + ((w - 62) * x) / 40;
    let end = 0,
      wait = 0,
      latency = 0,
      done = 0;
    let g = text(
      10,
      18,
      tr("● 到达　橙色等待　紫色执行", "● Arrival　Wait (orange)　Run (purple)"),
      ink,
      "start",
      true
    );
    for (let i = 0; i <= 40; i += 10) g += line(X(i), 32, X(i), 244) + text(X(i), 262, i);
    for (let j = 0; j < 8; j += b) {
      const start = Math.max((j + b - 1) * dt, end);
      end = start + 4 + b;
      for (let i = j; i < j + b; i++) {
        const y = 46 + 26 * i,
          arr = i * dt;
        wait += start - arr;
        latency += end - arr;
        if (t >= end) done++;
        g += text(10, y + 4, i + 1, ink, "start");
        g +=
          rect(X(arr), y - 2, X(start) - X(arr), 4, amber, 0.2, 1) +
          rect(X(start), y - 8, X(end) - X(start), 16, purple, 0.16);
        if (t >= arr) {
          g += rect(X(arr), y - 2, X(Math.min(t, start)) - X(arr), 4, amber, 1, 1) + dot(X(arr), y, 4, ink);
          if (t > start) g += rect(X(start), y - 8, X(Math.min(t, end)) - X(start), 16, purple);
        }
        if (t >= end) g += text(X(end) + 5, y + 4, "✓", teal, "start", true);
      }
    }
    g += line(X(t), 29, X(t), 242, teal, true, 2);
    return plot(
      w,
      276,
      tr("八张照片的处理时间图", "Timeline of eight photos"),
      g,
      tr(
        `已完成 ${done}/8　全程 ${end} ms，整轮均值如下`,
        `${done}/8 done　Full run ${end} ms · averages below`
      ),
      [
        [tr("等待 ms", "Wait ms"), fmt(wait / 8, 1)],
        [tr("延迟 ms", "Latency ms"), fmt(latency / 8, 1)],
        [tr("每秒张数", "Photos/s"), fmt(8000 / end, 1)],
      ]
    );
  }

  function cohorts(k, a, w) {
    const b = k / 100,
      rateA = 0.3 + 0.6 * a,
      rateB = 0.35 + 0.6 * b;
    // One decimal place keeps the narrow crossover at 72% visible.
    const percent = (v) => Math.round(1000 * v) / 10;
    let g = text(12, 20, tr("试题组成 · 简单题与难题", "Quiz mix · easy and hard"), ink, "start", true);
    [
      [a, "A"],
      [b, "B"],
    ].forEach(([p, label], i) => {
      const y = 34 + i * 32;
      g +=
        text(14, y + 16, label, ink, "start", true) +
        rect(40, y, (w - 55) * p, 22, purple, 0.25, 0) +
        rect(40 + (w - 55) * p, y, (w - 55) * (1 - p), 22, teal, 0.23, 0);
      g += text(40 + ((w - 55) * p) / 2, y + 16, Math.round(p * 100) + "%", purple);
      g += text(40 + ((w - 55) * (1 + p)) / 2, y + 16, Math.round(100 - p * 100) + "%", teal);
    });
    g += text(12, 115, tr("答对率 · 深色 B，浅色 A", "Accuracy · dark B, light A"), ink, "start", true);
    [
      [tr("易组", "Easy"), 0.9, 0.95, purple],
      [tr("难组", "Hard"), 0.3, 0.35, teal],
      [tr("总体", "All"), rateA, rateB, amber],
    ].forEach(([name, p, q, c], i) => {
      const y = 129 + 45 * i;
      g += text(12, y + 19, name, c, "start", true);
      for (const [v, j] of [
        [p, 0],
        [q, 1],
      ]) {
        g +=
          rect(56, y + 17 * j, (w - 127) * v, 13, c, j ? 0.95 : 0.32) +
          text(w - 11, y + 11 + 17 * j, `${j ? "B" : "A"} ${percent(v)}%`, ink, "end");
      }
    });
    const delta = (r) => (r > 0 ? "+" : "") + percent(r) + " pp";
    return plot(
      w,
      268,
      tr("分组与总体成功率对照", "Group and aggregate success"),
      g,
      `B = ${k}% × 95% + ${100 - k}% × 35% = ${percent(rateB)}%`,
      [
        [tr("总体 B − A", "Overall B − A"), delta(rateB - rateA)],
        [tr("同构成 B − A", "Same mix B − A"), delta(0.05)],
      ]
    );
  }
  // A fixed two-token continuation. Prefix pruning happens before any
  // conditional rows are expanded. The final audit has its own candidate set.
  function beamDiagram(k, rule, w) {
    const verbs = tr(["追", "看", "拍"], ["chase", "watch", "tap"]);
    const objects = tr(["球", "鱼", "光"], ["balls", "fish", "light"]);
    const prior = [0.4, 0.35, 0.25];
    const next = [
      [0.45, 0.3, 0.25],
      [0.08, 0.6, 0.32],
      [0.9, 0.06, 0.04],
    ];
    const width = rule === "greedy" ? 1 : rule === "beam" ? 2 : Infinity;
    const all = verbs.map((name, i) => ({ i, name, p: prior[i], score: Math.log(prior[i]) }));
    const rank = (a, b) => b.score - a.score;
    const kept = all.slice().sort(rank).slice(0, width);
    const retains = (i) => kept.some((v) => v.i === i);
    const expand = (list) =>
      list.flatMap((v) =>
        objects.map((word, j) => {
          const q = next[v.i][j];
          const pair = { i: v.i, j, name: v.name + tr("", " ") + word, q };
          if (k < 3) return pair;
          return { ...pair, p: v.p * q, score: v.score + Math.log(q) };
        })
      );
    const expanded = k >= 2 ? expand(kept) : [];
    const ranked = k >= 3 ? expanded.slice().sort(rank) : [];
    const finalists = ranked.slice(0, width);
    const chosen = finalists[0];
    const audit = k === 5;
    const shown = audit ? expand(all) : expanded;
    const levels = [
      tr("动词概率", "Verb probabilities"),
      tr("保留前缀", "Keep prefixes"),
      tr("给定动词的后续概率", "Next given verb"),
      tr("候选整句的概率", "Joint probabilities"),
      tr("返回概率最大的候选", "Search result"),
      tr("事后核对全部 9 句", "Check all 9 pairs"),
    ];
    const red = "var(--a-red)";
    const split = w >= 540;
    const left = split ? Math.floor(w / 2) : w;
    const x0 = split ? left + 4 : 0;
    const top = split ? 0 : 211;
    const right = w - x0;
    const labelX = Math.min(58, left * 0.16);
    const firstW = labelX * 2 - 8;
    const x1 = 2 * labelX + 13;
    const cell = (left - x1 - 4) / 3;
    const x = (j) => x1 + cell * (j + 0.5);
    const y = (i) => 66 + i * 47;
    const say = [];
    let body =
      `<g style="font-size:13px">` +
      text(left / 2, 17, levels[k], ink, "middle", true) +
      text(labelX, 39, tr("动词", "Verb"), ink, "middle", true);
    objects.forEach((s, j) => (body += text(x(j), 39, s, ink, "middle", true)));
    for (const v of all) {
      const cy = y(v.i);
      const pruned = k > 0 && !retains(v.i);
      const c = pruned ? red : k === 0 ? ink : purple;
      const info = [v.name, fmt(v.p, 2)];
      body +=
        rect(4, cy - 19, firstW, 40, c, pruned ? 0.055 : 0.11, 6) +
        text(labelX, cy - 2, v.name, c, "middle", true) +
        text(labelX, cy + 14, fmt(v.p, 2), ink) +
        text(2 * labelX + 4, cy + 5, pruned ? "×" : "→", c, "middle", true);
      if (pruned) info.push(tr("已剪枝", "pruned"));
      for (const [j, word] of objects.entries()) {
        const pair = shown.find((r) => r.i === v.i && r.j === j);
        const selected = k >= 4 && chosen.i === v.i && chosen.j === j;
        const tint = pruned ? red : selected ? teal : purple;
        const label = pair ? (k === 2 ? fmt(pair.q, 2) : fmt(pair.p, 3)) : pruned ? "×" : "…";
        const xx = x(j) - cell / 2 + 2;
        body += rect(xx, cy - 18, cell - 4, 38, tint, pair ? (selected ? 0.17 : 0.075) : 0.045, 5);
        if (selected || (pruned && audit)) {
          body += `<rect x="${xx}" y="${cy - 18}" width="${cell - 4}" height="38" rx="5" fill="none" stroke="${tint}" stroke-width="${selected ? 2 : 1.25}" ${selected ? "" : 'stroke-dasharray="3 3"'}/>`;
        }
        body += text(x(j), cy + 5, label, selected ? teal : pruned ? red : ink, "middle", selected);
        if (pair) info.push(word + " " + label);
      }
      say.push(info.join(", "));
    }
    const legend =
      k === 0
        ? tr("… 等待展开", "… waiting to expand")
        : audit && kept.length < 3
          ? tr("虚线框 · 只有核对时才计算", "Dashed · audit only")
          : k >= 4
            ? tr("青框 · 实际返回", "Teal box · returned")
            : kept.length === 3
              ? tr("全部保留", "All prefixes kept")
              : tr("× 剪掉的分支", "× pruned branch");
    body += text(left / 2, 203, legend, audit && kept.length < 3 ? red : ink);
    if (split) body += line(left + 2, 5, left + 2, 206);
    else body += line(7, 210, w - 7, 210);

    // The list changes from ranked prefixes to per-row conditional maxima,
    // then to the global top three. Bar lengths use a fixed [0,1] scale.
    const cx = x0 + right / 2;
    const at = (dx, dy, value, color = ink, anchor = "middle", bold = false) =>
      text(x0 + dx, top + dy, value, color, anchor, bold);
    if (k === 4) {
      const a = fmt(prior[chosen.i], 2),
        b = fmt(chosen.q, 2),
        p = fmt(chosen.p, 3),
        s = fmt(chosen.score, 3);
      body +=
        text(cx, top + 20, tr("返回 · ", "Return · ") + chosen.name, teal, "middle", true) +
        rect(x0 + 6, top + 32, right - 12, 65, teal, 0.085, 7) +
        text(cx, top + 54, tr("前缀 × 后续", "Prefix × continuation")) +
        text(cx, top + 80, `${a} × ${b} = ${p}`, teal, "middle", true) +
        rect(x0 + 6, top + 105, right - 12, 95, purple, 0.08, 7) +
        text(cx, top + 128, tr("累积自然对数", "Sum of natural logs")) +
        text(cx, top + 155, `ln ${a} + ln ${b}`, ink, "middle", true) +
        text(cx, top + 181, "≈ " + s, purple, "middle", true);
      say.push(chosen.name + " " + a + " × " + b + " = " + p + ", ln P ≈ " + s);
    } else {
      const bestRow = (v) => {
        const r = expanded.filter((o) => o.i === v.i).sort((a, b) => b.q - a.q)[0];
        return { ...r, p: r.q, score: Math.log(r.q) };
      };
      const list =
        k < 2
          ? all.slice().sort(rank)
          : k === 2
            ? kept.map(bestRow)
            : audit
              ? shown.slice().sort(rank).slice(0, 3)
              : ranked.slice(0, 3);
      const name =
        k === 0
          ? tr("按首词排序", "Ranked verbs")
          : k === 1
            ? tr(
                `留下 ${kept.length} 个动词`,
                kept.length === 1 ? "Keep 1 verb" : `Keep ${kept.length} verbs`
              )
            : k === 2
              ? tr("每行最可能的接续", "Best per live row")
              : audit
                ? tr("全部 9 句中的前三名", "Top 3 across all 9")
                : tr("合在一起排前三名", "Top 3 across live rows");
      const symbol = k === 2 ? "q" : "P";
      const colp = right - 90,
        cols = right - 32;
      body +=
        text(cx, top + 17, name, ink, "middle", true) +
        at(10, 39, k < 2 ? tr("前缀", "Prefix") : tr("候选", "Pair"), ink, "start", true) +
        at(colp, 39, symbol, ink, "middle", true) +
        at(cols, 39, "ln " + symbol, ink, "middle", true);
      say.push(name + ", " + symbol + ", ln " + symbol);
      for (let i = 0; i < 3; i++) {
        const row = list[i],
          cy = y(i);
        if (!row) {
          body += line(x0 + 10, top + cy + 5, w - 10, top + cy + 5, grid, true);
          continue;
        }
        const hidden = (k === 1 && !retains(row.i)) || (audit && !retains(row.i));
        const winner = audit && row.i === chosen.i && row.j === chosen.j;
        const tint = hidden ? red : winner ? teal : purple;
        const name = (hidden ? "× " : winner ? "✓ " : "") + row.name;
        const p = fmt(row.p, k >= 3 ? 3 : 2),
          score = fmt(row.score, 3);
        body +=
          at(10, cy, name, tint, "start", true) +
          at(colp, cy, p, ink, "middle", true) +
          at(cols, cy, score) +
          rect(x0 + 10, top + cy + 8, right - 20, 7, grid, 1, 4) +
          rect(x0 + 10, top + cy + 8, (right - 20) * row.p, 7, tint, 0.9, 4);
        say.push(name + " " + p + ", " + score);
      }
      const foot = audit
        ? tr("✓ 实际返回", "✓ returned by search")
        : k === 2
          ? tr("q 是给定动词后的概率", "q given the verb")
          : k === 3
            ? tr("只列前三名", "Only the top 3 shown")
            : tr("横条满格为 1", "Full bar = 1");
      body += text(cx, top + 203, foot, ink);
    }
    let note;
    if (k === 0)
      note = tr(
        "先只看动词。追占 0.40，拍只有 0.25。现在就删掉拍，安全吗？",
        "Look at the verbs alone. Chase has 0.40 and tap only 0.25. Is it safe to drop tap?"
      );
    else if (k === 1)
      note =
        rule === "greedy"
          ? tr(
              "贪心只留追。还没查下一个词，看和拍两行就已经出局。",
              "Greedy keeps chase alone. Watch and tap are gone before the next word is scored."
            )
          : rule === "beam"
            ? tr(
                "束宽 2 留下追和看。排第三的拍没有机会展示它的后续。",
                "Width 2 keeps chase and watch. The third verb, tap, loses its chance to continue."
              )
            : tr(
                "穷举保留 3 个动词。下一步每个动词都能接 3 个词。",
                "Keep all 3 verbs. Each gets 3 possible continuations."
              );
    else if (k === 2)
      note = tr(
        "每个动词后面都有一行概率，合计为 1。先找每行最可能接的词，再乘上动词本身的概率。",
        "Each open row sums to 1. Find its likeliest next word, then multiply by the verb probability."
      );
    else if (k === 3)
      note =
        rule === "beam"
          ? tr(
              "把 6 个候选放在一起排。看鱼 0.210 超过追球 0.180，前两名都留下。",
              "Rank all 6 pairs together. Watch fish at 0.210 beats chase balls at 0.180. Both survive."
            )
          : tr(
              `已给 ${ranked.length} 句打分。表格现在写的是整句概率，排名也按整句来。`,
              `Scored ${ranked.length} pairs. The grid and ranking now use joint probabilities.`
            );
    else if (k === 4)
      note = tr(
        "对数越大，概率越大。下一步才揭开全部 9 句核对，搜索已经结束。",
        "Larger log scores mean larger probabilities. Search has ended. Next, check the answer against all 9 pairs."
      );
    else
      note =
        rule === "all"
          ? tr(
              "穷举确认拍球以 0.225 领先。只保留前 2 个动词，就再也看不到这一句。",
              "Exhaustive search confirms tap balls wins at 0.225. Keeping just the first 2 verbs would miss it."
            )
          : tr(
              `拍球有 0.225。它在第 1 步就被剪掉，核对时补算的句子不改变原先返回的${chosen.name}。`,
              `Tap balls scores 0.225. Its prefix was pruned at step 1. This audit cannot change the returned pair, ${chosen.name}.`
            );
    const answer = k >= 4 ? chosen.name : "—";
    const caption = [levels[k], ...say, tr("返回 ", "Returned ") + answer].join(". ");
    return plot(w, top + 211, caption, body + "</g>", note, [
      [tr("展开行数", "Rows opened"), k >= 2 ? kept.length : 0],
      [tr("已算整句", "Pairs scored"), ranked.length],
      [tr("实际返回", "Returned"), answer],
    ]);
  }

  const b30a = {
    options: {
      ...steps(0, 5, 3.6),
      label: index,
      choice: tr("搜索方式", "Search"),
      choices: [
        [tr("贪心", "Greedy"), "greedy"],
        [tr("束宽 2", "Beam 2"), "beam"],
        [tr("穷举", "Exhaustive"), "all"],
      ],
    },
    draw: beamDiagram,
  };
  const b33a = {
    options: {
      ...steps(1, 10, 2.5),
      label: tr("签号", "Ticket"),
      choice: "ε",
      choices: [
        ["0.2", 0.2],
        ["0", 0],
        ["1", 1],
      ],
    },
    draw(k, epsilon, w) {
      // Enumerate one frozen transition ten ways. No estimate carries over.
      const slips = Array.from({ length: 10 }, (_, i) => {
        const explore = i < Math.round(10 * epsilon);
        const right = explore && i % 2 === 1;
        return { explore, right, action: right ? "R" : "L", value: right ? -4 : 4 };
      });
      const sel = slips[k - 1];
      const odds = slips.filter((a) => a.right).length;
      const continuation = (1 - epsilon / 2) * 4 + (epsilon / 2) * -4;
      const update = (v) => {
        const y = 1 + 0.9 * v;
        return { v, y, q: 2 + 0.5 * (y - 2) };
      };
      const high = update(4),
        sample = update(sel.value),
        expected = update(continuation);
      const rows = [
        ["Q-learning", high, purple],
        ["SARSA", sample, teal],
        [tr("期望型", "Expected"), expected, amber],
      ];
      const prefix = slips.slice(0, k).map((_, i) => {
        const values = slips.slice(0, i + 1).map((a) => update(a.value).q);
        return values.reduce((sum, x) => sum + x, 0) / values.length;
      });
      const mean = prefix[k - 1];
      const number = (x) => fmt(x, 2).replace(/\.?0+$/, "") || "0";
      const rounded = Math.abs(mean - Number(mean.toFixed(2))) > 1e-9;
      const stamp = tr("前 " + k + " 张", "First " + k) + (rounded ? " ≈ " : " = ") + number(mean);
      const target = tr("全 10 张", "All 10") + " = " + number(expected.q);
      const branch = sel.explore ? tr("探索", "Explore") : tr("利用", "Greedy");
      const picked = tr("签 ", "Ticket ") + k + " · " + branch + " → " + sel.action;
      const wide = w >= 540;
      const block = wide ? Math.floor(w / 2) - 8 : w;
      const rightX = wide ? w - block : 0;
      const tableY = wide ? 0 : 120;
      const chartY = wide ? 120 : 360;
      const cw = (block - 12) / 10;
      const center = (i) => 6 + (i + 0.5) * cw;
      const axis = (v) => rightX + 15 + ((v + 3) / 8) * (block - 30);
      const ring = (x, y, r, c) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--md-default-bg-color)" stroke="${c}" stroke-width="1.8"/>`;
      let g =
        text(8, 18, "L = +4 · " + (10 - odds) + "/10", ink, "start", true) +
        text(block - 8, 18, "R = −4 · " + odds + "/10", ink, "end", true);
      slips.forEach(({ explore, action }, i) => {
        const x = center(i),
          active = i === k - 1;
        g += rect(x - cw / 2 + 1.5, 29, cw - 3, 55, active ? purple : grid, active ? 0.2 : 0.6, 4);
        if (active)
          g += `<rect x="${x - cw / 2 + 1.5}" y="29" width="${cw - 3}" height="55" rx="4" fill="none" stroke="${purple}" stroke-width="2"/>`;
        g += text(x, 45, String(i + 1), active ? purple : ink, "middle", active);
        g += text(x, 65, action, active ? purple : ink, "middle", true);
        if (explore) g += dot(x, 76, 3.2, amber);
      });
      g += text(8, 106, picked, purple, "start", true) + text(block - 8, 106, "r = 1", ink, "end");
      if (wide) g += line(w / 2, 9, w / 2, 226);
      else g += line(7, 118, w - 7, 118);
      const vx = rightX + block * 0.47,
        yx = rightX + block * 0.685,
        qx = rightX + block * 0.895;
      g +=
        text(rightX + 8, tableY + 20, tr("算法", "Rule"), ink, "start", true) +
        text(vx, tableY + 20, "v", ink, "middle", true) +
        text(yx, tableY + 20, "y", ink, "middle", true) +
        text(qx, tableY + 20, "Q′", ink, "middle", true);
      rows.forEach(([name, { v, y, q }, c], i) => {
        const ty = tableY + 47 + i * 60,
          track = ty + 22;
        g +=
          text(rightX + 8, ty, name, c, "start", true) +
          text(vx, ty, number(v)) +
          text(yx, ty, number(y)) +
          text(qx, ty, number(q), c, "middle", true);
        g += line(axis(-3), track, axis(5), track, grid, false, 2);
        g += line(axis(0), track - 4, axis(0), track + 4, grid, false, 2);
        g += line(axis(2), track, axis(y), track, c, false, 3);
        g += line(axis(2), track - 8, axis(2), track + 8, ink, false, 2);
        g += ring(axis(y), track, 4, c) + dot(axis(q), track, 5, c);
      });
      for (const a of [-3, 0, 2, 5]) g += text(axis(a), tableY + 218, number(a), ink, "middle", a === 2);
      g += line(7, chartY + 1, block - 7, chartY + 1);
      g +=
        text(7, chartY + 22, stamp, teal, "start", true) +
        text(block - 7, chartY + 22, target, amber, "end", true);
      const base = chartY + 89,
        height = (v) => v * 16;
      prefix.forEach((v, i) => {
        g += rect(
          center(i) - cw * 0.33,
          base - height(v),
          cw * 0.66,
          height(v),
          teal,
          i === k - 1 ? 1 : 0.42,
          2
        );
      });
      g +=
        line(6, base, block - 6, base) +
        line(6, base - height(expected.q), block - 6, base - height(expected.q), amber, true, 2);
      for (let i = 0; i < 10; i++)
        g += text(center(i), base + 18, String(i + 1), i === k - 1 ? teal : ink, "middle", i === k - 1);
      const why =
        epsilon === 0
          ? tr(
              "没有探索，十张全选 L，三种更新重合。",
              "Without exploration all ten tickets pick L. All updates agree."
            )
          : sel.right
            ? tr(
                "抽到 R。SARSA 代入 −4，最高分仍是 4。",
                "This draw picks R. SARSA uses −4. The maximum remains 4."
              )
            : sel.explore
              ? tr(
                  "探索也能选中 L。这张签和贪心恰好同路。",
                  "Exploration can pick L too. This ticket agrees with the greedy choice."
                )
              : tr(
                  "这次选 L。期望型还要算进可能选 R 的签。",
                  "This ticket picks L. The expectation also counts tickets that pick R."
                );
      const note =
        why +
        " " +
        (k === 10
          ? tr("十张签逐一复算的均值与期望型相同。", "The mean over all ten tickets matches Expected SARSA.")
          : tr(
              "下图每根柱是前几张签的 SARSA 新值均值。",
              "Each lower bar averages the new SARSA values up to that ticket."
            ));
      const description = [
        picked,
        "L " + (10 - odds) + "/10",
        "R " + odds + "/10",
        ...rows.map(
          ([label, { v, y, q }]) => label + " v " + number(v) + ", y " + number(y) + ", Q′ " + number(q)
        ),
        stamp,
        target,
      ].join(". ");
      return plot(
        w,
        wide ? 238 : 478,
        description,
        `<g style="font-size:13px">${g}</g>`,
        note,
        rows.map(([label, r]) => [label + " Q′", number(r.q)])
      );
    },
  };
  const b34a = (() => {
    // Both rules predict at minute 8. A's feature remains 6 throughout.
    // Only the release schedule changes. A null outcome means "not yet seen".
    function experiment(t, mode) {
      const order = mode === 1 ? "BCDEFGA" : "ABCDEFG";
      const scores = [6, 7, 6, 7, 9, 4, 8];
      const outcomes = [0, 1, 1, 1, 1, 0, 0];
      const rows = scores.map((score, i) => {
        const id = "ABCDEFG"[i], arrival = 12 + order.indexOf(id);
        const y = arrival <= t ? outcomes[i] : null;
        const p8 = +(score >= 8), p6 = +(score >= 6);
        const delta = p8 === p6 ? 0 : y === null ? null : +(p6 === y) - +(p8 === y);
        return { id, score, p8, p6, arrival, y, delta };
      });
      const seen = rows.filter((row) => row.y !== null);
      const n = seen.length;
      const right8 = seen.filter((row) => row.p8 === row.y).length;
      const right6 = seen.filter((row) => row.p6 === row.y).length;
      const d = right6 - right8;
      const r = rows.filter((row) => row.delta === null).length;
      // If j of the remaining disagreements favor R6, the rest favor R8.
      const possible = Array.from({ length: r + 1 }, (_, j) => d - r + 2 * j);
      return { rows, n, right8, right6, d, r, possible };
    }
    const sign = (v) => v < 0 ? "−" + Math.abs(v) : v ? "+" + v : "0";
    return {
      options: {
        ...steps(11, 18, 2.9),
        label: tr("分钟", "Minute"),
        choice: tr("公布顺序", "Release order"),
        choices: [[tr("A 先到", "A first"), 0], [tr("A 最后到", "A last"), 1]],
      },
      experiment,
      draw(t, mode, w) {
        const { rows, n, right8, right6, d, r, possible } = experiment(t, mode);
        const accuracy = (k) => n ? k + "/" + n : "—";
        const col = (i) => w * [0.055, 0.19, 0.335, 0.475, 0.625, 0.765, 0.915][i];
        const color = (v) => v > 0 ? teal : v < 0 ? purple : ink;
        const size = Math.min(15, Math.max(12.5, w / 19));
        const headers = tr(["人", "得分", "R8", "R6", "公布", "结果", "差"], ["ID", "Prev", "R8", "R6", "At", "Result", "Gap"]);
        // Use the outcome variable from the text on narrow screens.
        if (w < 372) headers[5] = tr("结果", "y");
        let g = '<g style="font-size:' + size + 'px">';
        headers.forEach((s, j) => {
          const c = j === 2 ? purple : j === 3 ? teal : ink;
          g += text(col(j), 21, s, c, "middle", true);
        });
        g += line(6, 31, w - 6, 31);
        const labels = [];
        rows.forEach((row, i) => {
          const y = 49 + 28 * i;
          const { id, score, p8, p6, arrival, y: outcome, delta } = row;
          const fresh = arrival === t, known = outcome !== null;
          const contribution = delta === null ? "±1" : sign(delta);
          const actual = known ? String(outcome) : "?";
          if (fresh) g += rect(4, y - 13, w - 8, 26, amber, 0.13, 5) + line(4, y - 10, 4, y + 10, amber, false, 3);
          if (p8 !== p6) {
            g += rect(col(2) - 11, y - 11, 22, 22, purple, 0.10, 4) +
              rect(col(3) - 11, y - 11, 22, 22, teal, 0.10, 4);
          }
          g +=
            text(col(0), y + 5, id, fresh ? amber : ink, "middle", fresh) +
            text(col(1), y + 5, score) +
            text(col(2), y + 5, p8, purple, "middle", p8 !== p6) +
            text(col(3), y + 5, p6, teal, "middle", p8 !== p6) +
            text(col(4), y + 5, arrival, fresh ? amber : ink, "middle", fresh) +
            text(col(5), y + 5, actual, known ? ink : amber, "middle", true) +
            text(col(6), y + 5, contribution, delta === null ? amber : color(delta), "middle", true);
          labels.push([id, score, p8, p6, arrival, actual, contribution].join(" "));
        });
        // A hollow diamond is the observed lead. The dots are all attainable
        // final leads, so a missing integer is meaningful, not rounding.
        const X = (v) => 19 + (v + 4) * (w - 38) / 8;
        const center = X(d);
        const key = tr("◇ 当前差　● 可能的最终差", "◇ Now    ● Possible final gaps");
        g += line(6, 235, w - 6, 235) + text(w / 2, 256, key, ink, "middle", true);
        g += line(X(-4), 300, X(4), 300, grid, false, 2);
        for (let v = -4; v <= 4; v++) {
          const x = X(v), can = possible.includes(v);
          g += line(x, 295, x, 305, ink, false, 1.2);
          if (can) g += dot(x, 300, 6.5, color(v));
          g += text(x, 325, sign(v), can ? color(v) : ink, "middle", can);
        }
        g += line(center, 286, center, 292, amber, true, 1.6) +
          '<path d="M' + center + ' 270l7 7-7 7-7-7z" stroke="' + amber +
          '" stroke-width="2.4" fill="var(--md-default-bg-color)"/></g>';
        const possibilities = possible.map(sign).join(", ");
        let why;
        if (!n) why = tr("还没人公布结果。问号不算没通过。", "No results yet. A question mark is not a failure.");
        else if (n === rows.length) why = tr("七人都已公布。R6 多猜对 2 人。", "All seven results are in. R6 gets 2 more right.");
        else if (!r) why = tr("剩下的人两条规则都猜得一样，差距已经固定。", "Both rules agree on every remaining player. The gap is fixed.");
        else if (d - r > 0) why = tr("即使剩下的分歧全由 R8 猜对，R6 仍会赢。", "R6 wins even if R8 gets all remaining disagreements right.");
        else if (d === r) why = tr("R6 还可能被追平，但不会输。", "R6 can still tie but cannot lose.");
        else why = tr("还没揭晓的分歧可能改变胜负。", "The unresolved disagreements can change the winner.");
        const title = tr("第 " + t + " 分钟", "Minute " + t) + ". " +
          headers.join(" ") + ". " + labels.join(", ") + ". " + key + ". " +
          "d = " + sign(d) + ", r = " + r + ". " + tr("最终差 ", "Final gaps ") + possibilities;
        return plot(w, 336, title, g,
          tr("可能的最终差 ", "Possible final gaps ") + possibilities + "<br>" + why,
          [
            ["R8", accuracy(right8)],
            ["R6", accuracy(right6)],
            [tr("当前差 d", "Gap d"), sign(d)],
            [tr("未决分歧 r", "Pending r"), r],
          ]
        );
      },
    };
  })();
  const b35a = {
    options: {
      ...steps(0, 8, 2.55),
      label: "ms",
      choice: tr("排法", "Schedule"),
      choices: [
        [tr("固定批", "Fixed"), "fixed"],
        [tr("按序补位", "Refill in order"), "fifo"],
        [tr("短的优先", "Short first"), "short"],
        [tr("先放两条短的", "Two short first"), "two"],
      ],
    },
    draw(t, mode, w) {
      // All five jobs arrive at 0. One slot emits one token per millisecond,
      // including the first. A fixed batch still streams each token immediately.
      const fixed = mode === "fixed";
      const order = mode === "short" ? "BCDEA" : mode === "two" ? "BCADE" : "ABCDE";
      const jobs = [..."ABCDE"].map((name) => ({ name, n: name === "A" ? 6 : 1, events: [] }));
      const queue = [...order].map((key) => jobs.find((j) => j.name === key));
      const finished = (j) => !j || j.events.length === j.n;
      let slots = [null, null];
      const columns = [];
      for (let ms = 1; ms <= 8; ms++) {
        // Decide admissions at the boundary, before either lane runs.
        if (!fixed || slots.every(finished)) {
          slots = slots.map((j) => (finished(j) ? queue.shift() || null : j));
        }
        columns.push(
          slots.map((j) => {
            if (!j) return { symbol: "·" };
            if (finished(j)) return { symbol: "×" };
            j.events.push(ms);
            return { symbol: j.name, token: j.events.length };
          })
        );
      }
      const stats = jobs.map(({ name, events, n }) => ({
        name,
        n,
        first: events[0],
        last: events[n - 1],
        sent: events.filter((time) => time <= t).length,
      }));
      const count = (field) => stats.reduce((total, j) => total + Number(field(j)), 0);
      const tokens = count((j) => j.sent),
        firsts = count((j) => j.first <= t),
        done = count((j) => j.last <= t);
      const end = Math.max(...stats.map((j) => j.last));
      const means = [
        [tr("平均首词 ms", "Mean first ms"), fmt(count((j) => j.first) / 5, 1)],
        [tr("平均完成 ms", "Mean end ms"), fmt(count((j) => j.last) / 5, 1)],
        [tr("全程 ms", "Total ms"), String(end)],
      ];
      // Counting a request once for every interval before its last token
      // gives the area under the unfinished-request count, in request-ms.
      const unfinished = columns.map((_, i) => count((j) => j.last > i));
      const area = unfinished.slice(0, t).reduce((a, b) => a + b, 0);
      const split = w >= 550;
      const block = split ? Math.floor(w / 2) - 9 : w;
      const dx = split ? w - block : 0,
        dy = split ? 23 : 268;
      const tone = (key) => (key === "A" ? purple : key === "×" ? amber : key === "·" ? ink : teal);
      const cell = (block - 34) / 8,
        center = (i) => 28 + (i + 0.5) * cell;
      const outline = (x, y, width, height, c) =>
        `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="none" stroke="${c}" stroke-width="1.8"/>`;
      let g =
        text(7, 18, tr("入场顺序", "Queue"), ink, "start", true) +
        text(block - 7, 18, [...order].join("  "), purple, "end", true) +
        line(6, 28, block - 6, 28);
      g += text(13, 47, "ms", ink, "middle", true);
      for (let r = 0; r < 2; r++) g += text(13, 76 + 34 * r, r + 1, ink, "middle", true);
      columns.forEach((pair, i) => {
        const x = center(i),
          shown = i < t,
          now = i + 1 === t;
        if (now) g += outline(x - cell * 0.5 + 1, 32, cell - 2, 150, purple);
        g += text(x, 47, i + 1, now ? purple : ink, "middle", now);
        pair.forEach(({ symbol }, lane) => {
          const y = 56 + 34 * lane,
            c = tone(symbol);
          g += rect(x - cell * 0.5 + 2.5, y, cell - 5, 30, symbol === "·" ? grid : c, shown ? 0.17 : 0.045, 3);
          const label = text(x, y + 20, symbol, shown ? c : ink, "middle", shown);
          g += shown ? label : `<g opacity="0.74">${label}</g>`;
        });
        const u = unfinished[i];
        if (u) g += rect(x - cell * 0.5 + 4, 177 - 7 * u, cell - 8, 7 * u, purple, shown ? 0.8 : 0.12, 2);
        g += text(x, 171 - 7 * u, String(u), shown ? purple : ink, "middle", shown);
      });
      g += text(13, 157, "U", ink, "middle", true);
      g +=
        text(7, 202, tr("× 锁定", "× Held"), amber, "start", true) +
        text(block / 2, 202, "ΣU = " + area, purple, "middle", true) +
        text(block - 7, 202, tr("· 空闲", "· Idle"), ink, "end", true);
      g += line(6, 210, block - 6, 210);
      const progress = [
        [tr("已发词元", "Tokens"), tokens + "/10", purple],
        [tr("见首词", "First"), firsts + "/5", teal],
        [tr("已收齐", "Done"), done + "/5", teal],
      ];
      progress.forEach(([label, v, c], i) => {
        const x = (block * (i + 0.5)) / 3;
        g += text(x, 229, label) + text(x, 250, v, c, "middle", true);
      });
      g += split ? line(w / 2, 8, w / 2, 253) : line(7, 259, w - 7, 259);
      const stripX = dx + 31,
        stripWidth = 0.5 * block - 27;
      const firstX = dx + block * 0.655,
        lastX = dx + block * 0.882;
      g +=
        text(dx + 16, dy + 18, tr("号", "ID"), ink, "middle", true) +
        text(stripX + stripWidth * 0.5, dy + 18, tr("已发", "Sent"), ink, "middle", true) +
        text(firstX, dy + 18, tr("首 ms", "1st ms"), ink, "middle", true) +
        text(lastX, dy + 18, tr("末 ms", "End ms"), ink, "middle", true);
      stats.forEach(({ name, n, first, last, sent }, i) => {
        const y = dy + 43 + 32 * i,
          c = tone(name);
        g += text(dx + 16, y + 4, name, c, "middle", true);
        for (let j = 0; j < n; j++) {
          const bw = stripWidth / 6;
          g += rect(stripX + j * bw + 1, y - 8, bw - 3, 16, c, j < sent ? 0.96 : 0.14, 2);
        }
        for (const [stamp, x] of [
          [first, firstX],
          [last, lastX],
        ]) {
          const reached = stamp <= t;
          if (reached) g += rect(x - 15, y - 12, 30, 24, c, 0.15, 4);
          if (stamp === t) g += outline(x - 15, y - 12, 30, 24, c);
          g += text(x, y + 4, stamp, reached ? c : ink, "middle", reached);
        }
      });
      g += text(dx + block / 2, dy + 202, tr("着色表示已到，框出当前", "Tinted if reached · box = now"));
      const now = t === 0 ? [] : columns[t - 1].filter((s) => s.token);
      const step = now.map((s) => s.symbol + s.token).join(" · ");
      const focus =
        t === 0
          ? tr("5 条都已到达。", "All 5 requests have arrived.")
          : !now.length
            ? tr("已全部完成。", "All requests have finished.")
            : t + " ms · " + step;
      let tip;
      if (!t) tip = tr("先猜哪两条会在第 1 毫秒见到首词。", "Predict who gets a first token at 1 ms.");
      else if (t >= end) tip = tr("整轮发出 10 个词元。", "The run delivered 10 tokens.");
      else if (fixed && t < 6)
        tip = tr("B 已收齐，C 还要等 A 结束。", "B has finished. C must still wait for A.");
      else if (fixed)
        tip =
          t === 6
            ? tr("A 结束，下一轮能接 C、D。", "A is done. C and D can start next.")
            : tr("C、D 都结束了，最后一批只有 E。", "C and D are done. Only E remains.");
      else if (firsts === 5)
        tip = tr(
          "A 不能同时用两个位置生成相邻词元。",
          "A cannot generate consecutive tokens in both slots at once."
        );
      else if (mode === "short" && t <= 2)
        tip = tr(
          "短请求先走，A 要到第 3 毫秒才见首词。",
          "Short jobs go first. A gets its first token at 3 ms."
        );
      else tip = tr("空出的位置下一轮就能接人。", "A free slot can take a new job next round.");
      const note = focus + "　" + tip;
      const title = [
        t + " ms",
        order,
        "U " + unfinished.join(", "),
        "ΣU = " + area,
        ...progress.map(([label, v]) => label + " " + v),
        ...stats.map(
          (j) =>
            j.name +
            " " +
            j.sent +
            "/" +
            j.n +
            ", " +
            tr("首", "first") +
            " " +
            j.first +
            ", " +
            tr("末", "end") +
            " " +
            j.last
        ),
        note,
      ].join(". ");
      return plot(w, split ? 262 : 483, title, `<g style="font-size:13px">${g}</g>`, note, means);
    },
  };
  const b36a = {
    options: {
      ...steps(0, 6, 3),
      initial: 6,
      stops: [1, 3, 5],
      label: "B · k",
      choice: tr("记录来源", "Records"),
      choices: [
        [tr("6 人，各 2 题", "6 pupils × 2"), "pairs"],
        [tr("12 人，各 1 题", "12 pupils × 1"), "solo"],
        [tr("6 人，2 人各对 1 题", "6 pupils, 2 score 1/2"), "mixed"],
      ],
    },
    draw(k, mode, width) {
      // Each record keeps its original outcome. Enumerate balanced row labels,
      // but count only assignments that give all of a pupil's records one version.
      const solo = mode === "solo",
        mixed = mode === "mixed";
      const size = solo ? 1 : 2;
      const score = (mixed ? "000001011111" : "000000111111").split("").map(Number);
      const observed = score.slice(6).reduce((s, v) => s + v, 0);
      const counts = Array(7).fill(0);
      let selected,
        breaks = Infinity;
      function deal(labels, left, hits, split) {
        const i = labels.length;
        if (i === 12) {
          if (!split) counts[hits]++;
          // For a zero bin keep a counterexample with the fewest broken pairs.
          if (hits === k && split < breaks) {
            selected = labels;
            breaks = split;
          }
          return;
        }
        for (const b of [0, 1]) {
          if (left < b || left - b > 11 - i) continue;
          const torn = i % size !== 0 && labels[i - 1] !== (b ? "B" : "A");
          deal(labels + (b ? "B" : "A"), left - b, hits + score[i] * b, split + Number(torn));
        }
      }
      deal("", 6, 0, 0);
      const extreme = (h) => Math.abs(h - 3) >= observed - 3;
      const total = counts.reduce((a, b) => a + b, 0);
      const tail = counts.reduce((s, n, i) => s + (extreme(i) ? n : 0), 0);
      const fraction = tail + "/" + total;
      const p = (solo ? "≈" : "") + +((100 * tail) / total).toFixed(3) + "%";
      const valid = counts[k] > 0;
      const status = valid ? tr("分组可行", "Possible") : tr("拆开 " + breaks + " 人", breaks + " split");
      const w = Math.max(236, width),
        wide = w >= 530;
      const span = wide ? Math.floor(w / 2) - 8 : w;
      const ox = wide ? w - span : 0,
        oy = wide ? 0 : 220;
      const border = (x, y, d, h, c, broken = false) =>
        `<rect x="${x}" y="${y}" width="${d}" height="${h}" rx="6" fill="none" stroke="${c}" stroke-width="${broken ? 2 : 1.3}"${broken ? ' stroke-dasharray="4 2"' : ""}/>`;
      const stride = (span - 10) / 6,
        col = (j) => 5 + (j + 0.5) * stride;
      let g =
        text(8, 18, tr("一框一人", "One card per pupil"), ink, "start", true) +
        text(span - 8, 18, status, valid ? teal : amber, "end", true);
      for (let row = 0; row < 2; row++) {
        const base = row * 79;
        const orig = (row ? "B" : "A") + " · " + (row ? observed : 6 - observed) + "/6";
        g +=
          text(8, base + 43, tr("原 ", "Original ") + orig, row ? teal : purple, "start", true) +
          text(
            span - 8,
            base + 43,
            row ? tr("字母为试排", "Letters = trial") : tr("0 错 · 1 对", "0 miss · 1 hit"),
            ink,
            "end"
          );
        for (let j = 0; j < 6; j++) {
          const i = row * 6 + j,
            letter = selected[i],
            color = letter === "A" ? purple : teal,
            x = col(j);
          if (j % size === 0) {
            const torn = !solo && selected[i + 1] !== letter;
            g += border(8 + j * stride, base + 51, size * stride - 6, 51, torn ? amber : color, torn);
            if (torn) g += line(x + stride / 2, base + 54, x + stride / 2, base + 99, amber, true, 1.7);
          }
          g +=
            text(x, base + 68, score[i], ink, "middle", true) +
            rect(x - stride / 2 + 6, base + 74, stride - 12, 23, color, 0.15, 4) +
            text(x, base + 90, letter, color, "middle", true);
        }
      }
      g +=
        text(8, 205, tr("试排", "Trial"), ink, "start", true) +
        text(span - 8, 205, "A " + (6 - k) + "/6 · B " + k + "/6", valid ? ink : amber, "end", true);
      if (wide) g += line(w / 2, 6, w / 2, 212);
      else g += line(5, 217, w - 5, 217);
      const dx = (span - 12) / 7,
        x = (i) => ox + 6 + (i + 0.5) * dx,
        base = oy + 146;
      const b = Math.min(40, dx * 0.58),
        max = Math.max(...counts);
      g +=
        text(ox + 8, oy + 18, tr("分组数", "Ways"), ink, "start", true) +
        text(w - 8, oy + 18, tr("双侧 ", "Two tails ") + fraction, amber, "end", true) +
        rect(x(k) - dx / 2 + 1, oy + 29, dx - 2, 151, purple, 0.1, 6) +
        line(ox + 6, base, w - 6, base);
      counts.forEach((n, i) => {
        const h = (90 * n) / max,
          y = base - h;
        const tailBin = n > 0 && extreme(i);
        const color = tailBin ? amber : teal;
        if (n) g += rect(x(i) - b / 2, y, b, h, color, 0.76, Math.min(2, h / 2));
        if (tailBin) g += dot(x(i), y, 3.5, amber);
        g +=
          text(x(i), y - 10, n, tailBin ? amber : ink, "middle", true) +
          text(x(i), base + 21, i, i === k ? purple : ink, "middle", i === k);
      });
      g +=
        line(x(k) - 9, base + 28, x(k) + 9, base + 28, purple, false, 2.6) +
        text(ox + 8, oy + 205, tr("B 答对数", "B correct") + " k = " + k, ink, "start", true) +
        text(
          w - 8,
          oy + 205,
          tr(counts[k] + " 种", counts[k] + " way" + (counts[k] === 1 ? "" : "s")),
          valid ? teal : amber,
          "end",
          true
        );
      const why = !valid
        ? mixed
          ? tr(
              "两人各答对一题，拆开他们才能让一组全对。虚线框违反了按人分组的规则。",
              "Two pupils each got one right. To make one group perfect, both dashed cards would have to be split. The design forbids this."
            )
          : tr(
              "虚线框把同一个人分给了两个版本。整框移动时每人贡献 0 或 2 个正确答案，凑不出奇数。",
              "Dashed cards split a pupil between versions. Moving whole cards adds 0 or 2 hits per pupil, so odd totals are impossible."
            )
        : solo
          ? tr(
              "这次每题来自不同的人，可以单独换组。橙点标出差距至少和原来一样大的分组。",
              "Each answer belongs to a different pupil and can move alone. Orange dots mark gaps at least as large as observed."
            )
          : mixed
            ? tr(
                "两人各答对一题，整框移动也能凑出奇数。橙点从原来的差距开始，两边都计入。",
                "Two pupils each got one right, so whole cards can give odd totals. Orange dots count both tails from the observed gap."
              )
            : tr(
                "每人两题一起换组。橙点标出和原来一样悬殊的两种分法，包括 A 全对的情形。",
                "Both answers move together. Orange dots mark the two equally extreme assignments, including a perfect A."
              );
      const description = [
        tr("原分组 A、B 答对数", "Original A and B hits") + " " + (6 - observed) + ", " + observed,
        tr("每人题数", "Answers per pupil") + " " + size,
        tr("每人得分与试排", "Outcomes and trial labels by pupil") +
          " " +
          Array.from({ length: 12 / size }, (_, j) => {
            const start = j * size,
              end = start + size;
            return score.slice(start, end).join(", ") + " → " + selected.slice(start, end).split("").join(", ");
          }).join(". "),
        status,
        "k = " + k,
        tr("k 从 0 到 6 的分组数", "Counts at k = 0 to 6") + " " + counts.join(", "),
        tr("双侧", "Two tails") + " " + fraction + (solo ? ", p " : ", p = ") + p,
      ].join(". ");
      return plot(w, oy + 217, description, '<g style="font-size:12px">' + g + "</g>", why, [
        [tr("每组人数", "Group size"), 6 / size],
        [tr("原答对数之差", "Gap in hits"), observed - (6 - observed)],
        [tr("双侧计数", "Two tails"), fraction],
        [tr("双侧 p 值", "Two-sided p"), p],
      ]);
    },
  };
  return {
    b28: {
      options: {
        ...steps(1, 5, 1.55),
        label: tr("字位", "Character"),
        choice: tr("切分", "Tokens"),
        choices: [
          [tr("合并小猫", "Merge 小猫"), true],
          [tr("逐字", "Single chars"), false],
        ],
      },
      draw: tokens,
    },
    b28a: {
      options: {
        ...steps(1, 7, 3.35),
        label: index,
        choice: tr("份数 A · C", "Copies A · C"),
        choices: [
          ["2 · 3", "2,3"],
          ["2 · 2", "2,2"],
          ["3 · 2", "3,2"],
        ],
      },
      draw: bpe,
    },
    b30: {
      options: {
        ...series(0.25, 3, 1, 0.45, [0.5, 1, 2]),
        step: 0.05,
        label: "T",
        choice: tr("固定抽签值", "Fixed draw"),
        choices: [
          ["0.70", 0.7],
          ["0.95", 0.95],
          ["0.30", 0.3],
        ],
      },
      draw: sample,
    },
    b30a,
    b31: {
      options: {
        ...steps(0, limit, 0.6),
        label: index,
        choice: tr("估计距离", "Heuristic"),
        choices: [
          [tr("曼哈顿", "Manhattan"), true],
          ["h = 0", false],
        ],
      },
      draw: explore,
    },
    b31a: {
      options: {
        ...steps(0, 5, 3.3),
        label: index,
        choice: tr("方案", "Rule"),
        choices: [
          [tr("永久关闭", "Keep closed"), "closed"],
          [tr("允许重开", "Reopen"), "reopen"],
          [tr("修正 h(A)", "Fix h(A)"), "fix"],
          [tr("高估 h(B)", "Overestimate B"), "over"],
        ],
      },
      draw: junction,
    },
    b32: {
      options: {
        ...series(0, 1, 0.5, 0.15, [0.5, 0.8, 0.9]),
        step: 0.01,
        label: "γ",
        choice: tr("远路步数", "Far steps"),
        choices: [
          ["3", 3],
          ["5", 5],
        ],
      },
      draw: returns,
    },
    b32a: {
      options: {
        ...steps(0, 4, 3.2),
        label: tr("轮次 k", "Round k"),
        choice: tr("中奖概率 p", "Prize chance p"),
        choices: ["1", "3/4", "1/4", "0", "25/32", "15/32"].map((p) => [p, p]),
      },
      draw: bellman,
    },
    b33: {
      options: {
        ...steps(1, 12, 1.35),
        label: tr("局", "Episode"),
        choice: "ε",
        choices: [
          ["0.2", 0.2],
          ["0", 0],
          ["0.8", 0.8],
        ],
      },
      draw: learn,
    },
    b33a,
    b34: {
      options: {
        ...series(0, 6, 2, 0.95, [0, 1, 2, 4]),
        label: tr("延迟", "Delay"),
        choice: tr("预测时刻", "Predict at"),
        choices: [
          ["8", 8],
          ["10", 10],
        ],
      },
      draw: snapshot,
    },
    b34a,
    b35: {
      options: {
        ...steps(0, 40, 0.32),
        label: "ms",
        choice: tr("批量 · 到达间隔", "Batch · spacing"),
        choices: [
          ["4 · 1 ms", "4,1"],
          ["1 · 1 ms", "1,1"],
          ["2 · 1 ms", "2,1"],
          ["4 · 4 ms", "4,4"],
        ],
      },
      draw: batching,
    },
    b35a,
    b36: {
      options: {
        ...series(20, 80, 20, 10, [20, 50, 70, 72, 80]),
        label: tr("B 易组 %", "B easy %"),
        choice: tr("A 易组", "A easy"),
        choices: [
          ["80%", 0.8],
          ["50%", 0.5],
        ],
      },
      draw: cohorts,
    },
    b36a,
  };
}
if (typeof module !== "undefined") module.exports = systemsLabs;
