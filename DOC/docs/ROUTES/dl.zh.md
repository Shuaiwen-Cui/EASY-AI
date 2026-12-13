# 深度学习

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**一条直线分不开的点，多加一层就能分开吗？**

从四个点的异或问题出发。先看隐藏层怎样改变坐标，再沿一条误差追踪每个权重的更新，最后把同样的思想用到图像、序列和生成模型。

[从感知机开始 :material-arrow-right:](../BASICS/19.md) [对照八种激活函数](../TOPICS/activations.md)

</div>

## AI Infra · 从一张卡到一组卡

学完反向传播后，看[算力和带宽](../INFRA/roofline.md)各自限制什么。再沿着一次参数更新，追踪[梯度同步](../INFRA/collective.md)、[训练显存](../INFRA/sharding.md)和[并行策略](../INFRA/pipelinepp.md)。训练中途重启时，想想[检查点](../INFRA/recovery.md)需要保存哪些状态。

## 从会算一步到能诊断一个网络

1. **搭建网络。** 读完 19–21，沿着[异或网络](../BASICS/xor.md)做一次前向和反向计算，用微小扰动核对梯度。卡在形状上，先回看[矩阵乘法](../BASICS/matrices.md)。
2. **训练与排错。** 读完 22–24，完成[背景反转测试](../BASICS/fitnet.md)。能分别解释训练误差、验证误差和决策边界，指出下一次实验只改什么。
3. **选择结构。** 读完 25–27，算出[多通道卷积](../BASICS/25.md#channels)的参数量，再解释[循环网络](../BASICS/27.md)如何沿时间保留信息。
4. **接上注意力。** 结合[注意力与掩码](../LLM/index.md)和[视觉 Transformer](../TOPICS/vision.md)，判断哪些位置可以彼此传递信息。再按兴趣选读生成、图学习或多模态。

## 从训练一个网络，到理解网络保留了什么

- **读序列。** 先用[循环网络](../BASICS/27.md)理解状态，再对照[三种注意力](../PRINCIPLES/routing.md)。遮住未来的位置，自己重算一次分母。
- **换任务。** 学过[数据增强](../TOPICS/augmentation.md)，再看[迁移学习](../PRINCIPLES/transfer.md)。指出哪两个样本已经无法从表示中区分。
- **生成数据。** 对比 [VAE](../TOPICS/vae.md) 和 [GAN](../PRINCIPLES/adversary.md)。如果模型把一种图案画得很像，却漏了另一种，训练信号会怎样反馈？

<!-- easy-ai-route -->
