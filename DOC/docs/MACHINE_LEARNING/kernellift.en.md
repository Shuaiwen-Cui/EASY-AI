# Can one more coordinate separate four points?

Take the corners of a square. Give matching signs a positive label and opposite signs a negative one. No straight line strictly separates these labels. If you could record one more number, what would help?

## Why every line in the plane fails { #intuition }

The positive pair is $(1,1)$ and $(-1,-1)$. The negative pair is $(1,-1)$ and $(-1,1)$. Both midpoints are the origin. An affine score $w^\top x+b$ at a midpoint equals the average score at the endpoints. Strict separation would require the origin to have both positive and negative scores.

Add a coordinate $z=t x_1 x_2$. In the oblique view, gray dots mark the original plane and dashed segments follow the new axis. The old coordinates stay fixed as $t$ grows.

<div data-ai-demo="kernellift" data-autoplay="true"></div>

For $t>0$ the plane $z=0$ separates the classes. Back in the input plane the boundary satisfies $x_1x_2=0$, the two coordinate axes.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What if the third coordinate were the sum of squares?</strong>
  <button type="button" data-why="A constant coordinate provides no distinction.">Separable too</button>
  <button type="button" data-correct="true" data-why="All four new coordinates equal 2, translating the whole square.">Still inseparable</button>
  <output aria-live="polite"></output>
</div>

## From explicit coordinates to a kernel { #derive }

Write the lifted vector as $\phi_t(x)=(x_1,x_2,t x_1 x_2)$. Its inner product with the lifted version of another input $u$ defines our kernel.

$$
\begin{aligned}
K_t(x,u)&=x^\top u\\
&\quad+t^2x_1x_2u_1u_2.
\end{aligned}
$$

A [support vector machine](../BASICS/13.md#soft-margin) scores using a weighted sum of inner products. To isolate the substitution, assign coefficient $y_i/4$ to each corner with label $y_i$ equal to plus or minus 1 and set the intercept to zero. This constructs a separator without fitting a maximum-margin solution.

$$
f(u)=\tfrac14\sum_i y_i K_t(x_i,u).
$$

The original-coordinate terms cancel within each class. Every product $y_i x_{i1}x_{i2}$ equals 1, so $f(u)=t^2u_1u_2$. At $t=1$ the unseen point $(0.5,-0.5)$ receives $-0.25$. Explicit features and four kernel evaluations give the same answer.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Double t from 1 to 2 with these fixed coefficients. What happens?</strong>
  <button type="button" data-correct="true" data-why="A positive factor preserves signs and zeros.">Scores quadruple, boundary unchanged</button>
  <button type="button" data-why="The zero product continues to define the boundary.">The boundary moves twice as far</button>
  <output aria-live="polite"></output>
</div>

## Does every similarity act like an inner product? { #research }

Collect pairwise kernel values in a Gram matrix $G$ for any finite sample. Real inner products require symmetry and the following property for every real coefficient vector $c$.

$$
c^\top G c=\left\|\sum_i c_i\phi(x_i)\right\|^2\ge 0.
$$

This is positive semidefiniteness. Give two points self-similarity 1 and mutual similarity 2. With $c=(1,-1)$ the expression is $1+1-4=-2$, ruling out an inner-product interpretation. Passing one finite check cannot certify every possible input.

**When is a kernel useful?** Here adding one column is cheap. For a very large feature space, direct kernel evaluation can avoid constructing the coordinates. A full kernel matrix still has $n^2$ entries. Compare explicit features, approximate maps and block computation. See [Pairwise metrics and kernels](https://scikit-learn.org/stable/modules/metrics.html).

## Check the arithmetic in Python

```python
from itertools import product
def lift(x, t):
    a, b = x
    return a, b, t*a*b
def dot(x, y):
    return sum(a*b for a, b in zip(x, y))
def kernel(x, u, t):
    return dot(x, u) + t*t*x[0]*x[1]*u[0]*u[1]
u = (0.5, -0.5)
for t in (0, 1, 2):
    corners = list(product((-1, 1), repeat=2))
    y = [a*b for a, b in corners]
    w = [sum(v*p for v, p in zip(y, col))/4
         for col in zip(*(lift(x, t) for x in corners))]
    f = sum(v*kernel(x, u, t) for v, x in zip(y, corners))/4
    print(t, dot(w, lift(u, t)), f)
```
