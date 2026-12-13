# 从特征图到分类、定位与语义分割

同一张特征图可以预测类别、外接框或逐像素掩码。把物体在画面内平移，类别通常保持不变，框和掩码则应同步平移。用同一组输入比较三种输出，检验池化后的信息是否足够。

## 把一张特征图交给三个任务 { #intuition }

回到[卷积网络](../BASICS/26.md#figure-b26)里的 $4\times4$ 特征图。先做一个控制实验，假设上游已经把前景变成了 9，背景变成了 1，只研究接下来怎样读出答案。图里最多只有一个物体。

每个 $2\times2$ 窗口取最大值，得到 $2\times2$ 的粗图。只要粗图中有一个值大于 5，就判为“有目标”。把超过 5 的格子铺回各自的四格窗口，得到预测前景。给前景画最小的水平外接矩形，就得到预测框。左图是标注，右图是预测，点代表前景，线代表框。

<div data-ai-demo="pixelhead" data-autoplay="true"></div>

把峰停在左上角，保持“粗图”读法。单点与 L 形都只激活左上窗口，所以右图完全相同。左图变了，三个任务的得分却有不同的反应。

| 真实前景 | 有目标吗 | 框 IoU | 前景 IoU | 像素准确率 |
| --- | --- | --- | --- | --- |
| 一个点 | 有 | $1/4$ | $1/4$ | $13/16$ |
| 三格组成的 L | 有 | $1$ | $3/4$ | $15/16$ |

L 形和四格方块左右、上下的边界完全相同。框已经完美重叠，右下角却多涂了一格。**框只记录范围，掩码还要记录范围内的形状。**

<div class="ai-quiz" role="group" aria-label="真实前景是左上三格组成的 L，粗图铺满了四格。前景 IoU 是多少？">
  <button type="button" data-why="交集有三格，并集有四格。" data-correct="true">3/4</button>
  <button type="button" data-why="两个外接框相同，但预测掩码多了一格。">1</button>
  <output aria-live="polite"></output>
</div>

## 输出形状怎样决定损失？ { #derive }

设特征张量为 $H\times W\times C$，类别数为 $K$。分类可以先对空间位置取平均，再用一个线性层把 $C$ 个数变成 $K$ 个分数。这样交换两个位置对结果没有影响。

语义分割则可以在每个位置复用同一个线性层。它就是一个 $1\times1$ 卷积，输出形状为 $H\times W\times K$。设 $f_{ij}$ 是一个位置的特征，$y_{ij}$ 是该位置的类别，所有位置都有标注时，

$$
\begin{aligned}
p_{ij} &= \operatorname{softmax}(W_c f_{ij}+b),\\
L &= -\frac{1}{HW}\sum_{i,j}\log p_{ij,y_{ij}} .
\end{aligned}
$$

这里假设预测与标注分辨率相同。若只剩 $2\times2$ 的预测，就要先对齐到标注网格。**恢复尺寸不等于恢复信息。** 单点和 L 形已经变成同一张粗图，任何只看这张粗图的确定性解码器，对两种输入都只能给出同一个答案。

### 为什么准确率可能鼓励错误的判断？

把前景格的集合记作 $S$，预测前景记作 $P$。交并比是 $\mathrm{IoU}=|S\cap P|/|S\cup P|$。框 IoU 则先把两个集合换成各自的外接矩形。在这个例子里，空图且预测也为空时不计算 IoU，显示为横线。

只有一个前景格时，全部猜成背景也能答对 15 格，甚至高于粗图的 13 格。可是它找回的前景为零。训练损失用概率衡量错误，像素准确率按所有格子计数，前景 IoU 只看至少一边标为前景的区域。三者回答的问题各不相同。

<div class="ai-quiz" role="group" aria-label="真实前景占一格，全部猜成背景，准确率与前景 IoU 各是多少？">
  <button type="button" data-why="正确的背景格不在前景并集中。">15/16，15/16</button>
  <button type="button" data-why="背景全猜对，唯一的前景完全漏掉。" data-correct="true">15/16，0</button>
  <output aria-live="polite"></output>
</div>

**Dice 和 IoU 会不会给出相反的结论？** 如果两张二值掩码的并集非空，令 $J$ 为前景 IoU。Dice 把两份掩码里的前景分别计数，交集也算两遍。

$$
D=\frac{2|S\cap P|}{|S|+|P|}=\frac{2J}{1+J}.
$$

L 形有三格，预测方块有四格，所以 $D=6/7\approx0.86$。在同一个样本上，$J$ 越大，$D$ 也越大。若先逐图计算再取平均，排序就不一定相同。试算两种模型在两张图上的 IoU 分别为 $(1,0)$ 和 $(0.45,0.45)$。前者的平均 IoU 更高，后者的平均 Dice 却更高。

## 怎样让位置细节绕过池化？ { #research }

切到“融合”。粗图先圈出候选窗口，再读取池化前的响应，只保留细图上也超过 5 的格子。这条旁路能区分单点和 L 形。此处特意让浅层响应与标注完全一致，展示了**有细节可用时**能做到什么。真实图像里，纹理也可能产生强响应，融合权重需要学习。

[全卷积网络 FCN 的跳跃连接](https://arxiv.org/pdf/1411.4038#page=5)将较深层的语义预测与较浅层的高分辨率预测融合。回看[残差块](../BASICS/26.md)，同样有一条旁路，这里要找回的是空间细节。比较下面两个情形，可以检验自己是否理解了差别。

- **平移一格。** 分类标签可以不变，掩码应当随物体移动。粗图在窗口内保持不变，分割就会失败。
- **相邻的两个同类物体。** 即使所有像素都分对了，语义掩码也未必告诉你它们各自占哪些格子。若需要把两个个体分开，就要为每个实例保留身份。

## 细节与噪声怎样一起进入预测？ { #multiscale }

现在去掉“细图完全正确”的假设。在 $12\times12$ 的二值掩码上，大目标占 48 格，小目标占 4 格。给每格加上固定的均匀噪声得到细图 $F$。将 $3\times3$ 不重叠窗口的均值复制回各自的九格，得到粗图 $C$。用 $\alpha$ 控制两路分数的相对权重。

$$
\begin{aligned}
S&=(1-\alpha)C+\alpha F\\
\hat y&=\mathbf 1[S\ge 0.5]
\end{aligned}
$$

<div data-ai-demo="multiscale" data-autoplay="true"></div>

方框标出小目标。前三幅图按 0 到 1 的范围着色，计算保留全部分数。末图把漏检和误检分开。曲线横轴是细图权重，纵轴是前景 IoU，每隔 5 个百分点实算一次。

- **噪声为 0。** 小目标跨越两个窗口，每个窗口只有 2 格前景。粗图得分 $2/9$，平均后全部漏检。细图上这 4 格的分数为 1。解 $(1-\alpha)2/9+\alpha\ge 1/2$ 得 $\alpha\ge 5/14$，用滑块比较 35% 和 40%。
- **噪声为 0.65。** 权重从 75% 增至 100%，小目标都命中 3 格，误检却从 4 增至 12。前景 IoU 从 $47/56$ 降到 $45/64$。细图恢复了边界，也把背景中的强响应带入预测。

这个对照固定了输入和阈值，单独考察融合权重。真实网络需要从数据学习各尺度的特征与组合方式。比较模型时应同时查看总体 IoU、按目标大小分组的召回率和边界误差，单张图上的最优权重不能直接迁移。

### 用集合复算

每行依次输出真实前景的位置、框 IoU、前景 IoU 和像素准确率。把最后一组改成另一种缺角的 L 形，试着预测哪些数值不会变。

```python
def box(mask):
    rows, cols = zip(*(divmod(i, 4) for i in mask))
    return {4*r+c for r in range(min(rows), max(rows)+1)
                  for c in range(min(cols), max(cols)+1)}

def iou(a, b):
    return len(a & b) / len(a | b)

def predict(mask):
    # Map each active cell to the upper-left index of its pooling window.
    starts = {8*(i//8) + 2*((i%4)//2) for i in mask}
    return {start+d for start in starts for d in (0, 1, 4, 5)}

for truth in ({0}, {1}, {0, 1, 4}):
    pred = predict(truth)
    acc = 1 - len(pred ^ truth)/16
    print(sorted(truth), iou(box(truth), box(pred)), iou(truth, pred), acc)
assert predict({0}) == predict({1}) == predict({0, 1, 4})
assert iou({0}, set()) == 0
```

<div class="dl-next" markdown>

语义掩码只区分类别。相邻的同类实例如何分别定位，又怎样避免为同一实例重复生成框？

[预测目标与输出结构](../ROUTES/dl.md#outputs) [目标检测 :material-arrow-right:](../TOPICS/detection.md)

</div>
