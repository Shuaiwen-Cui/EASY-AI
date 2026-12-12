# 一个权重怎样收到梯度？

这个神经元接收 $x=2$，偏置固定为 −1，期望输出为 1。**损失很大时，权重就一定会更新吗？** 先看默认的前向、反向两趟计算，再切到权重为 0 的 ReLU。

<div data-ai-demo="chain" data-autoplay="true"></div>

## 从右往左乘

默认 $w=0.75$。前向计算得到 $z=2w-1=0.5$、$a=\operatorname{ReLU}(z)=0.5$ 和 $L=(a-1)^2/2=0.125$。反向时每退一步，就乘上刚经过的运算的局部导数。

$$
\frac{\partial L}{\partial w}
=\underbrace{(a-1)}_{-0.5}
\ \underbrace{f'(z)}_{1}
\ \underbrace{x}_{2}=-1
$$

梯度是负的，说明稍微**增大**权重会降低损失。学习率取 0.1，更新后 $w=0.85$，预测变成 0.7，损失降到 0.045。把这几步倒过来口述一遍，解释最后的 2 从哪里来。

## 有误差，为什么学不动？

切到 **0 · ReLU**。此时 $z=-1$，损失为 0.5，但局部斜率为 0，乘积也为 0。保持权重和样本不动，只切到 **0 · LeakyReLU**。负半轴斜率改为 0.1，输出变成 −0.1，损失反而升到 0.605，权重却收到了 −0.22 的梯度。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>权重从 0.75 换成 1.5，仍用 ReLU。梯度下降会把权重往哪边推？</strong>
  <button type="button" data-why="此时输出已经超过目标。先算 a−1。">增大</button>
  <button type="button" data-why="此时 z=2，梯度为 1×1×2=2，更新要减去正数。" data-correct="true">减小</button>
  <button type="button" data-why="输入在 ReLU 的正半轴，局部斜率是 1。">保持不变</button>
  <output aria-live="polite"></output>
</div>

## 用损失反推梯度

下面不写任何导数，直接比较权重左右两侧的损失。第三列是数值梯度，第四列表示更新后损失是否下降。

```python
def loss(w, leak):
    z = 2 * w - 1
    a = z if z > 0 else leak * z
    return (a - 1) ** 2 / 2

h = 1e-5
for w, leak in [(0.75, 0), (0, 0), (0, 0.1)]:
    grad = (loss(w + h, leak) - loss(w - h, leak)) / (2 * h)
    print(w, leak, round(grad, 2), loss(w - 0.1 * grad, leak) < loss(w, leak))
```

三个梯度分别约为 −1、0 和 −0.22。这里讨论单个样本、单条路径和普通梯度下降。换一个批次或加入其他损失项，参数收到的总梯度可能不同。

## 60 秒面试练习

一个批次的权重梯度为零，能定位到 ReLU 失活吗？

??? question "先口述，再展开核对"
    还要检查各样本的贡献。保持 $w=0.75$ 和输入不变，第二个样本的目标改为 0。两个样本的激活都为 0.5，局部斜率都为 1，权重梯度却分别为 −1 和 +1。批次取均值后刚好抵消。排查时同时观察激活值、局部斜率和按样本拆开的梯度。

[回看激活函数](index.md) · [链式法则与反向传播](https://d2l.ai/chapter_multilayer-perceptrons/backprop.html)
