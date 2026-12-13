# Model selection under distribution shift

Historical mean absolute errors of 6 and 5 minutes can reverse when the mix of short and long trips changes. Estimate errors by group and specify the expected deployment mix.

## From paired errors to target risk { #intuition }

Each of four drivers completed one short and one long trip. Both models predict the same trips and every minute of error costs the same. The old model misses by 6 minutes each time. The table gives new absolute errors and reductions. Both models were fixed before this independent evaluation.

| Driver | New short | New long | Short gain | Long gain |
|---|---:|---:|---:|---:|
| A | 5 | 9 | +1 | −3 |
| B | 3 | 7 | +3 | −1 |
| C | 3 | 7 | +3 | −1 |
| D | 1 | 5 | +5 | +1 |

Move the short-trip share from 50% to 10%. Predictions and observed times stay fixed. Bars show weighted minutes of error saved per driver. Leftward bars mean more error.

<div data-ai-demo="dispatch" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What is the new MAE on long trips alone?</strong>
  <button type="button" data-why="That averages both trip types equally.">5</button>
  <button type="button" data-correct="true" data-why="The mean of 9, 7, 7 and 5 is 7.">7</button>
  <output aria-live="polite"></output>
</div>

## Find the break-even mix { #derive }

Assume the error distribution within each type transfers to future trips and drivers have equal weight within each type. Write $q$ for the future short-trip share. The new model averages 3 on short trips and 7 on long ones. Weight the conditional means using the [probability partition](../BASICS/05.md).

$$
\begin{aligned}
R_{\rm new}&=3q+7(1-q),\\
\Delta&=6-R_{\rm new}\\
&=4q-1.
\end{aligned}
$$

The new predictor wins on this estimate only above one quarter short trips. If the future proportion could be anywhere from 15% to 35%, the estimated gain ranges from −0.4 to +0.4 minute. Mix uncertainty alone changes the decision even before sampling uncertainty.

**Change the decision.** If type is known before departure, use the new model for short trips and the old one for long trips. Estimated error is $3q+6(1-q)$, or 5.7 at 10%. This policy was invented after inspecting the table. Claiming it wins on the same data reintroduces [selection bias](nesting.md).

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>How would you resample for uncertainty over new drivers?</strong>
  <button type="button" data-correct="true" data-why="Compute weighted differences within drivers before averaging drivers.">Draw drivers with both trips and both predictions</button>
  <button type="button" data-why="That breaks trip pairing and driver dependence.">Resample the eight errors for each model separately</button>
  <output aria-live="polite"></output>
</div>

## From mixture weights to measured pixels { #protocol }

Fix 80 test images, 40 per class, and use Euclidean nearest neighbors. Training size stays at 128. Zero out central columns at test time only. Each tile tracks the same image. Above, inspect the first error and its neighbor, or the first image if every prediction is correct.

<div data-ai-demo="digitshift" data-autoplay="true"></div>

- **Disjoint** separates source images, giving 76 correct on clean inputs. No writer identifiers are used, so this does not establish performance on new writers.
- **Leakage** replaces the last 80 training records with test originals. All 80 clean queries now have a zero-distance match. The score includes the benefit of memorizing duplicates.
- **Disjoint with filtering** retains the 16 largest absolute differences between class means, estimated on training pixels alone. Correct counts fall from 79 to 58 under a two-column mask. All pixels give 76 and 67.

Let $p$ be the deployment share with two hidden columns and the rest clean. Filtered minus full accuracy is $[3(1-p)-9p]/80$. The empirical ranking switches at $p=0.25$. In a [paired bootstrap](pairedboot.md), resample each original with both versions and both models' predictions together. If this comparison informs selection, reserve fresh data for final testing. Compare [permutation importance](../PRINCIPLES/reliance.md) to distinguish model reliance from the benefit of retraining.

Data adapted from E. Alpaydin and C. Kaynak's [UCI handwritten digits](https://doi.org/10.24432/C50P49) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Interleave 3 and 8 in scikit-learn digits order and divide pixels by 16. Use the first 128 for training and the next 80 for evaluation. Masks and duplicates are constructed here.

### Sampling uncertainty at the crossover { #uncertainty }

Resample the same 80 original images. Each contributes two predictions on clean inputs and two under occlusion. Let $d_{ic}$ be filtered minus full correctness, taking values $-1,0,1$. At mask share $p$ each image contributes one difference.

$$
d_i(p)=(1-p)d_{i0}+p d_{i1}
$$

<div data-ai-demo="pairedgap" data-autoplay="true"></div>

Draw 80 original indices with replacement and keep the four predictions together. The histogram shows resampled means in percentage points. Outer bins include overflow. The purple dot is the observed mean. The line spans the 2.5% to 97.5% percentiles. The smaller experiment reuses a prefix of the same random sequence.

At $p=0.25$ the observed gap is zero but resampled rankings vary. At $p=1$ a negative estimate need not persist in a different sample. The interval measures evaluation variability for fixed models and mixture under an independent, identically distributed image assumption. It omits training variation, writer dependence and uncertainty about deployment shares. Compare [resampling units](pairedboot.md) and [nested validation](nesting.md) to distinguish evaluation of fixed models from evaluation of the selection procedure.

## Checking a choice against deployment conditions { #research }

**Answer first, then check four points.** Short trips are expected to be only 10% of future traffic, and the long routes are new. The team wants to switch tomorrow.

1. **Target.** Estimate absolute error on future trips. Equal weight per driver or extra penalties for lateness require a new metric or weights.

2. **Decision.** The reweighted estimate is 6.6 for the new predictor and 6 for the old. Keep the old one provisionally. The original 5 versus 6 came from the balanced sample.

3. **Limits.** Four drivers supply little independent evidence. Unseen long routes may differ in traffic conditions. Reweighting route types cannot repair changes within a type.

4. **Validation.** Fix candidates, objective and switching criterion in advance. Collect additional drivers and later time periods on new routes. Retain paired errors. [Split to match the target](../BASICS/03.md), estimate uncertainty by [group resampling](pairedboot.md) and report results by route type.

One more test. If short trips rose to 50%, what would change and which caveats survive? The gain becomes 1 minute. The concerns about unseen long routes and limited data remain. Return to the [ML guide](../ROUTES/ml.md) to revisit weak spots.

In [diagnosing model errors](modelclinic.md), flip one label, then separately shift the true boundary. Distinguish limited capacity, label noise and lost information.

## Check the arithmetic in Python

```python
from statistics import mean
trips = [(5, 9), (3, 7), (3, 7), (1, 5)]
for q in (0.1, 0.25, 0.5):
    losses = [q*s + (1-q)*l for s, l in trips]
    print(q, round(mean(losses), 2), round(6-mean(losses), 2))
```
