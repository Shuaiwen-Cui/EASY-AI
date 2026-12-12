# 基础篇

**12 章 · 36 讲**　从一次振动读数开始，走到模型上线。第一次学习请从 01 顺着做，复习时可以直接选择实验。

[从第 01 讲开始 :material-arrow-right:](01.md){ .md-button .md-button--primary }
[按目标选路线](../MAP/index.md){ .md-button }

??? tip "第一次使用，怎样读这些图？"
    每讲先问一个可以验证的问题。先猜结果，再看自动播放的动画。点**复位**可暂停并恢复讲义中的起始状态。用滑块只改一个数，或者点**上一步**和**下一步**看计算顺序。选 **0.5×** 可慢放，点**放大**可以单独看图。

    图中数字和正文共用一组例子。第一次见到 $x_i$ 时，把它读成第 $i$ 个数。$\sum$ 表示把各项加起来，$\hat y$ 是模型预测，$y$ 是实际观测。正文每讲都有一道即时反馈题。最后关掉动画，口述一次面试题的答案。

    浏览动画不需要安装 Python。要在本地复算，第 02、20 讲会用到 NumPy，第 20、22–24 讲会用到 PyTorch，其余 Python 示例使用标准库。

## 01　从样本到预测

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![B01 · 数据与任务](../static/images/chapters/1.svg)

**B01 · 数据与任务**

[01　任务定义](01.md)

[02　张量与广播](02.md)

[03　数据划分](03.md)

</div>

<div class="ai-chapter" markdown>

![B02 · 数学直觉](../static/images/chapters/2.svg)

**B02 · 数学直觉**

[04　向量与投影](../FOUNDATIONS/index.md)

[05　概率与贝叶斯](05.md)

[06　导数与梯度](06.md)

</div>

<div class="ai-chapter" markdown>

![B03 · 回归与优化](../static/images/chapters/3.svg)

**B03 · 回归与优化**

[07　误差与回归](../EXPERIMENTS/two-lines.md)

[08　梯度下降](../MACHINE_LEARNING/descent.md)

[09　分类与交叉熵](09.md)

</div>

</div>

## 02　选模型，验模型

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![B04 · 评估与泛化](../static/images/chapters/4.svg)

**B04 · 评估与泛化**

[10　混淆矩阵](../MACHINE_LEARNING/index.md)

[11　ROC、PR 与校准](11.md)

[12　泛化与正则化](12.md)

</div>

<div class="ai-chapter" markdown>

![B05 · 经典监督学习](../static/images/chapters/5.svg)

**B05 · 经典监督学习**

[13　KNN 与 SVM](13.md)

[14　决策树](14.md)

[15　集成学习](15.md)

</div>

<div class="ai-chapter" markdown>

![B06 · 无监督学习](../static/images/chapters/6.svg)

**B06 · 无监督学习**

[16　K-means](16.md)

[17　高斯混合与 EM](17.md)

[18　PCA 与 SVD](18.md)

</div>

</div>

## 03　看清神经网络怎样学习

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![B07 · 神经网络](../static/images/chapters/7.svg)

**B07 · 神经网络**

[19　感知机与 XOR](19.md)

[20　激活函数](../DEEP_LEARNING/index.md)

[21　反向传播](../DEEP_LEARNING/backprop.md)

</div>

<div class="ai-chapter" markdown>

![B08 · 训练与调试](../static/images/chapters/8.svg)

**B08 · 训练与调试**

[22　训练循环](22.md)

[23　优化器](23.md)

[24　训练稳定性](24.md)

</div>

<div class="ai-chapter" markdown>

![B09 · 图像与序列](../static/images/chapters/9.svg)

**B09 · 图像与序列**

[25　卷积与感受野](25.md)

[26　CNN 与残差块](26.md)

[27　RNN、LSTM 与 GRU](27.md)

</div>

</div>

## 04　从模型到系统

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![B10 · Transformer 与语言模型](../static/images/chapters/10.svg)

**B10 · Transformer 与语言模型**

[28　分词与嵌入](28.md)

[29　注意力与因果掩码](../LLM/index.md)

[30　语言建模与采样](30.md)

</div>

<div class="ai-chapter" markdown>

![B11 · 搜索与强化学习](../static/images/chapters/11.svg)

**B11 · 搜索与强化学习**

[31　BFS 与 A\*](31.md)

[32　价值与回报](32.md)

[33　探索与策略](33.md)

</div>

<div class="ai-chapter" markdown>

![B12 · 工程与实验设计](../static/images/chapters/12.svg)

**B12 · 工程与实验设计**

[34　特征与时间](34.md)

[35　推理服务](35.md)

[36　线上评估](36.md)

</div>

</div>
