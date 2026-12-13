# If two views match perfectly, has the model learned anything?

Print two copies of a small circle, a large circle, a small square and a large square. Use purple ink for one set and teal for the other. Give the model no labels for shape or size. All it knows is which prints came from the same original. After training, you want to tell the four originals apart using just two numbers per image.

**What score would the model get for writing two zeros on every print?**

## Can we recognize an image after a color change? { #intuition }

In this **self-supervised learning** example, making the prints gives us the training signal. We know which copies go together because we made both from one image. Each copy is a **view**. The two numbers $(x,y)$ assigned to each view are the representation we will study.

Start with “Drop tint” and watch the dot and ring in each row come together. At step 5, switch to “Shrink all”. Which changes, the **error within pairs** or the **differences between images**?

<div data-selfsupervised="views">Each row shows the same drawing in two colors. At step 5 both rules give a pair error of 0. Dropping the tint leaves a range of 2 in each column. Shrinking everything maps every image to (0, 0), leaving both ranges at 0.</div>

### One error, two solutions

For a hand calculation, suppose the model can read two features. Shape $p$ is $-1$ for a circle and $1$ for a square. Size $q$ is $-1$ for small and $1$ for large. We use these numbers to describe possible outputs. Training needs no shape or size labels. Read the rows from top to bottom.

$$
\begin{aligned}
p&=(-1,-1,1,1),\\
q&=(-1,1,-1,1).
\end{aligned}
$$

Let $s$ control the strength of shape and size and $b$ the effect of tint. Use the corresponding $p_i,q_i$ for each row. The two colors give

$$
\begin{aligned}
A_i&=(sp_i,sq_i-b),\\
B_i&=(sp_i,sq_i+b).
\end{aligned}
$$

At step 1, $s=b=1$. The small circle gets $(-1,-2)$ and $(-1,0)$. The line marks a gap of 2 in the second coordinate. The first has a gap of 0. Square each difference and take the mean to get $(0+4)/2=2$. All four pairs have the same error, so the **invariance loss** for this batch is also 2. In general,

$$
I=\frac{0^2+(2b)^2}{2}=2b^2.
$$

The crucial detail is that **$s$ cancels in the subtraction**. Both rules take $b$ from 1 down to 0. “Drop tint” holds $s=1$, keeping the four originals distinct. “Shrink all” sets $s=b$. All inputs end up at a single point. This is **representation collapse**. The range, the largest value minus the smallest in a column, falls from 2 to 0.

These frames compare handpicked representations. An actual network must discover useful features. [CLIP pairs images and text](clip.md#intuition) by making candidates compete. VICReg, the method here, can work without designating negative examples. It examines how values vary across a batch.

<div class="ai-quiz" role="group" aria-label="Matching and collapse">
  <strong>At step 3, b = 0.5. What happens to pair error I when s changes from 1 to 0.5?</strong>
  <button type="button" data-why="Halving s brings different originals closer. Within a pair, the gap in y remains 2b = 1.">It falls from 0.5 to 0.125</button>
  <button type="button" data-correct="true" data-why="Each pair has a gap of 0 in x and 1 in y. The mean squared difference is 0.5, regardless of s.">It stays at 0.5</button>
  <button type="button" data-why="1 is the sum of the two squared differences. This page takes a mean over coordinates, so divide by 2.">It rises from 0.5 to 1</button>
  <output aria-live="polite"></output>
</div>

## Do two spread-out columns hold two pieces of information? { #derive }

From here on, let both colors give identical outputs. Each color forms one branch, and we only need to draw one of them. **Read down one column across four images.** If all four numbers are equal, this column cannot distinguish the originals.

Set the slider to $a=1$. Switch between “Copy”, “Size” and “Zero”. Compare the positions in all four rows, then the two standard deviation readings. The vertical marks on the bars show the target of 1.

<div data-selfsupervised="spread">Horizontal position shows the value of each feature. At a = 1, the first column records shape. Whether the second copies shape or records size, both readings are 1.155 and the mean shortfall is 0. Zeroing the second column raises the shortfall to 0.495.</div>

### How far is a column from its target?

Take the first column $x=ap$. Subtract its mean from each entry, square the differences and add them up. With 4 images, the [sample variance convention](https://docs.pytorch.org/docs/2.9/generated/torch.var.html) divides by $4-1=3$. Here the four numbers are $-a,-a,a,a$ and their mean is 0.

$$
\begin{aligned}
C_{xx}&=\frac{4a^2}{3},\\
S_x&=\sqrt{C_{xx}+0.0001},\\
g_x&=\max(0,1-S_x).
\end{aligned}
$$

$S_x$ is the standard deviation reading with a small stabilizer. We **penalize only the shortfall** $g_x$. Compute $g_y$ the same way and take the mean $v=(g_x+g_y)/2$. VICReg checks each branch separately. Following the authors’ code, we average the two values of $v$ to get $V$. Here the branches agree, so $V=v$.

- **Zero.** At $a=1$ the first column reads about 1.155, the second just 0.01. The mean shortfall is $(0+0.99)/2=0.495$. Increasing the first column to $a=1.25$ cannot compensate for the second one.
- **Copy.** At $a=1$ both columns meet the target. But both circles get $(-1,-1)$. Switch the second column to “Size” and all four images have distinct pairs of numbers. $V$ misses this change.

There is a subtle difference from [batch normalization](../BASICS/norms.md#intuition). Here the standard deviation enters the loss and affects the next update. The current representation stays on its original scale.

<div class="ai-quiz" role="group" aria-label="Shortfall by column">
  <strong>Keep “Copy” and set a = 0.5. What is the approximate mean shortfall?</strong>
  <button type="button" data-why="0.667 comes from subtracting the variance 1/3 from 1. First add the stabilizer and take the square root.">0.667</button>
  <button type="button" data-why="0.577 is the standard deviation reading. The question asks how far it is from the target 1.">0.577</button>
  <button type="button" data-correct="true" data-why="The variance is 1/3, giving a reading of about 0.577. Both shortfalls are about 0.423, so their mean is also 0.423.">0.423</button>
  <output aria-live="polite"></output>
</div>

### Does a penalty guarantee recovery from collapse?

Stay with “Copy” and allow $a$ to have either sign. Near $a=0$ there is still a shortfall. Use the [derivative](../BASICS/06.md) to find its slope with respect to $a$.

$$
\begin{aligned}
V(a)&=1-S_x,\\
V'(a)&=-\frac{4a}{3S_x}.
\end{aligned}
$$

At exactly 0 the penalty is 0.99 but the slope is 0. Moving a little either way would reduce the shortfall. Following just the current gradient gives no first step. The small constant under the square root matters here. Removing it gives a cusp involving an absolute value. **Charging for a bad solution** and **guaranteeing that optimization can escape it** are separate questions.

## What kind of duplication does covariance detect? { #research }

Return to $a=1$. Each original now occupies a point. The first column runs horizontally and the second vertically. A ×2 marks two originals at the same location. Start with “Shape and size” and follow $r$ from 1 to 0 and then to $-1$. Watch the two diagonal entries of the matrix stay fixed.

<div data-selfsupervised="covariance">Both sample variances stay at 4/3. As r moves from 1 to 0 and then to −1, covariance falls from 4/3 to 0 and then to −4/3. The combined cost is about 3.556, 0 and 3.556. Switch to “Square law” with r = 0. The cost is still 0, yet two originals coincide.</div>

### How can we change only the relationship between columns?

Mix some of the first column into the second. The coefficient $r$ controls the amount and $w$ keeps the two variances equal.

$$
\begin{aligned}
x&=p,\\
y&=rp+wq,\\
w&=\sqrt{1-r^2}.
\end{aligned}
$$

Both means are 0. To compute covariance, subtract each column’s mean, multiply entries row by row, sum and divide by 3. Here the products $p_i q_i$ are $1,-1,-1,1$, summing to 0. Both $p_i^2$ and $q_i^2$ sum to 4. Expanding gives

$$
\begin{aligned}
C_{xy}&=\frac{4r+0w}{3},\\
C_{yy}&=\frac{4r^2+4w^2}{3}\\
&=\frac43=C_{xx}.
\end{aligned}
$$

Orange borders mark the two off-diagonal entries. Following [VICReg equations (3) and (4)](https://arxiv.org/pdf/2105.04906#page=5), sum their squares and divide by the number of columns, 2, to get the cost $c$ of one branch. Add both branches to get $C$.

$$
\begin{aligned}
c&=(C_{xy}^2+C_{yx}^2)/2\\
 &=C_{xy}^2,\\
C&=c_A+c_B.
\end{aligned}
$$

The display rounds to at most three decimals. Calculations use the original values. Stop at $r=0.6$. The second column is $(-1.4,0.2,-0.2,1.4)$. Row products sum to 2.4, so the covariance is 0.8 and both branches together cost $2\times0.8^2=1.28$. A sign-reversed copy still duplicates information. The penalty is identical at $r=-1$ and $r=1$.

### What can be lost when all three costs vanish?

Switch to “Square law” and set $r=0$. Use the same shape and size features to construct a new representation.

$$
\begin{aligned}
x&=(p+q)/\sqrt{2},\\
y&=x^2-1=pq.
\end{aligned}
$$

The small circle and large square sit at opposite ends. **The large circle and small square both land at $(0,-1)$.** The four products $-\sqrt{2},0,0,\sqrt{2}$ cancel. Both variances are still $4/3$, and all three costs are 0. Yet knowing $x$ lets us compute $y$ exactly. Zero covariance allows this kind of nonlinear dependence.

<div class="ai-quiz" role="group" aria-label="Are the outputs sufficient?">
  <strong>Given only the two square-law outputs and four equally likely images, how accurately can we distinguish circles from squares at best?</strong>
  <button type="button" data-why="Both ends contain unique images and can always be classified correctly. Only the middle point requires a guess.">50%</button>
  <button type="button" data-correct="true" data-why="Both ends are identifiable. The middle images have identical numbers but different shapes, so at best we get one of those two right. That gives 3/4.">75%</button>
  <button type="button" data-why="A classifier that only sees (0, −1) has no way to tell which image it came from. Extra layers cannot recover the missing distinction.">100%</button>
  <output aria-live="polite"></output>
</div>

### What if the batch contains just two images?

After subtracting each column’s own mean, the first column must have the form $(u,-u)$ and the second $(v,-v)$. Meeting both spread targets requires nonzero $u,v$. Now the covariance is

$$
C_{xy}=\frac{uv+uv}{2-1}=2uv.
$$

This cannot be 0. **With too few images, the two requirements can conflict.** In general, after centering a column of $n$ images, the first entries determine the last. Zero covariance means the centered columns have a zero dot product, so they are perpendicular. That space has room for at most $n-1$ mutually perpendicular nonzero directions. With more columns, sufficient spread in every column and exactly zero covariance in every pair cannot coexist in one batch.

### Compare the paper, the implementation and an experiment

[VICReg Section 4](https://arxiv.org/pdf/2105.04906#page=4) extracts a representation with an encoder and runs it through an expander network to get the embedding used for the loss. After pretraining, the expander is discarded and the encoder output is used. Our two numbers represent the **embedding**. The limit in the quiz applies only to classifiers that see those two numbers. The encoder may retain other information.

Following [the authors’ training code](https://github.com/facebookresearch/vicreg/blob/main/main_vicreg.py#L176-L200) and [default coefficients](https://github.com/facebookresearch/vicreg/blob/main/main_vicreg.py#L51-L56), we compute

$$
L=25I+25V+C.
$$

Check two averaging conventions when reproducing the result. [Equations (5) and (6)](https://arxiv.org/pdf/2105.04906#page=5) average squared distances over samples and sum the two branch shortfalls. The implementation’s [MSE](https://docs.pytorch.org/docs/2.9/generated/torch.nn.MSELoss.html) also divides by the number of columns, and the two shortfalls are averaged. In this two-column example those terms in the paper correspond to $2I$ and $2V$.

[Appendix D.4 and Table 7](https://arxiv.org/pdf/2105.04906#page=19) report an ImageNet experiment. In the order invariance, variance and covariance, weights $(25,0,1)$ led to collapse. The top-1 accuracy was 57.5% with $(1,1,0)$ and 68.6% with $(25,25,1)$. Even with all three terms active, $(1,1,1)$ also led to collapse. Several weights changed between the two runs with accuracy scores, so their 11.1 percentage point difference cannot be attributed entirely to the covariance term.

### Recompute four images and change one condition

This code scores supplied embeddings. Each row prints $I,V,C,L$ followed by the number of distinct points in branch A. Compare `shape_size` and `curve`.

```python
from math import sqrt
from statistics import mean

p = [-1, -1, 1, 1]
q = [-1, 1, -1, 1]
u = [-sqrt(2), 0, 0, sqrt(2)]
zero = [0] * 4

# A and B each contain two feature columns, with one entry per image.
def branch(x, y):
    mx, my = mean(x), mean(y)
    a = [v - mx for v in x]
    b = [v - my for v in y]
    n = len(x)

    def cov(s, t):
        return sum(i * j for i, j in zip(s, t)) / (n - 1)

    def gap(s):
        return max(0, 1 - sqrt(cov(s, s) + 0.0001))

    return (gap(a) + gap(b)) / 2, cov(a, b) ** 2

def report(name, A, B):
    I = mean((i - j) ** 2 for x, y in zip(A, B) for i, j in zip(x, y))
    va, ca = branch(*A)
    vb, cb = branch(*B)
    V, C = (va + vb) / 2, ca + cb
    loss = 25 * I + 25 * V + C
    print(name, *(f"{v:.3f}" for v in (I, V, C, loss)), len(set(zip(*A))))

report("tint", (p, [v - 1 for v in q]), (p, [v + 1 for v in q]))
for name, columns in [
    ("constant", (zero, zero)),
    ("copy", (p, p)),
    ("mix", (p, [0.6 * x + 0.8 * y for x, y in zip(p, q)])),
    ("shape_size", (p, q)),
    ("curve", (u, [1, -1, -1, 1])),
]:
    report(name, columns, columns)
```

**Try a change.** Replace the second column in the `copy` row with `[-v for v in p]`. Do both circles still get the same numbers? Covariance changes from $4/3$ to $-4/3$. The two branches still cost about 3.556 together, and there are still only two points.

<div class="dl-next" markdown>

When two views become similar, does the feature needed for a new task survive?

[Learning signals and transfer](../ROUTES/dl.md#supervision) [Transfer learning :material-arrow-right:](../PRINCIPLES/transfer.md)

</div>
