# 深度学习

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**特征怎样学出来，任务又要求它保留什么？**

网络将输入 $x$ 映射为特征 $h$，再由输出层得到预测。损失衡量预测偏差，梯度沿相反方向更新各层参数。理解这一过程后，就能比较图像、序列和图结构需要怎样的信息传递方式。

[从感知机开始 :material-arrow-right:](../BASICS/19.md) [回顾矩阵乘法](../BASICS/matrices.md) [本栏动画](../BASICS/index.md?subject=dl#find)

</div>

<span id="section-2"></span><span id="_2"></span><span id="section-4"></span><span id="_4"></span>

## 特征与梯度 { #features }

同一组点，换一组坐标就能用直线分开。隐藏层怎样构造这些坐标？预测出错后，每个权重又怎样知道该往哪里调？

<!-- dl-list BASICS/19.md -->

<span id="section-1"></span><span id="ai-infra"></span><span id="section-5"></span><span id="_5"></span>

## 训练与诊断 { #training }

先观察一次训练，再追踪权重初始化怎样影响信号和梯度。沿更新轨迹比较优化器，结合残差连接、归一化和验证分布诊断训练问题。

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

## 贯通各层的判断标准 { #synthesis }

把输入在画面内平移，记为 $T$。同一个变换，对不同任务意味着不同的约束。

| 任务 | 期望关系 | 检查位置 |
| --- | --- | --- |
| 图像分类 | 类别不变，$f(Tx)=f(x)$ | [背景相关性](../BASICS/fitnet.md)与[实际卷积响应](../BASICS/26.md#trained) |
| 目标定位 | 框随目标平移 | [图块的位置编码](../TOPICS/vision.md)与[标注变换](../TOPICS/augmentation.md#targets) |
| 语义分割 | 掩码同步平移，$f(Tx)=T f(x)$ | [池化前后的响应](../BASICS/26.md#figure-b26)与[多尺度融合](../DEEP_LEARNING/readout.md#multiscale) |

第一种关系称为**不变性**，后两种体现**等变性**。这是对任务的期望。步幅、边界填充和采样都可能使实际网络偏离这些关系。

生成任务还要还原位置的概率分布。即使每张图的类别都正确，只生成一部分位置仍可能是[模式坍塌](../PRINCIPLES/adversary.md)。
