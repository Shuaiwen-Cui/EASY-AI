# Why can two tokens move together without changing their attention score?

Compare “cats chase balls” with “balls chase cats.” The words match, yet the chase runs in reverse. When attention compares two vectors, how can it tell how far apart they are and which one came first?

You can try **rotary position embeddings (RoPE)** with two clock hands. Content sets each hand’s starting direction. Position adds a turn. Now compare the angle between the hands.

## Move both hands by one step { #intuition }

Call the token asking the question the query Q and a candidate it can match the key K. Draw each as a hand of length one pointing right. Every step forward in position adds a 45° counterclockwise turn.

<div data-rope="turn">With the key at 0 and the query at 2, the hands are 90° apart and their dot product is 0. Move them to 3 and 5 and it stays 0. Start the key pointing up and the hands coincide, giving 1.</div>

Press **Reset** and jump from 0 to 4 along the bottom. Both hands on the left reverse direction. Nothing changes on the right. Imagine turning the entire page until Q points right. The shadow that K casts on the horizontal axis is the [dot product](../FOUNDATIONS/index.md) of these two unit vectors.

Change just one thing. Set **Initial K direction** to 90°. K starts two steps ahead in angle, exactly compensating for being two steps behind in position. The dot product rises from 0 to 1. **The same gap can give different scores** because content matters too.

<div class="ai-quiz" role="group" aria-label="Combine position with content">
  <strong>Q starts right and K starts up. With Q at 5 and K at 1, what is their dot product after rotation?</strong>
  <button type="button" data-why="Counting only the gap gives 4 × 45° = 180°. The key also starts 90° ahead.">−1</button>
  <button type="button" data-correct="true" data-why="Q reaches 225° and K reaches 135°. They are perpendicular. Try gap 4 and key position 1.">0</button>
  <button type="button" data-why="K starts 90° ahead. That compensates for two steps. Here the gap is four.">1</button>
  <output aria-live="polite"></output>
</div>

### Does an unchanged dot product guarantee an unchanged weight?

Add four to every position index. Keep the content, candidate set, mask and angular rates fixed. All pairwise dot products stay the same, so the normalized weights stay the same too.

Actually **adding text** at the start can introduce new competitors. Even if the original scores stay at 0 and 0, another 0 makes [softmax](../LLM/index.md) turn two weights of $1/2$ into three weights of $1/3$. In deeper layers the content vectors themselves may have changed after reading the new text.

## Where did the absolute positions go? { #derive }

Write the original content as column vectors $q,k$. The query sits at $m$ and the key at $n$. Every step rotates by $\omega$ radians. A counterclockwise rotation by $a$ radians has matrix

$$
R(a)=
\begin{pmatrix}
\cos a&-\sin a\\
\sin a&\cos a
\end{pmatrix}.
$$

The columns show where unit arrows pointing right and up will land. Rotation preserves length. Transposing the matrix undoes the turn, and two consecutive turns add their angles. So

$$
\begin{aligned}
Q&=R(m\omega)q,\\
K&=R(n\omega)k,\\
Q^\top K
&=q^\top R(m\omega)^\top R(n\omega)k\\
&=q^\top R((n-m)\omega)k.
\end{aligned}
$$

Adding the same number to $m$ and $n$ preserves the difference. Watch the order in the last line. Our figure measures the backward gap as $g=m-n$, so undoing Q’s turn leaves a rotation of **$-g\omega$** on K. If K starts ahead of Q by $\alpha$, the unit vectors give $\cos(\alpha-g\omega)$.

There is a subtle point about direction. Let $\alpha=90°$ and $\omega=45°$. Changing $g$ from 1 to $-1$ changes the dot product from $\sqrt{2}/2$ to $-\sqrt{2}/2$. When both hands start in the same direction, the symmetry of cosine gives equal scores for those two gaps. A causal model also [masks future keys](../BASICS/decoder.md). Computing a score and deciding which keys are visible are separate steps.

### Can a distant position look just like the start?

A single pair turning 90° per step comes back after four steps. Try splitting four-dimensional $q=k=(1,0,1,0)^\top$ into two pairs, each with its own rate. Each contributes a dot product. Add them and divide by the square root of the head dimension, $\sqrt{4}=2$. The figure shows the scaled score before softmax.

$$
S(g)=\frac{\cos(g\omega_1)+\cos(g\omega_2)}{2}.
$$

<div data-rope="bands">At 90° per step both pairs reset at gap 4. Reduce the second rate to 22.5° per step. The score at gap 4 drops to 0.5 and reaches 1 again at gap 16.</div>

Hold the gap at 4 and try all three settings.

- **Same rate**. Both pairs complete a full turn. Each contributes 1, exactly as at gap 0.
- **Fast + slow**. The fast hand makes a full turn, the slow one a quarter turn. The score is $(1+0)/2=0.5$. It falls to 0 at gap 8 and returns to 1 at gap 16. Adding a rate can delay a repeat. Scores still rise and fall.
- **Paper rates**. [RoFormer, equations (15) and (16)](https://arxiv.org/pdf/2104.09864#page=5) give the paired rotation and relative position identity. With zero-based indexing, $\omega_i=10000^{-2i/d}$. For $d=4$ this gives 1 and 0.01 **radians** per step. The match at 16 disappears. It came from the deliberately chosen rates in the preceding example.

<div class="ai-quiz" role="group" aria-label="Angles and dimension">
  <strong>Try Fast + slow at gap 8. The fast hand makes two turns, the slow one half a turn. What is the score of this four-dimensional head?</strong>
  <button type="button" data-why="That is the slow pair alone. The fast hand completes whole turns and contributes +1.">−1</button>
  <button type="button" data-why="Half a turn reverses direction, giving −1. A quarter turn gives 0.">0.5</button>
  <button type="button" data-correct="true" data-why="The pairs contribute +1 and −1, which cancel. A score of zero can still give a positive attention weight.">0</button>
  <output aria-live="polite"></output>
</div>

## What does a fourfold extension cost? { #research }

Suppose the old gaps ranged from 0 to 8. Now we need 0 to 32. Keep the fast and slow hands. Divide each new position by four before rotating and all angles fit the old range. Equivalently, slow both hands by a factor of four. What happens to the distinction between neighboring positions?

<div data-rope="extend">At the original rates, gaps 16 and 32 score just like 0. Dividing both rates by four gives about 0.9595 at gap 1. Dividing only the slower rate by four gives about 0.9619 at gap 4.</div>

Look at the rings on the right. We keep content identical everywhere and mark **the highest scores away from zero**. Which positions are hardest to distinguish from the start using position alone?

| Rates | Score at 1 | Closest matches to 0 |
| --- | ---: | --- |
| Original | 0.4619 | 16, 32 |
| Both ÷ 4 | 0.9595 | 1 |
| Slow only ÷ 4 | 0.4976 | 4 |

The third row gives a surprise. Keeping the fast rate restores much of the distinction at gap 1. But that hand resets every four steps. By then the slow hand has gone just $4\pi/32=\pi/8$. We have moved the closest match from 1 to 4. A four-number example reveals a tradeoff. Ranking extension methods on real models takes more evidence.

[Position Interpolation](https://arxiv.org/pdf/2306.15595#page=3) scales positions by a ratio of window **lengths**. For a readable plot we applied the ratio to the maximum gap. [YaRN, Definition 1](https://arxiv.org/pdf/2309.00071#page=5) considers how many turns each frequency makes in the original window. Slow bands get interpolated, fast ones retain their rates and a smooth transition connects them. Our two extremes omit the transition and the attention temperature adjustment.

### Find the success criterion before reading a table

[Table 4 of Position Interpolation](https://arxiv.org/pdf/2306.15595#page=9) tests retrieval of a random five-digit number hidden in a long document. Look at 7B, target length 8192, after 200 fine-tuning steps. Direct fine-tuning reaches an effective length of 1792 and position interpolation reaches 8192.

The authors tested 32 uniformly spaced distances with ten trials each. To report a distance, they required **at least 20% success there and at every shorter tested distance**. Try applying their rule.

<div class="ai-quiz" role="group" aria-label="Read the effective length">
  <strong>Suppose we test only distances 256, 512, 768 and 1024, with ten trials each. We get 9, 2, 1 and 8 correct. What is the effective length?</strong>
  <button type="button" data-correct="true" data-why="The first two distances each have at least two successes. The third has just one, so the uninterrupted run ends at 512.">512</button>
  <button type="button" data-why="768 is the first distance that fails. One success in ten falls below 20%.">768</button>
  <button type="button" data-why="Eight successes at the end cannot make up for a failed distance along the way.">1024</button>
  <output aria-live="polite"></output>
</div>

After reading 8192, ask how well the model predicts the next token in long texts. In [Table 3 of the same paper](https://arxiv.org/pdf/2306.15595#page=8), lower PG19 perplexity is better. Under the same 7B and 8192 settings, position interpolation gives 16.10, 7.12 and 6.95 after 0, 200 and 1000 steps. Finding a number, predicting a whole text and reasoning over scattered clues are three distinct tasks.

### Check the peaks with a loop

This example uses only the Python standard library. The first half checks the sign with vectors of unequal lengths. The second tries every gap and keeps all ties for the top score.

```python
from math import cos, sin, pi, isclose

def rot(v, angle):
    x, y = v
    c, s = cos(angle), sin(angle)
    return (c*x - s*y, s*x + c*y)

def dot(u, v):
    return sum(x*y for x, y in zip(u, v))

q, k = (2, 1), (1, -1)
w = pi/4
for n in range(10):
    m = n + 2
    direct = dot(rot(q, m*w), rot(k, n*w))
    relative = dot(q, rot(k, (n-m)*w))
    assert isclose(direct, relative) and isclose(direct, -3)

def score(g, rates):
    return sum(cos(g*w) for w in rates)/2

def report(rates):
    values = [score(g, rates) for g in range(33)]
    high = max(values[1:])
    ties = [g for g in range(1, 33) if abs(values[g]-high) < 1e-12]
    print(f"{values[1]:.4f}", ties, f"{high:.4f}")

for rates in [(pi/2, pi/8), (pi/8, pi/32), (pi/2, pi/32)]:
    report(rates)
```

The first column gives $S(1)$, the second lists the best nonzero gaps and the last shows their score. Check for `[16, 32]`, `[1]` and `[4]`. Then change the final slow rate from `pi/32` to `pi/16`. Predict the maximum before running again. Gap 32 now lets the fast hand make eight turns and the slow one a full turn.

To probe a real model, hold the model, prompt template, token count and decoding rule fixed. Rotate the same set of random numbers through different distances. Report hits and trials per distance. Add similar distracting numbers and check whether failures cluster in particular positions. Real models have many heads and layers. A peak in one plot alone cannot explain a wrong answer.

[How attention assigns weights](../LLM/index.md) · [What goes into a cache](kvcache.md) · [Blockwise attention](attention.md)
