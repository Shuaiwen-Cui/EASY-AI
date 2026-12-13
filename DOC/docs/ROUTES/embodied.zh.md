# 具身智能

<div class="route-lead" markdown>

![](../static/images/chapters/11.svg)

**地图上走三步就能到，为什么机器人还要回头看？**

让小车从位置 0 开到 6。每次最多前进 3 格，原计划每次前进 2 格。第二次车轮打滑，只走了 1 格。下一步还按原计划走吗？

[进入迷宫选路 :material-arrow-right:](../BASICS/31.md) [比较两种策略](../BASICS/policy.md) [本栏动画](../BASICS/index.md?subject=embodied#find)

</div>

<span id="section-1"></span><span id="_2"></span>

## 多看一次，最后一步会怎样变？ { #feedback }

| 实际位置 | 出发 | 第一次 | 第二次 | 第三次 |
| --- | ---: | ---: | ---: | ---: |
| 按原计划走 | 0 | 2 | 3 | **5** |
| 观察后纠偏 | 0 | 2 | 3 | **6** |

打滑后，两辆车都停在 3。第一辆车还走 2 格，第二辆车先测位置，算出还差 $6-3=3$ 格，于是改走 3 格。这就是**闭环控制**。上一次行动后的观测，改变了下一次行动。[PID 控制](../TOPICS/pid.md)会综合当前误差、累积误差和误差的变化率来决定控制量。

如果传感器把位置 3 误报成 4 呢？第二辆车也会停在 5。单次读数并不可靠，[卡尔曼滤波](../TOPICS/kalman.md)会按可信程度把计划和读数加权，但单步可能离真值更远。真实位置为 3，预测为 5，读数恰好是 3，等权融合得到 4，反而比这次读数差。若两种估计无偏、误差独立且方差相等，等权平均的误差方差会减半。这是重复观测的统计结论。

<span id="section-2"></span><span id="_3"></span>

## 规划与导航 { #planning }

地图已知时，先找一条能走通的路，再比较代价。如果路口还有会主动阻拦的对手，[怎样选下一步](../PRINCIPLES/game.md)？

<!-- embodied-list BASICS/31.md -->

<span id="section-3"></span><span id="_4"></span>

## 强化学习 { #reinforcement }

没有现成地图时，用行动换取反馈。一次绕路带来的新信息，值得眼前的代价吗？

<!-- embodied-list BASICS/32.md -->

<span id="section-4"></span><span id="_5"></span>

## 状态估计与控制 { #control }

回到打滑的小车。先估计它在哪里，再根据离目标还有多远决定下一步。

<!-- embodied-list TOPICS/kalman.md -->

<span id="section-5"></span><span id="_6"></span>

## 模仿学习 { #imitation }

专家可以示范怎样驾驶。小车一旦偏离示范路线，还能学会怎样回来吗？

<!-- embodied-list TOPICS/imitation.md -->
