# 机器学习

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**只有五次阅读记录，第六次能读多少页？**

先把一部分数据留作测试，用其余的点拟合直线，看看新样本上错了多少。接着比较近邻和树怎样预测，再去掉标签，观察数据还能分成哪些组。

[从第一次预测开始 :material-arrow-right:](../BASICS/first-model.md) [八种算法动画](../BASICS/index.md#algorithm-tour)

</div>

<div class="ml-links" markdown>

[五步主线](#path)
[按问题补强](#questions)
[路线决策](../MACHINE_LEARNING/dispatch.md)
[模型诊断](../MACHINE_LEARNING/modelclinic.md)

</div>

## 第一次读，从这五步走 { #path }

<div class="ml-road" markdown>

**01–03　先定问题**[一条记录代表谁？](../BASICS/01.md)<br>
写出预测时刻、允许看见的输入和要预测的量。如果同一个人出现十次，先决定[怎样划分训练和测试](../BASICS/03.md)。

**04–06　学会量差异**[投影](../FOUNDATIONS/index.md) · [概率](../BASICS/05.md) · [导数](../BASICS/06.md)<br>
用一个向量描述数据，一张概率表表示不确定性，一个导数解释参数为什么往这个方向动。

**07–12　拟合与验证**[回归](../EXPERIMENTS/two-lines.md) · [分类](../BASICS/09.md) · [阈值](../BASICS/11.md) · [泛化](../BASICS/12.md)<br>
先给一个简单基线，再拟合模型。分开回答误差有多大、错在哪里、换一批数据还能否重现。

**13–15　比较候选**[近邻与间隔](../BASICS/13.md) · [树](../BASICS/14.md) · [集成](../BASICS/15.md)<br>
改变一个单位或添一个离群点，先猜谁的边界会动，再做[完整行程预测](../BASICS/pipeline.md)。

**16–18　没有标签时**[分组](../BASICS/16.md) · [软分配](../BASICS/17.md) · [降维](../BASICS/18.md)<br>
说出算法希望保留什么。检查换尺度、换邻域后，得到的结构是否稳定。

</div>

## 按问题补强 { #questions }

- **换一批测试结果还稳吗？** 从[抽样分布](../MACHINE_LEARNING/sampling.md)走到[配对分类](../PRINCIPLES/compare.md)与[分组自助法](../MACHINE_LEARNING/pairedboot.md)。估计平均误差时，也要区分[单次预测区间](../TOPICS/conformal.md)。
- **评分一样，错法也一样吗？** 对照[残差诊断](../MACHINE_LEARNING/residuals.md)、[对数几率与完全分离](../MACHINE_LEARNING/logodds.md)和[共线性](../MACHINE_LEARNING/ridgepath.md)。
- **概率怎么变成决策？** 对照[估计与预测](../PRINCIPLES/likelihood.md)、[基率与代价](../PRINCIPLES/shift.md)。能从混淆矩阵指出自己在除以谁。
- **模型用了什么信息？** 在[特征重要性](../PRINCIPLES/reliance.md)中打乱一列，再读[贝叶斯网络](../PRINCIPLES/evidence.md)与[因果推断](../TOPICS/causal.md)，解释观察和干预的区别。
- **图中的两群真的分开了吗？** 改变[层次聚类的链接方式](../MACHINE_LEARNING/linkage.md)与[邻域图的连边半径](../MACHINE_LEARNING/geodesic.md)。找出让判断翻转的那条边。
- **一条直线分不开，换坐标能解决吗？** 在[核方法](../MACHINE_LEARNING/kernellift.md)里把正方形的对角抬高，算出另一种升维为什么失败。
- **试了十个特征才找到一个显著的，还能相信吗？** 在[多重检验](../MACHINE_LEARNING/multitest.md)中比较至少误报一次的风险与误报比例的期望。
- **多拿一些无标签数据就能学得更好吗？** 逐轮检查[半监督学习](../MACHINE_LEARNING/pseudolabel.md)里的第一个错标，追踪它会影响谁。

## 怎样判断自己学会了？ { #checkpoint }

1. 不运行代码，先算出[行程预测](../BASICS/pipeline.md)第一折的平均绝对误差，再说出哪些统计量必须在每一折重新计算。
2. 轮流遮住[嵌套交叉验证](../MACHINE_LEARNING/nesting.md)中的一组，解释为什么赢家的成绩不能直接代表选择流程的表现。
3. 做[综合题 · 新路线要换模型吗？](../MACHINE_LEARNING/dispatch.md) 给出选择、计算依据、最容易失效的假设，以及下一批应该收集什么数据。
4. 做[综合题 · 模型为什么犯错？](../MACHINE_LEARNING/modelclinic.md) 只改一个标签，再单独移动真实分界，区分表达能力不足、标签噪声和特征丢失。

## AI Infra · 训练为什么慢？

模型选好后，用[时间线](../INFRA/profile.md)区分读数据、计算和等待。沿着[数据管线](../INFRA/prefetch.md)判断多加读取线程是否有用，再用[服务目标](../INFRA/goodput.md)检查模型上线后的速度与质量。

<!-- easy-ai-route -->
