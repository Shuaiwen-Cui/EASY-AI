# Training loss is 0.008. Why does a background swap break every prediction?

An arrow points left or right. Compress the image to two numbers. A positive direction signal $x$ means right, a negative one left. Positive $b$ means a bright background, negative means dark. The label depends only on $x$. In training, all right arrows happen to have bright backgrounds.

Combine [backpropagation](../DEEP_LEARNING/backprop.md), [training loops](22.md) and [augmentation](../TOPICS/augmentation.md). Find the first update that makes the network depend on background.

## Reverse the association in validation { #intuition }

Fix a right-facing arrow. Darkening the background changes only $b$ and preserves the answer. A horizontal flip changes the sign of $x$ and the answer becomes left. The first intervention tests background reliance while keeping the label fixed.

| Data | Right, label 1 | Left, label 0 |
|---|---|---|
| Train | (1, 2), (0.5, 2) | (−1, −2), (−0.5, −2) |
| Validation | (0.9, −1.8), (0.4, −1.8) | (−0.9, 1.8), (−0.4, 1.8) |

Read $x$ horizontally and $b$ vertically. Teal means right, orange left. Solid circles are original training examples. Diamonds are validation cases. The purple line marks probability 0.5. Points to its right predict right. Red rings mark validation errors.

<div data-ai-demo="fitnet" data-autoplay="true"></div>

At step zero the boundary is vertical. Moving vertically changes only the background and leaves the prediction intact. By step one training loss falls but validation loss rises from 0.4271 to 0.4953. At step 40 the network gets all four training cases right and all four diamonds wrong. Curves use mean loss recomputed **after each update**, starting with the initial weights at zero.

Choose reversed backgrounds. Each training case gains a copy with its background flipped and its label intact, shown as a ring. Both runs use the same initialization, learning rate and update count. The teal curve always measures loss on the original four. Each augmented update uses eight examples and costs more computation.

<div class="ai-quiz" role="group" aria-label="Which check isolates reliance on background?">
  <strong>Which check isolates reliance on background?</strong>
  <button type="button" data-why="More updates keep the two cues coupled.">Double the updates</button>
  <button type="button" data-why="Either change could explain a reversal.">Reverse both cues</button>
  <button type="button" data-correct="true" data-why="The label stays fixed. A prediction change reveals sensitivity.">Keep the arrow and change only the background</button>
  <output aria-live="polite"></output>
</div>

## Which multiplication tilts the boundary? { #derive }

Each of two ReLUs has input weights $a_j,c_j$ and output weight $v_j$, without biases. Initialize them at $(1,0,1)$ and $(-1,0,-1)$.

$$
\begin{aligned}
h_j&=\max(0,a_jx+c_jb),\\
z&=\sum_j v_jh_j,\\
p&=\sigma(z).
\end{aligned}
$$

Initially $z=\max(0,x)-\max(0,-x)=x$. Starting with correct but uncertain predictions isolates the effect of training. Binary cross-entropy has score derivative $p-y$. The [chain rule](06.md) gives this single-example gradient for a background weight.

$$
\begin{aligned}
g_j&=\mathbf 1[a_jx+c_jb>0],\\
\frac{\partial L}{\partial c_j}&=(p-y)v_jg_jb.
\end{aligned}
$$

Take $(1,2,1)$. The first unit is active and $p\approx0.7311$. The gradient is $(0.7311-1)\times1\times2\approx-0.5379$. The next example contributes about $-0.7551$. Both left arrows contribute zero to this unit. Average all four and use learning rate 0.4 to get $c_1\approx0.1293$ after one update. **Cross-entropy still rewards more confident correct predictions even with perfect accuracy.**

At $c_j=0$, copies with opposite backgrounds have equal scores and opposite background gradients. A full-batch update cancels them. Keeping pairs together preserves near-zero background weights. Separate mini-batches can break this cancellation because the second gradient sees updated weights.

<div class="ai-quiz" role="group" aria-label="At initialization, add the first unit’s background gradients for (1, 2, 1) and (1, −2, 1) in one batch.">
  <strong>At initialization, add the first unit’s background gradients for (1, 2, 1) and (1, −2, 1) in one batch.</strong>
  <button type="button" data-correct="true" data-why="Opposite backgrounds multiply identical factors.">0</button>
  <button type="button" data-why="The second contribution is positive.">−1.0758</button>
  <button type="button" data-why="That is the first example alone.">−0.5379</button>
  <output aria-live="polite"></output>
</div>

## Which model should we keep? { #research }

Fix forty full-batch updates in advance and compare the two runs by validation cross-entropy. This split deliberately measures **robustness to a reversed association**. A validation set with the same bias as training could hide the problem.

```python
from math import exp, log1p
from statistics import mean

# (contrast, background, label)
train = [(1, 2, 1), (0.5, 2, 1), (-1, -2, 0), (-0.5, -2, 0)]
valid = [(0.9, -1.8, 1), (0.4, -1.8, 1), (-0.9, 1.8, 0), (-0.4, 1.8, 0)]
test = [(0.8, 1, 1), (0.6, -1.5, 1), (-0.8, -1, 0), (-0.6, 1.5, 0)]

def forward(net, x, b):
    return sum(v * max(0, a*x + c*b) for a, c, v in net)

def loss(net, rows):
    return mean(log1p(exp((1-2*y) * forward(net,x,b))) for x,b,y in rows)

def fit(augment):
    rows = train + (flip_background(train) if augment else [])
    net = [[1.,0.,1.], [-1.,0.,-1.]]
    for step in range(41):
        if step in (0, 1, 10, 40):
            print(augment, step, round(loss(net,train), 4), round(loss(net,valid), 4))
        if step == 40:
            break
        grads = [[0.,0.,0.] for _ in net]
        for x,b,y in rows:
            d = (1/(1+exp(-forward(net,x,b))) - y) / len(rows)
            for g,(a,c,v) in zip(grads, net):
                h = max(0, a*x + c*b)
                if h > 0:
                    g[0] += d*v*x
                    g[1] += d*v*b
                    g[2] += d*h
        net = [[w - 0.4*g for w,g in zip(unit,grad)] for unit,grad in zip(net,grads)]
    return net

def flip_background(rows):
    return [(x,-b,y) for x,b,y in rows]

models = [fit(False), fit(True)]
winner = min(models, key=lambda model: loss(model,valid))
print([int(forward(winner,x,b) >= 0) for x,b,y in test], round(loss(winner,test), 4))
```

This standard-library program accumulates all gradients before updating. At step 40 validation losses are about 1.7555 and 0.0906. Select the augmented model. On four untouched test points with mixed backgrounds, classes are 1, 1, 0, 0 and mean loss is about 0.0506. This checks only these four cases.

**Apply the diagnostic elsewhere.** Try to fit a small fixed batch. If training loss stalls, check label alignment, gradients and parameter updates. If training improves while validation deteriorates, group errors by background, source or time. Run a paired check changing only the background. Save a copy of the best validation weights and preprocessing rules. Reload them and check predictions on a fixed batch. With Dropout or BatchNorm, distinguish [training and evaluation](24.md).

If background itself defines the label, reversing it creates mislabeled examples. Revisit [augmentation assumptions](../TOPICS/augmentation.md) and [background cues in image–text learning](../TOPICS/clip.md).

<div class="dl-next" markdown>

We supplied arrow direction as a feature. Given only pixels, how could neighboring intensities reveal an edge?

[Training and diagnosis](../ROUTES/dl.md#training) [Convolution :material-arrow-right:](25.md)

</div>
