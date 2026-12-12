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
      title: t("找流星，换个门槛能少扣分吗？", "Can a different cutoff save points on meteor photos?"),
      prompt: t(
        `相机给夜空照片打分，表里是逐张核实后的张数。达到 ${start} 分就保留，恰好达标也算。误选一张扣 1 分，漏掉一张流星照扣 ${miss} 分，选对或排除正确都不扣分。`,
        `A camera scores night photos. The table gives verified counts. Keep scores of ${start} or higher, including ties. Lose 1 point per false pick and ${miss} per missed meteor photo. Correct decisions cost nothing.`,
      ),
      head: [t("分数", "Score"), t("有流星", "Meteor"), t("无流星", "No meteor")],
      rows,
      meters: [1, 2],
      questions: [
        {
          ask: t(
            `门槛为 ${start} 时，保留的照片中百分之几真的有流星？`,
            `At cutoff ${start}, what percentage of kept photos actually show a meteor?`,
          ),
          answer: precision,
          unit: "%",
          digits: 0,
          hint: t(
            "圈出达标的行。分母包含这些行里两列的照片，分子只数有流星的。",
            "Circle the qualifying rows. Count both photo columns in the denominator and just the meteor column in the numerator.",
          ),
          solution: t(
            `保留 ${old.tp} 张流星照和 ${old.fp} 张其他照片，共 ${n} 张。精确率为 ${old.tp} ÷ ${n} × 100% = ${precision}%。`,
            `We kept ${old.tp} meteor photos and ${old.fp} others, ${n} in all. Precision is ${old.tp} ÷ ${n} × 100% = ${precision}%.`,
          ),
          traps: [
            [
              recall,
              t(
                "你算的是召回率，分母用了全部流星照。这里问的是入选照片里流星照的占比。",
                "That gives recall. It divides by all meteor photos. Here the denominator is all kept photos.",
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
                "这是入选的流星照张数。还要除以保留总数，再换成百分数。",
                "That counts true picks. Divide by all kept photos and convert to a percentage.",
              ),
            ],
          ],
        },
        {
          ask: t(
            `把门槛改为 ${next} 分，同一批照片总共要扣多少分？`,
            `Change the cutoff to ${next}. How many points do we lose on the same photos in total?`,
          ),
          answer: revised.loss,
          unit: t("分", "pts"),
          digits: 0,
          hint: t(
            "门槛及以上只数误选，门槛以下只数漏选。两种错误分别计价。",
            "At or above the cutoff count false picks. Below it count misses. Apply the cost of each kind separately.",
          ),
          solution: t(
            `新门槛误选 ${revised.fp} 张，漏掉 ${revised.fn} 张。扣 ${revised.fp} + ${miss} × ${revised.fn} = ${revised.loss} 分。原来扣 ${old.fp} + ${miss} × ${old.fn} = ${old.loss} 分。`,
            `We mistakenly keep ${revised.fp} and miss ${revised.fn}. Loss is ${revised.fp} + ${miss} × ${revised.fn} = ${revised.loss} points. Previously it was ${old.fp} + ${miss} × ${old.fn} = ${old.loss}.`,
          ),
          traps: [
            [
              revised.fp,
              t(
                "这只计入了误选。还要检查门槛以下有多少张流星照。",
                "That covers false picks alone. Check for meteor photos below the cutoff too.",
              ),
            ],
            [
              revised.fp + revised.fn,
              t(
                `你数出了错误总张数。漏掉一张要扣 ${miss} 分。`,
                `That counts errors. Each missed meteor photo costs ${miss} points.`,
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
          "放进 60 分这一档，多误选 5 张，却找回 3 张流星照，省下 9 分，净少扣 4 分。",
          "Keeping photos that score 60 adds 5 false picks but recovers 3 meteor photos worth 9 points. The net saving is 4.",
        ),
        t(
          "60 分这一档仍能找回 3 张流星照，但现在还带进 15 张其他照片。多扣的 15 分超过省下的 9 分。",
          "Keeping photos that score 60 still recovers 3 meteor photos. It now adds 15 others, costing more than the 9 points saved.",
        ),
        t(
          "排除 60 分这一档少误选 15 张，却多漏 3 张。每漏一张扣 5 分时两种门槛打平。",
          "Dropping photos that score 60 avoids 15 false picks and adds 3 misses. At 5 points per miss the cutoffs tie.",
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
    const label = t("厘米", "cm");
    return {
      title: t("加一棵树，豆苗的预计长高量会变大吗？", "Will a second tree raise the growth estimate?"),
      prompt: t(
        `用每天日照时长预测豆苗一周长高多少厘米。两棵树都看四盆苗，日照不超过切分点的归左组，其余归右组。第一棵切在 2 小时，预测组内平均长高量。第二棵切在 ${split} 小时，预测组内平均残差。每盆的残差是实测减第一棵的预测。`,
        `Predict weekly growth in cm from daily sun. Both trees use all four plants. Sun hours at or below the split go left, the rest go right. The first tree splits at 2 hours and predicts each group's mean growth. The second splits at ${split} hours and predicts each group's mean residual. Each residual is observed growth minus the first prediction.`,
      ),
      head: [t("日照 (h)", "Sun (h)"), t("长高 (cm)", "Growth (cm)")],
      rows,
      meters: [1],
      questions: [
        {
          ask: t(
            `新苗每天晒 ${query} 小时，第一棵树预测一周长高多少？`,
            `For a new plant with ${query} hours of sun per day, how much weekly growth does the first tree predict?`,
          ),
          answer: initial,
          unit: label,
          digits: 0,
          hint: t(
            "先按第一棵树的切分点找同组的所有苗。同组的新苗共用一个预测。",
            "Find every plant on the same side of the first split. New plants on that side share one prediction.",
          ),
          solution: t(
            `${query} 小时落在${query <= 2 ? "左" : "右"}组，组内长高量为 ${group.join("、")} 厘米。均值是 (${group.join(" + ")}) ÷ 2 = ${initial} 厘米。`,
            `The ${query}-hour plant goes ${query <= 2 ? "left" : "right"}. Growth in that leaf averages (${group.join(" + ")}) ÷ 2 = ${initial} cm.`,
          ),
          traps: [
            [
              raw,
              t(
                "这是日照完全相同的那一盆的记录。树的叶子还包含另一盆，要一起求平均。",
                "That is the observation with exactly the same sun. The leaf includes a second plant. Average both.",
              ),
            ],
            [
              other,
              t(
                "算到另一片叶子去了。日照恰好 2 小时的归左，超过 2 小时才归右。",
                "That is the opposite leaf. Exactly 2 hours goes left. Only longer exposures go right.",
              ),
            ],
            [
              group[0] + group[1],
              t(
                "这是叶内长高量之和。再除以这片叶子的样本数。",
                "That is the leaf total. Divide by the number of plants in this leaf.",
              ),
            ],
          ],
        },
        {
          ask: t(
            `对同一棵日照 ${query} 小时的新苗，在第一棵树的预测上加第二棵树输出的一半，得到多少厘米？`,
            `For the same ${query}-hour plant, add half the second tree's output to the first prediction. How many cm does that give?`,
          ),
          answer: improved,
          unit: label,
          digits: Number.isInteger(improved) ? 0 : 1,
          hint: t(
            "为每盆苗分别算残差，再看新苗和哪些苗落在第二棵树的同一片叶子里。",
            "Compute each plant's residual using its own first leaf. Then find which plants share the new plant's second leaf.",
          ),
          solution: t(
            `第一棵树左组猜 ${first(1)}，右组猜 ${first(6)}。第二棵取日照 ${hours} 小时的行，残差均值为 ${sum} = ${signed(delta)}。最后 ${update} = ${improved} 厘米。`,
            `The first tree predicts ${first(1)} on the left and ${first(6)} on the right. For sun hours ${hours}, the second leaf has mean residual ${sum} = ${signed(delta)}. Finally ${update} = ${improved} cm.`,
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
                "你把实测长高量又用了一遍。第二棵树学的是第一棵树还差多少。",
                "That reuses the observed growth. The second tree learns how much the first tree missed.",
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
          "日照 4 小时的苗在第一棵树走右边，在第二棵树恰好走左边。切分点换了，参与平均的样本也跟着换了。",
          "Four hours goes right in the first tree and just makes the left leaf in the second. A new split changes who contributes to the average.",
        ),
        t(
          "第二棵树把 6 小时的苗单独分了出来。即使叶子里只剩一盆，半步修正也只补上原来差距的一半。",
          "The second tree isolates the six-hour plant. Even with one plant in the leaf, a half step closes only half the gap.",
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
        "把公园地图压成一条线，东西两组灯还分得开吗？",
        "Can a one-dimensional map keep the east and west lights apart?",
      ),
      prompt: t(
        "四盏灯的坐标以米计，平均位置在原点。用 PCA 选一条过原点的直线，让各点垂直投到线上后损失的距离平方和最小。若所有方向打平，选对角线 y = x。按原来的 x 分组，西边 A、B 一组，东边 C、D 一组。",
        "Four lights have coordinates in meters and mean position at the origin. Use PCA to choose a line through the origin minimizing the sum of squared perpendicular distances. If all directions tie, use y = x. Keep the original groups by x, A and B in the west, C and D in the east.",
      ),
      head: [t("灯", "Light"), "x (m)", "y (m)"],
      rows,
      meters: [1, 2],
      questions: [
        {
          ask: t(
            "把垂足当作重建位置，每盏灯的平均平方重建距离是多少？",
            "Reconstruct each light at its projection. What is the mean squared distance from the original positions?",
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
                      "That is the retained variance. Find the part lost and use the mean per light.",
                    ),
                  ],
                ]),
          ],
        },
        {
          ask: t(
            "在选定的线上，东西两组各用本组投影点的均值作中心。分组不变，四点到各自中心的距离平方总和是多少？",
            "On the chosen line, use each group's mean projected position as its center. With memberships fixed, what is the sum of squared distances to those centers?",
          ),
          answer: total,
          unit: "m²",
          digits: 0,
          hint: tie
            ? t(
                "用单位方向量出坐标 z = (x + y) ÷ √2。先算西边两个 z 的均值，再看各点离它多远。",
                "Use the unit direction to get z = (x + y) ÷ √2. Average the two western z values, then measure distances from that mean.",
              )
            : t(
                "只保留选定方向的坐标。分别平均 A 与 B、C 与 D 的投影，最后四个距离平方直接相加。",
                "Keep only the chosen coordinate. Average A with B and C with D separately. Add the four squared distances.",
              ),
          solution: [
            t(
              "保留 x 后，西边是 −3、−3，东边是 3、3。两组中心分别是 −3 和 3，每个点都在本组中心，平方和为 4 × 0² = 0。",
              "Keeping x gives −3, −3 in the west and 3, 3 in the east. The centers are −3 and 3. Every point hits its center, so the sum is 4 × 0² = 0.",
            ),
            t(
              "保留 y 后，两组都是 −4、4，组中心都在 0。每点离中心 4 米，平方和为 4 × 4² = 64 平方米。",
              "Keeping y gives −4 and 4 in both groups. Both centers are 0. Each light is 4 m away, so the sum is 4 × 4² = 64 m².",
            ),
            t(
              "沿对角线量 z = (x + y) ÷ √2。西边两点是 −3√2、0，东边是 0、3√2。中心在各对正中，每个距离都是 3√2 ÷ 2，平方和为 4 × (3√2 ÷ 2)² = 18 平方米。",
              "Along the diagonal z = (x + y) ÷ √2. The west pair is −3√2 and 0, the east pair 0 and 3√2. Their midpoints put every light 3√2 ÷ 2 away. The sum is 4 × (3√2 ÷ 2)² = 18 m².",
            ),
          ][variant],
          traps: [
            [
              vertical ? 0 : 4 * vy,
              vertical
                ? t(
                    "若改按南北分组可以做到零。题目要求仍使用原来的东西两组。",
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
                    "这是每盏灯的平均值。这里要四盏灯的总和。",
                    "That is the mean per light. This question asks for the sum over all four.",
                  ),
            ],
          ],
        },
      ],
      takeaway: [
        t(
          "南北位置丢了，同组两点重合，东西两组仍各占一个位置。",
          "North and south collapse, but the two original groups still occupy distinct positions.",
        ),
        t(
          "保留方差最多的方向恰好丢掉了东西差别。若让 K-means 重新分组，它能改按南北分。",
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
