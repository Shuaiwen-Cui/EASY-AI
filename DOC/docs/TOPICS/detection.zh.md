# 目标检测、非极大值抑制与平均精度

从[单目标定位](../DEEP_LEARNING/readout.md)扩展到检测，输出变成数量可变的集合。每个候选包含类别、边界框和置信度。高重叠既可能来自同一实例的重复预测，也可能来自相邻的不同实例。

固定候选分数，改变非极大值抑制（NMS）的阈值。分别记录同一目标被重复保留的次数和相邻目标被误删的次数。

## 先删掉重复的框 { #intuition }

下图是一张 100×60 的照片，里面有两只猫，虚线是它们的真实位置。检测器给出 5 个框，分数从 0.40 到 0.95。紫色实线框是留下来的，灰色虚线框是被删掉的。拖动阈值 $t$，再切换两只猫的距离。

<div data-ai-demo="b26d" data-autoplay="true"></div>

两个框重叠得多不多，用**交并比**（IoU）衡量：两框重叠部分的面积，除以两框合起来覆盖的面积。完全重合时为 1，没有重叠时为 0。

**非极大值抑制**（NMS）从分数最高的框开始，一行一行往下检查。一个框和任何一个已经保留的框 IoU 超过 $t$，就当作重复删掉，否则保留。右侧每一行的条形就是这个最大 IoU，越过橙色虚线的就会被删掉。

两只猫离得远时，阈值放宽到 0.5 都不出错。两只猫挨在一起时，右边那只猫最好的框（0.90）与最高分的框重叠了 0.42。阈值取 0.3，它就被当成重复删掉了。阈值升到 0.6 以上，同一只猫身上又会留下多个框。

<div class="ai-quiz" role="group" aria-label="阈值调低会怎样">
  <strong>两只猫挨得很近。把 NMS 阈值从 0.5 降到 0.3，会发生什么？</strong>
  <button type="button" data-why="0.90 的框与最高分框的 IoU 是 0.42，超过 0.3，会被当成重复框删掉。" data-correct="true">右边那只猫的框被删掉</button>
  <button type="button" data-why="阈值越低，删得越多。重复框只会更少，不会更多。">多出更多重复框</button>
  <button type="button" data-why="两只猫离得远时确实没变化。这里两框的 IoU 是 0.42，正好落在 0.3 与 0.5 之间。">结果不变</button>
  <output aria-live="polite"></output>
</div>

## IoU、NMS 和 AP 怎样计算？ { #derive }

**这些框是怎样学出来的？** 先分清训练时的匹配和推理时的去重。假设训练时已把一个候选框配给一只猫，另一个配给背景。设 $p$ 是猫的概率，$b$ 是预测框的归一化坐标。只有匹配到猫时，才有真实框 $b^*$。用 $L_1$ 表示匹配到猫的损失，$L_0$ 表示匹配到背景的损失。

$$
\begin{aligned}
L_1 &= -\log p+\lambda\lVert b-b^*\rVert_1,\\
L_0 &= -\log(1-p).
\end{aligned}
$$

对猫框，取 $y=1,p=0.8$，四个坐标的绝对误差之和为 $0.1$，$\lambda=2$，总损失约 $0.223+0.2=0.423$。背景框没有目标坐标，只算 $y=0$ 的分类项。这个简化损失用来区分两种反馈。推理时没有真实框，去重只能参考候选框本身和分数。

设两个框为 $A,B$，面积记作 $|\cdot|$，则

$$
\begin{aligned}
\mathrm{IoU}&=\frac{|A\cap B|}{|A\cup B|}\\
&=\frac{|A\cap B|}{|A|+|B|-|A\cap B|}.
\end{aligned}
$$

以最高分的框 $(15,11,47,45)$ 和右边猫的框 $(27,13,59,47)$ 为例。重叠部分横向从 27 到 47，宽 20；纵向从 13 到 45，高 32，面积为 640。两个框都是 32×34，面积各 1088。并集为 $1088+1088-640=1536$，IoU 为 $640/1536\approx0.42$。

NMS 的步骤只有三步。

1. 把所有框按分数从高到低排好。
2. 取出分数最高的框放进结果，删掉剩余框中与它 IoU 超过 $t$ 的框。
3. 对剩下的框重复第 2 步，直到没有框为止。

实际检测器对每个类别分别做 NMS，猫框不会删掉狗框。常用的 $t$ 在 0.5 左右。

<div class="ai-quiz" role="group" aria-label="手算 IoU">
  <strong>两个 2×2 的正方形，一个占 x 从 0 到 2，另一个占 x 从 1 到 3，高度相同。IoU 是多少？</strong>
  <button type="button" data-why="重叠面积 2 除以单个框的面积 4 得 1/2。分母应是并集 4 + 4 − 2 = 6。">1/2</button>
  <button type="button" data-why="重叠部分是 1×2，面积 2。并集为 4 + 4 − 2 = 6，所以 IoU = 2/6 = 1/3。" data-correct="true">1/3</button>
  <button type="button" data-why="2/3 把重叠面积 2 除以了 3。分母应是并集面积 6。">2/3</button>
  <output aria-live="polite"></output>
</div>

### 一个框算不算找到了猫？

留下来的框还要打分。规定一个框与某只猫的 IoU 至少为 $\tau$，并且这只猫还没被分数更高的框认领，才算**命中**（TP）。框得不准、重复认领和框在背景上，都算误报（FP）。下图有三只猫和六个按分数排好的框。

<div data-ai-demo="b26e" data-autoplay="true"></div>

从最高分往下数，每多看一个框就得到一组精确率和召回率，这就是[ROC、PR 与校准](../BASICS/11.md#auc-ap)里的 PR 曲线。曲线下的面积是**平均精确率**（AP）。$\tau=0.5$ 时前三个框都命中，AP 为 1。$\tau=0.55$ 时，0.81 那个框的 IoU 只有 0.52，第三只猫没被找到，AP 降到 0.667。

不同的数据集用不同的 $\tau$。PASCAL VOC 用 $\tau=0.5$，记作 AP@0.5。COCO 把 $\tau$ 从 0.5 到 0.95 每隔 0.05 取一次，共 10 个阈值，再取平均，记作 AP@[.50:.95]。本图借用这十个阈值，每个阈值使用全点插值，均值为 0.533。这个简化算例没有复现完整的 COCO 评测流程。**mAP** 是再对所有类别取平均。

### 同一只猫为什么只能增加一次召回？ { #verify }

按置信度排序后，记录每只猫第一次被正确匹配的位置。此处每次新增命中都增加 1/3 的召回，乘以该位置及其后最高精确率，再求和。这是全点插值的教学实现。

```python
from statistics import mean

# Sorted by confidence: best IoU and matching object ID
boxes = [(0.91, 0), (0.78, 1), (0.52, 2), (0.60, 0), (0.35, 2), (0, -1)]

def ap(tau):
    used, precisions, hit_ranks = set(), [], []
    for rank, (iou, obj) in enumerate(boxes, 1):
        if obj >= 0 and iou >= tau and obj not in used:
            used.add(obj)
            hit_ranks.append(rank)
        precisions.append(len(used)/rank)
    return sum(max(precisions[r-1:]) for r in hit_ranks) / 3

scores = [ap(i/100) for i in range(50, 100, 5)]
print([round(s, 3) for s in scores])
print(round(mean(scores), 3))
```

## 从锚框到不需要 NMS 的检测器 { #research }

**两阶段与单阶段。** [Faster R-CNN](https://arxiv.org/abs/1506.01497) 先在每个位置放几个预设形状的**锚框**，让网络判断哪些锚框里可能有物体，再对这些候选框精细分类和修正位置。[YOLO](https://arxiv.org/abs/1506.02640) 这样的单阶段检测器一次就输出所有框，速度更快。单阶段检测器面对的是几万个背景框和寥寥几个物体，[RetinaNet](https://arxiv.org/abs/1708.02002) 因此提出了 focal loss，原理见[类别不平衡](../BASICS/11.md#imbalance)。

**Soft-NMS。** 上面两只猫挨在一起时，NMS 的问题在于“一刀切”：IoU 超过阈值就整框删除。[Soft-NMS](https://arxiv.org/abs/1704.04503) 改为把重叠框的分数乘上一个随 IoU 增大而变小的系数，例如 $s\leftarrow s\,(1-\mathrm{IoU})$。右边猫的 0.90 框与最高分框的 IoU 为 0.42，分数变成 $0.90\times0.58\approx0.52$。其余几个重叠框打完折都在 0.36 以下，所以它排在后面，但没有消失。

**DETR。** [DETR](https://arxiv.org/abs/2005.12872) 让固定数量的查询向量各自输出一个框，训练时用匈牙利算法把预测框和真实物体一一配对。一只猫只配一个框，多出来的查询学会输出“没有物体”，推理时就不再需要 NMS。

<div class="ai-quiz" role="group" aria-label="Soft-NMS 改了什么">
  <strong>两只猫挨得很近时，Soft-NMS 为什么比普通 NMS 更容易同时保住两只猫？</strong>
  <button type="button" data-why="Soft-NMS 不改阈值，它改的是对重叠框的处理方式。">它会自动把阈值调到 0.5</button>
  <button type="button" data-why="重叠的框只是分数打了折扣，没有直接删除，右边猫的框仍能排在误报框前面。" data-correct="true">它降低重叠框的分数，而不是直接删掉</button>
  <button type="button" data-why="不再需要 NMS 的是 DETR 这类一一配对的检测器。Soft-NMS 仍然会留下需要排序的重叠框。">它让检测器不再输出重叠框</button>
  <output aria-live="polite"></output>
</div>

[回看 PR 曲线与 AP](../BASICS/11.md#auc-ap) · [回看卷积网络](../BASICS/26.md) · [视觉 Transformer](vision.md)

<div class="dl-next" markdown>

检测要把候选框与物体对应。听写时，不知道哪个音出现在第几帧，又该怎样训练？

[预测目标与输出结构](../ROUTES/dl.md#outputs) [CTC 序列对齐 :material-arrow-right:](../BASICS/ctc.md)

</div>
