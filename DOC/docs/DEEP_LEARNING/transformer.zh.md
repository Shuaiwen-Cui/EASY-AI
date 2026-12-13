# 多头注意力与 Transformer 模块

每个注意力头对同一组位置做一次加权汇总。若权重均匀，位置互换不改变结果。若某个头偏向左上，移动同一处峰值就可能改变读数。比较两个头的输出，再追踪它们怎样合并到同一个表示中。

## 固定查询，只移动亮点 { #intuition }

沿用[池化实验](../BASICS/26.md#figure-b26)的 $4\times4$ 特征图。峰值为 9，其他格为 1。格子从左到右、从上到下排成 0 到 15。每块 $2\times2$ 取一个最大值 $m$，再算 $v=(m-1)/8$。于是只有一个块的值为 1。

固定**左上块**向其他块和自己查询。上面两幅图显示输入和块值。下方每格的分数是读取权重，橙点标出唯一非零的值。权重乘以对应块值再求和，就是这个头的读数。

<div data-ai-demo="patchmix" data-autoplay="true"></div>

先把峰从格 0 移到格 1。两个头读到的值都没变。再移到格 2，头 A 仍读到 $1/4$，头 B 从 $5/8$ 降到 $1/8$。决定变化的是**有没有跨过窗口边界**。在窗口内丢失的位置，注意力也无法从这四个数中找回。

<div class="ai-quiz" role="group" aria-label="峰从格 0 移到格 1，固定查询时发生什么？">
  <button type="button" data-why="头 B 能区分块，但它没有读到块内的坐标。">只有头 B 改变</button>
  <button type="button" data-why="四个块的值没有变，权重也没变。" data-correct="true">两个头的读数都不变</button>
  <output aria-live="polite"></output>
</div>

## 信息先在位置间流动，再在通道间组合 { #derive }

[注意力](../PRINCIPLES/routing.md)用查询与键决定权重。设输入 $X$ 有 $n$ 行，每行一个位置、$d$ 个通道。第 $h$ 个头有自己的投影矩阵，读出的每一行仍对应原来的查询位置。

$$
\begin{aligned}
Q_h &= XW_h^Q, \\
K_h &= XW_h^K, \\
V_h &= XW_h^V.
\end{aligned}
$$

先算每对位置的分数 $S_h$，再对每一行做 softmax，用得到的权重对值向量求和。

$$
\begin{aligned}
S_h &= \frac{Q_h K_h^\top}{\sqrt{d_k}}+B_h, \\
H_h &= \operatorname{softmax}(S_h)V_h .
\end{aligned}
$$

$B_h$ 是可选的位置偏置。为单独看位置的作用，图中把内容匹配分数都设为零，两个头共用同一列值。头 A 的偏置全为 0。头 B 在左上查询这一行的偏置为 $(\ln 5,0,0,0)$，取指数后得到 $5,1,1,1$，所以左上块占 $5/8$。切换为“等权”就撤掉了这项偏好。真实网络还可以让权重随输入内容变化。

**拼接与残差。** 记当前行两个头的读数为 $A,B$。将它们拼接，再用一个矩阵把两个读数混合成“平均响应”和“局部相对平均多了多少”。令左上块的原始表示为 $x=(v_0,0)$，其中 $v_0$ 是左上块值。

$$
\begin{aligned}
u &= x+[A,B]\begin{bmatrix}1&-1\\0&1\end{bmatrix}\\
  &= (v_0+A,\ B-A).
\end{aligned}
$$

**逐位置前馈。** 每个位置分别使用同一组参数。为方便手算，令前馈网络只增强第二个通道的正值，$F(u)=(0,\max(0,u_2))$，通道从 1 开始计数。第二次残差相加得到 $z=u+F(u)$。

| 峰的位置 | 两个头 $(A,B)$ | 第一次相加 $u$ | 第二次相加 $z$ |
| --- | --- | --- | --- |
| 左上块 | $(0.25,0.625)$ | $(1.25,0.375)$ | $(1.25,0.75)$ |
| 右上块 | $(0.25,0.125)$ | $(0.25,-0.125)$ | $(0.25,-0.125)$ |

右上块出现亮点时，第二个通道是负的。ReLU 输出零，原来的负值仍然通过残差传到了下一层。图中省略了归一化，便于分开核对两次加法。

<div class="ai-quiz" role="group" aria-label="切换为等权，峰从格 0 移到格 2。完整输出还会改变吗？">
  <button type="button" data-why="残差中的左上块值从 1 变成 0，平均值仍是 0.25。" data-correct="true">会，第一通道减少 1</button>
  <button type="button" data-why="这只保证第二通道的差为零，原输入仍通过残差保留下来。">不会，两头等权</button>
  <output aria-live="polite"></output>
</div>

### 查询、键和值分别收到什么梯度？ { #attentiongradient }

只取一个头的一行，键和值均为标量。固定 $k=(-1,0,1)$，滑动查询 $q$。上图为权重 $p_i$，下图为输出 $y$ 对每个分数 $s_i$ 的导数。切换值向量时，上图完全不动。

<div data-ai-demo="attngrad" data-autoplay="true"></div>

令 $s_i=qk_i$，$p=\operatorname{softmax}(s)$，$y=\sum_i p_i v_i$。增大一个分数会挤压其他权重。用 softmax 的导数展开求和，便会出现相对当前输出的差值。

$$
\begin{aligned}
\frac{\partial p_j}{\partial s_i}
&=p_j(\mathbf1[i=j]-p_i)\\
g_i=\frac{\partial y}{\partial s_i}
&=p_i(v_i-y)\\
\frac{\partial y}{\partial q}
&=\sum_i g_i k_i\\
\frac{\partial y}{\partial k_i}
&=qg_i,\quad
\frac{\partial y}{\partial v_i}=p_i
\end{aligned}
$$

停在 $q=0$，三个权重都是 $1/3$。当 $v=(0,2,1)$ 时，$y=1$，分数梯度依次为 $-1/3,1/3,0$。查询梯度为 $1/3$，键梯度却全为 0。若换成三个相同的值，分数梯度全部消失，值本身仍能收到梯度。

对向量值，上游梯度 $u=\nabla_y L$ 把差向量投影为标量 $g_i=p_i u^\top(v_i-y)$。查询和键的梯度再包含缩放因子 $1/\sqrt{d_k}$。所有 $g_i$ 之和恒为零，对应所有分数加上同一常数时权重不变。

## 放回完整网络，哪些量会变？ { #research }

以[视觉 Transformer 的编码器](https://arxiv.org/pdf/2010.11929#page=3)为例，设 $X$ 已含位置编码，省略随机失活。先归一化，再计算每个分支的修正量。

$$
\begin{aligned}
U &= X+\operatorname{MHA}(\operatorname{LN}(X)),\\
Z &= U+\operatorname{MLP}(\operatorname{LN}(U)).
\end{aligned}
$$

若 4 个图块各有 8 个通道，两个头各输出 4 个通道，每个头的注意力矩阵都是 $4\times4$，拼接后得到 $4\times8$。前馈层可以把每行从 8 维扩到 32 维再压回 8 维。**注意力能跨行取信息，前馈层只混合同一行的通道。** 两个分支输出都回到原形状，才可以与输入相加。

[原始 Transformer](https://arxiv.org/pdf/1706.03762#page=3)把归一化放在残差相加之后。两种顺序的数值不能直接套用上表。读结构图时，可以沿着跳过分支的那条线走一遍，判断它是否经过了归一化。

### 完整模块的前向传播与反向传播 { #blockpass }

沿用上面的两次残差相加。缩到两个位置、每行三个通道。输入为 $(1,0,-1)$ 和 $(0,1,0.5)$。位置已经编码在输入中。把损失只接在第一个位置，取 $L=Z_{11}^2/2$。图中通道和位置均从 1 开始计数。

<div data-ai-demo="adjointblock" data-autoplay="true"></div>

前半程展示当前矩阵，后半程上方保留原值、下方显示损失对它的导数。双头并行，播放器依次展示两个头。精确复算可按下列规则。

- 两处 LayerNorm 都按行计算，总体方差加 $10^{-5}$，无仿射变换。记第一次归一化的结果为 $H$。
- 两头的标量查询、键、值依次取 $H$ 的第 $(1,2,3)$ 和 $(2,3,1)$ 列。每头各自做点积、掩码、逐行 softmax 得 $P_h$，再乘值列。若两头输出为 $a,b$，投影得到 $A=(a,b,(a+b)/2)$。
- 令 $U=X+A$，$B=\mathrm{LN}(U)$。前馈分支取 $F_j=\mathrm{ReLU}(B_j+0.25B_{j+1})/2$，末列循环回首列。最终 $Z=U+F$。

**反向读两条路径。** 记 $\bar U=\partial L/\partial U$，$J_F$ 表示从 $B$ 到 $F$ 的雅可比。把矩阵展平理解下面的乘法。

$$
\bar U=\bar Z+J_{\rm LN}^\top J_F^\top\bar Z
$$

第一项直接穿过残差，第二项经前馈和归一化回传。到 $X$ 处同样相加，但注意力还会跨行传递梯度。双向时末帧 $\partial L/\partial X_{23}\approx1.821$。切换到因果掩码，第一个位置只能读取自身，第二行输入的梯度全部归零。这个结论依赖损失只读第一行。若把第二行也计入损失，该行梯度就可以非零。

### 一个能区分两条路径的检验

切到“等权”，两个头都不再区分位置，但输出的第一个通道仍然分得出格 0 和格 2。去掉下面代码中的 $v_0$ 这条残差路径，最后一个断言就会失败。

```python
def block(peak, gain=5):
    # Four 2-by-2 max pools over a 4-by-4 map, in row-major order.
    h = [9 if i == peak else 1 for i in range(16)]
    values = [(max(h[j+k] for k in (0, 1, 4, 5)) - 1) / 8
              for j in (0, 2, 8, 10)]
    a = sum(values) / 4
    b = (gain * values[0] + sum(values[1:])) / (gain + 3)
    u = (values[0] + a, b - a)
    z = (u[0], u[1] + max(0, u[1]))
    return a, b, z

for peak in (0, 1, 2):
    print(peak, *block(peak))
assert block(0) == block(1)
assert block(0, 1)[2][1] == block(2, 1)[2][1] == 0
assert block(0, 1)[2][0] != block(2, 1)[2][0]
```

<div class="dl-next" markdown>

刚才用偏置指定左上块。若只给模型图块内容，它能分清屋顶在上还是在下吗？

[注意力与 Transformer](../ROUTES/dl.md#attention) [视觉 Transformer :material-arrow-right:](../TOPICS/vision.md)

</div>
