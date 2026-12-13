# How does automatic differentiation combine gradients from two paths?

In a two-player game, the characters have energy levels $x=2$ and $y=3$. Their team score has an unusual rule. Take the **product** of their energies and the **sum**, then multiply those two results together. Right now $L=6\times5=30$. How many points would the team gain if only the first character got 0.01 more energy?

One player predicts $0.01\times3\times5=0.15$. That calculation misses something. **The same $x$ appears in the sum too.** Let's have a program keep track of both contributions.

## Multiply along a path and add where paths meet { #intuition }

Start with $(2,3)$. The top half of each box shows a value in teal. The bottom half, marked `g[x]` and so on, accumulates **slope contributions** in purple on the way back. The crossing lines in the middle have no operation at the intersection. Pause and select a step below the graph, or focus the slider and use the arrow keys.

<div data-autodiff="fork"></div>

### Why is step 6 too soon to read the answer?

**Steps 0 through 3** follow the arrows to compute values. At each multiplication, keep the two numbers used in it.

$$
\begin{aligned}
a&=xy=6,\\
b&=x+y=5,\\
L&=ab=30.
\end{aligned}
$$

**Step 4** starts at the result. The derivative of $L$ with respect to itself is 1. Put 1 in `g[L]` and 0 in the other slots. Each extra point counts for one point regardless of the current score of 30.

**Step 5** goes back through $L=ab$. With $b=5$ held fixed, one more unit of $a$ raises $L$ by 5. With $a=6$ fixed, one more unit of $b$ raises $L$ by 6. So `g[a]` gets 5 and `g[b]` gets 6. **At a multiplication, the local slope for each input is the other input's value.**

**Step 6** goes back through $b=x+y$. Addition has slope 1 for each input. Both $x$ and $y$ receive $6\times1=6$. Pause here. How much is still on its way from $a$?

**Step 7** goes back through $a=xy$. Now $x$ gets $5\times3=15$ and $y$ gets $5\times2=10$. Add each to its earlier 6.

$$
\begin{aligned}
\partial_x L&=6+15=21,\\
\partial_y L&=6+10=16.
\end{aligned}
$$

Here $\partial_x L$ denotes the derivative with respect to $x$ with $y$ fixed. In [Backpropagation](../DEEP_LEARNING/backprop.md) we multiplied local slopes along a chain. This input has two paths to the result, so we also add their contributions. **Automatic differentiation** gives operations such as addition and multiplication their own derivative rules. The program can record dependencies as it runs and use those rules to propagate derivatives. The algorithm that just worked back from the result is called **reverse mode**.

### If 21 is the slope, how many points do we actually gain?

Increase $x$ by $h$. The two factors change from 6 and 5 to $6+3h$ and $5+h$. Expanding reveals what each path contributed.

$$
\begin{aligned}
L_{\mathrm{new}}&=(6+3h)(5+h),\\
\Delta L&=L_{\mathrm{new}}-30\\
&=15h+6h+3h^2.
\end{aligned}
$$

For $h=0.01$, the derivative predicts a gain of **0.21** points. The actual gain is **0.2103**. The last $0.0003$ comes from multiplying the two changes together. Divide the difference by $h$ as in [Derivatives](06.md). The extra $3h$ vanishes in the limit as $h$ approaches zero.

At step 7, switch between these three cases. In the last two, we allow negative energy to represent penalties.

| Button | Observation | Reason |
| --- | --- | --- |
| Bug · overwrite | Only 15 and 10 remain | Replacing `+=` by `=` erases both sixes. Visit the branches in the other order and the wrong answers become 6 and 6. |
| $(-1,2)$ | The $x$ derivative is 0 | The path through $a$ gives $1\times2=2$. The path through $b$ gives $-2$. Both matter, and they cancel. |
| $(2,-2)$ | The score is 0 | Since $b=0$, the contribution via $a$ vanishes. But $a=-4$, so each input still receives $-4$ via $b$. |

In [Training loops](22.md), clearing gradients starts an independent update. **Within one reverse pass**, all uses of a value count. If that value also has inputs of its own, wait for all its contributions before sending them further back. Visiting each node once in reverse evaluation order does exactly that.

<div class="ai-quiz" role="group" aria-label="Using one input twice">
  <strong>Connect both inputs of a multiplication to x, so z = x × x. At x = 2, start the reverse pass with 1 at z. How much reaches x?</strong>
  <button type="button" data-why="This counts just one input position. Even when both come from x, keep both edges.">2</button>
  <button type="button" data-correct="true" data-why="The left input gets the 2 on the right. The right input gets the 2 on the left. Both edges lead to x, giving 2 + 2 = 4.">4</button>
  <button type="button" data-why="The value of z is 4. Its derivative with respect to itself is 1, so the value of z is not an extra factor.">16</button>
  <output aria-live="polite"></output>
</div>

## Two inputs and three outputs — which way should we go? { #derive }

Suppose the game now reports three numbers in order, $L,a,b$. At $(2,3)$, put the partial derivatives with respect to $x,y$ in each output's row. This table is the **Jacobian matrix** $J$.

$$
\begin{aligned}
F&=(L,a,b)^\top,\\
J&=\begin{bmatrix}
21&16\\3&2\\1&1
\end{bmatrix}.
\end{aligned}
$$

**Read the first column.** If only $x$ rises at one unit per second, the instantaneous rates for the score, product and sum are 21, 3 and 1. Now let one player gain what the other loses. Will the sum change?

The vector $v$ above the table sets both energy rates. The vector $u$ on the left weights the three outputs. Stay on **Opposite**. Watch steps 1 through 3, then 4 through 6. Each uses the row and column dot products from [matrix multiplication](matrices.md) for a different purpose.

<div data-autodiff="products"></div>

### Starting at the inputs, how fast does each output change?

Take $v=(1,-1)^\top$. Set $x=2+t$ and $y=3-t$. A dot over a symbol denotes its rate at $t=0$. As soon as we compute each value, we can propagate its rate too.

$$
\begin{aligned}
\dot a&=y\dot x+x\dot y\\
&=3-2=1,\\
\dot b&=\dot x+\dot y=0,\\
\dot L&=b\dot a+a\dot b\\
&=5\times1+6\times0=5.
\end{aligned}
$$

We get $Jv=(5,1,0)^\top$. This **Jacobian–vector product** (JVP) is what **forward mode** computes. Check it against the teal row products in the figure. On the graph itself, each operation needs only its input values and rates. We can skip constructing $J$ entirely.

### Starting at the outputs, how can we combine them into one score?

Use $u=(1,-2,3)^\top$ to define a new score $S=L-2a+3b$. The product costs points and the sum earns a bonus. To find which input affects $S$ more, seed its three outputs with 1, −2 and 3. Write $\bar a$ for the slope accumulated at $a$, and similarly for other values.

$$
\begin{aligned}
\bar L&=1,\\
\bar a&=-2+5\bar L=3,\\
\bar b&=3+6\bar L=9,\\
\bar x&=3\bar a+\bar b=18,\\
\bar y&=2\bar a+\bar b=15.
\end{aligned}
$$

Notice the two terms in $\bar a$. The direct output $a$ costs 2, but its path through $L$ earns 5. The result is $J^\top u=(18,15)^\top$. This is a **vector–Jacobian product** (VJP), often written as a row $u^\top J$. The figure displays the result as a column, so dot each column of $J$ with $u$.

### Can we calculate the same rate both ways?

Step 6 connects the two ends. With inputs changing along $v$, find the instantaneous rate of $S$ by weighting the output rates, or dot the input gradient with the input direction.

$$
\begin{aligned}
u^\top Jv&=5-2+0=3,\\
v^\top J^\top u&=18-15=3.
\end{aligned}
$$

Try **Cancel**. Now only $y$ changes and $S=L-8a$. The rate is $16-8\times2=0$. Along $x$ it would be $21-8\times3=-3$. **Zero change in one direction does not imply zero partial derivatives in every direction.**

To recover the entire $J$ with one basis vector per sweep, forward mode needs two directions to get its columns. Reverse mode needs three sets of weights to get its rows. Training often has many parameters and one scalar loss. A single reverse pass gives all parameter gradients, usually at the cost of storing or recomputing intermediate values. If you only want the effect of one input direction on many outputs, propagating rates forward once is enough.

## Write the algorithm and test where it can fail { #research }

### One record per operation

[Frostig et al., pages 1–2](https://arxiv.org/pdf/2105.09469#page=2) break reverse mode into **linearizing** at the given inputs and **transposing** that linear computation. For example, fix $x=2,y=3$. The product's rate becomes $3\dot x+2\dot y$. Sending $\bar a$ back as $3\bar a$ and $2\bar a$ reuses those very coefficients.

Here is the general rule for a single edge. Suppose value $i$ is an input to operation $k$ and the local slope along that edge is $s$. A small change in the input makes the downstream value change at $s$ times that rate. If `g[k]` is the slope of the final score with respect to that downstream value, this edge contributes `g[k] * s` to `g[i]`. **The same edge sends input rates forward and output weights back.**

Give each number an index. `values[k]` stores its value. `parents[k]` holds the source index and local slope for each input position. For $a$, those pairs are `(0, 3)` and `(1, 2)`. This small program reserves the first two indices for inputs and supports scalar addition and multiplication. Record the operations again if the input values change. Run it in plain Python.

```python
values, parents = [], []


def node(value, *edges):
    values.append(value)
    parents.append(edges)
    return len(values) - 1


def add(i, j):
    return node(values[i] + values[j], (i, 1), (j, 1))


def mul(i, j):
    p, q = values[i], values[j]
    return node(p * q, (i, q), (j, p))


def jvp(outputs, v):
    d = [0] * len(values)
    d[0], d[1] = v
    for k in range(2, len(values)):
        d[k] = sum(d[i] * s for i, s in parents[k])
    return [d[k] for k in outputs]


def vjp(outputs, u):
    assert len(outputs) == len(u)
    g = [0] * len(values)
    for k, seed in zip(outputs, u):
        g[k] += seed
    for k in reversed(range(len(values))):
        for i, s in parents[k]:
            g[i] += g[k] * s
    return g[:2]


x, y = node(2), node(3)
a, b = mul(x, y), add(x, y)
L = mul(a, b)
F = [L, a, b]
v, u = [1, -1], [1, -2, 3]
dv, gu = jvp(F, v), vjp(F, u)
print([values[k] for k in F], vjp([L], [1]))
print(dv, gu)
left = sum(i * j for i, j in zip(u, dv))
right = sum(i * j for i, j in zip(v, gu))
print(left, right)
assert left == right == 3
assert vjp([mul(x, x)], [1]) == [4, 0]
```

Expect `[30, 6, 5] [21, 16]`, then `[5, 1, 0] [18, 15]`, then `3 3`. Try replacing the innermost `g[i] +=` with `g[i] =`. Run again. The third line changes to `3 5`, and the first assertion fails. First the direct weights −2 and 3 are overwritten, then both sixes via $b$ disappear, leaving $15-10=5$ on the right. Restore `+=` to reach the last assertion, which checks that one input can occupy two positions.

Equal dot products catch many missing terms. If both sides use the same incorrect matrix, the dot products can still agree. We need an independent check that **evaluates the original function**.

### Are smaller difference steps always better?

Choose **Both up** in the second figure. With $v=(1,1)^\top$ and just $L$ of interest, we expect a slope of $21+16=37$. Write the score along this path as a function $g$ of one variable and check both positive and negative steps.

$$
\begin{aligned}
a(t)&=6+5t+t^2,\\
b(t)&=5+2t,\\
g(t)&=L(2+t,3+t)\\
&=a(t)b(t)\\
&=30+37t\\
&\quad+15t^2+2t^3,\\
D_h&=\frac{g(h)-g(-h)}{2h}\\
&=37+2h^2.
\end{aligned}
$$

The last line assumes exact real arithmetic. The constant and even powers cancel, leaving an error of $2h^2$ from the cubic term. Here $h=10^{-n}$, so moving right shrinks the step. The dashed orange line shows that theoretical error until it leaves the plot. Teal points show $|D_h-37|$ computed by running the original program with browser floating-point numbers. Adjacent labels on the logarithmic vertical axis differ by a factor of 1,000.

<div data-autodiff="check"></div>

- Choose **n=0**. The two values are 6 and 84. The centered estimate is 39, exactly 2 too high.
- Choose **n=5**. Here the error is below $10^{-8}$. Further right, subtracting nearby values exposes rounding errors that the small denominator amplifies. The panel keeps the two function values visible and rounds the displayed slope.
- Choose **n=17**. The inputs round back to 2 and 3. Both evaluations give 30, so the centered estimate becomes 0.

Automatic differentiation (AD) propagates local slopes without choosing $h$. Its own floating-point calculations can still round. For a difference check, compare a range of steps and look for a region of stable agreement. The best step for this example need not work elsewhere. [Figure 3 of the survey by Baydin et al.](https://jmlr.org/papers/volume18/17-468/17-468.pdf#page=6) compares forward and centered differences on another polynomial.

### Does a passing check mean the derivative exists?

Switch the third figure to the two ReLU expressions. Let $R(t)=\max(0,t)$ and adopt the convention that this operation passes back 0 at zero. The plot zooms both axes with the step. Teal traces the function and the red dashed line has the slope 0 given by AD. The left and right readings are slopes from $-h$ to 0 and from 0 to $h$.

**Choose subtraction.** On the positive side only the first term is active. On the negative side the second is active and then negated. The result is always $t$.

$$
R(t)-R(-t)=t.
$$

The function has derivative 1 at zero. But both ReLUs in the program sit at their kinks and pass back 0. [Lee, Park and Aiken, ICML 2023, page 1](https://theory.stanford.edu/~aiken/publications/papers/icml23.pdf#page=1) use this example to show how nondifferentiable intermediate operations can give a wrong result even when the whole function is differentiable. Write the program as `return t` and it passes back 1 at zero.

<div class="ai-quiz" role="group" aria-label="Limits of a derivative check">
  <strong>Now replace subtraction with addition. The centered estimate and AD both give 0. Does this confirm a derivative of 0 at zero?</strong>
  <button type="button" data-why="The centered difference only sees the change between endpoints. Equal heights can conceal a corner in the middle.">Yes, the two methods confirm each other</button>
  <button type="button" data-correct="true" data-why="The sum is the absolute value. Its left slope is −1 and its right slope is 1 for every positive h.">No, compare the left and right slopes first</button>
  <button type="button" data-why="Subtraction gives the identity. Addition flips the negative half of the graph upwards.">No, the derivative should still be 1</button>
  <output aria-live="polite"></output>
</div>

**Choose addition** and you get $|t|$. Both endpoints have height $h$, so the centered difference is always 0 even though the two slopes point opposite ways. When checking a gradient, ask three questions. Did we lose a path? Is the difference step large enough to resolve a change? Does any operation sit at a kink? The three figures let you reproduce each check.

**Another question**　[Why can a spring hit every marked position and still move incorrectly?](../TOPICS/physics.md)

<div class="dl-next" markdown>

A graph gives one set of derivatives. What should be kept or cleared when the next batch arrives?

[Features and gradients](../ROUTES/dl.md#features) [Training loops :material-arrow-right:](22.md)

</div>
