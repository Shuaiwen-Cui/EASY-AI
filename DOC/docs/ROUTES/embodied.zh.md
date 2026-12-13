# 具身智能

<div class="route-lead" markdown>

![](../static/images/chapters/11.svg)

**系统如何依据不完整的观测持续行动？**

动作改变环境，也会改变下一次观测。沿着状态估计、规划、控制和策略学习，追踪误差怎样在闭环中累积，又能在哪里得到纠正。

[进入迷宫选路 :material-arrow-right:](../BASICS/31.md) [比较两种策略](../BASICS/policy.md) [本栏动画](../BASICS/index.md?subject=embodied#find)

</div>

<span id="section-1"></span><span id="_2"></span>

## 开环计划与闭环反馈 { #feedback }

| 实际位置 | 出发 | 第一次 | 第二次 | 第三次 |
| --- | ---: | ---: | ---: | ---: |
| 按原计划走 | 0 | 2 | 3 | **5** |
| 观察后纠偏 | 0 | 2 | 3 | **6** |

目标位置为 6，原计划连续三次前进 2 个单位。第二步的扰动使实际位置落后 1。开环计划继续执行 2，终点是 5。闭环控制根据位置 3 重新计算剩余位移，最后一步执行 3。

如果传感器把位置 3 误报成 4 呢？第二辆车也会停在 5。单次读数并不可靠，[卡尔曼滤波](../TOPICS/kalman.md)会按可信程度把计划和读数加权，但单步可能离真值更远。真实位置为 3，预测为 5，读数恰好是 3，等权融合得到 4，反而比这次读数差。若两种估计无偏、误差独立且方差相等，等权平均的误差方差会减半。这是重复观测的统计结论。

<span id="section-2"></span><span id="_3"></span>

## 规划与导航 { #planning }

地图已知时，先找一条能走通的路，再比较代价。如果路口还有会主动阻拦的对手，[怎样选下一步](../PRINCIPLES/game.md)？

<!-- embodied-list BASICS/31.md -->

<span id="section-3"></span><span id="_4"></span>

## 强化学习 { #reinforcement }

环境模型未知时，智能体根据奖励估计长期回报，在收集信息与利用当前策略之间分配交互机会。

<!-- embodied-list BASICS/32.md -->

<span id="section-4"></span><span id="_5"></span>

## 状态估计与控制 { #control }

从噪声观测估计状态，再比较直接反馈与基于动力学模型的滚动规划。误差来自传感器、模型还是控制器，决定了应修改哪一步。

<!-- embodied-list TOPICS/kalman.md -->

<span id="section-5"></span><span id="_6"></span>

## 模仿学习 { #imitation }

示范数据由专家策略采集，部署时的状态由学习策略产生。比较两种状态分布，解释为什么离线动作误差不能独立预测闭环成功率。

<!-- embodied-list TOPICS/imitation.md -->
