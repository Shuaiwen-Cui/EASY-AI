# 大模型

<div class="route-lead" markdown>

![](../static/images/chapters/10.svg)

**同一句话里出现两次的“小猫”，模型怎样分清谁追谁？**

从一句话怎样切成词元开始，跟着注意力和解码器算出下一个词的概率。再看模型怎样适应新任务、查找资料，以及怎样用更少的内存生成长回答。

[从分词开始 :material-arrow-right:](../BASICS/28.md) [拆开微型解码器](../BASICS/decoder.md) [本栏动画](../BASICS/index.md?subject=lm#find)

</div>

<span id="section-2"></span><span id="transformer"></span>

## Transformer 与生成 { #generation }

把“小猫追球”切成词元。沿着注意力追踪每个词能看到的上文，再从一排分数中选出下一个词。

<!-- lm-list BASICS/28.md -->

<span id="section-3"></span><span id="_2"></span>

## 规模与适配 { #adaptation }

给定训练预算，模型该多大、要读多少数据？已有一个模型时，再考虑怎样用较少的参数改变它的回答。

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

模型会接着写，怎样让回答有据可查、格式可用？最后把抽样次数也算进评估。

<!-- lm-list TOPICS/rag.md -->
