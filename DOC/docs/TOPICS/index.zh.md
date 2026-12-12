---
hide:
  - toc
---

# 专题篇

选一个让你好奇的问题。可以先看图猜结果，也可以直接跳到推导，或对照原论文检验一个具体结论。每篇都附能在本地运行的小例子。

<div class="study-jumps" markdown>

[共形预测](#conformal) [LoRA](#lora) [分块注意力](#attention) [激活函数](#activations) [检索与引用](#rag) [扩散模型](#diffusion) [低比特量化](#quantization) [视觉 Transformer](#vision) [混合专家](#moe) [KV 缓存](#kvcache) [多次抽样](#passk)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/conformal.svg)

<span class="study-label">01　预测区间 · 共形预测</span>

## [猜 20 页，读了 28 页，算意外吗？](conformal.md) { #conformal }

把十张卡片轮流藏起来。改变覆盖目标，看同一个预测为什么有时算命中，有时算漏掉。

[看动画 →](conformal.md#intuition) [为什么算第八个？](conformal.md#derive) [换一群人还准吗？](conformal.md#research)

回顾基础　[07 · 误差](../EXPERIMENTS/two-lines.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/lora.svg)

<span class="study-label">02　微调 · LoRA</span>

## [两张小表能教会模型什么？](lora.md) { #lora }

让一支笔沿圆的切线移动。给它第二个方向，看哪些目标终于够得着，哪些更新仍然学不会。

[看动画 →](lora.md#intuition) [第一步谁在更新？](lora.md#derive) [秩越高越好吗？](lora.md#research)

回顾基础　[18 · 矩阵的秩](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/attention.svg)

<span class="study-label">03　推理 · FlashAttention</span>

## [擦掉一半分数，还能算对注意力吗？](attention.md) { #attention }

一行分数只准看一小块。让更大的分数晚点出现，观察前一块的贡献如何被修正。

[看动画 →](attention.md#intuition) [如何修正旧结果？](attention.md#derive) [究竟省了什么？](attention.md#research)

回顾基础　[29 · 注意力](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/activations.svg)

<span class="study-label">04　激活函数 · 稀疏性</span>

## [八种激活函数，怎样改变同一批数？](activations.md) { #activations }

沿着一枚探针，从输入走到输出。看同样的 128 个零，为什么对计算量的影响可能完全不同。

[看动画 →](activations.md#intuition) [零点有没有导数？](activations.md#derive) [小输出可以删吗？](activations.md#research)

回顾基础　[20 · 激活函数](../DEEP_LEARNING/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/rag.svg)

<span class="study-label">05　检索增强生成 · RAG</span>

## [找到了资料，为什么还会答错？](rag.md) { #rag }

从五张通知里找两条事实，追踪它们有没有出现在最终回答和引用里。

[看动画 →](rag.md#intuition) [找全了就够吗？](rag.md#derive) [原始 RAG 怎么算？](rag.md#research)

回顾基础　[11 · 召回与精确率](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/diffusion.svg)

<span class="study-label">06　生成模型 · 扩散</span>

## [给数据加噪之后，怎样走回去？](diffusion.md) { #diffusion }

从两个位置出发，看它们逐渐混成一团。倒放时，对比选平均位置和随机抽样。

[看动画 →](diffusion.md#intuition) [怎样反推上一步？](diffusion.md#derive) [方差有什么用？](diffusion.md#research)

回顾基础　[17 · 高斯混合](../BASICS/17.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/quantization.svg)

<span class="study-label">07　模型压缩 · 低比特量化</span>

## [一声鼓点，为什么能让四个轻音消失？](quantization.md) { #quantization }

给声音分配有限的刻度，再看同样的取整误差经过一层网络后是放大还是抵消。

[看动画 →](quantization.md#intuition) [一层会错多少？](quantization.md#derive) [怎样选缩放倍数？](quantization.md#research)

回顾基础　[04 · 向量与点积](../FOUNDATIONS/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vision.svg)

<span class="study-label">08　视觉 Transformer · ViT</span>

## [把屋顶搬到地面，模型看得出来吗？](vision.md) { #vision }

交换小屋的四块拼图。让位置标签跟着图块走，或留在原地，比较 24 种摆法。

[看动画 →](vision.md#intuition) [算一行注意力](vision.md#derive) [哪些排法同分？](vision.md#research)

回顾基础　[26 · CNN 与池化](../BASICS/26.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/moe.svg)

<span class="study-label">09　混合专家 · MoE</span>

## [两个“球”字会走进同一个专家吗？](moe.md) { #moe }

看路由器挑选专家。给六个词元留六个名额，找出有人排不上队的原因。

[看动画 →](moe.md#intuition) [算各专家的负载](moe.md#derive) [偏置加在哪里？](moe.md#research)

回顾基础　[15 · 集成学习](../BASICS/15.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kvcache.svg)

<span class="study-label">10　推理加速 · KV 缓存与 GQA</span>

## [接着写一个词，前面还要重算吗？](kvcache.md) { #kvcache }

让微型解码器读完一句话，再改掉开头。找出缓存里哪一项最先带来错误。

[看动画 →](kvcache.md#intuition) [算缓存大小](kvcache.md#derive) [合并头有何代价？](kvcache.md#research)

回顾基础　[29 · 因果注意力](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/passk.svg)

<span class="study-label">11　生成评估 · pass@k</span>

## [多答几次，交卷时反而更容易错？](passk.md) { #passk }

桌上已有正确答案。再翻一张卡，看验证器和多数票会把哪张选出来。

[看动画 →](passk.md#intuition) [穷举所有组合](passk.md#derive) [多试何时有害？](passk.md#research)

回顾基础　[30 · 语言建模与采样](../BASICS/30.md)

</div>

第一次接触模型？先从[五个点和第六次预测](../BASICS/first-model.md)开始，或回到[首页学习地图](../index.md#map)。
