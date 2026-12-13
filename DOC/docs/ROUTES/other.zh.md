# 其他

<div class="route-lead" markdown>

![](../static/images/chapters/12.svg)

**一个模型从训练到上线，时间花在了哪里？**

AI 基础设施贯穿训练、分布式执行与推理服务。沿一次参数更新追踪计算、通信和显存，再从请求侧检验延迟与吞吐量。规则推理与博弈部分讨论另一类问题，如何利用显式约束搜索可行决策。

[从训练时间线开始 :material-arrow-right:](../INFRA/profile.md) [推理与博弈](#reasoning) [本栏动画](../BASICS/index.md?subject=other#find)

</div>

<span id="section-1"></span><span id="section-3"></span><span id="ai-infra"></span><span id="ai-infra_1"></span>

## 训练性能 { #training }

先找出决定总用时的步骤，再看 GPU 是在做计算、搬运数据，还是等下一批样本。

<!-- other-list INFRA/profile.md -->

## 分布式训练 { #distributed }

多张卡分担工作，也要交换结果。算清哪些状态可以分开保存，哪些更新必须同步，故障后又从哪里继续。

<!-- other-list INFRA/collective.md -->

<span id="section-4"></span><span id="section-6"></span><span id="ai-infra_2"></span><span id="_4"></span>

## 批处理与服务质量 { #service }

合并请求可以减少重复工作，却可能让最早到达的用户等得更久。生成文本时，还需要考虑[缓存和调度](lm.md#serving)。

<!-- other-list BASICS/35.md -->

<span id="section-2"></span><span id="section-5"></span><span id="_2"></span><span id="_3"></span>

## 推理与博弈 { #reasoning }

给定规则，先排除不可能的方案。[路径搜索](../BASICS/31.md)比较可行方案的代价，博弈树还要考虑对手的选择。

<!-- other-list PRINCIPLES/constraints.md -->

<span id="section-7"></span><span id="section-8"></span><span id="_5"></span><span id="_6"></span>

[课程目录](../BASICS/index.md) · [按问题选读](../TOPICS/index.md) · [中英概念速查](../BASICS/terms.md)
