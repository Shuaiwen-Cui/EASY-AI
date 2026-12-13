# Will the opponent minimize your score or flip a coin?

Choose a box. The left contains cards worth 4 and 5, the right contains 1 and 11. A second player chooses one card from your box. You get that many points. Which box do you choose?

## Who makes the next choice? { #intuition }

Read moves down the tree and compute scores upwards. The teal path assumes a minimizing opponent, keeping the left box on ties. The bars use a fair coin instead.

<div data-ai-demo="game" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With 1 and 11 on the right, what can you guarantee overall?</strong>
  <button type="button" data-why="6 is the right box’s fair-coin expectation.">6 points</button>
  <button type="button" data-correct="true" data-why="Left guarantees 4, right guarantees only 1.">4 points</button>
  <output aria-live="polite"></output>
</div>

## Minimax, expectation and pruning { #derive }

Call the lower right score $r$. In this deterministic, alternating, perfect-information zero-sum game you maximize your score and the opponent minimizes it. Start with terminal payoffs, take the lower payoff in each box, then take the better of those guarantees.

$$
V=\max(4,\min(r,11)).
$$

With a chance node the right value is $(r+11)/2$ against 4.5 on the left. Whenever $r> -2$, maximizing expected points selects right. This treats each extra point as equally valuable.

**Why a dashed edge?** Search left first to establish a guarantee of 4. See a 1 on the right. Even with the other card hidden, the minimum on the right is at most 1. Skip the last card. This is the local argument behind alpha–beta pruning. The figure still shows the skipped value for checking.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Does that same pruning argument work for a fair coin?</strong>
  <button type="button" data-correct="true" data-why="One low score alone gives no useful upper bound on the mean.">No</button>
  <button type="button" data-why="Both cards contribute to expectation.">Yes</button>
  <output aria-live="polite"></output>
</div>

## What if the game is too deep? { #research }

Cut off a long search and estimate the remaining value at each leaf. Pruning preserves the choice on that truncated tree. Leaf estimates can still be wrong. Compare [values and returns](../BASICS/32.md). Where is the future approximated and where is an action chosen?

## Check the arithmetic in Python

```python
for r in (1, 4, 6):
    boxes = ((4, 5), (r, 11))
    worst = [min(box) for box in boxes]
    means = [sum(box) / len(box) for box in boxes]
    print(r, worst, means)
```
