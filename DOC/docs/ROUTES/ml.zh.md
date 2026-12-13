# 机器学习

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**模型怎样学习？**

模型根据预测误差调整参数，再用新数据检验学到的规律。没有标签时，还可以从样本之间的关系中发现结构。

[初识预测 :material-arrow-right:](../BASICS/first-model.md) [算法动画对照](../BASICS/index.md#algorithm-tour)

</div>

## 学习主线 { #path }

各章沿用同一份阅读记录，比较预测、分类和压缩各自的评价标准。

<div class="ml-links" markdown>

[进阶选读](#questions) [综合练习](#checkpoint)

</div>

### 数据与任务 { #core-1 }

<!-- ml-list BASICS/first-model.md -->

[阅读案例 · 基线预测能用测试集的均值吗？ :material-arrow-right:](../BASICS/03.md#diary){ .ml-diary-link }

### 数学工具 { #core-2 }

<!-- ml-list FOUNDATIONS/index.md -->

[阅读案例 · 损失相同，调整方向也相同吗？ :material-arrow-right:](../BASICS/06.md#diary){ .ml-diary-link }

### 回归与分类 { #core-3 }

<!-- ml-list EXPERIMENTS/two-lines.md -->

[阅读案例 · 怎样估计读到六页的概率？ :material-arrow-right:](../BASICS/09.md#diary){ .ml-diary-link }

### 评估与泛化 { #core-4 }

<!-- ml-list MACHINE_LEARNING/index.md -->

[阅读案例 · 五次全对，阈值就选好了吗？ :material-arrow-right:](../BASICS/12.md#diary){ .ml-diary-link }

### 经典监督学习 { #core-5 }

<!-- ml-list BASICS/13.md -->

[阅读案例 · 一次错标能改变多少票？ :material-arrow-right:](../BASICS/15.md#diary){ .ml-diary-link }

### 无监督学习 { #core-6 }

<!-- ml-list BASICS/16.md -->

[阅读案例 · 预测和压缩为什么选出不同的直线？ :material-arrow-right:](../BASICS/18.md#diary){ .ml-diary-link }

## 进阶选读 { #questions }

### 特征与决策边界 { #further-1 }

从[点积](../FOUNDATIONS/index.md)出发，研究特征的选择如何改变模型能画出的边界。

<!-- ml-list BASICS/matrices.md -->

### 拟合与诊断 { #further-2 }

结合[泛化误差](../BASICS/12.md)，区分模型表达能力、样本波动和优化过程对预测误差的影响。

<!-- ml-list MACHINE_LEARNING/residuals.md -->

### 概率与决策 { #further-3 }

从[概率校准](../BASICS/11.md)走向决策。人群或误判代价改变时，原来的阈值还合适吗？

<!-- ml-list BASICS/calibration.md -->

### 模型选择与解释 { #further-4 }

从[树的集成](../BASICS/15.md)出发，考察预测依赖哪些特征，再用独立数据检验选出的模型。

<!-- ml-list BASICS/boost.md -->

### 统计推断与模型比较 { #further-5 }

沿用[行程预测](../BASICS/pipeline.md)的数据，判断分数差距能否用抽样波动解释。

<!-- ml-list MACHINE_LEARNING/sampling.md -->

### 几何结构与标注 { #further-6 }

改变距离或维度，观察[聚类](../BASICS/16.md)结果怎样变化，再决定哪些点值得补充标签。

<!-- ml-list MACHINE_LEARNING/linkage.md -->

### 相关与因果 { #further-7 }

从[条件概率](../BASICS/05.md)出发，区分观察到的差异与主动干预产生的效果。

<!-- ml-list PRINCIPLES/evidence.md -->

## 综合练习 { #checkpoint }

[新路线要换模型吗？](../MACHINE_LEARNING/dispatch.md) 根据验证结果做出选择，说明哪些条件改变会让结论失效。

[模型为什么犯错？](../MACHINE_LEARNING/modelclinic.md) 每次只改一个条件，区分表达能力不足、标签噪声和特征丢失。
