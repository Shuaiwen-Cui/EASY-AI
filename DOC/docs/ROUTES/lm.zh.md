# 大模型

<div class="route-lead" markdown>

![](../static/images/chapters/10.svg)

**语言模型怎样从条件概率走向连续生成？**

给定前缀，模型输出下一个词元的概率分布。训练改变这个分布，解码从中选取词元，推理系统决定生成的成本。检索和工具把模型接到外部知识与可验证的操作上。

[从分词开始 :material-arrow-right:](../BASICS/28.md) [拆开微型解码器](../BASICS/decoder.md) [本栏动画](../BASICS/index.md?subject=lm#find)

</div>

<span id="section-2"></span><span id="transformer"></span>

## Transformer 与生成 { #generation }

先从文本得到向量，沿因果注意力追踪上下文，再对齐预测和标签。用同一个解码器比较训练时的损失与生成时的选择。

<!-- lm-list BASICS/28.md -->

<span id="section-3"></span><span id="_2"></span>

## 规模与适配 { #adaptation }

预训练用词元预测学习通用分布，监督微调改变参与训练的目标位置，偏好学习比较候选回答。结合计算预算，判断应调整模型规模、数据量还是可训练参数。

<!-- lm-list TOPICS/scaling.md -->

<span id="section-4"></span><span id="_3"></span>

## 推理加速 { #inference }

生成的每一步都要读上文。哪些结果可以复用，哪些数据可以少搬，哪些近似可能改变答案？

<!-- lm-list TOPICS/attention.md -->

<span id="section-1"></span><span id="ai-infra"></span>

## 生成与调度 { #serving }

当多人同时提问，缓存要跟着每段回答增长。一条长提示词到来时，怎样让正在输出的回答少停顿？用[有效吞吐](../INFRA/goodput.md)检验有多少请求能按时完成。

<!-- lm-list INFRA/paging.md -->

<span id="section-5"></span><span id="_4"></span>

## 检索、工具与评估 { #evaluation }

检索决定证据能否进入上下文，工具调用改变外部状态，约束解码限制输出集合。评价时分开检查证据、执行结果和最终选择。

<!-- lm-list TOPICS/rag.md -->
