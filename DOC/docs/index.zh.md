---
hide:
  - navigation
  - toc
---

<div class="ai-intro" markdown>
<div markdown>

# EASY-AI

**AI 可视化教程** · 只移动一个点，哪条直线更接近这组数据？

点击 **5.0**，把橙色点移到这个高度。先比较两条线的均方误差（MSE），再比较平均绝对误差（MAE）。两次都是同一条线的误差更小吗？[看第 07 讲的推导](EXPERIMENTS/two-lines.md)

[从第 01 讲开始 :material-arrow-right:](BASICS/01.md){ .md-button .md-button--primary }
[基础篇 · 全部 36 讲](BASICS/index.md){ .md-button }

</div>
<div data-ai-demo="lines" data-mini data-autoplay="true"></div>
</div>

## 精选实验

每个实验都可以暂停、改变条件，再用 Python 复算。建议先猜结果，最后试着不看动画解释一遍。

<div class="grid cards ai-topics" markdown>

-   :material-function-variant: **[向量越长，方向就越相似吗？](FOUNDATIONS/index.md)**

    旋转向量，再把长度缩到三分之一，比较点积和余弦相似度。

-   :material-chart-scatter-plot: **[为什么一条线会有两种排名？](EXPERIMENTS/two-lines.md)**

    只改一个观测值，找到 MSE 和 MAE 意见相反的位置。

-   :material-chart-line: **[方向对了，为什么越学越差？](MACHINE_LEARNING/descent.md)**

    对比五种学习率，逐步观察权重在损失曲线上的落点。

-   :material-bell-outline: **[准确率都是 98%，漏报能差多少？](MACHINE_LEARNING/index.md)**

    移动报警阈值，让 100 条记录在混淆矩阵中重新分组。

-   :material-graph-outline: **[输出为零，梯度也为零吗？](DEEP_LEARNING/index.md)**

    从一条切线看到 256 个输入的分布，再改变上游梯度。

-   :material-vector-polyline: **[一个权重怎样收到梯度？](DEEP_LEARNING/backprop.md)**

    沿计算图走一遍，找出梯度在哪一步变成了零。

-   :material-message-processing-outline: **[模型怎样避免偷看下一个词？](LLM/index.md)**

    关闭因果掩码，检查还未出现的词元怎样改变当前输出。

-   :material-waveform: **[两段不同的记录能共享多少数据？](EXPERIMENTS/windows.md)**

    用振动信号的滑动窗口检查训练数据和测试数据的重合。

</div>
