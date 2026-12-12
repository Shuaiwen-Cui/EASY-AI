# Does a longer vector point in a more similar direction?

A signal triples in amplitude without changing shape. Should it score higher against a template? Take a unit template $u=(1,0)$ pointing right. Rotate the purple vector $v$ and watch its teal projection onto the horizontal axis.

<div data-ai-demo="projection" data-autoplay="true"></div>

## Read the sign of the projection

Choose **60°** and length 3. The orange guide drops the tip to the horizontal axis at $3\cos 60^\circ=1.5$. At **120°** the shadow is just as long, but it points left. The dot product is −1.5. At **90°** the vector still has length, yet its horizontal component is zero.

For two nonzero vectors, align the horizontal axis with one vector. Project the other onto that direction, keep the sign and multiply by the first vector’s length.

$$
u^\top v=\sum_i u_i v_i=\lVert u\rVert\lVert v\rVert\cos\theta
$$

## What do we discard?

At **60°**, shorten the vector from 3 to 1. The dot product drops to 0.5, but cosine similarity stays at 0.5 because the denominator shrinks by the same factor. Normalizing both vectors removes magnitude information.

- That can help when matching the shape of vibration signals.
- For an amplitude alarm, cosine alone loses important information. Keep a separate feature such as the root mean square.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Replace v by −2v. If the original cosine was 0.5, what is it now?</strong>
  <button type="button" data-why="The numerator scales by −2 and the denominator by 2.">1</button>
  <button type="button" data-why="The negative sign reverses direction.">0.5</button>
  <button type="button" data-why="The length factor cancels, leaving the sign change." data-correct="true">−0.5</button>
  <output aria-live="polite"></output>
</div>

## Follow one row and one column

Place samples in the rows of $X$ and two templates in the columns of $W$. Stop at cell 2. The purple row $(2,1)$ meets the orange column $(2,0)$, so the teal cell is $2\times2+1\times0=4$.

<div data-ai-demo="b04" data-autoplay="true"></div>

With $n$ samples, $d$ features and $k$ scores, $X$ is $n\times d$ and $W$ is $d\times k$. Each dot product needs $d$ matching entries. The result has shape $n\times k$.

## Reproduce three positions

```python
from math import cos, radians

for angle in (60, 90, 120):
    c = cos(radians(angle))
    print(angle, round(3*c, 2), round(c, 2))
```

A zero vector has no direction. The cosine formula would divide by zero, so decide how to handle silent inputs.

## One-minute interview practice

Can dot product and cosine pick different winners?

??? question "Explain it first, then check"
    Use $u=(1,0)$ with candidates $a=(2,2)$ and $b=(1,0)$. Dot products of 2 and 1 favor $a$. Cosines of about 0.707 and 1 favor $b$. Draw a long tilted vector and a shorter aligned vector. The first has a longer projection, the second a smaller angle. Normalize each nonzero candidate to unit length and both rankings agree for a fixed nonzero query.

[Use dot products in attention →](../LLM/index.md) · [Calculate mean squared error](../EXPERIMENTS/two-lines.md) · [Linear algebra](https://d2l.ai/chapter_preliminaries/linear-algebra.html)
