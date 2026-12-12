// Tiny, deterministic datasets tie the pictures to the worked examples.
function introLabs({ tr: t, fmt: f }, model = EasyAI) {
  const V = "var(--a-line)",
    O = "var(--a-tan)",
    T = "var(--a-teal)",
    R = "var(--a-red)",
    G = "var(--a-grid)",
    K = "currentColor",
    B = "var(--md-default-bg-color)";
  const range = (n) => Array.from({ length: n }, (_, i) => i),
    sum = (a) => a.reduce((s, x) => s + x, 0);
  const svg = (w, h, label, body) =>
    `<svg role="img" aria-label="${label}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const line = (x, y, u, v, c = G, s = 1, d = "none") =>
    `<line x1="${x}" x2="${u}" y1="${y}" y2="${v}" stroke="${c}" stroke-width="${s}" stroke-dasharray="${d}"/>`;
  const dot = (x, y, c = V, r = 5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${B}" stroke-width="1.5"/>`;
  const rect = (x, y, w, h, c, r = 2, opacity = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" opacity="${opacity}"/>`;
  const txt = (x, y, label, at = "middle", c = K, bold = false) =>
    `<text x="${x}" y="${y}" text-anchor="${at}" style="fill:${c};opacity:1;font-weight:${bold ? 700 : 400}">${label}</text>`;
  const poly = (pts, c, s = 2.3) =>
    `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${s}" stroke-linejoin="round"/>`;
  const stats = (...pairs) =>
    '<div class="readings">' + pairs.map(([l, n]) => `<div>${l}<b>${n}</b></div>`).join("") + "</div>";
  const note = (s) => `<div class="step-note">${s}</div>`;
  const taskValues = [2, 3, 2, 5, 7, 8, 4, 3, 6, 9];
  const b01 = {
    options: {
      label: "t",
      min: 3,
      max: 9,
      initial: 4,
      step: 1,
      seconds: 2,
      choice: t("任务", "Task"),
      choices: [
        [t("回归", "Regression"), 0],
        [t("分类", "Classification"), 1],
        [t("聚类", "Clustering"), 2],
        [t("决策", "Decision"), 3],
      ],
    },
    draw(k, mode, w) {
      const X = (i) => 25 + ((w - 48) * (i - 1)) / 9,
        Y = (y) => 209 - 17 * y;
      const xs = taskValues.slice(k - 3, k),
        last = xs[2],
        next = taskValues[k],
        cut = X(k + 0.5);
      const p = Number(last >= 6),
        actual = Number(next >= 6);
      let g =
        rect(X(k - 2) - 10, 36, cut - X(k - 2) + 10, 173, V, 3, 0.09) +
        rect(cut, 36, w - cut - 5, 173, O, 3, 0.05);
      for (const v of [0, 3, 6, 9]) g += line(20, Y(v), w - 10, Y(v)) + txt(13, Y(v) + 4, v, "end");
      g +=
        line(cut, 35, cut, 213, O, 1.6, "4 3") +
        txt(18, 21, t("紫色 · 最近三轮", "Last three rounds"), "start", V, true) +
        txt(w - 13, 21, t("橙色 · 下一轮", "Next round"), "end", O, true);
      if (mode === 1 || mode === 3) g += line(20, Y(6), w - 10, Y(6), T, 1.7, "5 3");
      g += poly(
        taskValues.slice(0, k).map((v, i) => [X(i + 1), Y(v)]),
        V
      );
      taskValues.forEach((v, i) => {
        g +=
          txt(X(i + 1), 227, i + 1) +
          dot(X(i + 1), Y(v), i === k ? O : i >= k - 3 && i < k ? V : "var(--a-faint)", i === k ? 6 : 4.5);
        if (i >= k - 3 && i <= k) g += txt(X(i + 1), Y(v) - 11, v, "middle", i === k ? O : V, true);
      });
      const mean = sum(xs) / 3,
        group = mean > 5 ? t("高", "High") : t("低", "Low");
      const results = [
        [
          t("预测值", "Prediction"),
          last,
          t("实际值", "Actual"),
          next,
          t("沿用本轮雨量。绝对误差", "Repeat this round’s rainfall. Absolute error") +
            " = " +
            Math.abs(next - last),
        ],
        [
          t("预测类别", "Predicted"),
          p,
          t("实际类别", "Actual"),
          actual,
          t("青色虚线是游戏分界线。雨量达到 6 就算大雨。", "The game counts 6 or more as heavy rain."),
        ],
        [
          t("窗口均值", "Mean"),
          f(mean, 2),
          t("最近的簇", "Cluster"),
          group,
          t(
            "比较均值到两个中心的距离，相等时归低组。",
            "Distance to each center. Ties go to the low group."
          ) +
            "　3 → " +
            f(Math.abs(mean - 3), 2) +
            "　7 → " +
            f(Math.abs(mean - 7), 2),
        ],
        [
          t("行动", "Action"),
          p ? t("收衣服", "Bring inside") : t("等待", "Wait"),
          t("事后代价", "Cost"),
          p ? 1 : actual * 5,
          t(
            "收衣服扣 1 分，等待遇到大雨扣 5 分，小雨不扣分。",
            "Bringing clothes inside costs 1 point. Waiting costs 5 in heavy rain, 0 otherwise."
          ),
        ],
      ][mode];
      return (
        svg(
          w,
          237,
          t("最近三轮雨量和下一轮结果", "Rainfall in the last three rounds and the next outcome"),
          g
        ) +
        stats(["X", "[" + xs.join(", ") + "]"], results.slice(0, 2), results.slice(2, 4)) +
        note(results[4])
      );
    },
  };
  const b01a = {
    options: {
      label: t("大雨概率", "Rain chance"), min: 0, max: 100, initial: 30, step: 1,
      speed: 12, stops: [10, 20, 30, 50], display: (x) => x + "%",
      choice: t("淋湿扣分", "Wet cost"), choices: [["5", 5], ["2", 2], ["10", 10]],
    },
    draw(percent, cost, w) {
      // Compare in units of one hundredth of a point so the tie is exact.
      const wait = percent * cost;
      const cutoff = 100 / cost;
      const action = wait < 100 ? t("等待", "Wait") : wait === 100 ? t("平手", "Tie") : t("收衣服", "Bring in");
      const X = (p) => 29 + (w - 58) * p / 100;
      const Y = (loss) => 210 - 154 * loss / cost;
      let g = txt(14, 19, t("平均扣分", "Mean cost"), "start", K, true)
        + txt(w-13, 19, t("交点 ", "Tie at ") + cutoff + "%", "end", K, true);
      for (const i of [0, 1, cost]) g += line(25,Y(i),w-20,Y(i)) + txt(21,Y(i)+4,i,"end");
      for (const i of [0, 25, 50, 75, 100]) g += txt(X(i),229,i + "%");
      g += line(X(cutoff),Y(1),X(cutoff),210,K,1,"2 3")
        + line(X(0),Y(1),X(100),Y(1),V,2.5)
        + line(X(0),Y(0),X(100),Y(cost),T,2.5,"6 3")
        + dot(X(cutoff),Y(1),K,4)
        + line(X(percent),38,X(percent),210,O,1.6)
        + dot(X(percent),Y(1),V,6)
        + dot(X(percent),Y(wait/100),T,wait===100?3.4:6);
      const summary = t("平均扣分较少的选择", "Lower expected cost") + " · " + action;
      return svg(w,242,t("实线收衣服，虚线等待。", "Solid for bringing in, dashed for waiting. ") + summary,g)
        + stats([t("收衣服", "Bring in"), "1.00"], [t("等待", "Wait"), f(wait/100,2)],
            [t("选择", "Choice"), action])
        + note(t("等待", "Wait") + " · " + percent + "% × " + cost + " = " + f(wait/100,2)
          + (wait===100?" = ":wait<100?" &lt; ":" &gt; ") + "1");
    },
  };
  function matrix(w, rows, blocks, indices) {
    const pad = 14,
      gap = 24,
      cell = Math.min(56, (w - pad * 2 - gap * (blocks.length - 1)) / sum(blocks.map((a) => a[1][0].length)));
    const width = cell * sum(blocks.map((a) => a[1][0].length)) + gap * (blocks.length - 1);
    let x = (w - width) / 2,
      out = "";
    blocks.forEach(([label, mat, c, op], i) => {
      const cx = x + (mat[0].length * cell) / 2;
      out += txt(cx, 19, label, "middle", c, true);
      const y = 36 + (rows - mat.length) * 21;
      mat.forEach((r, j) =>
        r.forEach((n, k) => {
          const a = x + k * cell,
            b = y + j * 42,
            selected = indices[i](j, k);
          out +=
            rect(a + 1, b + 1, cell - 2, 39, c, 4, selected ? 0.25 : 0.05) +
            txt(a + cell / 2, b + 25, n, "middle", selected ? c : K, selected);
          if (selected) out += rect(a + 2, b + 37, cell - 4, 3, c);
        })
      );
      x += mat[0].length * cell + gap;
      if (op) out += txt(x - gap / 2, 41 + rows * 21, op);
    });
    return svg(w, 44 + rows * 42, blocks.map(([l]) => l).join(" "), out);
  }
  const b02 = {
    options: {
      label: t("格", "Cell"),
      min: 1,
      max: 6,
      step: 1,
      initial: 1,
      seconds: 1.3,
      choice: t("偏移量", "Offsets"),
      choices: [
        [t("每列 · (3,)", "Column · (3,)"), 0],
        [t("每行 · (2,1)", "Row · (2,1)"), 1],
      ],
    },
    draw(n, byRow, w) {
      const a = [
          [1, 2, 3],
          [4, 5, 6],
        ],
        b = byRow ? [[10], [20]] : [[10, 20, 30]];
      const i = Math.floor((n - 1) / 3),
        j = (n - 1) % 3;
      const d = (r, k) => (byRow ? b[r][0] : b[0][k]),
        c = a.map((row, r) => row.map((x, k) => x + d(r, k)));
      const focus = (r, k) => r === i && k === j;
      return (
        matrix(
          w,
          2,
          [
            ["X", a, V, "+"],
            ["b", b, O, "="],
            ["Y", c, T],
          ],
          [focus, (r, k) => (byRow ? i === r : j === k), focus]
        ) +
        note(
          `Y[${i}, ${j}] = X[${i}, ${j}] + b[${byRow ? i + ", 0" : j}] = <b>${a[i][j]} + ${d(i, j)} = ${c[i][j]}</b>`
        ) +
        stats(
          [t("输入形状", "Input"), "(2, 3)"],
          [t("补齐后", "Aligned"), byRow ? "(2, 1)" : "(1, 3)"],
          [t("输出形状", "Output"), "(2, 3)"]
        )
      );
    },
  };
  // The same 3x1 predictions paired by row or inadvertently crossed with a flat target.
  function pairing(percent, mode) {
    const original = mode===2 ? [1] : [1,3,8];
    const y = mode===1 ? [3,8,1] : original;
    const predictions = original.map(v=>v+(4-v)*percent/100);
    const cells = predictions.map(v=>y.map(label=>(v-label)**2));
    const n=y.length;
    const paired = sum(cells.map((row,i)=>row[i]))/n;
    const crossed = sum(cells.map(sum))/(n*n);
    return {y,predictions,cells,n,paired,crossed};
  }
  const b02a = {
    options: {
      label: t("移向 4","Toward 4"), min:0, max:100, step:5, initial:0,
      display:x=>x+"%", speed:14, stops:[0,25,50,100],
      choice:t("标签","Targets"),
      choices:[
        [t("依次对齐","In order"),0],
        [t("轮换一次","Rotated"),1],
        [t("只看 A","A only"),2],
      ],
    },
    pairing,
    draw(percent, mode, w) {
      const {y,predictions,cells,n,paired,crossed}=pairing(percent,mode);
      const value = v=>f(v,2).replace(/\.00$/,"");
      const compact = w<420;
      const s = Math.min((w-78)/n,94);
      const left = (w+65-n*s)/2;
      const col = i=>left+(i+0.5)*s;
      let g=txt(7,18,t("平方差","Squared error"),"start",K,true)
        +txt(w-6,18,"("+n+", 1) − ("+n+",)","end",K,true)
        +txt(left-9,45,t("预测 ↓","Pred. ↓"),"end",V,true);
      y.forEach((label,j)=>{
        const tag=(mode===1 ? "BCA" : "ABC")[j];
        g+=txt(col(j),45,tag+" · "+label,"middle",K,true);
      });
      cells.forEach((row,i)=>{
        const y0=53+i*36;
        g+=txt(left-9,y0+21,"ABC"[i]+" · "+value(predictions[i]),"end",V,true);
        row.forEach((d,j)=>{
          const c=i===j?T:O;
          const x=col(j)-s/2;
          g+=rect(x+2,y0,s-4,32,c,4,0.08+0.22*d/49)
            +txt(col(j),y0+21,value(d),"middle",c,true);
          if (i===j) g+=line(x+7,y0+30,x+s-7,y0+30,c,2.4);
        });
      });
      const top=53+36*n;
      const mid=compact ? 0.52*w : 0.55*w;
      g+=line(10,top+25,31,top+25,T,3)
        +txt(36,top+29,t("对角线","Diagonal"),"start",T,true)
        +line(mid,top+25,mid+21,top+25,O,3,"5 3")
        +txt(mid+26,top+29,t("整张表","All cells"),"start",O,true);
      const scale=mode===2 ? 9 : 27, X=i=>35+(w-52)*i/100, Y=v=>top+151-98*v/scale;
      for (const v of [0,scale/2,scale]) {
        g+=line(35,Y(v),w-17,Y(v))+txt(27,Y(v)+4,v,"end");
      }
      const path=range(51).map(i=>pairing(2*i,mode));
      for (const i of [0,50,100]) g+=txt(X(i),top+170,i+"%");
      g+=poly(path.map((v,i)=>[X(i*2),Y(v.paired)]),T,2.8);
      g+=poly(path.map((v,i)=>[X(i*2),Y(v.crossed)]),O,2.8).replace("<polyline ",'<polyline stroke-dasharray="5 4" ');
      const x=X(percent);
      g+=line(x,Y(0),x,Y(scale),V,1.3,"3 3")
        +rect(x-5.5,Y(crossed)-5.5,11,11,O,1.5)
        +dot(x,Y(paired),T,4.8);
      const message = mode===2 ?
        t("只有一人，整表只有一格。两条曲线完全重合。","One player means one cell. The two curves coincide.") :
        mode===1 ?
        t("标题 B、C、A 换了位置。整表里还是同一批数，但下划线上的数可能变了。","The headings moved to B, C, A. All the same numbers remain, but the diagonal can change.") :
        t("实线只平均三格。虚线把另外六格也算进来，预测越接近 4，它越低。","The solid line averages three cells. The dashed line adds six more and falls as the predictions move toward 4.");
      return svg(w,top+182,t("按人配对和广播到整张表，两种均方误差随预测值改变","Paired and broadcast squared errors as predictions move toward four"),g)
        +stats([t("对角线","Diagonal"),f(paired,3)],[t("整张表","All cells"),f(crossed,3)],
          [t("格数比","Cells"),n+" / "+n*n])+note(message);
    },
  };
  const b03 = {
    options: {
      label: t("测试值", "Test x"),
      min: 8,
      max: 20,
      step: 1,
      initial: 8,
      speed: 2.2,
      stops: [8, 12, 20],
    },
    draw(x, _, w) {
      const a = [2, 4, 6],
        b = [...a, x],
        X = (v) => 22 + ((w - 44) * v) / 22;
      function scale(data) {
        const mu = sum(data) / data.length;
        const sd = Math.sqrt(sum(data.map((v) => (v - mu) ** 2)) / data.length);
        return { mu, sd, z: (4 - mu)/sd };
      }
      const train = scale(a), joint = scale(b);
      const track = ({ mu, sd, z }, y, label, c) => {
        return (
          txt(16, y - 36, label, "start", c, true) +
          txt(16, y + 45, "σ = " + f(sd, 3), "start", c) +
          txt(w - 16, y - 36, "μ = " + f(mu, 2), "end", c, true) +
          rect(X(mu - sd), y - 12, 2 * (X(sd) - X(0)), 24, c, 3, 0.13) +
          line(X(0), y, X(22), y, K) +
          a.map((v) => dot(X(v), y, V, 5) + txt(X(v), y + 24, v)).join("") +
          dot(X(x), y, O, 6) +
          txt(X(x), y + 24, x, "middle", O, true) +
          line(X(mu), y - 21, X(mu), y + 10, c, 2.5) +
          txt(w - 16, y + 45, "z(4) = " + f(z, 3), "end", c, true)
        );
      };
      return (
        svg(
          w,
          235,
          t("测试值对训练均值的影响。只用训练集时 z(4) 为零。合并时为 ",
            "Training alone gives z(4) = 0. With test data it becomes ") + f(joint.z, 3),
          track(train, 56, t("只用训练集", "Train only"), T) +
            line(12, 116, w - 12, 116) +
            track(joint, 175, t("提前看了测试集", "Train + test"), R)
        ) +
        note(
          t(
            "橙点是测试值。竖线表示均值，色带向两侧各延伸一个标准差。",
            "Orange is the held-out value. The band extends one standard deviation on either side of the mean."
          )
        )
      );
    },
  };
  const b04 = {
    options: { label: t("输出", "Output"), min: 1, max: 4, step: 1, initial: 1, seconds: 1.6 },
    draw(n, _, w) {
      const i = Math.floor((n - 1) / 2),
        j = (n - 1) % 2;
      const a = [
          [2, 1],
          [1, 3],
        ],
        b = [
          [1, 2],
          [4, 0],
        ],
        c = a.map((row) => [0, 1].map((k) => row[0] * b[0][k] + row[1] * b[1][k]));
      return (
        matrix(
          w,
          2,
          [
            ["X", a, V, "×"],
            ["W", b, O, "="],
            ["Y", c, T],
          ],
          [(r, k) => r === i, (r, k) => k === j, (r, k) => r === i && k === j]
        ) + note(`Y[${i}, ${j}] = ${a[i][0]} × ${b[0][j]} + ${a[i][1]} × ${b[1][j]} = <b>${c[i][j]}</b>`)
      );
    },
  };

  const b05 = {
    options: {
      label: t("猫照占比", "Cats"),
      min: 1,
      max: 50,
      initial: 10,
      step: 1,
      speed: 7,
      stops: [1, 10, 50],
      display: (x) => x + "%",
      choice: t("误选率", "False positive rate"),
      choices: [
        ["10%", 10],
        ["1%", 1],
      ],
    },
    draw(p, q, w) {
      const total = 10000,
        pos = 100 * p,
        neg = total - pos,
        tp = 90 * p,
        fp = (100 - p) * q,
        fraction = tp / (tp + fp);
      const bar = (x, y, L, v) => rect(x, y, L, 19, O) + rect(x, y, L * v, 19, T);
      const m = w / 2,
        L = w - 44;
      let g = txt(m, 20, t("10 000 张照片", "10,000 photos"), "middle", K, true) + bar(22, 32, L, p / 100);
      [
        [pos, tp, T, t("有猫", "With cats"), 90],
        [neg, fp, O, t("无猫", "No cats"), q],
      ].forEach(([n, hit, c, title, rate], i) => {
        const x = w * (i ? 0.75 : 0.25),
          a = 22 + L * (i ? (1 + p / 100) / 2 : p / 200);
        g +=
          line(a, 51, x, 80, c, 1.5) +
          txt(x, 96, title + " · " + n, "middle", c, true) +
          line(x, 102, x, 137, c, 2) +
          rect(x - 26, 109, 52, 20, B) +
          txt(x, 123, "× " + rate + "%", "middle", c) +
          txt(x, 153, t("选中 ", "Picked ") + hit, "middle", c, true) +
          line(x, 161, 22 + L * (i ? (1 + fraction) / 2 : fraction / 2), 191, c, 1.5);
      });
      g +=
        bar(22, 191, L, fraction) +
        txt(
          m,
          235,
          t("选中后有猫", "Cats in picks") +
            "   " +
            tp +
            " / " +
            (tp + fp) +
            " = " +
            f(100 * fraction, 1) +
            "%",
          "middle",
          T,
          true
        );
      return (
        svg(w, 248, t("有猫照片入选 ", "Cat photos picked ") + tp + " / " + pos
          + t("，无猫照片入选 ", ". Other photos picked ") + fp + " / " + neg
          + t("，入选后有猫的比例 ", ". Cats among picks ") + f(100*fraction,1) + "%", g) +
        note(
          t(
            "上条是整个相册，下条只看入选照片。两条各占 100%。",
            "The top bar covers all photos. The bottom bar rescales the selected photos to 100%."
          )
        )
      );
    },
  };
  // On each photo B either copies A or draws a new class-conditional decision.
  // Keeping the one-filter rates fixed isolates dependence between filters.
  function bothPicks(copy, cats) {
    const both = rate => rate * (copy + (1 - copy) * rate);
    const yes = cats * both(.9);
    const no = (1 - cats) * both(.1);
    return { yes, no, posterior:yes/(yes+no) };
  }
  const b05a = {
    options: {
      label: t("照抄比例", "Copy rate"), min:0, max:100, initial:0, step:1,
      speed:12, stops:[0,50,100], display:x => x+"%",
      choice:t("猫照占比", "Cats"), choices:[["1%",1],["10%",10],["50%",50]],
    },
    draw(value, share, w) {
      const copy=value/100, p=share/100;
      const d=bothPicks(copy,p);
      const pct = x => f(x*100,1)+"%";
      const count = x => Number(f(x*10000,1));
      const narrow=w<540, width=narrow ? w : w/2;
      const left=14, span=width-28;
      let g=txt(width/2,21,t("第二次也选中的比例","Retained by the second filter"),"middle",K,true);
      for(const [i,name,rate,color] of [[0,t("有猫","Cat"),.9,T],[1,t("无猫","No cat"),.1,O]]) {
        const y=58+i*60;
        const keep=copy+(1-copy)*rate;
        g+=txt(left,y-10,name,"start",color,true)+txt(left+span,y-10,pct(keep),"end",K,true)
          +rect(left,y,span,19,G)+rect(left,y,span*keep,19,color,0)
          +rect(left,y,span*copy,19,V,0);
        if(copy>0 && copy<1) g+=line(left+span*copy,y,left+span*copy,y+19,B,1.2);
      }
      g+=rect(left,159,11,11,V)+txt(left+16,169,t("照抄","Copied"),"start")
        +rect(left+span*.48,159,6,11,T)+rect(left+span*.48+6,159,6,11,O)
        +txt(left+span*.48+18,169,t("独立复查通过","Fresh picks"),"start");
      const dx=narrow?0:width, dy=narrow?192:0;
      const X=v=>dx+44+(width-63)*v, Y=v=>dy+151-111*v;
      g+=txt(dx+width/2,dy+21,t("两次入选后有猫的概率","Cats among double picks"),"middle",K,true);
      for(const v of [0,.5,1]) {
        g+=line(X(0),Y(v),X(1),Y(v))+txt(X(0)-8,Y(v)+4,100*v+"%","end")
           +txt(X(v),Y(0)+18,100*v+"%");
      }
      const reference=bothPicks(0,p).posterior;
      g+=line(X(0),Y(reference),X(1),Y(reference),T,1.8,"4 4")
        +poly(range(101).map(k=>[X(k/100),Y(bothPicks(k/100,p).posterior)]),V,2.7)
        +line(X(copy),Y(d.posterior),X(copy),Y(0),V,1.4,"3 3")
        +dot(X(copy),Y(d.posterior),V,5.3)
        +txt(dx+width/2,dy+191,t("照抄比例","Copy rate"));
      const labels=[
        [t("有猫","Cat"),count(d.yes)],
        [t("无猫","No cat"),count(d.no)],
        [t("有猫比例","Cat share"),pct(d.posterior)],
      ];
      const caption=t("每万张中预计两次入选的照片","Expected double picks per 10,000")
        +" · "+labels.map(([key,val])=>key+" "+val).join(" · ");
      return svg(w,dy+202,caption,g)+stats(...labels)+note(
        t("下方数字按每万张的期望张数算。青色虚线是假设两次在各组内独立时的结果，始终为 ",
          "Counts are expectations per 10,000. The dashed line assumes independence within each class, always ")+pct(reference)+t("。","."));
    },
    bothPicks,
  };

  const b06 = {
    options: {
      label: "h",
      min: 1,
      max: 100,
      initial: 100,
      step: 1,
      speed: 25,
      stops: [1, 10, 50, 100],
      display: (x) => f(x / 100, 2),
      choice: t("曲线", "Function"),
      choices: [
        ["x²", 0],
        ["|x|", 1],
      ],
    },
    draw(k, corner, w) {
      const h = k / 100,
        a = corner ? 0 : 1,
        F = (x) => (corner ? Math.abs(x) : x * x);
      const left = (F(a) - F(a - h)) / h,
        right = (F(a + h) - F(a)) / h;
      const X = (x) => w / 2 + ((w - 58) * (x - a)) / 2.2,
        Y = (y) => 192 - y * (corner ? 130 : 38);
      let g = "";
      for (const i of range(corner ? 2 : 5)) g += line(23, Y(i), w - 13, Y(i)) + txt(15, Y(i) + 4, i);
      for (const i of [a - 1, a, a + 1]) g += txt(X(i), 214, i) + line(X(i), 24, X(i), 193);
      g += poly(
        range(201).map((i) => [X(a - 1 + i / 100), Y(F(a - 1 + i / 100))]),
        V,
        3
      );
      for (const [dir, m, c] of [
        [-1, left, T],
        [1, right, O],
      ]) {
        const u = a + dir * h,
          // Keep the extended left secant above the tick labels at small h.
          reach = !corner && dir < 0 ? Math.min(1, 1/m) : 1,
          v = a + dir*reach;
        g +=
          line(X(a), Y(F(a)), X(v), Y(F(a) + dir * reach * m), c, 2.5, "6 3") +
          line(X(a), Y(F(a)), X(u), Y(F(a)), c) +
          line(X(u), Y(F(a)), X(u), Y(F(u)), c) +
          dot(X(u), Y(F(u)), c, 6);
      }
      g +=
        dot(X(a), Y(F(a)), K, 4) +
        txt(w / 2, 17, "h = " + f(h, 2)) +
        txt(12, 17, t("左割线", "Left secant"), "start", T, true) +
        txt(w - 12, 17, t("右割线", "Right secant"), "end", O, true);
      return (
        svg(w, 225, t("比较左右差商", "Left and right difference quotients"), g) +
        stats(
          [t("左斜率", "Left"), f(left, 2)],
          [t("右斜率", "Right"), f(right, 2)],
          [t("两者相差", "Gap"), f(right - left, 2)]
        ) +
        note(
          t("右侧", "Right") + "　(" + f(F(a + h), 4) + " − " + F(a) + ") / " + f(h, 2) + " = " + f(right, 2)
        )
      );
    },
  };
  // Rotate the negative gradient. A step is measured in Euclidean units,
  // keeping all directions comparable. Both axes use the same scale.
  const b06a = {
    options: {
      label: t("转角", "Turn"), min: 0, max: 360, step: 1, initial: 0, speed: 38,
      stops: [0,90,180,270], display: (x) => x + "°",
      choice: t("步长", "Step length"), choices: [["0.5", 0.5], ["0.1", 0.1], ["2.5", 2.5]],
    },
    draw(angle, step, w) {
      const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const u = (-c + 3*s) / Math.sqrt(10), v = (-3*c - s) / Math.sqrt(10);
      const du = step*u, dv = step*v;
      const predicted = 2*du + 6*dv;
      const actual = (1+du)**2 + 3*(1+dv)**2 - 4;
      const remainder = du**2 + 3*dv**2;
      const h = Math.min(w, 370), scale = (h-50)/6;
      const X = (x) => w/2 + (x-1)*scale;
      const Y = (y) => h/2 - (y-1)*scale;
      let g = "";
      for (const level of [36, 25, 16, 9, 4, 1]) {
        const color = level === 4 ? V : G;
        g += `<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${Math.sqrt(level)*scale}" ry="${Math.sqrt(level/3)*scale}" fill="${V}" fill-opacity=".035" stroke="${color}" stroke-width="${level === 4 ? 2.5 : 1.5}"/>`;
      }
      g += line(X(-2),Y(0),X(4),Y(0)) + line(X(0),Y(-2),X(0),Y(4))
        + txt(X(4)+11,Y(0)+4,"u","middle",K,true) + txt(X(0),Y(4)-7,"v","middle",K,true)
        + dot(X(0),Y(0),K,3.5) + txt(X(0)-9,Y(0)+15,"0")
        + line(X(-1.4),Y(1.8),X(3.4),Y(.2),V,1.3,"4 3")
        + `<circle cx="${X(1)}" cy="${Y(1)}" r="${step*scale}" stroke="${O}" stroke-dasharray="2 4" fill="none"/>`;
      // A fixed-length dotted ray shows direction even for a very small step.
      g += line(X(1),Y(1),X(1+2.7*u),Y(1+2.7*v),T,1.8,"3 4")
        + line(X(1),Y(1),X(1+du),Y(1+dv),T,3.3)
        + dot(X(1),Y(1),V,5.5) + dot(X(1+du),Y(1+dv),T,step < 0.2 ? 3.4 : 6);
      const result = t("新位置", "New point") + " (" + f(1+du,3) + ", " + f(1+dv,3) + ")";
      return svg(w,h,t("损失等高线，从 (1, 1) 出发。", "Loss contours from (1, 1). ") + result,g)
        + stats([t("一阶估计", "Linear Δ"), f(predicted,3)],
            [t("二次项", "Quadratic"), f(remainder,3)], [t("实际变化", "Actual Δ"), f(actual,3)])
        + note(result + "　 L = " + f(actual+4,3));
    },
  };
  const b07 = {
    options: { label: "y₅", min: 0, max: 14, initial: 11, step: 0.1, speed: 2, stops: [5, 7, 11] },
    draw(y, _, w) {
      const pts = model.regression(y).points,
        ym = sum(pts) / 6,
        m = sum(pts.map((v, i) => v * (i - 2.5))) / 17.5,
        c = ym - 3.5 * m;
      const X = (v) => 24 + ((w - 48) * v) / 7,
        Y = (v) => 188 - v * 11;
      let g = "";
      for (let i = 0; i <= 14; i += 2) g += line(22, Y(i), w - 12, Y(i)) + txt(12, Y(i) + 4, i);
      for (let i = 1; i <= 6; i++) g += txt(X(i), 206, i);
      g +=
        line(X(0.6), Y(1.2), X(6.6), Y(13.2), T, 1.6, "5 3") +
        line(X(0.6), Y(m * 0.6 + c), X(6.6), Y(m * 6.6 + c), V, 2.5);
      const residuals = pts.map((v, i) => v - ((i + 1) * m + c));
      pts.forEach((v, i) => {
        g +=
          line(X(i + 1), Y(v), X(i + 1), Y(v - residuals[i]), O, 2.5) + dot(X(i + 1), Y(v), i === 4 ? O : K);
      });
      return (
        svg(
          w,
          216,
          t("每次都重新求最小二乘直线", "Refit by least squares"),
          g +
            line(X(3.5), Y(ym), X(3.5), Y(0), T, 1, "3 3") +
            line(X(0), Y(ym), X(3.5), Y(ym), T, 1, "3 3") +
            dot(X(3.5), Y(ym), T, 6) +
            txt(23, 18, t("样本中心", "Center") + " (3.5, " + f(ym, 2) + ")", "start", T, true)
        ) +
        stats(
          [t("斜率", "Slope"), f(m)],
          [t("截距", "Intercept"), f(c)],
          ["MSE", f(sum(residuals.map((d) => d * d)) / 6)]
        ) +
        note("ŷ = " + f(m) + "x " + (c < 0 ? "− " : "+ ") + f(Math.abs(c)))
      );
    },
  };
  const b09 = {
    options: {
      label: "z₁",
      min: -4,
      max: 5,
      step: 0.1,
      initial: 2,
      speed: 1.3,
      stops: [-2, 1, 2, 4],
      choice: t("整体平移", "Shift"),
      choices: [
        ["0", 0],
        ["+1000", 1000],
        ["−1000", -1000],
      ],
    },
    draw(z, offset, w) {
      const logits = [z, 1, 0].map((x) => x + offset),
        m = Math.max(...logits),
        e = logits.map((x) => Math.exp(x - m)),
        p = e.map((x) => x / sum(e));
      let g =
        txt(16, 23, t("分数", "Score"), "start", K, true) +
        txt(w * 0.35, 23, t("减最大值", "Shifted"), "middle", K, true) +
        txt(w * 0.73, 23, t("归一化概率", "Probability"), "middle", K, true);
      p.forEach((v, i) => {
        const a = 48 + i * 44,
          c = i ? V : T,
          b = w * 0.49,
          L = w * 0.51 - 61;
        g +=
          txt(12, a + 4, "ABC"[i] + "  " + f(logits[i], 1), "start", c, true) +
          txt(w * 0.35, a + 4, f(logits[i] - m, 1)) +
          rect(b, a - 10, L, 20, G) +
          rect(b, a - 10, L * v, 20, c) +
          txt(w - 8, a + 4, f(v * 100, 1) + "%", "end", c, true);
      });
      return (
        svg(w, 163, t("三类得分到概率，真实类别为 A", "Scores to probabilities. Target is A."), g) +
        stats(
          [t("真类概率", "P(A)"), f(p[0], 4)],
          [t("交叉熵", "Loss"), f(-Math.log(p[0]))],
          ["∂L/∂z₁", f(p[0] - 1)]
        ) +
        note("P(A) = " + f(e[0], 4) + " / (" + e.map((x) => f(x, 4)).join(" + ") + ")")
      );
    },
  };
  // Vary one step along a fixed direction. The slider never compounds updates.
  function stableStep(z,y,eta) {
    function score(raw) {
      const m=Math.max(...raw);
      const shifted=raw.map(x=>x-m);
      const den=shifted.reduce((s,x)=>s+Math.exp(x),0);
      const p=shifted.map(x=>Math.exp(x)/den);
      const loss=Math.log(den)-shifted.reduce((s,x,i)=>s+x*y[i],0);
      return {p,loss};
    }
    const before=score(z), g=before.p.map((p,i)=>p-y[i]);
    const next=z.map((x,i)=>x-eta*g[i]);
    const after=score(next);
    return {z,y,g,next,before,after};
  }
  const photoCases = [
    [[2, 1, 0], [1, 0, 0], 0, 0.42],
    [[0, 4, 1], [1, 0, 0], 0, 4.2],
    [[2, 1, 0], [0.5, 0.25, 0.25], 1.03, 1.22],
  ];
  const b09a = {
    options: {
      label: "η", min: 0, max: 8, step: 0.1, initial: 1,
      speed: 0.75, stops: [0, 1, 2, 3.7, 8],
      choice: t("起点", "Case"),
      choices: [
        [t("猜对了", "Correct"), 0],
        [t("高分猜错", "Confident error"), 1],
        [t("四张同图", "Four labels"), 2],
      ],
    },
    step: stableStep,
    scenarios: photoCases,
    draw(eta, mode, w) {
      const [z, y, low, high] = photoCases[mode];
      const {g, next, before, after} = stableStep(z, y, eta);
      const pct = v => v < 0.00005 ? "&lt;0.01%" : f(100 * v, 2) + "%";
      const colors = [T, V, O], xs = [14, 0.2*w, 0.39*w, 0.635*w, 0.88*w];
      let out = ["", "z", "y", "p − y", "z′"].map(
        (h,i) => txt(xs[i], 17, h, "middle", K, true)
      ).join("");
      z.forEach((v,i)=>{
        const Y = 42 + i*26, id = "ABC"[i], c = colors[i];
        if (i === 2) out += rect(0,Y-17,w,24,c,4,0.1);
        out += [id, v, y[i], f(g[i]), f(next[i])].map(
          (h,j) => txt(xs[j], Y, h, "middle", j === 0 || j === 4 ? c : K, j === 0 || j === 4)
        ).join("");
      });
      out += line(4,110,w-4,110) +
        txt(6,130,t("上条为原概率，下条为更新后", "Upper bar before, lower after"), "start", K, true);
      const a = 26, len = w - 168;
      before.p.forEach((p,i)=>{
        const Y=153+i*34, c=colors[i], q=after.p[i];
        out += txt(13,Y+4,"ABC"[i],"middle",c,true) +
          rect(a,Y-9,len,7,G) + rect(a,Y-9,len*p,7,c,2,0.45) +
          rect(a,Y+1,len,9,G) + rect(a,Y+1,len*q,9,c) +
          txt(w-83,Y+4,pct(p),"end") + txt(w-66,Y+4,"→") +
          txt(w-3,Y+4,pct(q),"end",c,true);
      });
      const X = e => 44 + (w-59)*e/8, Y = l => 354 - (l-low)*78/(high-low);
      const loss = after.loss, x = X(eta);
      out += txt(6,260,t("一步后的交叉熵", "Loss after one step"),"start",K,true) +
        txt(w-5,260,"η = " + f(eta,1),"end",V,true);
      for (const level of [low, high]) {
        out += txt(36,Y(level)+4,f(level,2),"end") + line(44,Y(level),w-15,Y(level));
      }
      for (const e of [0,2,4,6,8]) out += txt(X(e),372,e);
      out += line(44,Y(before.loss),w-15,Y(before.loss),O,1.6,"5 4") +
        poly(range(81).map(i=>[X(i/10),Y(stableStep(z,y,i/10).after.loss)]),V) +
        line(x,276,x,354,T,1.3,"3 3") + dot(x,Y(loss),T,5.5);
      const message = mode === 0 ?
        t("A 得分升高，B、C 得分降低。看 A 的概率逐渐逼近 1。", "A gains score while B and C lose it. Watch P(A) approach one.") :
        mode === 1 ?
          after.p[2] > before.p[2] ?
            t("C 的分数降低，概率却上升。对照 B 的降幅。", "C lost score but gained probability. Compare B’s drop.") :
            t("停在 η = 1，再看 η = 8 时 A 占了多少。", "Pause at η = 1, then check A’s share at η = 8.") :
          loss > before.loss ?
            t("实线超过虚线，步长太大使这四张图的平均损失升高。", "The line is above the dashes. Overshooting raised the mean loss.") :
            t("A 的目标份额是 50%。找出曲线最低点，再把 η 移到 8。", "A’s target is 50%. Find the low point, then move η to 8.");
      return svg(w,382,t("三类分数的同步更新和不同步长对应的损失","Three scores updated together and loss at each step size"),out) +
        stats([t("原损失", "Initial"),f(before.loss,4)],
          [t("新损失", "New loss"),f(loss,4)],
          ["P′(C)",pct(after.p[2])]) + note(message);
    },
  };
  const b29 = {
    options: {
      label: t("查询位置", "Query"),
      min: 1,
      max: 4,
      step: 1,
      initial: 3,
      seconds: 2,
      choice: t("掩码", "Mask"),
      choices: [
        [t("开启", "On"), true],
        [t("关闭", "Off"), false],
      ],
    },
    draw(k, mask, w) {
      const words = t(["小猫", "正在", "追", "球"], ["Cat", "is", "chasing", "ball"]),
        s = Math.min(48, (w - 105) / 4),
        x0 = (w - 4 * s + 55) / 2;
      let g = "";
      const keys = model.attention(true, 9).keys;
      const rows = keys.map((q, i) => {
        const e = keys.map(([u, v], j) => (mask && j > i ? 0 : Math.exp((q[0] * u + q[1] * v) / Math.SQRT2)));
        return e.map((v) => v / sum(e));
      });
      words.forEach((word, i) => {
        const x = x0 + s * i,
          y = 40 + s * i;
        g += txt(x + s / 2, 25, word) + txt(x0 - 9, y + s / 2 + 4, word, "end", i === k - 1 ? T : K, true);
        rows[i].forEach((p, j) => {
          const u = x0 + j * s,
            c = i === k - 1 ? T : V,
            blocked = mask && j > i,
            label = blocked ? "×" : p < 0.01 ? "&lt;0.01" : f(p, 2);
          g +=
            rect(u + 1, y + 1, s - 2, s - 2, blocked ? G : c, 3, blocked ? 0.55 : 0.08 + 0.42 * p) +
            txt(u + s / 2, y + s / 2 + 4, label, "middle", K, i === k - 1);
        });
      });
      return (
        svg(w, 52 + s * 4, t("行是查询，列是键", "Rows are queries, columns are keys"), g) +
        note(
          "Q" +
            k +
            " = (" +
            keys[k - 1].join(", ") +
            ")　 →　[" +
            rows[k - 1].map((v) => f(v)).join(", ") +
            "]"
        )
      );
    },
  };
  // Branches carry complete histories, so repeated outcomes keep their full mass.
  const b08a = (() => {
    const example = [1,3,3,1,1,3];
    function trace(mode) {
      const rate = mode===3 ? 1 : .5;
      const path = [2], layers = [[{w:2}]], gaps = [0], means = [2];
      const update = (w,y) => w - rate*(w-y);
      for (let i=0; i<example.length; ++i) {
        path.push(update(path[i], mode===0 ? 2 : example[i]));
        const level = layers[i].flatMap(({w,y:old}) => {
          const labels = mode===0 ? [2] : mode===2 && i%2 ? [4-old] : [1,3];
          return labels.map(y => ({prev:w,y,w:update(w,y)}));
        });
        layers.push(level);
        means.push(sum(level.map(p=>p.w))/level.length);
        gaps.push(sum(level.map(p=>(p.w-2)**2/2))/level.length);
      }
      return {path,layers,gaps,means};
    }
    const traces = range(4).map(trace);
    return {
      trace,
      options:{
        label:t("更新次数","Updates"), min:0,max:6,step:1,initial:0,seconds:1.85,
        stops:[0,1,2,6],choice:t("取样","Sample"),
        choices:[
          [t("放回 · 0.5","Replace · 0.5"),1],
          [t("两张一起 · 0.5","Both · 0.5"),0],
          [t("成对洗牌 · 0.5","Shuffle · 0.5"),2],
          [t("放回 · 1","Replace · 1"),3],
        ],
      },
      draw(k,mode=0,w=560) {
        const {path,layers,gaps,means}=traces[mode];
        const X = i=>38+(w-56)*i/6, Y = z=>168-(z-1)*59;
        const Z = loss=>331-172*loss;
        let g = txt(10,16,t("权重 w","Weight w"),"start",K,true);
        g += txt(w-10,16,t("抽到的标签","Labels drawn"),"end",mode===0?T:O,true);
        for (let i=1;i<=6;i++) {
          const c = i<=k ? mode===0 ? T : O : G;
          g += rect(X(i)-12,24,24,20,c,5,.15);
          g += txt(X(i),38,mode===0 ? "1,3" : example[i-1],"middle",i<=k?c:K,i<=k);
        }
        for (const y of [1,2,3]) {
          g += txt(28,Y(y)+4,y,"end") + line(X(0),Y(y),X(6),Y(y));
        }
        for (const v of [0,.25,.5]) {
          g += txt(31,Z(v)+4,v,"end") + line(X(0),Z(v),X(6),Z(v));
        }
        g += line(X(k),48,X(k),172,K,1,"2 4")+line(X(k),235,X(k),331,K,1,"2 4");
        for (let i=1; i<=k; ++i) {
          g += (i<=4 ? '<g opacity=".76">' : '<g opacity=".46">')+layers[i].map(({prev,w:next})=>
            line(X(i-1),Y(prev),X(i),Y(next),V,1.15)+dot(X(i),Y(next),V,2.8)).join("")+'</g>';
        }
        g += line(X(0),Y(2),X(6),Y(2),T,2.5,"5 4");
        g += txt(10,215,t("平均多付的损失","Mean excess loss"),"start",K,true);
        g += txt(w-10,215,t("路径数 ","Paths ")+layers[k].length,"end",V,true);
        g += txt(10,192,t("一条路径","One run"),"start",O,true);
        g += txt(w-10,192,t("平均权重","Mean weight"),"end",T,true);
        if (k>0) {
          g += poly(range(k+1).map(i=>[X(i),Y(path[i])]),O,2.7);
          g += poly(range(k+1).map(i=>[X(i),Z(gaps[i])]),V,2.7);
        }
        for (let i=0;i<=6;i++) {
          g += txt(X(i),350,i,"middle",i===k?V:K,i===k);
          if (i<=k) {
            g += dot(X(i),Y(path[i]),O,i===k?5.7:3.7);
            g += dot(X(i),Z(gaps[i]),V,i===k?5.7:3.7);
          }
        }
        const title=t("从谷底出发，权重和平均额外损失随步数变化","Weights from the minimum and mean excess loss by update");
        const caption = !k ? t("从两张卡片共同的最优权重 2 出发。","Start at 2, the best weight for the two cards together.")
          : mode===0 ? t("两张卡片各拉一边，梯度平均为零。","The two cards pull in opposite directions and their gradients cancel.")
          : mode===3 ? t("步长为 1 时，权重直接变成刚抽到的标签。","A rate of 1 copies the latest label into the weight.")
          : mode===2 && k%2===0 ? t("第二张必定和第一张相反，抵消了一部分偏移。","The second draw must differ from the first, canceling part of the drift.")
          : t("细线是所有可能，橙线是一种走法。下图平均了每条路径多付的损失。","Fine lines show the possibilities. Orange follows one run. The lower plot averages excess loss over all paths.");
        return svg(w,363,title,g)+note(caption)+stats(
          [t("这次的 w","This w"),f(path[k],4)],
          [t("平均 w","Mean w"),f(means[k],2)],
          [t("平均多付","Mean excess"),f(gaps[k],5)]
        );
      },
    };
  })();
  const b10a = (() => {
    // Count equally likely draws first. All means are integers or exact halves.
    const actions = t(["跳过", "选中", "翻牌"], ["Skip", "Pick", "Flip"]);
    function risk(n, fee) {
      const bills = [
        range(10).map((i) => i < n ? 15 : 0),
        range(10).map((i) => i < n ? 0 : 10),
      ];
      if (fee !== null) bills.push(range(10).map(() => fee));
      const costs = bills.map((row) => sum(row) / 10);
      const direct = Math.min(costs[0], costs[1]), best = Math.min(...costs);
      return { bills, costs, direct, best, saving: direct - best };
    }
    return {
      options: {
        label: "p", min: 0, max: 10, step: 1, initial: 4, seconds: 2.15,
        display: (n) => n * 10 + "%",
        stops: [2, 4, 7],
        choice: t("翻牌费", "Flip fee"),
        choices: [[t("3 分", "3 points"), 3], [t("不能翻牌", "No flip"), null], [t("6 分", "6 points"), 6]],
      },
      risk,
      draw(n, fee, w) {
        const { bills, costs, direct, best, saving } = risk(n, fee);
        const winners = actions.filter((_, i) => costs[i] === best);
        const result = (winners.length > 1 ? t("并列最低", "Tie") : t("最省", "Best")) +
          " · " + winners.join(" / ");
        const p = "p = " + n * 10 + "%";
        const wide = w >= 620, tw = wide ? Math.floor(0.46 * w) : w;
        const size = tw < 276 ? 12 : 14;
        const left = 6 * size + 2, right = 3.6 * size + 3, dx = (tw - left - right) / 10;
        const cell = (i) => left + (i + 0.5) * dx;
        const meanX = tw - right / 2, cy = wide ? 39 : 21;
        const rowStep = wide ? 45 : 31, h = wide ? 27 : 19;
        let g = '<g style="font-size:' + size + 'px">';
        g += txt(5, cy + 4, p, "start", K, true) + txt(meanX, cy + 4, t("平均", "Mean"), "middle", K, true);
        // Each column is one possible draw. Height is its bill in points.
        const span = Math.min(22, dx * 0.8), a = Math.min(7, span / 2);
        for (let i = 0; i < 10; i++) {
          const x = cell(i);
          g += i < n ? rect(x - a, cy - a, 2 * a, 2 * a, K, 1) :
            '<circle cx="' + x + '" cy="' + cy + '" r="' + (a - 0.8) +
            '" fill="' + B + '" stroke="' + K + '" stroke-width="1.6"/>';
        }
        actions.forEach((name, i) => {
          const y = cy + rowStep * (i + 1), color = [V, T, O][i];
          const rate = [15, 10, fee][i], active = costs[i] === best;
          if (active) g += rect(2, y - h / 2 - 4, tw - 4, h + 8, color, 5, 0.10);
          g += txt(5, y + 4, name + (rate === null ? "" : " ×" + rate), "start", color, true);
          g += txt(meanX, y + 4, costs[i] ?? "—", "middle", active ? color : K, true);
          if (rate === null) {
            g += line(cell(0), y, cell(9), y, G, 1.5, "3 4");
            return;
          }
          bills[i].forEach((v, j) => {
            const x = cell(j) - span / 2, height = h * v / 15;
            g += rect(x, y - h / 2, span, h, color, 2, 0.1);
            if (v) g += rect(x, y + h / 2 - height, span, height, color, 1.5);
          });
        });
        // The vertical distance from the cheaper automatic action to the
        // fee is the saving. Only its positive part belongs in the triangle.
        const x0 = wide ? tw + 18 : 0, top = wide ? 0 : 140;
        const X = (k) => x0 + 32 + (w - x0 - 56) * k / 10;
        const Y = (v) => top + 184 - v * 10;
        if (wide) g += line(tw + 9, 12, tw + 9, 219);
        else g += line(6, 135, w - 6, 135);
        g += txt(x0 + 7, top + 15, t("平均扣分", "Mean cost"), "start", K, true);
        for (const v of [0, 3, 6, 9, 12, 15]) {
          g += line(X(0), Y(v), X(10), Y(v)) + txt(X(0) - 10, Y(v) + 4, v, "end");
        }
        for (const k of [0, 2, 4, 7, 10]) {
          g += txt(X(k), Y(0) + 24, k * 10 + "%");
        }
        g += txt((X(0) + X(10)) / 2, Y(0) + 46, t("有猫概率 p", "Cat probability p"), "middle", K, true);
        const lo = fee === null ? 4 : 10 * fee / 15;
        const hi = fee === null ? 4 : 10 - fee;
        if (lo < hi) {
          const vertices = [[X(lo), Y(fee)], [X(4), Y(6)], [X(hi), Y(fee)]];
          g += '<polygon points="' + vertices.map((v) => v.join(",")).join(" ") +
            '" fill="' + O + '" opacity=".19"/>';
        }
        g += line(X(0), Y(0), X(10), Y(15), V, 1.7, "5 4") +
          line(X(0), Y(10), X(10), Y(0), T, 1.7, "5 4");
        if (fee !== null) g += line(X(0), Y(fee), X(10), Y(fee), O, 1.7, "5 4");
        g += line(X(0), Y(0), X(lo), Y(1.5 * lo), V, 4) +
          line(X(hi), Y(10 - hi), X(10), Y(0), T, 4);
        if (lo < hi) g += line(X(lo), Y(fee), X(hi), Y(fee), O, 4);
        g += line(X(n), Y(15) - 5, X(n), Y(0) + 6, K, 1.25, "2 4");
        if (saving > 0) {
          g += line(X(n), Y(direct), X(n), Y(best), O, 5) + dot(X(n), Y(direct), O, 3);
        }
        g += dot(X(n), Y(best), K, 5) + "</g>";
        const caption = actions.map((s, i) => s + " " + (costs[i] ?? "—")).join(", ");
        const alt = [p, caption, result, t("节省 ", "Saving ") + saving].join(". ");
        return svg(w, top + 240, alt, g) +
          stats([t("直接决定", "Direct"), direct], [t("最低扣分", "Minimum"), best], [t("节省", "Saving"), saving]) +
          note(result);
      },
    };
  })();
  return { b01, b01a, b02, b02a, b03, b04, b05, b05a, b06, b06a, b07, b08a, b09, b09a, b10a, b29 };
}
if (typeof module !== "undefined") module.exports = introLabs;
