# Embodied AI

<div class="route-lead" markdown>

![](../static/images/chapters/11.svg)

**How can a system act on partial observations?**

An action changes the environment and the next observation. Trace how errors accumulate and can be corrected through state estimation, planning, control and policy learning.

[Plan a route :material-arrow-right:](../BASICS/31.md) [Compare policies](../BASICS/policy.md) [Find diagrams](../BASICS/index.md?subject=embodied#find)

</div>

<span id="section-1"></span><span id="how-feedback-changes-the-last-move"></span>

## Open-loop planning and feedback { #feedback }

| Actual position | Start | Move 1 | Move 2 | Move 3 |
| --- | ---: | ---: | ---: | ---: |
| Follow the plan | 0 | 2 | 3 | **5** |
| Check and correct | 0 | 2 | 3 | **6** |

The target is 6. A plan calls for three moves of 2 units. A disturbance leaves a deficit of 1 after the second move. Open-loop execution continues by 2 and ends at 5. Feedback revises the last action from position 3 to a move of 3.

What if the sensor incorrectly reports position 4? The second cart also stops at 5. A single reading is not reliable, so a [Kalman filter](../TOPICS/kalman.md) weights the plan and the reading by how trustworthy each is. A single update can be worse. At true position 3, averaging a prediction of 5 and an exact reading of 3 gives 4. For unbiased estimates with independent errors of equal variance, averaging halves the error variance across repetitions.

<span id="section-2"></span><span id="planning-and-navigation"></span>

## Planning and navigation { #planning }

With a known map, find a feasible path and compare costs. If an opponent can block a turn, [how does the choice change](../PRINCIPLES/game.md)?

<!-- embodied-list BASICS/31.md -->

<span id="section-3"></span><span id="reinforcement-learning"></span>

## Reinforcement learning { #reinforcement }

With unknown dynamics, estimate future returns from rewards and allocate interaction between gathering information and exploiting the current policy.

<!-- embodied-list BASICS/32.md -->

<span id="section-4"></span><span id="state-estimation"></span>

## State estimation and control { #control }

Estimate state from noisy observations and compare direct feedback with receding-horizon planning. Separate errors due to sensing, dynamics and control.

<!-- embodied-list TOPICS/kalman.md -->

<span id="section-5"></span><span id="imitation-learning"></span>

## Imitation learning { #imitation }

Demonstrations follow the expert policy. Deployment follows the learned policy. Comparing their state distributions explains why offline action error alone cannot predict closed-loop success.

<!-- embodied-list TOPICS/imitation.md -->
