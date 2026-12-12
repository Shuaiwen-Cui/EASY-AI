// Paired diagrams for lessons 11–18. Both panels are recomputed from the same frame.
function classicalLabs({ tr, fmt }) {
  const purple = "var(--a-line)",
    teal = "var(--a-teal)",
    amber = "var(--a-tan)",
    grid = "var(--a-grid)",
    ink = "currentColor",
    bg = "var(--md-default-bg-color)";
  const seq = (n) => Array.from({ length: n }, (_, i) => i),
    sum = (a) => a.reduce((x, y) => x + y, 0),
    mean = (a) => sum(a) / a.length;
  const pct = (p) => (p == null ? "—" : fmt(p * 100, 1) + "%");
  function line(x, y, X, Y, c = grid, w = 1, dash = false) {
    return (
      '<line x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      X +
      '" y2="' +
      Y +
      '" stroke="' +
      c +
      '" stroke-width="' +
      w +
      '" ' +
      (dash ? 'stroke-dasharray="4 3"' : "") +
      "/>"
    );
  }
  function box(x, y, w, h, c, opacity = 1) {
    return (
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '" fill="' +
      c +
      '" opacity="' +
      opacity +
      '" rx="1.5"/>'
    );
  }
  function dot(x, y, c, r = 4, stroke = bg) {
    return (
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      c +
      '" stroke="' +
      stroke +
      '" stroke-width="1.5"/>'
    );
  }
  function label(x, y, v, anchor = "middle") {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + v + "</text>";
  }
  function path(a, c, width = 2) {
    return (
      '<polyline points="' +
      a.map((p) => p.join(",")).join(" ") +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      width +
      '" stroke-linejoin="round"/>'
    );
  }
  function panel(title, drawing, h = 185) {
    return (
      '<div style="flex:1 1 250px;min-width:0;max-width:390px;text-align:center"><strong>' +
      title +
      '</strong><svg role="img" aria-label="' +
      title +
      '" viewBox="0 0 300 ' +
      h +
      '">' +
      drawing +
      "</svg></div>"
    );
  }
  function pair(first, second, caption, ...readings) {
    return (
      '<div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;padding:.6rem .3rem 0;gap:.3rem">' +
      first +
      second +
      '</div><div class="step-note" style="margin:.35rem .65rem .6rem">' +
      caption +
      '</div><div class="readings">' +
      readings.map(([l, v]) => "<div>" + l + "<b>" + v + "</b></div>").join("") +
      "</div>"
    );
  }
  const step = (label, min, max, initial, seconds = 1.65) => ({ label, min, max, initial, seconds, step: 1 });
  const slide = (label, min, max, initial, step, speed, stops) => ({
    label,
    min,
    max,
    initial,
    step,
    speed,
    stops,
  });
  const b11 = {
    options: {
      ...slide(tr("阈值", "Cutoff"), 0, 100, 85, 1, 10, [20, 40, 75, 85, 95]),
      display: (t) => fmt(t / 100, 2),
      choice: tr("无猫照片数", "Photos without cats"),
      choices: [
        ["98", 1],
        ["980", 10],
      ],
    },
    draw(t, mult) {
      // Same ranks as lesson 10. Replicate every negative, preserving its score.
      function point(s) {
        const tp = +(s <= 90) + +(s <= 40);
        const fp = mult * (+(s <= 80) + +(s <= 60) + 4 * Math.max(0, 25 - Math.max(s, 1)));
        return { tp, fp, f: fp / (98 * mult), r: tp / 2, p: tp + fp ? tp / (tp + fp) : null };
      }
      const now = point(t),
        all = [100, 90, 80, 60, 40, ...seq(24).map((i) => 24 - i)].map(point);
      function chart(pr) {
        const X = (x) => 32 + x * 246,
          Y = (y) => 145 - 128 * y;
        let g =
          label(30, 11, pr ? tr("精确率", "Precision") : tr("召回率", "Recall"), "start") +
          label(155, 181, pr ? tr("召回率", "Recall") : tr("误选率", "False positive rate"));
        for (const u of [0, 0.5, 1])
          g +=
            line(X(u), Y(0), X(u), Y(1)) +
            line(X(0), Y(u), X(1), Y(u)) +
            label(X(u), 163, u) +
            label(24, Y(u) + 4, u, "end");
        const coords = (o) => (pr ? [X(o.r), Y(o.p)] : [X(o.f), Y(o.r)]);
        if (!pr) g += line(X(0), Y(0), X(1), Y(1), ink, 1, true) + path(all.map(coords), purple);
        g += all
          .filter((o) => !pr || o.p !== null)
          .map((o) => dot(...coords(o), purple, 3))
          .join("");
        if (!pr || now.p !== null) {
          const [x, y] = coords(now);
          g +=
            line(x, Y(0), x, y, amber, 1, true) + line(X(0), y, x, y, amber, 1, true) + dot(x, y, amber, 6);
        } else g += label(152, 44, tr("未选中，精确率未定义", "No matches · undefined precision"));
        return panel(pr ? "PR" : "ROC", g);
      }
      // On a full ROC axis 0 → 1/98 is only 2.5 SVG units. Separate the
      // first three attainable rates so the marker cannot obscure a neighbor.
      const zoom = [0, 1, 2].map((i) => {
        const here = now.fp === i * mult;
        const color = here ? amber : "currentColor";
        return `<span aria-current="${here}" style="color:${color};font-weight:${here ? 700 : 400}">
          <span style="display:block" aria-hidden="true">${here ? "◆" : "○"}</span>
          ${fmt(100 * i / 98, 2)}%</span>`;
      }).join("");
      return pair(
        chart(false),
        chart(true),
        tr("找到猫 ", "Cats found ") +
          now.tp +
          " / 2　·　" +
          tr("认错猫 ", "False matches ") +
          now.fp +
          " / " +
          98 * mult +
          '<div style="margin-top:.26rem;font-size:.68rem">' +
          (now.fp > 2 * mult
            ? tr("当前误选率超出放大范围", "Current false positive rate exceeds this range")
            : tr("误选率放大至两位小数 · ◆ 当前值", "False positive rate to two decimals · ◆ current")) +
          '</div><div style="display:grid;grid-template-columns:repeat(3,1fr);max-width:18rem;margin:auto;line-height:1.3">' +
          zoom + "</div>",
        ["FPR", pct(now.f)],
        [tr("召回率", "Recall"), pct(now.r)],
        [tr("精确率", "Precision"), pct(now.p)],
      );
    },
  };
  const b12 = {
    options: { ...slide("λ", 0, 4, 0, 0.01, 0.7, [0, 0.67, 1, 4]), display: (x) => fmt(x, 2) },
    draw(lambda) {
      const a = 1 / (1 + lambda),
        bias = (1 - a) ** 2,
        variance = (2 * a * a) / 3;
      const X = (x) => 150 + 112 * x,
        Y = (y) => 90 - 36 * y;
      let g =
        line(X(-1), Y(0), X(1), Y(0)) +
        line(X(0), Y(-2), X(0), Y(2)) +
        label(277, 94, "x") +
        label(158, 13, "y") +
        label(X(-1), 107, -1) +
        label(X(1), 107, 1);
      for (const v of [-2, -1, 1, 2]) g += label(18, Y(v) + 4, v) + line(30, Y(v), 269, Y(v));
      for (const s of [0, 1, 2]) {
        g += line(X(-1), Y(-a * s), X(1), Y(a * s), purple, 2.4);
        for (const sign of [-1, 1]) g += dot(X(sign), Y(s * sign), bg, 4, purple);
      }
      g += line(X(-1), Y(-1), X(1), Y(1), teal, 2, true) + line(X(1), Y(0), X(1), Y(2 * a), amber, 2);
      for (const s of [0, 1, 2]) g += dot(X(1), Y(s * a), amber, 4.5);
      const xx = (v) => 31 + v * 60,
        yy = (y) => 146 - y * 180;
      let h = "";
      for (const i of [0, 0.2, 0.4, 0.6]) h += line(30, yy(i), 271, yy(i)) + label(25, yy(i) + 4, i, "end");
      for (let i = 0; i <= 4; i++) h += label(xx(i), 164, i);
      h += label(285, 164, "λ") + line(xx(lambda), 14, xx(lambda), 146, ink, 1, true);
      const curves = [
        (v) => (v / (1 + v)) ** 2,
        (v) => 2 / (3 * (1 + v) ** 2),
        (v) => (v * v + 2 / 3) / (1 + v) ** 2,
      ];
      curves.forEach((f, i) => {
        const c = [teal, purple, amber][i];
        h +=
          path(
            seq(101).map((j) => [xx(j / 25), yy(f(j / 25))]),
            c,
          ) + dot(xx(lambda), yy(f(lambda)), c, 5);
      });
      return pair(
        panel(tr("三次训练 · 同一条真值虚线", "Three fits · dashed truth"), g),
        panel(tr("固定 x = 1 的预测误差", "Prediction error at x = 1"), h),
        tr(
          "青色为偏差²，紫色为方差，橙色为两者之和。",
          "Teal shows bias², violet variance, orange their sum.",
        ),
        [tr("偏差²", "Bias²"), fmt(bias)],
        [tr("方差", "Variance"), fmt(variance)],
        [tr("总和", "Sum"), fmt(bias + variance)],
      );
    },
  };
  const b13 = {
    options: {
      ...slide("q", 0, 10, 4.5, 0.1, 1.4, [3, 4, 4.5, 5, 7]),
      choice: tr("K 与最近的 B", "K and first B"),
      choices: [
        ["K=3 · B=6", [3, 6]],
        ["K=1 · B=6", [1, 6]],
        ["K=3 · B=4", [3, 4]],
      ],
    },
    draw(q, [k, b]) {
      const x = [0, 1, 2, b, 9, 10],
        X = (v) => 24 + 25 * v;
      const order = seq(6)
        .sort((i, j) => Math.abs(q - x[i]) - Math.abs(q - x[j]) || i - j)
        .slice(0, k);
      const votes = order.filter((i) => i < 3).length;
      const cut = (2 + b) / 2;
      function plot(svm) {
        const boundary = svm || k === 1 ? cut : 5;
        let g =
          box(X(0), 104, X(boundary) - 24, 21, purple, 0.16) +
          box(X(boundary), 104, 274 - X(boundary), 21, teal, 0.16);
        if (svm) {
          g += box(X(2), 34, X(b) - X(2), 91, amber, 0.13);
          for (const v of [2, b]) g += line(X(v), 34, X(v), 125, amber, 1.5, true);
        } else for (const i of order) g += line(X(q), 38, X(x[i]), 80, i < 3 ? purple : teal, 2);
        g +=
          label(X(q), 20, "q") +
          line(X(boundary), 43, X(boundary), 126, ink, 1.5, true) +
          dot(X(q), 36, amber, 6);
        for (const i of seq(6)) {
          const color = i < 3 ? purple : teal;
          if ((svm ? [2, 3] : order).includes(i)) g += dot(X(x[i]), 80, bg, 10, color);
          g +=
            dot(X(x[i]), 80, color, 6) + label(X(x[i]), 148, x[i]) + label(X(x[i]), 119, i < 3 ? "A" : "B");
        }
        g += label(150, 175, tr("分界 ", "Boundary ") + boundary);
        return panel(svm ? "SVM" : tr("KNN · A 得票 ", "KNN · A votes ") + votes + "/" + k, g);
      }
      return pair(
        plot(false),
        plot(true),
        tr(
          "紫圆为 A，青圆为 B。虚线标出分界。",
          "Violet is A, teal is B. The dashed center marks the boundary.",
        ),
        ["KNN", votes * 2 > k ? "A" : "B"],
        ["SVM", q === cut ? tr("边界", "Tie") : q < cut ? "A" : "B"],
        [tr("单侧间隔", "Margin"), fmt((b - 2) / 2, 1)],
      );
    },
  };
  // Compare parallel cuts x + t y = b. In this slider range B never lies
  // strictly to the left of both As, so a nonpositive gap rules out a cut.
  const b13a = {
    options: {
      ...slide("t", -1, 2, -0.25, 0.05, 0.44, [-1, -0.25, 0, 0.5, 1, 2]),
      display: (x) => String(x).replace("-", "−"),
      choice: tr("B 的高度 h", "B height h"),
      choices: [
        ["1", 1],
        ["0", 0],
        ["4", 4],
      ],
    },
    draw(t, h) {
      // Integer twentieths keep a zero-width gap distinct from a tiny positive one.
      const ticks = Math.round(20 * t);
      t = ticks / 20;
      const a1 = 2 * t,
        a2 = -a1;
      const a = Math.max(a1, a2);
      const b = (80 + h * ticks) / 20;
      const gap = (80 + h * ticks - 2 * Math.abs(ticks)) / 20;
      const cut = (a + b) / 2;
      const margin = gap / (2 * Math.hypot(1, t));
      const valid = gap > 0;
      const X = (x) => 84 + 28 * x,
        Y = (y) => 152 - 28 * y;
      const Z = (z) => 108 + 13.5 * z;
      const limits = [
        [-2, -3],
        [7, -3],
        [7, 5],
        [-2, 5],
      ];
      const score = ([x, y]) => x + t * y;
      // Clip in data coordinates before drawing. No shared SVG ids, and
      // diagonal lines keep a 1:1 aspect ratio at any container width.
      function clip(polygon, z, direction) {
        const out = [];
        polygon.forEach((p, i) => {
          const q = polygon[(i + 1) % polygon.length];
          const d = direction * (score(p) - z),
            e = direction * (score(q) - z);
          if (d >= 0) out.push(p);
          if ((d < 0 && e > 0) || (d > 0 && e < 0)) {
            const u = d / (d - e);
            out.push(p.map((v, j) => v + u * (q[j] - v)));
          }
        });
        return out;
      }
      function contour(z, color, middle = false) {
        const pts = clip(limits, z, 1).filter((p) => Math.abs(score(p) - z) < 1e-9);
        if (pts.length < 2) return "";
        const [[x, y], [u, v]] = pts;
        return line(X(x), Y(y), X(u), Y(v), color, middle ? 2.7 : 1.8, !middle);
      }
      const point = (x, y, isB) => (isB ? box(x - 6, y - 6, 12, 12, teal) : dot(x, y, purple, 6));
      const tags = ["A₁", "A₂", "B"];
      const points = [
        [0, 2],
        [0, -2],
        [4, h],
      ];
      const scores = [a1, a2, b];
      const active = (i) => valid && (i === 2 || scores[i] === a);
      const textStart =
        '<g style="font-size:15.5px;paint-order:stroke;stroke:var(--md-default-bg-color);stroke-width:3px;stroke-linejoin:round">';
      let plane = "",
        caption = "";
      for (let x = -2; x <= 7; x++) {
        plane += line(X(x), Y(-3), X(x), Y(5), grid, x === 0 ? 2.5 : 1);
        if (x >= 0 && x % 2 === 0) caption += label(X(x), 255, x);
      }
      for (let y = -3; y <= 5; y++) {
        plane += line(X(-2), Y(y), X(7), Y(y), grid, y === 0 ? 2.5 : 1);
        if (y % 2 === 0) caption += label(21, Y(y) + 5, String(y).replace("-", "−"), "end");
      }
      caption += label(282, 255, "x") + label(15, 15, "y");
      if (valid) {
        const strip = clip(clip(limits, a, 1), b, -1);
        const coords = strip.map(([x, y]) => X(x) + "," + Y(y)).join(" ");
        plane += `<polygon points="${coords}" fill="${amber}" opacity=".13"/>`;
        plane += contour(cut, amber, true);
      }
      plane += contour(a, purple) + contour(b, teal);
      // At h=1 the uniquely closest pair is A₁ and B. Their perpendicular
      // bisector, x - y/4 = 13/8, is a fixed reference for the moving cut.
      if (h === 1) {
        const pairX = (y) => X(13 / 8 + y / 4);
        plane += `<line x1="${pairX(-3)}" y1="${Y(-3)}" x2="${pairX(5)}" y2="${Y(5)}" stroke="var(--a-red)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 5"/>`;
      }
      const hy = Math.min(h, 2);
      // The nearest point H on the A segment can lie between the two samples.
      plane += line(X(0), Y(-2), X(0), Y(2), purple, 3) + line(X(0), Y(hy), X(4), Y(h), ink, 1.6, true);
      const feet = [];
      points.forEach(([x, y], i) => {
        if (!active(i)) return;
        const step = (cut - scores[i]) / (1 + t * t);
        const u = X(x + step),
          v = Y(y + t * step);
        plane += line(X(x), Y(y), u, v, i === 2 ? teal : purple, 2.4);
        feet.push(dot(u, v, bg, 3.2, amber));
      });
      plane += feet.join("");
      points.forEach(([x, y], i) => {
        if (active(i)) plane += dot(X(x), Y(y), "none", 10, i === 2 ? teal : purple);
        plane += point(X(x), Y(y), i === 2);
        caption += label(X(x) + (i === 2 ? 15 : -15), Y(y) + 5, tags[i], i === 2 ? "start" : "end");
      });
      if (hy < 2) {
        const x = X(0),
          y = Y(hy);
        plane += `<polygon points="${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}" fill="${bg}" stroke="${ink}" stroke-width="2"/>`;
        caption += label(x - 15, y + 5, "H", "end");
      }
      plane += textStart + caption + "</g>";

      // Three rows, one scale. Scores stay readable even at equality.
      let rails = "",
        words = "";
      for (let z = -4; z <= 12; z += 2) {
        rails += line(Z(z), 18, Z(z), 226, grid, z === 0 ? 2.5 : 1);
        words += label(Z(z), 246, String(z).replace("-", "−"));
      }
      rails += line(Z(-4), 223, Z(12), 223, ink, 1.1);
      words += label(290, 228, "z");
      if (valid) {
        rails += box(Z(a), 14, Z(b) - Z(a), 199, amber, 0.14) + line(Z(cut), 14, Z(cut), 213, amber, 2.5);
      }
      rails += line(Z(a), 14, Z(a), 213, purple, 1.6, true) + line(Z(b), 14, Z(b), 213, teal, 1.6, true);
      scores.forEach((z, i) => {
        const y = 39 + 66 * i;
        rails += line(44, y, 280, y, grid, 1.6);
        if (active(i)) rails += dot(Z(z), y, bg, 10, i === 2 ? teal : purple);
        rails += point(Z(z), y, i === 2);
        words += label(19, y + 5, tags[i]) + label(Z(z), y + 26, fmt(z, 2));
      });
      rails += textStart + words + "</g>";
      const status = !valid
        ? tr("这个方向没有分隔两类的空隙。", "No separating gap in this direction.")
        : tr("A 侧贴边的点", "On the A edge") + " · " + (a1 === a2 ? "A₁ + A₂" : a1 > a2 ? "A₁" : "A₂");
      const summary = scores
        .map((z, i) => '<span style="white-space:nowrap">' + tags[i] + " → " + fmt(z, 2) + "</span>")
        .join(" ");
      return pair(
        panel(tr("方格纸上的分界", "Boundary on the grid"), plane, 262),
        panel(tr("同一把尺 · z = x + ty", "Shared scale · z = x + ty"), rails, 262),
        '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:.1rem .6rem;font-size:.68rem">' +
          summary +
          "</div>" +
          status +
          (h === 1
            ? '<div style="color:var(--a-red);font-size:.7rem">' +
              tr("红点线平分 A₁ 与 B · 间隔 ", "Red bisector of A₁ and B · margin ") +
              fmt(9 / (2 * Math.sqrt(17)), 3) +
              "</div>"
            : ""),
        [tr("分数差 g", "Score gap g"), fmt(gap, 2)],
        [tr("阈值 b", "Cutoff b"), valid ? fmt(cut, 3) : "—"],
        [tr("单侧间隔", "Margin"), valid ? fmt(margin, 3) : "—"],
      );
    },
  };
  const b14 = {
    options: {
      ...step(tr("左侧数量", "Left size"), 1, 7, 1),
      choice: tr("不纯度", "Impurity"),
      choices: [
        ["Gini", false],
        [tr("熵", "Entropy"), true],
      ],
    },
    draw(n, entropy) {
      const data = [0, 0, 0, 1, 0, 1, 1, 1];
      const impurity = (a) => {
        const p = mean(a);
        return entropy ? -sum([p, 1 - p].map((q) => (q ? q * Math.log2(q) : 0))) : 2 * p * (1 - p);
      };
      function gain(i) {
        return impurity(data) - (i * impurity(data.slice(0, i)) + (8 - i) * impurity(data.slice(i))) / 8;
      }
      const X = (i) => 27 + 35 * i;
      const piece = (x, y, value, r) => value
        ? box(x - r, y - r, 2 * r, 2 * r, teal)
        : dot(x, y, purple, r);
      const children = [data.slice(0, n), data.slice(n)];
      const counts = children.map((child) => {
        const ones = sum(child);
        return "(" + (child.length - ones) + ", " + ones + ")";
      });
      let g = label(150, 15, "x ≤ " + (n + 0.5) + " ?") + line(X(n - 0.5), 23, X(n - 0.5), 72, amber, 2.5);
      data.forEach((v, i) => {
        g += piece(X(i), 38, v, 8) + label(X(i), 65, i + 1);
      });
      children.forEach((child, i) => {
        const x = 75 + i * 150,
          start = i ? n : 0;
        g +=
          line(X(start), 74, X(start + child.length - 1), 74, ink, 1.3) +
          line(X(start + (child.length - 1) / 2), 74, x, 102, ink, 1.3);
        child.forEach((v, j) => {
          g += piece(x + (j - (child.length - 1) / 2) * 18, 114, v, 7);
        });
        g += label(x, 143, child.length + "/8") + label(x, 164, "I = " + fmt(impurity(child)));
      });
      let h = line(20, 145, 281, 145, ink);
      for (let i = 1; i <= 7; i++) {
        const y = 145 - (120 * gain(i)) / (entropy ? 0.6 : 0.35),
          x = i * 38;
        h +=
          box(x - 13, y, 26, 145 - y, i === n ? amber : purple) +
          label(x, 164, i + 0.5) +
          label(x, y - 6, fmt(gain(i), 2));
      }
      return pair(
        panel(tr("左 ", "Left ") + counts[0] + tr(" · 右 ", " · Right ") + counts[1], g),
        panel(tr("各切分点带来的下降量", "Impurity reduction by cut"), h),
        tr(
          "括号内依次为 0 类圆形、1 类方形的数量。按样本数给两组加权。",
          "Each pair counts circles (class 0), then squares (class 1). Weight each group by its size.",
        ),
        [tr("父节点", "Parent"), fmt(impurity(data))],
        [tr("加权平均", "Weighted"), fmt(impurity(data) - gain(n))],
        [tr("下降量", "Gain"), fmt(gain(n))],
      );
    },
  };
  const b15 = {
    options: {
      ...step(tr("树数", "Trees"), 1, 5, 1, 2),
      choice: tr("提升步长", "Boost rate"),
      choices: [
        ["0.5", 0.5],
        ["1", 1],
        ["0.1", 0.1],
      ],
    },
    draw(n, eta) {
      const targets = [0, 0, 2, 4],
        ids = seq(4);
      function stump(y, bag) {
        let best = Infinity,
          result;
        for (const k of [1, 2, 3]) {
          const l = bag.filter((i) => i < k),
            r = bag.filter((i) => i >= k);
          if (!l.length || !r.length || !bag.includes(k - 1)) continue;
          const cut = (Math.max(...l) + Math.min(...r)) / 2;
          const a = mean(l.map((i) => y[i])),
            b = mean(r.map((i) => y[i]));
          const f = ids.map((i) => (i <= cut ? a : b)),
            error = sum(bag.map((i) => (f[i] - y[i]) ** 2));
          if (error < best) {
            best = error;
            result = { prediction: f, cut: cut + 1 };
          }
        }
        return result;
      }
      const bags = [
        [0, 0, 2, 3],
        [0, 1, 1, 2],
        [0, 1, 3, 3],
        [1, 2, 2, 3],
        [0, 0, 1, 3],
      ];
      let bag = ids.map(() => 0),
        boost = ids.map(() => 0),
        last,
        increment,
        bagCut,
        boostCut,
        base;
      for (let i = 0; i < n; i++) {
        ({ prediction: last, cut: bagCut } = stump(targets, bags[i]));
        bag = ids.map((j) => (bag[j] * i + last[j]) / (i + 1));
        base = boost;
        ({ prediction: increment, cut: boostCut } = stump(
          targets.map((y, j) => y - base[j]),
          ids,
        ));
        boost = base.map((y, j) => y + eta * increment[j]);
      }
      function plot(pred, isBoost) {
        const X = (i) => 52 + i * 70,
          Y = (y) => 136 - 27 * y;
        let g = "";
        for (const y of [0, 2, 4]) g += line(22, Y(y), 285, Y(y)) + label(17, Y(y) + 4, y, "end");
        for (const i of ids) {
          const x = X(i),
            truth = Y(targets[i]),
            val = Y(pred[i]);
          g += line(x, truth, x, val, amber, 3) + dot(x, truth, bg, 6, ink) + dot(x, val, purple, 4);
          const highest = Math.min(truth, val, Y(isBoost ? base[i] : last[i]));
          g += label(x, highest - 11, fmt(pred[i], 2));
          g += label(x, 166, i + 1);
          if (isBoost) {
            g += line(x - 11, Y(base[i]), x - 11, val, teal, 2) + dot(x - 11, Y(base[i]), teal, 3);
          } else g += line(x - 19, Y(last[i]), x + 19, Y(last[i]), teal, 2);
        }
        return panel(
          isBoost
            ? tr("提升 · 前一步到当前", "Boost · previous to current")
            : tr("装袋 · 新树与平均", "Bagging · new tree and mean"),
          g,
        );
      }
      const mse = (f) => fmt(mean(f.map((v, i) => (v - targets[i]) ** 2)));
      return pair(
        plot(bag, false),
        plot(boost, true),
        tr("装袋抽到行号 ", "Bagging draws ") +
          bags[n - 1].map((i) => i + 1).join(" · ") +
          tr("，切在 ", ", cut at ") + bagCut +
          tr("。<br>残差树切在 ", ".<br>Residual tree cuts at ") + boostCut +
          tr("，预测 ", ", predicts ") +
          increment.map((x) => fmt(x, 2)).join(" / "),
        ["Bagging MSE", mse(bag)],
        ["Boosting MSE", mse(boost)],
      );
    },
  };
  // Each of the 16 cards specifies all four predictions. Keep its
  // multiplicity fixed as the player reveals a longer prefix.
  function forestExperiment(n, mode = 0) {
    const low = mode === 4 ? 4 : 3,
      high = low + 2;
    const cards = seq(16).map((id) => {
      const values = seq(4).map((i) => (id & (8 >> i) ? high : low));
      const highs = values.filter((x) => x === high).length;
      const shared = +(highs === 0 || highs === 4);
      const copies = [1, shared, +(highs === 2), 1 + 8 * shared, 1][mode];
      const k = values.slice(0, n).filter((x) => x === high).length;
      return { values, copies, k };
    });
    const total = sum(cards.map((r) => r.copies));
    const bins = seq(n + 1).map((k) => {
      const count = sum(cards.filter((r) => r.k === k).map((r) => r.copies));
      const votes = low * n + 2 * k,
        diff = votes - 4 * n;
      return { k, count, votes, diff, loss: diff * diff };
    });
    const bias = sum(bins.map((b) => b.count * b.diff)) / (n * total);
    const center = low + 1;
    // Each tree has variance one. Use the pair of columns 1 and 2 of
    // the full distribution, even when only column 1 has been revealed.
    const cross = sum(cards.map((r) => r.copies * (r.values[0] - center) * (r.values[1] - center)));
    const numerator = sum(bins.map((b) => b.count * b.loss)),
      denominator = total * n * n;
    return {
      low,
      high,
      cards,
      total,
      bins,
      bias,
      cross,
      rho: cross / total,
      numerator,
      denominator,
      mse: numerator / denominator,
    };
  }
  const b15a = {
    options: {
      ...step(tr("树数", "Trees"), 1, 4, 1, 3.7),
      choice: tr("猜法", "Pattern"),
      choices: [
        [tr("独立", "Independent"), 0],
        [tr("同错", "Shared"), 1],
        [tr("两高两低", "Two high, two low"), 2],
        [tr("一半同错", "Half shared"), 3],
        [tr("独立但偏高", "Biased, independent"), 4],
      ],
    },
    experiment: forestExperiment,
    draw(n, mode) {
      const f = forestExperiment(n, mode);
      // Work with integer sums so a 1/9 contribution never has to be
      // inferred from a rounded ensemble prediction.
      function fraction(a, b) {
        let u = Math.abs(a),
          v = b;
        while (v) [u, v] = [v, u % v];
        return (a < 0 ? "−" : "") + Math.abs(a / u) + (b === u ? "" : "/" + b / u);
      }
      const showMSE = (x) => fraction(x.numerator, x.denominator);
      const alt = (title, body, numbers) =>
        panel(title, body, 254).replace(
          'aria-label="' + title + '"',
          'aria-label="' + title + ". " + numbers + '"',
        );
      const font = '<g style="font-size:15.5px">';
      let deck = font + line(150, 8, 150, 248, grid, 1.3);
      for (const start of [0, 150]) {
        for (const i of seq(4)) {
          const x = start + 18 + 25 * i;
          if (i < n) deck += line(x - 10, 25, x + 10, 25, purple, 2.8);
          deck += label(x, 19, i + 1);
        }
        deck += label(start + 126, 19, "×");
      }
      f.cards.forEach(({ values, copies }, id) => {
        const left = id < 8 ? 0 : 150,
          y = 43 + 27 * (id % 8);
        if (!copies) deck += '<g opacity=".22">';
        values.forEach((v, i) => {
          const x = left + 18 + 25 * i;
          const c = v === f.high ? teal : amber;
          if (i < n) deck += box(x - 11, y - 15, 22, 21, c, 0.22) + line(x - 10, y + 6, x + 10, y + 6, c, 2.3);
          deck += label(x, y, v);
        });
        if (!copies) deck += "</g>";
        deck += label(left + 126, y, "×" + copies);
      });
      deck += "</g>";
      const cardsAlt = f.cards
        .filter((d) => d.copies)
        .map((d) => d.values.join(" ") + " ×" + d.copies)
        .join(", ");
      const meanLabel = tr("均值", "Mean"),
        countLabel = tr("占比", "Share");
      let table =
        font +
        label(14, 19, "K") +
        label(89, 19, countLabel) +
        label(208, 19, meanLabel) +
        label(270, 19, "e²") +
        line(5, 26, 295, 26, grid);
      const details = [];
      const focus = f.bins.reduce((a, b) => (a.count >= b.count ? a : b));
      for (const b of f.bins) {
        const y = 48 + b.k * 30;
        const share = b.count + "/" + f.total;
        const prediction = b.count ? fraction(b.votes, n) : "—",
          loss = b.count ? fraction(b.loss, n * n) : "—";
        if (b === focus) table += box(2, y - 19, 296, 27, purple, 0.09);
        table +=
          label(14, y, b.k) +
          box(33, y - 13, 75, 16, grid) +
          box(33, y - 13, (75 * b.count) / f.total, 16, b.diff ? amber : teal) +
          label(143, y, share) +
          label(208, y, prediction) +
          label(270, y, loss);
        details.push("K=" + b.k + ", " + share + ", " + meanLabel + " " + prediction + ", e² " + loss);
      }
      if (n < 4) {
        const top = 30 + (n + 1) * 30;
        table +=
          box(4, top, 292, 177 - top, grid, 0.36) +
          label(150, (top + 177) / 2 + 5, tr("目前 K 最大为 " + n, "K cannot exceed " + n + " yet"));
      }
      table += line(5, 182, 295, 182, grid);
      const series = seq(4).map((i) => showMSE(forestExperiment(i + 1, mode)));
      series.forEach((s, i) => {
        const x = 72 + 62 * i;
        if (i + 1 === n)
          table += box(x - 28, 191, 56, 55, purple, 0.13) + line(x - 26, 245, x + 26, 245, purple, 2.6);
        table += label(x, 210, i + 1) + label(x, 236, s);
      });
      table += label(22, 210, "n") + label(22, 236, "MSE") + "</g>";
      const highlight = "K = " + focus.k;
      const term =
        focus.count +
        "/" +
        f.total +
        " × " +
        fraction(focus.loss, n * n) +
        " = " +
        fraction(focus.count * focus.loss, f.denominator);
      const note =
        tr(
          "只数每张卡前 " + n + " 个数。K 是其中 " + f.high + " 的个数。× 表示卡片张数。",
          (n === 1 ? "Use column 1." : "Use columns 1–" + n + ".") +
            " K counts the " +
            f.high +
            "s. × gives the copies.",
        ) +
        "<br>" +
        tr("高亮行对 MSE 的贡献", "Highlighted contribution to MSE") +
        " · " +
        highlight +
        "<br>" +
        term;
      return pair(
        alt(tr("四棵树的猜法", "Four trees") + " · " + f.total + tr(" 张", " cards"), deck, cardsAlt),
        alt(
          tr("按 K 合并，真值为 4", "Grouped by K, target 4"),
          table,
          details.join(". ") + ". MSE " + series.join(", "),
        ),
        note,
        [tr("两树相关 ρ", "Pair ρ"), fraction(f.cross, f.total)],
        [tr("平均误差", "Mean error"), f.bias],
        ["MSE", showMSE(f)],
      );
    },
  };
  const b16 = {
    options: {
      ...step(tr("步骤", "Step"), 0, 3, 0, 2),
      choice: tr("初始中心", "Initial centers"),
      choices: [
        ["(0,0) · (6,0)", false],
        ["(0,0) · (0,2)", true],
      ],
    },
    draw(k, bad) {
      const data = [
          [0, 0],
          [0, 2],
          [6, 0],
          [6, 2],
        ],
        initial = [data[0], data[bad ? 1 : 2]];
      const dist = ([x, y], [a, b]) => (x - a) ** 2 + (y - b) ** 2;
      const assign = (centers) => data.map((p) => +(dist(p, centers[1]) < dist(p, centers[0])));
      const before = assign(initial);
      const updated = [0, 1].map((j) =>
        [0, 1].map((d) => mean(data.filter((_, i) => before[i] === j).map((p) => p[d]))),
      );
      const centers = k < 2 ? initial : updated,
        group = k < 3 ? before : assign(updated);
      const cost = data.map((p, i) => dist(p, centers[group[i]]));
      const X = (x) => 36 + 38 * x,
        Y = (y) => 128 - 38 * y,
        cols = [purple, teal];
      let g = line(X(0), Y(0), X(6), Y(0)) + line(X(0), Y(0), X(0), Y(2));
      for (const x of [0, 3, 6]) g += label(X(x), 155, x);
      for (const y of [0, 1, 2]) g += label(12, Y(y) + 4, y);
      if (k) g += bad ? line(24, Y(1), 276, Y(1), ink, 1, true) : line(X(3), 34, X(3), 143, ink, 1, true);
      let h = line(30, 142, 280, 142, ink);
      data.forEach(([x, y], i) => {
        const j = group[i],
          c = cols[j],
          [a, b] = centers[j],
          tx = 48 + 67 * i;
        if (k) g += line(X(x), Y(y), X(a), Y(b), c, 2);
        g += dot(X(x), Y(y), k ? c : ink, 5) + label(X(x), Y(y) - 17, "ABCD"[i]);
        h += label(tx, 161, "ABCD"[i]);
        if (k)
          h +=
            box(tx - 15, 142 - 3.2 * cost[i], 30, 3.2 * cost[i], c) + label(tx, 134 - 3.2 * cost[i], cost[i]);
      });
      if (!k) h += label(150, 87, tr("先猜哪两点会分到一起", "Predict the two pairs first"));
      centers.forEach(([x, y], j) => {
        const [a, b] = initial[j];
        if (k >= 2) g += line(X(a), Y(b), X(x), Y(y), amber, 1.6, true) + dot(X(a), Y(b), bg, 2, amber);
        g += dot(X(x), Y(y), "none", 10, cols[j]);
      });
      const phase = tr(
        ["放置中心", "分配到最近中心", "中心移到均值", "重新分配，分组不变"],
        ["Place centers", "Assign to nearest center", "Move centers to means", "Reassign · no changes"],
      )[k];
      return pair(
        panel(phase, g),
        panel(tr("各点到中心的距离²", "Squared distance per point"), h),
        tr(
          [
            "大圈是初始中心。每个点离哪个圈更近？",
            "黑色虚线上的点到两中心等距。",
            "橙色虚线标出中心的移动。",
            "分组不再变化。切换初始中心，比较最后的 SSE。",
          ],
          [
            "Which ring is closer to each point?",
            "Points on the dashed bisector are equidistant from both centers.",
            "Orange dashes trace the center updates.",
            "Assignments have settled. Switch starts and compare the final SSE.",
          ],
        )[k],
        [tr("紫色中心", "Violet"), "(" + centers[0] + ")"],
        [tr("青色中心", "Teal"), "(" + centers[1] + ")"],
        ["SSE", k ? sum(cost) : "—"],
      );
    },
  };
  const b17 = {
    options: {
      ...slide("x", -3, 3, 0, 0.1, 1, [-1, 0, 1]),
      choice: tr("中心 ±a", "Means ±a"),
      choices: [
        ["±1", 1],
        ["±2", 2],
        ["±0.5", 0.5],
      ],
    },
    draw(x, a) {
      const density = (v, m) => (0.5 * Math.exp(-((v - m) ** 2) / 2)) / Math.sqrt(2 * Math.PI);
      const right = (v) => 1 / (1 + Math.exp(-2 * a * v));
      const X = (v) => 23 + 42 * (v + 3),
        Y = (y) => 143 - 565 * y;
      let g = line(16, 143, 282, 143);
      for (const s of [-1, 1]) {
        const c = s === 1 ? teal : purple;
        g += path(
          seq(121).map((i) => [23 + 2.1 * i, Y(density(i / 20 - 3, s * a))]),
          c,
        );
        g += dot(X(s * a), 143, c);
      }
      const p = right(x);
      const height = (y) => y > 0 && y < 0.00005 ? "&lt; 0.0001" : fmt(y, 4);
      let h =
        line(X(-3), 143, X(3), 143) + line(X(-3), 83, X(3), 83, grid, 1, true) + line(X(-3), 23, X(3), 23);
      h +=
        path(
          seq(121).map((i) => [23 + 2.1 * i, 143 - 120 * right(i / 20 - 3)]),
          teal,
        ) +
        label(17, 27, "1") +
        label(12, 87, "½");
      for (const t of [-3, -2, -1, 0, 1, 2, 3]) {
        g += label(X(t), 162, t);
        h += label(X(t), 162, t);
      }
      const guide = line(X(x), 17, X(x), 143, amber, 1.7, true);
      g += guide + dot(X(x), Y(density(x, -a)), purple, 5) + dot(X(x), Y(density(x, a)), teal, 5);
      h += guide + dot(X(x), 143 - p * 120, amber, 5);
      return pair(
        panel(tr("两条加权密度曲线", "Weighted densities"), g),
        panel(tr("属于右组的概率", "Right membership"), h),
        tr("用青色曲线的高度除以两个高度之和。", "Divide the teal height by the sum of both heights."),
        [tr("左组密度 × ½", "Left × ½"), height(density(x, -a))],
        [tr("右组密度 × ½", "Right × ½"), height(density(x, a))],
        [tr("右组责任度", "Right share"), p < 0.0005 ? "&lt; 0.05%" : p > 0.9995 ? "&gt; 99.95%" : pct(p)],
      );
    },
  };
  // One E frame and one M frame share the same frozen weights. The trace is
  // rebuilt from the initial centers so seeking and frame links are exact.
  const emBalls = [-1, 0, 1];
  function emExperiment(frame, mode = 0) {
    const sigma = mode >= 2 ? 0.5 : 1;
    const density = (x, m) =>
      (0.5 * Math.exp(-0.5 * ((x - m) / sigma) ** 2)) / (sigma * Math.sqrt(2 * Math.PI));
    const mixture = (x, centers) => density(x, centers[0]) + density(x, centers[1]);
    const likelihood = (centers) => sum(emBalls.map((x) => Math.log(mixture(x, centers))));
    let centers = mode === 3 ? [0, 0] : [-1, 1];
    const round = Math.ceil(frame / 2);
    const update = frame % 2 === 0;
    for (let i = 1; i <= round; i++) {
      const before = centers;
      const hard = mode === 1 && i > 1;
      const shares = emBalls.map((x) => density(x, before[1]) / mixture(x, before));
      // Compare the two heights directly. Break a tie at zero towards the left.
      const weights = hard
        ? emBalls.map((x) => Number(density(x, before[1]) > density(x, before[0])))
        : shares;
      const left = hard
        ? weights.map((w) => 1 - w)
        : emBalls.map((x) => density(x, before[0]) / mixture(x, before));
      // Add the two outer masses first on both sides. This keeps the symmetric
      // case exactly tied at zero under floating-point arithmetic.
      const average = (w) => sum(emBalls.map((x, k) => x * w[k])) / (w[0] + w[2] + w[1]);
      const next = [average(left), average(weights)];
      if (i < round || update) centers = next;
      if (i === round)
        return {
          round,
          update,
          hard,
          sigma,
          before,
          centers,
          next,
          shares,
          weights,
          previous: likelihood(before),
          logL: likelihood(centers),
          density: (x) => mixture(x, centers),
          priorDensity: (x) => mixture(x, before),
        };
    }
  }

  const b17a = {
    options: {
      ...step(tr("步骤", "Step"), 1, 7, 1, 3.2),
      choice: tr("方案", "Run"),
      choices: [
        ["EM · σ = 1", 0],
        [tr("第 2 轮起硬分组", "Hard from round 2"), 1],
        [tr("σ = 0.5 · 分开", "σ = 0.5 · apart"), 2],
        [tr("σ = 0.5 · 重合", "σ = 0.5 · tied"), 3],
      ],
    },
    experiment: emExperiment,
    draw(frame, mode) {
      const m = emExperiment(frame, mode);
      const { round, update, hard, weights, centers } = m;
      const format = (x) => fmt(x, 4);
      const term = emBalls.map((x, i) => x * weights[i]);
      const W = weights[0] + weights[2] + weights[1],
        S = sum(term);
      const state = update ? "M" : hard ? tr("硬分组", "Hard") : "E";
      const phase = tr("第 " + round + " 轮 · ", "Round " + round + " · ") + state;
      const font = '<g style="font-size:15.5px">';
      const alt = (title, body, description) =>
        panel(title, body, 218).replace(
          'aria-label="' + title + '"',
          'aria-label="' + title + ". " + description + '"',
        );
      let shares =
        font +
        label(16, 21, "x") +
        label(93, 21, tr("左 | 右", "L | R")) +
        label(190, 21, "w") +
        label(260, 21, "wx");
      for (const i of seq(3)) {
        const y = 48 + i * 36,
          split = 35 + 116 * (1 - weights[i]);
        // Use a true zero-width segment for a zero weight. The labels retain
        // fractions of a pixel for very confident but still soft memberships.
        shares +=
          label(16, y + 5, ["−1", "0", "1"][i]) +
          box(35, y - 8, split - 35, 16, purple) +
          box(split, y - 8, 151 - split, 16, teal) +
          label(190, y + 5, format(weights[i])) +
          label(260, y + 5, format(term[i]));
      }
      shares +=
        line(8, 144, 292, 144, grid, 1.6) +
        label(93, 166, tr("合计", "Total")) +
        label(190, 166, format(W)) +
        label(260, 166, format(S)) +
        box(7, 180, 286, 33, teal, 0.08) +
        label(
          150,
          202,
          update
            ? "μR = " + format(centers[1])
            : "μR ← " + format(S) + " ÷ " + format(W),
        ) +
        "</g>";
      const shareAlt =
        tr("落点 −1、0、1 的右组权重 ", "Right weights at −1, 0 and 1 are ") +
        weights.map(format).join(", ") +
        tr("。权重之和 ", ". Sum ") +
        format(W) +
        tr("，乘积之和 ", ", weighted sum ") +
        format(S);
      // The line shows the sum of the two component densities, never a class
      // probability. A common 0–0.8 scale keeps all four settings comparable.
      const X = (x) => 157 + 59 * x,
        Y = (v) => 148 - 155 * v;
      const curve = (f) =>
        seq(121).map((j) => {
          const x = (j - 60) / 30;
          return [X(x), Y(f(x))];
        });
      let graph = font;
      for (const v of [0, 0.4, 0.8]) {
        graph += line(X(-2), Y(v), X(2), Y(v), grid, 1.2) + label(32, Y(v) + 5, String(v), "end");
      }
      if (update)
        graph += '<g opacity=".62" stroke-dasharray="4 4">' + path(curve(m.priorDensity), ink, 1.6) + "</g>";
      graph += path(curve(m.density), amber, 2.7);
      graph += label(19, 175, "x") + label(7, 204, "p(x)", "start");
      emBalls.forEach((x, i) => {
        const d = m.density(x);
        graph +=
          line(X(x), Y(0), X(x), Y(d), amber, 1.4, true) +
          dot(X(x), Y(d), amber, 4.5) +
          label(X(x), 175, ["−1", "0", "1"][i]) +
          label(X(x), 204, fmt(d));
      });
      graph +=
        dot(X(centers[0]), 148, bg, 7, purple) + box(X(centers[1]) - 4.8, 143.2, 9.6, 9.6, teal) + "</g>";
      const curveAlt =
        tr("落点 −1、0、1 处的密度 ", "Densities at −1, 0 and 1 are ") +
        emBalls.map((x) => fmt(m.density(x))).join(", ");
      let note;
      if (hard)
        note = update
          ? tr("按硬分组更新。原先的对数似然为 ", "Update from hard labels. Previous log likelihood ") +
            format(m.previous) +
            tr("。比较新值。", ". Compare it with the new value.")
          : tr(
              "硬分组。票只给更近的一组，距离相同就给左组。",
              "Hard assignment. The nearer group gets the entire vote. Ties go left.",
            );
      else if (mode === 3)
        note = update
          ? tr(
              "两组用相同的权重求均值，都得到 0。两条总密度曲线重合。",
              "Both groups use the same weights and get mean 0. The density curves coincide.",
            )
          : tr(
              "两个中心重合。每个落点右组都分到一半。",
              "Both centers coincide. Every landing gives the right group half.",
            );
      else if (update)
        note = tr(
          "M 步沿用刚才的份额，移动两个中心。灰色虚线为移动前的总密度。",
          "M keeps the last weights and moves both centers. Gray dashes show the previous density.",
        );
      else
        note =
          round === 1
            ? tr(
                "E 步先固定中心。青色长度是右组的份额 w，最后一列是 w 乘以落点。",
                "E holds the centers fixed. Teal gives the right share w. The last column multiplies w by the landing position.",
              )
            : tr(
                "E 步重新分配份额。中心没动，总密度和对数似然也没变。",
                "E recomputes the shares. With centers fixed, the density and log likelihood stay unchanged.",
              );
      return pair(
        alt(phase + tr(" · 右组权重", " · Right weights"), shares, shareAlt),
        alt(tr("总密度 · ", "Density · ") + "σ = " + m.sigma, graph, curveAlt),
        note,
        [tr("○ 左中心", "○ Left"), format(centers[0])],
        [tr("■ 右中心", "■ Right"), format(centers[1])],
        [tr("对数似然", "Log L"), format(m.logL)],
      );
    },
  };
  const b18 = {
    options: { ...slide("θ", 0, 180, 0, 1, 22, [0, 45, 90, 135]), display: (x) => x + "°" },
    draw(angle) {
      const t = (angle * Math.PI) / 180,
        c = Math.cos(t),
        s = Math.sin(t),
        data = [
          [2, 2],
          [-2, -2],
          [-1, 1],
          [1, -1],
        ];
      const X = (x) => 150 + x * 33,
        Y = (y) => 112 - y * 33;
      let g = line(X(-3), 112, X(3), 112) + line(150, Y(-3), 150, Y(3));
      for (const v of [-2, 2]) g += label(X(v), 127, v) + label(139, Y(v) + 4, v, "end");
      g += line(X(-3 * c), Y(-3 * s), X(3 * c), Y(3 * s), purple, 2);
      const scores = data.map(([x, y]) => c * x + s * y);
      data.forEach(([x, y], i) => {
        const u = X(scores[i] * c),
          v = Y(scores[i] * s);
        g += line(X(x), Y(y), u, v, amber, 2, true) + dot(X(x), Y(y), bg, 7, ink) + dot(u, v, purple);
      });
      const V = mean(scores.map((z) => z * z));
      const xx = (a) => 30 + a * 1.36,
        yy = (y) => 185 - 37 * y;
      let h = "";
      for (const v of [0, 1, 2, 3, 4]) h += line(xx(0), yy(v), xx(180), yy(v)) + label(19, yy(v) + 4, v);
      for (const a of [0, 45, 90, 135, 180]) h += label(xx(a), 205, a + "°");
      h += line(xx(angle), 24, xx(angle), 185, ink, 1, true);
      for (const sign of [1, -1]) {
        const color = sign === 1 ? purple : amber;
        h +=
          path(
            seq(181).map((a) => [xx(a), yy(2.5 + 1.5 * sign * Math.sin((a * Math.PI) / 90))]),
            color,
          ) + dot(xx(angle), yy(sign === 1 ? V : 5 - V), color, 5);
      }
      return pair(
        panel(tr("原始点与一维重建", "Points and reconstructions"), g, 226),
        panel(tr("保留的方差与重建误差", "Variance and reconstruction error"), h, 226),
        tr(
          "紫点是投影。橙色虚线越短，重建越准。",
          "Violet marks projections. Shorter orange segments mean less error.",
        ),
        [tr("保留方差", "Variance"), fmt(V, 2)],
        [tr("均方距离", "Mean squared distance"), fmt(5 - V, 2)],
        [tr("保留比例", "Retained"), pct(V / 5)],
      );
    },
  };
  // Choose a model on four validation bits. The cards are one possible run,
  // while the histogram integrates over all random draws of the candidates.
  function validationPanel(m, mode) {
    const sequences = [
      [6, 11, 0, 14, 3, 11, 1, 8, 10, 2, 14, 5, 3, 7, 10, 9],
      Array(16).fill(6),
      [6, 11, 0, 14, 3, 9, 1, 8, 10, 2, 15, 5, 4, 7, 13, 12],
    ];
    const cards=sequences[mode].slice(0,m).map(n=>n.toString(2).padStart(4,"0"));
    const hits=cards.map(s=>sum([...s].map((bit,i)=>+(bit==="1010"[i]))));
    const cdf=[1,5,11,15,16].map(n=>{
      if(mode===1) return n/16;
      if(mode===0) return (n/16)**m;
      if(n<m) return 0;
      return seq(m).reduce((v,i)=>v*((n-i)/(16-i)),1);
    });
    const masses=cdf.map((v,i)=>v-(cdf[i-1]||0));
    const expected=sum(masses.map((v,i)=>v*i))/4;
    return {cards,hits,masses,expected};
  }
  const b12a = {
    experiment:validationPanel,
    options: {
      ...step(tr("候选数","Cards"),1,16,1,1.52),
      stops:[1,4,8,16],
      choice:tr("抽法","Draw"),
      choices:[
        [tr("每次放回","With replacement"),0],
        [tr("照抄第一张","Copy the first"),1],
        [tr("不放回","Without replacement"),2],
      ],
    },
    draw(m, mode) {
      const {cards,hits,masses,expected}=validationPanel(m,mode);
      const rate=value=>Number(fmt(100*value,2))+"%";
      const best=hits.indexOf(Math.max(...hits));
      let board=label(150,16,tr("答案 1010 · 下方是答对题数","Key 1010 · hits under each card"));
      for(const j of seq(16)) {
        const x=6+(j%4)*73, y=25+45*Math.floor(j/4);
        board+=box(x,y,68,41,j===best?teal:j<m?purple:grid,j===best ? .2 : j<m ? .085 : .5);
        if(j===best) board+='<rect x="'+x+'" y="'+y+'" width="68" height="41" fill="none" stroke="'+teal+'" stroke-width="2" rx="3"/>';
        if(j===m-1) board+=line(x+11,y+2,x+57,y+2,amber,3);
        if(j<m) {
          for(const i of seq(4)) {
            const c=cards[j][i]==="1010"[i]?teal:ink;
            board+='<text x="'+(x+13+i*14)+'" y="'+(y+17)+'" text-anchor="middle" style="fill:'+c+';font-size:14px;font-weight:650;opacity:1">'+cards[j][i]+'</text>';
          }
          board+=label(x+34,y+34,hits[j]+" / 4");
        } else board+=label(x+34,y+25,"·");
      }
      const Y=v=>167-v*132;
      let bars=label(150,15,tr("重复抽取时，最高答对题数的分布","Distribution of the best score"));
      for(const h of [0,.5,1]) {
        bars+=line(36,Y(h),294,Y(h))+label(33,Y(h)+4,100*h+"%","end");
      }
      for(const [k,v] of masses.entries()) {
        const x=61+51*k;
        bars+=box(x-16,Y(v),32,132*v,k===4?teal:purple,.84)+
          label(x,Y(v)-6,v===0?"0":v<.001?"&lt;0.1%":rate(v))+label(x,184,k);
      }
      bars+=label(162,201,tr("最多答对几题","Number correct"));
      return pair(
        panel(tr("一次示例","One possible draw"),board,208),
        panel(tr("所有抽法","Across all draws"),bars,208),
        tr("橙线是刚加入的答卷。青框标出第一张达到最高分的答卷。","Orange marks the latest card. The teal outline marks the first card with the highest score."),
        [tr("本次最高","Run best"),hits[best]+" / 4"],
        [tr("满分概率","Perfect"),rate(masses[4])],
        [tr("平均最高分","Mean best"),rate(expected)],
        [tr("新题期望","Fresh mean"),"50%"]
      );
    },
  };
  // In each of the four AB patterns, exactly m of four stickers agree with the color.
  function twoQuestionTrees(depth, m) {
    const pieces = seq(16).map((id) => {
      const A = +(id >= 8),
        B = Math.floor(id / 4) % 2,
        y = A ^ B;
      return { id, A, B, C: id % 4 < m ? y : 1 - y, y };
    });
    function node(bits, rows) {
      const ones = sum(rows.map((r) => r.y)),
        zeros = rows.length - ones;
      return {
        bits,
        rows,
        zeros,
        ones,
        guess: +(ones > zeros),
        wrong: Math.min(zeros, ones),
        gini: (2 * zeros * ones) / rows.length ** 2,
      };
    }
    function tree(order) {
      // Keep a stable piece order from root to leaves. The next two children
      // together contain exactly the sequence in their parent.
      const code = (row) => [...order].reduce((v, key) => 2 * v + row[key], 0);
      let groups = [node("", pieces.slice().sort((a, b) => code(a) - code(b)))];
      const levels = [];
      for (let d = 0; d <= order.length; d++) {
        const wrong = sum(groups.map((g) => g.wrong)),
          gini = sum(groups.map((g) => g.rows.length * g.gini)) / pieces.length;
        levels.push({ groups, wrong, gini });
        // Deliberately permit a split with zero gain, but stop at purity.
        if (wrong === 0 || d === order.length) break;
        groups = groups.flatMap((g) =>
          [0, 1].flatMap((bit) => {
            const rows = g.rows.filter((r) => r[order[d]] === bit);
            return rows.length ? [node(g.bits + bit, rows)] : [];
          }),
        );
      }
      const selected = Math.min(depth, levels.length - 1);
      return { order, levels, selected, current: levels[selected] };
    }
    return { pieces, sticker: tree("CAB"), dots: tree("AB") };
  }

  const b14a = {
    options: {
      ...step(tr("深度", "Depth"), 0, 3, 1, 3),
      choice: tr("每组 C 猜中", "C matches per group"),
      choices: [3, 2, 1, 4].map((m) => [m + " / 4", m]),
    },
    experiment: twoQuestionTrees,
    draw(depth, m) {
      const { sticker, dots } = twoQuestionTrees(depth, m);
      function chart({ order, levels, selected, current }) {
        const title = [...order].join(" → ");
        let g = '<g style="font-size:16.5px;font-weight:500">';
        levels.forEach(({ groups }, d) => {
          const top = 4 + 64 * d,
            span = 300 / groups.length,
            active = selected === d;
          if (active) g += line(3, top - 1, 297, top - 1, amber, 3);
          groups.forEach((group, i) => {
            const x = span * (i + 0.5),
              tag = d === 0
                ? tr("全部 16 枚", "All 16")
                : (d < 3 ? order.slice(0, d) + "=" : "") + group.bits;
            // One node per path. Prefixes 00, 01, 10, 11 stay in that order.
            g +=
              box(i * span + 2, top + 1, span - 4, 45, active ? amber : ink, active ? 0.12 : 0.055) +
              label(x, top + 19, tag);
            const pitch = d === 3 ? 10.5 : 15,
              r = d === 3 ? 4.2 : 5.5;
            group.rows.forEach((piece, j) => {
              const u = x + (j - (group.rows.length - 1) / 2) * pitch,
                y = top + 32;
              g += piece.y ? box(u - r, y - r, 2 * r, 2 * r, teal) : dot(u, y, purple, r, "none");
              if (active && piece.y !== group.guess)
                g += line(u - 4.5, y + 10, u + 4.5, y + 10, "var(--a-red)", 3);
            });
            if (d + 1 < levels.length) {
              const color = d + 1 === selected ? amber : grid,
                left = x - span / 4,
                right = x + span / 4;
              g +=
                line(x, top + 46, x, top + 55, color, 1.8) +
                path(
                  [[left, top + 64], [left, top + 55], [right, top + 55], [right, top + 64]],
                  color,
                  1.8,
                );
            }
          });
        });
        if (levels.length < 4) {
          const y = levels.length * 32 + 112;
          g +=
            label(150, y, tr("每组只剩一种颜色", "One color per group")) +
            label(150, y + 24, tr("停在深度 ", "Stop at depth ") + (levels.length - 1));
        }
        // Identical zero-to-0.5 scale on both trees, including pure leaves.
        g +=
          label(6, 272, "G = " + fmt(current.gini), "start") +
          box(115, 259, 142, 13, ink, 0.08) +
          box(115, 259, 284 * current.gini, 13, amber) +
          label(296, 272, "0.5", "end") +
          "</g>";
        const counts = current.groups.map((row) =>
          (row.bits || tr("根", "root")) + " (" + row.zeros + ", " + row.ones + ")",
        );
        const description =
          title + tr("。深度 ", ". Depth ") + selected +
          tr("。路径及紫、青数量 ", ". Paths with violet and teal counts ") +
          counts.join(", ") + ". G = " + fmt(current.gini) +
          tr("。错 ", ". Errors ") + current.wrong;
        return panel(title, g, 282).replace('aria-label="' + title + '"', 'aria-label="' + description + '"');
      }
      let note;
      if (depth === 0) {
        note = tr(
          "只看橙线下这一排。8 紫 8 青，平票猜紫，红色短线标出猜错的 8 枚。",
          "Read the row under the orange line. With 8 of each color, ties go to violet. Red dashes mark 8 errors.",
        );
      } else if (m === 4) {
        note = tr(
          "星贴和颜色完全一致，问 C 就能停。另一棵树要问完 A 和 B 才能全对。",
          "The sticker matches every color. C alone suffices. The other tree needs both A and B.",
        );
      } else if (depth === 3) {
        note = tr(
          "先问 C 的树终于也看到了 A 和 B。另一棵树在深度 2 就已分清颜色。",
          "The C tree finally sees both A and B. The other tree had pure groups at depth 2.",
        );
      } else if (depth === 2) {
        note = tr(
          "看 CA=00 这一组。只知道左格没点，右格仍有两种可能。问完 A 和 B 就没有这种歧义了。",
          "In CA=00 the left space is empty, but the right could still hold a dot or be blank. Asking A and B resolves this.",
        );
      } else if (m === 2) {
        note = tr(
          "只问一次，三个特征都让两种颜色各占一半。还有一次机会，你想先问哪个？",
          "All three first questions leave colors evenly mixed. Which would you choose if you had one more question?",
        );
      } else if (m === 1) {
        note = tr(
          "看 C=1 的一组。多数是紫棋，树会反着猜。有星猜紫，无星猜青。",
          "Most pieces with C=1 are violet. The tree learns to reverse the sticker. A star predicts violet, no star predicts teal.",
        );
      } else {
        note = tr(
          "问 C 后，一边 6 紫 2 青，另一边 2 紫 6 青。问 A 后两边都平票。第二问能翻盘吗？",
          "C gives 6 violet and 2 teal on one side, the reverse on the other. A leaves two ties. Can a second question flip the lead?",
        );
      }
      return pair(
        chart(sticker),
        chart(dots),
        note,
        [tr("先问 C · 误分", "C first · errors"), sticker.current.wrong + " / 16"],
        [tr("先问 A · 误分", "A first · errors"), dots.current.wrong + " / 16"],
      );
    },
  };
  // Two equally likely dyes. Only the short-axis points have color labels.
  function colorReading(angle, radius) {
    const a = (angle - 45) * Math.PI / 180;
    const offset = Math.SQRT2 * Math.sin(a);
    const d = Math.abs(offset - radius) < 1e-12 ? radius : offset;
    const variance = 4 - 1.5 * d * d;
    const overlap = 2 * Math.max(0, radius - d);
    const error = radius > 0 ? overlap / (4 * radius) : Number(d === 0) / 2;
    return { d, variance, overlap, accuracy: 1 - error };
  }
  const b18a = {
    experiment: colorReading,
    options: {
      ...slide("θ", 45, 135, 45, 1, 10, [45, 46, 75, 90, 135]),
      display: x => x + "°",
      choice: tr("读数误差上限", "Noise radius"),
      choices: [["1", 1], ["0", 0], ["2", 2]],
    },
    draw(angle, radius = 1) {
      const { d, variance, overlap, accuracy } = colorReading(angle, radius);
      const t = angle * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      const X = v => 150 + v * 31, Y = v => 111 - v * 31;
      const red = "var(--a-red)", blue = "color-mix(in srgb, var(--a-line) 30%, #288aff)";
      const square = (x,y,color) => box(x-5,y-5,10,10,color);
      let g = line(X(-3),Y(0),X(3),Y(0)) + line(X(0),Y(-3),X(0),Y(3));
      g += line(X(-3*c),Y(-3*s),X(3*c),Y(3*s),teal,2.5);
      for (const n of [-2, 2]) g += dot(X(n),Y(n),bg,6,ink);
      const rows = [
        [1, "R", red, 65],
        [-1, "B", blue, 131]
      ];
      const Z = v => 150 + 37 * v;
      let h = line(Z(0),26,Z(0),158,ink,1.3,true);
      if (overlap > 0) {
        h += box(Z(-overlap/2),32,37*overlap,122,ink,.09);
        for (const sign of [-1,1])
          h += line(Z(sign*overlap/2),34,Z(sign*overlap/2),154,ink,1,true);
      }
      for (const [sign, name, color, y] of rows) {
        const x0 = X(-sign), y0 = Y(sign), z = sign * d;
        const x1 = X(z*c), y1 = Y(z*s);
        g += line(x0,y0,x1,y1,color,2,true);
        g += sign > 0 ? dot(x0,y0,color,6) : square(x0,y0,color);
        g += label(x0-sign*20,y0+5,name);
        if (d > 0) g += dot(x1,y1,color,Math.min(5,1+d*27));
        h += label(18,y-21,name,"start") + label(282,y-21,fmt(z,3),"end");
        h += line(Z(-3.5),y,Z(3.5),y);
        if (radius > 0) {
          h += box(Z(z-radius),y-9,74*radius,18,color,.28);
          for (const a of [z-radius,z+radius]) h += line(Z(a),y-10,Z(a),y+10,color,2);
          const edge = z-sign*radius;
          if (overlap > 0) h += box(Z(Math.min(0,edge)),y-9,37*overlap/2,18,color,.65);
        }
        h += sign > 0 ? dot(Z(z),y,color,6) : square(Z(z),y,color);
      }
      if (d === 0) g += dot(X(0),Y(0),teal,6);
      if (angle <= 51) {
      // A one-degree turn initially moves both marks by less than a pixel.
      const u = 251, v = 111;
      g += dot(150,111,"none",9,ink) + line(159,111,u-43,v,ink,1,true);
      g += dot(u,v,bg,43,grid) + line(u-42*c,v+42*s,u+42*c,v-42*s,teal,2);
      if (d === 0) g += dot(u,v,teal,5);
      else for (const [sign,_,color] of rows)
        g += dot(u+248*d*c*sign,v-248*d*s*sign,color,5);
      g += label(u,172,"×8");
    }
    g += label(150,219,tr("保留方差 ","Retained ")+pct(variance/5));
      for (let k=-3; k<=3; k++) h += label(Z(k),177,k);
      h += label(150,208,tr("重叠长度 ","Overlap length ")+fmt(overlap,3));
      const note = d===0 ? tr(
        "两种颜色的读数完全相同或同分布。只看读数，最好的办法也只能猜对一半。",
        "The two colors give identical readings or identical distributions. The best accuracy is half."
      ) : radius===0 ? tr(
      "读数没有误差。红点在正半轴，蓝点在负半轴，哪怕离零非常近也能分开。",
      "With exact readings, red is positive and blue negative. The sign suffices however small the gap."
    ) : overlap > 0 ? tr(
        "虚线 0 左边猜 B，右边猜 R。每条色带加深的一段落在了错误的一侧。",
        "Guess B left of zero and R to the right. The more saturated segment falls on the wrong side."
      ) : tr(
        "读数按正负就能分开。即便两个区间刚好相接，连续抽样恰好读到交点的概率也是零。",
        "The sign separates the colors. Even when the intervals touch, a continuous draw hits that single point with probability zero."
      );
      return pair(
        panel(tr("同一组点，转动投影轴","Turn the projection axis"), g, 235),
        panel(tr("两种颜色可能读到的数","Possible readings"), h, 235),
        note,
        [tr("离原点 d","Offset d"), fmt(d,3)],
        [tr("误差上限","Noise radius"), radius],
        [tr("最高正确率","Best accuracy"), pct(accuracy)],
      );
    },
  };
  const b16a = (() => {
    function experiment(t, mode) {
      const raw = [[0, 0], [0, 2 * t], [6, 0], [6, 2 * t]];
      const avg = [0, 1].map((k) => mean(raw.map((p) => p[k])));
      const sd = avg.map((m, k) => Math.sqrt(mean(raw.map((p) => (p[k] - m) ** 2))));
      const data = raw.map(([x, y]) => {
        if (mode === 1) return [x, y / t];
        if (mode === 2) return [(x - avg[0]) / sd[0], (y - avg[1]) / sd[1]];
        return [x, y];
      });
      const w = data[2][0] - data[0][0],
        h = data[1][1] - data[0][1];
      // Three pairs containing A, then each possible singleton. Complementing
      // both groups would only exchange their names.
      const rows = [3, 5, 9, 1, 2, 4, 8].map((mask) => {
        const side = seq(4).map((i) => mask & (1 << i) ? 0 : 1);
        const groups = [0, 1].map((j) => seq(4).filter((i) => side[i] === j));
        const id = groups.map((group) => group.map((i) => "ABCD"[i]).join("")).join("/");
        const centers = groups.map((group) => [0, 1].map((k) => mean(group.map((i) => data[i][k]))));
        const costs = data.map(([x, y], i) => {
          const [a, b] = centers[side[i]];
          return (x - a) ** 2 + (y - b) ** 2;
        });
        return { id, side, centers, costs, sse: sum(costs) };
      });
      const lowest = Math.min(...rows.map((v) => v.sse));
      const winners = rows.filter((v) => Math.abs(lowest - v.sse) < 1e-9);
      return { raw, data, w, h, rows, lowest, winners };
    }

    return {
      experiment,
      options: {
        ...step("t", 1, 5, 1, 2.6),
        choice: tr("距离计算", "Distance"),
        choices: [
          [tr("直接用新数值", "Raw numbers"), 0],
          [tr("换回分钟", "Restore minutes"), 1],
          [tr("按列标准化", "Standardize"), 2],
        ],
      },
      draw(t, mode) {
        const { data, w, h, rows, lowest, winners } = experiment(t, mode);
        const chosen = winners[0], tie = winners.length === 2;
        // One scale on both axes. Fit the same horizontal span in all modes.
        const scale = 120 / w;
        const X = (x) => 107 + scale * (x - data[0][0]);
        const Y = (y) => 116 - scale * (y - (data[0][1] + h / 2));
        const bottom = Y(data[0][1]), top = Y(data[1][1]);
        const colors = [purple, teal];
        const font = '<g style="font-size:16.5px;font-weight:500">';
        let map = font;
        // A square grid makes the unit change visible without changing the data labels.
        for (let x = 107; x <= 227; x += scale) map += line(x, top, x, bottom);
        for (let y = top; y <= bottom; y += scale) map += line(107, y, 227, y);
        map +=
          line(62, top, 62, bottom, ink, 1.3) +
          line(57, top, 67, top, ink, 1.3) +
          line(57, bottom, 67, bottom, ink, 1.3) +
          label(51, 122, "h=" + h, "end") +
          line(107, 237, 227, 237, ink, 1.3) +
          line(107, 232, 107, 242, ink, 1.3) +
          line(227, 232, 227, 242, ink, 1.3) +
          label(167, 263, "w=" + w);
        map += chosen.side[1] === 0
          ? line(167, top - 10, 167, bottom + 10, ink, 1.8, true)
          : line(96, 116, 238, 116, ink, 1.8, true);
        data.forEach(([a, b], i) => {
          const j = chosen.side[i], c = colors[j],
            [u, v] = chosen.centers[j],
            x = X(a), y = Y(b);
          map += line(x, y, X(u), Y(v), c, 3.2) +
            (j ? box(x - 5.5, y - 5.5, 11, 11, c) : dot(x, y, c, 6.5)) +
            label(x + (i < 2 ? -22 : 22), y + 5, "ABCD"[i]);
        });
        chosen.centers.forEach(([a, b], j) => { map += dot(X(a), Y(b), bg, 8, colors[j]); });
        map += "</g>";

        // The only non-integer costs possible on this slider are exact thirds.
        const exact = (v) => {
          const n = Math.round(v * 3);
          return n % 3 === 0 ? String(n / 3) : n + "/3";
        };
        const limit = mode === 2 ? 8 : 136;
        let costs = font;
        rows.forEach((row, i) => {
          const y = 22 + 33 * i, best = winners.includes(row);
          if (best) costs += box(2, y - 15, 296, 29, amber, 0.1) + line(4, y - 12, 4, y + 11, amber, 3);
          costs +=
            label(42, y + 5, row.id) +
            box(84, y - 7, 136, 14, ink, 0.07) +
            box(84, y - 7, 136 * row.sse / limit, 14, best ? amber : purple) +
            label(295, y + 5, exact(row.sse), "end");
        });
        costs += line(84, 240, 220, 240, ink, 1.3) +
          label(42, 263, "SSE") + label(84, 263, "0") + label(220, 263, limit) + "</g>";

        const caption = mode === 1
          ? tr("纵坐标先除以 t 再求距离，左右分一直最省。", "Divide the second coordinate by t first. Left and right always win.")
          : tie
            ? tr("两行橙色并列最优。图中只画了其中的左右分。", "Two orange rows tie. The diagram shows the left and right split.")
            : h < w
              ? tr("竖边短。让上下两点留在一起，按左右分。", "The shorter sides are vertical. Keep each vertical pair together.")
              : tr("横边短。让左右两点留在一起，按上下分。", "The shorter sides are horizontal. Keep each horizontal pair together.");
        const alt = (title, drawing, text) => panel(title, drawing, 272).replace(
          'aria-label="' + title + '"', 'aria-label="' + title + ". " + text + '"',
        );
        const results = rows.map((r) => r.id + " " + exact(r.sse)).join(", ");
        return pair(
          alt(tr("最优分组 · ", "Best split · ") + chosen.id, map, "w=" + w + ", h=" + h),
          alt(tr("七种分组的代价", "All seven costs"), costs, "SSE " + results),
          caption,
          [tr("输入高度", "Input h"), 2 * t],
          [tr("计算高度", "Used h"), h],
          [tr("最小 SSE", "Min SSE"), lowest],
        );
      },
    };
  })();
  const b11a = (() => {
    // A threshold takes the whole score group at once, even if it contains a tie.
    function experiment(k, mode=0) {
      const ranks = [[1,5],[2,3],[2,4],[2,4]][mode];
      let pos=0, neg=0;
      const photos=seq(6).map(i=>{
        const cat=ranks.includes(i+1);
        const score=mode===3 && i===2 ? 8 : 9-i;
        return {cat,score,selected:score>=10-k,id:cat?"C"+(++pos):"N"+(++neg)};
      });
      const cats=photos.filter(p=>p.cat), rest=photos.filter(p=>!p.cat);
      const pairs=cats.map(c=>rest.map(n=>c.score===n.score ? .5 : Number(c.score>n.score)));
      const steps=[];
      let hit=0,count=0,ap=0;
      for(let i=1;i<=6;i++){
        const added=photos.filter(p=>p.score===10-i);
        const gain=added.filter(p=>p.cat).length;
        hit+=gain;
        count+=added.length;
        const precision=hit/count;
        const piece=gain/2*precision;
        ap+=piece;
        steps.push({i,hit,count,gain,precision,piece,added});
      }
      const now=steps[k-1];
      const wins=sum(pairs.flat());
      const auc=wins/8, accrued=sum(steps.slice(0,k).map(s=>s.piece));
      return {photos,rest,pairs,steps,now,wins,auc,ap,accrued};
    }
    return {
      experiment,
      options:{
        ...step(tr("门槛","Cutoff"),1,6,1,2.1),
        display:k=>fmt((10-k)/10,1),
        choice:tr("排序","Order"),
        choices:[["A",0],["B",1],["C",2],[tr("D · 同分","D · tie"),3]],
        stops:[1,2,3,4,5,6]
      },
      draw(k,mode) {
        const {photos,rest,pairs,steps,now,accrued}=experiment(k,mode);
        const w=48;
        let g="";
        photos.forEach(({cat,score,id,selected},i)=>{
          const x=30+w*i, color=cat?teal:purple;
          g+=box(x-21,2,42,66,color,selected ? .17:.045);
          if(selected)g+=line(x-20,68,x+20,68,color,3);
          if(cat) {
            g+=`<path d="M${x-12} 12l7 4h10l7-4v13q-12 10-24 0Z" fill="${color}"/>`;
            for(const a of [-4,4]) g+=dot(x+a,22,bg,1.4,bg);
          } else {
            g+=box(x-11,13,22,16,color,.75)+dot(x+4,18,bg,1.6,bg)
              +path([[x-10,27],[x-4,21],[x,25],[x+4,22],[x+10,27]],bg,1.7);
          }
          g+=label(x,45,id)+label(x,60,fmt(score/10,1));
        });
        g+=label(150,87,tr("按无猫照逐列计分","One column per non-cat photo"));
        rest.forEach(({id,selected},j)=>{
          const x=75+j*60;
          g+=label(x,109,id);
          for(let row=0;row<2;row++){
            const y=130+row*33, v=pairs[row][j];
            const color=v===1?teal:v===0?amber:purple;
            g+=box(x-24,y-14,48,28,selected?color:grid,selected ? .21:.65);
            g+=label(x,y+5,selected?(v===.5?"½":v):"·");
          }
        });
        const scored=sum(pairs.flatMap(row=>row.filter((_,j)=>rest[j].selected)));
        g+=label(25,135,"C1")+label(25,168,"C2");
        g+=label(150,204,tr("已计 ","Scored ")+scored+" / 8");
        const X=r=>44+236*r, Y=p=>157-129*p;
        let h=label(43,15,tr("精确率","Precision"),"start");
        for(const q of [0,.5,1]) {
          h+=line(X(0),Y(q),X(1),Y(q))+label(X(0)-8,Y(q)+4,q,"end");
          h+=line(X(q),Y(0),X(q),Y(1))+label(X(q),176,q);
        }
        const prev=[];
        for(const step of steps.slice(0,k)){
          const x=X(step.hit/2),y=Y(step.precision);
          if(step.gain){
            const x0=X((step.hit-step.gain)/2);
            h+=box(x0,y,x-x0,157-y,teal,.24)+line(x0,y,x,y,teal,3);
            h+=label((x+x0)/2,(y+157)/2+4,fmt(step.piece,3));
          }
          prev.push([x,y]);
        }
        for (const [x,y] of prev.slice(0,-1))h+=dot(x,y,purple,3.3);
        h+=dot(X(now.hit/2),Y(now.precision),amber,5.5);
        h+=label(150,199,tr("召回率","Recall"));
        const desc=now.added.length>0
          ?tr("新选入 ","Added ")+now.added.map(p=>p.id).join(" + ")+tr("。精确率 ",". Precision ")+now.hit+"/"+now.count+tr("，本步 AP 增加 ",", AP gains ")+fmt(now.piece,3)+tr("。",".")
          :tr("0.7 这一档没有新照片。0.8 时两张同分照片已经一起入选。","No new photo at 0.7. Both tied photos entered together at 0.8.");
        const subtotal=key=>k===6 ? key : key+tr(" 小计"," so far");
        return pair(
          panel(tr("猫照赢了几对？","How many pairs do the cats win?"),g,217),
          panel(tr("新找到猫照才加面积","Area grows with recall"),h,217),
          desc,
          [tr("已入选","Selected"),now.count+" / 6"],
          [subtotal("AUC"),fmt(scored/8,4)],
          [subtotal("AP"),fmt(accrued,4)],
        );
      }
    };
  })();
  return { b11, b11a, b12, b12a, b13, b13a, b14, b14a, b15, b15a, b16, b16a, b17, b17a, b18, b18a };
}
if (typeof module !== "undefined") module.exports = classicalLabs;
