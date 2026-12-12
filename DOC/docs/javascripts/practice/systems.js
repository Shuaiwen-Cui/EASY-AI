function practiceSystems(chapter, variant, zh) {
  const t = (cn, en) => (zh ? cn : en);
  if (![0, 1, 2].includes(variant)) throw new RangeError("Expected variant 0, 1 or 2");
  const exact = (n) => Number(n.toFixed(6));
  const num = (n) => String(exact(n)).replace("-", "−");
  const digits = (n) => String(exact(n)).split(".")[1]?.length || 0;

  if (chapter === 10) {
    // The decoder uses two positive weights at T=1. Their logs are its logits.
    const [first, third, future, temp] = [
      [8, 16, 11, 1],
      [4, 12, 14, 0.5],
      [1, 3, 11, 0.5],
    ][variant];
    const words = t(["我们", "一起", "看", "星星"], ["We", "both", "watch", "stars"]);
    const values = [first, 0, third, future],
      weights = [1, 2, 1, 6];
    const rows = words.map((word, i) => [`${i + 1} · ${word}`, weights[i], values[i]]);
    const visible = rows.slice(0, 3);
    const sum = visible.reduce((total, [, w, v]) => total + w * v, 0);
    const totalWeight = visible.reduce((total, [, w]) => total + w, 0);
    const allWeights = totalWeight + rows[3][1];
    const h = sum / totalWeight;
    const star = h ** (1 / temp),
      cloud = 2 ** (1 / temp);
    const chance = (100 * star) / (star + cloud);
    const wrongTemp = temp === 1 ? 0.5 : 1;
    const otherShare = (100 * h ** (1 / wrongTemp)) / (h ** (1 / wrongTemp) + 2 ** (1 / wrongTemp));
    const products = visible.map(([, w, v]) => `${w} × ${v}`).join(" + ");
    const read = `(${products}) ÷ (${visible.map(([, w]) => w).join(" + ")}) = ${sum} ÷ ${totalWeight} = ${h}`;
    const normalize = `${star} ÷ (${star} + ${cloud}) × 100% = ${chance}%`;
    const scale =
      temp === 1
        ? t(`温度为 1，保留原权重 ${h} 和 2。`, `At temperature 1 the weights stay at ${h} and 2. `)
        : t(
            `1 ÷ 0.5 = 2。两个权重都要平方，得到 ${h} × ${h} = ${star} 和 2 × 2 = 4。`,
            `1 ÷ 0.5 = 2. Square both weights to get ${h} × ${h} = ${star} and 2 × 2 = 4. `
          );
    return {
      title: t(
        "补写“我们一起看……”时，能偷看后面的词吗？",
        "Can we peek at the next word in “We both watch …”?"
      ),
      prompt: t(
        "训练一个玩具模型。第 3 个位置用因果注意力预测第 4 个词元。表里的权重已经取过指数，还没遮住未来，也没归一化。把能读到的值 V 按权重求平均，得到一个数 h。",
        "A toy model uses causal attention at position 3 to predict token 4. The table gives exponentiated weights before masking or normalization. Let h be the weighted mean of the visible values V."
      ),
      head: t(["位置与词元", "权重", "值 V"], ["Position · token", "Weight", "Value V"]),
      rows,
      meters: [2],
      questions: [
        {
          ask: t("第 3 个位置读出的 h 是多少？", "What is h at position 3?"),
          answer: h,
          unit: "",
          digits: 0,
          hint: t(
            "先把不能看的整行盖住。对剩余各行，分子累加权重乘值，分母累加权重。",
            "Cover the forbidden row first. For the rest, sum weight times value and divide by the total weight."
          ),
          solution: t(
            `第 3 个位置可以读自己和前文。只保留前 3 行，h = ${read}。`,
            `Position 3 can read itself and earlier positions. Keeping the first three rows gives h = ${read}.`
          ),
          traps: [
            [
              (sum + weights[3] * future) / allWeights,
              t(
                "这个平均读到了第 4 行。训练时知道答案，也要让预测位置看不到它。",
                "This average includes row 4. Even when the training data includes the answer, the predicting position cannot read it."
              ),
            ],
            [
              sum / allWeights,
              t(
                "只把未来的值改成了 0，它的权重还留在分母里。遮住一行时，分子和分母都要去掉它。",
                "The future value vanished but its weight stayed in the denominator. Remove the masked row from both sums."
              ),
            ],
            [
              sum / (totalWeight - weights[1]),
              t(
                "第 2 行的值是 0，权重却是 2。它能被读到，要计入总权重。",
                "Row 2 has value 0 and weight 2. It is visible, so its weight still belongs in the denominator."
              ),
            ],
            [
              sum,
              t(
                "你算出了加权和。再除以能读到的总权重才是加权平均。",
                "This is a weighted sum. Divide by the total visible weight to obtain the mean."
              ),
            ],
          ],
        },
        {
          ask: t(
            `候选只有“星星”和“云朵”。模型在温度 1 时给它们的输出权重分别是 h 和 2。现在 T = ${temp}，先把各自权重取 1/T 次方，再归一化。抽到“星星”的概率是多少？`,
            `Only “stars” and “clouds” are possible. Their output weights at temperature 1 are h and 2. At T = ${temp}, raise each weight to the power 1/T, then normalize. What is the chance of “stars”?`
          ),
          answer: chance,
          unit: "%",
          digits: 0,
          hint: t(
            "这里要重新分配两个候选词的概率。只用 h 和 2，先调温度，再把第一个新权重除以两个新权重的和。",
            "Use just h and 2 for this new distribution. Adjust both for temperature, then divide the first adjusted weight by their sum."
          ),
          solution: scale + normalize + t("。", "."),
          traps: [
            [
              100 - chance,
              t(
                "算到了“云朵”这一边。分子要用“星星”调温后的权重。",
                "That is the chance of “clouds”. Use the adjusted weight of “stars” in the numerator."
              ),
            ],
            [
              otherShare,
              temp === 1
                ? t(
                    "把权重平方相当于用了 0.5 的温度。这里温度是 1。",
                    "Squaring the weights would use temperature 0.5. Here the temperature is 1."
                  )
                : t(
                    "这是温度 1 的概率。只把两个权重都除以温度不会改变比例，要对两个权重分别取幂。",
                    "That is the probability at temperature 1. Dividing both weights by the same temperature preserves their ratio. Use powers instead."
                  ),
            ],
            [
              (100 * star) / cloud,
              t(
                "这个数比较了两个词的权重。求概率时，分母还要算上“星星”自己。",
                "That compares one weight with the other. The probability denominator must include “stars” too."
              ),
            ],
            [
              star > cloud ? 100 : 0,
              t(
                "只取第一名时会这样。按概率抽签时，两个正权重的词都有机会。",
                "That would follow from always picking the winner. When sampling, each token with positive weight has a chance."
              ),
            ],
          ],
        },
      ],
      takeaway:
        variant === 2
          ? t(
              "这次“星星”的权重较小。降温会把它的概率从三分之一压到五分之一。换掉第 4 行的值也帮不了它。",
              "This time “stars” has the lower weight. Cooling cuts its share from one third to one fifth. Editing the value in row 4 cannot help it."
            )
          : t(
              "改第 4 行的值不会改变 h。温度从 1 降到 0.5，取指数前的分数翻倍，权重就变成原来的平方，领先的“星星”更容易被抽中。",
              "Changing row 4 leaves h alone. Cooling from 1 to 0.5 doubles the scores before exponentiation. That squares the weights and favors the leader, “stars”."
            ),
    };
  }

  if (chapter === 11) {
    const [chest, old, fish, fruit, reward, epsilon] = [
      [4, 2, 4, 8, 4, 20],
      [5, 7, 4, 2, -1, 20],
      [4, 3, 8, 6, 1, 40],
    ][variant];
    const best = Math.max(fish, fruit);
    const target = reward + 0.5 * best;
    const updated = old + 0.5 * (target - old);
    const greedy = updated > chest;
    const chance = (greedy ? 100 - epsilon : 0) + epsilon / 2;
    const bridge = t("去桥头", "Go to B");
    const formula = `${num(reward)} + 0.5 × ${best} = ${target}`;
    const update = `${old} + 0.5 × (${target} − ${old}) = ${updated}`;
    const compare =
      updated === chest
        ? t(`两边都是 ${chest} 分，平手开箱。`, `Both estimates are ${chest}, so the tie goes to the chest. `)
        : greedy
          ? t(
              `去桥头的 ${updated} 分高于开箱的 ${chest} 分。`,
              `Going to B scores ${updated}, above the chest’s ${chest}. `
            )
          : t(
              `去桥头的 ${updated} 分低于开箱的 ${chest} 分。`,
              `Going to B scores ${updated}, below the chest’s ${chest}. `
            );
    const mix = `${greedy ? 100 - epsilon : 0}% + ${epsilon}% × ½ = ${chance}%`;
    return {
      title: t("这次走到了桥头，下次还会走这条路吗？", "You went to the bridge. Will you go there again?"),
      prompt: t(
        `寻宝时，起点 S 可以开箱结束或去桥头 B。表中是更新前的动作价值 Q。刚从 S 走到 B，这一步得了 ${num(reward)} 分。到了 B 还可以钓鱼或摘果。只做一次 Q-learning 更新，折扣因子和学习率都是 0.5。`,
        `In a treasure hunt, you can open a chest at S to end the game or go to the bridge B. The table shows old action values Q. The reward for moving from S to B was ${num(reward)}. You can still fish or pick fruit at B. Apply one Q-learning update with discount 0.5 and learning rate 0.5.`
      ),
      head: t(["位置", "动作", "旧 Q"], ["Cell", "Action", "Old Q"]),
      rows: [
        ["S", t("开箱", "Open chest"), chest],
        ["S", bridge, old],
        ["B", t("钓鱼", "Fish"), fish],
        ["B", t("摘果", "Pick fruit"), fruit],
      ],
      meters: [2],
      questions: [
        {
          ask: t("更新后，在 S 选“去桥头”的 Q 是多少？", "What is the updated Q for going from S to B?"),
          answer: updated,
          unit: t("分", "pts"),
          digits: 0,
          hint: t(
            "先用 B 的最大 Q 算目标。只给未来部分打折，再让刚选的动作从旧 Q 向目标走一半。",
            "Use the larger Q at B to form the target. Discount only the future part, then move the chosen action’s old Q halfway toward that target."
          ),
          solution: t(
            `B 的两项中较大的是 ${best}。目标为 ${formula}。从旧值 ${old} 更新，得到 ${update}。`,
            `The larger value at B is ${best}. The target is ${formula}. Starting from the old value ${old} gives ${update}.`
          ),
          traps: [
            [
              target,
              t(
                "这是目标值。学习率只有 0.5，旧估计和目标各占一半。",
                "That is the target. A learning rate of 0.5 gives equal weight to the old estimate and the target."
              ),
            ],
            [
              (old + reward + best) / 2,
              t(
                "你把下一格的最好估计全加上了。先把 B 的未来价值打折，再加这一步的奖励。",
                "That uses the full estimate at the next cell. Discount the future value at B before adding the reward for this step."
              ),
            ],
            [
              (old + reward) / 2,
              t(
                "如果到 B 就结束，这样更新就对了。这里 B 还有两个动作可选。",
                "That update would work if B ended the game. There are still two possible actions there."
              ),
            ],
          ],
        },
        {
          ask: t(
            `下次从 S 出发，用更新后的表。以 ${epsilon}% 的概率在两个动作中均匀抽一个，其余时候选 Q 较大的动作，平手开箱。最终去桥头的概率是多少？`,
            `Next time at S, use the updated table. With probability ${epsilon}% pick uniformly between both actions. Otherwise take the higher Q, breaking ties in favor of the chest. What is the total chance of going to B?`
          ),
          answer: chance,
          unit: "%",
          digits: 0,
          hint: t(
            "把选择分成两种情况。按最高估计选时会去桥头吗？随机抽时，去桥头占随机机会的几分之几？",
            "Separate the two cases. Does the greedy choice go to B? What share of random choices also go there?"
          ),
          solution:
            compare +
            t(
              `把去桥头的两部分概率相加，得到 ${mix}。`,
              `Add the greedy and random contributions to get ${mix}.`
            ),
          traps: [
            [
              100 - chance,
              t(
                "这是开箱的概率。比较 S 的两项时，用刚更新的估计，平手也按题目约定处理。",
                "That is the chance of opening the chest. Compare the updated entries at S and check the tie rule."
              ),
            ],
            [
              greedy ? 100 - epsilon : epsilon,
              greedy
                ? t(
                    "你只算了按最高估计选的部分。随机探索时也可能恰好选到桥头。",
                    "You counted only greedy choices. A random draw can also pick B."
                  )
                : t(
                    "这是进行随机探索的概率。随机选也会抽到开箱，不能把整份都给桥头。",
                    "That is the probability of exploring. A random draw can pick the chest too."
                  ),
            ],
            [
              50,
              t(
                "只在随机选择的分支里，两个动作才各有一半机会。还要计算另一个分支。",
                "The two actions split equally only on the random branch. Include the other branch too."
              ),
            ],
          ],
        },
      ],
      takeaway:
        updated === chest
          ? t(
              "平手规则也会影响行为。若把平手改成去桥头，两个 Q 都不变，去桥头的概率却会升到 80%。",
              "Tie rules affect behavior. Favoring B on a tie raises its chance to 80% without changing either Q."
            )
          : t(
              "折扣影响目标，学习率决定估计移动多少。若关掉探索，下次去桥头的概率就会变成 " +
                (greedy ? "100%" : "0%") +
                "。",
              "The discount affects the target. The learning rate controls the update size. Without exploration the next chance of going to B becomes " +
                (greedy ? "100%" : "0%") +
                "."
            ),
    };
  }

  if (chapter !== 12) throw new RangeError("Expected chapter 10, 11 or 12");
  // Each row gives photo count, queue time and execution time.
  const [smallShare, data] = [
    [
      50,
      [
        [8, 1, 3],
        [2, 5, 7],
        [2, 1, 2],
        [8, 6, 4],
      ],
    ],
    [
      25,
      [
        [5, 2, 3],
        [5, 4, 9],
        [8, 1, 3],
        [2, 5, 10],
      ],
    ],
    [
      80,
      [
        [7, 1, 4],
        [3, 3, 11],
        [6, 2, 2],
        [14, 7, 9],
      ],
    ],
  ][variant];
  const largeShare = 100 - smallShare;
  const names = t(["A 小图", "A 大图", "B 小图", "B 大图"], ["A small", "A large", "B small", "B large"]);
  const rows = data.map((row, i) => [names[i], ...row]);
  function means(i, serviceOnly = false) {
    const [[n, q, s], [m, r, v]] = data.slice(i, i + 2);
    const small = s + (serviceOnly ? 0 : q);
    const large = v + (serviceOnly ? 0 : r);
    const observed = exact((n * small + m * large) / (n + m));
    const matched = exact((smallShare * small + largeShare * large) / 100);
    return {
      observed,
      matched,
      equal: (small + large) / 2,
      rawCalc: `(${n} × (${q} + ${s}) + ${m} × (${r} + ${v})) ÷ ${n + m} = ${num(observed)}`,
      mixCalc: `${smallShare}% × ${small} + ${largeShare}% × ${large} = ${num(matched)}`,
    };
  }
  const a = means(0),
    b = means(2);
  const execA = means(0, true),
    execB = means(2, true);
  const gap = exact(b.observed - a.observed),
    fairGap = exact(b.matched - a.matched);
  const rawResult = `${num(b.observed)} − ${num(a.observed)} = ${num(gap)} ms`;
  const fairResult = `${num(b.matched)} − ${num(a.matched)} = ${num(fairGap)} ms`;
  const reversed = t(
    "减法方向反了。从新版 B 的时间里减掉旧版 A 的时间。",
    "Check the order. Subtract the old time A from the new time B."
  );
  const wait = t(
    "只计算了执行时间。用户从提交就开始等，排队时间也要加进去。",
    "That counts only execution. The user starts waiting at submission, so the time in the queue counts too."
  );
  return {
    title: t("换了新版滤镜，照片会更快出来吗？", "Will the new photo filter finish sooner?"),
    prompt: t(
      "用旧版 A 和新版 B 处理照片。每张照片先排队，再执行滤镜，除此没有其他耗时。后两列是每组每张照片的平均毫秒数。所有差值都按 B 减 A，正数表示新版更慢。",
      "Test the old filter A and new filter B. Each photo spends time in the queue and then runs through the filter. There are no other delays. The last two columns give mean times per photo in milliseconds. Use B minus A throughout. Positive means B is slower."
    ),
    head: t(["版本与图", "张数", "排队 ms", "执行 ms"], ["Photo", "Count", "Wait ms", "Run ms"]),
    rows,
    meters: [2, 3],
    questions: [
      {
        ask: t(
          "按两版各自处理的实际张数，每张照片平均总耗时的差是多少？",
          "Using each version’s actual photo counts, what is the difference in mean total time per photo?"
        ),
        answer: gap,
        unit: "ms",
        digits: digits(gap),
        hint: t(
          "先把同一行的两段时间加起来，再按张数加权。两版各自除以自己处理的总张数。",
          "Add the two times in each row. Weight by the photo counts and divide each version’s sum by its own total count."
        ),
        solution: t(
          `A 的均值为 ${a.rawCalc}。B 的均值为 ${b.rawCalc}。两者相减得到 ${rawResult}。`,
          `The mean for A is ${a.rawCalc}. For B it is ${b.rawCalc}. The difference is ${rawResult}.`
        ),
        traps: [
          [
            b.equal - a.equal,
            t(
              "这给了大小图各一半权重。检查每个版本实际处理了多少张小图和大图。",
              "That weights the two sizes equally. Check how many photos of each size each version actually handled."
            ),
          ],
          [exact(execB.observed - execA.observed), wait],
          [-gap, reversed],
        ],
      },
      {
        ask: t(
          `如果两版都处理 ${smallShare}% 小图、${largeShare}% 大图，各组每张照片的平均时间不变。此时 B 减 A 是多少？`,
          `Now both versions handle ${smallShare}% small and ${largeShare}% large photos. Keep each group’s mean times unchanged. What is the new difference B minus A?`
        ),
        answer: fairGap,
        unit: "ms",
        digits: digits(fairGap),
        hint: t(
          "想象给两个版本各发同一套 100 张照片。每种大小的照片都用新比例，单张的排队和执行时间沿用表中的数。",
          "Imagine sending both versions the same 100 photos. Use the new mix and keep the wait and run times for each size."
        ),
        solution: t(
          `按相同比例，A 的均值为 ${a.mixCalc}。B 的均值为 ${b.mixCalc}。差值是 ${fairResult}。`,
          `For this mix the mean for A is ${a.mixCalc}. For B it is ${b.mixCalc}. The difference is ${fairResult}.`
        ),
        traps: [
          [
            gap,
            t(
              "这还是原来两批照片的差。现在两个版本要用相同的大小图比例。",
              "That is the original difference. Both filters now receive the same mix of sizes."
            ),
          ],
          [exact(execB.matched - execA.matched), wait],
          [-fairGap, reversed],
        ],
      },
    ],
    takeaway: [
      t(
        "新版处理每种图都更快，但它收到的大图更多。给两版相同的图片比例，无论怎么配，新版都会更快。",
        "B is faster for each size but got more large photos. For any common mix of these two sizes, B wins."
      ),
      t(
        "新版每张小图快 1 毫秒，每张大图慢 2 毫秒。若两版各有三分之二的小图，这两项就会抵消。",
        "B saves 1 ms per small photo and costs 2 ms more per large one. At two thirds small photos for both, those effects cancel."
      ),
      t(
        "新版执行大图快了 2 毫秒，排队却多了 4 毫秒。若两版的大图占比都超过三分之一，旧版就会更快。",
        "B saves 2 ms running a large photo but adds 4 ms in the queue. If both mixes are over one third large, A wins."
      ),
    ][variant],
  };
}

if (typeof module !== 'undefined') module.exports = practiceSystems;
