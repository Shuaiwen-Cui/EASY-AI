function practiceClassical(chapter, variant, zh) {
  const t = (cn, en) => (zh ? cn : en);
  if (![0, 1, 2].includes(variant)) return;

  if (chapter === 4) {
    // The second sky has three times as many lookalikes at every score.
    // The last version reverses the decision and changes the price of a miss.
    const copies = variant === 0 ? 1 : 3;
    const [start, next, miss] = variant === 2 ? [60, 80, 5] : [80, 60, 3];
    const rows = [
      [95, 4, 1],
      [80, 2, 1],
      [60, 3, 5],
      [30, 1, 13],
    ].map(([s, yes, no]) => [s, yes, no * copies]);
    const assess = (cutoff) => {
      let tp = 0,
        fp = 0,
        fn = 0;
      for (const [s, yes, no] of rows) {
        if (s >= cutoff) {
          tp += yes;
          fp += no;
        } else fn += yes;
      }
      return { tp, fp, fn, loss: fp + miss * fn };
    };
    const old = assess(start),
      revised = assess(next),
      strict = assess(start + 1);
    const n = old.tp + old.fp;
    const precision = (100 * old.tp) / n;
    const recall = (100 * old.tp) / (old.tp + old.fn);
    const diff = old.loss - revised.loss;
    return {
      title: t("分类阈值怎样影响总成本？", "How does the cutoff affect total cost?"),
      prompt: t(
        `表格按预测得分统计正负样本数。得分 ≥ ${start} 判正。误报成本为 1，漏报成本为 ${miss}，分类正确时成本为 0。`,
        `The table groups positive and negative counts by score. Predict positive at or above ${start}. False positives cost 1 and false negatives cost ${miss}. Correct decisions cost 0.`,
      ),
      head: [t("分数", "Score"), t("正类", "Positive"), t("负类", "Negative")],
      rows,
      meters: [1, 2],
      questions: [
        {
          ask: t(
            `阈值为 ${start} 时，精确率为百分之几？`,
            `At threshold ${start}, what is precision as a percentage?`,
          ),
          answer: precision,
          unit: "%",
          digits: 0,
          hint: t(
            "分母为全部判正的样本数，分子为其中的真正例数。",
            "Divide true positives by all positive predictions.",
          ),
          solution: t(
            `保留 ${old.tp} 个正样本和 ${old.fp} 个负样本，共 ${n} 个。精确率为 ${old.tp} ÷ ${n} × 100% = ${precision}%。`,
            `We kept ${old.tp} positives and ${old.fp} others, ${n} in all. Precision is ${old.tp} ÷ ${n} × 100% = ${precision}%.`,
          ),
          traps: [
            [
              recall,
              t(
                "召回率的分母是全部正样本。精确率的分母是全部判正样本。",
                "Recall divides by all positives. Precision divides by predicted positives.",
              ),
            ],
            [
              Math.round((100 * strict.tp) / (strict.tp + strict.fp)),
              t(
                `检查一下恰好得到 ${start} 分的那一行。它也通过了门槛。`,
                `Check the row scoring exactly ${start}. It qualifies too.`,
              ),
            ],
            [
              old.tp,
              t(
                "这是入选的正样本数量。还要除以保留总数，再换成百分数。",
                "That counts true picks. Divide by all kept samples and convert to a percentage.",
              ),
            ],
          ],
        },
        {
          ask: t(
            `阈值改为 ${next}，总成本是多少？`,
            `What is the total cost at threshold ${next}?`,
          ),
          answer: revised.loss,
          unit: t("分", "pts"),
          digits: 0,
          hint: t(
            "门槛及以上只数误选，门槛以下只数漏选。两种错误分别计价。",
            "At or above the cutoff count false picks. Below it count misses. Apply the cost of each kind separately.",
          ),
          solution: t(
            `新门槛误选 ${revised.fp} 个，漏掉 ${revised.fn} 个。扣 ${revised.fp} + ${miss} × ${revised.fn} = ${revised.loss} 分。原来扣 ${old.fp} + ${miss} × ${old.fn} = ${old.loss} 分。`,
            `We mistakenly keep ${revised.fp} and miss ${revised.fn}. Loss is ${revised.fp} + ${miss} × ${revised.fn} = ${revised.loss} points. Previously it was ${old.fp} + ${miss} × ${old.fn} = ${old.loss}.`,
          ),
          traps: [
            [
              revised.fp,
              t(
                "这只计入了误选。还要检查门槛以下有多少个正样本。",
                "That covers false picks alone. Check for positives below the cutoff too.",
              ),
            ],
            [
              revised.fp + revised.fn,
              t(
                `你数出了错误总数量。漏掉一个要扣 ${miss} 分。`,
                `That counts errors. Each missed positive sample costs ${miss} points.`,
              ),
            ],
            ...(diff !== 0
              ? [
                  [
                    old.loss,
                    t(
                      `这是 ${start} 分门槛的扣分。重新处理得 60 分的那一行。`,
                      `That is the loss at ${start}. Reconsider the row scoring 60.`,
                    ),
                  ],
                ]
              : []),
          ],
        },
      ],
      takeaway: [
        t(
          "放进 60 分这一档，多误选 5 个，却找回 3 个正样本，省下 9 分，净少扣 4 分。",
          "Keeping samples that score 60 adds 5 false picks but recovers 3 positives worth 9 points. The net saving is 4.",
        ),
        t(
          "60 分这一档仍能找回 3 个正样本，但现在还带进 15 个负样本。多扣的 15 分超过省下的 9 分。",
          "Keeping samples that score 60 still recovers 3 positives. It now adds 15 others, costing more than the 9 points saved.",
        ),
        t(
          "排除 60 分这一档少误选 15 个，却多漏 3 个。每漏一个扣 5 分时两种门槛打平。",
          "Dropping samples that score 60 avoids 15 false picks and adds 3 misses. At 5 points per miss the cutoffs tie.",
        ),
      ][variant],
    };
  }

  if (chapter === 5) {
    // The split belongs to the tree. The training targets change between rounds.
    const [tall, query, split] = [
      [12, 4, 4],
      [18, 6, 4],
      [18, 2, 2],
    ][variant];
    const rows = [
      [1, 2],
      [2, 4],
      [4, 6],
      [6, tall],
    ];
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const leaf = (x, cut) => rows.filter(([hours]) => x <= cut ? hours <= cut : hours > cut);
    const first = (x) => mean(leaf(x, 2).map(([, y]) => y));
    const group = leaf(query, 2).map(([, y]) => y);
    const other = first(query <= 2 ? 6 : 1);
    const raw = rows.find(([x]) => x === query)[1];
    const initial = first(query);
    const second = leaf(query, split);
    const errors = second.map(([x, y]) => y - first(x));
    const delta = mean(errors);
    const improved = initial + 0.5 * delta;
    const signed = (e) => String(e).replace("-", "−");
    const terms = errors.map((e, i) => (i === 0 ? signed(e) : e < 0 ? " − " + -e : " + " + e)).join("");
    const sum = `(${terms}) ÷ ${errors.length}`;
    const update = delta < 0 ? `${initial} − 0.5 × ${-delta}` : `${initial} + 0.5 × ${delta}`;
    const hours = second.map(([x]) => x).join(t("、", ", "));
    const label = t("响应值", "units");
    return {
      title: t("第二棵树如何修正残差？", "How does a second tree correct residuals?"),
      prompt: t(
        `两棵回归树共享四个样本。第一棵以 x ≤ 2 划分，输出叶内响应均值。第二棵以 x ≤ ${split} 划分，输出叶内残差均值。残差定义为实际响应减第一棵树的预测。`,
        `Both trees use four samples. The first splits at x ≤ 2 and predicts leaf means. The second splits at x ≤ ${split} and predicts leaf means of residuals, defined as observed minus predicted.`,
      ),
      head: [t("输入 x", "Input x"), t("响应 y", "Target y")],
      rows,
      meters: [1],
      questions: [
        {
          ask: t(
            `当 x = ${query} 时，第一棵树的预测值是多少？`,
            `At x = ${query}, what does the first tree predict?`,
          ),
          answer: initial,
          unit: label,
          digits: 0,
          hint: t(
            "先按第一棵树的切分点找同组的训练样本。同组的测试点共用一个预测。",
            "Find every sample on the same side of the first split. New samples on that side share one prediction.",
          ),
          solution: t(
            `${query}落在${query <= 2 ? "左" : "右"}组，组内响应值为 ${group.join("、")}。均值是 (${group.join(" + ")}) ÷ 2 = ${initial}。`,
            `The ${query} sample goes ${query <= 2 ? "left" : "right"}. The target in that leaf averages (${group.join(" + ")}) ÷ 2 = ${initial}.`,
          ),
          traps: [
            [
              raw,
              t(
                "这是输入值相同的样本的记录。树的叶子还包含另一个样本，要一起求平均。",
                "That is the observation with exactly the same input. The leaf includes a second sample. Average both.",
              ),
            ],
            [
              other,
              t(
                "算到另一片叶子去了。输入恰好为 2 时归左，超过 2 才归右。",
                "That is the opposite leaf. Exactly 2 hours goes left. Only longer exposures go right.",
              ),
            ],
            [
              group[0] + group[1],
              t(
                "这是叶内响应值之和。再除以这片叶子的样本数。",
                "That is the leaf total. Divide by the number of samples in this leaf.",
              ),
            ],
          ],
        },
        {
          ask: t(
            `在 x = ${query} 处，学习率为 0.5。加入第二棵树后的预测值是多少？`,
            `At x = ${query} with learning rate 0.5, what is the updated prediction?`,
          ),
          answer: improved,
          unit: label,
          digits: Number.isInteger(improved) ? 0 : 1,
          hint: t(
            "为每个样本分别算残差，再看测试点和哪些训练样本落在第二棵树的同一片叶子里。",
            "Compute each sample's residual using its own first leaf. Then find which samples share the new sample's second leaf.",
          ),
          solution: t(
            `第一棵树左组预测 ${first(1)}，右组预测 ${first(6)}。第二棵取x = ${hours}的行，残差均值为 ${sum} = ${signed(delta)}。最后 ${update} = ${improved}。`,
            `The first tree predicts ${first(1)} on the left and ${first(6)} on the right. For inputs ${hours}, the second leaf has mean residual ${sum} = ${signed(delta)}. Finally ${update} = ${improved}.`,
          ),
          traps: [
            [
              delta,
              t(
                "这是第二棵树给的修正量。只取一半，加到已有预测上。",
                "That is the correction. Add half of it to the existing prediction.",
              ),
            ],
            [
              initial + 0.5 * mean(second.map(([, y]) => y)),
              t(
                "你把实际响应值又用了一遍。第二棵树学的是第一棵树还差多少。",
                "That reuses the observed response. The second tree learns how much the first tree missed.",
              ),
            ],
            ...(delta !== 0
              ? [
                  [
                    initial + delta,
                    t(
                      "修正方向对了。这里只走半步，先把修正量乘以 0.5。",
                      "The correction points the right way. Take only half a step by multiplying it by 0.5.",
                    ),
                  ],
                ]
              : [
                  [
                    (initial + delta) / 2,
                    t(
                      "你像装袋法那样把两棵树的输出平均了。这里第一棵的预测要完整保留。",
                      "Averaging both outputs treats this like bagging. Keep the entire first prediction and add half the correction.",
                    ),
                  ],
                ]),
          ],
        },
      ],
      takeaway: [
        t(
          "x = 4 的样本在第一棵树走右边，在第二棵树恰好走左边。切分点换了，参与平均的样本也跟着换了。",
          "The point x = 4 goes right in the first tree and just makes the left leaf in the second. A new split changes who contributes to the average.",
        ),
        t(
          "第二棵树把 6 的样本单独分了出来。即使叶子里只剩一个样本，半步修正也只补上原来差距的一半。",
          "The second tree isolates the point x = 6. Even with one sample in the leaf, a half step closes only half the gap.",
        ),
        t(
          "第一棵树已经取了每组均值。沿用相同分组，组内正负残差恰好抵消，再加一棵也没动。",
          "The first tree already used the group means. With identical groups the residuals cancel in each leaf, so the second tree changes nothing.",
        ),
      ][variant],
    };
  }

  if (chapter === 6) {
    // Four corners centered at (0,0). In the square all directions tie.
    const [a, b] = [
      [3, 1],
      [2, 4],
      [3, 3],
    ][variant];
    const rows = [
      ["A", -a, -b],
      ["B", -a, b],
      ["C", a, -b],
      ["D", a, b],
    ];
    const vx = a * a,
      vy = b * b,
      lost = Math.min(vx, vy);
    const vertical = b > a,
      tie = a === b;
    const axis = tie ? "y = x" : vertical ? "y" : "x";
    // Within a fixed pair, only the vertical coordinate varies. Its
    // contribution to squared distance on the diagonal is halved.
    const within = tie ? vy / 2 : vertical ? vy : 0;
    const total = 4 * within;
    return {
      title: t(
        "一维主成分能保留原有分组吗？",
        "Does one principal component preserve group separation?",
      ),
      prompt: t(
        "四个点的坐标以米计，平均位置在原点。用 PCA 选一条过原点的直线，让各点垂直投到线上后损失的距离平方和最小。若所有方向打平，选对角线 y = x。按原来的 x 分组，左侧 A、B 一组，右侧 C、D 一组。",
        "Four points have coordinates in meters and mean position at the origin. Use PCA to choose a line through the origin minimizing the sum of squared perpendicular distances. If all directions tie, use y = x. Keep the original groups by x, A and B in the west, C and D in the east.",
      ),
      head: [t("点", "Point"), "x (m)", "y (m)"],
      rows,
      meters: [1, 2],
      questions: [
        {
          ask: t(
            "把垂足当作重建位置，每个点的平均平方重建距离是多少？",
            "Reconstruct each point at its projection. What is the mean squared distance from the original positions?",
          ),
          answer: lost,
          unit: "m²",
          digits: 0,
          hint: t(
            "四角对称，横纵坐标的乘积平均为零。比较两个坐标的平均平方，想想 PCA 会留下哪部分。",
            "Symmetry makes the average of x times y zero. Compare the two mean squares and ask which one PCA retains.",
          ),
          solution: t(
            `横向方差 ${a}² = ${vx}，纵向方差 ${b}² = ${vy}，交叉项抵消。${tie ? "所有方向并列，按约定选" : "选择"} ${axis}。平均损失为总方差减保留方差，即 ${vx} + ${vy} − ${Math.max(vx, vy)} = ${lost} 平方米。`,
            `The variances are ${a}² = ${vx} horizontally and ${b}² = ${vy} vertically. Cross terms cancel. ${tie ? "All directions tie, so use" : "Keep the axis"} ${axis}. Subtract retained variance from total variance to get ${vx} + ${vy} − ${Math.max(vx, vy)} = ${lost} m².`,
          ),
          traps: [
            [
              vx + vy,
              t(
                "这是所有方向合起来的总方差。投影还保留了一部分。",
                "That is the total variance. Projection preserves part of it.",
              ),
            ],
            ...(tie
              ? [
                  [
                    0,
                    t(
                      "各方向损失相等，不代表每个点都落在直线上。试着看另两角。",
                      "Equal losses do not put every point on the line. Look at the other two corners.",
                    ),
                  ],
                ]
              : [
                  [
                    Math.max(vx, vy),
                    t(
                      "这是保留的方差。题目问丢掉的部分，还要注意求的是每点平均。",
                      "That is the retained variance. Find the part lost and use the mean per point.",
                    ),
                  ],
                ]),
          ],
        },
        {
          ask: t(
            "在选定的线上，左右两组各用本组投影点的均值作中心。分组不变，四点到各自中心的距离平方总和是多少？",
            "On the chosen line, use each group's mean projected position as its center. With memberships fixed, what is the sum of squared distances to those centers?",
          ),
          answer: total,
          unit: "m²",
          digits: 0,
          hint: tie
            ? t(
                "用单位方向量出坐标 z = (x + y) ÷ √2。先算左侧两个 z 的均值，再看各点离它多远。",
                "Use the unit direction to get z = (x + y) ÷ √2. Average the two western z values, then measure distances from that mean.",
              )
            : t(
                "只保留选定方向的坐标。分别平均 A 与 B、C 与 D 的投影，最后四个距离平方直接相加。",
                "Keep only the chosen coordinate. Average A with B and C with D separately. Add the four squared distances.",
              ),
          solution: [
            t(
              "保留 x 后，左侧是 −3、−3，右侧是 3、3。两组中心分别是 −3 和 3，每个点都在本组中心，平方和为 4 × 0² = 0。",
              "Keeping x gives −3, −3 in the west and 3, 3 in the east. The centers are −3 and 3. Every point hits its center, so the sum is 4 × 0² = 0.",
            ),
            t(
              "保留 y 后，两组都是 −4、4，组中心都在 0。每点离中心 4 米，平方和为 4 × 4² = 64 平方米。",
              "Keeping y gives −4 and 4 in both groups. Both centers are 0. Each light is 4 m away, so the sum is 4 × 4² = 64 m².",
            ),
            t(
              "沿对角线量 z = (x + y) ÷ √2。左侧两点是 −3√2、0，右侧是 0、3√2。中心在各对正中，每个距离都是 3√2 ÷ 2，平方和为 4 × (3√2 ÷ 2)² = 18 平方米。",
              "Along the diagonal z = (x + y) ÷ √2. The west pair is −3√2 and 0, the east pair 0 and 3√2. Their midpoints put every light 3√2 ÷ 2 away. The sum is 4 × (3√2 ÷ 2)² = 18 m².",
            ),
          ][variant],
          traps: [
            [
              vertical ? 0 : 4 * vy,
              vertical
                ? t(
                    "若改按纵向分组可以做到零。题目要求仍使用原来的左右两组。",
                    "Regrouping by north and south could give zero. This question keeps the original east and west groups.",
                  )
                : tie
                  ? t(
                      "沿对角线量距离，需要用单位方向，把 x + y 除以 √2。直接用 x + y 会让距离平方放大一倍。",
                      "Use a unit direction along the diagonal. Divide x + y by √2. Using x + y alone doubles squared distances.",
                    )
                  : t(
                      "这是原平面上的组内平方和。先把点投到选定的直线上，再量组内距离。",
                      "That is the within-group sum on the original plane. Project first and use distances on the line.",
                    ),
            ],
            [
              total === 0 ? 4 * vx : within,
              total === 0
                ? t(
                    "你量到了全体的共同中心。这里每组各有一个中心。",
                    "That measures distances to the overall mean. Each group has its own center here.",
                  )
                : t(
                    "这是每个点的平均值。这里要四个点的总和。",
                    "That is the mean per point. This question asks for the sum over all four.",
                  ),
            ],
          ],
        },
      ],
      takeaway: [
        t(
          "纵向位置丢了，同组两点重合，左右两组仍各占一个位置。",
          "North and south collapse, but the two original groups still occupy distinct positions.",
        ),
        t(
          "保留方差最多的方向恰好丢掉了东西差别。若让 K-means 重新分组，它能改按纵向分。",
          "The largest variance hides the east–west distinction. Freeing K-means to reassign points allows a north–south split.",
        ),
        t(
          "方形沿任意方向的重建损失都相同。改选横轴，组内平方和会变为零，说明相同的重建损失可以保留不同的分组信息。",
          "Every line gives the same reconstruction loss for this square. Choosing x instead gives zero within-group error. Equal reconstruction losses can preserve different group information.",
        ),
      ][variant],
    };
  }
}
if (typeof module !== 'undefined') module.exports = practiceClassical;
