# Initialization, symmetry and decision boundaries

Recode [XOR](19.md) on $[-1,1]^2$ and label only the four corners. Zero training error constrains four locations. What determines how the decision boundary extends into the interior?

| $x$ | $y$ | $t$ |
| ---: | ---: | ---: |
| −1 | −1 | ■ 0 |
| −1 | +1 | ● 1 |
| +1 | −1 | ● 1 |
| +1 | +1 | ■ 0 |

Compare the predicted probabilities at $(0.25,0.25)$ across initializations.

## From training points to decision regions { #intuition }

Squares and circles mark the labels. Background color shows the prediction. Teal indicates positive probability $p$ near 1 and purple indicates values near 0. The thin contour is $p=0.5$.

<div data-xor="train">A gets two corners right after seven updates and four after eight. By step 60 the positive region is a diagonal strip from the top left to the bottom right.</div>

Select **Reset** and keep **A · Sum**. The axes are $x$ and $y$. Each step averages the gradients of all four samples and updates every parameter. The curves show positive probabilities at the top right and top left.

1. **Step 0**. Every corner gets $p=0.5$. Ties count as positive, so orange rings mark both squares as mistakes. Even a constant guess gets half the training set right.
2. **Step 7 → 8**. The squares go from about 0.5044 to 0.4997. Both cross 0.5, so the count jumps from two to four. Mean loss only drops from 0.635 to 0.621. A hit cares which side of the threshold we land on. Loss also cares how much probability went to the right answer.
3. **Step 60**. All four are still correct. Loss is down to about 0.075. Switch to **B · Diff**. Compare the corners first, then the center. Where did the colors flip?

The browser computes each step from the equations below and saves the results for replay. Changing networks keeps the step count. **A and B each have two hidden units.** The only initial difference is the sign of the two weights from the second input. **A + B** trains both pairs together in one network. **All zero** sets every parameter of a two-unit network to zero.

<div class="ai-quiz" role="group" aria-label="Reading the curves">
  <strong>The training count stays at four from step 8 to step 60. Has the network stopped changing?</strong>
  <button type="button" data-why="The count only checks the side of the threshold. The top right probability falls further while staying below the threshold.">Yes. All labels are correct.</button>
  <button type="button" data-correct="true" data-why="The curves keep moving apart. More probability goes to the correct label and cross-entropy drops.">No. Probabilities and mean loss keep changing.</button>
  <button type="button" data-why="Only four labels contribute to training. The other positions visualize current predictions and never enter the gradient.">No. Each update adds more training examples.</button>
  <output aria-live="polite"></output>
</div>

## Derive the first update and inspect the second { #derive }

### Projection directions of the hidden units

Each hidden unit takes $x,y$, multiplies them by weights $a_j,b_j$ and adds a bias $d_j$. The [tanh activation](../TOPICS/activations.md) squeezes the result into $(-1,1)$. The output layer multiplies each signal by $v_j$, sums the results and adds $c$. A sigmoid turns this score into a probability.

$$
\begin{aligned}
r_j&=a_jx+b_jy+d_j,\\
h_j&=\tanh(r_j),\\
z&=c+\sum_j v_j h_j,\\
p&=1/(1+e^{-z}).
\end{aligned}
$$

| Initial unit | $a$ | $b$ | $d$ | $v$ |
| --- | ---: | ---: | ---: | ---: |
| A · 1 | 0.5 | 0.5 | 0.5 | 0 |
| A · 2 | −0.5 | −0.5 | 0.5 | 0 |
| B · 1 | 0.5 | −0.5 | 0.5 | 0 |
| B · 2 | −0.5 | 0.5 | 0.5 | 0 |

All networks start with $c=0$. Look at the first row. Unit 1 halves the sum of the inputs. Unit 2 takes the opposite sign. Both add 0.5, so their signals generally do not cancel.

### Why do only the output weights move first?

Use [binary cross-entropy](09.md) for one example. Hold $t$ fixed, substitute the sigmoid and differentiate with respect to $z$.

$$
\begin{aligned}
\ell&=\ln(1+e^z)-tz,\\
\frac{\partial\ell}{\partial z}&=\frac{e^z}{1+e^z}-t=p-t.
\end{aligned}
$$

Call the last difference $\delta=p-t$. Follow a path backward. Each output weight receives $\delta$ times the signal $h_j$ it read. To reach an input weight we pass through that output weight and the local slope of tanh.

$$
\begin{aligned}
\ell_{v_j}'&=\delta h_j,\quad \ell_c'=\delta,\\
q_j&=\delta\, v_j(1-h_j^2),\\
\ell_{a_j}'&=q_jx,\quad\ell_{b_j}'=q_jy,\\
\ell_{d_j}'&=q_j .
\end{aligned}
$$

**Why does the bias receive $\delta$ directly?** On one example, raising $c$ raises the score $z$ by the same amount, so $\partial z/\partial c=1$. The chain rule gives $\partial\ell/\partial c=(p-t)\times1$. For the first row the label is 0, yet the network assigns it a one-half chance of being on. The gradient is positive. Updating from that row alone would lower the bias.

The subscript on each derivative specifies the parameter. Each bar is one example’s contribution, negative to the left and positive to the right. Bars rescale to the largest absolute value of the four. Read the numbers to compare across steps.

<div data-xor="trace">On A’s first update, v₁ rises from 0 to about 0.06015. The input weight a₁ stays at 0.5. After the second update it reaches about 0.50462.</div>

Select **0 → 1** and **Output weight**. Tap the first row $(-1,-1)$. We have $r_1=-0.5$ and $h_1\approx-0.4621$. The label is 0, so $\delta=0.5$ and the contribution for $v_1$ is about $-0.23106$. Add up the four rows and divide by four.

$$
\begin{aligned}
\bar g&\approx\tfrac14(3\times(-0.23106)\\
&\qquad +0.45257)\\
&\approx-0.06015 .
\end{aligned}
$$

The learning rate is 1. Subtract the mean gradient from the old value to move $v_1$ from 0 to about 0.06015. Now compare two other parameters.

- **Output bias $c$**. The four errors are $+0.5,-0.5,-0.5,+0.5$. Each gives a push but the pushes cancel exactly.
- **Input weight $a_1$**. Switch the parameter and all four bars vanish. Backpropagation uses the old $v_1=0$, so every example already gives zero. All gradients in one update are computed at the same old parameter values.

Pick **1 → 2**. Now $v_1$ is nonzero. The four input gradients are about $-0.02397$, $+0.02300$, $-0.02300$, $+0.00551$, averaging to $-0.00462$. This puts $a_1\approx0.50462$ after step two. Follow another branching path in [automatic differentiation](autodiff.md).

**Why is All zero stuck?** On this balanced batch, the gradient of $c$ cancels. Every $h_j$ multiplying the error for $v_j$ is zero. Nothing changes on the next step. If three of the four labels were positive, the derivative for $c$ would be $0.5-0.75=-0.25$. A constant prediction could change, while the all-zero hidden units and their output weights would still receive no signal.

### The same update in hidden coordinates { #representation }

The left grid is input space. On the right the two hidden activations become coordinates. Every grid point passes through the same network. Orange marks the zero-score line $v_1h_1+v_2h_2+c=0$. At initialization all output weights vanish and every point ties, so no unique line exists.

<div data-ai-demo="hiddenmap" data-autoplay="true"></div>

In A, both units depend only on $s=x+y$, collapsing the grid to a curve. The positives coincide at $s=0$. Negatives correspond to $s=-2,2$. With an identity activation, the midpoint remains the average of the ends, so a line cannot separate it from both ends. The nonlinearity bends the midpoint away from the chord. A linear readout can now separate the classes.

Switch to B and identify the coincident samples. **Inputs mapped to the same hidden point must receive identical predictions from the same deterministic head.** To assess generalization we must also look between training points.

## Separate two rules with 100 new settings { #research }

Extend the labels to the test region. Set $xy<0$ positive and $xy>0$ negative. Exclude the axes. This is an additional assumption that the four training points cannot uniquely determine.

Both maps show step 500. Tap either map to move both crosshairs. You can also use the two sliders, with arrow keys moving 0.05 at a time. Crosses mark errors on a fixed grid. Each axis takes the values $-0.9,-0.7,\ldots,0.9$. The 100 pairs never enter training.

<div data-xor="compare">Trained on four corners, A and B each get 80 grid points right and disagree on 40. Trained on eight points, each gets 74 right and disagreements rise to 52.</div>

Hit **Reset** and try three changes in order.

| Keep fixed | Change one thing | What to check |
| --- | --- | --- |
| Four corners, A and B | Move from $(0.25,0.25)$ to $(0.25,-0.25)$ | A gives about 0.9875 at the first setting and B gives 0.0043. At the second setting the correct model switches from B to A. |
| A and B, 500 steps | **Add 4 points** at one quarter of each corner’s coordinates | Both fit the new points. Move to $(0.9,-0.1)$. A now predicts negative where it used to predict positive. Both strips narrowed. |
| Eight training points, 500 steps | Change the right map to **A + B** | Training two differently oriented pairs together gets all 100 grid points right here. |

### How symmetry limits the learned mapping

Every unit in A starts with $a_j=b_j$. It can only read $x+y$. Swapping the inputs preserves both prediction and label. Every $(x,y)$ has an equally weighted partner $(y,x)$. The difference between the two weight gradients, summed over this pair, is

$$
q_j(x-y)+q_j(y-x)=0.
$$

A full-batch update therefore preserves $a_j=b_j$. Repeat this argument in exact arithmetic and A can only ever read the sum. Consider $(0.1,0.1)$ and $(-0.3,0.5)$. Both sum to 0.2 but need opposite answers. **At least one must be wrong, however long we train.** Recheck the symmetry if you change to minibatches or perturb the starting directions. The restriction is specific to this training path. Other two-unit networks can follow different paths.

### Complementary projections and decision regions

Inspect the four rows under AB units and bias in the program output. After 500 steps on the corners, the two pairs share slope magnitude $a\approx1.6722$, bias $d\approx1.6722$ and output weight magnitude $v\approx3.3977$, rounded to four decimal places. Output weights are positive for the first pair and negative for the second, with $c$ near zero. Analyze the corresponding symmetric form.

$$
\begin{aligned}
F(s)&=\tanh(d+as)\\
&\quad+\tanh(d-as),\\
z&=v[F(x+y)-F(x-y)] .
\end{aligned}
$$

$F$ is even. For $a,d>0$ and $s>0$, we have $|d+as|>|d-as|$. The slope of tanh decreases with distance from zero, so $F'(s)<0$. With $v>0$, we have $z>0$ exactly when $|x+y|<|x-y|$. Squaring and subtracting gives $4xy<0$, precisely opposite signs. This argument applies to the symmetric formula. A perfect grid score alone only certifies those 100 comparisons.

<div class="ai-quiz" role="group" aria-label="Testing the symmetry assumption">
  <strong>Add two examples to A and keep full-batch training. Which change removes an assumption in the sum-only proof?</strong>
  <button type="button" data-why="Order does not change a mean in exact arithmetic. Swap symmetry survives.">Shuffle the data at every step.</button>
  <button type="button" data-correct="true" data-why="The gradient differences can no longer be paired off in general. Symmetry might break, depending on the gradients.">Add two distinct off-diagonal examples without their swapped partners.</button>
  <button type="button" data-why="Equal gradients stay equal when multiplied by the same learning rate. The speed of learning may change.">Halve the learning rate for every weight.</button>
  <output aria-live="polite"></output>
</div>

### Can redundant channels change a prediction? { #implicit }

Freeze the representation and train a linear readout on $(x,y,\ldots,y)$ with $m$ copies of $y$. The only constraint is to predict 1 at $(1,1)$. Probe $(1,0)$ under the additional assumption that the desired rule returns $x$.

<div data-ai-demo="copies" data-autoplay="true"></div>

Teal and orange show half squared error on the training point and probe. Bars show readout weights. With zero initialization every coordinate receives the same gradient. Let $s_t$ be the weight sum. At step size $1/8$,

$$
\begin{aligned}
a&=1-(m+1)/8\\
s_{t+1}-1&=a(s_t-1)\\
w_{j,t}&=s_t/(m+1).
\end{aligned}
$$

As the fit tends to 1, each coordinate tends to $1/(m+1)$. Equal weights minimize the squared norm at fixed sum. Descent selects the [minimum-norm interpolant](../TOPICS/descent2.md) without an explicit norm penalty. The probe reads only the first coordinate. Duplicating a feature can therefore change predictions without adding information.

This implicit bias concerns an underdetermined linear readout initialized at zero. Nonzero initialization preserves components orthogonal to the training feature. The same conclusion need not hold when learning the entire nonlinear network.

### Look for disagreements in a paper

[D’Amour et al., §5.1 and Figure 4](https://www.jmlr.org/papers/volume23/20-1335/20-1335.pdf#page=14) compare 50 ResNet-50 training runs differing only in random seed. Compare ordinary ImageNet validation with the most intense ImageNet-C corruptions. For some corruptions, accuracy varies substantially more across models. Very similar standard scores can coexist with different responses to new conditions.

Here A and B have deliberately chosen initial directions, the four corners are training data and the grid is a designed stress test. The paper compares randomized runs with separate validation data. For a further study, specify the initializations, training budget and grids in advance. Report each accuracy, pairwise disagreement rates and where the errors fall. If a grid influenced your design, reserve fresh locations for the final check.

### Reproduce the results in Python

Only the standard library is needed. The first four lines give the **pre-update** step, correct count and mean loss, then **post-update** $a_1$. The two blocks train on four and eight points. Each result lists the network, training hits, mean loss, probability at $(0.25,0.25)$ and grid hits. The code also prints the four parameter rows $[a_j,b_j,d_j,v_j]$ and $|c|$ for A + B. It uses a numerically stable form of cross-entropy.

**Check the bias first.** Set the bias to 0.2 so cancellation cannot hide a sign error. Move it by $10^{-5}$ in each direction. Estimate the slope from the change in mean loss and compare with the average of the four $\delta$ values. The output weights start at zero, so all four probabilities are about 0.549834. Two labels are 1 and two are 0. That gives a mean gradient of about 0.049834. At learning rate 1, the bias should fall to about 0.150166.

```python
from math import exp, log1p, tanh

corners = [(-1,-1,0), (-1,1,1), (1,-1,1), (1,1,0)]
extra = [(x/4, y/4, t) for x, y, t in corners]
axis = [i/10 for i in range(-9, 10, 2)]

def start(kind):
    def pair(sign):
        return [[.5, .5*sign, .5, 0], [-.5, -.5*sign, .5, 0]]
    if kind == "zero":
        return [[0]*4, [0]*4], 0
    return (pair(1) if "A" in kind else []) + (pair(-1) if "B" in kind else []), 0

def read(net, x, y):
    units, c = net
    h = [tanh(a*x + b*y + d) for a,b,d,v in units]
    z = c + sum(u[3]*r for u,r in zip(units,h))
    return h, z, 1/(1 + exp(-z))

def step(net, data):
    units, c = net
    g = [[0]*4 for u in units]
    dc = loss = hits = 0
    for x,y,t in data:
        h,z,p = read(net,x,y)
        hits += (p >= .5) == t
        loss += max(z,0) - t*z + log1p(exp(-abs(z)))
        delta = p - t
        dc += delta
        for j,(a,b,d,v) in enumerate(units):
            r = delta * v * (1 - h[j]**2)
            for i,q in enumerate([r*x, r*y, r, delta*h[j]]):
                g[j][i] += q
    n = len(data)
    new = [[w-q/n for w,q in zip(u,du)] for u,du in zip(units,g)]
    return (new,c-dc/n), hits, loss/n

units, _ = start("A")
bias, eps = 0.2, 1e-5
def mean_loss(c):
    return step((units, c), corners)[2]

g = (mean_loss(bias+eps) - mean_loss(bias-eps)) / (2*eps)
expected = 1/(1+exp(-bias)) - 0.5
updated, _, _ = step((units, bias), corners)
assert abs(g - expected) < 1e-8
assert abs((bias - updated[1]) - g) < 1e-8

def check(net):
    return [read(net,x,y)[2] >= .5 for x in axis for y in axis]

for data in (corners, corners+extra):
    result = {}
    for kind in ("A","B","AB","zero"):
        net = start(kind)
        for k in range(500):
            net,hits,loss = step(net,data)
            if len(data)==4 and kind=="A" and k in (0,1,7,8):
                print(k, hits, round(loss,5), round(net[0][0][0],5))
        _,hits,loss = step(net,data)
        if len(data)==4 and kind=="AB":
            print("AB units and bias")
            for u in net[0]:
                print([round(w,4) for w in u])
            print(round(abs(net[1]), 8))
        pred = result[kind] = check(net)
        truth = [x*y < 0 for x in axis for y in axis]
        score = sum(a==b for a,b in zip(pred,truth))
        print(kind,hits,round(loss,5),round(read(net,.25,.25)[2],5),score)
    print("disagree",sum(a!=b for a,b in zip(result["A"],result["B"])))
```

Try one more run. Set only $b_1$ in A’s first unit to 0.51. Record $a_1-b_1$ at steps 1, 8 and 500 and revisit the two points summing to 0.2. The proof no longer applies. Compute the predictions to see whether the labels are separated.

<div class="dl-next" markdown>

Breaking symmetry gives units different starting points. How large should the random weights be in a deep network?

[Training and diagnosis](../ROUTES/dl.md#training) [Weight initialization :material-arrow-right:](../DEEP_LEARNING/initialization.md)

</div>
