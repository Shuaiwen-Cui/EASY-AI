# Embodied AI

<div class="route-lead" markdown>

![](../static/images/chapters/11.svg)

**Why check the position again after planning a route?**

A cart must travel from 0 to 6. It can advance up to three cells per action and plans to move two each time. On the second move the wheels slip and it advances just one. Should it stick to the plan?

[Plan a route :material-arrow-right:](../BASICS/31.md) [Compare policies](../BASICS/policy.md)

</div>

## How feedback changes the last move

| Actual position | Start | Move 1 | Move 2 | Move 3 |
| --- | ---: | ---: | ---: | ---: |
| Follow the plan | 0 | 2 | 3 | **5** |
| Check and correct | 0 | 2 | 3 | **6** |

Both carts reach 3 after the slip. The first still moves 2. The second measures its position, computes the remaining distance as $6-3=3$ and moves 3. This is **closed-loop control**. A measurement after one action changes the next action.

What if the sensor incorrectly reports position 4? The second cart also stops at 5. Planning chooses a route. Feedback checks where the body actually went. The next lessons focus on planning and learning which actions to take.

<!-- easy-ai-route -->
