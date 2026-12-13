# Which decision boundaries move when one label changes?

For one labeled dataset, which would you trust among a single threshold, two cuts, a handcrafted feature and nearest neighbors? Predict where each will fail before looking at the scores.

## Meet the four rules { #intuition }

Train on eleven integers from −5 through 5. The true class is 1 when distance from center $c$ exceeds 2.5, otherwise 0. Start at $c=0$. Both ends are 1 and the center is 0. The learners see only training inputs and labels.

- **One cut** puts class 1 on either the left or the right.

- **Two cuts** put class 1 outside an interval. We search all pairs rather than fitting greedily.

- **Absolute value** changes the input to $|x|$ and predicts 1 above one threshold.

- **1-NN** copies the closest training label.

The first three minimize training error. Search half-integer thresholds in ascending order, including the outer gaps. Break ties by first occurrence. For a single cut, try labeling the right side 1 first, then the left. Place validation cases 0.25 to either side of each training point for 22 cases. Score against uncorrupted labels.

<div data-ai-demo="modelclinic" data-autoplay="true"></div>

The top row shows training labels. Each model shows its condition for predicting 1, followed by its validation predictions in coordinate order. The two counts give training and validation errors. Underlines identify the training flip and incorrect validation predictions.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At center 0 with clean labels, why must one cut miss at least 3 training points?</strong>
  <button type="button" data-correct="true" data-why="Keeping both ends positive also labels the middle positive. Sacrificing one end costs 3.">There are 3 positives at each end and 5 negatives between</button>
  <button type="button" data-why="Every cut was checked. The limit is the rule family.">Optimization failed to find a good cut</button>
  <output aria-live="polite"></output>
</div>

## Change one condition at a time { #derive }

**First keep center 0 and flip the label at 0.** Nearest neighbors memorize the error and retain perfect training accuracy. Both −0.25 and 0.25 now inherit the incorrect label. Two cuts can keep the central negative interval by accepting one training error. Both validation points remain correct.

**Restore clean labels and move the center to 1.** Now $-2$ is positive while $+2$ is negative. Their absolute values coincide. The pair $-3$ and $+3$ also disagree. Any classifier of absolute value alone misses at least two training cases. Two cuts can instead use the interval $[-1.5,3.5]$ and stay perfect.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Can more nonlinear terms of absolute value alone solve the second case?</strong>
  <button type="button" data-why="Transforming the magnitude cannot recover the discarded sign.">Yes</button>
  <button type="button" data-correct="true" data-why="Identical inputs give identical deterministic predictions.">No</button>
  <output aria-live="polite"></output>
</div>

## How would you diagnose real data? { #research }

1. **Audit validation.** Does it represent future cases? Placing every validation case near training data favors local rules. A universal ranking cannot follow.

2. **Locate errors.** A whole missed region suggests a boundary limitation. Isolated spillover suggests checking labels. Collisions between distinct records call for a feature audit.

3. **Then select.** Choose the rule and hyperparameters with [cross-validation](nesting.md) and preserve a separate test. If symmetry about zero looks wrong, learn a center on training data and compare $|x-c|$ against $|x|$ across splits.

**Try one counterexample.** Keep center 0 and flip position 2. Absolute value misses 4 validation cases while 1-NN misses only 2. Two thresholds tie for best training error. Choosing the smaller changes both sides at once. Include the tie rule in your explanation.

## Check the arithmetic in Python

```python
xs = list(range(-5, 6))
val = [x + d for x in xs for d in (-0.25, 0.25)]
cuts = [i - 5.5 for i in range(12)]
def run(center, flip):
    truth = lambda x: abs(x-center) > 2.5
    labels = {x: truth(x) != (x == flip) for x in xs}
    errors = lambda f: sum(f(x) != labels[x] for x in xs)
    one = [lambda x, t=t, s=s: (x-t)*s > 0 for t in cuts for s in (1, -1)]
    two = [lambda x, a=a, b=b: x<a or x>b for a in cuts for b in cuts if a<b]
    mag = [lambda x, t=t: abs(x)>t for t in cuts if t>=-0.5]
    rules = [min(group, key=errors) for group in (one, two, mag)]
    rules.append(lambda x: labels[round(x)])
    return [(errors(f), sum(f(x) != truth(x) for x in val)) for f in rules]
for setting in [(0, None), (0, 0), (1, None), (0, 2)]:
    print(setting, run(*setting))
```
