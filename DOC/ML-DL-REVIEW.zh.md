# 机器学习与深度学习课程复盘

本次检查关注三个问题。读者能否自己做出一次预测，能否发现评估失真，能否用一个只改变单个条件的实验解释失败？

## 当前覆盖

按中英文各算一套。篇数取自栏目导读，包含连续课程、算例和扩展阅读，不含导读本身。下表统计每种语言的内容。动画按“找一幅图”中可检索的独立演示计数，不含练习。Python 数量按可独立运行、带核对输出的代码块统计。

| 栏目 | 正文 | 交互演示 | 自测 | Python |
|---|---:|---:|---:|---:|
| [机器学习](docs/ROUTES/ml.zh.md) | 52 | 125 | 118 | 61 |
| [深度学习](docs/ROUTES/dl.zh.md) | 31 | 85 | 77 | 35 |

## 按学习目标走一遍

| 要能完成的任务 | 从哪里学 | 怎样检验理解 |
|---|---|---|
| 确定预测时点和可用特征 | [任务定义](docs/BASICS/01.zh.md)、[划分](docs/BASICS/03.zh.md) | 把按行随机划分换成按对象或时间划分，解释分数为何可能下降。 |
| 把损失和业务单位对应起来 | [回归](docs/EXPERIMENTS/two-lines.zh.md#r2)、[误判代价](docs/MACHINE_LEARNING/index.zh.md) | 说明 RMSE 的单位、负 R² 的含义和固定阈值的风险。 |
| 对陌生表格独立选模型 | [行程预测](docs/BASICS/pipeline.zh.md) | 从六条训练记录求填补值，手算另三条的误差。说出哪些量只能在本折训练数据中估计。 |
| 比较不同模型的假设 | [近邻与间隔](docs/BASICS/13.zh.md)、[集成学习](docs/BASICS/15.zh.md) | 改变一个特征的单位，预测近邻次序、树切分和间隔会受什么影响。 |
| 在没有标签时评价结构 | [密度聚类](docs/BASICS/16.zh.md#density)、[降维](docs/BASICS/18.zh.md)、[异常检测](docs/TOPICS/anomaly.zh.md) | 解释同一边界点何时能连通两个簇，以及低方差方向为什么可能很重要。 |
| 正确计算参数更新 | [反传](docs/DEEP_LEARNING/backprop.zh.md)、[训练循环](docs/BASICS/22.zh.md)、[优化器](docs/BASICS/23.zh.md) | 先用有限差分查方向，再核对一次清零、累积和更新。 |
| 诊断泛化失败 | [网络诊断](docs/BASICS/fitnet.zh.md)、[增强](docs/TOPICS/augmentation.zh.md) | 解释为什么分类全对仍有梯度，为什么换背景能区分两种策略。 |
| 从形状和依赖选择结构 | [卷积](docs/BASICS/25.zh.md#channels)、[时间反传](docs/BASICS/27.zh.md#bptt)、[注意力](docs/PRINCIPLES/routing.zh.md) | 数出共享参数，分别追踪通道求和、时间上的梯度累积和注意力可见范围。 |
| 判断任务需要哪些空间信息 | [池化](docs/BASICS/26.zh.md)、[Transformer 模块](docs/DEEP_LEARNING/transformer.zh.md)、[图像分类与语义分割](docs/DEEP_LEARNING/readout.zh.md) | 让亮点在窗口内和跨窗口各移动一次，预测哪些读数会变。解释同一个 L 形为什么框 IoU 为 1，前景 IoU 却只有 0.75。 |
| 理解进阶目标的边界 | [目标检测](docs/TOPICS/detection.zh.md)、[变分自编码器](docs/TOPICS/vae.zh.md) | 比较匹配阈值和抑制阈值，解释平均 KL 与互信息的差距。 |

## 下一轮优先级

1. [手写数字对照](docs/MACHINE_LEARNING/dispatch.zh.md#protocol)将重复原图、特征选择与遮挡漂移放在同一测试集上。扩展时需保留按书写者分组的独立评估。
2. [数字网络](docs/BASICS/26.zh.md#trained)可下载完整 PyTorch 复现脚本，含检查点恢复与[冻结对照](docs/PRINCIPLES/transfer.zh.md#adaptation)。后续可跨随机种子评估适配方法。
3. **从合成特征到真实图像。** [多尺度分割](docs/DEEP_LEARNING/readout.zh.md#multiscale)已加入固定噪声和大小不同的目标，[卷积反传](docs/BASICS/25.zh.md#overlap)可逐窗检查。下一步可用真实图像和学习到的特征比较不同遮挡程度下的边界误差。

## 持续检查

运行 [站点检查](tests/check_site.py) 会核对五个栏目的导读、动画目录和练习入口，并检查机器学习和深度学习课文是否都有 Python 下载和至少两道自测。[算例测试](tests/workshop.test.cjs) 核对卷积、参数更新、注意力、分割指标等动画中的关键数值。[代码复算](tests/check_examples.py) 用已审核的参考输出检查两个语言版本。命令见[维护说明](README.md)。这些检查能发现缺项和数值回归，读者能否独立完成迁移任务还需要教学反馈。
