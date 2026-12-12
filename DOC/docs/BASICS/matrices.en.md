# Matrix multiplication · How can one cell combine a whole row and column?

Qing scores **1, 2, 3** over three rounds. Lan scores **4, 5, 6**. The scoreboard needs two numbers for each player, the **total** and the **gain from the first round to the last**. If Qing's second score changes from 2 to 3, which entry will move? What if we change the scoring rule for round two instead?

## Explore · Read rows and columns on a scoreboard { #intuition }

Take the scores from [Lesson 02](02.md). Put the two players in the rows of $X$ and the two scoring rules in the columns of $W$.

| Round | Qing | Lan | Total weight | Gain weight |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 4 | 1 | −1 |
| 2 | 2 | 5 | 1 | 0 |
| 3 | 3 | 6 | 1 | 1 |

The table groups everything for one round together. In the animation, **each player's scores run horizontally** and the rules still run vertically. The diagrams and equations count from **1**. The Python example at the end counts from 0.

**Select Qing's gain in the results, then press “Replay cell”.** The purple row holds scores, the orange column holds weights and the teal outline marks the final result. Why does the running sum stay still on the second multiplication?

<div data-matrices="product"></div>

### Calculate one cell

Write the result as $Y=XW$. Qing occupies row 1, and gain occupies column 2, so we want $Y_{12}$. The animation labels it `Y[1,2]`. The index $k$ tells us which round we are pairing.

| $k$ | Score × weight | Term | Running sum |
| ---: | --- | ---: | ---: |
| 1 | $1\times(-1)$ | −1 | −1 |
| 2 | $2\times0$ | 0 | −1 |
| 3 | $3\times1$ | 3 | 2 |

Subtract the first score, multiply the second by zero and add the last. The result is exactly the last score minus the first. At step 2 the **−1** in the sum column is still a subtotal. The $Y$ panel always shows completed results for comparison.

Switch to “Cells”. Stay on Qing's row and pick the total. You now read the weights $(1,1,1)$. Move down to Lan. The rule stays fixed while the scores change to $(4,5,6)$.

$$
\begin{aligned}
Y_{11}&=1+2+3=6\\
Y_{12}&=-1+0+3=2\\
Y_{21}&=4+5+6=15\\
Y_{22}&=-4+0+6=2
\end{aligned}
$$

### Two experiments that change just one number

Reset to the original scores. An underline marks the **input being edited**. Use the bottom slider or plus and minus buttons. The $\Delta$ below each result gives its change from the original scoreboard. Choosing another input restores the previous one.

1. **Change a score.** Select `X[1,2]` and change 2 to 3. Qing's total rises by 1 and the gain stays fixed. Those changes match the second row of $W$, namely $(1,0)$. Lan's results stay put.
2. **Change a rule.** Select `W[2,2]` and change 0 to 1. The gain column now also adds each player's second score. Qing goes from 2 to 4 and Lan from 2 to 7. The increases of 2 and 5 are the second column of $X$.

After editing a rule, “Gain” identifies the original column. Its new rule now includes an extra term.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>From the original inputs, change only W[1,2] from −1 to 0. How does the second column change?</strong>
  <button type="button" data-why="The weight increases by 1, which multiplies each player's first score.">Both players gain 1</button>
  <button type="button" data-why="We used to subtract first scores of 1 and 4. Removing that deduction adds 1 and 4 respectively." data-correct="true">Qing gains 1 and Lan gains 4</button>
  <button type="button" data-why="Row one in the rule matrix means the first round. Rows in the score matrix identify players.">Only Qing's result changes</button>
  <output aria-live="polite"></output>
</div>

## Derive · Where does the middle dimension go? { #derive }

Read player $i$'s scores across a row and rule $j$'s weights down a column. Line them up by round $k$, multiply each pair and add the products. This is the [dot product from Lesson 04](../FOUNDATIONS/index.md).

$$
Y_{ij}=\sum_{k=1}^{3}X_{ik}W_{kj}
$$

After summing, we locate the result by $i$ and $j$. Two possible rows and two possible columns give four cells. Each cell still required three pairings.

$$
(2\times3)(3\times2)
\longrightarrow 2\times2
$$

With $m$ players, $d$ rounds and $n$ rules, the input shapes are $m\times d$ and $d\times n$, and the output is $m\times n$. The two axes of length $d$ must also agree on **what comes first**. Reverse the rounds in $X$ alone. Totals stay fixed but both gains go from 2 to −2. The output shape still looks perfect.

### What survives in a result and what is lost?

Replace Qing's scores by $(2,0,4)$. The total is still 6 and the gain still 2. The new row differs by $(1,-2,1)$. Take the dot product of this change with each rule.

$$
\begin{aligned}
1-2+1&=0\\
-1+0+1&=0.
\end{aligned}
$$

Both rules miss this change. **A cell summarizes how the entries of a row and column interact. In general you cannot recover the individual inputs from that summary.** To reconstruct all three scores here we need more information, such as the first score.

### Why does a score affect one row and a rule affect one column?

Increase $X_{ik}$ by $t$ while keeping all other numbers fixed. In the sum for $Y_{ij}$, only term $k$ changes. Subtract its old value.

$$
\begin{aligned}
\Delta Y_{ij}
&=(X_{ik}+t)W_{kj}\\
&\quad-X_{ik}W_{kj}\\
&=tW_{kj}.
\end{aligned}
$$

Run $j$ over all columns to get the changes across row $i$. Conversely, increasing only $W_{kj}$ by $t$ adds $tX_{ik}$ to each player's entry in column $j$. A cell on the affected row or column **can stay fixed** if the number multiplying $t$ is zero.

### Three operations to distinguish

**Elementwise multiplication.** For ordinary NumPy arrays, [`X @ W`](https://numpy.org/doc/stable/reference/generated/numpy.matmul.html) means matrix multiplication and [`X * W`](https://numpy.org/doc/stable/reference/generated/numpy.multiply.html) means elementwise multiplication. The shapes $(2,3)$ and $(3,2)$ in this example cannot broadcast together.

Transpose $W$ and now $X$ and $W^\top$ both have shape $2\times3$. An elementwise product is possible.

$$
X\odot W^\top=
\begin{bmatrix}
1&2&3\\
-4&0&6
\end{bmatrix}
$$

The first player gets only the total rule. The second gets only the gain rule. Even summing each row leaves us with just 6 and 2, missing the other two player-rule combinations.

**Transposition.** A transpose exchanges rows and columns. If you started by writing the two rules as rows of $R=W^\top$, use $XR^\top$ so each rule becomes a column again. In [Lesson 29](../LLM/index.md), queries and keys are both stored as rows. The product $QK^\top$ pairs each query with **every key** for the same reason. See [Section 3.2.1 of the Transformer paper](https://arxiv.org/pdf/1706.03762#page=4).

**Reversing the order.** Here we can also compute $WX$. This time we sum over the dimension of length 2 and obtain three rows and three columns.

$$
WX=
\begin{bmatrix}
-3&-3&-3\\
1&2&3\\
5&7&9
\end{bmatrix}
$$

The top-left cell is $1\times1-1\times4=-3$, far from the original 6. The two axes of length 2 happen to count rules and players. Pairing those axes also loses the meaning of the scoreboard. To transpose the **result**, transpose both inputs and reverse their order.

$$
(XW)^\top=W^\top X^\top
$$

Check the cell at row 2, column 1 on the left. The right side pairs the gain rule with Qing's three scores, giving 2 again.

## Research · How does a weight receive feedback from both players? { #research }

### Trace an edit backward

Treat the rules as learnable weights. To test the algorithm, specify an artificial target table $T$ for the two outputs. The total and gain are just starting rules. Our loss $L$ is half the sum of squared errors over all four cells.

$$
\begin{aligned}
T&=\begin{bmatrix}5&4\\16&1\end{bmatrix}\\
L&=\tfrac12\sum_{i,j}(Y_{ij}-T_{ij})^2
\end{aligned}
$$

If a cell has error $e$, the derivative of $\tfrac12 e^2$ with respect to $e$ is $e$. Arrange the four derivatives of the loss with respect to the outputs in a matrix $G$. It equals the actual results minus the targets.

$$
G=Y-T=
\begin{bmatrix}1&-2\\-1&1\end{bmatrix}
$$

Remember how increasing `W[2,2]` by 1 raised the second column by 2 and 5? Those same coefficients apply to tiny changes. Use the [chain rule from Lesson 21](../DEEP_LEARNING/backprop.md). Along each path multiply the coefficient by the corresponding output gradient, then add both players' contributions.

$$
\begin{aligned}
\frac{\partial L}{\partial W_{22}}
&=2\times(-2)+5\times1\\
&=-4+5=1
\end{aligned}
$$

### Check the slope with two forward calculations

This experiment starts independently from the original matrices. The two paths above the curve show the output-change coefficient times the output gradient. The horizontal axis $t$ is the change from the selected entry's original value. The vertical axis shows the recomputed loss. Call this one-variable function $L(t)$.

<div data-matrices="gradient"></div>

Press Reset to select `W[2,2]`. The center dot marks the original loss of 3.5. Move $h=1$ in each direction. The purple point gives loss 17 and the orange point gives 19. The slope of the teal line equals the vertical difference divided by the horizontal distance.

$$
\begin{aligned}
D_h&=\frac{L(h)-L(-h)}{2h}\\
D_1&=\frac{19-17}{2}=1
\end{aligned}
$$

**If the slope is positive, why does one step left make things worse?** The slope is local. Add $t$ to $W_{22}$ and the two errors in column two become $-2+2t$ and $1+5t$. The two squared errors in column one still sum to 2. Substitute into the loss to see what curvature does.

$$
\begin{aligned}
2L(t)&=2+(-2+2t)^2\\
&\quad +(1+5t)^2\\
&=7+2t+29t^2\\
L(t)&=3.5+t+14.5t^2
\end{aligned}
$$

Moving left by 1 adds 14.5 through the quadratic term and saves only 1 through the linear term. Set $h$ to **0.05** and the loss on the left falls to **3.48625**. Varying one entry here gives an exact quadratic. The constant and squared terms cancel in the symmetric difference, so every nonzero step gives the slope at zero in exact arithmetic. For a general nonlinear function the result is usually approximate. Tiny steps can also magnify floating-point rounding errors.

Now choose `W[3,2]` and return $h$ to 1. The contributions are −6 and 6, giving zero total gradient. A unit step either way raises the loss to 26. Both paths matter even though their first-order effects cancel.

### Compare with the matrix formula in the paper

For a particular weight $W_{kj}$, sum over players. For an input $X_{ik}$, sum over rules. Write out all those dot products at once and the transposes appear naturally.

$$
\begin{aligned}
\frac{\partial L}{\partial W_{kj}}
&=\sum_i X_{ik}G_{ij}\\
\nabla_W L&=X^\top G\\[4pt]
\frac{\partial L}{\partial X_{ik}}
&=\sum_j G_{ij}W_{kj}\\
\nabla_X L&=GW^\top
\end{aligned}
$$

Compare [Section 2.2.2 of Mike Giles's report on matrix derivatives](https://people.maths.ox.ac.uk/gilesm/files/NA-08-01.pdf#page=4). The report writes the product as $C=AB$. Replace $A,B,C$ with $X,W,Y$. The output's reverse sensitivity is our $G$. Check the shapes as well. The weight gradient should be $3\times2$ and the input gradient $2\times3$.

### Check all 12 input entries in Python

Only the standard library is needed. `mul` checks the inner dimensions first so that `zip` cannot silently cut a mismatched pair short. The inputs here are nonempty rectangular matrices. The diagram's `W[2,2]` is `W[1][1]` in the code.

```python
from math import isclose

def transpose(a):
    return [list(col) for col in zip(*a)]

def mul(a, b):
    if len(a[0]) != len(b):
        raise ValueError("Inner dimensions differ")
    cols = transpose(b)
    return [[sum(x*w for x, w in zip(row, col))
             for col in cols] for row in a]

def change(a, i, j, delta):
    out = [row[:] for row in a]
    out[i][j] += delta
    return out

X = [[1, 2, 3], [4, 5, 6]]
W = [[1, -1], [1, 0], [1, 1]]
T = [[5, 4], [16, 1]]
Y = mul(X, W)
assert Y == [[6, 2], [15, 2]]
assert mul(W, X) == [[-3, -3, -3], [1, 2, 3], [5, 7, 9]]
assert transpose(Y) == mul(transpose(W), transpose(X))
assert mul(change(X, 0, 1, 1), W) == [[7, 2], [15, 2]]
assert mul(X, change(W, 1, 1, 1)) == [[6, 4], [15, 7]]
print("Y", Y)

def residual(x, w):
    y = mul(x, w)
    return [[a-b for a, b in zip(row, goal)]
            for row, goal in zip(y, T)]

def loss(x, w):
    return sum(e*e for row in residual(x, w) for e in row) / 2

G = residual(X, W)
dX = mul(G, transpose(W))
dW = mul(transpose(X), G)
print("dX", dX)
print("dW", dW)
print("loss", [loss(X, change(W, 1, 1, t)) for t in (-1, 0, 1)])

def check(a, gradient, evaluate):
    h = 0.05
    for i, row in enumerate(a):
        for j, _ in enumerate(row):
            high = evaluate(change(a, i, j, h))
            low = evaluate(change(a, i, j, -h))
            slope = (high - low) / (2*h)
            assert isclose(slope, gradient[i][j], abs_tol=1e-10)

check(X, dX, lambda x: loss(x, W))
check(W, dW, lambda w: loss(X, w))
```

The final assertion runs 12 times. Each time, hold all other entries fixed and compare a difference from two independent forward calculations with the same entry of the analytic gradient. Try replacing `transpose(X)` with `X` to see where the shape check catches the mistake. Then change the top-right target from 4 to 5. Predict whether the contributions to `W[3,2]` still cancel and run the code to check.

<div class="ai-quiz" role="group" aria-label="Check your gradient">
  <strong>Change only the target T[1,2] from 4 to 5. What is the gradient for W[3,2] now?</strong>
  <button type="button" data-why="The target matters. Qing's error goes from −2 to −3, so the contribution changes too.">Still 0</button>
  <button type="button" data-correct="true" data-why="The new error is 2 − 5 = −3. The round-three scores are still 3 and 6, so the gradient is 3 × (−3) + 6 × 1 = −3.">−3</button>
  <button type="button" data-why="The target rises by 1 and the actual output stays fixed. Actual minus target must decrease by 1.">+3</button>
  <output aria-live="polite"></output>
</div>

**Deep dive**　[Use a matrix to pass notes. How many cycles are there?](../TOPICS/graph.md)
