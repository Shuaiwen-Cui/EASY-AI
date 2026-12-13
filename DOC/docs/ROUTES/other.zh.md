# 其他

<div class="route-lead" markdown>

![](../static/images/chapters/12.svg)

**一个模型从训练到上线，要经过哪些系统？**

沿着数据读取、设备计算、多卡通信和在线服务，看模型有多快、显存够不够、服务能否按时响应。这里也收录规则推理、应用和全书索引。

[从 AI Infra 开始 :material-arrow-right:](../INFRA/profile.md) [中英概念速查](../BASICS/terms.md)

</div>

## AI Infra · 人工智能基础设施

1. **先找瓶颈。** 从[训练时间线](../INFRA/profile.md)出发，对照[GPU 性能上界](../INFRA/roofline.md)和[数据预取](../INFRA/prefetch.md)。
2. **再扩展训练。** 追踪[一次梯度同步](../INFRA/collective.md)，算清[单卡显存](../INFRA/sharding.md)，选择[并行方式](../INFRA/pipelinepp.md)，验证[故障恢复](../INFRA/recovery.md)。
3. **最后判断服务质量。** 比较[KV 分页](../INFRA/paging.md)和[预填充调度](../INFRA/prefilling.md)，用[有效吞吐](../INFRA/goodput.md)衡量按时完成的工作。

## 从规则出发的人工智能

[约束满足](../PRINCIPLES/constraints.md)先问哪些方案可行。[路径搜索](../BASICS/31.md)给行动标上代价，比较怎样到达目标。[博弈树](../PRINCIPLES/game.md)再把对手的选择放进来。试着解释，为什么遇到对手和遇到随机事件，回推分数的方法不同。

<!-- easy-ai-route -->
