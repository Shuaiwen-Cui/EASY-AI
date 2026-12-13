# 课程目录

从预测一个数开始，认识模型怎样学习，再看怎样用新数据检验它。

[初识预测](first-model.md){ .md-button }
[任务定义 :material-arrow-right:](01.md){ .md-button .md-button--primary }
[回到路线图](../index.md#map){ .md-button }
[中英概念速查](terms.md){ .md-button }

## 经典算法动画对照 { #algorithm-tour }

**跟着同一批点走。** 从[逻辑回归的阈值](09.md#algorithm-09)开始，比较 [KNN 和 SVM 的分界](13.md#algorithm-13)，再看[决策树怎样切平面](14.md#algorithm-14)、[随机森林怎样投票](15.md#algorithm-15)。最后擦掉标签，观察 [K-means 的三个中心](16.md#algorithm-16)。

**换一种预测任务。** 看[线性回归怎样找到斜率](../EXPERIMENTS/two-lines.md#algorithm-07)，或试试[朴素贝叶斯会不会相信重复的消息](05.md#algorithm-05)。

## 怎样读这些动画？

**先猜，再看图。** 拖动一个滑块，观察哪些量随之改变。切换 A、B，对比[相同准确率下的误判代价](../MACHINE_LEARNING/index.md#figure-classification)，或看看[概率减半](information.md#figure-information-surprise)会多花几比特。

**控制播放。** 点“复位”回到正文的起点。可以逐步查看、慢放或放大。关闭“本标签页自动播放”后，仍可单独播放任意动画。系统开启“减少动态效果”时默认静止。

**保存画面。** 点链接图标，复制当前参数和画面。试着打开[步长过大的梯度下降](06.md?lab=b06a&x=0&mode=2#figure-b06a)或[顺序反转的流匹配](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve)。

**读懂符号。** $x_i$ 表示第 $i$ 个数，$\sum$ 表示求和。若预测值 $\hat{y}=6$，实际值 $y=5$，则 $\hat{y}-y=1$。正号说明高估了一页。

**复算与练习。** 从[初识预测的输出](first-model.md#read-output)入手，想想两个 4.5 为什么得到 2.25。可以下载 Python 示例，按页面命令运行，再用“核对我的输出”定位差异。章末练习可以换一组数据重算。

<!-- easy-ai-pack -->

## 完整算例 { #examples }

每次只改一个条件，看哪些量变、哪些量不动，再用手算和代码解释原因。

- **[矩阵相乘](matrices.md)**　改一格游戏得分，哪些结果会跟着变？　先修 · 张量与点积

- **[熵与 KL 散度](information.md)**　最常出现的词猜对了，为什么还要付出额外代价？　先修 · 概率与交叉熵

- **[概率校准](calibration.md)**　说有八成把握，十张照片就必须猜对八张吗？　先修 · 分类与校准

- **[二阶提升树](boost.md)**　三粒发芽、三粒没发芽，树为什么只挑出最后一粒？　先修 · 分类损失与集成

- **[从表格到独立测试](pipeline.md)**　里程缺了一格，怎样公平比较四种预测方法？　先修 · 数据划分与近邻

- **[奇异值分解](svd.md)**　把圆拉成椭圆，如果只能留一个方向，应该留哪一个？　先修 · 投影与降维

- **[训练异或网络](xor.md)**　同样学对四个角，两个网络为什么会在中间意见相反？　先修 · 激活与反向传播

- **[自动微分](autodiff.md)**　同一个数走了两条路，反传时该接住哪一路？　先修 · 导数与梯度

- **[归一化的范围](norms.md)**　只改下一帧，第一帧的输出也会变吗？　先修 · 张量与训练稳定性

- **[网络学到了什么](fitnet.md)**　训练全对，为什么换个背景就全错？　先修 · 网络训练

- **[CTC 序列对齐](ctc.md)**　只听见两声鼓，怎样知道哪一帧该写字？　先修 · 分类与循环网络

- **[微型解码器](decoder.md)**　只训练一个参数，能看出模型有没有偷看答案吗？　先修 · 分词与注意力

- **[策略梯度](policy.md)**　拿到 0 分的那一次，能让下一次选择更好吗？　先修 · 价值与策略

- **[时间序列预测](series.md)**　今晚一次猜完七天，和每天猜明天一样吗？　先修 · 划分与时间特征

## 机器学习 · 数据与数学 { #01 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![数据与任务](../static/images/chapters/1.svg)

**数据与任务**

[任务定义](01.md)

[张量与广播](02.md)

[数据划分](03.md)

[练习 · 两列阅读记录](03.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![数学工具](../static/images/chapters/2.svg)

**数学工具**

[向量与投影](../FOUNDATIONS/index.md)

[概率与贝叶斯](05.md)

[导数与梯度](06.md)

[练习 · 晴雨天的损失](06.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![回归与分类](../static/images/chapters/3.svg)

**回归与分类**

[误差与回归](../EXPERIMENTS/two-lines.md)

[梯度下降](../MACHINE_LEARNING/descent.md)

[分类与交叉熵](09.md)

[练习 · 四张卡的梯度](09.md#practice){ .book-practice }

</div>

</div>

## 机器学习 · 模型与评估 { #02 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![评估与泛化](../static/images/chapters/4.svg)

**评估与泛化**

[混淆矩阵](../MACHINE_LEARNING/index.md)

[ROC、PR 与校准](11.md)

[泛化与正则化](12.md)

[练习 · 筛选流星照片](12.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![经典监督学习](../static/images/chapters/5.svg)

**经典监督学习**

[KNN 与 SVM](13.md)

[决策树](14.md)

[集成学习](15.md)

[练习 · 给豆苗预测加一棵树](15.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![无监督学习](../static/images/chapters/6.svg)

**无监督学习**

[K-means](16.md)

[高斯混合与 EM](17.md)

[PCA 与 SVD](18.md)

[练习 · 压缩公园地图](18.md#practice){ .book-practice }

</div>

</div>

## 深度学习 { #03 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![神经网络](../static/images/chapters/7.svg)

**神经网络**

[感知机与 XOR](19.md)

[激活函数](../DEEP_LEARNING/index.md)

[反向传播](../DEEP_LEARNING/backprop.md)

[练习 · 追踪节奏得分](../DEEP_LEARNING/backprop.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![训练与调试](../static/images/chapters/8.svg)

**训练与调试**

[训练循环](22.md)

[优化器](23.md)

[训练稳定性](24.md)

[练习 · 一次亮度修正](24.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![图像与序列](../static/images/chapters/9.svg)

**图像与序列**

[卷积与感受野](25.md)

[CNN 与残差块](26.md)

[RNN、LSTM 与 GRU](27.md)

[练习 · 读两帧像素](27.md#practice){ .book-practice }

</div>

</div>

## 大模型、具身智能与工程 { #04 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Transformer 与语言模型](../static/images/chapters/10.svg)

**Transformer 与语言模型**

[分词与嵌入](28.md)

[注意力与因果掩码](../LLM/index.md)

[语言建模与采样](30.md)

[练习 · 猜下一个词](30.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![搜索与强化学习](../static/images/chapters/11.svg)

**搜索与强化学习**

[BFS 与 A\*](31.md)

[价值与回报](32.md)

[探索与策略](33.md)

[练习 · 桥头寻宝](33.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![工程与实验设计](../static/images/chapters/12.svg)

**工程与实验设计**

[特征与时间](34.md)

[推理服务](35.md)

[线上评估](36.md)

[练习 · 比较两版滤镜](36.md#practice){ .book-practice }

</div>

</div>
