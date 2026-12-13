# The model copied an expert driver. Why does one pothole send it off the road?

The most direct way to teach a robot to drive is to record an expert and train a model to do what the expert did in each situation. This is **behavior cloning**, and at heart it is supervised learning.

The trouble appears at test time. The expert almost always stays in the middle of the lane, so the training data covers only positions near the center. When the model drives and something pushes it toward the edge, it reaches positions it has never seen. First we watch the drift grow, then show why it grows with the square of time, and finally see how DAgger fills in the missing data.

## One pothole, and the drift keeps growing { #intuition }

The horizontal axis counts steps along the road and the vertical axis is the distance from the lane center. The teal region marks positions covered by expert demonstrations. A pothole at step 5 pushes the car 0.45 to one side. Drag the step, then switch the training method.

<div data-ai-demo="b33e" data-autoplay="true"></div>

Near the center the model has learned well, apart from a small systematic bias. The pothole pushes the car to 0.53, outside the teal region. There are no demonstrations here, so the model repeats an action it was never corrected on, drifts further every step and leaves the road at step 12.

With ten times more expert data, driving near the center gets more precise and the offset falls from 0.08 to 0.01. After the pothole, though, the outcome is identical, because the new data still sits near the center. The problem is not the amount of data but that **the training states differ from the states the model actually reaches**.

<div class="ai-quiz" role="group" aria-label="Does more expert data help">
  <strong>Why does the car still leave the road with ten times more demonstrations?</strong>
  <button type="button" data-why="Actions near the center do get more accurate. The trouble lies away from the center.">The new data makes the model overfit</button>
  <button type="button" data-why="The expert rarely drifts to the edge, so even many demonstrations seldom show how to recover from a drift." data-correct="true">The new data still covers only the lane center, so positions after the push remain unseen</button>
  <button type="button" data-why="The pothole is the same size. What changed is the precision near the center.">The pothole got deeper</button>
  <output aria-live="polite"></output>
</div>

## Why can the upper bound grow quadratically? { #derive }

Assume the probability of disagreeing with the expert at each time on expert trajectories is at most $\varepsilon$. A high training score alone cannot guarantee this assumption. Charge 1 for each error over $T$ steps.

Start the learner and expert together under the same external disturbances. Their trajectories agree until the first mistake. A **first** mistake at step $t$ is therefore no more likely than a disagreement at that step on the expert trajectory. Even if all later steps fail, at most $T-t+1$ errors remain including this one. Group by first mistake time to bound the expected total by

$$
\begin{aligned}
&\sum_{t=1}^T\varepsilon(T-t+1)\\
&=\frac{\varepsilon T(T+1)}{2}.
\end{aligned}
$$

With $\varepsilon=0.01$ and $T=100$ this gives an upper bound of 50.5. With immediate recovery and per-step error still at most 0.01, the expected total is at most 1. The quadratic term reflects possible persistence. The total can never exceed $T$.

**DAgger** (dataset aggregation) works like this:

1. Train a first model on expert data.
2. Let the current model drive and record the states it actually reaches.
3. Ask the expert to label the correct action for those states, add them to the training set and retrain.
4. Repeat steps 2 and 3.

This labels states that the learner reaches after deviations. If the final policy has average per-step error at most $\varepsilon$ on **its own state distribution**, summing expectations gives at most $\varepsilon T$ expected errors. The evaluation distribution has changed. Coverage and learning determine how small this error will be.

<div class="ai-quiz" role="group" aria-label="The cost of chained errors">
  <strong>The per-step error rate is ε = 0.02 over 50 steps. In the worst case, roughly how many mistakes does behavior cloning make?</strong>
  <button type="button" data-why="εT = 1 assumes errors do not affect one another and ignores the chain reaction after a mistake.">About 1</button>
  <button type="button" data-why="εT²/2 = 0.02 × 2500 / 2 = 25. After the first mistake, every remaining step goes wrong in the worst case." data-correct="true">About 25</button>
  <button type="button" data-why="50 means every step is wrong, but unfamiliar states only begin after the first mistake.">50</button>
  <output aria-live="polite"></output>
</div>

## From DAgger to today’s robot learning { #research }

**The expert is not always on call.** DAgger needs the expert to label any state the model visits. A driving instructor can sit in the passenger seat, but many tasks do not allow this. A common alternative is to perturb the demonstrations on purpose: [DART](https://arxiv.org/abs/1703.09327) injects noise into the expert’s actions so the demonstrations themselves show how to recover from a drift.

**Predict a chunk of actions at once.** Recent robot policies often output several future actions in one go, such as the action chunks of [ACT](https://arxiv.org/abs/2304.13705). Fewer decisions leave fewer chances for errors to compound. Experts sometimes have several reasonable ways to act, and Diffusion Policy represents this multimodal distribution with a [diffusion model](diffusion.md) instead of averaging it.

**Relation to reinforcement learning.** Behavior cloning needs no reward but can only learn what the expert did. Reinforcement learning improves from its own attempts at the cost of many interactions. Practical systems often pretrain on demonstrations and then fine-tune with [reinforcement learning](../BASICS/32.md) or human feedback.

<div class="ai-quiz" role="group" aria-label="What DAgger changes">
  <strong>What is the key difference between DAgger and simply recording more expert demonstrations?</strong>
  <button type="button" data-why="DAgger keeps the loss function. It changes which states the training data comes from.">It uses a different loss function</button>
  <button type="button" data-why="The model’s own driving decides which states are visited, and the expert only labels actions for them." data-correct="true">The new data comes from states the model itself reaches</button>
  <button type="button" data-why="The data does grow, but ten times more expert data did not fix the problem in the figure. What matters is which states the data covers.">It just makes the dataset larger</button>
  <output aria-live="polite"></output>
</div>

[The DAgger paper](https://arxiv.org/abs/1011.0686) · [Review policy gradients](../BASICS/policy.md) · [Kalman filter](kalman.md)
