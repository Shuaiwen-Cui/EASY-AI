# Deep Learning

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**Which information should a network keep?**

Slide an arrow one pixel to the right. Its direction stays the same, but its mask must move. That distinction guides the choice of features, network structure and training objective.

[Start with the perceptron :material-arrow-right:](../BASICS/19.md) [Review matrix multiplication](../BASICS/matrices.md) [Find diagrams](../BASICS/index.md?subject=dl#find)

</div>

<span id="section-2"></span><span id="from-one-gradient-to-a-network-diagnosis"></span><span id="section-4"></span><span id="neural-networks"></span>

## Features and gradients { #features }

A change of coordinates can make a straight boundary sufficient. How do hidden layers build those coordinates, and how does each weight get feedback?

<!-- dl-list BASICS/19.md -->

<span id="section-1"></span><span id="ai-infra-from-one-gpu-to-a-group"></span><span id="section-5"></span><span id="training-and-debugging"></span>

## Training and diagnosis { #training }

Use gradients to fit XOR, then change the background of an image. Does the network use arrow direction or background brightness?

<!-- dl-list BASICS/22.md -->

If several devices share a batch, [how should their gradients be combined](../INFRA/collective.md) to preserve the update?

<span id="section-6"></span><span id="images-and-sequences"></span>

## Space, time and neighborhoods { #structure }

Pixels have spatial neighbors, time steps have a past, and graph nodes have edges. Trace how far a signal travels and which details disappear.

<!-- dl-list BASICS/25.md -->

## Attention and Transformers { #attention }

What if the most relevant clue is far away? Let each position choose where to read, then see why image patches also need a sense of place.

<!-- dl-list PRINCIPLES/routing.md -->

## Prediction targets and outputs { #outputs }

One image can require a class, a set of boxes or a label at every pixel. For speech, the output may be shorter than the input and its timing unknown.

<!-- dl-list DEEP_LEARNING/readout.md -->

<span id="section-3"></span><span id="what-information-survives-training"></span><span id="section-7"></span><span id="representation-learning"></span>

## Learning signals and transfer { #supervision }

When labels are scarce, a transformation, an equation of motion or a caption can guide learning. How can you test whether those features transfer?

<!-- dl-list TOPICS/augmentation.md -->

<span id="section-8"></span><span id="generative-models"></span>

## Generative models { #generation }

Move from describing an observation to sampling a new one. Compare what each model sees during training, what it predicts and how it generates.

<!-- dl-list TOPICS/vae.md -->

## Synthesis { #synthesis }

A right-facing arrow stays entirely in frame. Predict which labels each transformation must change before reading the table. Assume brightness changes never obscure the arrow.

| Change | Direction | Bounding box | Foreground mask |
| --- | --- | --- | --- |
| Shift one cell right | Still right | Move one cell right | Shift every foreground cell right |
| Flip horizontally | Now left | Reflect the left and right edges | Reverse every row |
| Change background brightness only | Unchanged | Unchanged | Unchanged |

If changing the background reverses the predicted direction, check [training correlations](../BASICS/fitnet.md). If a mask stays put after translation, compare [features before and after pooling](../BASICS/26.md#figure-b26), then check [labels during augmentation](../TOPICS/augmentation.md#targets). Both the representation and the supervision can cause the same error.

**Now ask the model to draw a right-facing arrow.** In the training images, half of the right-facing arrows are at the top and half at the bottom. A generator always draws a right-facing arrow at the top. Its direction accuracy is 100%, yet the entire lower group is missing. Position can be irrelevant to a classifier and still be part of the [distribution a generator must learn](../PRINCIPLES/adversary.md).
