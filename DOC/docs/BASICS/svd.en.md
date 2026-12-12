# Singular value decomposition and best low-rank approximation

Draw a circle with one pen and let a second pen follow. For each step to the right, the second pen moves one square right and two down. For each step up, it moves two right and one down. For a diagonal step, add the two movements.

When the first pen finishes its unit circle, what will the second pen draw? If the second pen can only slide along a ruler, **how should you place the ruler to preserve as much of the drawing as possible?**

## Watch one transformation in three moves { #intuition }

Start both pens at the origin. Lift the first pen, move it to $(1,0)$ and put it down to draw a circle. Write its position as a column vector $x$, with right and up positive. Put the two movement rules in the columns of a matrix to get the second position $y$.

$$
A=\begin{bmatrix}1&2\\-2&-1\end{bmatrix},
\quad y=Ax.
$$

Each grid square is one unit wide. The purple dot and teal square mark two points on the circle. The orange diamond tracks a point you choose. Watch one cycle. **Which move changes the shape?** The stage buttons stop at the end of each move. Use the slider or focus it and press the arrow keys to inspect the steps in between. Select Reset and then Play to replay.

<div data-svd="steps"></div>

1. **Start → Vᵀ**. Turn 45° clockwise. The purple dot moves from the upper right to due right. The teal square moves from the upper left to the top. You could miss this turn by watching the outline alone. Follow the little markers on the rim.
2. **Vᵀ → Σ**. Triple each horizontal coordinate and leave the vertical coordinate alone. The purple dot is now three units from the origin, the teal square still one. The circle has become an ellipse.
3. **Σ → U**. Turn another 45° clockwise. Both semiaxes keep their lengths. The long one now points down and right. A thin dashed circle stays behind for comparison.

Select **input angle 0°** and click through the stages. The diamond starts at $(1,0)$. It turns to $(1,-1)/\sqrt2$, stretches to $(3,-1)/\sqrt2$ and ends at $(1,-2)$, the first column of $A$. Try **90°**. The endpoint should be the second column, $(2,-1)$. The intermediate frames interpolate each motion so you can see it. Only the final frame applies the whole matrix.

### Why mark 45° and 135°?

Select **45°** or **135°**. The diamond surrounds the purple dot or the teal square. Those two input directions are perpendicular, and they stay perpendicular after the transformation. One stretches the most and the other the least. Name the **unit** directions $v_1,v_2$ on the input side and $u_1,u_2$ on the output side. We show coordinate pairs inline and treat them as columns in products.

$$
\begin{aligned}
v_1&=(1,1)/\sqrt2,\\
v_2&=(-1,1)/\sqrt2,\\
u_1&=(1,-1)/\sqrt2,\\
u_2&=(1,1)/\sqrt2.
\end{aligned}
$$

Check by multiplying. Add the columns to get $(3,-3)$ and divide by $\sqrt2$. Negate the first column, add the second to get $(1,1)$ and divide by $\sqrt2$ again. Thus

$$
Av_1=3u_1,\quad Av_2=u_2.
$$

Split any input along the two axes. From [projection in Lesson 04](../FOUNDATIONS/index.md), its signed lengths are $a=v_1^\top x$ along $v_1$ and $b=v_2^\top x$ along $v_2$. The matrix acts on each part separately and adds the results.

$$
\begin{aligned}
x&=a v_1+b v_2,\\
Ax&=3a u_1+b u_2.
\end{aligned}
$$

On the unit circle, $a^2+b^2=1$. The output axes are perpendicular, so Pythagoras gives $\lVert Ax\rVert^2=9a^2+b^2=1+8a^2$. The length really does range from 1 to 3. These two extreme stretch factors are the **singular values** in this example.

Put $v_1,v_2$ in the columns of $V$, $u_1,u_2$ in the columns of $U$, and the stretch factors on the diagonal of $\Sigma$. This gives the **singular value decomposition** (SVD).

$$
\begin{aligned}
\Sigma&=\begin{bmatrix}3&0\\0&1\end{bmatrix},\\
A&=U\Sigma V^\top.
\end{aligned}
$$

Read from right to left. $V^\top$ turns the columns of $V$ into rows and takes each row's dot product with the input to measure its coordinates. $\Sigma$ scales each one, and $U$ puts the pieces back together along the output axes. Here both outer steps happen to use the same matrix, a 45° clockwise rotation.

$$
U=V^\top=\frac1{\sqrt2}
\begin{bmatrix}1&1\\-1&1\end{bmatrix}.
$$

Orthogonal transformations can also include reflections, still preserving lengths and angles. A singular value can be zero. That direction disappears completely.

## One ruler left. Why keep the long axis? { #derive }

The **rank** of a matrix counts how many independent output directions it can control. Confining the output to one line through the origin gives rank at most one. Fix the ruler for a moment. The closest point to any target is the foot of the perpendicular. Sliding away from that point adds the square of the extra distance to the squared error.

The second diagram keeps the ellipse. This time you turn the **output ruler**. The angle $\phi$ starts at the purple long axis and increases counterclockwise. It differs from the input angle above. The thick orange segment covers all the points the pen can reach after projection. The open circle and square show where the two markers land. Leave $\sigma_2=1$ and try **0°, 45° and 90°**.

<div data-svd="rank"></div>

The orange curve plots the ruler angle horizontally and the sum of squared perpendicular distances vertically. Its little ring moves with the ruler. Lower means less loss.

- At **0°**, the purple dot stays put and the teal square falls to the origin. The squared distances sum to $0+1=1$.
- At **45°**, the ruler is horizontal. The vertical distances are $3/\sqrt2$ and $1/\sqrt2$. Their squares sum to $4.5+0.5=5$.
- At **90°**, the teal square stays put but you lose the entire purple semiaxis. The cost climbs to 9. At **180°**, the ruler lies on the original line again.

### Can two points score an entire matrix?

To approximate $A$ by another matrix $B$, square the difference in each entry and add them up. This is the **squared Frobenius norm** of the error matrix $E=A-B$. Sum by column and you get the squared lengths of the output errors for the horizontal and vertical unit inputs $e_1,e_2$.

$$
\begin{aligned}
\lVert E\rVert_F^2
&=\sum_{i,j} E_{ij}^2\\
&=\lVert Ee_1\rVert^2+\lVert Ee_2\rVert^2.
\end{aligned}
$$

Why does switching to the purple dot and teal square leave the score unchanged? Take any row $(c,d)$ of $E$. After multiplying by $v_1$ and $v_2$, that row contributes

$$
\begin{aligned}
&\frac{(c+d)^2+(-c+d)^2}{2}\\
&=\frac{2c^2+2d^2}{2}\\
&=c^2+d^2.
\end{aligned}
$$

Add the rows and you have the score in the diagram. If you sample angles uniformly around the circle, the mean squared error per stroke is **half** this score. Each input component has mean square $1/2$, and opposite signs cancel in the cross term.

### How can we rule out every tilted ruler?

Call the ruler's unit direction $w$. For a target $Ax$, measure the signed length with a dot product and multiply by $w$ to get $w(w^\top Ax)$. A single fixed matrix $B=ww^\top A$ implements this closest-point rule. It does as well as any map with outputs on that line. All that remains is to choose the line.

The purple dot is $3|\sin\phi|$ from the line. The teal square is a quarter turn away, so its distance is $|\cos\phi|$. This gives

$$
\begin{aligned}
L(\phi)&=9\sin^2\phi+\cos^2\phi\\
&=1+8\sin^2\phi\ge 1.
\end{aligned}
$$

Choosing $w=u_1$ attains the lower bound. It drops the second term of $Ax=3a u_1+b u_2$. This is **truncated SVD**. The remaining matrix is

$$
\begin{aligned}
A_1&=3u_1v_1^\top\\
&=\tfrac32\begin{bmatrix}1&1\\-1&-1\end{bmatrix}.
\end{aligned}
$$

Each entry misses by half a unit. The four squared differences sum to 1. The full bar represents the original sum of squares $3^2+1^2=10$, also called total energy here. The colored part is the loss. You keep 9, or 90%. Yet the orange segment encloses zero area. On input $v_2$, the output falls from $u_2$ to zero. **That stroke is completely lost.**

Change just the second singular value to try a different matrix. At **0**, the ellipse is already a line segment. Keep its line to get zero error. At **3**, the two semiaxes have equal lengths and the orange curve becomes horizontal. Every ruler scores $9\sin^2\phi+9\cos^2\phi=9$. There can be many optimal matrices.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Go back to singular values 3 and 1. If only input v₂ matters, where should the ruler go to reproduce that stroke exactly?</strong>
  <button type="button" data-why="The total score is lowest at 0°, but the target for v₂ lies on the short axis and projects to zero.">Along the long axis at 0°</button>
  <button type="button" data-why="At 45° the square still misses the ruler by 1/√2.">Horizontally at 45°</button>
  <button type="button" data-correct="true" data-why="Av₂ equals u₂ and lies on this line. You sacrifice the stroke for v₁.">Along the short axis at 90°</button>
  <output aria-live="polite"></output>
</div>

### How would you find the axes from scratch?

Start with the squared output length. The matrix $A^\top A$ collects dot products of the columns. Here the columns each have squared length 5, and their dot product is 4.

$$
\begin{aligned}
\lVert Ax\rVert^2&=x^\top A^\top A x,\\
A^\top A&=\begin{bmatrix}5&4\\4&5\end{bmatrix}.
\end{aligned}
$$

Write a unit input as $(s,t)$. Expanding the first line gives $5(s^2+t^2)+8st=5+8st$. To find the longest output, maximize $st$. From $(s-t)^2\ge 0$, we get $2st\le s^2+t^2=1$, with equality when the two coordinates match. Similarly, expanding $(s+t)^2\ge 0$ shows that opposite coordinates give the shortest output.

That explains which two vectors to try. Multiply $(1,1)$ by $A^\top A$ to get $(9,9)$ and $(-1,1)$ to get $(-1,1)$. These vectors keep their directions and just scale by a number. They are eigenvectors. Normalize them to obtain $v_1,v_2$. The eigenvalues 9 and 1 describe **squared lengths**. Take square roots to get the singular values 3 and 1.

The same reasoning works for any real matrix. The real symmetric matrix $A^\top A$ has a full set of mutually perpendicular unit eigenvectors. Its eigenvalues are nonnegative since each equals $\lVert Av_i\rVert^2$ for a unit eigenvector. For each positive singular value, set $u_i=Av_i/\sigma_i$. The images of distinct eigenvectors are orthogonal since for $i\ne j$,

$$
\begin{aligned}
(Av_i)^\top Av_j
&=v_i^\top A^\top A v_j\\
&=\sigma_j^2 v_i^\top v_j=0.
\end{aligned}
$$

When $\sigma_i=0$, the image $Av_i$ is zero, so skip that term. For an $m$ by $n$ matrix $A$ of rank $r$, keeping all positive singular values gives the compact SVD. $U$ has $m$ rows and $r$ columns, $V$ has $n$ rows and $r$ columns, and $\Sigma$ is a diagonal matrix of order $r$. The two outer matrices $U$ and $V$ each have orthonormal columns. Flipping the signs of both $u_i$ and $v_i$ leaves the product unchanged.

Revisit [the four points in Lesson 18](18.md). Stack the centered points as rows of $X$. Its singular values are 4 and 2. Keeping one term gives squared reconstruction error $2^2=4$. Divide by the four points to recover the mean error of 1 from that lesson.

### From one ruler to any rank

Split the input into components along the axes. Applying $A$ to each component produces output along just one direction or sends it to zero. Sort the singular values from largest to smallest and omit the zero terms.

$$
\begin{aligned}
x&=\sum_{i=1}^n (v_i^\top x)v_i,\\
Ax&=\sum_{i=1}^r \sigma_i(v_i^\top x)u_i.
\end{aligned}
$$

Keep the first $k$ terms to obtain a matrix of rank at most $k$,

$$
A_k=\sum_{i=1}^k\sigma_i u_i v_i^\top.
$$

Among real matrices of rank at most $k$, this minimizes the sum of squared entry errors. The cost left over is the **sum of the squares** of the discarded singular values. This is [the least-squares approximation problem studied by Eckart and Young in 1936](https://doi.org/10.1007/BF02288367).

$$
\lVert A-A_k\rVert_F^2
=\sum_{i>k}\sigma_i^2.
$$

Why can't another low-rank matrix do better? Replace the ruler with any output space of dimension at most $k$. Let $P$ project orthogonally onto it. Each column still has a closest point given by its projection, so the best approximation in that space is $PA$. As in the two-row example, switching to a full input basis of $v_i$ vectors preserves the sum of squares. The amount kept is

$$
\begin{aligned}
p_i&=\lVert Pu_i\rVert^2,\\
\lVert PA\rVert_F^2&=\sum_{i=1}^r\sigma_i^2 p_i.
\end{aligned}
$$

Each $p_i$ is between 0 and 1, and $\sum_i p_i\le k$. To see the latter bound, choose perpendicular unit axes for the output space. For each axis, the squared projections onto all the $u_i$ sum to at most 1. Add these contributions across the axes to get at most $k$.

If a smaller singular value has some share and a larger one still has room, transferring the share increases the weighted sum. Hence the sum of the first $k$ squares is an upper bound. Choosing the first $k$ output axes attains it. Subtract the retained amount from the total by Pythagoras to obtain the error above. For $k\ge r$, simply keep everything.

The score matters. Suppose we care only about the **worst single stroke** over unit inputs. In this example the smallest possible worst error length is also 1. Every rank-one matrix sends some unit vector to zero, and $A$ produces at least one unit of output there. Now change the coefficient 3 in $A_1$ to 2. Each axis loses one unit, so every unit input has error length exactly 1. This alternative also attains the worst-case bound, but its sum of squared entry errors rises from 1 to 2.

## What if the inputs change? { #research }

Give the second pen 100 strokes, each marking a single point. Some inputs are $v_1$ and the rest are $v_2$. Now the score is **mean squared output error per stroke**. Set the purple share to **5%**. Which ruler will win? Each symbol is one stroke. The bars take the color of the discarded input type and share a 0 to 9 scale.

<div data-svd="mix"></div>

- **Keep the long axis**. The five purple dots survive intact. The 95 squares each cost 1. The average loss is 0.95.
- **Keep the short axis**. The 95 squares survive intact. The five purple dots each cost 9. The average drops to 0.45.

Let $p$ be the purple share. Weight the two squared distances by how often they occur. Substitute $1-\sin^2\phi$ for $\cos^2\phi$ to obtain

$$
\begin{aligned}
&L_p(\phi)\\
&=9p\sin^2\phi\\
&\quad +(1-p)\cos^2\phi\\
&=1-p\\
&\quad +(10p-1)\sin^2\phi.
\end{aligned}
$$

Check the last coefficient. For $p>0.1$, keep the long axis. For $p<0.1$, keep the short axis. At **10%**, every line scores 0.9 even though the original singular values differ. At **50%**, the loss is exactly half the default score in the second diagram. The two problems now put the same relative weight on the two directions.

<div class="ai-quiz" role="group" aria-label="Change the singular values">
  <strong>Reduce the long singular value from 3 to 2 and keep the short one at 1. At what fraction of long-axis inputs do the two axis choices tie in mean squared error?</strong>
  <button type="button" data-why="That balances a long singular value of 3. Missing one long-axis input now costs just 2².">10%</button>
  <button type="button" data-why="This weights the long axis twice as heavily. Under squared error a single long-axis miss costs four times as much.">About 33.3%</button>
  <button type="button" data-correct="true" data-why="Take one long and four short inputs. Omitting the long axis costs 1 × 4, omitting the short costs 4 × 1. Both average to 0.8.">20%</button>
  <output aria-live="polite"></output>
</div>

### Check the result independently from coordinates

This Python example uses only the standard library. It starts from the two movement rules and the perpendicular projection formula. It computes the squared entry error independently from horizontal and vertical inputs, then checks it against the dot and square.

```python
from math import cos, sin, radians, sqrt, isclose

def A(v):
    x, y = v
    return (x + 2*y, -2*x - y)

def approx(v, phi):
    a = radians(phi - 45)
    c, s = cos(a), sin(a)
    x, y = A(v)
    t = c*x + s*y
    return (t*c, t*s)

def loss(v, phi):
    return sum((a - b)**2 for a, b in zip(A(v), approx(v, phi)))

h = 1 / sqrt(2)
v1, v2 = (h, h), (-h, h)
e1, e2 = (1, 0), (0, 1)
assert A(e1) == (1, -2)
assert isclose(approx(e1, 0)[0], 1.5)
for phi in range(181):
    f = loss(e1, phi) + loss(e2, phi)
    assert isclose(f, loss(v1, phi) + loss(v2, phi))
    assert isclose(f, 1 + 8*sin(radians(phi))**2)
    if phi in (0, 45, 90):
        print(phi, round(f, 3))

def average(p, phi):
    return p*loss(v1, phi) + (1-p)*loss(v2, phi)

for p in (0, .05, .10, .50, 1):
    print(p, round(average(p, 0), 3), round(average(p, 90), 3))
assert all(isclose(average(.10, a), .9) for a in range(181))
assert average(.05, 90) < average(.05, 0)
assert average(.50, 90) > average(.50, 0)
assert average(0, 90) < 1e-25 and average(1, 0) < 1e-25
```

The second column of the first three lines should read 1, 5, 9. The next five lines show the purple share, the loss for the long axis and the loss for the short axis. Change `.05` to `.15` in the loop and watch the ranking reverse. Assertions also cover both endpoints where only one input occurs.

### When reading a paper, find the quantity being approximated

[SVD-LLM, Section 3.1, Equation (1)](https://arxiv.org/pdf/2403.07378#page=3) considers the output difference at one layer. Write $W$ for its weights and $W'$ for the low-rank replacement. Stack calibration inputs as **columns** of $X$. The objective is $\lVert (W-W')X\rVert_F$. Squaring and dividing by a fixed sample count leaves the optimizer unchanged. Our third diagram is an example with just two possible inputs.

[Figure 2 and Theorem 3.2](https://arxiv.org/pdf/2403.07378#page=4) show how to bring the inputs into the decomposition. Suppose the rows of $X$ are linearly independent. Choose an invertible $S$ satisfying $SS^\top=XX^\top$, for instance by Cholesky decomposition. Set $Z=S^{-1}X$. This step is called whitening. The resulting rows are mutually perpendicular and have unit length.

$$
\begin{aligned}
ZZ^\top&=S^{-1}XX^\top(S^{-1})^\top\\
&=I.
\end{aligned}
$$

For any row vector $c$ of matching length, $\lVert cZ\rVert^2=cZZ^\top c^\top=cc^\top$. Apply this identity row by row to eliminate the factor $Z$ on the right.

$$
\begin{aligned}
&\lVert (W-W')X\rVert_F\\
&=\lVert (WS-W'S)Z\rVert_F\\
&=\lVert WS-W'S\rVert_F.
\end{aligned}
$$

Multiplying on the right by an invertible matrix preserves rank because each set of columns can be written as linear combinations of the other. Truncate $WS$ to rank $k$ and undo the transformation.

$$
W'=(WS)_k S^{-1}.
$$

In the diagram, $XX^\top$ has eigenvalues $100p$ and $100(1-p)$ along the two input axes. We can choose $S$ to scale the axes by the square roots of those values. The two squared contributions for $WS$ are then $900p$ and $100(1-p)$, with the same crossover at 10%. If only one input occurs, $S$ is singular. You can fit the observed direction alone. The sample cannot determine what happens on the other one.

This derivation gives an optimum for one layer at a given rank with fixed inputs. Once a preceding layer has been compressed, the next layer may receive different inputs, so its original calibration matrix $X$ may no longer apply. The paper also studies how to recover model performance after compression. [Section 3.2, Equation (7)](https://arxiv.org/pdf/2403.07378#page=5) uses LoRA in two rounds. First it holds the right factor fixed and updates the left, then it freezes the updated left factor and adjusts the right.

### How would you tell whether compression helped?

First count the numbers you need to store. Fold the singular values into the left factor's columns. The two factors need $k(m+n)$ entries together, while the original matrix needs $mn$. In our $2\times2$ example, a rank-one factorization and the original each store four numbers. For a $100\times100$ matrix, keeping ten terms cuts the count from 10,000 to 2,000.

Suppose purple dots make up 5% of calibration inputs and 50% at test time. The short axis selected on calibration outputs now costs 4.5, against just 0.5 for the long axis. Even without a shift, try changing the question to “Was this a purple dot?” Predict yes if the reconstructed point's projection onto $u_1$ exceeds 1. Keeping the long axis gets every label right. Keeping the short axis misses every purple dot. **Matrix error, layer output error and the final count of mistakes are three different objectives.**

Try a controlled comparison. Hold the rank fixed and use the same calibration batch to compare truncating $W$ with truncating $WS$ and undoing the scaling. Report all three scores on another batch. Change the test mix to see which conclusions reverse. Compare with [LoRA](../TOPICS/lora.md), which constrains the rank of a **learned weight update** while retaining the original weights. Two small matrices can represent either low-rank map. Check whether they stand for the whole layer or just its update.
