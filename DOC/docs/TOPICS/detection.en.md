# Object detection, non-maximum suppression and average precision

Moving from [localization](../DEEP_LEARNING/readout.md) to detection gives a variable-size set of predictions. Each contains a class, a box and a confidence score. High overlap can indicate duplicate predictions or distinct nearby instances.

Fix the scores and vary the non-maximum suppression (NMS) threshold. Track both surviving duplicates and suppressed neighboring objects.

## Delete the duplicates first { #intuition }

The figure shows a 100×60 photo with two cats. Dashed outlines mark their true positions. The detector outputs 5 boxes with scores from 0.40 to 0.95. Solid violet boxes are kept and dashed grey boxes are deleted. Drag the threshold $t$, then change how far apart the cats are.

<div data-ai-demo="b26d" data-autoplay="true"></div>

How much two boxes overlap is measured by **intersection over union** (IoU): the area they share divided by the area they cover together. It is 1 when the boxes coincide and 0 when they do not touch.

**Non-maximum suppression** (NMS) starts from the highest score and works down the list. A box whose IoU with any kept box exceeds $t$ is treated as a duplicate and deleted. Otherwise it is kept. Each bar on the right is that largest IoU, and bars that cross the dashed orange line are deleted.

When the cats are far apart, any threshold up to 0.5 works. When they overlap, the best box on the right cat (0.90) overlaps the top box by 0.42. With a threshold of 0.3 it is deleted as a duplicate. Above 0.6, the same cat keeps more than one box.

<div class="ai-quiz" role="group" aria-label="Lowering the threshold">
  <strong>The two cats overlap. What happens if the NMS threshold drops from 0.5 to 0.3?</strong>
  <button type="button" data-why="The 0.90 box has IoU 0.42 with the top box. That exceeds 0.3, so it is deleted as a duplicate." data-correct="true">The box on the right cat is deleted</button>
  <button type="button" data-why="A lower threshold deletes more. Duplicates can only become fewer.">More duplicates remain</button>
  <button type="button" data-why="Nothing changes when the cats are far apart. Here the IoU of 0.42 falls between 0.3 and 0.5.">Nothing changes</button>
  <output aria-live="polite"></output>
</div>

## How are IoU, NMS and AP computed? { #derive }

**Where do the boxes come from?** Separate matching in training from suppressing duplicates at inference. Suppose one candidate is matched to a cat and another to background. Let $p$ be the probability of a cat and $b$ the normalized coordinates of the predicted box. Only a cat match has a target box $b^*$. In this binary example, $L_1$ applies to a cat match and $L_0$ to background.

$$
\begin{aligned}
L_1 &= -\log p+\lambda\lVert b-b^*\rVert_1,\\
L_0 &= -\log(1-p).
\end{aligned}
$$

For a cat, take $y=1,p=0.8$, a sum of absolute coordinate errors of $0.1$ and $\lambda=2$. The loss is about $0.223+0.2=0.423$. A background candidate has no target coordinates and pays only the classification term for $y=0$. At inference, ground-truth boxes are unavailable. Suppression uses the candidates and their scores.

For boxes $A,B$ with areas written $|\cdot|$,

$$
\begin{aligned}
\mathrm{IoU}&=\frac{|A\cap B|}{|A\cup B|}\\
&=\frac{|A\cap B|}{|A|+|B|-|A\cap B|}.
\end{aligned}
$$

Take the top box $(15,11,47,45)$ and the right cat’s box $(27,13,59,47)$. The overlap runs from 27 to 47 horizontally, a width of 20, and from 13 to 45 vertically, a height of 32, for an area of 640. Both boxes are 32×34, with area 1088 each. The union is $1088+1088-640=1536$, so IoU is $640/1536\approx0.42$.

NMS takes only three steps.

1. Sort all boxes by score, highest first.
2. Move the highest-scoring box to the output and delete every remaining box whose IoU with it exceeds $t$.
3. Repeat step 2 on what is left until no boxes remain.

Real detectors run NMS separately for each class, so a cat box never deletes a dog box. A common choice of $t$ is about 0.5.

<div class="ai-quiz" role="group" aria-label="Compute an IoU">
  <strong>Two 2×2 squares have the same height. One spans x from 0 to 2 and the other x from 1 to 3. What is their IoU?</strong>
  <button type="button" data-why="This divides the overlap of 2 by one box’s area of 4. The denominator should be the union, 4 + 4 − 2 = 6.">1/2</button>
  <button type="button" data-why="The overlap is 1×2, area 2. The union is 4 + 4 − 2 = 6, so IoU = 2/6 = 1/3." data-correct="true">1/3</button>
  <button type="button" data-why="2/3 divides the overlap of 2 by 3. The denominator should be the union area, 6.">2/3</button>
  <output aria-live="polite"></output>
</div>

### Does a box count as finding the cat?

The kept boxes still need to be scored. A box is a **hit** (TP) only if its IoU with some cat is at least $\tau$ and that cat has not already been claimed by a higher-scoring box. Loose boxes, second claims and boxes on the background are all false positives (FP). The figure has three cats and six boxes sorted by score.

<div data-ai-demo="b26e" data-autoplay="true"></div>

Counting down from the top score, each additional box gives one precision and one recall, which traces the PR curve of [the calibration example](../BASICS/11.md#auc-ap). The area under it is **average precision** (AP). At $\tau=0.5$ the first three boxes are all hits and AP is 1. At $\tau=0.55$ the 0.81 box has IoU of only 0.52, the third cat is never found and AP falls to 0.667.

Datasets use different values of $\tau$. PASCAL VOC uses $\tau=0.5$, written AP@0.5. COCO takes $\tau$ from 0.5 to 0.95 in steps of 0.05, 10 thresholds in all, and averages them, written AP@[.50:.95]. The figure borrows these ten thresholds and uses all-point interpolation at each, giving 0.533. This simplified example does not reproduce the full COCO evaluation procedure. **mAP** then averages over all classes.

### Why can one cat increase recall only once? { #verify }

Record the first valid match per cat in confidence order. Each adds 1/3 recall. Multiply by the best precision at that rank or later and sum. This is an all-point interpolation example.

```python
from statistics import mean

# Sorted by confidence: best IoU and matching object ID
boxes = [(0.91, 0), (0.78, 1), (0.52, 2), (0.60, 0), (0.35, 2), (0, -1)]

def ap(tau):
    used, precisions, hit_ranks = set(), [], []
    for rank, (iou, obj) in enumerate(boxes, 1):
        if obj >= 0 and iou >= tau and obj not in used:
            used.add(obj)
            hit_ranks.append(rank)
        precisions.append(len(used)/rank)
    return sum(max(precisions[r-1:]) for r in hit_ranks) / 3

scores = [ap(i/100) for i in range(50, 100, 5)]
print([round(s, 3) for s in scores])
print(round(mean(scores), 3))
```

## From anchor boxes to detectors without NMS { #research }

**Two-stage and one-stage.** [Faster R-CNN](https://arxiv.org/abs/1506.01497) first places a few preset **anchor boxes** at every position and lets the network decide which may contain an object, then classifies and refines these candidates. One-stage detectors such as [YOLO](https://arxiv.org/abs/1506.02640) output all boxes in one pass and run faster. A one-stage detector faces tens of thousands of background boxes and only a few objects, which is why [RetinaNet](https://arxiv.org/abs/1708.02002) introduced focal loss. See [class imbalance](../BASICS/11.md#imbalance) for the idea.

**Soft-NMS.** With the overlapping cats above, the trouble with NMS is that it is all or nothing: any box over the threshold is deleted. [Soft-NMS](https://arxiv.org/abs/1704.04503) instead multiplies the score of an overlapping box by a factor that shrinks as IoU grows, for example $s\leftarrow s\,(1-\mathrm{IoU})$. The right cat’s 0.90 box has IoU 0.42 with the top box, so its score becomes $0.90\times0.58\approx0.52$. The other overlapping boxes all fall to 0.36 or below after the discount, so it ranks lower but does not disappear.

**DETR.** In [DETR](https://arxiv.org/abs/2005.12872) a fixed number of query vectors each output one box, and training uses the Hungarian algorithm to pair predictions with true objects one to one. Each cat gets exactly one box and the spare queries learn to output “no object”, so inference needs no NMS.

<div class="ai-quiz" role="group" aria-label="What Soft-NMS changes">
  <strong>When two cats overlap, why does Soft-NMS keep both more easily than ordinary NMS?</strong>
  <button type="button" data-why="Soft-NMS does not change the threshold. It changes how overlapping boxes are treated.">It sets the threshold to 0.5 automatically</button>
  <button type="button" data-why="Overlapping boxes only have their scores discounted rather than being deleted, so the right cat’s box can still rank above false positives." data-correct="true">It lowers the score of overlapping boxes instead of deleting them</button>
  <button type="button" data-why="Detectors with one-to-one matching such as DETR no longer need NMS. Soft-NMS still leaves overlapping boxes to be ranked.">It stops the detector from outputting overlapping boxes</button>
  <output aria-live="polite"></output>
</div>

[Review PR curves and AP](../BASICS/11.md#auc-ap) · [Review convolutional networks](../BASICS/26.md) · [Vision Transformer](vision.md)

<div class="dl-next" markdown>

Detection matches boxes to objects. How do we train a transcriber when sounds lack frame-level labels?

[Prediction targets and outputs](../ROUTES/dl.md#outputs) [CTC alignment :material-arrow-right:](../BASICS/ctc.md)

</div>
