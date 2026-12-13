---
hide:
  - toc
---

# 按问题选读

选一个让你好奇的问题。可以先看图猜结果，也可以直接跳到推导，或对照原论文检验一个具体结论。每篇都附能在本地运行的小例子和三道自测。想试试自己能否读懂论文的对照组？从[一张表能不能说明秩越大越好](lora.md#quiz-3)开始。

<!-- easy-ai-pack -->

<div class="study-jumps" markdown>

**学习与生成** [LoRA](#lora) [变分自编码器](#vae) [扩散模型](#diffusion) [偏好优化](#dpo)

**特征与表示** [激活函数](#activations) [视觉 Transformer](#vision) [目标检测](#detection) [图文对比](#clip) [图神经网络](#graph)

**证据与因果** [共形预测](#conformal) [检索与引用](#rag) [多次抽样](#passk) [因果推断](#causal)

**计算与效率** [分块注意力](#attention) [KV 缓存](#kvcache) [低比特量化](#quantization) [混合精度](#precision) [混合专家](#moe)

**建模与应用** [流匹配](#flow) [物理约束](#physics) [卡尔曼滤波](#kalman) [PID 控制](#pid) [模仿学习](#imitation) [异常检测](#anomaly) [推荐系统](#ranking) [工具调用](#agents)

**长序列与生成** [旋转位置编码](#rope) [选择性状态空间模型](#ssm) [约束解码](#constrained) [推测解码](#speculative)

**模型怎样学到规律** [主动学习](#acquire) [数据增强](#augmentation) [自监督学习](#selfsupervised) [双下降](#descent2) [模型缩放定律](#scaling)

</div>

## 学习与生成 { #area-learn }

<div class="study-topic" markdown>

![](../static/images/topics/lora.svg)

<span class="study-label">01　微调 · LoRA</span>

### [两张小表能教会模型什么？](lora.md) { #lora }

让一支笔沿圆的切线移动。给它第二个方向，看哪些目标终于够得着，哪些更新仍然学不会。

[看动画 →](lora.md#intuition) [第一步谁在更新？](lora.md#derive) [秩越高越好吗？](lora.md#research)

回顾基础　[18 · 矩阵的秩](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/diffusion.svg)

<span class="study-label">02　生成模型 · 扩散</span>

### [给数据加噪之后，怎样走回去？](diffusion.md) { #diffusion }

从两个位置出发，看它们逐渐混成一团。倒放时，对比选平均位置和随机抽样。

[看动画 →](diffusion.md#intuition) [怎样反推上一步？](diffusion.md#derive) [方差有什么用？](diffusion.md#research)

回顾基础　[17 · 高斯混合](../BASICS/17.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vae.svg)

<span class="study-label">03　生成模型 · 变分自编码器</span>

### [自编码器加了一点噪声，为什么就能生成新样本？](vae.md) { #vae }

用一个能精确求解的线性 VAE，看拉向先验的力度怎样在重构和生成之间取舍，又在哪一点发生后验坍缩。

[看动画 →](vae.md#intuition) [推导最优解](vae.md#derive) [今天的生成模型](vae.md#research)

回顾基础　[熵与 KL 散度](../BASICS/information.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/dpo.svg)

<span class="study-label">04　直接偏好优化 · DPO</span>

### [偏好损失更低，喜欢的回答反而更少了？](dpo.md) { #dpo }

模型可以写出三种回答，人只比较两种。跟踪第三种回答分走了多少概率。

[看动画 →](dpo.md#intuition) [沿梯度走一步](dpo.md#derive) [复核 Cal-DPO](dpo.md#research)

回顾基础　[30 · 语言建模与采样](../BASICS/30.md)

</div>

## 特征与表示 { #area-represent }

<div class="study-topic" markdown>

![](../static/images/topics/activations.svg)

<span class="study-label">05　激活函数 · 稀疏性</span>

### [八种激活函数，怎样改变同一批数？](activations.md) { #activations }

沿着一枚探针，从输入走到输出。看同样的 128 个零，为什么对计算量的影响可能完全不同。

[看动画 →](activations.md#intuition) [零点有没有导数？](activations.md#derive) [小输出可以删吗？](activations.md#research)

回顾基础　[20 · 激活函数](../DEEP_LEARNING/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vision.svg)

<span class="study-label">06　视觉 Transformer · ViT</span>

### [把屋顶搬到地面，模型看得出来吗？](vision.md) { #vision }

交换小屋的四块拼图。让位置标签跟着图块走，或留在原地，比较 24 种摆法。

[看动画 →](vision.md#intuition) [算一行注意力](vision.md#derive) [哪些排法同分？](vision.md#research)

回顾基础　[26 · CNN 与池化](../BASICS/26.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/detection.svg)

<span class="study-label">07　目标检测 · IoU 与 NMS</span>

### [两个框都圈住了同一只猫，该留哪一个？](detection.md) { #detection }

调节重叠阈值，看重复框怎样被删掉。两只猫挨在一起时，删得太狠会连真猫一起删掉。

[看动画 →](detection.md#intuition) [算 IoU 与 AP](detection.md#derive) [不用 NMS 行吗？](detection.md#research)

回顾基础　[11 · PR 曲线与 AP](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/clip.svg)

<span class="study-label">08　图文对比学习 · CLIP</span>

### [为什么另一句正确的描述会受罚？](clip.md) { #clip }

把三幅图和三句话排成九格。先按行找描述，再按列选图，看看同一格的概率会不会变。

[看动画 →](clip.md#intuition) [手算双向损失](clip.md#derive) [修正假负例](clip.md#research)

回顾基础　[09 · 交叉熵](../BASICS/09.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/graph.svg)

<span class="study-label">09　图神经网络 · GNN</span>

### [一个六边形和两个三角形，模型能分清吗？](graph.md) { #graph }

沿着边传递纸条。把每个点的数都改成 1，看看差别消失在哪一层。

[看动画 →](graph.md#intuition) [算消息和读出](graph.md#derive) [随机走几步？](graph.md#research)

回顾基础　[矩阵乘法](../BASICS/matrices.md)

</div>

## 证据与因果 { #area-evidence }

<div class="study-topic" markdown>

![](../static/images/topics/conformal.svg)

<span class="study-label">10　预测区间 · 共形预测</span>

### [猜 20 页，读了 28 页，算意外吗？](conformal.md) { #conformal }

把十张卡片轮流藏起来。改变覆盖目标，看同一个预测为什么有时算命中，有时算漏掉。

[看动画 →](conformal.md#intuition) [为什么算第八个？](conformal.md#derive) [换一群人还准吗？](conformal.md#research)

回顾基础　[07 · 误差](../EXPERIMENTS/two-lines.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/rag.svg)

<span class="study-label">11　检索增强生成 · RAG</span>

### [找到了资料，为什么还会答错？](rag.md) { #rag }

从五张通知里找两条事实，追踪它们有没有出现在最终回答和引用里。

[看动画 →](rag.md#intuition) [找全了就够吗？](rag.md#derive) [原始 RAG 怎么算？](rag.md#research)

回顾基础　[11 · 召回与精确率](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/passk.svg)

<span class="study-label">12　生成评估 · pass@k</span>

### [多答几次，交卷时反而更容易错？](passk.md) { #passk }

桌上已有正确答案。再翻一张卡，看验证器和多数票会把哪张选出来。

[看动画 →](passk.md#intuition) [穷举所有组合](passk.md#derive) [多试何时有害？](passk.md#research)

回顾基础　[30 · 语言建模与采样](../BASICS/30.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/causal.svg)

<span class="study-label">13　因果推断 · 混杂</span>

### [用了提示，怎么反而更少人拼完拼图？](causal.md) { #causal }

分别比较简单和困难两组。只改两组的比例，看看总体差距何时反转。

[看动画 →](causal.md#intuition) [统一难度构成](causal.md#derive) [检验因果假设](causal.md#research)

回顾基础　[36 · 评估与分组](../BASICS/36.md)

</div>

## 计算与效率 { #area-compute }

<div class="study-topic" markdown>

![](../static/images/topics/attention.svg)

<span class="study-label">14　推理 · FlashAttention</span>

### [擦掉一半分数，还能算对注意力吗？](attention.md) { #attention }

一行分数只准看一小块。让更大的分数晚点出现，观察前一块的贡献如何被修正。

[看动画 →](attention.md#intuition) [如何修正旧结果？](attention.md#derive) [究竟省了什么？](attention.md#research)

回顾基础　[29 · 注意力](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kvcache.svg)

<span class="study-label">15　推理加速 · KV 缓存与 GQA</span>

### [接着写一个词，前面还要重算吗？](kvcache.md) { #kvcache }

让微型解码器读完一句话，再改掉开头。找出缓存里哪一项最先带来错误。

[看动画 →](kvcache.md#intuition) [算缓存大小](kvcache.md#derive) [合并头有何代价？](kvcache.md#research)

回顾基础　[29 · 因果注意力](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/quantization.svg)

<span class="study-label">16　模型压缩 · 低比特量化</span>

### [一声鼓点，为什么能让四个轻音消失？](quantization.md) { #quantization }

给声音分配有限的刻度，再看同样的取整误差经过一层网络后是放大还是抵消。

[看动画 →](quantization.md#intuition) [一层会错多少？](quantization.md#derive) [怎样选缩放倍数？](quantization.md#research)

回顾基础　[04 · 向量与点积](../FOUNDATIONS/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/precision.svg)

<span class="study-label">17　训练效率 · 混合精度</span>

### [同一个梯度，存成 FP16 为什么会变成 0？](precision.md) { #precision }

比较 FP32、FP16、BF16 各能存多大、多细的数，再拖动损失缩放，把下溢的梯度救回来。

[看动画 →](precision.md#intuition) [推导范围与缩放](precision.md#derive) [完整训练方案](precision.md#research)

回顾基础　[24 · 梯度裁剪](../BASICS/24.md#clipping)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/moe.svg)

<span class="study-label">18　混合专家 · MoE</span>

### [两个“球”字会走进同一个专家吗？](moe.md) { #moe }

看路由器挑选专家。给六个词元留六个名额，找出有人排不上队的原因。

[看动画 →](moe.md#intuition) [算各专家的负载](moe.md#derive) [偏置加在哪里？](moe.md#research)

回顾基础　[15 · 集成学习](../BASICS/15.md)

</div>

## 建模与应用 { #area-use }

<div class="study-topic" markdown>

![](../static/images/topics/flow.svg)

<span class="study-label">19　流匹配</span>

### [用直线教模型，为什么生成时走的是曲线？](flow.md) { #flow }

在交点找出预测误差最小的速度。再让两种算法用同样的计算次数，看谁能把一群点送对地方。

[看动画 →](flow.md#intuition) [算出速度场](flow.md#derive) [对照解析解](flow.md#research)

回顾基础　[06 · 导数与切线](../BASICS/06.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/physics.svg)

<span class="study-label">20　物理约束</span>

### [弹簧的位置都对了，为什么运动还会错？](physics.md) { #physics }

把弹簧的运动方程写进损失。只要换一批检查时刻，一条原先满分的轨迹就会露出破绽。

[看动画 →](physics.md#intuition) [推导约束损失](physics.md#derive) [移动检查点](physics.md#research)

回顾基础　[自动微分](../BASICS/autodiff.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kalman.svg)

<span class="study-label">21　状态估计 · 卡尔曼滤波</span>

### [车轮会打滑，传感器又不准，小车怎样知道自己在哪？](kalman.md) { #kalman }

跟踪一辆打滑的小车，比较只信计划、只信传感器和两者加权融合。再把两条正态分布相乘，看增益从哪里来。

[看动画 →](kalman.md#intuition) [推导增益](kalman.md#derive) [推广到机器人](kalman.md#research)

回顾基础　[05 · 概率与贝叶斯](../BASICS/05.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/pid.svg)

<span class="study-label">22　机器人控制 · PID</span>

### [小车开向终点，为什么会冲过头再晃回来？](pid.md) { #pid }

让小车顶着逆风开到目标，分别加上 P、I、D，看稳态误差和晃动怎样被一项项解决。

[看动画 →](pid.md#intuition) [推导误差与阻尼](pid.md#derive) [在机器人里的位置](pid.md#research)

回顾基础　[31 · 路径规划](../BASICS/31.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/imitation.svg)

<span class="study-label">23　模仿学习 · DAgger</span>

### [照着专家开车，为什么一个坑就让模型冲出车道？](imitation.md) { #imitation }

只在车道中央见过示范的模型，被坑推到边上就不知道怎样回来。比较多录数据和 DAgger。

[看动画 →](imitation.md#intuition) [算误差上界](imitation.md#derive) [今天的机器人怎样学](imitation.md#research)

回顾基础　[33 · 探索与策略](../BASICS/33.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/anomaly.svg)

<span class="study-label">24　异常检测 · 马氏距离</span>

### [温度和电流都在正常范围里，为什么还算异常？](anomaly.md) { #anomaly }

比较给每个读数各设上下限和马氏距离。白化之后，斜着的椭圆变成圆，违反相关关系的点一眼可见。

[看动画 →](anomaly.md#intuition) [推导距离与阈值](anomaly.md#derive) [高维与时间序列](anomaly.md#research)

回顾基础　[18 · 主成分分析](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/ranking.svg)

<span class="study-label">25　推荐系统</span>

### [最想读的那本书，为什么没上推荐榜？](ranking.md) { #ranking }

把候选从五本加到七本，逐轮追踪一本书。再调节重排权重，看看相关性与多样性如何变化。

[看动画 →](ranking.md#intuition) [折算排名得分](ranking.md#derive) [重排前五本](ranking.md#research)

回顾基础　[11 · 排序与召回](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/agents.svg)

<span class="study-label">26　工具调用</span>

### [同样答「还剩 48 页」，哪一次有据可查？](agents.md) { #agents }

核对图书版本和借阅进度。让查询超时一次，看看助手什么时候该重试，什么时候该停下来。

[看动画 →](agents.md#intuition) [推算重试代价](agents.md#derive) [核对执行记录](agents.md#research)

回顾基础　[30 · 文本生成](../BASICS/30.md)

</div>

## 长序列与生成 { #area-sequence }

<div class="study-topic" markdown>

![](../static/images/topics/rope.svg)

<span class="study-label">27　旋转位置编码</span>

### [两个词一起往后挪，为什么注意力分数没变？](rope.md) { #rope }

一起转动两根指针，消去共同的角度。再把窗口拉长四倍，找出最难区分的两个位置。

[看动画 →](rope.md#intuition) [推导相对位置](rope.md#derive) [核对有效长度](rope.md#research)

回顾基础　[28 · 词元与位置](../BASICS/28.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/ssm.svg)

<span class="study-label">28　选择性状态空间模型</span>

### [空一拍和收到 0，记忆会一样吗？](ssm.md) { #ssm }

让一串读数穿过记忆单元。看第一拍还剩多少，再把逐拍更新改成分段并行计算。

[看动画 →](ssm.md#intuition) [展开记忆权重](ssm.md#derive) [检查并行计算](ssm.md#research)

回顾基础　[27 · 循环网络](../BASICS/27.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/constrained.svg)

<span class="study-label">29　约束解码</span>

### [格式全对，为什么猫卡反而多了？](constrained.md) { #constrained }

逐步拼出猫卡和狗卡。试着只保留合法的下一步，再算一次整张卡都合法时的概率。

[看动画 →](constrained.md#intuition) [追踪词元边界](constrained.md#derive) [比较成品概率](constrained.md#research)

回顾基础　[28 · 分词与词元](../BASICS/28.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/speculative.svg)

<span class="study-label">30　推测解码</span>

### [草稿猜错了，还能按大模型的概率生成吗？](speculative.md) { #speculative }

把两个模型的概率分成十份，找出需要补回的部分。再从第一处拒绝开始算时间。

[看动画 →](speculative.md#intuition) [计算拒绝后的分布](speculative.md#derive) [估算加速比](speculative.md#research)

回顾基础　[30 · 语言建模与采样](../BASICS/30.md)

</div>

## 模型怎样学到规律 { #area-learning }

<div class="study-topic" markdown>

![](../static/images/topics/acquire.svg)

<span class="study-label">31　主动学习</span>

### [只准测一次，应该挑最拿不准的那一档吗？](acquire.md) { #acquire }

一盏灯有七档亮度。把一次测试花在不同档位，比较获得的信息量和将来能少犯多少错。

[看动画 →](acquire.md#intuition) [算还会错几次](acquire.md#derive) [校正抽样偏差](acquire.md#research)

回顾基础　[信息熵](../BASICS/information.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/augmentation.svg)

<span class="study-label">32　数据增强 · 迁移学习</span>

### [多造一些旋转后的样本，为什么有时帮忙、有时帮倒忙？](augmentation.md) { #augmentation }

同样的旋转副本，让按半径分类从 56% 升到 95%，却让按上下分类跌到一半。再算出错误增强会带来多少错标。

[看动画 →](augmentation.md#intuition) [算错标比例](augmentation.md#derive) [迁移与自监督](augmentation.md#research)

回顾基础　[12 · 泛化与正则化](../BASICS/12.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/selfsupervised.svg)

<span class="study-label">33　自监督学习</span>

### [两种视图的表示完全一致，模型就学会了吗？](selfsupervised.md) { #selfsupervised }

把同一张图换两种颜色，观察四张图怎样挤成一个点。再找一组损失全为零、仍分不清图片的表示。

[看动画 →](selfsupervised.md#intuition) [防止表示坍塌](selfsupervised.md#derive) [检验特征冗余](selfsupervised.md#research)

回顾基础　[18 · 主成分分析](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/descent2.svg)

<span class="study-label">34　双下降</span>

### [训练误差归零后，再加参数会怎样？](descent2.md) { #descent2 }

用五个旋钮拟合三条校音记录。先找到误差峰值，再换一组试音题，让曲线右半段改变方向。

[看动画 →](descent2.md#intuition) [寻找最小范数解](descent2.md#derive) [改变试音范围](descent2.md#research)

回顾基础　[低秩近似](../BASICS/svd.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/scaling.svg)

<span class="study-label">35　模型缩放定律</span>

### [训练预算不变，模型越大越好吗？](scaling.md) { #scaling }

让参数和训练词元共用一笔算力预算。比较论文系数不同精度下的最优点，再把生成成本算进来。

[看动画 →](scaling.md#intuition) [分配训练算力](scaling.md#derive) [比较推理成本](scaling.md#research)

回顾基础　[微型解码器](../BASICS/decoder.md)

</div>

第一次接触模型？先从[五个点和第六次预测](../BASICS/first-model.md)开始，或回到[路线图](../index.md#map)。
