# Entropy, cross-entropy and KL divergence

For a target distribution $P$ and prediction $Q$, expected log loss separates uncertainty in the data from the excess cost of using the wrong distribution.

## From surprisal to expected loss { #intuition }

$$
H(P,Q)=H(P)+D_{\rm KL}(P\Vert Q)
$$

Set $P=(1/2,1/4,1/4)$ and use base 2. The purple area is the probability $q$ assigned to the observed event. Halving it adds one bit to $-\log_2 q$.

<div data-information="surprise"></div>

To go from 64 squares to 8, take half, then half again, then half once more. Charge one bit for each halving and the total comes to three bits. Since $1/8=2^{-3}$, the negative base-2 logarithm counts the halvings.

$$
\ell(q)=-\log_2 q.
$$

- Choose **1/8**, then **1/64**. Getting from 8 squares to 1 takes another three halvings. Cost rises from 3 to 6.
- Choose **0**. This is a separate case that removes the last square. No finite number of halvings reaches zero. An event assigned zero probability costs $+\infty$ if it occurs.
- Return to **1/8** and choose **nat**. The natural logarithm gives $3\ln 2\approx2.079$. Every cost scales by the same positive factor. Probabilities and the order of the forecasts stay the same.

Why does this scoring rule work so well for sequences? By [conditional probability](05.md), the joint probability of two words is the probability $a$ of the first times the conditional probability $b$ of the second given the first. The logarithm turns that product into a sum.

$$
\ell(ab)=\ell(a)+\ell(b).
$$

Adding up word costs therefore scores the whole sentence. The cost of a probability $q$ can be fractional, as in 0.415 bits. Bits here measure information. A literal binary code for an individual word still needs a whole number of digits.

### Cross-entropy as area

Fix $P=(1/2,1/4,1/4)$ over events A, B and C. Assign probability $q$ to A under $Q$ and split the remaining mass equally between B and C. Compare $q=0.5$ with $q=0.75$.

<div data-information="cost"></div>

Column $i$ has width $p_i$ and height $-\log_2q_i$. Its area is the contribution to mean loss. The dashed line marks the height for $Q=P$. Vary $q$ to track each area change.

1. **$q=0.5$.** The heights are 1, 2 and 2 bits. Total area gives entropy.

    $$
    \begin{aligned}
    H(P)&=\tfrac12\cdot 1+\tfrac14\cdot 2\\
        &\quad+\tfrac14\cdot 2=1.5.
    \end{aligned}
    $$

    A prefix code achieves this mean length for this distribution. Assign 0, 10 and 11 to A, B and C. Each codeword decodes uniquely and the mean length is 1.5 bits.

2. **$q=0.75$.** The prediction is $(3/4,1/8,1/8)$. A falls to about 0.415 bits. B and C rise to 3 bits each. Weighting by $P$ gives cross-entropy.

    $$
    \begin{aligned}
    H(P,Q)&=-\tfrac12\log_2\tfrac34\\
           &\quad+\tfrac14\cdot3+\tfrac14\cdot3\\
           &\approx1.70752.
    \end{aligned}
    $$

3. **Area difference.** A loses 0.29248 and B and C each gain 0.25. The net increase of about 0.20752 bits is the **KL divergence** $D(P\Vert Q)$.

Both models select A and have expected accuracy 50%. Cross-entropy also distinguishes how they allocate probability to the remaining events.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Fix the data distribution. What happens to expected cross-entropy if the forecast for A goes from 75% to 100%?</strong>
  <button type="button" data-why="A does become free, but there is still a one-half chance of drawing B or C.">It falls to zero</button>
  <button type="button" data-why="1.5 is the average cost of reporting the true probabilities. Assigning everything to A changes them.">It returns to 1.5 bits</button>
  <button type="button" data-correct="true" data-why="B and C can occur but receive probability zero. A positive chance of infinite cost makes the expectation infinite.">It becomes positive infinity</button>
  <output aria-live="polite"></output>
</div>

## Why can one column save money but the total never does? { #derive }

Start with the case in the chart. Combine the two small columns, keep bits as the unit and assume $0<q<1$. The cross-entropy is

$$
\begin{aligned}
&H(P,Q)\\
&=-\tfrac12\log_2 q\\
       &\quad-\tfrac12\log_2\tfrac{1-q}{2}\\
       &=\tfrac12-\tfrac12\log_2[q(1-q)].
\end{aligned}
$$

To make this number small, make $q(1-q)$ large. Completing the square gives

$$
q(1-q)=\tfrac14-(q-\tfrac12)^2.
$$

Only $q=1/2$ maximizes the product. Try **25%** and **75%**. The product, and hence the total cost, is identical. The words that gained and lost switch places.

### Any finite vocabulary

Let $p_i$ be the true probability of word $i$ and $q_i$ its forecast probability. The set $S$ of indices with $p_i>0$ is the **support** of $P$. When drawing from $P$, skip outcomes that never appear, including those where $p_i=q_i=0$.

$$
\begin{aligned}
H(P)&=-\sum_{i\in S}p_i\log p_i,\\
H(P,Q)&=-\sum_{i\in S}p_i\log q_i.
\end{aligned}
$$

Use the same base in both rows. Subtract term by term and rewrite the difference of logarithms as the logarithm of a ratio.

$$
\begin{aligned}
D(P\Vert Q)&=H(P,Q)-H(P)\\
            &=\sum_{i\in S}p_i\log\tfrac{p_i}{q_i}.
\end{aligned}
$$

If any word in $S$ gets zero forecast probability, the divergence is positive infinity. Otherwise we can prove a lower bound with natural logs. The curve $-\ln x$ bends upward and has tangent $1-x$ at $x=1$. Thus $-\ln x\ge 1-x$, with equality only at $x=1$. Set $x=q_i/p_i$ to obtain

$$
\begin{aligned}
D(P\Vert Q)
&=\sum_{i\in S}p_i(-\ln\tfrac{q_i}{p_i})\\
&\ge\sum_{i\in S}(p_i-q_i)\\
&=1-\sum_{i\in S}q_i\ge 0.
\end{aligned}
$$

Equality requires $q_i=p_i$ for every possible word, leaving no probability for anything else. Divide by $\ln 2$ to return to bits. For the origin of entropy see [Shannon’s 1948 paper, §6, Theorem 2](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf#page=11). Compare the divergence proof with [Stanford Math 233 notes, §5.1](https://theory.stanford.edu/~jvondrak/MATH233-2018/Math233-notes.pdf#page=11).

### What if we swap the two distributions?

Read $D(P\Vert Q)$ as “Draw from $P$. How much extra do we pay by scoring with $Q$ instead of $P$?” Swap the letters and you change who draws the words. The top bands show $P$ and $Q$. The graph below plots both divergences against the probability that $Q$ assigns to A.

<div data-information="direction"></div>

- Leave **Split the rest** on and choose **75%**. The solid purple line reads about 0.208 bits and the dashed teal line about 0.189. KL divergence is asymmetric.
- Choose **100%**. A draw from $P$ can produce C, which costs infinity under $Q$. In the other direction, $Q$ always draws A. $P$ charges 1 bit while $Q$ itself charges 0, giving an extra cost of just 1 bit.
- Choose **No C**. Now $Q$ gives all the remaining probability to B. The purple divergence is infinite everywhere, yet the teal curve reaches its minimum at **2/3**. Why did the minimum move away from 50%?

Let $S=\{A,B\}$ with $P(S)=3/4$. Restricting and normalizing $P$ gives $P_S=(2/3,1/3,0)$. On the support of $Q$, $p_i=P(S)(P_S)_i$, hence

$$
\begin{aligned}
D(Q\Vert P)
&=D(Q\Vert P_S)\\
&\quad-\log_2 P(S).
\end{aligned}
$$

The first term reaches its minimum of zero at $Q=P_S$. The second is fixed at about 0.415 bits. Even though this model never draws C, the missing probability changes the optimum through normalization.

### Training gives us just one answer. Where is P?

[Per-example cross-entropy](09.md) uses a one-hot target with zero entropy and loss $-\ln q_{\text{correct}}$. The population conditional distribution can still have positive entropy. Averaging over IID samples estimates expected log loss.

For language models, also average over contexts. Keep text, tokenization and log base fixed. Model entropy $H(Q)$ can be misleading. The deterministic $Q=(1,0,0)$ has zero entropy but infinite cross-entropy under the distribution above.

### Does a displayed zero always cost infinity?

Mathematically, softmax of finite scores gives strictly positive probabilities. Computers can round tiny numbers to zero. Suppose the scores are 0 and −1000 and the second word is correct. Computing $e^{-1000}$ first gives zero by underflow in common floating-point formats. Reorder the calculation to get the natural-log loss directly from the scores.

$$
\begin{aligned}
\ell&=\ln(1+e^{-1000})\\
    &\quad-(-1000)\approx1000.
\end{aligned}
$$

Even if the exponential term rounds to zero here, the result has the right magnitude. Explicitly removing a word from the allowed set, as in **No C**, really does make it impossible under that forecast.

## What can a student learn from a teacher’s second choice? { #research }

In knowledge distillation, a student model learns from the teacher’s full set of probabilities, called **soft targets**. This time $P$ represents the teacher’s opinion, which can differ from the true distribution. We will use a three-word example of our own to check [Equation (2) in §2 of Hinton, Vinyals and Dean](https://arxiv.org/pdf/1503.02531#page=3).

In the order A, B, C, give the teacher and student these scores before softmax, also called logits. Only the last two entries swap places.

$$
\begin{aligned}
v&=(\ln4,\ln2,0),\\
z&=(\ln4,0,\ln2).
\end{aligned}
$$

Choose **1** for temperature $T=1$. Purple bars represent the teacher and teal bars the student. The horizontal axis shows probability. All costs below are in nats.

<div data-information="teacher"></div>

Exponentiate the scores and divide by their sum. The teacher gives $(4,2,1)/7$, the student $(4,1,2)/7$. If the only label is A, both incur the same loss $\ln(7/4)$, which cannot tell us who favored B. Under the teacher’s distribution, A contributes zero to the divergence. The other two terms give

$$
\begin{aligned}
D(P\Vert Q)
&=\tfrac27\ln2+\tfrac17\ln\tfrac12\\
&=\tfrac17\ln2\approx0.0990.
\end{aligned}
$$

Select **Exact match** and raise temperature from **1** to **8**. The bars in each pair stay identical. KL stays at zero yet soft cross-entropy rises. The teacher itself is becoming less certain. **With fixed teacher targets, cross-entropy and KL differ by a constant.** If we also change the teacher’s temperature, we need to account for the change in its entropy when comparing cross-entropies.

<div class="ai-quiz" role="group" aria-label="Compare different teachers">
  <strong>In one run teacher and student both give (0.9, 0.1). In another both give (0.5, 0.5). Score each run under its own teacher. What stays fixed?</strong>
  <button type="button" data-correct="true" data-why="The student matches its teacher in each run. Every probability ratio is 1, with logarithm zero.">KL divergence</button>
  <button type="button" data-why="With a perfect match the cross-entropy equals the teacher’s entropy. The second teacher is harder to predict.">Soft cross-entropy</button>
  <button type="button" data-why="Both outcomes are equally likely in the second run. In the first we can put most of the mass on one outcome, lowering average surprise.">Teacher entropy</button>
  <output aria-live="polite"></output>
</div>

### How does the student learn to raise the score of B?

Return to **Swap B and C**. Both models divide their logits by the same positive temperature $T$ and apply softmax to give $P_T,Q_T$. Denote their components by $p_i,q_i$. For the student,

$$
\begin{aligned}
Z&=\sum_j e^{z_j/T},\\
\ln q_i&=z_i/T-\ln Z.
\end{aligned}
$$

Hold the teacher fixed and use $\sum_i p_i=1$. Substitute the second row into the natural-log cross-entropy $C$ and differentiate with respect to student logit $k$.

$$
\begin{aligned}
C&=\ln Z-\tfrac1T\sum_i p_i z_i,\\
\frac{\partial C}{\partial z_k}
&=\frac{e^{z_k/T}}{TZ}-\frac{p_k}{T}\\
&=\frac{q_k-p_k}{T}.
\end{aligned}
$$

At temperature 1, the gradient for B is $-1/7$. If we directly optimize the scores, gradient descent subtracts this negative value times the learning rate, raising the score of B. At very high temperatures, the probabilities converge. The formula also divides by $T$, so the gradient can get small.

Why show the gradient multiplied by $T^2$? Center each set of logits by subtracting its own mean, giving $\tilde v,\tilde z$ without changing probabilities. When temperature is large relative to logit magnitudes, $e^x\approx1+x$ applies to each scaled logit. The centered logits sum to zero, so the denominator is 3 to first order. This gives

$$
\begin{aligned}
q_k&\approx\tfrac13+\tfrac{\tilde z_k}{3T},\\
T^2\frac{\partial C}{\partial z_k}
&\approx\tfrac{\tilde z_k-\tilde v_k}{3}.
\end{aligned}
$$

This explains the scaling discussed in the paper’s §2 and Equation (4). When mixing hard labels and soft targets, multiplying soft loss by $T^2$ roughly preserves the balance of their gradients. For B the scaled value approaches $-\ln2/3\approx-0.2310$, yet it is only about −0.1429 at $T=1$. The compensation is approximate.

In [the paper’s MNIST digit experiment, §3](https://arxiv.org/pdf/1503.02531#page=4), the student had two hidden layers of 800 units each. It made 146 test errors without regularization and 74 with soft-target matching at $T=20$ as its only regularization. With just 30 units per hidden layer, the authors found temperatures of 2.5 to 4 worked better than higher or lower values. Check the temperature on data for the student size you actually use.

### Check the bill and the gradient in Python

The first line prints entropy, cross-entropy and the divergences in both directions. Each remaining line gives the temperature, the B gradient and its scaled value. The code nudges the B logit up and down, checking the derivative against the resulting change in loss.

```python
from math import exp, inf, isclose, log, log2

def ce(p, q, logarithm=log2):
    total = 0.0
    for a, b in zip(p, q):
        if a == 0:
            continue
        if b == 0:
            return inf
        total -= a * logarithm(b)
    return total

def kl(p, q):
    return ce(p, q) - ce(p, p)

p = [0.5, 0.25, 0.25]
q = [0.75, 0.125, 0.125]
print("bits", round(ce(p, p), 5), round(ce(p, q), 5),
      round(kl(p, q), 5), round(kl(q, p), 5))
r = [2/3, 1/3, 0]
assert kl(p, r) == inf
assert isclose(kl(r, p), -log2(0.75))
assert kl([1, 0, 0], p) == 1

def probs(scores, T):
    weights = [exp((s - max(scores)) / T) for s in scores]
    return [w / sum(weights) for w in weights]

h = 1e-5
for T in [1, 2, 8]:
    teacher = probs([log(4), log(2), 0], T)
    def loss(fish):
        student = probs([log(4), fish, log(2)], T)
        return ce(teacher, student, log)

    student = probs([log(4), 0, log(2)], T)
    g = (student[1] - teacher[1]) / T
    check = (loss(h) - loss(-h)) / (2*h)
    assert isclose(g, check, abs_tol=1e-9)
    print(T, round(g, 5), round(T*T*g, 5))
```

Try replacing `[log(4), fish, log(2)]` with `[log(4), log(2) + fish, 0]` and `[log(4), 0, log(2)]` with `[log(4), log(2), 0]`. Gradients should now be zero at all three temperatures. Or choose **Exact match** in the diagram and watch which still changes, the cross-entropy or the gradient.

**Another question**　[With one test, should you pick the most uncertain setting?](../TOPICS/acquire.md)
