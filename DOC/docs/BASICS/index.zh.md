# 按讲次查找

同一张照片，为什么人一眼能认出猫，模型却只能给出一个分数？从一个预测开始，看看数据怎样变成规则，规则又怎样接受检验。这里有 **12 章 36 讲，92 幅交互图**。可以顺着读，也可以从感兴趣的图开始。

[序章 · 猜猜第六次](first-model.md){ .md-button }
[从第 01 讲开始 :material-arrow-right:](01.md){ .md-button .md-button--primary }
[回到路线图](../index.md#map){ .md-button }
[中英概念速查](terms.md){ .md-button }

## 经典算法动画对照 { #algorithm-tour }

**跟着同一批点走。** 从[逻辑回归的阈值](09.md#algorithm-09)开始，比较 [KNN 和 SVM 的分界](13.md#algorithm-13)，再看[决策树怎样切平面](14.md#algorithm-14)、[随机森林怎样投票](15.md#algorithm-15)。最后擦掉标签，观察 [K-means 的三个中心](16.md#algorithm-16)。

**换一种预测任务。** 看[线性回归怎样找到斜率](../EXPERIMENTS/two-lines.md#algorithm-07)，或试试[朴素贝叶斯会不会相信重复的消息](05.md#algorithm-05)。

## 怎样读这些动画？

点**复位**，让画面停在正文的起点。拖动滑块时只改一个条件，把原来的数记在心里，再看图上谁跟着变。遇到分步计算，可以点**上一步**和**下一步**来回检查，或用 **0.5×** 慢放。屏幕小的时候点**放大**。

想逐行推导时，关掉**本标签页自动播放**，整页的图都会停下来。可以单独播放任意一张。重新打开开关，手动调整过的图和书签指定的画面会留在原处。换一讲或切换语言，当前标签页仍记得这个开关。浏览器禁用存储时，设置只在当前页生效。开启系统的“减少动态效果”后，所有图默认静止。

序章、基础课、完整算例和专题的每幅动画下方都有 **A、B 两个画面**。先读问题，猜一猜只换一个条件会发生什么，再点 A、B 来回看。比如[找猫的两条门槛](../MACHINE_LEARNING/index.md#figure-classification)，两次准确率相同，代价却相差十倍。再试试[把概率减半](information.md#figure-information-surprise)，看看多花了几比特。

点击图旁的**链接图标**，可以复制当前画面。把链接留作书签，重新打开时滑块和选项会停在同一处。试试[沿着下坡方向却走得太远](06.md?lab=b06a&x=0&mode=2#figure-b06a)这一帧。

完整算例和专题中的**复制这一帧的链接**也会保留选项和抽样结果。试着打开[两次计算后左右顺序反转的流匹配](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve)。标着 +1 的点现在在中心哪一侧？切换到英文，检查它是否仍在 1.38。

读公式时，$x_i$ 表示第 $i$ 个数，$\sum$ 表示把各项相加，$y$ 是观察到的值，$\hat{y}$ 是模型的预测。比如猜会读 6 页、实际读了 5 页，$\hat{y}-y=1$，正号告诉我们高估了一页。

**想自己复算？** 先看[序章的输出](first-model.md#read-output)。第 3 行里，为什么两个 4.5 后面跟着一个 2.25？可以只读高亮行的解释，也可以下载代码。在下载目录打开终端，按图下的命令用 Python 3 运行。若你的电脑用 `python3` 或 `py` 启动 Python，就替换命令开头的 `python`。

选择**核对我的输出**，只粘贴程序打印的结果。页面会标出第一个差异，按 Esc 暂时收起，再打开可以接着核对。选“清空并关闭”会移除输入。试试把第 3 行最后一个数改成 2.5，看看提示能不能帮你找回原因。

每章末尾都有一组可以换数字的练习。先自己算，再核对答案。若想检查某一步，可以只查看这一步的解法。切到另一组数据再切回来，原先的输入仍在。离开页面后不保存作答记录。

<!-- easy-ai-pack -->

## 十四个完整算例 { #examples }

按需插在主线里读。每次只改一个条件，看哪些量变、哪些量不动，再用手算和代码解释原因。

- **[矩阵相乘](matrices.md)**　改一格游戏得分，哪些结果会跟着变？（学过 02、04）

- **[熵与 KL 散度](information.md)**　最常出现的词猜对了，为什么还要付出额外代价？（学过 05、09）

- **[概率校准](calibration.md)**　说有八成把握，十张照片就必须猜对八张吗？（学过 09、11）

- **[二阶提升树](boost.md)**　三粒发芽、三粒没发芽，树为什么只挑出最后一粒？（学过 09、15）

- **[从表格到独立测试](pipeline.md)**　里程缺了一格，怎样公平比较四种预测方法？ (学过 03、07、13)

- **[奇异值分解](svd.md)**　把圆拉成椭圆，如果只能留一个方向，应该留哪一个？（学过 04、18）

- **[训练异或网络](xor.md)**　同样学对四个角，两个网络为什么会在中间意见相反？（学过 19–21）

- **[自动微分](autodiff.md)**　同一个数走了两条路，反传时该接住哪一路？（学过 06、21–22）

- **[归一化的范围](norms.md)**　只改下一帧，第一帧的输出也会变吗？（学过 02、24）

- **[网络学到了什么](fitnet.md)**　训练全对，为什么换个背景就全错？ (学过 19–24)

- **[CTC 序列对齐](ctc.md)**　只听见两声鼓，怎样知道哪一帧该写字？（学过 09、27）

- **[微型解码器](decoder.md)**　只训练一个参数，能看出模型有没有偷看答案吗？（学过 28–30）

- **[策略梯度](policy.md)**　拿到 0 分的那一次，能让下一次选择更好吗？（学过 32–33）

- **[时间序列预测](series.md)**　今晚一次猜完七天，和每天猜明天一样吗？（学过 03、34）

## 机器学习 · 数据与数学 { #01 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![数据与任务](../static/images/chapters/1.svg)

**数据与任务**

[01　任务定义](01.md)

[02　张量与广播](02.md)

[03　数据划分](03.md)

[练习 · 两列阅读记录](03.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![数学直觉](../static/images/chapters/2.svg)

**数学直觉**

[04　向量与投影](../FOUNDATIONS/index.md)

[05　概率与贝叶斯](05.md)

[06　导数与梯度](06.md)

[练习 · 晴雨天的损失](06.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![回归与优化](../static/images/chapters/3.svg)

**回归与优化**

[07　误差与回归](../EXPERIMENTS/two-lines.md)

[08　梯度下降](../MACHINE_LEARNING/descent.md)

[09　分类与交叉熵](09.md)

[练习 · 四张卡的梯度](09.md#practice){ .book-practice }

</div>

</div>

## 机器学习 · 模型与评估 { #02 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![评估与泛化](../static/images/chapters/4.svg)

**评估与泛化**

[10　混淆矩阵](../MACHINE_LEARNING/index.md)

[11　ROC、PR 与校准](11.md)

[12　泛化与正则化](12.md)

[练习 · 筛选流星照片](12.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![经典监督学习](../static/images/chapters/5.svg)

**经典监督学习**

[13　KNN 与 SVM](13.md)

[14　决策树](14.md)

[15　集成学习](15.md)

[练习 · 给豆苗预测加一棵树](15.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![无监督学习](../static/images/chapters/6.svg)

**无监督学习**

[16　K-means](16.md)

[17　高斯混合与 EM](17.md)

[18　PCA 与 SVD](18.md)

[练习 · 压缩公园地图](18.md#practice){ .book-practice }

</div>

</div>

## 深度学习 { #03 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![神经网络](../static/images/chapters/7.svg)

**神经网络**

[19　感知机与 XOR](19.md)

[20　激活函数](../DEEP_LEARNING/index.md)

[21　反向传播](../DEEP_LEARNING/backprop.md)

[练习 · 追踪节奏得分](../DEEP_LEARNING/backprop.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![训练与调试](../static/images/chapters/8.svg)

**训练与调试**

[22　训练循环](22.md)

[23　优化器](23.md)

[24　训练稳定性](24.md)

[练习 · 一次亮度修正](24.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![图像与序列](../static/images/chapters/9.svg)

**图像与序列**

[25　卷积与感受野](25.md)

[26　CNN 与残差块](26.md)

[27　RNN、LSTM 与 GRU](27.md)

[练习 · 读两帧像素](27.md#practice){ .book-practice }

</div>

</div>

## 大模型、具身智能与工程 { #04 }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Transformer 与语言模型](../static/images/chapters/10.svg)

**Transformer 与语言模型**

[28　分词与嵌入](28.md)

[29　注意力与因果掩码](../LLM/index.md)

[30　语言建模与采样](30.md)

[练习 · 猜下一个词](30.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![搜索与强化学习](../static/images/chapters/11.svg)

**搜索与强化学习**

[31　BFS 与 A\*](31.md)

[32　价值与回报](32.md)

[33　探索与策略](33.md)

[练习 · 桥头寻宝](33.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![工程与实验设计](../static/images/chapters/12.svg)

**工程与实验设计**

[34　特征与时间](34.md)

[35　推理服务](35.md)

[36　线上评估](36.md)

[练习 · 比较两版滤镜](36.md#practice){ .book-practice }

</div>

</div>
