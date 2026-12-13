# From feature maps to classification, localization and segmentation

One feature map can support a class, a bounding box or a pixel mask. Translating an object within the frame usually preserves its class but should move its box and mask. Compare the three outputs on identical inputs to see which spatial information survives pooling.

## Read one feature map three ways { #intuition }

Reuse the $4\times4$ [CNN feature map](../BASICS/26.md#figure-b26). In this controlled experiment, an upstream network has already turned foreground into 9 and background into 1. We study only the readout. Each image contains at most one object.

Take the maximum of every nonoverlapping $2\times2$ window. Any value above 5 in the coarse map signals an object. Expand each positive cell back to its four original cells to predict foreground. Draw the smallest axis-aligned rectangle around it to get a box. Dots show foreground and outlines show boxes, with truth on the left and predictions on the right.

<div data-ai-demo="pixelhead" data-autoplay="true"></div>

Keep the peak in the top left and choose the coarse rule. A point and an L both activate only the first window. The prediction stays fixed as the truth changes.

| True foreground | Object present? | Box IoU | Mask IoU | Pixel accuracy |
| --- | --- | --- | --- | --- |
| One point | Yes | $1/4$ | $1/4$ | $13/16$ |
| Three-cell L | Yes | $1$ | $3/4$ | $15/16$ |

The L and the full square have identical extents. The boxes coincide, yet the prediction colors one extra cell. **A box records extent. A mask records shape inside that extent.**

<div class="ai-quiz" role="group" aria-label="The true L has three cells and the predicted square has four. What is mask IoU?">
  <button type="button" data-why="The intersection has three cells and the union four." data-correct="true">3/4</button>
  <button type="button" data-why="The boxes agree, but the predicted mask has one extra cell.">1</button>
  <output aria-live="polite"></output>
</div>

## How does the output shape determine the loss? { #derive }

Start with features of shape $H\times W\times C$ and $K$ classes. A classifier can average over space, then use a linear layer to turn $C$ numbers into $K$ scores. Swapping two spatial positions makes no difference to this readout.

For segmentation, reuse a linear layer at each location. This is a $1\times1$ convolution producing $H\times W\times K$ scores. Let $f_{ij}$ be the local features and $y_{ij}$ the class at a labeled pixel. With labels everywhere,

$$
\begin{aligned}
p_{ij} &= \operatorname{softmax}(W_c f_{ij}+b),\\
L &= -\frac{1}{HW}\sum_{i,j}\log p_{ij,y_{ij}} .
\end{aligned}
$$

The equation assumes aligned grids. A $2\times2$ prediction must first be aligned to the label grid. **Upsampling restores size, but it cannot undo an information loss.** The point and L give the same coarse map. Every deterministic decoder receiving only that map must return the same prediction for both.

### Why can accuracy favor a poor prediction?

Write $S$ for the true foreground cells and $P$ for the predictions. Intersection over union is $\mathrm{IoU}=|S\cap P|/|S\cup P|$. For box IoU, replace the sets by their bounding rectangles. The demo leaves IoU undefined if both sets are empty.

With one foreground cell, predicting background everywhere gets 15 cells right, beating the coarse rule's 13. It also misses the only object. The training loss uses probabilities. Pixel accuracy counts every cell. Foreground IoU considers only cells marked positive by at least one side.

<div class="ai-quiz" role="group" aria-label="One cell is foreground. What are accuracy and foreground IoU if all predictions are background?">
  <button type="button" data-why="Correct background cells are outside the foreground union.">15/16 and 15/16</button>
  <button type="button" data-why="Every background cell is correct. The only foreground cell is missed." data-correct="true">15/16 and 0</button>
  <output aria-live="polite"></output>
</div>

**Can Dice and IoU disagree?** For two binary masks with nonempty union, let $J$ denote foreground IoU. Dice counts foreground in each mask separately, doubling the shared count.

$$
D=\frac{2|S\cap P|}{|S|+|P|}=\frac{2J}{1+J}.
$$

The L has three cells and the predicted square has four, giving $D=6/7\approx0.86$. On one image, higher $J$ always means higher $D$. Averaging per image can reverse the ranking. Try two models with IoUs $(1,0)$ and $(0.45,0.45)$ on two images. The first wins on mean IoU and the second on mean Dice.

## How can fine detail bypass pooling? { #research }

Switch to fusion. The coarse map proposes windows. Retain cells whose original response also exceeds 5. This distinguishes the point from the L. Here the fine features deliberately match the labels perfectly, illustrating what is possible **when details survive**. Real textures can also trigger strong responses, so fusion needs to be learned.

[FCN skip connections](https://arxiv.org/pdf/1411.4038#page=5) combine deep semantic predictions with higher-resolution predictions from earlier layers. Compare the bypass in a [residual block](../BASICS/26.md). Here the aim is to recover spatial detail.

- **Translate by one cell.** The class can stay fixed, but the mask should move. Within a window, the coarse prediction cannot follow.
- **Two touching objects of the same class.** Perfect semantic labels may still leave it unclear which pixels belong to which object. Instance segmentation tracks separate identities.

### From semantic masks to instance matching { #instances }

Hold an 8 by 6 foreground fixed. The true split follows column 4. Move the predicted boundary across the image. Teal and orange distinguish two instances of one class. The third panel discards identity, so foreground IoU stays at 1.

<div data-ai-demo="matchmask" data-autoplay="true"></div>

Rows of the final matrix represent true instances and columns represent predictions. Each $M_{ij}$ is a pairwise mask IoU. A prediction can match at most one true instance. With two slots there are two possible assignments. Underlines mark the higher total.

$$
\begin{aligned}
A&=M_{11}+M_{22}\\
B&=M_{12}+M_{21}\\
S&=\max(A,B)/2
\end{aligned}
$$

Swap IDs at column 4 and matching still gives a perfect result. At column 8 the objects merge. An empty prediction scores zero. The merged mask has IoU $1/2$ with either object but can only match one. Thus $S=1/4$. This illustrative average separates ID changes from geometric errors. Actual instance segmentation must also handle differing counts, confidence and misses, as in [detection](../TOPICS/detection.md).

## How do detail and noise reach the prediction together? { #multiscale }

Relax the assumption of a perfect fine map. A $12\times12$ binary mask contains a large object of 48 pixels and a small one of 4. Add a fixed draw of uniform noise to obtain fine scores $F$. Replace each non-overlapping $3\times3$ block by its mean to form $C$. The weight $\alpha$ controls the contribution of fine detail.

$$
\begin{aligned}
S&=(1-\alpha)C+\alpha F\\
\hat y&=\mathbf 1[S\ge 0.5]
\end{aligned}
$$

<div data-ai-demo="multiscale" data-autoplay="true"></div>

The outline marks the small object. Colors in the first three panels saturate at 0 and 1. Computations use the full scores. The last panel distinguishes misses from false positives. The curve plots foreground IoU against fine weight in steps of 5 percentage points.

- **Noise 0.** The small object spans two blocks with 2 foreground pixels each. The coarse score of $2/9$ misses all four. The fine score there is 1. Solving $(1-\alpha)2/9+\alpha\ge 1/2$ gives $\alpha\ge 5/14$. Compare 35% with 40%.
- **Noise 0.65.** Raising the weight from 75% to 100% keeps 3 hits on the small object but increases false positives from 4 to 12. Foreground IoU falls from $47/56$ to $45/64$. Fine features recover boundaries and also pass through strong background responses.

This controlled comparison fixes the input and threshold. Real networks learn features and how to combine scales. Check overall IoU alongside recall by object size and boundary errors. The best weight on one image need not transfer.

### What do different skip connections preserve? { #pyramid }

Take a 12-cell profile $F$ with a unit peak on zeros. Max pool pairs and replicate each maximum to get $C$. Move the peak and compare the two scores in the same window.

<div data-ai-demo="fusionpath" data-autoplay="true"></div>

Using only $C$ loses the order within the pair. Equal fusion uses $(F+C)/2$. Concatenation followed by channel projection here uses $0.8F+0.2C$. These are prescribed weights. An equal projection reproduces the second mode. **Concatenation preserves a choice. Learning to exploit detail is a separate problem.**

| Architecture | Merge | Consequence |
| --- | --- | --- |
| [ResNet](../BASICS/26.md) | Add aligned tensors | Learn a correction with a direct gradient path |
| U-Net | Concatenate encoder and upsampled decoder features | Later convolutions access detail and context separately |
| FPN | Add upsampled deep features to lateral projections | Predictions can use multiple resolutions |

This comparison isolates whether sources remain distinguishable before mixing. Real FPN lateral projections can learn weights before addition. Compare the [patch projection in ViT](../TOPICS/vision.md). When all accessible paths map two inputs to identical features, deterministic readout cannot recover their difference.

### Reproduce the metrics with sets

The columns show true positions, box IoU, mask IoU and pixel accuracy. Move the missing corner of the L and predict which numbers stay fixed.

```python
def box(mask):
    rows, cols = zip(*(divmod(i, 4) for i in mask))
    return {4*r+c for r in range(min(rows), max(rows)+1)
                  for c in range(min(cols), max(cols)+1)}

def iou(a, b):
    return len(a & b) / len(a | b)

def predict(mask):
    # Map each active cell to the upper-left index of its pooling window.
    starts = {8*(i//8) + 2*((i%4)//2) for i in mask}
    return {start+d for start in starts for d in (0, 1, 4, 5)}

for truth in ({0}, {1}, {0, 1, 4}):
    pred = predict(truth)
    acc = 1 - len(pred ^ truth)/16
    print(sorted(truth), iou(box(truth), box(pred)), iou(truth, pred), acc)
assert predict({0}) == predict({1}) == predict({0, 1, 4})
assert iou({0}, set()) == 0
```

<div class="dl-next" markdown>

A semantic mask identifies classes. How can we localize neighboring instances of the same class while avoiding duplicate boxes?

[Prediction targets and outputs](../ROUTES/dl.md#outputs) [Object detection :material-arrow-right:](../TOPICS/detection.md)

</div>
