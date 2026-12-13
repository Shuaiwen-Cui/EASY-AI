# 机器学习

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**模型怎样学习？**

给定数据，先确定要预测的量或要保留的结构，再选择函数、目标和优化方法。最后检验这些选择能否推广到未见样本。

[初识预测 :material-arrow-right:](../BASICS/first-model.md) [八种算法对照](#algorithm-tour) [本栏动画](../BASICS/index.md?subject=ml#find)

</div>

## 学习主线 { #path }

从散点图上的一条直线出发，沿着残差找到损失，再沿着梯度更新参数。随后比较分类边界、泛化误差和无监督学习的几何结构。

<div class="ml-links" markdown>

[进阶选读](#questions) [综合练习](#checkpoint)

</div>

### 数据与任务 { #core-1 }

<!-- ml-list BASICS/first-model.md -->

[检验基线的信息边界 :material-arrow-right:](../BASICS/03.md#diary){ .ml-diary-link }

### 数学工具 { #core-2 }

<!-- ml-list FOUNDATIONS/index.md -->

[等损失点的梯度方向 :material-arrow-right:](../BASICS/06.md#diary){ .ml-diary-link }

### 回归与分类 { #core-3 }

<!-- ml-list EXPERIMENTS/two-lines.md -->

[连续目标的二值化 :material-arrow-right:](../BASICS/09.md#diary){ .ml-diary-link }

### 评估与泛化 { #core-4 }

<!-- ml-list MACHINE_LEARNING/index.md -->

[分类阈值与验证误差 :material-arrow-right:](../BASICS/12.md#diary){ .ml-diary-link }

### 经典监督学习 { #core-5 }

<!-- ml-list BASICS/13.md -->

[错标对集成投票的影响 :material-arrow-right:](../BASICS/15.md#diary){ .ml-diary-link }

### 无监督学习 { #core-6 }

<!-- ml-list BASICS/16.md -->

[回归与正交投影 :material-arrow-right:](../BASICS/18.md#diary){ .ml-diary-link }

### 经典算法动画对照 { #algorithm-tour }

让同一批点分别交给[逻辑回归](../BASICS/09.md#algorithm-09)、[近邻与支持向量机](../BASICS/13.md#algorithm-13)、[决策树](../BASICS/14.md#algorithm-14)和[随机森林](../BASICS/15.md#algorithm-15)。分界线是直的、弯的，还是一段段横平竖直？去掉标签，再看 [K-means](../BASICS/16.md#algorithm-16) 怎样分组。

换个问题，比较[线性回归](../EXPERIMENTS/two-lines.md#algorithm-07)怎样拟合数值、[朴素贝叶斯](../BASICS/05.md#algorithm-05)怎样累积分类证据。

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

### 预测、排序与线上评估 { #further-8 }

沿时间轴区分训练、回测与部署时可用的信息，再看候选集、排序和流量分配怎样影响最终评价。

<!-- ml-list BASICS/34.md -->

## 综合练习 { #checkpoint }

[部署分布改变时的模型选择](../MACHINE_LEARNING/dispatch.md) 先推导模型排名反转的条件，再用[手写数字](../MACHINE_LEARNING/dispatch.md#protocol)验证遮挡和特征选择的影响。

[模型误差的对照诊断](../MACHINE_LEARNING/modelclinic.md) 每次只改一个条件，区分表达能力不足、标签噪声和特征丢失。
