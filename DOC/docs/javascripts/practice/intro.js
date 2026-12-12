// Chapter checks. All labels and intermediate values depend on the same inputs.
function practiceIntro(chapter, variant, zh) {
  const t = (cn, en) => zh ? cn : en;
  const num = n => (+n.toFixed(4)).toString().replace("-", "−");
  if (chapter === 1) {
    const [am,pm] = [[7,9],[1,9],[7,18]][variant];
    const a = am-3, b = pm-8, diff = b-a;
    return {
      title:t("周三的记录能改变周一的基准吗？","Can Wednesday change Monday’s baseline?"),
      prompt:t("记录每天上午和下午各读几页。周一、周二用来估计基准，周三留作测试。每列减去自己在训练日的平均值，只做中心化。",
        "Track pages read in the morning and afternoon. Estimate baselines on Monday and Tuesday. Hold Wednesday out. Center each column by subtracting its training mean."),
      head:t(["日期","上午","下午"],["Day","AM","PM"]),
      rows:[[t("周一","Mon"),2,6],[t("周二","Tue"),4,10],[t("周三","Wed"),am,pm]],
      meters:[1,2],
      questions:[
        {
          ask:t("上午这一列，训练时用几页作基准？","What is the training baseline for the morning column?"),
          answer:3,unit:t("页","pages"),digits:0,
          hint:t("沿一列往下看，到测试日之前停下。","Read down one column and stop before the test day."),
          solution:t("上午的两条训练记录是 2 和 4，平均为 (2 + 4) / 2 = 3 页。","The training mornings are 2 and 4. Their mean is (2 + 4) / 2 = 3 pages."),
          traps:[
            [(6+am)/3,t("周三也参与了平均。遮住最后一行，看看还剩哪两个上午。","This includes Wednesday. Cover the last row and count the two remaining mornings.")],
            [8,t("算到了下午这一列。上午也要用自己的均值。","That is the afternoon baseline. Use the morning column for this answer.")],
            [5.5,t("这把两个时段混在一起了。两列各需要一个数。","That pools the two times of day. Each column needs its own number.")],
          ],
        },
        {
          ask:t("周三中心化后，下午的值减去上午的值，结果是多少？","After centering Wednesday, what is the afternoon value minus the morning value?"),
          answer:diff,unit:t("页","pages"),digits:0,
          hint:t("先分别求两个训练均值。把它们减掉，再做下午减上午，保留负号。",
            "Find two training means, subtract each one from its own column, then take PM minus AM. Keep any minus signs."),
          solution:t(`下午基准是 (6 + 10) / 2 = 8。周三下午为 ${pm} − 8 = ${b}，上午为 ${am} − 3 = ${num(a)}。最后 ${b} − (${num(a)}) = ${num(diff)} 页。`,
            `The PM mean is (6 + 10) / 2 = 8. Wednesday gives ${pm} − 8 = ${b} in the afternoon and ${am} − 3 = ${num(a)} in the morning. Subtract to get ${b} − (${num(a)}) = ${num(diff)} pages.`),
          traps:[
            [pm-am,t("这是原始差。给两列减去同一个数，差就不会改变。检查两列各自的基准。","This is the raw difference. Subtracting one shared number would leave it unchanged. Check the two baselines.")],
            [-diff,t("顺序倒了。题目问下午比上午多出多少。","Check the subtraction order. Start from the afternoon.")],
            [diff*2/3,t("这个结果符合把周三也纳入两个均值的算法。先锁定训练日。","This matches including Wednesday in both means. Lock the training days first.")],
          ],
        },
      ],
      takeaway:t("比较三组数据。周三的数会改变居中后的差值，却都不该改写前两天定下的基准。","Compare the three tables. Wednesday’s values change the centered difference. Both baselines stay fixed."),
    };
  }
  if (chapter === 2) {
    const sunny = variant===1 ? .5 : .8;
    const d = variant===2 ? -1 : 1;
    const a = d-3, b = 3*d+1;
    const slope=sunny*a+(1-sunny)*b, change=slope*.1;
    const z = num(d), p = num(sunny), q = num(1-sunny);
    return {
      title:t("晴天更准，平均误差也会下降吗？","Better on sunny days. Better on average?"),
      prompt:t(`预测骑车用时。表里是两种天气的损失对参数 u、v 的偏导。让参数沿 (u + t × ${z}, v + t) 变化。天气比例固定，只算一阶近似。`,
        `Predict cycling time. The table gives each loss gradient with respect to u and v. Move to (u + t × ${z}, v + t). Keep the weather mix fixed and use a first-order estimate.`),
      head:t(["天气","比例","∂L/∂u","∂L/∂v"],["Sky","Share","∂L/∂u","∂L/∂v"]),
      rows:[[t("晴","Sun"),p,1,-3],[t("雨","Rain"),q,3,1]],
      meters:[2,3],
      questions:[
        {
          ask:t("只看晴天。在 t = 0 处，损失对 t 的导数是多少？","On sunny days only, what is the loss derivative with respect to t at t = 0?"),
          answer:a, unit:"", digits:0,
          hint:t("把晴天那一行的两个偏导，分别乘以对应参数对 t 的导数，再相加。","Take the dot product of the sunny gradient and the two rates of change with respect to t."),
          solution:t(`u 对 t 的斜率是 ${z}，v 的斜率是 1。两项合计 1 × (${z}) + (−3) × 1 = ${num(a)}。`,
            `The parameter slopes are ${z} and 1. Add the two contributions to get 1 × (${z}) + (−3) × 1 = ${num(a)}.`),
          traps:[
            [-3,t("只算到了 v。u 也随 t 改变。","That includes only v. The change in u also matters.")],
            [a*.1,t("先别乘步长。这里问单位 t 的变化率。","Leave out the step size for now. We want a rate per unit of t.")],
            [a/Math.SQRT2,t("这里已经指定了 t 的速度。若再把方向归一化，得到的是单位路程的变化率。","The speed in t is fixed. Normalizing would give the change per unit of distance instead.")],
          ],
        },
        {
          ask:t("让 t 从 0 增到 0.1。平均损失约改变多少？填变化量，下降填负数。","Raise t from 0 to 0.1. Estimate the change in mean loss. Use a negative number for a decrease."),
          answer:+change.toFixed(2),unit:"",digits:2,
          hint:t("先对雨天也做一次点积。两种天气按概率加权，最后乘 0.1。","Find the rainy slope too. Average the slopes with the weather probabilities, then multiply by 0.1."),
          solution:t(`雨天斜率 3 × (${z}) + 1 = ${num(b)}。平均斜率是 ${p} × (${num(a)}) + ${q} × (${num(b)}) = ${num(slope)}。乘 0.1，得到 ${num(change)}。`,
            `The rainy slope is 3 × (${z}) + 1 = ${num(b)}. The mean slope is ${p} × (${num(a)}) + ${q} × (${num(b)}) = ${num(slope)}. Multiply by 0.1 to get ${num(change)}.`),
          traps:[
            [slope,t("这是平均斜率，还差一步。t 只走了 0.1。","That is the mean slope. The change in t is only 0.1.")],
            [.1*a,t("只看了晴天。把雨天的斜率按它出现的比例也算进去。","This uses sunny days alone. Weight the rainy slope by its share too.")],
            [-change,t("注意符号。这里给了移动方向，不需要另加梯度下降的负号。","The move already has a direction. There is no extra gradient-descent minus sign.")],
          ],
        },
      ],
      takeaway:variant===2 ? t("这次反转了 u 的移动方向，两种天气的斜率都为负。大步走时仍需要重新算损失。",
        "Reversing the move in u makes both slopes negative. A large step would still require recomputing the loss.") :
        t("比较前两组。移动方向没变，天气比例却能让平均变化量翻转符号。一阶估计只描述起点附近。","Compare the first two cases. Same move, different weather mix, opposite signs. The estimate describes only the local change."),
    };
  }
  if (chapter !== 3) throw new RangeError("Expected chapter 1, 2 or 3");
  const count = variant===1 ? 1 : 3, rate=variant===2 ? 16 : 2;
  const g=.5-count/4, next=-rate*g;
  const cost=Math.log(1+Math.exp(next))-count*next/4;
  return {
    title:t("梯度方向正确，更新就能更好吗？","Can a correct gradient make the loss worse?"),
    prompt:t(`四张卡共用同一个分数 w。A 的概率是 sigmoid(w)，B 分到剩余概率。初始 w = 0，两类各占 0.5。用四张卡的平均交叉熵，学习率 ${rate}。表中给出单张卡的损失对 w 的导数。`,
      `All four cards share one score w. Class A gets sigmoid(w) and B gets the rest. At w = 0 each class gets probability 0.5. Use mean cross-entropy and learning rate ${rate}. Each row gives a single card’s loss derivative.`),
    head:t(["真类","张数","单张导数"],["Label","Cards","Derivative"]),
    rows:[["A",count,-.5],["B",4-count,.5]],
    meters:[2],
    questions:[
      {
        ask:t("平均损失对 w 的导数是多少？","What is the derivative of the mean loss with respect to w?"),
        answer:g,unit:"",digits:2,
        hint:t("每张卡有一票。先按张数累加导数，再除以总张数。","Each card gets one vote. Weight by counts, then divide by the number of cards."),
        solution:t(`四张合计 ${count} × (−0.5) + ${4-count} × 0.5 = ${num(4*g)}。除以 4 得 ${num(g)}。`,
          `The sum is ${count} × (−0.5) + ${4-count} × 0.5 = ${num(4*g)}. Divide by 4 to get ${num(g)}.`),
        traps:[
          [0,t("两行的导数会抵消，但每行的卡片张数不同。","The two rows cancel only if you ignore how many cards each row represents.")],
          [4*g,t("这是总和，损失取平均时梯度也取平均。","That is the sum. The mean loss needs the mean gradient.")],
          [-g,t("这是下降方向。题目先要导数本身。","That is the downhill direction. First find the derivative itself.")],
        ],
      },
      {
        ask:t("按给定学习率做一步梯度下降，新分数 w 是多少？","Take one gradient descent step at the given rate. What is the new score w?"),
        answer:next,unit:"",digits:1,
        hint:t("从旧分数中减去学习率乘以平均导数。先别把分数转换成概率。","Subtract the rate times the mean derivative from the old score. Keep the result as a score."),
        solution:t(`w 变成 0 − ${rate} × (${num(g)}) = ${num(next)}。代回平均损失得到约 ${num(cost)}，原来是 0.6931。`,
          `The new w is 0 − ${rate} × (${num(g)}) = ${num(next)}. Substitution gives mean loss ${num(cost)}, starting from 0.6931.`),
        traps:[
          [-next,t("更新要减去带符号的梯度。","The signed gradient is subtracted.")],
          [4*next,t("看起来用了梯度总和。学习率对应的是平均梯度。","This matches a sum. The rate here multiplies the mean gradient.")],
          [-g,t("已经找对方向，还要按学习率缩放。","Right direction. Now scale by the learning rate.")],
        ],
      },
    ],
    takeaway:t("比较第 1 和第 3 组。两组都应提高 A 的概率，但把学习率从 2 改成 16 会让少数 B 卡的代价猛增，平均损失反而上升。",
      "Compare cases 1 and 3. Both favor A. Raising the rate from 2 to 16 makes rare B cards so costly that the mean loss rises."),
  };
}
if (typeof module !== "undefined") module.exports = practiceIntro;
