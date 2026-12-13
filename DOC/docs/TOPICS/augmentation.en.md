# Data augmentation and label transformations

An input transform $T$ requires a task-specific rule for the target. Radius is invariant to rotation, but a half-plane label can change. A horizontal flip in [direction classification](../BASICS/fitnet.md) also requires swapping the left and right labels.

Hold the training inputs, classifier and rotations fixed. Change only the labeling rule. Locate the regions where augmentation improves coverage or introduces inconsistent supervision.

## The same rotation, two outcomes { #intuition }

The 18 solid points in the disk are training samples, all from a sector about 90° wide on the right. The model is the simplest nearest neighbor: each location takes the label of the closest training sample, and the teal and violet regions show its predictions. Each added copy rotates every sample by a further 30°. Hollow circles are these copies, and they keep the original labels. Drag the number of copies, then switch tasks.

<div data-ai-demo="b25c" data-autoplay="true"></div>

In “By radius” the label depends only on the distance from the center, with teal inside the dashed circle. Without augmentation, test accuracy is only 56%. After a full turn (11 copies), the boundary nearly traces the dashed circle and accuracy rises to 95%.

In “Top or bottom” the label depends on whether a point is in the upper or lower half. Without augmentation, accuracy is already 86%. Rotation carries upper samples into the lower half without changing their labels, so more copies mean more confusion, and accuracy falls to about one half, no better than a coin toss.

<div class="ai-quiz" role="group" aria-label="When augmentation helps">
  <strong>Why do the same rotated copies help “By radius” but hurt “Top or bottom”?</strong>
  <button type="button" data-correct="true" data-why="Radius is unchanged by rotation, so every copy’s label is correct. Top versus bottom changes under rotation, so copies that keep the original label are mislabeled.">Rotation preserves radius but not top versus bottom</button>
  <button type="button" data-why="Both tasks use exactly the same number and positions of copies. Only the labeling rule differs.">The top-or-bottom task has fewer copies</button>
  <button type="button" data-why="Both tasks use the same nearest-neighbor model. The problem lies in the copies’ labels.">The top-or-bottom model is too simple</button>
  <output aria-live="polite"></output>
</div>

## What does augmentation optimize? { #derive }

**How should a label follow an input transform $g$?** Write its target transform as $T_g$. A valid training pair is $(g x,T_g y)$. For classification we often take $T_g y=y$. The rotation experiment tests when this holds.

Let $G$ be a set of transformations, such as all rotations. Training with augmentation minimizes

$$
\mathbb E_{(x,y)}\;\mathbb E_{g\in G}\;\ell\bigl(f(g\cdot x),\,y\bigr).
$$

If $y(g\cdot x)=y(x)$ for every $g$, the label is invariant under $G$. Each copy is then a valid new sample, and the model is pushed toward a function with the same invariance. Otherwise, some of the copies $(g\cdot x,\,y(x))$ carry wrong labels.

We can count how many. Suppose sample angles are uniform around the circle and each is rotated by $\theta$ ($0\le\theta\le180^\circ$). In the top-or-bottom task, only points within $\theta$ of the horizontal line cross into the other half, a fraction of $\theta/180^\circ$. In the figure, copy $j$ is rotated by $30^\circ j$, so the mislabeled fractions over the twelve directions are

$$
\begin{array}{cccccc}
0 & \tfrac16 & \tfrac26 & \tfrac36 & \tfrac46 & \tfrac56\\
1 & \tfrac56 & \tfrac46 & \tfrac36 & \tfrac26 & \tfrac16
\end{array}
$$

which average to exactly $\tfrac12$. After a full turn, half the augmented labels are wrong and carry no information about top versus bottom, so accuracy naturally returns to about one half.

Real tasks call for the same question. In handwritten digit recognition, rotating a 6 by 180° makes a 9. In text recognition, a horizontal flip mirrors the characters. In medical imaging, left and right may correspond to different organs. Suitable transformations depend on the task, not only on the type of data.

<div class="ai-quiz" role="group" aria-label="Fraction of wrong labels">
  <strong>In the top-or-bottom task with uniformly distributed angles, you add a single copy rotated by 30°. About what fraction of its labels are wrong?</strong>
  <button type="button" data-correct="true" data-why="Points crossing into the other half make up θ/180° = 30/180 = 1/6, about 17%.">About 1/6</button>
  <button type="button" data-why="One half is the average over all twelve directions of a full turn. A single 30° copy mislabels far fewer.">About 1/2</button>
  <button type="button" data-why="Any nonzero rotation moves the points closest to the horizontal line into the other half.">0</button>
  <output aria-live="polite"></output>
</div>

### Count the points that change sides { #verify }

Use one angle per degree, offset by half a degree to avoid the boundary. This checks label flips under uniform angles. Nearest-neighbor test accuracy also depends on sample locations.

```python
angles = [i + 0.5 for i in range(360)]
rates = []
for turn in range(0, 360, 30):
    wrong = sum((a < 180) != ((a + turn) % 360 < 180) for a in angles)
    rates.append(wrong / len(angles))
    print(turn, wrong)
print(sum(rates)/len(rates))
```

### One horizontal flip, three targets { #targets }

Return to the [L in the upper-left corner](../DEEP_LEARNING/readout.md?lab=pixelhead&x=0&mode=2#figure-pixelhead). The width is 4 and column indices start at 0. Reflection maps column $c$ to $3-c$.

| Task | Before | After |
| --- | --- | --- |
| Is there foreground? | Yes | Yes |
| Columns covered by the box | 0, 1 | 2, 3 |
| Foreground cells | 0, 1, 4 | 2, 3, 7 |

Apply the same spatial transform to the photo and its mask. During resizing, colors can be interpolated, but averaging class IDs has no semantic meaning. Nearest-neighbor resampling is a common choice for discrete labels.

## Augmentation, transfer learning and self-supervised learning { #research }

**Common augmentations.** For images, random crops, flips, color jitter and occlusion (Cutout) are common. Mixup goes further, blending two images in some proportion and blending their labels in the same proportion. Audio and sensor signals often use shifts, scaling and added noise. Augmentation applies only during training, and validation and test use the original data. Sometimes several augmentations of one test image are predicted and averaged, which is called test-time augmentation.

**Transfer learning.** With few labels, borrowing a model pretrained on a large dataset usually beats training from scratch. There are two common approaches. The first freezes the pretrained backbone and trains only the final classification layer, called a linear probe. The second fine-tunes all parameters with a small learning rate. The less data you have and the closer it is to the pretraining data, the better the first approach suits. With more data or a larger difference, fine-tuning usually wins. [LoRA](lora.md) trains only a small set of low-rank parameters, which sits between the two.

**Self-supervised learning** turns augmentation itself into the training signal. [SimCLR](https://arxiv.org/abs/2002.05709) applies two random augmentations to the same image and asks the model to pull the representations of the two versions together while pushing representations of different images apart. The model learns exactly the features that are invariant to those augmentations. So a poorly chosen augmentation also makes the learned features discard information the task needs; see [self-supervised learning](selfsupervised.md).

<div class="ai-quiz" role="group" aria-label="Transfer with few labels">
  <strong>You have only 200 labeled images, and the task resembles the pretraining data. What is the safest first step?</strong>
  <button type="button" data-correct="true" data-why="Freezing the backbone and training only the classifier leaves few parameters to learn, so 200 images are unlikely to be overfit. Fine-tune with a small learning rate later if needed.">Freeze the pretrained backbone and train only the final classifier</button>
  <button type="button" data-why="Training from scratch must learn every parameter, and 200 images are far too few.">Train a network of the same size from scratch</button>
  <button type="button" data-why="A large learning rate quickly destroys the pretrained features, which is especially risky with little data.">Fine-tune all parameters with a large learning rate</button>
  <output aria-live="polite"></output>
</div>

[Self-supervised learning](selfsupervised.md) · [LoRA](lora.md) · [Generalization and regularization](../BASICS/12.md)

<div class="dl-next" markdown>

A flip tells us how a label must change. If we only see a cart at a few instants, can an equation constrain the path between them?

[Learning signals and transfer](../ROUTES/dl.md#supervision) [Physics-informed learning :material-arrow-right:](physics.md)

</div>
