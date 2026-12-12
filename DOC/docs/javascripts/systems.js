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
  };
}
if (typeof module !== "undefined") module.exports = systemsLabs;
