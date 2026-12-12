// Each table and worked solution is generated from the same small example.
function practiceNeural(chapter, variant, zh) {
  const t = (cn, en) => (zh ? cn : en);
  if (![0, 1, 2].includes(variant)) return null;
  const n = (x) => String(x).replace("-", "−");
  const factor = (x) => (x < 0 ? "(" + n(x) + ")" : n(x));
  const question = (ask, answer, hint, solution, traps, unit = "") => ({
    ask,
    answer,
    unit,
    digits: String(answer).split(".")[1]?.length ?? 0,
    hint,
    solution: zh ? solution.replace(/\.(?: |$)/g, "。") : solution,
    traps,
  });

  if (chapter === 7) {
    // First cross the activation threshold, then change only the negative slope.
    const rows = [
      [t("左鼓", "Left"), 3, variant === 0 ? 2 : 1],
      [t("右鼓", "Right"), 1, -1],
    ];
    const [, x, w] = rows[0],
      [, xr, wr] = rows[1];
    const leaky = variant === 2;
    const z = x * w + xr * wr - 3;
    const slope = z > 0 ? 1 : leaky ? 0.25 : 0;
    const h = z > 0 ? z : leaky ? 0.25 * z : 0;
    const score = 5 - 2 * h,
      error = score - 3;
    const gradient = error * -2 * slope * x || 0;
    const activation = leaky
      ? t(
          "h 用 Leaky ReLU，z 为负时取 0.25 × z，否则取 z。",
          "Use leaky ReLU for h. Take 0.25 × z if z is negative, otherwise z."
        )
      : t("h 用 ReLU，取 z 与 0 中较大的数。", "Use ReLU for h. Take the larger of z and 0.");
    const hidden = leaky ? "0.25 × " + factor(z) + " = " + n(h) : "max(0, " + n(z) + ") = " + n(h);
    const forward = `z = ${x} × ${w} + ${xr} × ${factor(wr)} − 3 = ${n(z)}. h = ${hidden}. s = 5 − 2 × ${factor(h)} = ${n(score)}.`;
    const backward = `(${n(score)} − 3) × (−2) × ${slope} × ${x} = ${n(gradient)}.`;
    const scoreTraps = [
      [
        [
          2,
          t(
            "这是隐藏层的输出 h。还要把 h 放进计分式。",
            "That is h, the hidden output. Apply the scoring rule to h."
          ),
        ],
        [
          9,
          t(
            "计分时 h 越大，扣得越多。检查 2 × h 前的符号。",
            "A stronger hidden response costs more points. Check the sign in front of 2 × h."
          ),
        ],
        [
          -5,
          t(
            "两项乘积加完后，还要减去 3，再送进 ReLU。",
            "Subtract 3 after adding the two products, before applying ReLU."
          ),
        ],
      ],
      [
        [
          0,
          t(
            "ReLU 的输出确实是 0。别忘了计分式里还有起始分数。",
            "ReLU does output 0. Remember the starting points in the score formula."
          ),
        ],
        [
          7,
          t(
            "这相当于直接把负的 z 放进计分式。先让它经过 ReLU。",
            "This passes a negative z straight to the score. Apply ReLU first."
          ),
        ],
        [
          1,
          t(
            "这个结果漏掉了偏置。乘积相加后，先减去 3。",
            "That skips the bias. Subtract 3 after adding the products."
          ),
        ],
      ],
      [
        [
          5,
          t(
            "普通 ReLU 会这样打分。这次负半轴仍能通过四分之一的信号。",
            "Ordinary ReLU would give this score. Here one quarter of a negative input gets through."
          ),
        ],
        [
          7,
          t(
            "负输入要先乘以 0.25，再参与计分。",
            "Scale a negative input by 0.25 before computing the score."
          ),
        ],
        [
          4.5,
          t(
            "保留负号。计分式里减去一个负数，得分会变高。",
            "Keep the negative sign. Subtracting a negative number raises the score."
          ),
        ],
      ],
    ][variant];
    const gradientTraps = [
      [
        [
          4,
          t(
            "你已算到 z 的梯度。如果左鼓的权重增加 0.1，z 会增加多少？",
            "That is the gradient at z. If the left weight rises by 0.1, how much does z change?"
          ),
        ],
        [
          -6,
          t(
            "漏掉了计分层。s 对 h 的斜率是 −2。",
            "Include the score layer. Its slope with respect to h is −2."
          ),
        ],
        [
          -12,
          t(
            "损失对分数的导数是分数减目标。权重更新时才再减去梯度乘学习率。",
            "Differentiate as score minus target. Subtract the scaled gradient only during the update."
          ),
        ],
      ],
      [
        [
          -12,
          t(
            "你乘了计分斜率和左鼓力度。中间还要乘 ReLU 在这个 z 处的斜率。",
            "You included the score slope and hit strength. Include the ReLU slope at this z too."
          ),
        ],
        [
          -4,
          t(
            "这是传回 h 的梯度。继续经过 ReLU，再回到左鼓权重。",
            "This is the gradient at h. Continue through ReLU to the left weight."
          ),
        ],
        [
          2,
          t(
            "这是分数与目标之差。还要经过计分层和隐藏层，才能把它传回权重。",
            "That is the score error. Trace the score back through the hidden unit to the weight."
          ),
        ],
      ],
      [
        [
          0,
          t("负输入仍有斜率。这里用的是 Leaky ReLU。", "A negative input still has a slope with leaky ReLU."),
        ],
        [
          -15,
          t(
            "前向用了 0.25，反向也要乘一次这个斜率。",
            "The forward pass used 0.25. Include that slope in the backward pass too."
          ),
        ],
        [
          -1.25,
          t(
            "这是 z 的梯度。权重每变一点，z 的变化还取决于左鼓力度。",
            "This is the gradient at z. The left hit strength also scales the effect of the weight."
          ),
        ],
        [
          3.75,
          t(
            "负半轴上 h 是负数，斜率 0.25 却是正数。反传用斜率。",
            "On the negative branch, h is negative but its slope is positive 0.25. Backprop uses the slope."
          ),
        ],
      ],
    ][variant];
    return {
      title: t("左鼓的权重怎样影响这一拍的得分？", "How does weighting the left drum change the score?"),
      prompt: t(
        "节奏游戏读入两只鼓的敲击力度。把表中两项 x × w 相加再减 3，得到 z。" +
          activation +
          "得分 s = 5 − 2 × h，目标是 3 分，损失为 (s − 3)² / 2。",
        "A rhythm game reads two drum hits. Add the two x × w products and subtract 3 to get z. " +
          activation +
          " The score is s = 5 − 2 × h, the target is 3 points and the loss is (s − 3)² / 2."
      ),
      head: [t("鼓", "Drum"), t("力度 x", "Hit x"), t("权重 w", "Weight w")],
      rows,
      meters: [2],
      questions: [
        question(
          t("这一拍的得分 s 是多少？", "What is the score s for this beat?"),
          score,
          t(
            "先算 z，判断落在哪段，再依次算 h 和 s。",
            "Calculate z, select the activation branch, then compute h and s."
          ),
          forward,
          scoreTraps,
          t("分", "pt")
        ),
        question(
          t(
            "保持右鼓权重不变，当前损失对左鼓权重的导数是多少？请保留正负号。",
            "Hold the right weight fixed. What is the signed derivative of the loss with respect to the left weight?"
          ),
          gradient,
          t(
            "从 s − 3 出发，依次乘计分斜率、激活斜率和左鼓力度。",
            "Start with s − 3. Multiply by the score slope, activation slope and left hit strength."
          ),
          t(
            "损失对 s 的导数是 " +
              n(error) +
              "。计分斜率是 −2，激活斜率是 " +
              slope +
              "。相乘再乘左鼓力度，得到 ",
            "The derivative at s is " +
              n(error) +
              ". The score slope is −2 and the activation slope is " +
              slope +
              ". Include the left hit strength to get "
          ) + backward,
          gradientTraps
        ),
      ],
      takeaway: [
        t(
          "左鼓权重越大，这一拍扣分越多。得分已低于目标，继续加大权重会让损失上升。",
          "A larger left weight costs more points here. The score is already below target, so that raises the loss."
        ),
        t(
          "分数偏高，权重却收不到信号。把负半轴改成有斜率的直线，误差就能传回来。",
          "The score is too high, yet the weight gets no signal. A nonzero slope on the negative side would let the error through."
        ),
        t(
          "这里稍微增大左鼓权重能降低损失。换回普通 ReLU，这条梯度路径就会被截断。",
          "Here a small increase in the left weight reduces the loss. With ordinary ReLU this gradient path would be blocked."
        ),
      ][variant],
    };
  }

  if (chapter === 8) {
    // Separate the per-batch gradient buffer from the optimizer's persistent velocity.
    const stale = variant === 1;
    const rows = [
      [1, 1, 4],
      [2, variant === 2 ? 3 : 1, -2],
    ];
    const [g1, g2] = rows.map(([, a, d]) => d * (1 + a));
    const [, a2, d2] = rows[1];
    const buffer = (stale ? g1 : 0) + g2;
    const v1 = g1,
      w1 = 6 - 0.25 * v1;
    const v2 = 0.75 * v1 + buffer,
      w2 = w1 - 0.25 * v2;
    const previous = stale ? g1 : 0;
    const rule = stale
      ? t(
          "第二批前忘了清空 G，G 和 v 都沿用第一批的值。",
          "Before batch 2, G was left uncleared. Both G and v carry over."
        )
      : t("第二批前清空 G，保留 v。", "Before batch 2, clear G and keep v.");
    const fresh = `${n(d2)} × (1 + ${a2}) = ${n(g2)}`;
    const cache = `G = ${previous} + ${factor(g2)} = ${n(buffer)}.`;
    const steps = `v = 0.75 × ${v1} + ${factor(buffer)} = ${n(v2)}. w = ${w1} − 0.25 × ${factor(v2)} = ${w2}.`;
    const bufferTraps = [
      [
        stale ? g2 : g1 + g2,
        stale
          ? t(
              "这是本批新算的梯度。还要加上没清掉的第一批梯度。",
              "This is the fresh gradient. Add the first batch’s gradient still in G."
            )
          : t(
              "这里把两批相加了。第二批开始前，第一批梯度已经从 G 中清掉。",
              "That adds both batches. G was cleared before the second batch."
            ),
      ],
      [
        stale ? 2 : d2,
        stale
          ? t(
              "你加的是两批传到 z 的导数。先把每批导数乘上各自的 1 + a。",
              "This adds derivatives at z. Multiply each one by its own 1 + a before adding."
            )
          : t(
              "这是损失对 z 的导数 d。两条路径都用到了 w，要把它们的斜率加起来。",
              "That is d at z. Both paths use w, so add their slopes before passing d back."
            ),
      ],
      variant === 2
        ? [
            d2 * a2,
            t(
              "只算了 a × w 分支。直接经过 w 的路径还贡献一个 d。",
              "That uses only the a × w branch. The direct w path contributes one more d."
            ),
          ]
        : [
            v2,
            t(
              "这个数已经包含动量。G 先接收梯度，然后才用来更新 v。",
              "That includes momentum. G collects gradients first and is then used to update v."
            ),
          ],
    ];
    const otherBuffer = g2 + (stale ? 0 : g1);
    return {
      title: t(
        "换到第二张照片，亮度参数会往哪边走？",
        "Which way will the brightness setting move on the second photo?"
      ),
      prompt: t(
        "每批一张照片。亮度修正量 z = w + a × w，每张照片的 a 已给定，d 是损失对 z 的导数。初始 w = 6，梯度缓存 G 和动量 v 都为 0。每批先把损失对 w 的导数加进 G，再依次更新 v = 0.75 × v + G，w = w − 0.25 × v。" +
          rule,
        "Each batch holds one photo. Its brightness correction is z = w + a × w. The factor a is fixed per photo and d is the loss derivative at z. Start with w = 6 and both gradient buffer G and momentum v at 0. Each batch adds its loss derivative at w to G, then updates v = 0.75 × v + G and w = w − 0.25 × v, in that order. " +
          rule
      ),
      head: [t("批次", "Batch"), "a", t("上游导数 d", "Derivative d")],
      rows,
      meters: [2],
      questions: [
        question(
          t(
            "第二批反传完、更新动量之前，梯度缓存 G 里是多少？",
            "After batch 2 backpropagates, what is in G just before momentum is updated?"
          ),
          buffer,
          t(
            "w 增加一点，直接路径和乘以 a 的路径各会让 z 增加多少？再检查缓存有没有清空。",
            "How do the direct and scaled paths change z when w increases? Then check whether G was cleared."
          ),
          t(
            "每批新增梯度是 d × (1 + a)。第一批 4 × (1 + 1) = 8，第二批 " +
              fresh +
              "。" +
              (stale ? "保留前一批的 8，" : "清空缓存后从 0 开始，"),
            "Each fresh gradient is d × (1 + a). Batch 1 gives 4 × (1 + 1) = 8 and batch 2 gives " +
              fresh +
              ". " +
              (stale ? "Carry over the previous 8. " : "The cleared buffer starts at 0. ")
          ) + cache,
          bufferTraps
        ),
        question(
          t("两批都更新完后，亮度参数 w 是多少？", "What is the brightness parameter w after both updates?"),
          w2,
          t(
            "先算第一批后的 w 和 v。第二批要将旧 v 乘以 0.75，再加上此时的 G。",
            "Find w and v after batch 1. Multiply that v by 0.75 and add the current G for batch 2."
          ),
          t(
            "第一批 v = 8，w = 6 − 0.25 × 8 = 4。第二批 G = " + n(buffer) + "，因此 ",
            "After batch 1, v = 8 and w = 6 − 0.25 × 8 = 4. Batch 2 has G = " + n(buffer) + ", giving "
          ) + steps,
          [
            [
              w1 - 0.25 * buffer,
              t(
                "你直接用了 G 更新权重。旧动量还有四分之三会带到这一步。",
                "This updates the weight using G alone. Three quarters of the old momentum still carry over."
              ),
            ],
            [
              w1 - 0.25 * (0.75 * v1 + otherBuffer),
              stale
                ? t(
                    "这是假设清空 G 的结果。这里漏清了一次，第一批梯度还留在 G 中。",
                    "That would follow from clearing G. Here the first gradient was left in the buffer."
                  )
                : t(
                    "检查第一批梯度是否算了两次。它留在动量里，已经从 G 清掉了。",
                    "Check for double counting. The first gradient survives in momentum but was cleared from G."
                  ),
            ],
            [
              w1 + 0.25 * v2,
              t(
                "检查最后一步的符号。从第一批结束时的 w 减去 0.25 × v。",
                "Check the final sign. Subtract 0.25 × v from the weight after batch 1."
              ),
            ],
          ]
        ),
      ],
      takeaway: [
        t(
          "第二批的新梯度已经变负，旧动量仍让参数继续减小。只有反向信号足够大，方向才会改变。",
          "The fresh gradient is negative but momentum keeps pushing w down. A stronger opposing signal can reverse it."
        ),
        t(
          "第一批既通过动量影响第二批，又在缓存里多算了一次。清掉 G 仍能保留动量。",
          "The first gradient enters through momentum and again through G. Clearing G would still preserve momentum."
        ),
        t(
          "直接路径和放大分支的导数相加。第二张照片的 a 更大，反向信号足以压过旧动量。",
          "The direct and scaled slopes add. A larger a on the second photo makes its gradient strong enough to reverse momentum."
        ),
      ][variant],
    };
  }

  if (chapter === 9) {
    // Keep the same two strips. Reverse time or change the spatial pooling rule.
    const rising = [1, 4, 5, 5],
      falling = [5, 7, 3, 3];
    const reverse = variant === 1,
      mean = variant === 2;
    const [one, two] = reverse ? [falling, rising] : [rising, falling];
    const rows = one.map((value, i) => [i + 1, value, two[i]]);
    function response(x) {
      const a = x[2] - x[0],
        b = x[3] - x[1];
      const pooled = mean ? (a + b) / 2 : Math.max(a, b);
      const combine = mean ? `(${n(a)} + ${factor(b)}) / 2` : `max(${n(a)}, ${n(b)})`;
      return {
        pooled,
        work: `${x[2]} − ${x[0]} = ${n(a)}, ${x[3]} − ${x[1]} = ${n(b)}. ${combine} = ${n(pooled)}.`,
      };
    }
    const first = response(one),
      second = response(two);
    const p1 = first.pooled,
      p2 = second.pooled,
      m2 = 0.5 * p1 + p2;
    const poolName = mean ? t("平均池化", "mean pooling") : t("最大池化", "max pooling");
    const poolTraps = [
      [
        [
          2.5,
          t(
            "你求了两个响应的平均值。这次要保留较大的一个。",
            "That averages the two responses. This round keeps the larger one."
          ),
        ],
        [
          1,
          t(
            "这是右边窗口的响应。还要与左边窗口的结果比较。",
            "This is the response on the right. Compare it with the one on the left."
          ),
        ],
        [
          5,
          t(
            "先把像素换成两个差值，再从中选一个。直接取最亮的像素或把差值相加都会得到 5。",
            "Compute two differences and select one. Both the brightest raw pixel and the sum of the differences give 5."
          ),
        ],
        [
          -1,
          t(
            "检查相减的方向。核在右端乘 1，左端乘 −1。",
            "Check the subtraction order. The kernel gives +1 to the right end and −1 to the left."
          ),
        ],
      ],
      [
        [
          0,
          t(
            "这里保留负响应，没有 ReLU 把它截成 0。",
            "Negative responses are allowed. There is no ReLU to clip them at zero."
          ),
        ],
        [
          -4,
          t(
            "这个响应的绝对值较大，但在数轴上它更靠左。",
            "This has larger magnitude but lies farther left on the number line."
          ),
        ],
        [
          4,
          t(
            "两个窗口的右端都比左端暗。请保留右减左的符号，再取较大的响应。",
            "Both patches are darker at the right endpoint. Keep the signs before taking the maximum."
          ),
        ],
        [
          -3,
          t(
            "你算了平均值。本次要求最大值，即数轴上更靠右的一个。",
            "That is the mean. Take the response farther right on the number line."
          ),
        ],
      ],
      [
        [
          4,
          t(
            "这是较大的响应。现在两个窗口各占一半。",
            "That is the larger response. Here each patch has equal weight."
          ),
        ],
        [
          5,
          t(
            "两个差值相加后，还要除以窗口个数。",
            "Divide the sum of the differences by the number of windows."
          ),
        ],
        [
          -2.5,
          t(
            "先核对减法。每个窗口的右端像素减去左端像素。",
            "Check the order. Subtract the left endpoint from the right endpoint in each patch."
          ),
        ],
      ],
    ][variant];
    return {
      title: t("看过两帧明暗变化，记忆里还剩多少？", "What does the camera remember after two frames?"),
      prompt: t(
        "每帧拍一行 4 个像素，表中位置 1 到 4 从左到右。每帧用核 [−1, 0, 1] 从左向右滑动，不翻核，步幅 1，不填充。两个响应保留正负号，做" +
          poolName +
          "得到 p。记忆 m 从 0 开始，每帧先把旧值减半，再加上本帧的 p。",
        "Each frame has four pixels in a row, numbered 1 to 4 from left to right. Slide [−1, 0, 1] across each frame without flipping it, with stride 1 and no padding. Apply " +
          poolName +
          " to the two signed responses to get p. Memory m starts at 0. Each frame halves the old memory, then adds its own p."
      ),
      head: [t("位置", "Pixel"), t("第 1 帧", "Frame 1"), t("第 2 帧", "Frame 2")],
      rows,
      meters: [1, 2],
      questions: [
        question(
          t("第 1 帧经过" + poolName + "得到的 p 是多少？", "What is p after " + poolName + " in frame 1?"),
          p1,
          t(
            "分别取位置 1 到 3、2 到 4。每次只用窗口的两个端点做右减左。",
            "Use positions 1 to 3 and 2 to 4. Subtract the left endpoint of each window from its right endpoint."
          ),
          t("第 1 帧按窗口计算，再池化。", "Compute both windows in frame 1 and then pool. ") + first.work,
          poolTraps
        ),
        question(
          t(
            "按表中帧序更新两次，最后的记忆 m 是多少？",
            "What is the final memory m after the two frames in order?"
          ),
          m2,
          t(
            "先算第 2 帧的 p。到这一步，只有第 1 帧写入的值经历过一次减半。",
            "Compute p for frame 2. Only the value written in frame 1 has been halved by this point."
          ),
          t(
            "第 1 帧写入 " + n(p1) + "。第 2 帧先算 ",
            "Frame 1 stores " + n(p1) + ". For frame 2, compute "
          ) +
            second.work +
            ` m = 0.5 × ${factor(p1)} + ${factor(p2)} = ${n(m2)}.`,
          [
            [
              p1 + p2,
              t(
                "这是直接相加的结果。旧记忆进入下一帧时只保留一半。",
                "That simply adds both frames. Only half of the old memory survives."
              ),
            ],
            [
              p2,
              t(
                "这是第 2 帧单独的响应。还要加上第 1 帧留下的部分。",
                "That is frame 2 alone. Include the surviving part of frame 1."
              ),
            ],
            [
              0.5 * p2 + p1,
              t(
                "交换两帧才会得到这个数。先来的信号要多经历一次减半。",
                "That reverses the frame order. The earlier signal goes through one more halving."
              ),
            ],
            mean
              ? [
                  0,
                  t(
                    "两帧都用最大池化才会抵消。这次要保留每帧两个窗口的平均值。",
                    "The signals would cancel with max pooling. Use the mean of both windows for each frame."
                  ),
                ]
              : [
                  6,
                  t(
                    "这相当于在每帧选绝对值最大的响应再去掉负号。这里要比较带符号的数。",
                    "That pools the absolute values of the responses. Compare the signed numbers in each frame."
                  ),
                ],
          ]
        ),
      ],
      takeaway: [
        t(
          "最后的记忆虽然为零，两帧都有响应。第一帧留下的正信号恰好抵消了第二帧的负信号。",
          "Both frames produced a signal. Half of the first frame’s positive response exactly cancels the second frame’s negative response."
        ),
        t(
          "第一帧的负响应先衰减，第二帧的正响应完整写入。交换帧序会改变最终记忆。",
          "The negative first response fades before the positive one arrives in full. Reversing time changes the final memory."
        ),
        t(
          "平均池化会保留第二个窗口的影响。时间更新规则没变，空间上的取舍已经改变了结果。",
          "Averaging keeps both patches in the calculation. That changes the final memory even though the update rule stays the same."
        ),
      ][variant],
    };
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = practiceNeural;
