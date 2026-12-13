# Policy gradients, baselines and update constraints

You flip a coin at a fork in the road, take B and score zero. Should the chance of taking B next time fall from 50% to about 38%, or stay at 50%? Both update rules can point in the right direction **on average**. Keep that same zero on screen and change the score you compare it with.

## Intuition · How does one draw change the next choice? { #intuition }

We are back at the fork from [the exploration example](33.md). Last time we updated two entries in a $Q$ table and used them to choose a route. This time we learn the **policy** directly. At this fork, the policy specifies the probability of taking each road.

We will give B a precise random rule. Each episode lasts one step and ends with a reward $R$. A always pays 2. Each time you choose B, a fresh fair coin decides whether you get 0 or 6, independently of previous episodes. B pays 3 on average. **Zero looks bad in hindsight, even though B is the better bet before the toss.** We know the rules, so we can check the algorithm against the true answer. The learner only gets to see the reward on the road it took.

### Change one thing and compare the same zero

Watch the five steps. The top and bottom bars give the probabilities before and after the update. Purple marks A and orange marks B. On the middle axis, zero means no change, left favors A and right favors B. Pick **B · 0** and alternate between **b = 0** and **b = 2.5**. Each comparison starts at even odds, with no updates carried over.

<div data-policy="step">With a zero reward on B, a baseline of 0 leaves the chance of B at 50%. A baseline of 2.5 lowers it to about 37.75%.</div>

Choosing a setting pauses at the result. Press Play to start again, or step through with the slider and arrow keys. Read the two boxes first.

- **The left box gives the direction.** Let $p$ be the current probability of B. Record $X=1$ for B and $X=0$ for A. Subtract $p$ to get $z=X-p$. We chose B, so $z=1-0.5=0.5$.
- **The right box compares performance.** The baseline $b$ is a score to compare against. With even odds, the mean reward is $(2+3)/2=2.5$. Against that baseline, this draw falls short by 2.5 points.
- **Multiply to get the push.** The product is our estimate $g$ of the gradient on this draw. A positive value makes B more frequent. A negative value makes it less frequent.

$$
\begin{aligned}
g&=(R-b)z\\
 &=(0-2.5)\times0.5\\
 &=-1.25
\end{aligned}
$$

### What keeps the probability from going negative?

We adjust a parameter $\theta$ that can take any real value. The S-shaped sigmoid function turns it into a probability. At $\theta=0$ the two roads are equally likely. Raising $\theta$ makes B more likely.

$$
p=\sigma(\theta)=\frac{1}{1+e^{-\theta}}
$$

We want a higher mean reward, so we step in the estimated uphill direction. With a step size of 0.4, first update the parameter and then compute the new probability.

$$
\begin{aligned}
\theta'&=\theta+0.4g\\
 &=0+0.4(-1.25)\\
 &=-0.5\\
p'&=\sigma(-0.5)\\
 &\approx 0.3775
\end{aligned}
$$

Now compare two other clicks. Change $b$ to 0 and the right box becomes zero. This draw gives no push. Keep $b=2.5$ and pick **B · 6** instead. Now $g=3.5\times0.5=1.75$, taking the chance of B up to about 66.82%. Two rewards on the same road can push in opposite directions.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Start at even odds, choose A and get 2. The baseline is 2.5. What happens next?</strong>
  <button type="button" data-why="Check the right box. Even though the reward is positive, it falls short of the baseline. The selected road A becomes less likely.">A becomes more likely because it paid something</button>
  <button type="button" data-correct="true" data-why="On A, z = −0.5 and the reward gap is also −0.5. Their product is +0.25. The parameter rises to 0.1 and the chance of B reaches about 52.50%.">B becomes more likely because two negatives multiply to a positive</button>
  <button type="button" data-why="Multiply the two terms. A product of zero requires at least one zero factor. Here both factors are −0.5.">The two terms cancel and the odds stay even</button>
  <output aria-live="polite"></output>
</div>

## Derivation · What can a baseline change? { #derive }

### Work out the answer hidden from the learner

Let $J$ be the expected reward of one episode under the current policy. Weight each road’s mean reward by the probability of taking it.

$$
\begin{aligned}
J&=2(1-p)+3p\\
 &=2+p\\
\frac{dJ}{d\theta}&=p(1-p)
\end{aligned}
$$

The last line uses the derivative of the sigmoid. At $p=0.5$ the true gradient is $+0.25$. A small increase in $\theta$ would improve the expected reward. Yet that zero on B gave us $-1.25$. Can an estimate that sometimes points the wrong way still teach us anything?

### Why subtract p in the left box?

Let $\pi_\theta(a)$ be the probability of choosing action $a$. Raise $\theta$ slightly. How fast does the probability of B increase? Divide that rate by the original probability of B to get the **relative rate of change**, the derivative of its log probability. For A the probability is $1-p$ and the sign reverses.

$$
\begin{aligned}
z_B&=\frac{d\log p}{d\theta}\\
   &=\frac{p(1-p)}{p}=1-p\\
z_A&=\frac{d\log(1-p)}{d\theta}\\
   &=\frac{-p(1-p)}{1-p}=-p
\end{aligned}
$$

This gives $z=X-p$. Dividing by the probability serves a purpose. When we average over sampled actions, each action is weighted by its probability, canceling the denominator. Given the action, the reward rule is independent of $\theta$, so only the choice probabilities need differentiating. Sum over all three outcomes to check.

$$
\begin{aligned}
E[Rz]&=(1-p)2(-p)\\
 &\quad+\tfrac p2\,0(1-p)\\
 &\quad+\tfrac p2\,6(1-p)\\
 &=p(1-p)
\end{aligned}
$$

Now consider $z$ alone. The positive and negative contributions cancel exactly.

$$
\begin{aligned}
E[z]&=(1-p)(-p)\\
 &\quad+p(1-p)=0\\
E[g]&=E[Rz]-bE[z]\\
 &=\frac{dJ}{d\theta}
\end{aligned}
$$

Here $b$ is fixed for the current draw. An **unbiased** estimator has the true gradient as its expectation over draws at the same parameter. An individual draw can still point downhill. Also, averaging gradients and then applying the sigmoid generally gives a different result from averaging the updated probabilities.

This is a one-step example of [REINFORCE, see Theorem 1 in Williams](https://gwern.net/doc/reinforcement-learning/model-free/1992-williams.pdf#page=6). More generally, given the state and policy, independence between the baseline and the current action is sufficient. The key check is $E[bz]=0$. We can recompute the policy’s mean reward $J$ each round and use it as the baseline. When forming this policy gradient, treat $R-b$ as a fixed weight and avoid differentiating it. Stopping the derivative cannot remove statistical dependence created by sampling. The third figure will show why this matters.

### Change the baseline and check the mean and spread

Start at **p = 0.5**. The upper table gives each outcome’s probability $P$, gradient estimate $g$ and contribution $P\times g$ to the mean. Below it, the purple dot moves with the baseline. Its height gives the variance, the average squared distance of an estimate from its mean. The teal guide marks the minimum.

<div data-policy="baseline">When B has probability 0.5, changing the baseline from 0 to 2.5 leaves the mean gradient at 0.25 and lowers variance from 2.6875 to 1.125.</div>

Select **b = J**. We can now see why the zero on B did not reverse the overall learning direction. A paying 2 accounts for half the draws. B paying 0 and B paying 6 account for a quarter each.

$$
\begin{aligned}
E[g]&=\tfrac12(0.25)\\
 &\quad+\tfrac14(-1.25)\\
 &\quad+\tfrac14(1.75)\\
 &=0.25
\end{aligned}
$$

Subtracting the mean of 0.25 gives the three deviations 0, $-1.5$ and $1.5$. The variance is $2\times 1.5^2/4=1.125$. Now select **b = 0**. The gradients become $-1,0,3$. Subtract the squared mean from the mean of the squares to get $0.5+9/4-0.25^2=2.6875$. With **b = 8**, variance rises to 8.6875. A poor choice of baseline can increase the noise.

### Does the mean reward always give the steadiest gradient?

Change **p** to **0.75** and select **Zoom near minimum**. The vertical axis now shows only the excess over the minimum variance. The readout below still gives the full variance. With **b = J**, the mean reward of 2.75 gives a variance of 0.46875. Select **b\***. A baseline of 2.25 does better, with a variance of 0.421875.

Why move the baseline toward A’s 2 points? A occurs only a quarter of the time, but on A, $|z|=0.75$, three times its size on B. Squaring the gradient squares that factor too. Rare draws of A carry a lot of weight.

At fixed $p$, the baseline leaves the mean gradient unchanged. Minimizing the variance therefore amounts to minimizing the mean squared gradient $F$. Expand the square and set the derivative with respect to $b$ to zero.

$$
\begin{aligned}
F&=E[(R-b)^2z^2]\\
 &=E[R^2z^2]\\
 &\quad-2bE[Rz^2]\\
 &\quad+b^2E[z^2]\\
F'(b)&=2bE[z^2]-2E[Rz^2]
\end{aligned}
$$

For $0<p<1$, the quadratic coefficient $E[z^2]=p(1-p)$ is positive, giving a unique minimum. Divide the A and B terms of the numerator separately by this coefficient.

$$
\begin{aligned}
b^*&=\frac{E[Rz^2]}{E[z^2]}\\
 &=2p+3(1-p)\\
 &=3-p
\end{aligned}
$$

For example, A contributes $(1-p)2p^2$ to the numerator, leaving $2p$ after division. This mirrors the weighting by squared log-probability derivatives in [Theorem 11 of Greensmith, Bartlett and Baxter](https://www.jmlr.org/papers/volume5/greensmith04a/greensmith04a.pdf#page=18). Here we derived the variance directly for a single parameter and a single step.

Why does the curve stay above zero? At $b^*$, the conditional mean of the gradient is $p(1-p)$ on either road. A gives the same value every time. B still pays 3 points above or below its mean of 3. Multiply that deviation by $1-p$, square it and weight it by the probability $p$ of B. This gives the minimum variance $V_*$. Completing the square in the quadratic above gives the entire curve.

$$
\begin{aligned}
V_*&=9p(1-p)^2\\
V(b)&=V_*\\
 &\quad+p(1-p)(b-b^*)^2
\end{aligned}
$$

## Research · Can two draws serve as baselines for each other? { #research }

### Lay out all 16 possibilities

Suppose the mean reward is unknown. Can we play twice and use the mean of those two rewards as the baseline? Fix $p=0.5$ and **keep the policy unchanged between episodes**. Model one episode as drawing one of four equally likely tickets and putting it back.

- A₁ and A₂ both mean A paid 2. The subscripts merely identify the two tickets. Together they account for half the draws.
- B₀ and B₆ mean B paid 0 and 6 respectively. Each has probability one quarter.

Rows show the first draw, columns the second. With independent draws, each cell has probability $1/16$. It shows the pair’s mean gradient $G=(g_1+g_2)/2$. Click a cell or move with the arrow keys and press Enter to inspect its two rows. The final weight $w$ multiplies $z$. The first three modes use $R-b$. The summary covers **all possible cells**. Bias is the mean of $G$ minus the true gradient of 0.25.

<div data-policy="group">For two independent draws, the group mean gives an expected gradient of 0.125 and leave-one-out gives 0.25. Copying the first draw makes every leave-one-out gradient zero.</div>

Select **row A₁, column B₆** and compare two methods.

1. **Group mean.** The mean reward is 4. The first draw gives $(2-4)(-0.5)=1$ and the second gives $(6-4)0.5=1$. This cell reads 1.
2. **Leave one out.** For the first draw’s baseline, leave out that draw and only the 6 remains. For the second, only the 2 remains. We get $(2-6)(-0.5)=2$ and $(6-2)0.5=2$. The cell now reads 2.

Next inspect **row B₀, column B₆**. The rewards differ greatly, but both draws chose B and have the same $z$. Centering gives contributions that cancel, so both methods give 0. With **Fixed 2.5**, this cell reads $(-1.25+1.75)/2=0.25$.

### Why does the group mean cut the signal in half?

Select Group mean again. Four cells pair A with B₆ and give 1. Four pair A with B₀ and give $-0.5$. The other eight give 0. The average is only $(4-2)/16=0.125$. A high first reward also raises its own benchmark, canceling part of its advantage.

Generalize to $n\ge2$ draws. Let $\bar R_{-i}$ be the average reward after leaving out draw $i$. Separate that draw’s contribution to the full mean.

$$
\begin{aligned}
\bar R&=\frac{R_i+(n-1)\bar R_{-i}}{n}\\
R_i-\bar R&=\frac{n-1}{n}\\
&\quad\times(R_i-\bar R_{-i})
\end{aligned}
$$

This identity holds for every group. To decide which method is unbiased we also need the sampling rule. If the draws are independent and identically distributed given the same state and policy, then for $j\ne i$,

$$
E[R_j z_i]=E[R_j]E[z_i]=0
$$

The term subtracted by leave-one-out therefore averages to zero. Its expected gradient is still 0.25. Including the current reward in the mean leaves only $(n-1)/n$ of that expectation. This is half for two draws and three quarters for four. With a single draw, subtracting its own mean gives zero and leave-one-out has no other draw to use.

### Three checks that matter

- **Check the sampling rule.** Select Leave one out and then **Copy first**. Only the four diagonal cells remain, each with probability $1/4$. The other draw is an exact copy, so every difference vanishes. Removing a draw’s index can still leave all its information in the baseline.
- **Check the variance.** Return to independent draws. Leave-one-out gives a variance of 1.1875. Fixed 2.5 gives 0.5625, exactly half the single-draw variance. The leave-one-out terms use both rewards, so we cannot assume independence between those estimates. Group mean gives only 0.296875 because halving each cell quarters the variance. It also introduces a bias of $-0.125$.
- **Check standardization.** Select **Standardize**. Here we divide each centered reward by the population standard deviation $|R_1-R_2|/2$ of the two draws. On ties we set both weights to zero to avoid division by zero. Otherwise the weights are just $+1$ and $-1$. B winning by 4 now matters exactly as much as B losing by 2. Four cells give $+0.5$ and four give $-0.5$, for an average of zero. No constant multiplier can recover the lost margins.

<div class="ai-quiz" role="group" aria-label="Research check">
  <strong>For two independent draws the true gradient is 0.25. Which change restores the group-mean estimate’s expectation to 0.25?</strong>
  <button type="button" data-why="Stopping differentiation blocks a gradient through the baseline. The reward still enters its own mean, so the statistical dependence remains.">Stop the derivative through the group mean</button>
  <button type="button" data-why="Ties give no difference. On unequal rewards only the winner matters, which erases B’s average advantage here.">Also divide by the group standard deviation</button>
  <button type="button" data-correct="true" data-why="With two draws, the centered difference is half the leave-one-out difference. Doubling it restores every leave-one-out cell, giving an unbiased estimate under independence.">Double the group-mean result before any standardization and use it directly</button>
  <output aria-live="polite"></output>
</div>

### Compare the papers and locate the limits of this experiment

[The original poster by Kool, van Hoof and Welling](https://wouterkool.github.io/pdf/poster-buy-4-samples-free-baseline.pdf) gives two equivalent formulas for sampling with replacement. Compare them with the 16 cells. The second formula changes the factor before the sum from $1/n$ to $1/(n-1)$, exactly canceling the shrinkage from including the current reward in the mean.

[RLOO in Section 2.3 of Ahmadian et al.](https://arxiv.org/pdf/2402.14740#page=6) samples several responses to the same prompt and compares each reward against the average of the others. Replace a road choice here with a whole response and $z$ becomes the gradient of the log probability of the complete response. Our figure tests how excluding the current sample preserves the expectation under independent draws.

[Sections 4.1.1–4.1.2 of DeepSeekMath by Shao et al.](https://arxiv.org/pdf/2402.03300#page=13) describe GRPO. Their outcome supervision example also standardizes rewards across responses to a shared prompt. The paper includes token probability ratios between new and old policies, clipping and a KL penalty relative to a reference policy. Here we hold one policy fixed, use just two draws and specify our own denominator and tie convention. This counterexample shows how standardization can change the expectation. It cannot predict how the full algorithm will train.

### Enumerate with the standard library and check the figures

Check the gradient by a separate route. Since $J=2+p$, perturb $\theta$ slightly to either side, subtract the sigmoid values and divide by the distance between the two inputs. The code checks 33 baselines at each $p$ and then enumerates every ordered pair. No random seed is needed.

```python
from math import exp, isclose, log

def sigmoid(t):
    return 1 / (1 + exp(-t))

def packets(p):
    # (probability, reward, derivative of log action probability)
    return [(1-p, 2, -p), (p/2, 0, 1-p), (p/2, 6, 1-p)]

def stats(weighted):
    mean = sum(w * x for w, x in weighted)
    var = sum(w * (x-mean)**2 for w, x in weighted)
    return mean, var

def single(p, b):
    return stats([(w, (r-b)*z) for w, r, z in packets(p)])

print("P(B)", round(sigmoid(0.4 * (0-2.5) * 0.5), 4))
for p in (0.25, 0.5, 0.75):
    theta = log(p / (1-p))
    h = 1e-5
    slope = (sigmoid(theta+h) - sigmoid(theta-h)) / (2*h)
    best = 3-p
    for i in range(33):
        b = i/4
        mean, var = single(p, b)
        assert isclose(mean, slope, abs_tol=1e-9)
        expected = 9*p*(1-p)**2 + p*(1-p)*(b-best)**2
        assert isclose(var, expected)
    print("p", p, "var", [single(p, b)[1] for b in (0, 2+p, best, 8)])

tickets = [(2, -0.5), (2, -0.5), (0, 0.5), (6, 0.5)]

def pair(x, y, mode):
    r, z = x
    s, w = y
    avg = (r+s)/2
    if mode == "fixed":
        return ((r-2.5)*z + (s-2.5)*w)/2
    if mode == "loo":
        return ((r-s)*z + (s-r)*w)/2
    g = ((r-avg)*z + (s-avg)*w)/2
    if mode == "mean":
        return g
    sd = abs(r-s)/2
    return g/sd if sd else 0.0

for mode, expected in [("mean", 0.125), ("loo", 0.25),
                       ("fixed", 0.25), ("standard", 0)]:
    table = [(1/16, pair(x, y, mode)) for x in tickets for y in tickets]
    mean, var = stats(table)
    assert isclose(mean, expected)
    print(mode, mean, var)
assert all(pair(x, x, "loo") == 0 for x in tickets)
```

The first line should give **0.3775**. For each $p$, the four variances use zero, the mean reward, the optimal baseline and 8, in that order. The last four lines print the method, mean gradient and variance. In particular, look for `loo 0.25 1.1875` and `standard 0.0 0.125`.

**Try a counterfactual.** Raise the high reward on B from 6 to 10. Wins are just as frequent but the margin is larger. At $p=0.5$ the true gradient becomes $(5-2)\times0.25=0.75$. Copy only the code from `tickets` onward and change that 6-point ticket to 10. Predict the four target values before changing them in the assertion loop. They should be 0.375, 0.75, 0.75 and 0. Why does a fixed 2.5 still preserve the expectation even though it no longer matches the mean reward?

For a longer episode, first identify which future rewards follow an action, then decide what return should weight it. Revisit [discounted returns](32.md) or [compare action values and choice probabilities](33.md).

## PPO · How far should one update go? { #ppo }

The policy gradient above updates once per batch and then discards the data. To take several steps on the same batch, the new policy $\pi_\theta$ must be evaluated on data collected by the old policy $\pi_{\text{old}}$, weighted by the probability ratio

$$
r=\frac{\pi_\theta(a\mid s)}{\pi_{\text{old}}(a\mid s)}.
$$

The farther the new policy moves from the old one, the further $r$ strays from 1 and the less reliable this estimate becomes. **PPO** adds a limit to each sample’s objective, where $A$ is the advantage, how much better the action was than average:

$$
\begin{aligned}
\varepsilon&=0.2,\\
c&=\operatorname{clip}(r,0.8,1.2),\\
L&=\min(r A,c A).
\end{aligned}
$$

In the figure, the dashed line is the unclipped $rA$, the teal line is PPO’s objective, and the gradient is 0 in the orange region. Drag $r$, then switch the sign of the advantage.

<div data-ai-demo="b33f" data-autoplay="true"></div>

With $A>0$, a good action’s probability can rise to at most 1.2 times the old policy’s. Beyond that the objective stops growing and this sample stops pushing. With $A<0$, a bad action’s probability can be pushed down to at most 0.8 times. Clipping applies only when $r$ has overshot in the direction of the advantage. If $A>0$ but $r=0.6$, the good action actually became less likely, so the minimum picks the unclipped term and the gradient still pushes it back up.

When training large language models, **RLHF** usually has three steps: supervised fine-tuning on demonstrations, training a reward model on human preference pairs, and finally PPO to maximize reward minus $\beta\,\mathrm{KL}(\pi_\theta\Vert\pi_{\text{ref}})$, which keeps the model from drifting too far from its original language ability while chasing a high score. [DPO](../TOPICS/dpo.md) skips the reward model and PPO and trains directly on preference pairs. GRPO trains no value network and uses the average score of several answers to the same question as its baseline, exactly the in-group reference discussed in the previous section.

<div class="ai-quiz" role="group" aria-label="PPO clipping">
  <strong>With A > 0 and ε = 0.2, a sample already has r = 1.3. Does it keep raising the action’s probability?</strong>
  <button type="button" data-why="Once r passes 1.2, the clipped term 1.2·A is smaller and the objective no longer changes with r.">Yes, because A is still positive</button>
  <button type="button" data-correct="true" data-why="The minimum picks 1.2·A, whose gradient in r is 0. This step does not move the new policy farther from the old one.">No, its gradient in r is 0</button>
  <button type="button" data-why="Clipping only zeroes the gradient. It never pushes a good action down.">It starts lowering the probability instead</button>
  <output aria-live="polite"></output>
</div>
