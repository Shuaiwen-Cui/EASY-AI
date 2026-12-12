# What extra cost does cross-entropy measure?

Complete “The kitten chases the …” with one word. Two players both pick **Ball**. One gives it a 50% chance, the other 75%. If the answer is Ball, the second player gets a better score. What happens over a thousand rounds?

Take the three choices from [Lesson 30](30.md). This time we write them on four cards. Two say Ball, one says Fish and one says Light. Each round, draw one card uniformly at random, read the word, put the card back and shuffle. That gives us a known distribution $P$. Each player submits a forecast $Q$ whose three probabilities sum to 1.

**Even someone who knows exactly what is on the cards pays 1.5 bits per word on average when reporting the true probabilities.** To isolate the cost of getting the probabilities wrong, start with the score for one word.

## From one word to a thousand rounds { #intuition }

### How much does halving a probability cost?

Imagine a forecast made of 64 equally likely slots. Purple slots stand for the word that actually came up. Their share is the probability $q$ assigned to that word. On the right, probability $q$ runs horizontally and cost runs vertically. Press **Replay** and watch the purple region shrink to a single square.

<div data-information="surprise"></div>

To go from 64 squares to 8, take half, then half again, then half once more. Charge one bit for each halving and the total comes to three bits. Since $1/8=2^{-3}$, the negative base-2 logarithm counts the halvings.

$$
\ell(q)=-\log_2 q.
$$

- Choose **1/8**, then **1/64**. Getting from 8 squares to 1 takes another three halvings. Cost rises from 3 to 6.
- Choose **0**. This is a separate case that removes the last square. No finite number of halvings reaches zero. An event assigned zero probability costs $+\infty$ if it occurs.
- Return to **1/8** and choose **nat**. The natural logarithm gives $3\ln 2\approx2.079$. Every cost scales by the same positive factor. Probabilities and the order of the forecasts stay the same.

Why does this scoring rule work so well for sequences? By [conditional probability in Lesson 05](05.md), the joint probability of two words is the probability $a$ of the first times the conditional probability $b$ of the second given the first. The logarithm turns that product into a sum.

$$
\ell(ab)=\ell(a)+\ell(b).
$$

Adding up word costs therefore scores the whole sentence. The cost of a probability $q$ can be fractional, as in 0.415 bits. Bits here measure information. A literal binary code for an individual word still needs a whole number of digits.

### Both pick Ball. Which words get cheaper?

Fix the draw probabilities at $P=(1/2,1/4,1/4)$. The forecast gives $q$ to Ball and splits the rest equally between Fish and Light. Choose **50%**, then **75%**, and follow the three columns.

<div data-information="cost"></div>

Look at the **widths**. Ball occupies half the space, Fish and Light a quarter each. They represent how often each word occurs, so moving the slider leaves them fixed. Now look at **height**. The dashed line is the cost of that word under $P$, the solid purple line its cost under $Q$. Measure each column from its base to the relevant line. **Its area is the contribution to the average cost.**

1. **At 50%, the forecast matches the draw probabilities.** Ball costs 1 bit. Fish and Light cost 2 bits each. The average weighted by how often these words occur is the **entropy** of $P$.

    $$
    \begin{aligned}
    H(P)&=\tfrac12\cdot 1+\tfrac14\cdot 2\\
        &\quad+\tfrac14\cdot 2=1.5.
    \end{aligned}
    $$

    Here we can make a real code with exactly these lengths. Send `0` for Ball, `10` for Fish and `11` for Light. A first digit of 0 identifies Ball. A first digit of 1 tells the reader to check one more digit for Fish or Light. The average is 1.5 digits per round.

2. **At 75%, the forecast becomes $(3/4,1/8,1/8)$.** Ball drops to about 0.415 bits. Fish and Light each jump to 3. Weighting the costs by $P$ again gives the **cross-entropy**. The two distributions have different jobs. $P$ sets how often we pay. $Q$ sets how much we pay each time.

    $$
    \begin{aligned}
    H(P,Q)&=-\tfrac12\log_2\tfrac34\\
           &\quad+\tfrac14\cdot3+\tfrac14\cdot3\\
           &\approx1.70752.
    \end{aligned}
    $$

3. **Subtract the two bills.** The teal area for Ball saves 0.29248 bits. The orange areas for Fish and Light add 0.25 each. The net increase of **0.20752 bits per word** measures the cost of getting the probabilities wrong. This is the **KL divergence** $D(P\Vert Q)$.

If both players report only their top choice, each has 50% expected accuracy. Cross-entropy also detects who reserved appropriate probabilities for the other possible answers. Over a thousand rounds the second player pays about 208 extra bits in expectation. A run of Ball cards can make a short game look quite different.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Keep the cards the same. What happens to expected cross-entropy if the forecast for Ball goes from 75% to 100%?</strong>
  <button type="button" data-why="Ball does become free, but there is still a one-half chance of drawing Fish or Light.">It falls to zero</button>
  <button type="button" data-why="1.5 is the average cost of reporting the true probabilities. Assigning everything to Ball changes them.">It returns to 1.5 bits</button>
  <button type="button" data-correct="true" data-why="Fish and Light can occur but receive probability zero. A positive chance of infinite cost makes the expectation infinite.">It becomes positive infinity</button>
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

Read $D(P\Vert Q)$ as “Draw from $P$. How much extra do we pay by scoring with $Q$ instead of $P$?” Swap the letters and you change who draws the words. The top bands show $P$ and $Q$. The graph below plots both divergences against the probability that $Q$ assigns to Ball.

<div data-information="direction"></div>

- Leave **Split the rest** on and choose **75%**. The solid purple line reads about 0.208 bits and the dashed teal line about 0.189. KL divergence is asymmetric.
- Choose **100%**. A draw from $P$ can produce Light, which costs infinity under $Q$. In the other direction, $Q$ always draws Ball. $P$ charges 1 bit while $Q$ itself charges 0, giving an extra cost of just 1 bit.
- Choose **No Light**. Now $Q$ gives all the remaining probability to Fish. The purple divergence is infinite everywhere, yet the teal curve reaches its minimum at **2/3**. Why did the minimum move away from 50%?

A draw from $Q$ can now produce only Ball or Fish. Call that set $A$. Originally $P(A)=3/4$. Keep only cards in $A$ and we have two Ball cards and one Fish. Renormalizing gives $P_A=(2/3,1/3,0)$. On every word that $Q$ can draw, $p_i=P(A)(P_A)_i$. Hence

$$
\begin{aligned}
D(Q\Vert P)
&=D(Q\Vert P_A)\\
&\quad-\log_2 P(A).
\end{aligned}
$$

The first term reaches its minimum of zero at $Q=P_A$. The second is fixed at about 0.415 bits. Even though this model never draws Light, the missing probability changes the optimum through normalization.

### Training gives us just one answer. Where is $P$?

In [Lesson 09](09.md), a single example assigns 1 to the correct word and 0 to all others. This label distribution has entropy zero and its cross-entropy is just $-\ln q_{\text{correct}}$. The same prompt can yield different words in different rounds. Averaging losses across many rounds estimates the expectation above. **Drawing one Ball card does not tell us that every card says Ball.**

Real text rarely gives us thousands of independent draws for exactly the same context. Reported loss also averages across contexts. Keep the evaluation text, tokenization and units fixed when comparing models. Substituting the model’s own entropy $H(Q)$ can be especially misleading. Always picking Ball gives zero model entropy and infinite expected cross-entropy in our game.

### Does a displayed zero always cost infinity?

Mathematically, softmax of finite scores gives strictly positive probabilities. Computers can round tiny numbers to zero. Suppose the scores are 0 and −1000 and the second word is correct. Computing $e^{-1000}$ first gives zero by underflow in common floating-point formats. Reorder the calculation to get the natural-log loss directly from the scores.

$$
\begin{aligned}
\ell&=\ln(1+e^{-1000})\\
    &\quad-(-1000)\approx1000.
\end{aligned}
$$

Even if the exponential term rounds to zero here, the result has the right magnitude. Explicitly removing a word from the allowed set, as in **No Light**, really does make it impossible under that forecast.

## What can a student learn from a teacher’s second choice? { #research }

In knowledge distillation, a student model learns from the teacher’s full set of probabilities, called **soft targets**. This time $P$ represents the teacher’s opinion, which can differ from the true distribution. We will use a three-word example of our own to check [Equation (2) in §2 of Hinton, Vinyals and Dean](https://arxiv.org/pdf/1503.02531#page=3).

In the order Ball, Fish, Light, give the teacher and student these scores before softmax, also called logits. Only the last two entries swap places.

$$
\begin{aligned}
v&=(\ln4,\ln2,0),\\
z&=(\ln4,0,\ln2).
\end{aligned}
$$

Choose **1** for temperature $T=1$. Purple bars represent the teacher and teal bars the student. The horizontal axis shows probability. All costs below are in nats.

<div data-information="teacher"></div>

Exponentiate the scores and divide by their sum. The teacher gives $(4,2,1)/7$, the student $(4,1,2)/7$. If the only label is Ball, both incur the same loss $\ln(7/4)$, which cannot tell us who favored Fish. Under the teacher’s distribution, Ball contributes zero to the divergence. The other two terms give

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

### How does the student learn to raise the score of Fish?

Return to **Swap Fish and Light**. Both models divide their logits by the same positive temperature $T$ and apply softmax to give $P_T,Q_T$. Denote their components by $p_i,q_i$. For the student,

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

At temperature 1, the gradient for Fish is $-1/7$. If we directly optimize the scores, gradient descent subtracts this negative value times the learning rate, raising the score of Fish. At very high temperatures, the probabilities converge. The formula also divides by $T$, so the gradient can get small.

Why show the gradient multiplied by $T^2$? Center each set of logits by subtracting its own mean, giving $\tilde v,\tilde z$ without changing probabilities. When temperature is large relative to logit magnitudes, $e^x\approx1+x$ applies to each scaled logit. The centered logits sum to zero, so the denominator is 3 to first order. This gives

$$
\begin{aligned}
q_k&\approx\tfrac13+\tfrac{\tilde z_k}{3T},\\
T^2\frac{\partial C}{\partial z_k}
&\approx\tfrac{\tilde z_k-\tilde v_k}{3}.
\end{aligned}
$$

This explains the scaling discussed in the paper’s §2 and Equation (4). When mixing hard labels and soft targets, multiplying soft loss by $T^2$ roughly preserves the balance of their gradients. For Fish the scaled value approaches $-\ln2/3\approx-0.2310$, yet it is only about −0.1429 at $T=1$. The compensation is approximate.

In [the paper’s MNIST digit experiment, §3](https://arxiv.org/pdf/1503.02531#page=4), the student had two hidden layers of 800 units each. It made 146 test errors without regularization and 74 with soft-target matching at $T=20$ as its only regularization. With just 30 units per hidden layer, the authors found temperatures of 2.5 to 4 worked better than higher or lower values. Check the temperature on data for the student size you actually use.

### Check the bill and the gradient in Python

The first line prints entropy, cross-entropy and the divergences in both directions. Each remaining line gives the temperature, the Fish gradient and its scaled value. The code nudges the Fish logit up and down, checking the derivative against the resulting change in loss.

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
