---
hide:
  - navigation
  - toc
---

# 课程目录

[路线图](../index.md#map)　[初识预测](first-model.md)　[按问题选读](../TOPICS/index.md)

<div class="atlas-jumps" markdown>

[课程一览](#overview) [找动画](#find)
[八种经典算法动画](#algorithm-tour)
[AI Infra](#infra)
[原理与推导](#principles)
[完整算例](#examples)
[按问题串读](#paths)
[从基础到论文](#bridges)
[中英概念速查](terms.md)

</div>

<!-- easy-ai-finder -->

## 课程一览 { #overview }

<span id="01"></span>

### 机器学习 { #part-1 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b01" markdown>

![](../static/images/chapters/1.svg)

数据与任务

</div>

[**任务定义** <span>同一组雨量，能预测数值、类别，还是决定要不要收衣服？</span>](../BASICS/01.md)

[**张量与广播** <span>沿批次和特征两个方向分别平移同一组数，结果一样吗？</span>](../BASICS/02.md)

[**数据划分** <span>先标准化再划分，测试集的信息怎样进入了训练集？</span>](../BASICS/03.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 两列阅读记录](../BASICS/03.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b02" markdown>

![](../static/images/chapters/2.svg)

数学工具

</div>

[**向量与投影** <span>把向量长度增至三倍，点积和余弦各变多少？</span>](../FOUNDATIONS/index.md)

[**概率与贝叶斯** <span>相册里有猫的照片变少，搜索结果还一样可信吗？</span>](../BASICS/05.md)

[**导数与梯度** <span>移动两个采样点，何时割线能逼近切线？</span>](../BASICS/06.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 晴雨天的损失](../BASICS/06.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b03" markdown>

![](../static/images/chapters/3.svg)

回归与分类

</div>

[**误差与回归** <span>只拖一个点，哪种误差更容易改变两条线的排名？</span>](../EXPERIMENTS/two-lines.md)

[**梯度下降** <span>沿同一条曲线，何时跨过谷底反而越走越远？</span>](../MACHINE_LEARNING/descent.md)

[**分类与交叉熵** <span>给全部分数加同一个常量，Softmax 和交叉熵会变吗？</span>](../BASICS/09.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 四张卡的梯度](../BASICS/09.md#practice)

</div>

</div>

</div>

<span id="02"></span>

<div id="part-2" class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b04" markdown>

![](../static/images/chapters/4.svg)

评估与泛化

</div>

[**混淆矩阵** <span>降低阈值，哪些漏掉的猫会重新被找到？</span>](../MACHINE_LEARNING/index.md)

[**ROC、PR 与校准** <span>有猫的照片占比变了，ROC 和 PR 会一起变吗？</span>](../BASICS/11.md)

[**泛化与正则化** <span>反复换训练集，模型曲线的摆动能告诉你什么？</span>](../BASICS/12.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 筛选流星照片](../BASICS/12.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b05" markdown>

![](../static/images/chapters/5.svg)

经典监督学习

</div>

[**KNN 与 SVM** <span>加一个近邻或移动一个支持向量，哪段边界会变化？</span>](../BASICS/13.md)

[**决策树** <span>滑动一次切分线，父节点和子节点的混杂程度怎样变化？</span>](../BASICS/14.md)

[**集成学习** <span>逐棵加入决策树，对比森林投票与逐轮拟合负梯度。</span>](../BASICS/15.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 给豆苗预测加一棵树](../BASICS/15.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b06" markdown>

![](../static/images/chapters/6.svg)

无监督学习

</div>

[**K-means** <span>固定样本改变初始中心，分组为什么会不同？</span>](../BASICS/16.md)

[**高斯混合与 EM** <span>拉开两个分布，边界上的样本怎样改变归属概率？</span>](../BASICS/17.md)

[**PCA 与 SVD** <span>旋转投影轴，方差最大时，重建误差怎样变化？</span>](../BASICS/18.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 压缩公园地图](../BASICS/18.md#practice)

</div>

</div>

</div>

<span id="03"></span>

### 深度学习 { #part-3 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b07" markdown>

![](../static/images/chapters/7.svg)

神经网络

</div>

[**感知机与 XOR** <span>加一层非线性，原来分不开的四个点怎样重新排列？</span>](../BASICS/19.md)

[**激活函数** <span>对同一批输入比较输出、斜率和传回的梯度。</span>](../DEEP_LEARNING/index.md)

[**反向传播** <span>沿计算图反向走，哪个乘数会让权重收不到梯度？</span>](../DEEP_LEARNING/backprop.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 追踪节奏得分](../DEEP_LEARNING/backprop.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b08" markdown>

![](../static/images/chapters/8.svg)

训练与调试

</div>

[**训练循环** <span>漏掉一次梯度清零，下一次更新多了哪一项？</span>](../BASICS/22.md)

[**优化器** <span>同一狭长谷底，SGD、动量法和 AdamW 各走哪条路？</span>](../BASICS/23.md)

[**训练稳定性** <span>为什么多加一条捷径，梯度就多了一条路？</span>](../BASICS/24.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 一次亮度修正](../BASICS/24.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b09" markdown>

![](../static/images/chapters/9.svg)

图像与序列

</div>

[**卷积与感受野** <span>移动卷积核，输出中的一个点依赖哪些原始像素？</span>](../BASICS/25.md)

[**CNN 与残差块** <span>改变步幅和池化，哪些细节不能恢复？</span>](../BASICS/26.md)

[**RNN、LSTM 与 GRU** <span>把关键信号放到序列开头，跟踪记忆随时间怎样变化。</span>](../BASICS/27.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 读两帧像素](../BASICS/27.md#practice)

</div>

</div>

</div>

<span id="04"></span>

### 大模型 { #part-4 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b10" markdown>

![](../static/images/chapters/10.svg)

Transformer 与语言模型

</div>

[**分词与嵌入** <span>改变分词方式，序列长度和位置编码怎样变化？</span>](../BASICS/28.md)

[**注意力与因果掩码** <span>只改未来词元的值，当前输出应该变吗？</span>](../LLM/index.md)

[**语言建模与采样** <span>让同一组分数经过不同温度，低概率词元会怎样？</span>](../BASICS/30.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 猜下一个词](../BASICS/30.md#practice)

</div>

</div>

</div>

### 具身智能 { #part-5 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b11" markdown>

![](../static/images/chapters/11.svg)

搜索与强化学习

</div>

[**BFS 与 A\*** <span>在同一迷宫里换启发函数，搜索会访问哪些格子？</span>](../BASICS/31.md)

[**价值与回报** <span>把奖励移远，折扣因子如何改变路径选择？</span>](../BASICS/32.md)

[**探索与策略** <span>调节探索概率，短期奖励和长期发现如何权衡？</span>](../BASICS/33.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 桥头寻宝](../BASICS/33.md#practice)

</div>

</div>

</div>

### 其他 { #part-6 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b12" markdown>

![](../static/images/chapters/12.svg)

工程与实验设计

</div>

[**特征与时间** <span>把时间拨回昨天，预测时真的能拿到这个数吗？</span>](../BASICS/34.md)

[**推理服务** <span>增大批次，吞吐量和单次请求等待时间如何变化？</span>](../BASICS/35.md)

[**线上评估** <span>简单题和难题都答得更好，总分为什么反而低了？</span>](../BASICS/36.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: 练习 · 比较两版滤镜](../BASICS/36.md#practice)

</div>

</div>

</div>

## AI Infra · 训练与推理系统 { #infra }

从[一张训练时间线](../INFRA/profile.md)开始。先找耗时，再算显存和通信，最后判断一次提速能不能让更多请求按时完成。图里的硬件和负载是教学假设，可以手算核对。

### 单卡与数据管线

<div class="atlas-worked" markdown>

[<b>起点</b> **性能分析与关键路径** <span>算子快了四倍，训练为什么只快了一点？</span>](../INFRA/profile.md)

[<b>单卡</b> **GPU 算力与带宽** <span>如何判断 GPU 在等数据还是做计算？</span>](../INFRA/roofline.md)

[<b>供数</b> **数据管线与预取** <span>加快读取后，GPU 为什么还会空等？</span>](../INFRA/prefetch.md)

</div>

### 多卡训练与恢复

<div class="atlas-worked" markdown>

[<b>通信</b> **梯度同步与集合通信** <span>四张卡各算一部分，怎样得到同一个梯度？</span>](../INFRA/collective.md)

[<b>显存</b> **训练显存与状态分片** <span>十亿参数训练到底要多少显存？</span>](../INFRA/sharding.md)

[<b>扩展</b> **并行策略与流水线空泡** <span>四张卡排成流水线，为什么会有空泡？</span>](../INFRA/pipelinepp.md)

[<b>恢复</b> **检查点与故障恢复** <span>存得越勤，训练完成得越早吗？</span>](../INFRA/recovery.md)

</div>

### 推理与服务质量

<div class="atlas-worked" markdown>

[<b>容量</b> **KV 缓存与分页** <span>显存还有空位，为什么接不了新请求？</span>](../INFRA/paging.md)

[<b>调度</b> **预填充与解码调度** <span>长提示词进来，正在生成的回答为什么卡住？</span>](../INFRA/prefilling.md)

[<b>上线</b> **服务目标与有效吞吐** <span>吞吐更高，按时完成的请求反而更少？</span>](../INFRA/goodput.md)

</div>

## 原理与推导 { #principles }

先猜改变一个条件会发生什么，再看动画、手算和反例。最后试着向别人解释，哪些假设一旦去掉，结论就会改变。

<div class="atlas-worked" markdown>

[<b>推理</b> **约束满足** <span>不用训练也能排出日程吗？</span>](../PRINCIPLES/constraints.md)

[<b>估计</b> **似然与预测** <span>连续四次正面，下次概率就是 1 吗？</span>](../PRINCIPLES/likelihood.md)

[<b>决策</b> **基率与决策** <span>同一个模型，报警怎么突然不准了？</span>](../PRINCIPLES/shift.md)

[<b>验证</b> **模型的配对比较** <span>多答对六题，证据有多强？</span>](../PRINCIPLES/compare.md)

[<b>解释</b> **特征重要性** <span>重要性为零，就能删掉这一列吗？</span>](../PRINCIPLES/reliance.md)

[<b>推断</b> **贝叶斯网络** <span>两个独立的原因，怎么忽然相关了？</span>](../PRINCIPLES/evidence.md)

[<b>序列</b> **三种注意力** <span>谁在查询，谁可以被看到？</span>](../PRINCIPLES/routing.md)

[<b>表示</b> **迁移学习** <span>只换分类头，能学到新任务吗？</span>](../PRINCIPLES/transfer.md)

[<b>生成</b> **生成对抗网络** <span>骗过旧判别器，就学到了分布吗？</span>](../PRINCIPLES/adversary.md)

[<b>规划</b> **博弈树** <span>对手会选最差的一步，还是掷硬币？</span>](../PRINCIPLES/game.md)

</div>

## 完整算例 { #examples }

<!-- easy-ai-pack -->

<div class="atlas-worked" markdown>

[<b>先修 · 张量与点积</b> **矩阵相乘** <span>改一格游戏得分，哪些结果会跟着变？</span>](../BASICS/matrices.md)

[<b>先修 · 概率与交叉熵</b> **熵与 KL 散度** <span>最常出现的词猜对了，为什么还要付出额外代价？</span>](../BASICS/information.md)

[<b>先修 · 分类与校准</b> **概率校准** <span>说有八成把握，十张照片就必须猜对八张吗？</span>](../BASICS/calibration.md)

[<b>先修 · 分类损失与集成</b> **二阶提升树** <span>三粒发芽、三粒没发芽，树为什么只挑出最后一粒？</span>](../BASICS/boost.md)

[<b>先修 · 数据划分与近邻</b> **从表格到独立测试** <span>里程缺了一格，怎样公平比较四种预测方法？</span>](../BASICS/pipeline.md)

[<b>先修 · 投影与降维</b> **奇异值分解** <span>把圆拉成椭圆，如果只能留一个方向，应该留哪一个？</span>](../BASICS/svd.md)

[<b>先修 · 激活与反向传播</b> **训练异或网络** <span>同样学对四个角，两个网络为什么会在中间意见相反？</span>](../BASICS/xor.md)

[<b>先修 · 导数与梯度</b> **自动微分** <span>同一个数走了两条路，反传时该接住哪一路？</span>](../BASICS/autodiff.md)

[<b>先修 · 张量与训练稳定性</b> **归一化的范围** <span>展开立方体，看下一帧怎样影响第一帧的输出。</span>](../BASICS/norms.md)

[<b>先修 · 网络训练</b> **网络学到了什么** <span>训练全对，为什么换个背景就全错？</span>](../BASICS/fitnet.md)

[<b>先修 · 分类与循环网络</b> **CTC 序列对齐** <span>只听见两声鼓，怎样知道哪一帧该写字？</span>](../BASICS/ctc.md)

[<b>先修 · 分词与注意力</b> **微型解码器** <span>只训练一个参数，能看出模型有没有偷看答案吗？</span>](../BASICS/decoder.md)

[<b>先修 · 价值与策略</b> **策略梯度** <span>拿到 0 分的那一次，能让下一次选择更好吗？</span>](../BASICS/policy.md)

[<b>先修 · 划分与时间特征</b> **时间序列预测** <span>今晚一次猜完七天，和每天猜明天一样吗？</span>](../BASICS/series.md)

</div>

## 经典算法动画对照 { #algorithm-tour }

**跟着同一批点走。** 从[逻辑回归的阈值](09.md#algorithm-09)开始，比较 [KNN 和 SVM 的分界](13.md#algorithm-13)，再看[决策树怎样切平面](14.md#algorithm-14)、[随机森林怎样投票](15.md#algorithm-15)。最后擦掉标签，观察 [K-means 的三个中心](16.md#algorithm-16)。

**换一种预测任务。** 看[线性回归怎样找到斜率](../EXPERIMENTS/two-lines.md#algorithm-07)，或试试[朴素贝叶斯会不会相信重复的消息](05.md#algorithm-05)。

## 怎样读这些动画？

**先猜，再看图。** 拖动一个滑块，观察哪些量随之改变。切换 A、B，对比[相同准确率下的误判代价](../MACHINE_LEARNING/index.md#figure-classification)，或看看[概率减半](information.md#figure-information-surprise)会多花几比特。

**控制播放。** 点“复位”回到正文的起点。可以逐步查看、慢放或放大。关闭“本标签页自动播放”后，仍可单独播放任意动画。系统开启“减少动态效果”时默认静止。

**保存画面。** 点链接图标，复制当前参数和画面。试着打开[步长过大的梯度下降](06.md?lab=b06a&x=0&mode=2#figure-b06a)或[顺序反转的流匹配](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve)。

**读懂符号。** $x_i$ 表示第 $i$ 个数，$\sum$ 表示求和。若预测值 $\hat{y}=6$，实际值 $y=5$，则 $\hat{y}-y=1$。正号说明高估了一页。

**复算与练习。** 从[初识预测的输出](first-model.md#read-output)入手，想想两个 4.5 为什么得到 2.25。可以下载 Python 示例，按页面命令运行，再用“核对我的输出”定位差异。章末练习可以换一组数据重算。

## 按问题串读 { #paths }

<div class="atlas-routes" markdown>

**模型还在犯错，参数为什么不动了？**<br>
[比较误差](../EXPERIMENTS/two-lines.md) → [寻找下降方向](../MACHINE_LEARNING/descent.md) → [看激活函数的斜率](../DEEP_LEARNING/index.md) → [追踪反向传播](../DEEP_LEARNING/backprop.md) → [八种激活函数图鉴](../TOPICS/activations.md)

**为什么一个字接着一个字，就能写成一句话？**<br>
[向量的方向](../FOUNDATIONS/index.md) → [文字变成向量](../BASICS/28.md) → [哪些词彼此可见](../LLM/index.md) → [从概率里选下一个词](../BASICS/30.md) → [训练一个参数](../BASICS/decoder.md)

**相册找猫，准确率 98% 为什么还可能一只都没找到？**<br>
[从总数算概率](../BASICS/05.md) → [数清每种错误](../MACHINE_LEARNING/index.md) → [改变相册中猫的比例](../BASICS/11.md)

</div>

## 从基础读到论文 { #bridges }

选一个问题看动画。每个问题都附有三个入口，分别回顾基础、展开关键推导、检验一个具体结论。

### 学习与生成 { #bridge-learn }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/prediction.svg)

[**为什么练习题全对，下一题却猜错了？**](../BASICS/first-model.md#intuition)

[定义任务](../BASICS/01.md) → [求最佳猜测](../BASICS/first-model.md#derive) → [换一批数据](../BASICS/first-model.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/lora.svg)

[**只调几个参数，能学到哪些新方向？**](../TOPICS/lora.md#intuition)

[矩阵与秩](../BASICS/18.md) → [算第一次更新](../TOPICS/lora.md#derive) → [对照不同秩](../TOPICS/lora.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/diffusion.svg)

[**一团噪声怎样生成两个不同的峰？**](../TOPICS/diffusion.md#intuition)

[区分两组样本](../BASICS/17.md) → [反推上一步](../TOPICS/diffusion.md#derive) → [改变反向方差](../TOPICS/diffusion.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/dpo.svg)

[**偏好损失降了，模型就会多写人喜欢的答案吗？**](../TOPICS/dpo.md#intuition)

[生成概率](../BASICS/30.md) → [偏好比值](../TOPICS/dpo.md#derive) → [核对 Cal-DPO](../TOPICS/dpo.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/vae.svg)

[**自编码器加了一点噪声，为什么就能生成新样本？**](../TOPICS/vae.md#intuition)

[压缩与还原](../BASICS/18.md) → [推导最优解](../TOPICS/vae.md#derive) → [今天的生成模型](../TOPICS/vae.md#research)

</div>

</div>

### 特征与表示 { #bridge-represent }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/activations.svg)

[**两个函数都有一半的零，区别在哪？**](../TOPICS/activations.md#intuition)

[看切线](../DEEP_LEARNING/index.md) → [推导门控梯度](../TOPICS/activations.md#derive) → [检验稀疏性](../TOPICS/activations.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/vision.svg)

[**交换拼图，模型还能认出原来的小屋吗？**](../TOPICS/vision.md#intuition)

[位置与池化](../BASICS/26.md) → [给图块加位置](../TOPICS/vision.md#derive) → [复核 ViT 消融](../TOPICS/vision.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/clip.svg)

[**怎样教模型给一张图找出两句正确的描述？**](../TOPICS/clip.md#intuition)

[分类损失](../BASICS/09.md) → [双向匹配](../TOPICS/clip.md#derive) → [检查假负例](../TOPICS/clip.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/graph.svg)

[**传几轮消息，能知道自己在多大的圈里？**](../TOPICS/graph.md#intuition)

[矩阵相乘](../BASICS/matrices.md) → [逐层传信](../TOPICS/graph.md#derive) → [随机游走编码](../TOPICS/graph.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/detection.svg)

[**两个框都圈住了同一只猫，该留哪一个？**](../TOPICS/detection.md#intuition)

[卷积找边缘](../BASICS/26.md) → [算 IoU 与 AP](../TOPICS/detection.md#derive) → [不用 NMS 行吗？](../TOPICS/detection.md#research)

</div>

</div>

### 证据与因果 { #bridge-evidence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/conformal.svg)

[**怎样给不确定的答案画一个范围？**](../TOPICS/conformal.md#intuition)

[条件概率](../BASICS/05.md) → [排误差的名次](../TOPICS/conformal.md#derive) → [检验分布变化](../TOPICS/conformal.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/rag.svg)

[**资料找齐了，为什么回答依然不可靠？**](../TOPICS/rag.md#intuition)

[精确率与召回率](../BASICS/11.md) → [核对每条引用](../TOPICS/rag.md#derive) → [读 RAG 原文](../TOPICS/rag.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/passk.svg)

[**多一个候选，怎么反而更容易选错？**](../TOPICS/passk.md#intuition)

[采样](../BASICS/30.md) → [穷举候选组合](../TOPICS/passk.md#derive) → [检验验证器](../TOPICS/passk.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/causal.svg)

[**两组的完成率都更高，合起来怎么更低？**](../TOPICS/causal.md#intuition)

[分组比较](../BASICS/36.md) → [统一权重](../TOPICS/causal.md#derive) → [推算因果界限](../TOPICS/causal.md#research)

</div>

</div>

### 计算与效率 { #bridge-compute }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/attention.svg)

[**注意力表太长，一块一块算行吗？**](../TOPICS/attention.md#intuition)

[手算一行](../LLM/index.md) → [合并两块](../TOPICS/attention.md#derive) → [核对访存量](../TOPICS/attention.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/kvcache.svg)

[**生成下一个词时，哪些计算能省下来？**](../TOPICS/kvcache.md#intuition)

[微型解码器](../BASICS/decoder.md) → [估算缓存用量](../TOPICS/kvcache.md#derive) → [比较共享键值](../TOPICS/kvcache.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/quantization.svg)

[**少用几位数，哪些误差会被放大？**](../TOPICS/quantization.md#intuition)

[向量点积](../FOUNDATIONS/index.md) → [分解输出误差](../TOPICS/quantization.md#derive) → [验证通道缩放](../TOPICS/quantization.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/moe.svg)

[**六个名额，为什么放不下六个词元？**](../TOPICS/moe.md#intuition)

[组合多种预测](../BASICS/15.md) → [追踪路由负载](../TOPICS/moe.md#derive) → [检验选择偏置](../TOPICS/moe.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/precision.svg)

[**同一个梯度，存成 FP16 为什么会变成 0？**](../TOPICS/precision.md#intuition)

[信号和梯度](../BASICS/24.md) → [推导范围与缩放](../TOPICS/precision.md#derive) → [完整训练方案](../TOPICS/precision.md#research)

</div>

</div>

### 建模与应用 { #bridge-use }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/flow.svg)

[**用直线教模型，为什么生成时走的是曲线？**](../TOPICS/flow.md#intuition)

[导数与切线](../BASICS/06.md) → [算出速度场](../TOPICS/flow.md#derive) → [对照解析解](../TOPICS/flow.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/physics.svg)

[**弹簧的位置都对了，为什么运动还会错？**](../TOPICS/physics.md#intuition)

[自动微分](../BASICS/autodiff.md) → [推导约束损失](../TOPICS/physics.md#derive) → [移动检查点](../TOPICS/physics.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/ranking.svg)

[**最想读的那本书，为什么没上推荐榜？**](../TOPICS/ranking.md#intuition)

[排序与召回](../BASICS/11.md) → [折算排名得分](../TOPICS/ranking.md#derive) → [重排前五本](../TOPICS/ranking.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/agents.svg)

[**同样答「还剩 48 页」，哪一次有据可查？**](../TOPICS/agents.md#intuition)

[文本生成](../BASICS/30.md) → [推算重试代价](../TOPICS/agents.md#derive) → [核对执行记录](../TOPICS/agents.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/kalman.svg)

[**车轮会打滑，传感器又不准，小车怎样知道自己在哪？**](../TOPICS/kalman.md#intuition)

[闭环控制](../ROUTES/embodied.md) → [推导增益](../TOPICS/kalman.md#derive) → [推广到机器人](../TOPICS/kalman.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/pid.svg)

[**小车开向终点，为什么会冲过头再晃回来？**](../TOPICS/pid.md#intuition)

[闭环控制](../ROUTES/embodied.md) → [推导误差与阻尼](../TOPICS/pid.md#derive) → [在机器人里的位置](../TOPICS/pid.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/imitation.svg)

[**照着专家开车，为什么一个坑就让模型冲出车道？**](../TOPICS/imitation.md#intuition)

[策略梯度](../BASICS/policy.md) → [算误差上界](../TOPICS/imitation.md#derive) → [今天的机器人怎样学](../TOPICS/imitation.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/anomaly.svg)

[**温度和电流都在正常范围里，为什么还算异常？**](../TOPICS/anomaly.md#intuition)

[PCA 与方差](../BASICS/18.md) → [推导距离与阈值](../TOPICS/anomaly.md#derive) → [高维与时间序列](../TOPICS/anomaly.md#research)

</div>

</div>

### 长序列与生成 { #bridge-sequence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/rope.svg)

[**两个词一起往后挪，为什么注意力分数没变？**](../TOPICS/rope.md#intuition)

[词元与位置](../BASICS/28.md) → [推导相对位置](../TOPICS/rope.md#derive) → [核对有效长度](../TOPICS/rope.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/ssm.svg)

[**空一拍和收到 0，记忆会一样吗？**](../TOPICS/ssm.md#intuition)

[循环网络](../BASICS/27.md) → [展开记忆权重](../TOPICS/ssm.md#derive) → [检查并行计算](../TOPICS/ssm.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/constrained.svg)

[**格式全对，为什么猫卡反而多了？**](../TOPICS/constrained.md#intuition)

[分词与词元](../BASICS/28.md) → [追踪词元边界](../TOPICS/constrained.md#derive) → [比较成品概率](../TOPICS/constrained.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/speculative.svg)

[**草稿猜错了，还能按大模型的概率生成吗？**](../TOPICS/speculative.md#intuition)

[语言建模与采样](../BASICS/30.md) → [计算拒绝后的分布](../TOPICS/speculative.md#derive) → [估算加速比](../TOPICS/speculative.md#research)

</div>

</div>

### 模型怎样学到规律 { #bridge-learning }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/acquire.svg)

[**只准测一次，应该挑最拿不准的那一档吗？**](../TOPICS/acquire.md#intuition)

[信息熵](../BASICS/information.md) → [算还会错几次](../TOPICS/acquire.md#derive) → [校正抽样偏差](../TOPICS/acquire.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/selfsupervised.svg)

[**两种视图的表示完全一致，模型就学会了吗？**](../TOPICS/selfsupervised.md#intuition)

[主成分分析](../BASICS/18.md) → [防止表示坍塌](../TOPICS/selfsupervised.md#derive) → [检验特征冗余](../TOPICS/selfsupervised.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/descent2.svg)

[**训练误差归零后，再加参数会怎样？**](../TOPICS/descent2.md#intuition)

[低秩近似](../BASICS/svd.md) → [寻找最小范数解](../TOPICS/descent2.md#derive) → [改变试音范围](../TOPICS/descent2.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/scaling.svg)

[**训练预算不变，模型越大越好吗？**](../TOPICS/scaling.md#intuition)

[微型解码器](../BASICS/decoder.md) → [分配训练算力](../TOPICS/scaling.md#derive) → [比较推理成本](../TOPICS/scaling.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/augmentation.svg)

[**多造一些旋转后的样本，为什么有时帮忙、有时帮倒忙？**](../TOPICS/augmentation.md#intuition)

[正则化与过拟合](../BASICS/12.md) → [算错标比例](../TOPICS/augmentation.md#derive) → [迁移与自监督](../TOPICS/augmentation.md#research)

</div>

</div>

[回到学习方向 ↑](../index.md#map)　[按问题选读 →](../TOPICS/index.md)
