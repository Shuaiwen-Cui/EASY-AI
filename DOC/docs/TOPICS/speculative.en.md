# Can a wrong draft still give the target distribution?

Ask a typing assistant to continue the same prompt with one letter, A, B or C. The large model chooses A with probability 40%. The small model chooses it with probability 60%. **Both rank A first. Can the small model take over?**

In [lesson 30](../BASICS/30.md) we drew tokens according to their probabilities. Here we want every string to be just as likely as when sampling from the large model alone. **Speculative decoding** lets a faster model draft several tokens. The target model checks multiple positions in one pass. Whether this saves time depends on how much of the draft survives and what the work costs.

## If A ranks first, why reject it? { #intuition }

Picture probability as ten boxes. **Each box represents a 10% chance.** Together they give one draw of one letter. The top row shows the draft distribution $q$. The solid outlines below show the target distribution $p$. Both models use the same vocabulary, in A, B, C order.

<div data-speculative="mass">The draft has 6, 2, 2 boxes. The target needs 4, 3, 3. Keep 4, 2, 2 and give one of the two rejected boxes to B and one to C. Drawing from the target again on rejection would put A at 48%.</div>

Press **Reset** and step through with **+**. Leave both settings as they are.

1. **Step 1. Find the excess.** A has two boxes too many. B and C each lack one. Copying the draft whenever the top choices agree would give too many A's.
2. **Step 2. Keep the overlap.** Given a proposal of A, four of its six boxes can stay. Use an independent draw to accept it with probability $4/6$. Always accept a proposed B or C. That keeps $4+2+2=8$ boxes, an **overall acceptance rate of 80%**.
3. **Steps 3 and 4. Fill the gaps.** Given a rejection, B and C split the redraw equally. B has a 50% chance. The **+10%** below B counts all attempts. In 100 attempts, expect 20 rejections and 10 redraws yielding B. B gets 20% directly plus $20\%\times1/2=10\%$ from redraws, exactly the 30% it needs.

**Stay on the last step and test two plausible shortcuts.**

- Choose **Redraw p**. Keep the same eight boxes, then draw from the original target on rejection. A gets an extra $20\%\times40\%=8\%$. The result is 48%, 26%, 26%.
- Choose **Keep A**. Accept any proposal of the target's favorite and redraw the rest from $p$. A already has 60% before redraws. It ends up at $60\%+40\%\times40\%=76\%$. Always choosing the top token would be a different generation task.

<div class="ai-quiz" role="group" aria-label="Distinguish acceptance from the redraw distribution">
  <strong>Choose 6·3·1 and Fill gaps. Given that A was rejected, how likely is the next draw to be C?</strong>
  <button type="button" data-why="20% is the chance of a rejection. You already know one occurred.">20%</button>
  <button type="button" data-why="An equal split works when B and C each lack one box. B already has three here.">50%</button>
  <button type="button" data-correct="true" data-why="Keep 4, 3, 1 boxes. Both gaps belong to C. Overall acceptance stays at 80% while the redraw changes.">100%</button>
  <output aria-live="polite"></output>
</div>

### Why do the pieces always fit?

Fix a prefix and track one letter $x$. If the draft proposed it, then $q>0$. Its acceptance probability $a$ is the target share divided by the draft share, capped at 1. Multiply by its proposal probability to get the share $K$ that passes directly. We omit $x$ for brevity.

$$
\begin{aligned}
a&=\min(1,p/q),\\
K&=qa=\min(p,q),\\
d&=p-K.
\end{aligned}
$$

The gap $d$ is the positive part of $p-q$. For a letter the draft can never propose, set $K=0$ directly. Its entire target share is missing. Summing $K$ across the vocabulary gives the acceptance rate $\alpha$. Since the target sums to 1, **the gaps sum to the rejection probability** $1-\alpha$. Rejection is possible only when $\alpha<1$. On rejection, draw in proportion to the gaps. This is **residual resampling**. Call the redraw distribution $r$ and the final output $Y$.

$$
\begin{aligned}
r(x)&=\frac{d(x)}{1-\alpha},\\
P(Y=x)&=K+(1-\alpha)r(x)\\
&=K+d\\
&=p(x).
\end{aligned}
$$

Could we keep even more? What passes through directly cannot exceed either the supply from the draft or the demand from the target. This rule reaches the smaller of the two for every letter. Compare the [proof in Leviathan et al., Appendix A.1](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=11).

**Try the extremes.** With **Fill gaps** and **10·0·0**, the draft never proposes B or C. We never evaluate $p/q$ for them. Both can still appear on a redraw. With **4·3·3**, everything passes. We never need the zero denominator in $r$.

## If the second token fails, can we use the third? { #derive }

Let the probabilities change with the prefix. A is the initial favorite. After A the favorite is B, after B it is C, and after C it is A again. The favorite has six boxes in the draft and four in the target. Each other letter has two in the draft and three in the target.

The figure replays fixed draws. Read each draw from 0 to 1, left to right. Actual sampling uses independent uniform draws. One replay only shows one possible draft.

<div data-speculative="block">The small model drafts ABC in order. The target scores the empty prefix, A, AB and ABC in parallel. Accept A, reject B, redraw C from A and C, and emit AC this round. If all three pass, draw one extra token.</div>

**Reset and step through** [Algorithm 1 in the original paper](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=3) with a draft of length 3.

- **Steps 1–3. Draft in order.** The draws are 0.15, 0.55 and 0.85. After A, the three draft intervals have widths 0.2, 0.6 and 0.2. The second draw, 0.55, lands in the middle interval, giving B. The reader has seen none of ABC yet.
- **Step 4. Score four rows at once.** The draft is now known. A [causal mask](../BASICS/decoder.md) lets the target score what comes after each prefix in parallel. Check B against the row for A. The position predicting B cannot see B itself. The final row predicts what could follow ABC.
- **Steps 5 and 6. Check from left to right.** Each proposal happens to be the current favorite, so each threshold is $4/6$. The first draw $1/4$ passes. The second draw $3/4$ fails. Even if the third check would pass, we cannot skip over B and accept C.
- **Step 7. Replace B and end the round.** Given A, the target has 3, 4, 3 boxes and the draft has 2, 6, 2. The gaps are 1, 0, 1. The final draw $3/4$ picks C, so we emit **AC**.

**That C looks just like the third draft token. Can we reuse the calculation?** The crossed-out AB row gives C a 40% chance next. The actual prefix is AC, where C has only a 30% chance next. When continuing, reuse only [KV cache](kvcache.md) entries consistent with the actual prefix.

At the end, change the final draw to **1/4**. The result becomes **AA**. Keep that draw and choose **None** for the check drawing $3/4$. All three checks now use $1/4$. Row 4 is finally valid, so draw A directly from the target, giving **ABCA**. After a full match the bonus draw uses a fresh, complete distribution.

### Does a variable round length change string probabilities?

Suppose we just wrote A. The second position gets C directly with probability 20%, or by rejecting B and redrawing C with probability 10%. Both paths produce AC. Only the latter ends the round here. Either way, the next token must be generated given AC.

The draft is sampled in order. Earlier checks depend only on earlier proposals and check draws, without peeking ahead. When we reach a position, the next unchecked proposal still follows $q$ for the current prefix. We can apply the first proof one position at a time, including after starting a fresh round. The probability of reading ACC is therefore

$$
\begin{aligned}
P(AC)&=0.4\times0.3,\\
P(ACC)&=0.12\times0.3\\
&=0.036.
\end{aligned}
$$

**Equal distributions do not guarantee identical text with the same seed.** The two procedures can consume random numbers in different orders and amounts. Verification must use the actual sampling distributions, including any temperature or truncation adjustments.

Find three operations in [Transformers v4.46.3, `_speculative_sampling`](https://github.com/huggingface/transformers/blob/v4.46.3/src/transformers/generation/utils.py#L4025-L4074). `probability_ratio` sets the threshold, `cumsum` counts consecutive passes up to the first failure, and `clamp` sets negative gaps to zero. If a fully accepted draft reaches an end token or the length limit, the implementation skips the bonus draw. Our calculations assume room to continue.

<div class="ai-quiz" role="group" aria-label="Count tokens emitted in one round">
  <strong>Let check 3 draw 3/4 and set the final draw to 1/4. What does this round emit?</strong>
  <button type="button" data-why="AB passed. We still need one replacement where C failed.">AB</button>
  <button type="button" data-correct="true" data-why="After AB, A and B each lack a box. The draw 1/4 lands in the first half, so append A and stop.">ABA</button>
  <button type="button" data-why="C failed. We can only use row 4 if all of ABC passed.">ABCA</button>
  <output aria-live="polite"></output>
</div>

## Why can a longer draft slow things down? { #research }

Two numbers matter. In the first figure, the **chance of acceptance given a proposal of A** was $2/3$. The **overall acceptance rate before drawing a proposal** was $0.8$. The second figure happened to propose ABC. To predict speed over many rounds, we need all possible drafts.

Let $k$ be the draft length, denoted by $\gamma$ in the paper. Write $L$ for the number of tokens emitted in a round. Even if the first proposal fails, we draw a replacement, so $L\ge1$. To emit at least two tokens, the first check must pass. For at least three, both first checks must pass. Here a different prefix only permutes the columns, so overall acceptance stays at $\alpha=0.8$.

<div data-speculative="cost">For a draft of length 3, the chances of emitting at least 1, 2, 3 and 4 tokens are 1, 0.8, 0.64 and 0.512. The mean is 2.952. Drafting costs 0.2 per token and verification costs 1, giving 1.6 in total and about 1.85 times the usual speed.</div>

Drag to **k = 3**. The top bars give “at least” probabilities with rounded labels. A round emitting 3 tokens contributes once to each of the first three bars. Adding the probabilities therefore recovers the mean output per round.

$$
\begin{aligned}
E[L]&=\sum_{i=0}^k\alpha^i,\\
E[L]_{k=3}&=1+0.8+0.64\\
&\quad+0.512=2.952.
\end{aligned}
$$

The sum also works at $\alpha=1$. Taking powers assumes that **given we reached a check, its pass rate is still** $\alpha$. Suppose 8 of 10 rounds pass the first check and only 4 of those 8 pass the second. Bar 3 then measures $0.8\times(4/8)=0.4$ instead of 0.64. With observed data we can simply add the measured bar heights.

### Which time bar is shorter for the same output?

One ordinary target step costs 1 time unit. Drafting costs $c$ per token and parallel verification costs $V$ per round. These times do not overlap. Start with the [simplifying assumptions of Theorem 3.8](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=4). Take $V=1$ and ignore other overheads. The figure adds an alternative $V=1+0.2k$ for comparison. Each division of the horizontal bars represents one time unit.

$$
\begin{aligned}
T&=kc+V,\\
S&=\frac{E[L]}{T}.
\end{aligned}
$$

The upper bar times ordinary decoding for the same mean output. The lower bar times one speculative round. Over a long generation, speculation pays off when the speed factor $S$ exceeds 1.

- **Keep the defaults.** At $k=3$, $2.952/1.6=1.845$. Going from 4 proposals to 5 adds $0.8^5=0.32768$ tokens on average for an extra 0.2 time units. This addition delivers about 1.64 tokens per unit, below the previous rate of 1.87. Overall speed falls to about 1.84 times baseline.
- **Keep length 5, choose $c=0.5$ and the costlier verification.** The draft costs 2.5 and verification costs 2. Mean output stays at 3.68928, but speed drops to about 0.82 times baseline. Even an early rejection comes after paying for the entire draft and parallel check.

### If one draft token just breaks even, will a second help?

In the figure, each extra draft token adds a fixed time $h$ to the **whole round**. With constant verification time, $h=c$. The other setting gives $h=c+0.2$. The first proposal adds $\alpha$ tokens on average, saving that many units of ordinary decoding time. It pays off only if $\alpha>h$. Later proposals add $\alpha^2$, $\alpha^3$ and so on, each at most as much as the first. If the first cannot speed up decoding, a longer draft cannot beat ordinary decoding either. Compare the fixed verification case in [Corollary 3.9 of the original paper](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=4).

Try $\alpha=0.4$, $c=0.2$ and $V=1+0.2k$. Now $h=0.4$. Going from 0 to 1 proposal raises both output and time from 1 to 1.4. **Both lengths tie for best speed.** The second proposal adds just 0.16 tokens for another 0.4 units of time. Speed falls to $1.56/1.8\approx0.87$ times baseline.

<div class="ai-quiz" role="group" aria-label="Distinguish acceptance from speed">
  <strong>Draft 3 tokens at 0.5 time units each and verify for 1. At an overall acceptance rate of 0.4, what is the approximate speed relative to baseline?</strong>
  <button type="button" data-why="0.4 is the chance of passing the next check. Even a first-position failure emits one token.">0.40×</button>
  <button type="button" data-correct="true" data-why="Mean output is 1 + 0.4 + 0.16 + 0.064 = 1.624. Time is 3 × 0.5 + 1 = 2.5. The ratio is about 0.65.">0.65×</button>
  <button type="button" data-why="This is the mean output per round. You still have to pay for three draft tokens.">1.62×</button>
  <output aria-live="polite"></output>
</div>

### Check all 27 beginnings with fractions

This Python example uses only the standard library. `cycle` lists possible outputs and probabilities for one round. It continues after a match, replaces one token and stops after a rejection, and draws a bonus when the draft runs out. It omits unused proposals because their possible continuations sum to probability 1 given the current prefix. This shortcut preserves the probability calculation but skips work a real decoder would do.

`finish` starts a fresh round if we have fewer than three letters. It reads only the first three if we have more. Finally, it checks all $3^3=27$ beginnings against products of target conditional probabilities.

```python
from fractions import Fraction as F
from itertools import product

letters = "ABC"

def row(s, draft=False):
    top = letters[(letters.index(s[-1]) + 1) % 3] if s else "A"
    hi, lo = (6, 2) if draft else (4, 3)
    return {x: F(hi if x == top else lo, 10) for x in letters}

def cycle(s, k):
    p, q = row(s), row(s, True)
    if k == 0:
        for x in letters:
            yield s + x, p[x]
        return
    gap = {z: max(p[z] - q[z], 0) for z in letters}
    for x in letters:
        if not q[x]:
            continue
        a = min(1, p[x] / q[x])
        for text, w in cycle(s + x, k - 1):
            yield text, q[x] * a * w
        if a < 1:
            for z in letters:
                if gap[z]:
                    r = gap[z] / sum(gap.values())
                    yield s + z, q[x] * (1 - a) * r

first = dict.fromkeys(letters, F(0))
length = dict.fromkeys(range(1, 5), F(0))
for s, w in cycle("", 3):
    first[s[0]] += w
    length[len(s)] += w
print("first", *first.values())
print("length", *length.values())
mean = sum(n * w for n, w in length.items())
print("mean", float(mean), "speed", float(mean / F(8, 5)))
assert first == row("") and sum(length.values()) == 1

joint = {"".join(t): F(0) for t in product(letters, repeat=3)}

def finish(s, w):
    if len(s) >= 3:
        joint[s[:3]] += w
        return
    for text, v in cycle(s, 3):
        finish(text, w * v)

finish("", F(1))
for s, w in joint.items():
    expected = F(1)
    for i, x in enumerate(s):
        expected *= row(s[:i])[x]
    assert w == expected
print("strings", len(joint), "ABC", joint["ABC"], "ACC", joint["ACC"])
```

Read the `length` line. These are the chances of emitting **exactly** 1, 2, 3 or 4 tokens in one round. The first three add to $61/125$. The remaining $64/125=0.512$ matches bar 4. The last line should give $9/250$ for `ACC`.

**Change one line at a time.** Replace `(6, 2)` with `(10, 0)`. Mean output drops to 1.624, yet all 27 strings still pass. Undo that edit, then replace the gap calculation with `gap = p`. Now the first A has probability $12/25$ and the `first` assertion fails. Choose **Redraw p** in the first figure to find the same 48%.

### How can we tell predictions from measurements?

1. **Check a theoretical value.** Choose $\alpha=0.8$, $c=0$ and $V=1$. Compare $k=2$ and $5$ with the speed column in [Table 1 of the original paper](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=5). The factors are 2.44 and 3.69. Drafting time is set to zero here.
2. **Find a measured counterexample.** In [Table 2](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=6), look at English-to-German translation with a T5-XXL target, one TPU v4, batch size 1 and temperature 1. A T5-base draft gives acceptance 0.68 and a speedup of 2.4×. T5-large raises acceptance to 0.71 with a speedup of only 1.4×. Draft length also changes from 5 to 3. These rows cannot isolate the effect of model size.
3. **Replace a draft chain with a tree.** [Figure 7 of EAGLE-2](https://arxiv.org/pdf/2406.16858#page=5) explores several continuations. Suppose two paths have parent and child scores $(0.2,0.9)$ and $(0.8,0.5)$. Looking only at the final step favors 0.9. Multiplying along the path gives 0.18 versus 0.40. A promising child helps little if its parent is hard to reach. These scores guide exploration. They cannot replace $p/q$ in our verification rule.

Open [EAGLE-2 Table 3](https://arxiv.org/pdf/2406.16858#page=8). Fix Vicuna 7B, temperature 0 and MT-bench. Keep reranking on. Compare `w/o value` with the full method. Mean acceptance length rises from 4.39 to 4.98, and the speed factor rises from 3.21 to 3.62. Calculate $3.62/3.21-1$ for a relative improvement of about $12.8\%$. Now turn reranking off. Do `w/o both` and `w/o reranking` give the same relative increase?

Without reranking the baseline is now 2.81×. The ratio $3.48/2.81-1$ gives about $23.8\%$. The comparison starts from a different configuration. The 12.8% gain depends on what else is enabled.

This checks the table arithmetic. To measure latency again, fix the models, hardware, batch size, generation limit and prompts. Record drafting, verification and other overheads separately. Divide total emitted tokens by total time. This page runs no real models. **Matching the target distribution and saving time on a given machine require separate checks.**

[Review sampling](../BASICS/30.md) · [Trace cached values](kvcache.md) · [Compare continuous batching](../BASICS/35.md)
