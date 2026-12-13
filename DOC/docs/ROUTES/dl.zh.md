# 深度学习

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**一个网络应该保留什么信息？**

把箭头向右平移一格。判断朝向时，答案应保持不变。逐像素标注时，答案必须跟着移动。任务决定了哪些变化可以忽略，哪些细节必须保留。

[从感知机开始 :material-arrow-right:](../BASICS/19.md) [回顾矩阵乘法](../BASICS/matrices.md) [本栏动画](../BASICS/index.md?subject=dl#find)

</div>

<span id="section-2"></span><span id="_2"></span><span id="section-4"></span><span id="_4"></span>

## 特征与梯度 { #features }

同一组点，换一组坐标就能用直线分开。隐藏层怎样构造这些坐标？预测出错后，每个权重又怎样知道该往哪里调？

<!-- dl-list BASICS/19.md -->

<span id="section-1"></span><span id="ai-infra"></span><span id="section-5"></span><span id="_5"></span>

## 训练与诊断 { #training }

有了梯度，就可以更新参数。先让网络学会异或，再给图像换个背景，分清模型学到了箭头方向还是背景亮度。

<!-- dl-list BASICS/22.md -->

把同一批样本分到多张卡上，[怎样合并梯度](../INFRA/collective.md)才能得到相同的更新？

<span id="section-6"></span><span id="_6"></span>

## 空间、时间与邻域 { #structure }

图像里相邻的像素、序列里相邻的时刻、图上相连的节点，都能交换信息。每一步能看到多远，又会丢掉什么？

<!-- dl-list BASICS/25.md -->

## 注意力与 Transformer { #attention }

如果远处的线索更重要，能否让当前位置自己选择读哪里？把同样的机制用到图像上，还要告诉模型每块图像原来在哪里。

<!-- dl-list PRINCIPLES/routing.md -->

## 预测目标与输出结构 { #outputs }

判断图中有没有目标、圈出每个目标、标出每个像素，要求保留的信息不同。换成语音，模型还要处理发音与文字的对齐。

<!-- dl-list DEEP_LEARNING/readout.md -->

<span id="section-3"></span><span id="_3"></span><span id="section-7"></span><span id="_7"></span>

## 学习信号与迁移 { #supervision }

标注有限时，图像变换、运动方程和图文配对都能提供学习信号。怎样检验学到的表示能否支持新任务？

<!-- dl-list TOPICS/augmentation.md -->

<span id="section-8"></span><span id="_8"></span>

## 生成模型 { #generation }

从识别已有样本走向生成新样本。比较每种方法在训练时能看到什么、要求网络预测什么、生成时又怎样一步步取样。

<!-- dl-list TOPICS/vae.md -->

## 综合练习 { #synthesis }

一支向右的箭头完整地留在画面里。遮住答案，先判断每种变换会改变哪些标注。假设调节背景亮度不会遮住箭头。

| 输入变化 | 方向分类 | 外接框 | 前景掩码 |
| --- | --- | --- | --- |
| 向右平移一格 | 仍然向右 | 右移一格 | 每个前景格都右移 |
| 水平翻转 | 改为向左 | 左右边界镜像 | 逐行反转 |
| 只调背景亮度 | 不变 | 不变 | 不变 |

若换背景就把右猜成左，检查[训练数据的相关性](../BASICS/fitnet.md)。若平移后掩码没有跟着动，先比较[池化前后的特征](../BASICS/26.md#figure-b26)，再核对[增强时的标注](../TOPICS/augmentation.md#targets)。同一个错误可能来自表示，也可能来自监督信号。

**现在让模型画一支向右的箭头。** 假设训练图里向右的箭头一半在上方，一半在下方。模型每次都画对朝向，却总画在上方。只看方向，正确率是 100%。再统计生成位置，就会发现下方的那一半完全消失了。分类时可以忽略的位置，生成时却是[要学会的分布](../PRINCIPLES/adversary.md)的一部分。
