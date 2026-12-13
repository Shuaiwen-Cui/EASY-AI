# Direct preference optimization and probability ratios

Direct preference optimization (DPO) changes a response log probability ratio relative to a reference model. Here A is preferred to B. A third candidate C is outside the pair. Loss falls from 0.6931 to 0.4055 while the probability of A falls from 50% to 30.77%.

Track both the A-to-B ratio and the mass assigned to C. Together they determine the absolute probability of A.

## Generation and preference probabilities { #intuition }

Fix the prompt and [sample](../BASICS/30.md) among three complete responses A, B and C. The preference label compares A with B and leaves the rank of C unspecified.

**Direct preference optimization** (DPO) gets two answers to the same prompt and a record of which one the reader chose. It keeps a fixed **reference model** to measure change in the model being trained. Here the reference is a copy of the starting model.

### Divide 100% among three answers

Look at the two bands at the top. Purple marks A, orange marks B and teal marks C. The buttons give relative weights. Divide each weight by its row total to get a probability. Press **Reset** and follow the steps with **Next**. Picking a set of weights pauses on the last step.

<div data-dpo="odds">The reference assigns weights 2, 1 and 1 to A, B and C. The current model assigns 4, 1 and 8. It generates A with probability 4/13 but predicts a 2/3 chance that a reader will prefer A to B.</div>

1. **Step 1 reads the reference.** There are four shares. A gets $2/4=50\%$, with 25% each for B and C. The model is twice as likely to generate A as B.
2. **Step 2 reads the current model.** Of thirteen shares, A gets $4/13$, B gets $1/13$ and C gets $8/13$. Both A and B became less common. C rose from 25% to about 61.54%.
3. **Step 3 compares A with B.** Divide their generation probabilities. The common denominator of 13 cancels, giving $4/1=4$. The reference ratio was 2. The advantage of A relative to B grew by a factor of $4/2=2$. Call this factor $\rho$.

**B lost a larger fraction of its original probability. A can become less common while extending its lead in relative terms.** In a world with only A and B, their probabilities would have to sum to 1. A larger A/B ratio would force the probability of A up. A third answer makes this counterexample possible.

### How can A have three different probabilities?

At step 4, the two short bars have dashed marks at 50%. Start with the loss coefficient $\beta$ fixed at 1. DPO then uses $\rho$ to predict the probability $q$ that a reader will prefer A over B. Odds of two to one give A two shares out of three.

$$
\begin{aligned}
q&=\frac{\rho}{1+\rho}\\
 &=\frac{2}{3}\approx66.67\%.
\end{aligned}
$$

Ask three questions about the same model and notice how the denominator changes.

- **How often does the model generate A?** The upper bar gives $4/13$, about 30.77%. All three answers are possible.
- **Among generated answers that are A or B, what share is A?** Discard the eight shares for C, leaving five. A accounts for $4/5=80\%$.
- **What probability does the model predict for a reader choosing A over B?** The lower bar gives $2/3$ after comparing the current and reference ratios. Our single recorded choice cannot establish that two thirds of readers would actually pick A.

Step 5 scores the observed choice of A with the negative natural logarithm of $q$. Assigning more probability to this choice lowers the loss. When the current and reference models are identical, $\rho=1$. The preference prediction starts at one half even if the reference generates A more often than B.

$$
\begin{aligned}
L_{\rm start}&=-\ln(1/2)\approx0.6931,\\
L_{\rm now}&=-\ln(2/3)\approx0.4055.
\end{aligned}
$$

**Try changing only the reference.** Keep current weights at **4 / 1 / 8**. Set the reference to **1 / 1 / 2**. Its ratio is 1 and $q$ rises to 80%. Now choose **4 / 1 / 3**. Both A/B ratios are 4, so $q$ returns to 50%. The upper bar never moves. This switch compares the starting points of separate experiments. The reference stays fixed within each training run.

<div class="ai-quiz" role="group" aria-label="Check the three probabilities">
  <strong>Reference weights are 2 / 1 / 1 and current weights are 4 / 1 / 8. Sample titles repeatedly and keep only A and B. What fraction of the retained titles should be A?</strong>
  <button type="button" data-why="The denominator in 4/13 still includes eight shares for C. The question only counts outputs that are A or B.">About 30.77%</button>
  <button type="button" data-why="The reference-adjusted 2/3 predicts a reader’s preference. The question asks how the model divides its own outputs between two titles.">About 66.67%</button>
  <button type="button" data-correct="true" data-why="Keep four shares for A and one for B. A accounts for 4/5. This conditional probability needs no reference model.">80%</button>
  <output aria-live="polite"></output>
</div>

## Log probability ratios and the objective { #derive }

### From a complete response to the preference loss

Fix the prompt and omit it from the notation. Write $p_i$ for the current probability of generating complete response $i$ and $r_i$ for the corresponding reference probability. Assume all are positive. Use $u$ and $v$ to measure how A and B have changed from their reference probabilities. Taking natural logs makes an increase positive and a decrease negative.

$$
\begin{aligned}
u&=\ln(p_A/r_A),\\
v&=\ln(p_B/r_B),\\
d&=u-v\\
 &=\ln\frac{p_A/p_B}{r_A/r_B}\\
 &=\ln\rho .
\end{aligned}
$$

Check against the first figure. A retains $8/13$ of its reference probability, B just $4/13$. This gives $u\approx-0.4855$ and $v\approx-1.1787$. Both are negative, yet their difference is positive, equal to $\ln 2$.

For a longer answer, a [causal decoder](../BASICS/decoder.md) scores the supplied response one position at a time. Multiply the conditional probabilities of its tokens to get the sequence probability. In logarithms that means adding terms. If an end token represents completion, include it in the sequence being scored.

Write each conditional probability as $c_j$. If the two steps have probabilities 0.8 and 0.5, their sequence has probability 0.4. The second step already conditions on the first, so the multiplication requires no independence assumption. The two lines below show the product and its natural logarithm.

$$
\begin{aligned}
c_j&=p(y_j\mid y_{<j}),\\
p(y)&=\prod_j c_j,\\
\ln p(y)&=\sum_j\ln c_j .
\end{aligned}
$$

Score the same response under both models. The original DPO objective uses the log probability of the whole sequence. Averaging over tokens can change comparisons between answers of different lengths.

Bring back the positive coefficient $\beta$. The sigmoid function $\sigma$ turns a real number into a value between zero and one. For this single preference record we get

$$
\begin{aligned}
q&=\sigma(\beta d)\\
 &=\frac{1}{1+e^{-\beta d}},\\
L&=-\ln q\\
 &=\ln(1+e^{-\beta d}).
\end{aligned}
$$

Substituting $d=\ln\rho$ at $\beta=1$ gives the first figure’s rule. Training typically averages losses across many preference records.

### From tokens to a preference gradient { #prefpathintro }

Score two equal-length responses under their own prefixes. At each position take the log probability change from reference to policy for A and subtract the corresponding change for B. The four differences are $0,\ 0.5,\ -0.3,\ 0.8$. The upper plot accumulates the margin $d$. The lower plot maps it to preference probability. Only the final frame uses the complete pair.

<div data-ai-demo="prefpath" data-autoplay="true"></div>

The third term takes the margin from 0.5 to 0.2. That position favors B while the cumulative score still favors A. Differentiating gives

$$
\frac{\partial L}{\partial d}
=-\beta\,\sigma(-\beta d).
$$

Switch $\beta$ on the last frame. It affects saturation inside the sigmoid and scales the derivative outside it. An identical initial prefix cancels term by term because both responses have the same conditional probabilities there. After divergence even a repeated token can have different conditioning contexts.

### Where does the reference model come from?

[Equations (4)–(7) on page 4 of the DPO paper by Rafailov et al.](https://arxiv.org/pdf/2305.18290v3#page=4) start from a reward objective with a penalty. Suppose response $i$ earns a score $R_i$. We want a high mean score and penalize moving too far from the reference distribution. Measure that departure with [KL divergence](../BASICS/information.md#derive), using natural logarithms here.

$$
\begin{aligned}
F(p)&=\sum_i p_iR_i\\
 &\quad-\beta D(p\Vert r),\\
D(p\Vert r)&=\sum_i p_i\ln\frac{p_i}{r_i}.
\end{aligned}
$$

Try a candidate distribution. Multiply the reference weights by factors determined by the scores, then divide by their sum $Z$.

$$
\begin{aligned}
Z&=\sum_i r_i e^{R_i/\beta},\\
p_i^*&=r_i e^{R_i/\beta}/Z.
\end{aligned}
$$

Why is this optimal? Take logs and rearrange to obtain

$$
R_i=\beta\ln\frac{p_i^*}{r_i}+\beta\ln Z.
$$

Substitute into $F$. The two log terms involving $r_i$ cancel. The constant $\beta\ln Z$ is shared by every answer and survives probability weighting unchanged.

$$
F(p)=\beta\ln Z-\beta D(p\Vert p^*).
$$

KL divergence is nonnegative and vanishes at $p=p^*$, so the expression is maximized there. Now assume the Bradley–Terry preference model. The probability of choosing A over B is $\sigma(R_A-R_B)$. Because both answers share the same prompt, subtracting their scores cancels the common term $\beta\ln Z$ again.

We can therefore replace the unknown $p^*$ with a trainable $p$ and fit choices directly through $q$. This explains how DPO can avoid a separate reward-model training stage. Classic RLHF, by contrast, trains a reward model first and then optimizes with [PPO](../BASICS/policy.md#ppo). The argument depends on the preference model assumptions. Lower loss on a single example gives no guarantee about the entire model’s distance to the reference.

### Does an actual gradient step make A less likely?

Give the model one adjustable parameter $t$. Choose a constant $m$ that controls how this same parameter affects C. Before normalization the three weights are

$$
\begin{aligned}
w_A&=2,\\
w_B&=e^{-t},\\
w_C&=e^{mt},\\
p_i&=w_i/(w_A+w_B+w_C).
\end{aligned}
$$

This is a softmax over scores $(\ln 2,-t,mt)$. Each run starts at $t=0$, giving the reference weights 2, 1 and 1. We choose $m$ before training. This miniature model preserves one important property. **A single parameter can affect multiple responses.**

<div data-dpo="trajectory">At β = 1 the first update moves t to ln 2. For m equal to 0, 1 and 2, A has probability 57.14%, 44.44% and 30.77% respectively. Every loss is about 0.4055.</div>

Press **Show the first update**. The top chart uses a solid purple line for A, orange dashes for B and teal dots for C. B and C start together. The lower chart shows loss separately. Both horizontal axes count completed updates. Keep $\beta=1$ and change **m** from 2 to 0. A switches from falling to rising. Why does the lower curve stay put?

Dividing gives A/B equal to $2e^t$. Divide again by the reference ratio of 2 and $\rho=e^t$, so $d=t$. The coefficient $m$ disappears from the loss on this preference. Apply [gradient descent](../MACHINE_LEARNING/descent.md) with step size $\eta=2\ln 2$, chosen to make the first update easy to check.

$$
\begin{aligned}
\frac{dL}{dt}&=\frac{-\beta e^{-\beta t}}{1+e^{-\beta t}}\\
 &=\beta(q-1),\\
t_{\rm next}&=t+\eta\beta(1-q).
\end{aligned}
$$

Initially $q=1/2$. With $\beta=1$ the first step reaches $t=\ln 2$. B now has weight $1/2$. Multiply all three weights by two to remove the fraction, remembering to double C’s weight of $2^m$ too.

- **m = 0** gives 4, 1 and 2. A gets $4/7$, about 57.14%.
- **m = 1** gives 4, 1 and 4. A gets $4/9$, about 44.44%.
- **m = 2** gives 4, 1 and 8. A gets $4/13$, about 30.77%. This is the opening example.

We can even predict which curve will fall. A’s unnormalized weight stays fixed, so we only need to track the total weight. Differentiating $\ln p_A$ with respect to $t$ gives

$$
\begin{aligned}
\frac{d\ln p_A}{dt}
 &=\frac{w_B-mw_C}{\sum_i w_i}\\
 &=p_B-mp_C.
\end{aligned}
$$

For $m=2$ the initial derivative is $0.25-2\times0.25=-0.25$. B loses weight more slowly than C gains it. Even a tiny first step lowers the probability of A. For $m=1$ the derivative starts at zero, but as soon as $t>0$ the share of C exceeds that of B and the derivative turns negative.

**What if each score could move independently?** Call the scores before softmax $z_A,z_B,z_C$. Since $d=z_A-z_B-\ln 2$, the three initial loss derivatives at $\beta=1$ are $-0.5,0.5,0$. One ordinary gradient step on this pair would raise A’s score, lower B’s score and leave C’s score fixed. A would gain relative to both other answers and become more likely. The figure updates a shared $t$ that can move C too. That difference lets the two outcomes diverge.

Try **β = 2**. The initial $q$ stays at 0.5, but the first update becomes $2\ln 2$. When comparing trained models, distinguish rescaling a fixed score from changing the parameter update itself. Here $\beta$ is a coefficient in the preference loss, separate from sampling temperature at generation time.

<div class="ai-quiz" role="group" aria-label="Check the gradient and the probabilities">
  <strong>Start at t = 0 with β = 1. Change only m from 0 to 2. What changes in the first update?</strong>
  <button type="button" data-why="The normalization cancels in A/B. Both models have d equal to t and the initial gradient is −0.5 for both.">The loss gradient with respect to t</button>
  <button type="button" data-correct="true" data-why="A’s weight stays fixed, but C changes the total. After the update A has probability 4/7 in one setting and 4/13 in the other.">The probability of generating A after the update</button>
  <button type="button" data-why="Both updated models have A/B equal to 4 and reference ratio 2. Both predict q equal to 2/3.">The preference probability q after the update</button>
  <output aria-live="polite"></output>
</div>

## Research · Can two more measurements distinguish tied policies? { #research }

### What the counterexample establishes

[Razin et al., Figure 1 and Section 3](https://arxiv.org/pdf/2410.08847v4#page=2) study cases in which training on a preference lowers the probability of generating the chosen response. They call this likelihood displacement. They also investigate a setting with just one training example and one token per response.

Here one shared parameter is enough to produce the effect. This establishes **possibility**. It cannot tell us how often the effect occurs in a real model or whether C is a better paraphrase or an irrelevant answer. To find out, have readers evaluate newly generated titles as well.

### Compare both answers individually with the reference

[Cal-DPO by Xiao et al., equation (10) on page 5](https://arxiv.org/pdf/2412.14516v1#page=5) sets separate targets for $u$ and $v$ alongside the pairwise comparison. With only preference labels, the paper assigns scores of $+1/2$ and $-1/2$, then divides by $\beta$ to get the log-ratio targets. These scores come from the method. The reader never supplied such numerical ratings.

Fix $\beta=1$ for this figure. The pairwise term in equation (10) then matches the DPO loss above. The paper’s pairwise term uses $u-v$ directly, so we cannot simply substitute losses from the second figure at other $\beta$ values.

$$
\begin{aligned}
P&=(u-0.5)^2\\
 &\quad+(v+0.5)^2,\\
L_{\rm cal}&=L+P.
\end{aligned}
$$

Take current weights $(a,1,w)$. Fix $a=4$ and vary C’s weight $w$. We are now comparing **different models**. The horizontal axis measures weight instead of training steps.

<div data-dpo="calibrate">Hold A/B at 4 and raise the weight of C from 2 to 8. The DPO loss stays near 0.4055. The Cal-DPO loss rises from about 0.5433 to 1.8373.</div>

The upper dots are actual log ratios, solid ticks are targets and dashed ticks mark zero. Longer colored segments mean larger squared errors. Below, purple dashes show DPO and the solid teal line shows Cal-DPO. Select **2**, then **8**, keeping the same reference throughout.

- At $w=2$, $u=\ln(8/7)$ and $v=\ln(4/7)$. The squared errors sum to about 0.1379 for a total loss of about 0.5433.
- At $w=8$, $u=\ln(8/13)$ and $v=\ln(4/13)$. The squared errors sum to about 1.4318 for a total loss of about 1.8373.

These are the two extreme settings from the first update in figure two. DPO assigns both a loss of 0.4055. The two additional terms separate them.

### Can we locate the minimum by hand?

Write $s=(u+v)/2$ and keep $d=u-v$. Substitute $u=s+d/2$ and $v=s-d/2$ into the squares. The cross terms involving $s$ cancel.

$$
P=2s^2+\frac{(d-1)^2}{2}.
$$

Along this curve A/B stays fixed, so $d=\ln(a/2)$ and the original $L$ both stay fixed. Reaching $s=0$ would minimize the expression. Write the total weight as $T=a+1+w$. The condition $s=0$ means the two probability ratios multiply to 1.

$$
\begin{aligned}
e^{u+v}&=\frac{2a}{T}\cdot\frac4T=1,\\
T&=\sqrt{8a},\\
w^*&=\sqrt{8a}-a-1.
\end{aligned}
$$

Press **Min**. At $a=4$, $w^*\approx0.6569$ and the minimum loss is about 0.4525. Both squared errors cannot vanish together because the fixed difference $\ln 2$ falls short of the target difference of 1. Set **A/B to 2** and the minimum moves to $w=1$. Each minimum is restricted to its own curve. We did not optimize over every possible response distribution.

### Which baseline belongs in the denominator?

Read the IFEval column of [Table 2 on page 8 of the Cal-DPO paper](https://arxiv.org/pdf/2412.14516v1#page=8). Higher scores indicate better instruction following. DPO scores 10.49. The strongest alternative to Cal-DPO in this column is CPO at 13.32. Cal-DPO scores 21.72. This measures performance across instructions. The chart above tracks the probability of generating one particular title.

<div class="ai-quiz" role="group" aria-label="Point changes and relative improvements">
  <strong>Relative to the strongest other method in this column, how much does Cal-DPO improve?</strong>
  <button type="button" data-why="21.72 − 13.32 = 8.40 gives the point difference. Divide that difference by the baseline of 13.32 to get the relative gain.">About 8.4%</button>
  <button type="button" data-why="A baseline of 10.49 compares against DPO. Look for the higher alternative score of 13.32 in this particular column.">About 107.1%</button>
  <button type="button" data-correct="true" data-why="(21.72 − 13.32) ÷ 13.32 ≈ 0.631. This ratio depends on the task and baseline. It does not tell us how much more likely a particular answer was to be chosen.">About 63.1%</button>
  <output aria-live="polite"></output>
</div>

### Verify the gradient and both curves with the standard library

The first experiment fixes the current model and varies the reference. The second checks the analytic gradient independently with small perturbations on both sides. The last predicts the excess over the minimum using $2s^2$ and compares it with the actual loss difference.

```python
from math import exp, log, log1p, sqrt, isclose

def normalize(weights):
    return [x / sum(weights) for x in weights]

ref = normalize([2, 1, 1])

def score(p, beta=1, base=ref):
    u = log(p[0] / base[0])
    v = log(p[1] / base[1])
    margin = beta * (u - v)
    q = 1 / (1 + exp(-margin))
    return q, log1p(exp(-margin)), u, v

def policy(t, m):
    return normalize([2, exp(-t), exp(m*t)])

def cal(a, w):
    q, loss, u, v = score(normalize([a, 1, w]))
    return loss + (u-0.5)**2 + (v+0.5)**2

def close(x, y):
    assert isclose(x, y, abs_tol=1e-8)

def show(*xs):
    print(" ".join(f"{x:.6f}" for x in xs))

for base in ([2, 1, 1], [1, 1, 2], [4, 1, 3]):
    q, loss, u, v = score(normalize([4, 1, 8]), base=normalize(base))
    show(q, loss)

h = 1e-5
for beta in (0.5, 1, 2):
    for m in (0, 1, 2):
        t = 0
        for k in range(7):
            p = policy(t, m)
            q, loss, u, v = score(p, beta)
            close(u-v, t)
            above = score(policy(t+h, m), beta)[1]
            below = score(policy(t-h, m), beta)[1]
            grad = beta * (q-1)
            close((above-below)/(2*h), grad)
            if k == 1 and beta == 1:
                show(p[0], p[1], p[2], q, loss)
                close(t, log(2))
            t -= 2*log(2)*grad

for a in (4, 2):
    best = sqrt(8*a) - a - 1
    for w in (2, 4, 8, best):
        q, loss, u, v = score(normalize([a, 1, w]))
        close(cal(a, w)-cal(a, best), (u+v)**2/2)
        show(a, w, loss, cal(a, w))
```

The first three lines show $q$ and the loss. The next three use $m=0,1,2$ and print the first update’s A, B and C probabilities, $q$ and the loss. Find the line beginning `0.307692`. Its last two numbers should be `0.666667 0.405465`. The last eight lines give $a$, $w$, DPO loss and Cal-DPO loss.

**Add a fourth response D.** Keep four shares for A and one for B. Divide C’s eight shares into three for C and five for D. Keep the reference probabilities for A and B unchanged too. Neither loss detects the difference because $p_A,p_B,u,v$ all stay fixed. How would we notice if D omitted the key action? Collect preferences for A versus D and sample fresh titles for prompts held out of training. Track readers’ choices and what the model actually writes separately.
