# 对手会选最差的一步，还是掷硬币？

你先选左盒或右盒。左盒有写着 4 和 5 的两张卡，右盒写着 1 和 11。第二个人从选中的盒中挑一张，你拿到卡上的分数。选哪盒？

## 先问谁拿第二张选择权 { #intuition }

图从上往下读行动，从下往上算分。青线标出对手总压低你得分时的路径，同分时保留左边。底下两条横条改用公平硬币选卡。

<div data-ai-demo="game" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>右盒是 1 和 11，能确保几分？</strong>
  <button type="button" data-why="6 是公平硬币下右盒的期望。">6 分</button>
  <button type="button" data-correct="true" data-why="选左能确保 4，右盒只能保证 1。">4 分</button>
  <output aria-live="polite"></output>
</div>

## 极大极小、期望与剪枝 { #derive }

记右盒小数为 $r$。在确定、轮流、完全信息的零和对局中，你要最大化自己的分数，对手要最小化它。末端是已知分数。先对每个盒子取较小值，再选其中较大的一个。

$$
V=\max(4,\min(r,11)).
$$

如果换成随机节点，右盒的价值是 $(r+11)/2$，左盒是 4.5。只要 $r> -2$，追求期望得分的人都选右。这里还假定每多一分带来的收益相同。

**虚线是什么意思？** 按左到右的顺序，先算出左边保底 4。再看右边第一张是 1。即使把另一张盖住，右边的最小值也至多为 1。可以不翻最后一张。这就是 α–β 剪枝的局部逻辑。图为便于核对仍显示被跳过的牌。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>公平硬币下也可以用同一条理由剪枝吗？</strong>
  <button type="button" data-correct="true" data-why="一个低分不能给另一张未知牌的均值提供足够的上界。">不行</button>
  <button type="button" data-why="随机节点会把两张牌都计入期望。">可以</button>
  <output aria-live="polite"></output>
</div>

## 如果看不到终局呢？ { #research }

棋局太长时，可以截断搜索，用估值函数近似叶子分数。剪枝能保持这棵截断树的选择，估值误差依然存在。对比[价值与回报](../BASICS/32.md)，指出哪一步是在近似未来，哪一步是在选择行动。

## 最后用 Python 核对

```python
for r in (1, 4, 6):
    boxes = ((4, 5), (r, 11))
    worst = [min(box) for box in boxes]
    means = [sum(box) / len(box) for box in boxes]
    print(r, worst, means)
```
