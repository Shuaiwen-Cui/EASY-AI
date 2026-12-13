# Embodied AI

<div class="route-lead" markdown>

![](../static/images/chapters/11.svg)

**Why check the position again after planning a route?**

A cart must travel from 0 to 6. It can advance up to three cells per action and plans to move two each time. On the second move the wheels slip and it advances just one. Should it stick to the plan?

[Plan a route :material-arrow-right:](../BASICS/31.md) [Compare policies](../BASICS/policy.md) [Find diagrams](../BASICS/index.md?subject=embodied#find)

</div>

<span id="section-1"></span><span id="how-feedback-changes-the-last-move"></span>

## How feedback changes the last move { #feedback }

| Actual position | Start | Move 1 | Move 2 | Move 3 |
| --- | ---: | ---: | ---: | ---: |
| Follow the plan | 0 | 2 | 3 | **5** |
| Check and correct | 0 | 2 | 3 | **6** |

Both carts reach 3 after the slip. The first still moves 2. The second measures its position, computes the remaining distance as $6-3=3$ and moves 3. This is **closed-loop control**. A measurement after one action changes the next action. [PID control](../TOPICS/pid.md) combines the current error, accumulated error and its rate of change to set the control input.

What if the sensor incorrectly reports position 4? The second cart also stops at 5. A single reading is not reliable, so a [Kalman filter](../TOPICS/kalman.md) weights the plan and the reading by how trustworthy each is. A single update can be worse. At true position 3, averaging a prediction of 5 and an exact reading of 3 gives 4. For unbiased estimates with independent errors of equal variance, averaging halves the error variance across repetitions.

<span id="section-2"></span><span id="planning-and-navigation"></span>

## Planning and navigation { #planning }

With a known map, find a feasible path and compare costs. If an opponent can block a turn, [how does the choice change](../PRINCIPLES/game.md)?

<!-- embodied-list BASICS/31.md -->

<span id="section-3"></span><span id="reinforcement-learning"></span>

## Reinforcement learning { #reinforcement }

Without a map, actions also reveal information. Is a detour worth its immediate cost?

<!-- embodied-list BASICS/32.md -->

<span id="section-4"></span><span id="state-estimation"></span>

## State estimation and control { #control }

Return to the slipping wheels. Estimate the position, then adjust the next action to the remaining distance.

<!-- embodied-list TOPICS/kalman.md -->

<span id="section-5"></span><span id="imitation-learning"></span>

## Imitation learning { #imitation }

An expert can demonstrate a route. How does a learner recover when it drifts off that route?

<!-- embodied-list TOPICS/imitation.md -->
