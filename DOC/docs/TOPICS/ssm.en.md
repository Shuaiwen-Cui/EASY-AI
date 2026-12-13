# A missing beat or a real zero — does memory change?

Send brightness commands to a lamp. To soften each change, average the current brightness with every number that arrives. When a beat carries no command, keep the lamp as it is.

Start with the lamp off and send **8, blank, 2, 0**. How bright will it be at the end? Would filling the blank with a zero change your answer?

## How can a lamp skip a beat with one number in memory? { #intuition }

<div data-ssm="tape">Start at 0. The purple square treats the blank as zero and gives 4, 2, 2, 1. The teal ring skips the blank and gives 4, 4, 3, 1.5. The real zero at the end halves both lamps’ brightness.</div>

Stop at beat 2. The purple square updates on every beat. It fills the gap with zero, taking brightness from 4 to 2. The teal ring sees the blank marker and stays at 4. Jump to beat 4. Both lamps really did receive **0**, so each halves its own brightness.

### Write the rule in one line

Call the number at beat $t$ the input $x_t$. The brightness the lamp stores is its **state** $h_t$. Both rules can store 0 in the numeric field of a blank. The difference is whether we keep a marker saying the command was missing. The teal lamp uses $g_t=1/2$ for a number and $g_t=0$ for a blank. The purple lamp always uses $1/2$.

$$
\begin{aligned}
r_t&=1-g_t,\\
b_t&=g_t x_t,\\
h_t&=r_t h_{t-1}+b_t.
\end{aligned}
$$

Both calculations in the figure multiply the old brightness by the fraction retained, then add the new contribution. On a blank the teal lamp has $r_t=1$ and $b_t=0$. It writes nothing and loses nothing. Zeroing the input alone can still erase half the state.

This is a one-dimensional discrete **state space model** (SSM). In general we also need a rule to read the output from the state. Here we simply read the brightness. As in [the recurrent memory](../BASICS/27.md#write-read), the latest state is enough to process the next beat.

<div class="ai-quiz" role="group" aria-label="Move the blank">
  <strong>Keep the initial brightness at 0. Move the blank to beat 3, giving 8, 2, blank, 0. Where do the purple and teal lamps finish?</strong>
  <button type="button" data-why="At beat 2 the purple lamp reads 2 and reaches 3, then halves twice. Moving a blank matters to this lamp.">Purple 1, teal 1.5</button>
  <button type="button" data-correct="true" data-why="Purple goes from 4 to 3, 1.5 and 0.75. Teal only updates on 8, 2 and 0, in that order, wherever the blank falls.">Purple 0.75, teal 1.5</button>
  <button type="button" data-why="The final zero is a real command. Teal must also halve its brightness from 3 to 1.5.">Purple 0.75, teal 3</button>
  <output aria-live="polite"></output>
</div>

### Can the lamp recover the original commands?

Start at 0. Sending 8 then 0 gives brightness 2. Sending 0 then 4 also gives brightness 2. From now on, identical commands will keep these two lamps at identical brightness. If someone asks what arrived on the first beat, this state falls short. Design the state around what you will need to read later.

## When will one convolution kernel do? { #derive }

Follow the purple lamp. The first 8 contributes 4 to brightness at beat 1. One beat later its contribution is 2, then 1, then 0.5. Every number starts with a factor of $1/2$ and gets another factor of $1/2$ per beat. Only the lag $d$ matters for its coefficient.

$$
\begin{aligned}
k_d&=(1/2)^{d+1},\\
h_t&=(1/2)^t h_0\\
   &\quad+\sum_{j=1}^t k_{t-j}x_j.
\end{aligned}
$$

With zero initial state the remaining sum is a **causal convolution**. Output $t$ uses only the current and earlier inputs. As in [the filter](../BASICS/25.md), we reuse the same coefficients everywhere. Here we list them by lag, starting with the present and going back in time. Change the first figure’s initial state to 4 and beat 4 gets an extra $4/16=0.25$.

<div data-ssm="kernel">Column j tracks input j. Updating every beat gives a weight of 1/4 at every lag of one. When we skip beat 2, the weight from beat 1 to beat 2 becomes 1/2. The weight from beat 3 to beat 4 remains 1/4. A single fixed kernel cannot give both.</div>

### Read down a column, then across a row

The second figure fixes $h_0=0$. Rows are output beats $t$ and columns are input beats $j$. Each cell $K_{tj}$ tells us how much of a unit sent then remains now. Dashes mark future inputs, which count as zero. The rightmost column $h$ always uses the original commands.

- **Read down**. Keep **Every beat** and stop at column 1. Multiply this column by 8 to get the first input’s contribution to all four brightness readings.
- **Read across**. Row 4 has coefficients 1/16, 1/8, 1/4 and 1/2. Multiply by 8, 0, 2 and 0 in order. Only two terms survive, giving $8/16+2/4=1$.

### Two orange outlines can rule out a fixed kernel

Choose **8 · 2 0** and **Skip blanks**. The row labeled “Pulse of 8 here only” runs a separate experiment. Keep the blank marker in place, zero the numbers and try sending 8 only in the selected column. A blank there will block even that 8.

Pick column 1 and then column 3. One beat later, the first pulse has 4 left and the second has only 2. The two orange cells would both need to equal the same $k_1$. Instead we find

$$
\begin{aligned}
K_{2,1}&=1/2,\\
K_{4,3}&=1/4.
\end{aligned}
$$

An input first gets the write fraction, then each retention factor along its path. With blank markers held fixed we can write any entry of the lower triangle. Here $j\le t$ and the empty product at the moment of writing is 1.

$$
K_{tj}=g_j\prod_{i=j+1}^{t} r_i.
$$

Beat 1 writes 4. Beat 2 holds it. Two more halvings leave $4\times1\times(1/2)^2=1$ at beat 4. The 2 on beat 3 contributes 0.5, giving 1.5 in all. With fixed markers, the matrix still acts linearly on the numbers. What fails is **sharing one coefficient for the same lag on the original clock**.

<div class="ai-quiz" role="group" aria-label="Convolution and matrix multiplication">
  <strong>Keep the blank marker on beat 2 and double all the numbers. What is the final teal brightness? Start at 0 with no brightness cap.</strong>
  <button type="button" data-why="Only the marker stayed fixed. Both nonzero writes doubled.">1.5</button>
  <button type="button" data-why="That is the purple lamp. It halves its brightness on the blank.">2</button>
  <button type="button" data-correct="true" data-why="With the same markers the matrix stays fixed. The contributions from beats 1 and 3 go from 1 and 0.5 to 2 and 1.">3</button>
  <output aria-live="polite"></output>
</div>

There is a shortcut for this special rule. Remove the blanks, apply a fixed convolution to 8, 2, 0 and fill each blank with the preceding brightness. If the numbers themselves can choose different write fractions, removing blanks generally will not suffice. Compare [Mamba equations (2) and (3)](https://arxiv.org/pdf/2312.00752#page=3) with [Algorithms 1 and 2](https://arxiv.org/pdf/2312.00752#page=6) to see which coefficients can depend on the input.

## Can we start the next beat before finishing this one? { #research }

Go back to the teal lamp and **8, blank, 2, 0**. We already have all the commands. Even before we know the brightness at beat 2, we can work out how the last two beats will transform an arbitrary incoming value $z$.

<div data-ssm="scan">The first two beats give L(z)=z/2+4. The last two give R(z)=z/4+0.5. From 0, L followed by R gives 1.5. Drop the incoming state and we get just 0.5. Applying R then L gives 4.25.</div>

### Compute each block’s rule first

A card $(r,b)$ represents the function $T(z)=rz+b$. Apply $(a,b)$ first and $(c,d)$ second. Substitute the first card’s result into the second.

$$
\begin{aligned}
u&=az+b,\\
y&=cu+d\\
 &=caz+(cb+d).
\end{aligned}
$$

The two cards combine into $(ca,cb+d)$. At step **2**, both blocks can combine their own two beats in parallel.

$$
\begin{aligned}
L(z)&=z/2+4,\\
R(z)&=z/4+0.5.
\end{aligned}
$$

Keep the initial state at 0. At step **3**, the left block sends its final value 4 to the right. At step **4**, the right block uses that value to correct both outputs. Starting locally from 0 gave 1 and 0.5. The first entry keeps half the incoming state and the second keeps one quarter.

$$
\begin{aligned}
h_3&=1+4/2=3,\\
h_4&=0.5+4/4=1.5.
\end{aligned}
$$

Choose **Drop**. The right block starts over at 0 and loses a whole unit at the end. Choose **Reverse**. Read the picture left to right, doing beats 3 and 4 before beats 1 and 2. At step **5**, switch back and forth to compare the combined cards.

$$
\begin{aligned}
R(L(z))&=z/8+1.5,\\
L(R(z))&=z/8+4.25.
\end{aligned}
$$

Function composition is associative. We can move the parentheses, but swapping the order generally changes the result. Computing the combined function from the start through each position is a **prefix scan**. On longer inputs, combine neighboring pairs, then pair the results up a tree. On the way down, give the left child the function for everything before its parent. Give the right child that function followed by the left block’s rule. Each level can run in parallel.

<div class="ai-quiz" role="group" aria-label="Pass the state across blocks">
  <strong>Choose Carry and start at brightness 4. Keep both block rules unchanged. What is the brightness at beat 4?</strong>
  <button type="button" data-why="That was the result from 0. Three halvings leave 0.5 of the initial brightness of 4.">1.5</button>
  <button type="button" data-correct="true" data-why="The first block sends 4/2+4=6. The next gives 6/4+0.5=2. You can also use the combined card.">2</button>
  <button type="button" data-why="6 ends the first block. The second keeps a quarter of that and adds 0.5 from its own inputs.">6</button>
  <output aria-live="polite"></output>
</div>

For fixed-size cards like these, both passes of a balanced tree together take a linear number of compositions, with logarithmic dependency depth. We need the cards in advance. When generating the next word, future words are still unknown, so we advance the existing state one step at a time. If the next lamp command is 5, the stored 1.5 becomes 3.25 without replaying the first four beats. Regrouping is exact in real arithmetic. Floating-point results may differ in the last digits.

[Mamba-2 Section 6](https://arxiv.org/pdf/2405.21060#page=19) and the [four steps in the code on page 21](https://arxiv.org/pdf/2405.21060#page=21) separate local outputs, local final states, passing states across blocks and correcting outputs. Compare “Local, from 0” and “Add the incoming part” in the figure. The paper also exploits matrix blocks and a specific state structure. Our picture keeps only the scalar calculation.

### How does Mamba decide how much to write?

[Equation (5) in Mamba’s Theorem 1](https://arxiv.org/pdf/2312.00752#page=8) gives a special case that matches our lamp. Take a single state with continuous system parameters $A=-1,B=1$, giving $\dot h=-h+x_t$. Hold the input constant for one short interval and the difference between state and input decays exponentially. Call the interval length $\Delta_t$. The [appendix derivation](https://arxiv.org/pdf/2312.00752#page=27) gives

$$
\begin{aligned}
r_t&=e^{-\Delta_t},\\
h_t-x_t&=r_t(h_{t-1}-x_t),\\
g_t&=1-r_t.
\end{aligned}
$$

Use $\Delta_t=\ln 2$ to update halfway. Compute a score $q_t$ from the input and set $\Delta_t=\ln(1+e^{q_t})$. Substitution gives the [sigmoid activation](activations.md).

$$
g_t=\frac{1}{1+e^{-q_t}}.
$$

For finite scores this gate never equals 0 exactly in real arithmetic. Retaining 99.9% at each blank with no new write leaves only **36.77%** of the old state after 1000 beats. We set the lamp’s skip rule by hand. The full selective state space layer S6 can also derive its write and readout parameters from the input and sits inside a larger network.

Check two rows of [Table 1 in the original paper](https://arxiv.org/pdf/2312.00752#page=11). Holding the outer architecture at Mamba, the authors report 56.4% accuracy on selective copying with S4 inside and 99.8% with S6, a gap of 43.4 percentage points. [Appendix E.1](https://arxiv.org/pdf/2312.00752#page=29) describes a synthetic task requiring recall of 16 data symbols in a sequence of length 4096. This comparison changes several properties of the inner layer. It cannot isolate the effect of one gate or establish recall of arbitrarily long texts.

### Check the whole matrix with four separate pulses

This code computes the recurrence and the matrix result independently. Send a single 1 each time to verify one column, then check how the blocks pass information at two different initial states.

```python
from math import prod

x = [8, 0, 2, 0]
g = [0.5, 0, 0.5, 0.5]

def run(values, gates, h=0):
    out = []
    for a, u in zip(values, gates):
        h += u * (a - h)
        out.append(h)
    return out

def column(j):
    return [0 if t < j else g[j] * prod(
        1 - u for u in g[j+1:t+1]
    ) for t in range(4)]

def join(left, right):
    a, b = left
    c, d = right
    return c*a, c*b + d

cols = [column(j) for j in range(4)]
for j, col in enumerate(cols):
    probe = [0] * 4
    probe[j] = 1
    assert run(probe, g) == col

y = [sum(a*k for a, k in zip(x, row))
     for row in zip(*cols)]
assert y == run(x, g)
print(run(x, [0.5]*4), y)
print(cols[0][1], cols[2][3])

steps = [(1-u, u*a) for a, u in zip(x, g)]
left = join(*steps[:2])
right = join(*steps[2:])
both = join(left, right)
for start in [0, 4]:
    h2 = left[0]*start + left[1]
    for i, (r, b) in enumerate([steps[2], right]):
        assert r*h2 + b == run(x, g, start)[i+2]
    assert both[0]*start + both[1] == run(x, g, start)[-1]
print(left, right)
print(both, join(right, left))
print(round(0.999**1000, 4))
```

The first line gives both lamps’ trajectories and the second gives two coefficients at lag one. Change the second write fraction from 0 to 0.5. The two trajectories now match and both coefficients become 0.25. The final line separately checks retention across 1000 beats.

[Review writing and reading in recurrent networks](../BASICS/27.md#write-read) · [Compare how attention reads earlier positions](../LLM/index.md)

<div class="dl-next" markdown>

Time gives us an order. If each node has several neighbors instead, how does information travel?

[Space, time and neighborhoods](../ROUTES/dl.md#structure) [Graph neural networks :material-arrow-right:](graph.md)

</div>
