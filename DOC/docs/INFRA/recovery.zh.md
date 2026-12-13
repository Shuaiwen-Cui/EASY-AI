# 存得越勤，训练完成得越早吗？

长时间训练途中，一张卡退出，整组必须恢复。如果只在早上存了一次，下午故障时就要重算几小时。每分钟都存一次又可能让设备一直等写入。

## 把损耗折算到相同的训练进度 { #intuition }

一次同步保存花 1 分钟。假设作业平均每 200 分钟有效计算遇到一次中断，故障在两个保存点间近似均匀。把所有损耗都折算为每 100 分钟有效训练额外花的时间。

<div data-ai-demo="recovery" data-autoplay="true"></div>

间隔 5 分钟时，要写 20 次，光写入就花 20 分钟。每次故障平均丢 2.5 分钟，100 分钟期望发生半次，再加 1.25 分钟。图中损耗的分母是有效工作时间。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>每 20 分钟保存，发生一次故障平均丢多少进度？</strong>
  <button type="button" data-why="这是接近下一次保存才中断的情形。">20 分钟</button>
  <button type="button" data-correct="true" data-why="从刚保存到快保存都有可能。">10 分钟</button>
  <output aria-live="polite"></output>
</div>

## 两项开销为什么会相等？ { #derive }

记间隔为 $T$，写入耗时 $C$，平均故障间隔为 $M$。用写入次数乘以单次耗时，再加平均重做量，得到近似相对损耗

$$
h(T)=C/T+T/(2M).
$$

求导得到 $-C/T^2+1/(2M)$。令导数为零，得到 $T=\sqrt{2CM}$。本例为 20 分钟。保存 5 分钟、重做 5 分钟，100 分钟工作约用 110 分钟。这个近似忽略恢复启动、保存过程故障和重复故障。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>异步写入把暴露的保存时间降到 0.25 分钟，其余假设不变，选多长？</strong>
  <button type="button" data-correct="true" data-why="写入时间变成四分之一，间隔减半。">10 分钟</button>
  <button type="button" data-why="最优间隔和写入耗时的平方根成正比。">5 分钟</button>
  <output aria-live="polite"></output>
</div>

## 为什么载入了权重，训练还是接不上？ { #research }

[Adam](../BASICS/23.md) 的下次更新还取决于一阶矩、二阶矩和步数。恢复时需要核对学习率调度、混合精度缩放、随机数状态、数据分片与下一条样本的位置。分片训练时，所有文件必须来自同一个已完成的保存版本。

**怎样验证？** 在固定输入和随机性下，对照连续训练与中途恢复的下一批样本编号、损失和参数更新。激活重计算只在反向时重建中间值，故障恢复需要持久化状态。可查 [PyTorch 的保存与加载示例](https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html)。

## 最后用 Python 核对

```python
for t in (5, 20, 60):
    writing = 100 / t
    replay = 100 / 200 * (t / 2)
    print(t, round(writing, 2), replay, round(writing + replay, 2))
```
