# 滑窗之后，测试数据还独立吗？

想用振动记录评估模型对**未见信号片段**的识别能力。每个窗口取 8 个采样点。上排是训练窗，下排是测试窗，数字表示原始采样点的编号。移动步长，观察橙色的重合部分。

<div data-ai-demo="windows" data-autoplay="true"></div>

## 两行数据，七个相同的输入

区间 $[0,8)$ 包含编号 0 到 7。当第二个窗口从 1 开始，两个窗口虽然是不同的行，却共用编号 1 到 7 的七个点。把切好的相邻窗口随机分到两边，会让一部分测试输入在训练时就出现过。

$$
\text{重合点数}=\max(0,L-S)
$$

这里 $L$ 为窗长，$S$ 为两个起点的距离。步长为 1 时，测试窗中有 $7/8=87.5\%$ 的点出现过。这个数字只说明样本重用比例，不能推出准确率被高估了多少。

## 从要回答的问题决定划分

- **识别同一设备的新片段。** 先按时间划分原始记录，再分别切窗，排除跨越边界的窗口。标准化参数只从训练集估计。
- **识别新设备。** 先按设备分组留出。即使信号时间段不重合，设备自身的频率特征也可能让模型认出设备。
- **预测未来。** 在预测时刻已经可见的历史可以作为输入。检查标签覆盖的时间范围，确保训练时没有提前看到未来目标。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>把步长设为 8，橙色消失了。能证明模型可泛化到新设备吗？</strong>
  <button type="button" data-why="你排除的只是两个窗口的直接重合。">能</button>
  <button type="button" data-why="相邻非重叠片段仍可能相关，且它们可能来自同一设备。需要留出整台设备。" data-correct="true">不能</button>
  <output aria-live="polite"></output>
</div>

## 用原始编号验证

```python
L = 8
train = set(range(L))
for stride in (1, 4, 8, 10):
    test = set(range(stride, stride + L))
    shared = train & test
    print(stride, sorted(shared), len(shared) / L)
    assert len(shared) == max(0, L - stride)
```

面试时可以再设计一次对照。保持同一批留出设备和同一套评估指标，在开发集里比较不同划分方法选出的模型，最后才在留出设备上测试。这样能检查验证结果是否具有预测性，无须预设哪种算法胜出。

## 60 秒面试练习

两段输入没重合，未来的标签仍可能越界吗？

??? question "先口述，再展开核对"
    假设训练输入用编号 0 到 7，标签是编号 8 到 10 的均值。若把编号 8 设为分界，预测时刻还拿不到这个训练标签。即使两段输入没有交集，训练仍用到了分界后的数据。划分时需要标注每个样本的输入区间和标签区间，并检查标签何时可用。

[返回分类阈值实验](../MACHINE_LEARNING/index.md) · [时间序列交叉验证与间隔](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html)
