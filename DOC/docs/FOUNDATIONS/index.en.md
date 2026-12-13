# Does a longer vector point in a more similar direction?

Draw an arrow pointing up and to the right. If you make it three times as long, does it point any more to the right? Take a unit vector $u=(1,0)$ pointing right. Rotate the purple vector $v$ and watch its teal projection onto the horizontal axis.

<div data-ai-demo="projection" data-autoplay="true"></div>

## Read the sign of the projection

Choose **60°** and length 3. The orange guide drops the tip to the horizontal axis at $3\cos 60^\circ=1.5$. At **120°** the shadow is just as long, but it points left. The dot product is −1.5. At **90°** the vector still has length, yet its horizontal component is zero.

For two nonzero vectors, align the horizontal axis with one vector. Project the other onto that direction, keep the sign and multiply by the first vector’s length.

**Try two columns first.** Two reading sessions take 1 and 2 minutes and cover 2 and 5 pages. Put the times in $x=(1,2)$ and counts in $y=(2,5)$. Multiply matching entries to get 2 and 10, then add for 12. Write this single number as $x^\top y$. The superscript $\top$ turns a column into a row. The symbol $\sum_i$ means to visit each position and add its product. The formula below connects this calculation to the projection.

$$
u^\top v=\sum_i u_i v_i=\lVert u\rVert\lVert v\rVert\cos\theta
$$

## What do we discard?

For example, $u=(1,0)$ and $v=(3,4)$ give a dot product of $1\times3+0\times4=3$. The length of $v$ is $\sqrt{3^2+4^2}=5$. Divide by both lengths to get cosine similarity $3/(1\times5)=0.6$.

At **60°**, shorten the vector from 3 to 1. The dot product drops to 0.5, but cosine similarity stays at 0.5 because the denominator shrinks by the same factor. Normalizing both vectors removes magnitude information.

One playlist has 3 pop songs and 4 rock songs. Another has 6 pop and 8 rock. They point the same way and their cosine similarity is 1. This captures the genre mix. To find a playlist long enough for a trip, also keep the song count.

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

A zero vector has no direction. The cosine formula would divide by zero, so an empty playlist cannot be ranked by its genre mix.

## Can dot product and cosine pick different winners?

Use $u=(1,0)$ with candidates $a=(2,2)$ and $b=(1,0)$. Dot products of 2 and 1 favor $a$. Cosines of $2/\sqrt8\approx0.707$ and 1 favor $b$. Draw a long tilted vector and a shorter aligned one. The first has a longer projection, the second a smaller angle.

Scale every nonzero candidate to unit length. For a fixed nonzero query the denominator of the cosine formula is now the same for all candidates. Both rankings agree.

<div class="ai-quiz" role="group" aria-label="Rank after normalization">
  <strong>Keep the query (1, 0). Scale each candidate to unit length. Which of a = (2, 2) and b = (1, 0) now gets the higher dot product?</strong>
  <button type="button" data-correct="true" data-why="After scaling, the horizontal component of a is about 0.707. The one for b stays 1. The ranking agrees with cosine.">b</button>
  <button type="button" data-why="Two is the horizontal component before scaling. Divide both components of a by its original length, √8.">a</button>
  <button type="button" data-why="Both arrows have equal length. Project the tilted arrow onto the horizontal axis and compare how far right each reaches.">Tie</button>
  <output aria-live="polite"></output>
</div>

[Use dot products in attention →](../LLM/index.md) · [Comparing two lines](../EXPERIMENTS/two-lines.md) · [Linear algebra](https://d2l.ai/chapter_preliminaries/linear-algebra.html)

**Deep dive**　[Which rounding error matters most in a dot product?](../TOPICS/quantization.md)

<div class="ml-next" markdown>

If a filter finds nine in ten cat photos, are nine in ten selected photos of cats?

[Mathematical tools](../ROUTES/ml.md#core-2) [Bayes' rule :material-arrow-right:](../BASICS/05.md)

</div>
