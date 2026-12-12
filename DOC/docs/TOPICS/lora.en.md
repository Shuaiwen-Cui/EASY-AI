# How can two small tables teach a model a new skill?

A drawing model traces a circle of radius one. Imagine attaching a one-unit arrow to every point, tangent to the circle and pointing in the direction of counterclockwise travel. At the right edge the arrow points up. At the top it points left. To draw the **tips of the arrows**, does the model need to learn a whole new curve?

Try teaching only **how to move an existing point**. This is the idea behind low-rank adaptation (LoRA). Keep the original weights and learn two small tables. One reads the input. The other turns that reading into a correction.

## What can a pen do with only vertical corrections? { #intuition }

In the “After addition” plot, purple marks the original position, teal marks the corrected result and the orange diamond is the target. The “Correction” plot moves the start of every arrow to the origin so we can study **the correction itself**. Choose **One column** and compare **0°** with **90°**.

<div data-lora="orbit"></div>

- **0°** puts the pen at the right edge of the circle, $x=(1,0)$. Move up one unit to reach $(1,1)$. The teal dot lands inside the diamond.
- **90°** puts the pen at the top, $x=(0,1)$. It needs to go left one unit to $(-1,1)$. But the teal dot in the correction plot is at the origin. The pen receives no correction.
- Stay at **90°** and choose **Two · independent**. The extra direction fills the gap. Now try **Two · parallel**. Why does an extra column send the pen even farther from the target?

To define the desired move, take the arrow from the center to $x=(u,v)$ and rotate it 90° counterclockwise. This gives $(-v,u)$. **Add** that arrow to the original point to get the target $(u-v,v+u)$. The slider rotates the input. Buttons switch among three preset pairs of matrices. We have yet to train them.

### One column constrains the entire orbit

Write $x$ as a column. The first table $A$ decides which combination of input coordinates to read. The second table $B$ determines where to send the result. In **One column** mode,

$$
\begin{gathered}
A=\begin{bmatrix}1&0\end{bmatrix},\quad
B=\begin{bmatrix}0\\1\end{bmatrix},\\
Ax=u,\quad B(Ax)=\begin{bmatrix}0\\u\end{bmatrix}.
\end{gathered}
$$

We read a single number $u$ and scale the same column $(0,1)$ with it. A positive or negative number lets the pen move up or down, but never left. The teal path after addition can still enclose an area. **The restriction applies to the correction.** The original circle also contributes to the output. The combined matrix $\begin{bmatrix}1&0\\1&1\end{bmatrix}$ has determinant 1 and retains full rank.

Could training find a cleverer direction for this column? Training can rotate the line, but all inputs must share the same line once training ends. The desired corrections $(0,1)$ at 0° and $(-1,0)$ at 90° cannot lie on a single line through the origin. **Extra training steps cannot overcome this limit.**

### Do two columns necessarily provide two directions?

Both remaining modes take $A=I$, passing both coordinates through unchanged. If $b_1,b_2$ are the columns of $B$, multiplying by $B$ means taking $u b_1+v b_2$.

| Mode | First column | Second column | Correction |
| --- | --- | --- | --- |
| Two · independent | $(0,1)$ | $(-1,0)$ | $(-v,u)$ |
| Two · parallel | $(0,1)$ | $(0,1)$ | $(0,u+v)$ |

Drag to **135°** and watch the $\Delta y$ calculation below the plots. Here $u\approx-0.71$ and $v\approx0.71$. With independent columns, the pen moves about 0.71 units down and 0.71 left. With parallel columns, the downward and upward moves cancel exactly. Their contributions again lie on one line. The number of independent output directions a matrix can generate is its **rank**. Passing two numbers through the middle guarantees a rank **at most two**.

“Error²” measures the squared distance from the teal dot to the diamond. One column misses the horizontal component, leaving $v^2$. Uniformly around a unit circle, $u^2+v^2=1$ and the two terms have equal means by symmetry. The orbit mean is therefore $1/2$. Independent columns give zero. Parallel columns give $2v^2$ with mean 1. At 0° alone, all three are correct.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Replace the single column of B with (1, 1). Can the correction now reach the whole plane?</strong>
  <button type="button" data-why="Both coordinates change, but their values are always equal.">Yes, both coordinates move</button>
  <button type="button" data-correct="true" data-why="The correction is (u, u). The direction changed, but there is still just one independent direction.">Only a diagonal line</button>
  <output aria-live="polite"></output>
</div>

## From two tables to a training step { #derive }

Let $W_0$ map $n$ inputs to $m$ outputs. LoRA freezes this matrix and trains $A,B$. Following the scaling convention in [section 4.1 of the original paper by Hu et al.](https://arxiv.org/pdf/2106.09685#page=4), set $s=\alpha/r$.

$$
\begin{aligned}
z&=Ax,\\
y&=W_0x+sBz,\\
\Delta W&=sBA.
\end{aligned}
$$

We apply $A$ first, so it appears on the right of the product. The shape of $A$ is $r\times n$ and that of $B$ is $m\times r$. Every correction combines the $r$ columns of $B$, giving $\operatorname{rank}(\Delta W)\le \min(m,n,r)$. The diagram fixes $W_0=I$ and sets $\alpha=r$ in each mode, keeping $s=1$ to isolate the change in directions.

[Lesson 18](../BASICS/18.md) used PCA to keep as much sample variance as possible. LoRA learns directions from the new task's loss. It can train $A,B$ directly on examples without first constructing and decomposing a dense update.

In a language model, $x$ might be the vector representing one token at a particular layer. [An example in section 4.2 of the original paper](https://arxiv.org/pdf/2106.09685#page=5) applies LoRA to the query and value matrices in attention. Each adapted matrix gets its own pair of tables. Tokens share the tables, yet their readings $Ax$ can differ and so can their corrections.

### When do we save parameters?

In the drawing example, the one-column version stores $2+2=4$ numbers, as many as the original matrix. The two tables require fewer trainable parameters only if $r(m+n)<mn$. Consider one $4096\times4096$ matrix.

| Trainable part | Parameter count |
| --- | ---: |
| Full matrix | 16,777,216 |
| Two tables with $r=8$ | 65,536 |

The ratio is $1/256$ for this matrix's trainable parameters. The original weights are still needed for the forward pass and training may store activations. Total memory for the model will not drop by the same factor.

### Why does training stall if both tables start at zero?

Recall the [chain rule from lesson 21](../DEEP_LEARNING/backprop.md). Let $g=\partial L/\partial y$ be the incoming gradient as a column vector. Differentiate with respect to $B$, then follow $z$ back to $A$.

$$
\begin{aligned}
\frac{\partial L}{\partial B}&=s\,g z^\top,\\
\frac{\partial L}{\partial A}&=s\,(B^\top g)x^\top.
\end{aligned}
$$

Consider a single entry $B_{ij}$. Increasing it changes only output $i$, at rate $s z_j$. Multiply this by $g_i$ to obtain its gradient. In turn, $z_j$ affects every output. The sum of their contributions appears in $B^\top g$.

[The original initialization](https://arxiv.org/pdf/2106.09685#page=4) draws $A$ randomly and sets $B=0$. The initial correction vanishes, leaving the original output unchanged. The gradient of $A$ starts at zero. A single example still gives $B$ a nonzero gradient when $Ax$, $g$ and $s$ are all nonzero. Initializing both tables to zero makes both products vanish.

Train on just $x=(1,0)$, targeting a vertical move of one unit. Learn only $a,b$ in $A=(a,0)$ and $B=(0,b)^\top$. The upward move is $ab$. Switch the initial values in the plot and see which parameter moves first.

<div data-lora="train"></div>

The purple dot marks $(a,b)$. Every point on the teal curve satisfies $ab=1$. The two bars compare the actual move with the goal. Taking half the squared error as our loss,

$$
\begin{aligned}
L&=\tfrac12(ab-1)^2,\\
\partial_a L&=(ab-1)b,\\
\partial_b L&=(ab-1)a.
\end{aligned}
$$

At $(1,0)$ the derivatives are $(0,-1)$. Following [lesson 22's training loop](../BASICS/22.md), compute both gradients from the same old pair. At learning rate 0.25, step one reaches $(1,0.25)$ with $L=0.28125$. Both parameters can move on step two. Start at $(0,0)$ instead and ordinary gradient descent stays put despite a loss of 0.5. Even fitting the 0° sample perfectly cannot close the 90° gap in this one-column model.

<div class="ai-quiz" role="group" aria-label="Same initial correction">
  <strong>Swap the starting values to a = 0, b = 1. The target shift is still 1, the learning rate 0.25. Evaluate both gradients at the old parameters. Where does the first step land?</strong>
  <button type="button" data-why="The product starts at zero, but b is already 1. Changing a immediately changes the output.">(0, 1)</button>
  <button type="button" data-correct="true" data-why="The error ab − 1 is −1. The gradient with respect to a is −1 and the one for b is zero. Only a moves.">(0.25, 1)</button>
  <button type="button" data-why="This swaps the derivatives. The gradient for b uses the old a, which is zero.">(0, 1.25)</button>
  <output aria-live="polite"></output>
</div>

### When can we merge the branch?

When $A,B,s$ are fixed, both paths read the same $x$ and the branch is linear, distributivity gives

$$
\begin{aligned}
y&=W_0x+sB(Ax)\\
 &=(W_0+sBA)x.
\end{aligned}
$$

We can precompute and store $W_0+sBA$ for inference. If training used dropout on the branch, switch to evaluation with dropout disabled. Low-precision storage or requantization may introduce rounding differences. Check the same inputs before and after merging.

For a counterexample, insert ReLU between $A$ and $B$ and take scalar $A=B=1$. Inputs 1 and −1 give corrections 1 and 0. A fixed linear map must give opposite outputs for opposite inputs. This branch cannot be absorbed into a single ordinary weight matrix.

### Check the merge and gradients in Python

Only the standard library is required. The first three lines print merged matrices and mean squared distance for four axis-aligned samples. Here the four-sample mean equals the orbit mean because $u^2$ and $v^2$ each average $1/2$ and $uv$ averages zero. The remaining four lines check gradients by central differences and report the vertical move and loss after ten updates from each start.

```python
from math import isclose

def apply(W, x):
    return tuple(sum(w*t for w, t in zip(row, x)) for row in W)

def add(x, y):
    return tuple(a+b for a, b in zip(x, y))

W = ((1, 0), (0, 1))
cases = [
    (((1, 0),), ((0,), (1,))),
    (W, ((0, -1), (1, 0))),
    (W, ((0, 0), (1, 1))),
]
for A, B in cases:
    BA = [apply(B, column) for column in zip(*A)]
    merged = [add(row, dw) for row, dw in zip(W, zip(*BA))]
    errors = []
    for x in [(1, 0), (0, 1), (-1, 0), (0, -1)]:
        y = add(apply(W, x), apply(B, apply(A, x)))
        assert y == apply(merged, x)
        goal = (x[0]-x[1], x[1]+x[0])
        errors.append(sum((u-v)**2 for u, v in zip(y, goal)))
    print(merged, sum(errors)/4)

def loss(a, b):
    return (a*b - 1)**2 / 2

h = 1e-5
for a, b in [(1., 0.), (0., 0.), (0., 1.), (.5, 0.)]:
    for step in range(10):
        da, db = (a*b-1)*b, (a*b-1)*a
        na = (loss(a+h, b)-loss(a-h, b))/(2*h)
        nb = (loss(a, b+h)-loss(a, b-h))/(2*h)
        assert isclose(da, na, abs_tol=1e-8)
        assert isclose(db, nb, abs_tol=1e-8)
        a, b = a - .25*da, b - .25*db
    print(round(a*b, 4), round(loss(a, b), 6))
```

Expect 0.5, 0 and 1 as the three mean errors. Starting from $(1,0)$ gives $ab\approx0.9973$ after ten steps. Starting from $(0,0)$ leaves the product at zero.

## Does increasing rank improve learning? { #research }

With fixed nonzero scaling, the model can always leave an extra column at zero and keep the previous solution. Its range of possible solutions can only grow or stay the same. Whether training finds a better one and whether it works on unseen inputs are separate questions. Raising $r$ while fixing $\alpha$ also changes $s$ and can affect the very first update.

In [Table 5 on page 10 of the LoRA paper](https://arxiv.org/pdf/2106.09685#page=10), the authors allocate about 18 million trainable parameters across attention matrices. Adapting just the query matrix $W_q$ at rank 8 gives 70.4% validation accuracy on WikiSQL. Splitting the budget between queries and the value matrix $W_v$ at rank 4 each gives 73.7%. Both the choice of matrices and the rank changed.

Now check Table 6 on the same page. Adapting queries alone at rank 4 gives 70.5%. Adapting queries and values gives 73.7% at rank 4 and 73.8% at rank 8.

<div class="ai-quiz" role="group" aria-label="Holding budget or rank fixed">
  <strong>Which pair tests raising the rank per branch from 4 to 8 while keeping the adapted matrices fixed?</strong>
  <button type="button" data-why="The gap is 3.3 percentage points at a fixed budget. Only the second configuration adapts the value matrix, so the allocation also changed.">70.4% and 73.7% in Table 5</button>
  <button type="button" data-correct="true" data-why="Read along one row from rank 4 to 8. Accuracy rises by 0.1 percentage points while the parameter count doubles. The reported variation across seeds is about 0.5 points. Replicate before treating the small gap as reliable.">73.7% and 73.8% for queries and values in Table 6</button>
  <button type="button" data-why="These entries share the rank-4 column. They vary which matrices receive a branch.">70.5% for queries and 73.7% for queries plus values in Table 6</button>
  <output aria-live="polite"></output>
</div>

[A 2026 theoretical preprint by Zindari and colleagues](https://arxiv.org/abs/2605.19018) examines a simplified linear regression setting. When the difference between tasks lies mainly in a few directions, limiting rank can reduce generalization error under certain conditions. Those assumptions about data and models do not prescribe a single rank for every language model.

What stays intact after adaptation? [Shuttleworth et al. at NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/ff541950d1e885af90f523571564a401-Abstract-Conference.html) studied singular directions of the full weights after fine-tuning. On the models they tested, weakening certain newly prominent directions improved the fit to the pretraining distribution with only a small decline in downstream performance. Those directions belong to the **merged matrix**. They need not coincide with individual columns of $B$.

Return to the circle. If the training examples are just 0° and 180°, all three presets fit them. Hold out 90° and 270° to see which can move horizontally.

Now add a requirement from an earlier task. The point $(0,2)$ outside the circle must stay in place. If the branch moves the top point $(0,1)$ one unit left, linearity forces it to move $(0,2)$ two units left. **Freezing the original weights can still leave the original behavior changed.** The conflict comes from linearity, so increasing the rank alone cannot resolve it.
