# Can rules alone produce a schedule?

Schedule talks A, B and C in three slots with no examples from past events. A precedes B and C cannot close. Can a system deduce who must close?

## Represent possibilities, then rule them out { #intuition }

Let each letter denote a starting slot. Its **domain** is the set 1, 2, 3. Require distinct slots. Each row gives a complete assignment in A, B, C order.

<div data-ai-demo="constraints" data-autoplay="true"></div>

Drag from 0 to 2. A < B rules out half the permutations. C ≠ 3 removes one more. Which column agrees in both surviving rows?

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What follows from just the first two extra rules?</strong>
  <button type="button" data-correct="true" data-why="A must leave room for B and C cannot close.">B must close</button>
  <button type="button" data-why="C, A, B also satisfies both rules.">A must open</button>
  <output aria-live="polite"></output>
</div>

## Can we avoid listing every schedule? { #derive }

Independent choices give $3^3=27$ assignments. Distinctness leaves $3!=6$. Start pruning even earlier. A must precede B, so remove 3 from A and 1 from B. C cannot take 3 either. All slots must be used, hence B = 3.

Now require B immediately after C, or $B=C+1$. Substitution gives C = 2, then distinctness forces A = 1. This is **constraint propagation**. Each deletion follows from a rule you can check.

If inference stalls, try a value and propagate again. An empty domain means failure. Undo **both the guess and every deletion it caused** before trying another value. This is backtracking. Starting with the smallest remaining domain often exposes conflicts early. Worst-case search can still be exponential.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Does a nonempty domain for every variable guarantee a solution?</strong>
  <button type="button" data-why="Locally allowed choices can compete for the same resource.">Yes</button>
  <button type="button" data-correct="true" data-why="Three variables can each have slots 1 and 2. Every pair can differ but all three cannot.">No</button>
  <output aria-live="polite"></output>
</div>

## Should a preference be compulsory? { #research }

**Explain aloud.** What if C merely prefers an early slot? Keep the first two rules and minimize C’s slot among feasible assignments. C, A, B wins. Hard constraints determine feasibility, the objective determines ranking. [Path search](../BASICS/31.md) similarly separates legal edges from their costs.

## Check the arithmetic in Python

```python
from itertools import permutations
rows = list(permutations((1, 2, 3)))
for rule in (lambda a, b, c: a < b, lambda a, b, c: c != 3,
             lambda a, b, c: b == c + 1):
    rows = [row for row in rows if rule(*row)]
    print(rows)
```
