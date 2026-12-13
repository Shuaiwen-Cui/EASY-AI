# 大模型

<div class="route-lead" markdown>

![](../static/images/chapters/10.svg)

**同一句话里出现两次的“小猫”，模型怎样分清谁追谁？**

从一句话怎样切成词元开始，跟着注意力和解码器算出下一个词的概率。再看模型怎样适应新任务、查找资料，以及怎样用更少的内存生成长回答。

[从分词开始 :material-arrow-right:](../BASICS/28.md) [拆开微型解码器](../BASICS/decoder.md)

</div>

## AI Infra · 从生成一个词到服务很多人

先读 [KV 缓存](../TOPICS/kvcache.md)，再算[一页能容纳多少词元](../INFRA/paging.md)。把[长提示词拆成小块](../INFRA/prefilling.md)，比较首词延迟和逐词停顿。最后用[有效吞吐](../INFRA/goodput.md)回答一次扩容是否值得。

<!-- easy-ai-route -->
