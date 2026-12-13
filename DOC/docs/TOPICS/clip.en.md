# Why can CLIP penalize another correct caption?

A picture shows a green disc. You have two labels, “green disc” and “disc”. Which one fits? Both do. But suppose the training record only attaches the first label to this picture. **Giving the second label a higher score can now cost the model points.**

Start with three pictures that each have one clear answer. We’ll track where the penalty comes from, then replace one image and one caption to see what breaks.

## How do images and words share a scale? { #intuition }

Image A shows a green disc, B a blue square, and C an orange triangle. Captions 1, 2 and 3 describe them in that order. The recorded pairs are **A1, B2 and C3**. Compare A with each caption, then do the same for B and C. That gives nine scores.

<div data-clip="pairs">Each row holds one image fixed and each column holds one caption fixed. Image B points along (0.6, 0.8). Its cosine scores are 0.6, 0.8 and −0.6. Scaling the raw vector up leaves all scores unchanged.</div>

Select the three numbers in **row B** or move with the arrow keys. The left “tower” reads pictures. The right one reads words. Each produces a list of numbers and projects it into a shared coordinate system. Here we supply two numbers after projection. A down arrow means rescaling to length one. CLIP learns both transformations together from many pairs.

In the middle, a solid teal line ends at the image dot. A dashed orange line ends at the text square. **Drop a perpendicular from the image dot to the line through the text vector.** The purple ring marks the landing point. Measure from the center toward the text square. A point on the opposite side gets a negative sign.

- **B1** points right on the text side. Read how far B goes right, 0.6.
- **B2** points up on the text side. Read how far B goes up, 0.8.
- **B3** points left on the text side. B goes the other way, giving −0.6.

### Why can we triple the image numbers without changing a score?

Stay on B2 and choose **Image ×3**. The left vector goes from $(3,4)$ to $(9,12)$. Its length goes from 5 to 15. Dividing each vector by its own length gives the same direction.

$$
\begin{aligned}
x_B&=(3/5,4/5)\\
   &=(9/15,12/15),\\
y_2&=(0,1).
\end{aligned}
$$

For two unit vectors the [dot product](../BASICS/matrices.md) equals the cosine of the angle between them. It is also the signed projection we just measured. Let $x_i$ be the unit vector for image $i$ and $y_j$ the unit vector for caption $j$.

$$
\begin{aligned}
S_{ij}&=x_i^\top y_j,\\
S_{B2}&=0.6\times0+0.8\times1\\
&=0.8.
\end{aligned}
$$

This removes any advantage due to length. A negative multiplier reverses direction. A zero vector has no direction, so dividing by its length would fail. **A score of 0.8 describes alignment. Reading it as 80% would be premature.** We still need to know who competes with caption 2.

[Figure 1 of the CLIP paper](https://proceedings.mlr.press/v139/radford21a/radford21a.pdf#page=2) shows the two towers. Because they can run separately, we can store image vectors in advance and encode just one sentence when searching for a picture. Using class descriptions as candidates turns the same scoring rule into a classifier. The wording still affects the text vectors.

## Why does the same cell give two probabilities? { #derive }

Press **Reset** and focus on A1. Choose **Find text**, then **Find image**. The purple outline shifts from a row to a column. The cosine scores stay put, yet the teal bar below shrinks from 57.1% to 49.8%. Which competitor got stronger?

<div data-clip="temperature">At b = 1, image A picks caption 1 with probability about 0.5714. Caption 1 picks A with probability about 0.4980. Averaging three questions in each direction gives a loss of about 0.6415.</div>

Each question has three options. A temperature $\tau>0$ rescales the scores before softmax turns them into probabilities. To make the arithmetic easier, write the inverse temperature as $b\ln 2$. **Increasing b lowers the temperature.**

$$
\begin{aligned}
1/\tau&=b\ln 2,\\
z_{ij}&=S_{ij}/\tau,\\
w_{ij}&=e^{z_{ij}}=2^{b S_{ij}}.
\end{aligned}
$$

Start at $b=1$. The number before each bar is a weight $w$. Divide by the sum of the three weights to get its share.

**Image A looks for a caption.** Along its row the scores are $1,0,-1$ and the weights are $2,1,1/2$. Caption 1 gets probability

$$
p_{A1}=\frac{2}{2+1+1/2}=\frac47.
$$

**Caption 1 looks for an image.** Down its column the scores are $1,0.6,-1$. Image B gets a weight of about 1.516, higher than caption 2’s weight of 1 in the previous question. The same numerator, 2, now faces a larger denominator.

$$
\begin{aligned}
r_{A1}&=\frac{2}{2+2^{0.6}+1/2}\\
&\approx0.4980.
\end{aligned}
$$

A still ranks first with less than half of the probability. Changing the candidates can change this number again. It answers **which of the options in front of us to pick**.

### How do six questions produce one loss?

In a row the image stays fixed while the denominator runs over captions. In a column the caption stays fixed while the denominator runs over images. Both sets of subscripts put image first and caption second.

$$
\begin{aligned}
p_{ij}&=\frac{w_{ij}}{\sum_k w_{ik}},\\
r_{ij}&=\frac{w_{ij}}{\sum_k w_{kj}}.
\end{aligned}
$$

With one recorded pair per question, [cross-entropy](../BASICS/information.md) charges the negative natural logarithm of the probability assigned to that pair. Row A costs about 0.5596 and column 1 costs about 0.6971. Number A, B and C as 1, 2 and 3. Average the losses within each direction, then average the two directions.

$$
\begin{aligned}
L_r&=-\tfrac13\sum_i\ln p_{ii},\\
L_c&=-\tfrac13\sum_i\ln r_{ii},\\
L&=(L_r+L_c)/2\\
&\approx0.6415.
\end{aligned}
$$

Advance one frame at a time. Watch **This loss** change while **Mean loss** stays fixed. All six questions use the same scores. Each cell participates once in a row and once in a column. In [Figure 3 of Radford et al.](https://proceedings.mlr.press/v139/radford21a/radford21a.pdf#page=3), each tower’s projected vectors are normalized row by row and one matrix product fills the grid. The learned multiplier $\exp(t)$ in the pseudocode corresponds to $1/\tau$ here. Our buttons set it by hand.

### What if every vector points right?

Choose **All rightward**. Both towers now return the same vector for every input. If we rewarded only the cosine of each recorded pair, this trick would earn a perfect 1 on all three. But the six other cells also score 1. The three options split probability equally on every question, pushing the mean loss up to $\ln 3\approx1.0986$. Try changing b. Can it break the tie?

That is why competing candidates help. The recorded pair needs to outscore the other options. At the opposite extreme, imagine a batch containing only one pair and no extra candidates. Each question has a single option with probability 1 and loss 0, whatever the vectors. This loss would teach the model nothing about pairing.

### Can more confidence fix a wrong answer?

Press **Reset**. Choose **Find text**, select **row B** and set **b = 5**. With B at $(3,4)$, the weights become $8,16,1/8$. The probability of B2 is $128/193\approx0.6632$. A cosine gap of just 0.2 now gives a twofold weight ratio.

Choose **B (4, 3)** to swap the coordinates. The wrong caption, 1, now leads. As you raise b from 1 to 5, will the probability of caption 2 fall all the way?

| b | B2 prob. | Row B loss | Mean loss |
| ---: | ---: | ---: | ---: |
| 1 | 0.3956 | 0.9273 | 0.6782 |
| 2 | 0.4060 | 0.9014 | 0.4677 |
| 5 | 0.3325 | 1.1012 | 0.2995 |

At first the weakest option, caption 3, loses share so quickly that even second place gains. As the temperature falls further, the leader takes over. Divide all three weights by the weight of caption 2 to see the two effects.

$$
p_{B2}=\frac{1}{1+2^{0.2b}+2^{-1.4b}}.
$$

The last term in the denominator shrinks while the middle term grows. The ranking stays fixed for every $b>0$. **One answer can get more confidently wrong even as the average loss falls.**

<div class="ai-quiz" role="group" aria-label="Distinguish scores from probabilities">
  <strong>Restore the original B and b = 1. Remove caption 3 only from image A’s choices. Keep all cosine scores fixed. What happens to the probability of caption 1?</strong>
  <button type="button" data-why="The cosine stays fixed, but the denominator loses the weight of caption 3, which was 0.5.">It stays at 4/7</button>
  <button type="button" data-correct="true" data-why="The two remaining weights are 2 and 1. Caption 1 receives 2/(2+1), so its share rises to 2/3.">It rises to 2/3</button>
  <button type="button" data-why="The remaining captions have different scores. Counting options alone treats them as equally likely.">It falls to 1/2</button>
  <output aria-live="polite"></output>
</div>

## When two discs fit the caption, which counts as a negative? { #research }

Replace image B with a blue disc and caption 2 with “disc”. A1 still fits. **A2 fits too.** To isolate the effect of labels, start with the nine scores from the first figure. This is a controlled comparison. Real encoders may change their vectors when we replace inputs.

<div data-clip="labels">The green disc also fits the caption “disc”. At fixed scores the loss slope for A2 alone changes from about +0.0922 with the original labels to −0.0745 when A2 is accepted too.</div>

Press **Reset**. Each number in this grid is now **the slope of the loss with respect to that cell’s score $z$**. A check marks an accepted pair. Select a cell. Teal bars show predictions and orange ticks show target shares. Imagine raising just this one score slightly. A positive slope means a higher cost, a negative slope a lower cost.

1. Choose **Original** and look at A2. Its meaning fits, yet training treats it as a rival. This is a **false negative**. Both orange ticks sit at zero and the slope is $+0.0922$.
2. Choose **Add A2**. Row A accepts captions 1 and 2. Column 2 accepts images A and B. Each gives A2 half of its target mass. The slope flips to $-0.0745$. Now select B2. Its row target is still 1 while its column target has halved.
3. Choose **Both extras** and select B1. A blue disc fails the “green disc” description. Accepting it by mistake changes the slope of B1 from $+0.1274$ to $-0.0393$. Similarity might reflect shape alone.

### Where does the sign change come from?

Set $M_{ij}$ to 1 for a check and 0 otherwise. We’ll use a rule for multiple positives that splits the target equally among all accepted answers to each question. **Divide once by row and once by column.** Every row and column here has at least one check. An empty set of answers would need separate handling.

$$
\begin{aligned}
q_{ij}&=M_{ij}/\sum_k M_{ik},\\
u_{ij}&=M_{ij}/\sum_k M_{kj}.
\end{aligned}
$$

Take one question and drop its row index. Let $Z$ be the sum of the exponentials for that question. Substitute $\ln p_j=z_j-\ln Z$ into cross-entropy, using the fact that the targets sum to one.

$$
\begin{aligned}
\ell&=-\sum_j q_j\ln p_j\\
&=\ln Z-\sum_j q_j z_j,\\
\frac{\partial\ell}{\partial z_j}
&=\frac{e^{z_j}}{Z}-q_j\\
&=p_j-q_j.
\end{aligned}
$$

The same cell also appears in a column. Add its two contributions and divide by the number of questions, 6, to get the displayed value.

$$
\begin{aligned}
a_{ij}&=p_{ij}-q_{ij},\\
d_{ij}&=r_{ij}-u_{ij},\\
G_{ij}&=\frac{\partial L}{\partial z_{ij}}\\
&=(a_{ij}+d_{ij})/6.
\end{aligned}
$$

For A2 the row predicts $2/7$ and the column predicts about 0.2673. With the original labels we add those predictions and divide by 6. After accepting A2 the two targets sum to one more than before. Its slope therefore drops by exactly $1/6$. Changing targets also changes the loss floor. With two equally weighted positives, even a perfect match to that target distribution costs $\ln 2$.

<div class="ai-quiz" role="group" aria-label="Check the target shares with multiple positives">
  <strong>Switch from Original to Add A2 with all scores fixed. How does the slope at B2 change?</strong>
  <button type="button" data-why="The row for B stays the same, but column 2 accepts one more image.">It stays the same</button>
  <button type="button" data-why="A smaller target makes prediction minus target larger. The direction is reversed here.">It decreases by 1/12</button>
  <button type="button" data-correct="true" data-why="The row target remains 1. The column target falls from 1 to 1/2, so the slope increases by 0.5/6.">It increases by 1/12</button>
  <output aria-live="polite"></output>
</div>

### Can A2 rise during training despite the penalty?

Press **Reset** to restore the original labels. Now choose **Turn 0.01 rad** to tilt caption 2 slightly to the right. The A2 score rises while the mean loss drops from about 0.64153 to 0.64079. Look at C2. Rotating one vector changes two other cells as well.

Write the new unit vector for caption 2 as $(\sin\theta,\cos\theta)$. At $\theta=0$ its derivative is $(1,0)$. The rates of change of the three scores in column 2 are therefore the first image coordinates multiplied by $\ln 2$. Add the three paths using the [chain rule](../BASICS/autodiff.md).

$$
\begin{aligned}
D&=G_{A2}+0.6G_{B2}\\
&\quad-G_{C2},\\
\frac{dL}{d\theta}\bigg|_0&=(\ln 2)D\\
&\approx-0.0756.
\end{aligned}
$$

Initially A2 and C2 have equal slopes, so their effects under rotation cancel. B2 contributes the remaining negative term. We modeled a parameter that changes a text direction. In a real network one parameter may affect many more images and captions. **A partial derivative diagnoses what one label asks for. It cannot predict that cell’s next move on its own.**

### How do researchers find more valid pairs?

The equal split borrows the idea of averaging a negative log probability for each positive from [Equation 2 of Supervised Contrastive Learning](https://arxiv.org/pdf/2004.11362#page=5). That paper uses same-class examples to define positives. We supplied verified image–caption pairs and computed both directions separately.

Checking every cell by hand is difficult at scale. [Equation 1 of FFF by Bulat et al.](https://arxiv.org/pdf/2405.10286#page=4) combines image–text, image–image and text–text similarities to find more pairs. A match based on two similar texts also has to pass an image–text check. [Equation 2](https://arxiv.org/pdf/2405.10286#page=6) uses a sigmoid binary decision per cell so several cells can be positive. Our equal split illustrates competition within rows and columns.

Check [Section 6, Table 4](https://arxiv.org/pdf/2405.10286#page=8). The authors pretrained ViT-B/16 on CC3M. Hold the number of additional generated captions fixed and compare zero-shot ImageNet top-1 accuracy before and after correcting negatives.

| Extra captions | Before | After | Gain |
| ---: | ---: | ---: | ---: |
| 0 | 18.6% | 21.3% | 2.7 points |
| 5 | 31.1% | 32.9% | 1.8 points |

Subtracting 18.6 from 32.9 changes both caption count and the correction rule. We cannot attribute that entire gap to correcting negatives. B1 also illustrates the risk of accepting an example whose shape matches but whose color is wrong.

Table 4 has one more pair of rows. With 1 extra caption per image, accuracy was 23.3% before correction and 26.8% after.

<div class="ai-quiz" role="group" aria-label="Separate the highest accuracy from the largest gain">
  <strong>Hold the extra caption count fixed for each comparison. Which group gained the most percentage points in top-1 accuracy after correcting negatives?</strong>
  <button type="button" data-why="32.9% is the highest final accuracy. This group also starts high, giving a gain of 32.9 − 31.1 = 1.8 percentage points.">5 extra captions</button>
  <button type="button" data-correct="true" data-why="26.8 − 23.3 = 3.5 percentage points. In order of increasing caption count the gains are 2.7, 3.5 and 1.8 points. They rise and then fall.">1 extra caption</button>
  <button type="button" data-why="This group starts lowest and gains 21.3 − 18.6 = 2.7 percentage points. Compare that gain with the one for 1 extra caption.">0 extra captions</button>
  <output aria-live="polite"></output>
</div>

### Check three claims with the standard library

The first six lines print B’s raw vector, b, the row probability for B2 and the mean loss. The next three print the number of added pairs and the A2 and B1 slopes. A central difference checks A2. Python counts from zero, so A2 is $(0,1)$. The final line tests rotating caption 2.

```python
from math import cos, exp, hypot, log, sin


def logits(b=1, middle=(3, 4), angle=0):
    texts = [(1, 0), (sin(angle), cos(angle)), (-1, 0)]
    images = [(5, 0), middle, (-5, 0)]
    return [[b * log(2) * (x*u + y*v) / hypot(x, y)
             for u, v in texts] for x, y in images]


def evaluate(z, extras=()):
    loss = 0
    grad = [[0.0]*3 for _ in range(3)]
    for by_column in (False, True):
        for i in range(3):
            cells = [(j, i) if by_column else (i, j) for j in range(3)]
            values = [z[r][c] for r, c in cells]
            w = [exp(v - max(values)) for v in values]
            ok = [r == c or (r, c) in extras for r, c in cells]
            for (r, c), weight, valid in zip(cells, w, ok):
                p = weight / sum(w)
                q = valid / sum(ok)
                loss -= q * log(p) / 6
                grad[r][c] += (p - q) / 6
    return loss, grad


for xy in [(3, 4), (4, 3)]:
    for b in (1, 2, 5):
        z = logits(b, xy)
        w = [exp(v) for v in z[1]]
        print(xy, b, round(w[1]/sum(w), 4), round(evaluate(z)[0], 4))

for extra in [[], [(0, 1)], [(0, 1), (1, 0)]]:
    z = logits()
    loss, g = evaluate(z, extra)
    print(len(extra), round(g[0][1], 4), round(g[1][0], 4))
    h = 1e-5
    z[0][1] += h
    plus = evaluate(z, extra)[0]
    z[0][1] -= 2*h
    minus = evaluate(z, extra)[0]
    assert abs((plus - minus)/(2*h) - g[0][1]) < 1e-8

before, g = evaluate(logits())
slope = log(2) * (g[0][1] + 0.6*g[1][1] - g[2][1])
shifted = logits(angle=0.01)
after = evaluate(shifted)[0]
print(round(slope, 4), round(before, 5), round(after, 5))
assert shifted[0][1] > 0 and after < before
```

The last three numbers should be `-0.0756`, `0.64153` and `0.64079`. Change the angle to negative 0.01. Predict the direction of change for A2 and for the loss, then reverse both comparisons in the final assertion to check.

[How images are encoded](vision.md) · [Review cross-entropy](../BASICS/information.md) · [Retrieve text by vector](rag.md)

<div class="dl-next" markdown>

Similarity can select an image from a set. With no candidates, how could we generate a new image?

[Learning signals and transfer](../ROUTES/dl.md#supervision) [Variational autoencoders :material-arrow-right:](vae.md)

</div>
