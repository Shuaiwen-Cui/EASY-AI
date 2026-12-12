---
hide:
  - navigation
  - toc
  - footer
title: EASY-AI · 用动画理解人工智能
---

<div class="atlas-hero" markdown>
<div class="atlas-lead" markdown>

<span class="atlas-kicker">AI 可视化教程</span>

# AI 怎样从数据中<br>学到规律？

五个白点记录了五次阅读。假设每分钟读 2 页，读 5 分钟就能读完 10 页。可最后一次，实际读了 11 页。

**拖动滑块**，试着让橙色的误差线变短。要让五次预测合起来尽量准，该选怎样的阅读速度？

[猜猜第六次 :material-arrow-right:](BASICS/first-model.md){ .atlas-primary }
[学习地图 :material-arrow-down:](#map){ .atlas-secondary }

</div>
<div class="atlas-plot" data-reading>
<p>五个观测点为 (1, 2)、(2, 5)、(3, 5)、(4, 7)、(5, 11)。每分钟预测 2 页时，五次预测的平均平方误差最小，为 0.8。</p>
</div>
</div>

<div class="atlas-key" markdown>

**为什么模型停在每分钟 2 页？** 此时预测是 2、4、6、8、10 页，和实际页数分别相差 0、1、1、1、1 页。把这五个差距各自平方再取平均，得到的**均方误差是 0.8**。线再陡一点，最后一次会猜得更准，整体误差却会变大。[看看为什么 →](MACHINE_LEARNING/descent.md#reading)

</div>

## 学习地图 { #map }

<div class="atlas-jumps" markdown>

[01　数据与数学](#part-1)
[02　模型与评估](#part-2)
[03　神经网络](#part-3)
[04　语言与决策](#part-4)
[按问题串读](#paths)
[专题篇 →](TOPICS/index.md)

</div>

先读[序章](BASICS/first-model.md)，猜第六次能读几页。想知道为什么选平均值，可以[一起推导](BASICS/first-model.md#derive)。准备好读论文了？从[预测区间](TOPICS/conformal.md)、[LoRA](TOPICS/lora.md) 或[分块注意力](TOPICS/attention.md)开始。下面是基础篇的 **12 章 36 讲**。

### 01　从样本到预测 { #part-1 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b01" markdown>

![](static/images/chapters/1.svg)

**B01** 数据与任务

</div>

[<b>01</b> **任务定义** <span>同一组雨量，能预测数值、类别，还是决定要不要收衣服？</span>](BASICS/01.md)

[<b>02</b> **张量与广播** <span>沿批次和特征两个方向分别平移同一组数，结果一样吗？</span>](BASICS/02.md)

[<b>03</b> **数据划分** <span>先标准化再划分，测试集的信息怎样进入了训练集？</span>](BASICS/03.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b02" markdown>

![](static/images/chapters/2.svg)

**B02** 数学直觉

</div>

[<b>04</b> **向量与投影** <span>把向量长度增至三倍，点积和余弦各变多少？</span>](FOUNDATIONS/index.md)

[<b>05</b> **概率与贝叶斯** <span>相册里有猫的照片变少，搜索结果还一样可信吗？</span>](BASICS/05.md)

[<b>06</b> **导数与梯度** <span>移动两个采样点，何时割线能逼近切线？</span>](BASICS/06.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b03" markdown>

![](static/images/chapters/3.svg)

**B03** 回归与优化

</div>

[<b>07</b> **误差与回归** <span>只拖一个点，哪种误差更容易改变两条线的排名？</span>](EXPERIMENTS/two-lines.md)

[<b>08</b> **梯度下降** <span>沿同一条曲线，何时跨过谷底反而越走越远？</span>](MACHINE_LEARNING/descent.md)

[<b>09</b> **分类与交叉熵** <span>给全部分数加同一个常量，Softmax 和交叉熵会变吗？</span>](BASICS/09.md)

</div>

</div>

### 02　选模型，验模型 { #part-2 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b04" markdown>

![](static/images/chapters/4.svg)

**B04** 评估与泛化

</div>

[<b>10</b> **混淆矩阵** <span>降低阈值，哪些漏掉的猫会重新被找到？</span>](MACHINE_LEARNING/index.md)

[<b>11</b> **ROC、PR 与校准** <span>有猫的照片占比变了，ROC 和 PR 会一起变吗？</span>](BASICS/11.md)

[<b>12</b> **泛化与正则化** <span>反复换训练集，模型曲线的摆动能告诉你什么？</span>](BASICS/12.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b05" markdown>

![](static/images/chapters/5.svg)

**B05** 经典监督学习

</div>

[<b>13</b> **KNN 与 SVM** <span>加一个近邻或移动一个支持向量，哪段边界会变化？</span>](BASICS/13.md)

[<b>14</b> **决策树** <span>滑动一次切分线，父节点和子节点的混杂程度怎样变化？</span>](BASICS/14.md)

[<b>15</b> **集成学习** <span>逐棵加入决策树，对比森林投票与逐轮拟合负梯度。</span>](BASICS/15.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b06" markdown>

![](static/images/chapters/6.svg)

**B06** 无监督学习

</div>

[<b>16</b> **K-means** <span>固定样本改变初始中心，分组为什么会不同？</span>](BASICS/16.md)

[<b>17</b> **高斯混合与 EM** <span>拉开两个分布，边界上的样本怎样改变归属概率？</span>](BASICS/17.md)

[<b>18</b> **PCA 与 SVD** <span>旋转投影轴，方差最大时，重建误差怎样变化？</span>](BASICS/18.md)

</div>

</div>

### 03　看清神经网络怎样学习 { #part-3 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b07" markdown>

![](static/images/chapters/7.svg)

**B07** 神经网络

</div>

[<b>19</b> **感知机与 XOR** <span>加一层非线性，原来分不开的四个点怎样重新排列？</span>](BASICS/19.md)

[<b>20</b> **激活函数** <span>对同一批输入比较输出、斜率和传回的梯度。</span>](DEEP_LEARNING/index.md)

[<b>21</b> **反向传播** <span>沿计算图反向走，哪个乘数会让权重收不到梯度？</span>](DEEP_LEARNING/backprop.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b08" markdown>

![](static/images/chapters/8.svg)

**B08** 训练与调试

</div>

[<b>22</b> **训练循环** <span>漏掉一次梯度清零，下一次更新多了哪一项？</span>](BASICS/22.md)

[<b>23</b> **优化器** <span>同一狭长谷底，SGD、动量法和 AdamW 各走哪条路？</span>](BASICS/23.md)

[<b>24</b> **训练稳定性** <span>为什么多加一条捷径，梯度就多了一条路？</span>](BASICS/24.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b09" markdown>

![](static/images/chapters/9.svg)

**B09** 图像与序列

</div>

[<b>25</b> **卷积与感受野** <span>移动卷积核，输出中的一个点依赖哪些原始像素？</span>](BASICS/25.md)

[<b>26</b> **CNN 与残差块** <span>改变步幅和池化，哪些细节不能恢复？</span>](BASICS/26.md)

[<b>27</b> **RNN、LSTM 与 GRU** <span>把关键信号放到序列开头，跟踪记忆随时间怎样变化。</span>](BASICS/27.md)

</div>

</div>

### 04　从语言理解到决策 { #part-4 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b10" markdown>

![](static/images/chapters/10.svg)

**B10** Transformer 与语言模型

</div>

[<b>28</b> **分词与嵌入** <span>改变分词方式，序列长度和位置编码怎样变化？</span>](BASICS/28.md)

[<b>29</b> **注意力与因果掩码** <span>只改未来词元的值，当前输出应该变吗？</span>](LLM/index.md)

[<b>30</b> **语言建模与采样** <span>让同一组分数经过不同温度，低概率词元会怎样？</span>](BASICS/30.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b11" markdown>

![](static/images/chapters/11.svg)

**B11** 搜索与强化学习

</div>

[<b>31</b> **BFS 与 A\*** <span>在同一迷宫里换启发函数，搜索会访问哪些格子？</span>](BASICS/31.md)

[<b>32</b> **价值与回报** <span>把奖励移远，折扣因子如何改变路径选择？</span>](BASICS/32.md)

[<b>33</b> **探索与策略** <span>调节探索概率，短期奖励和长期发现如何权衡？</span>](BASICS/33.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b12" markdown>

![](static/images/chapters/12.svg)

**B12** 工程与实验设计

</div>

[<b>34</b> **特征与时间** <span>把时间拨回昨天，预测时真的能拿到这个数吗？</span>](BASICS/34.md)

[<b>35</b> **推理服务** <span>增大批次，吞吐量和单次请求等待时间如何变化？</span>](BASICS/35.md)

[<b>36</b> **线上评估** <span>简单题和难题都答得更好，总分为什么反而低了？</span>](BASICS/36.md)

</div>

</div>

## 按问题串读 { #paths }

<div class="atlas-routes" markdown>

**模型还在犯错，参数为什么不动了？**<br>
[比较误差](EXPERIMENTS/two-lines.md) → [寻找下降方向](MACHINE_LEARNING/descent.md) → [看激活函数的斜率](DEEP_LEARNING/index.md) → [追踪反向传播](DEEP_LEARNING/backprop.md) → [八种激活函数图鉴](TOPICS/activations.md)

**为什么一个字接着一个字，就能写成一句话？**<br>
[向量的方向](FOUNDATIONS/index.md) → [文字变成向量](BASICS/28.md) → [哪些词彼此可见](LLM/index.md) → [从概率里选下一个词](BASICS/30.md)

**相册找猫，准确率 98% 为什么还可能一只都没找到？**<br>
[从总数算概率](BASICS/05.md) → [数清每种错误](MACHINE_LEARNING/index.md) → [改变相册中猫的比例](BASICS/11.md)

</div>

## 接下来还能探索什么？

从[专题篇](TOPICS/index.md)进入完整讲解。下面这些延伸问题可以先从标出的基础章节开始思考。

<div class="atlas-future" markdown>

**小语言模型**　[B08](#b08) · [B10](#b10)<br>
跟踪一个词元走过多层网络，看共享键值头会节省哪些缓存。

**微调与对齐**　[B10](#b10) · [B11](#b11)<br>
改变低秩矩阵的秩，在同一验证集上比较参数量和误差。

**检索增强生成**　[B02](#b02) · [B04](#b04) · [B10](#b10)<br>
从文档切块到答案引用，在哪一步丢失了关键证据？

**智能体**　[B10](#b10) · [B12](#b12)<br>
让一个工具超时，看智能体怎样重试、改道或停止。

**视觉与多模态**　[B09](#b09) · [B10](#b10)<br>
遮住一块图像，哪些候选文本的匹配分数变化最大？

**扩散与流匹配**　[B02](#b02) · [B08](#b08)<br>
固定初始噪声，改变采样步数，轨迹和结果如何变化？

**推荐与搜索**　[B04](#b04) · [B05](#b05) · [B12](#b12)<br>
从召回、排序到重排，追踪一条候选在哪一轮被淘汰。

**具身智能**　[B09](#b09) · [B11](#b11)<br>
把一步观测误差加入模拟轨迹，看闭环偏差是否累积。

**训练与推理系统**　[B08](#b08) · [B10](#b10) · [B12](#b12)<br>
增加上下文长度，观察缓存、排队和首词元延迟。

**时间序列与异常检测**　[B01](#b01) · [B04](#b04) · [B09](#b09)<br>
把每天读的页数分成相邻的两组，测试数据与训练数据重合了多少？

**端侧 AI 与 TinyML**　[B08](#b08) · [B12](#b12)<br>
拖动量化范围，让截断和舍入两种误差此消彼长。

**科学机器学习**　[B02](#b02) · [B07](#b07) · [B09](#b09)<br>
改变物理约束的权重，拟合误差和物理残差怎样变化？

</div>
