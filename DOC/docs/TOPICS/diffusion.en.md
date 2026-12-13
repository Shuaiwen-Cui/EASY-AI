# Adding noise is easy. How can going backward generate a sample?

A kitten sleeps on one of two cushions, equally often on the left at −1 and on the right at +1. A noisy camera reports the position as 0.

**Do you want a number with the smallest average squared error, or a plausible clear photo?** Guessing zero makes mathematical sense. Drawing the kitten at zero puts it on the floor between the cushions. This distinction between prediction and generation matters in diffusion models.

## From two positions to a cloud of noise { #intuition }

Represent each photograph by a single number. Position runs horizontally in the top plot. The two rows of dots below share that axis. We separate the rows to keep track of the original cushions. Watch the groups mix, then press **Reset** and step through to $t=2$ and $t=8$.

<div data-diffusion="forward"></div>

- **Step 0** shows discrete probabilities. Each position gets half the mass. All 36 dots in each row share one coordinate.
- **Step 2** puts the group centers at $-0.5$ and $+0.5$ with a within-group standard deviation of about 0.866. A position alone leaves the origin uncertain.
- **Step 8** leaves only 0.125 between the centers, with a standard deviation of about 0.998 within each group. Press **New draws**. The samples below change while the theoretical curves above stay fixed.

From step 1 onward, the vertical axis measures **probability density**. The purple and teal curves show the two contributions, each with total area $1/2$. The thick solid curve adds them together. Probability over an interval is the area under the curve across that interval.

### Why pull the old position toward the center?

Shrink the old value at each step, then add an independent standard normal draw $Z_t$ scaled to the desired noise level. Fix the noise variance at $\beta=1/2$ and the retention coefficient at $\rho=1/\sqrt{2}$.

$$
X_t=\rho X_{t-1}+\sqrt\beta\,Z_t.
$$

Start on the right cushion. After two steps,

$$
\begin{aligned}
X_1&=\tfrac1{\sqrt{2}}(1+Z_1),\\
X_2&=\tfrac12+\tfrac12 Z_1\\
   &\quad+\tfrac1{\sqrt{2}}Z_2.
\end{aligned}
$$

The noise has mean zero. Independent contributions add their variances, so the within-group variance at step two is $1/4+1/2=3/4$. Starting on the left changes only the sign of the constant term.

Simply adding noise would make the variance grow indefinitely. Here each step halves the old variance and adds $1/2$, so the within-group variance approaches 1 from below. Both centers approach zero. This turns an intricate data distribution into something close to a standard normal that is easy to sample. Our two-point example makes the mechanism visible. A coin toss would suffice to generate these particular data directly.

### One observation, two different answers

Choose **t = 2**. The orange vertical line marks the observation $x$. Its intersections with the colored curves reveal how much density each group contributes there. The two percentages below give the chance of each original cushion **after** seeing $x$, also called the posterior probabilities. The orange diamond is the position averaged with these weights.

<div data-diffusion="posterior"></div>

1. Choose **0**. The contributions match. The diamond sits at 0. Each mark in the bottom row represents an independent draw, a purple circle for −1 and a teal square for +1. Press **New draws**. Are the counts always equal?
2. Press **Reset**, then choose **≈ 0.824**. The teal height is three times the purple height. The right cushion has probability 75%, and the diamond moves to 0.5. Group 1 has only 12 teal squares in 20 draws. Probabilities describe long-run frequencies. A small experiment can fluctuate.
3. Keep the observation fixed and choose **t = 8**. The two colored heights are now nearly equal. The right cushion's probability drops to about 52.6%. The same reading carries different amounts of evidence at different noise levels. This is why the denoising network also needs the time step.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>The posterior gives the right cushion a 75% chance. Where should a fresh clear photo sampled from this posterior place the kitten?</strong>
  <button type="button" data-why="0.5 is the mean position. The original data assign this position zero probability.">Always at 0.5</button>
  <button type="button" data-why="Always choosing the most likely position drops the one-in-four chance of the left cushion.">Always on the right</button>
  <button type="button" data-correct="true" data-why="Each draw picks just one cushion. Across many draws the frequencies approach the posterior probabilities.">Right with probability 75%, left otherwise</button>
  <output aria-live="polite"></output>
</div>

## From one guess to a full reverse chain { #derive }

### Jump directly to any noise level

Given the starting position $X_0$, a weighted sum of independent Gaussian noises can be represented by one Gaussian draw. Write $a_t$ for the signal coefficient and $v_t$ for the within-group variance.

$$
\begin{aligned}
a_t&=2^{-t/2},\\
v_t&=1-2^{-t},\\
X_t&=a_tX_0+\sqrt{v_t}\,Z.
\end{aligned}
$$

Here $Z$ is a standard normal variable independent of $X_0$. The formula gives the distribution at **one specific time**. Drawing a separate independent $Z$ for every time gives correct snapshots individually. Joining them would break the dependence between successive steps in the first animation.

This follows [equations (2) and (4) in the DDPM paper by Ho et al.](https://arxiv.org/pdf/2006.11239#page=2), with $\bar\alpha_t=a_t^2$. The paper allows the noise variance to vary by step. We use eight large steps to keep the arithmetic manageable.

### Where does 75% come from?

Let $p$ be the posterior probability of the right cushion given $X_t=x$, and $m$ the conditional mean of the original position. Apply [Bayes' rule](../BASICS/05.md). The reading is continuous, so the probability of any one exact value is zero. Consider the same narrow interval around $x$ for both groups. As the interval shrinks, the ratio of probabilities of landing inside approaches the ratio of densities.

Equal prior probabilities and equal Gaussian variances make the common factors cancel in the ratio.

$$
\begin{aligned}
\log\frac{p}{1-p}
 &=\frac{(x+a_t)^2}{2v_t}\\
 &\quad-\frac{(x-a_t)^2}{2v_t}\\
 &=\frac{2a_tx}{v_t}.
\end{aligned}
$$

At step 2 take $x=\tfrac34\log 3$, the exact value behind the 0.824 button. We use natural logarithms. The log odds become $\log 3$, giving odds of $3:1$ and $p=3/4$. Hence

$$
\begin{aligned}
m&=p-(1-p)=2p-1\\
 &=\tanh(a_t x/v_t).
\end{aligned}
$$

For a numerical guess $d$, the mean squared error given this observation is

$$
\begin{aligned}
R(d)&=\tfrac34(1-d)^2\\
    &\quad+\tfrac14(-1-d)^2\\
    &=(d-0.5)^2+0.75.
\end{aligned}
$$

Guessing 0.5 minimizes the error at 0.75. Guessing +1 misses by two units one quarter of the time, giving mean squared error 1. **The loss can reward a position that never appears in a clear photo.**

### How does predicting noise give a direction?

During training draw a clean example, a time step and one noise value. Generate a noisy input directly with the formula above. Ask the network to predict the noise from $(x,t)$ and minimize squared error using the [training loop](../BASICS/22.md). See [DDPM Algorithm 1](https://arxiv.org/pdf/2006.11239#page=4) and [equation (14)](https://arxiv.org/pdf/2006.11239#page=5).

The same noisy observation can come from different examples paired with different noise values. The ideal squared-error prediction is the conditional mean of the noise. Solve the forward equation for $Z$, then replace the unknown original position with $m$.

$$
\hat\epsilon=\frac{x-a_tm}{\sqrt{v_t}}.
$$

There is another way to read this result. Write $q_t(x)$ for the total noisy density. Its log derivative with respect to position is called the **score**. A positive score means the density rises a little to the right. The right group's log density has slope $(a_t-x)/v_t$, the left group's $(-a_t-x)/v_t$. Since $(\log q)'=q'/q$, the total log slope averages these two slopes with the current posterior weights.

$$
\begin{aligned}
\partial_x\log q_t(x)
 &=\frac{a_tm-x}{v_t}\\
 &=-\frac{\hat\epsilon}{\sqrt{v_t}}.
\end{aligned}
$$

Return to the second plot and select **t = 2** and **≈ 0.824**. The predicted noise is about 0.663, and the score is about −0.765. Why does the arrow point left when the kitten probably started on the right? The posterior concerns the original cushion. The score tells us which way to move slightly to find more common **noisy readings**. The thick curve is falling as we move right here.

These formulas hold for $t\ge1$. At $x=0$ the two contributions cancel exactly. With a score of zero, how can we ever choose a cushion?

### Start two reverse rules from the same position

Time runs from $8,7,\ldots,0$ from left to right. The vertical axis shows position. Purple paths sample the **conditional distribution at the preceding time**. Dashed teal paths take its mean at each step. Orange guides mark the cushions. Press **Reset**, then **Play**.

<div data-diffusion="reverse"></div>

- Choose **All start at 0**. The 24 purple paths fan out and end only on the cushions. The teal paths stay together at 0. This explores different possibilities given one fixed observation.
- Choose **Start from q₈** for a full generation experiment. The two rules share 24 starting positions, then each uses its own current position. At $t=0$ in group 1, the mean absolute position is 1 for purple and about 0.085 for teal. Absolute values prevent left and right from canceling.
- Press **New draws** to cycle through eight groups of fixed random numbers. Each purple path yields a possible sample. There is no particular original photo to recover.

### What exactly do we sample at each step?

If we know the original position $s=\pm1$ and observe $X_t=x$, we can use both ends to infer the intermediate position $X_{t-1}$. For $t>1$, multiply the density of reaching a candidate point from $s$ by the density of reaching $x$ from that point. Both have a Gaussian shape in the candidate position. Adding the two quadratics in their exponents and completing the square yields another Gaussian. This conditional model is often called a Gaussian bridge. [DDPM equations (6)–(7)](https://arxiv.org/pdf/2006.11239#page=3) give its mean $A_ts+B_tx$ and variance $\tilde\beta_t$.

$$
\begin{aligned}
A_t&=\frac{a_{t-1}\beta}{v_t},\\
B_t&=\frac{\rho v_{t-1}}{v_t},\\
\tilde\beta_t&=\frac{\beta v_{t-1}}{v_t}.
\end{aligned}
$$

At generation time $s$ is unknown. Purple first selects a temporary $s$ using the current probability $p$, then draws the preceding position from that bridge. Discard the temporary choice and recompute probabilities at the new position. This samples the true reverse distribution, a mixture of the two possibilities. At the last step $A_1=1$ and $B_1=\tilde\beta_1=0$, so we output the selected position directly.

Watch a temporary choice change in the third plot. Press **Reset** and move the slider seven steps back. The bold purple path in group 1 has just picked −1 and reached about −0.795. Move one more step. The chance of +1 is now only about 9.5%, yet this path happens to draw it and end on the right cushion. The earlier choice left both endpoints possible.

<div class="ai-quiz" role="group" aria-label="The next draw after a temporary choice">
  <strong>Make 1000 copies of the state near −0.795 in the plot. Independently take the final step from each. If the right cushion has probability 9.5%, how many paths go right?</strong>
  <button type="button" data-why="The earlier temporary choice was left. At the new position we recompute probabilities, and a small chance of going right remains.">Zero</button>
  <button type="button" data-why="Independent draws have no quota. A new batch of random numbers can change the count.">Exactly 95 every run</button>
  <button type="button" data-correct="true" data-why="The expectation is 1000 × 0.095 = 95. Copying a single state isolates the randomness of the last draw.">95 on average, with variation</button>
  <output aria-live="polite"></output>
</div>

Why does repetition generate the desired distribution? If the current position comes from $q_t$, sampling the true reverse conditional reproduces the same joint distribution as the two adjacent forward steps. Integrating out the current position leaves $q_{t-1}$. Repeat eight times starting from $q_8$ and we obtain the original two-point distribution. The animation draws from the known $q_8$ and passes only the resulting number to the reverse process. In practice DDPM usually starts from a standard normal approximation.

Teal uses only the mean position. Substitute $m$ and simplify.

$$
\begin{aligned}
\mu_t&=A_tm+B_tx\\
 &=\frac1\rho\left(x-
 \frac{\beta\hat\epsilon}{\sqrt{v_t}}\right).
\end{aligned}
$$

This matches the reverse mean in [DDPM equation (11)](https://arxiv.org/pdf/2006.11239#page=4) under ideal noise prediction. Algorithm 2 also adds Gaussian noise at intermediate steps and sets that random term to zero on the final step. Purple uses the exact known mixture. Teal deliberately removes randomness at every step. These two teaching rules require no trained image network.

For an image, the position $x$ becomes an entire array of pixel values. During training the network can use clues from surrounding pixels to predict a noise array of the same shape. Generation starts with a random noise image and applies the learned predictions across successive noise levels. Learning which pixel combinations resemble the training data at each noise level is the hard part.

### Compare both endpoints in Python

Only the standard library is needed. Run both chains from each of 5,000 starts. An assertion checks the two mean formulas at every step.

```python
from math import sqrt, exp, tanh, log, isclose
from random import Random

rng = Random(1973)
rho = sqrt(0.5)

def level(t):
    return 2**(-t/2), 1 - 2**(-t)

def posterior(t, x):
    a, v = level(t)
    p = 1 / (1 + exp(-2*a*x/v))
    return p, tanh(a*x/v)

def step(t, x, sample):
    a, v = level(t)
    prev_a, prev_v = level(t-1)
    p, m = posterior(t, x)
    A, B = prev_a*0.5/v, rho*prev_v/v
    noise = (x - a*m)/sqrt(v)
    mu = (x - 0.5*noise/sqrt(v))/rho
    assert isclose(mu, A*m+B*x, abs_tol=1e-12)
    if not sample:
        return mu
    s = 1 if rng.random() < p else -1
    return A*s + B*x + sqrt(0.5*prev_v/v)*rng.gauss(0, 1)

print(tuple(round(n, 3) for n in posterior(2, 0.75*log(3))))
a, v = level(8)
positive = 0
magnitudes = [0., 0.]
for _ in range(5000):
    start = a*rng.choice([-1, 1]) + sqrt(v)*rng.gauss(0, 1)
    for j, sample in enumerate((True, False)):
        x = start
        for t in range(8, 0, -1):
            x = step(t, x, sample)
        if sample:
            assert x in (-1, 1)
            positive += (x == 1)
        magnitudes[j] += abs(x)
print(positive/5000, [round(m/5000, 3) for m in magnitudes])
```

The first line should be `(0.75, 0.5)`. The second reports the fraction of purple endpoints at +1 and the mean absolute positions for the two methods. Expect roughly half, then 1 and about 0.11. The animation uses just 24 starts and different random draws. Try replacing the starting assignment with `start = 0.0`. Both formulas for the mean still agree, but repeatedly taking the mean leaves every endpoint at zero.

## What changes when we change the reverse variance? { #research }

Fix $t=2,x=0$. Each bridge has variance $1/3$, and their means are $\pm\sqrt{2}/3$. With the original position unknown, we must also account for the spread of these two centers.

$$
\begin{aligned}
\operatorname{Var}(X_1\mid X_2=0)
 &=\tfrac13+\tfrac29\\
 &=\tfrac59.
\end{aligned}
$$

Using just $1/3$ understates the uncertainty. Even a Gaussian with matching mean and variance may fail to express the entire mixture. Recall the final step, where no samples may fall between the cushions. The counterexample identifies a failure of repeated conditional averaging. Other deterministic generation methods can follow different rules.

[Nichol and Dhariwal, equations (14)–(15)](https://proceedings.mlr.press/v139/nichol21a/nichol21a.pdf#page=4), let the network predict reverse variance in log space and use a hybrid training objective. In [Figure 8](https://proceedings.mlr.press/v139/nichol21a/nichol21a.pdf#page=6), the authors reduce the sampling steps from 4,000 on CIFAR-10 and ImageNet 64×64. Their fully trained models with learned variance reach near-optimal FID for those models in 100 steps. Both the training objective and variance treatment enter this comparison.

Now read [Table 2 of the same paper](https://proceedings.mlr.press/v139/nichol21a/nichol21a.pdf#page=5). Fix 500,000 training iterations, 4,000 diffusion steps and the cosine schedule on CIFAR-10. Compare the $L_{\rm simple}$ and $L_{\rm hybrid}$ rows. Switching to the hybrid objective and learned variance reduces negative log-likelihood from 3.26 to 3.17 bits per dimension, while FID rises from 3.05 to 3.19. The first measures the probability assigned to real data. The second compares feature distributions of generated and real images. Both favor lower values. Which outcome matters for your comparison?

Complete the comparison in Table 2 with the linear schedule at the same training and diffusion step counts. From linear to cosine, FID goes from 2.90 to 3.05 for the simple objective and from 3.07 to 3.19 for the hybrid one. Hold the objective fixed before subtracting.

<div class="ai-quiz" role="group" aria-label="Separating objective and noise schedule">
  <strong>Changing only the schedule, what are the FID changes for the simple and hybrid objectives, respectively?</strong>
  <button type="button" data-correct="true" data-why="3.05 − 2.90 = 0.15 and 3.19 − 3.07 = 0.12. Both go up. These reported values alone cannot establish how stable the gap of 0.03 is.">Increases of 0.15 and 0.12</button>
  <button type="button" data-why="Subtracting 2.90 from 3.07 and 3.05 from 3.19 holds the schedule fixed. You changed the objective and variance treatment. Pair the values for the same objective.">Increases of 0.17 and 0.14</button>
  <button type="button" data-why="Both 3.19 − 2.90 and 3.05 − 3.07 cross between objectives. The endpoints change both factors, so the difference mixes their effects.">An increase of 0.29 and a decrease of 0.02</button>
  <output aria-live="polite"></output>
</div>

<div class="dl-next" markdown>

A model can also learn a velocity from noise to data. Why can straight training paths produce curved samples?

[Generative models](../ROUTES/dl.md#generation) [Flow matching :material-arrow-right:](flow.md)

</div>
