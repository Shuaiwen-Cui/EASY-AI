# Transfer learning and the limits of frozen features

Suppose a frozen encoder maps two inputs to the same $z$ but a new task requires different labels. Any deterministic head that sees only $z$ must return the same prediction. Check information retention first and linear separability second.

## Compress four inputs onto one line { #intuition }

Use $x=\pm1$ for color and $y=\pm1$ for shape. An encoder compresses them to a number $z$. The head reads only $z$ and predicts positive for nonnegative values. Start at $t=0$ with a frozen representation. Raising $t$ simulates adapting it to the new task.

<div data-ai-demo="transfer" data-autoplay="true"></div>

All rows share one horizontal scale. Vertical separation only identifies the inputs. Vertically aligned dots give the head identical numbers. The signs inside the dots are the new labels.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At t = 0 can a more complex head exceed 50%?</strong>
  <button type="button" data-why="A deterministic function returns the same result on identical inputs.">Yes, add nonlinearity</button>
  <button type="button" data-correct="true" data-why="Each representation value contains equal numbers of both classes.">No</button>
  <output aria-live="polite"></output>
</div>

## Lost information or a limited readout? { #derive }

This is the same limitation as [two masks producing one pooled map](../DEEP_LEARNING/readout.md#derive). Choose two images with different target labels and compare their frozen features layer by layer. If pooling erases their difference, try attaching a head before pooling. If the features remain distinct, examine the capacity of the head.

The four values are $-1,1-2t,2t-1,1$. At $t=0$ each group of identical $z$ contains one positive and one negative. Any deterministic classifier of $z$ alone gets at most two correct. This bounds the frozen representation.

At $t=0.2$ the labels in sorted order are negative, positive, negative, positive. The values are distinct. A lookup table could solve the four cases but one threshold cannot separate alternating labels. The plotted zero threshold still gets two correct. **A weak linear probe alone cannot establish information loss.**

At $t=0.5$ the middle points coincide at zero. The positive tie rule yields three correct. Above 0.5 the new task is perfect but the old sign rule regresses. This manually chosen path illustrates a forgetting mechanism. Actual fine-tuning follows gradients.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Where can a flexible head separate all four samples?</strong>
  <button type="button" data-correct="true" data-why="All four values differ.">t = 0.2</button>
  <button type="button" data-why="Opposite answers have been merged.">t = 0</button>
  <output aria-live="polite"></output>
</div>

## Where to start with few labels? { #research }

Compare simple and flexible heads with the encoder frozen. Then unfreeze progressively on the same split, checking validation loss on both tasks. Perfect table lookup can fail on held-out data. Check whether [augmentation](../TOPICS/augmentation.md) removed target distinctions too.

## What changes when the same convolutional network is unfrozen? { #adaptation }

Start from epoch 20 of the [digit classifier](../BASICS/26.md#trained). Mask the middle two columns. Labels stay fixed while inputs shift, a form of domain adaptation. Both methods use the same 48 new images, batch order and fresh Adam optimizers at 0.01. Evaluate on paired clean and masked versions of 64 further images. Both groups are separate from the earlier training and validation images.

<div data-ai-demo="adaptcnn" data-autoplay="true"></div>

Teal counts correct clean predictions and orange counts correct masked predictions. The norm $\|\Delta K\|$ is the square root of the sum of squared changes in the four convolution kernels. Freezing updates the head while holding the kernels and convolution biases fixed. Full fine-tuning lets [convolution gradients](../BASICS/25.md#overlap) alter local features.

Full fine-tuning gets 2 more masked images correct at epoch 2 but 1 fewer at epoch 4. Both reach 62 at epoch 12, while only full fine-tuning changes the kernels. Equal counts need not mean identical errors. One run cannot establish a universal winner. Select stopping time on separate validation data before reporting test performance.

## Check the arithmetic in Python

```python
from itertools import product
for t in (0, 0.5, 1):
    old = new = 0
    for x, y in product((-1, 1), repeat=2):
        z = (1 - t) * x + t * y
        pred = 1 if z >= 0 else -1
        old += pred == x
        new += pred == y
    print(t, old, new)
```

<div class="dl-next" markdown>

An old representation constrains a new task. What distinctions survive if captions supervise image features?

[Learning signals and transfer](../ROUTES/dl.md#supervision) [Image and text with CLIP :material-arrow-right:](../TOPICS/clip.md)

</div>
