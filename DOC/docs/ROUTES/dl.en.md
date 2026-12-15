# Deep Learning

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**How are features learned, and what must they preserve?**

A network maps inputs $x$ to features $h$ and then to predictions. The loss measures error. Gradients flow backward to guide parameter updates. Follow this process before comparing how images, sequences and graphs exchange information.

[Start with the perceptron :material-arrow-right:](../BASICS/19.md) [Review matrix multiplication](../BASICS/matrices.md) [Find diagrams](../BASICS/index.md?subject=dl#find)

</div>

<span id="section-2"></span><span id="from-one-gradient-to-a-network-diagnosis"></span><span id="section-4"></span><span id="neural-networks"></span>

## Features and gradients { #features }

A change of coordinates can make a straight boundary sufficient. How do hidden layers build those coordinates, and how does each weight get feedback?

<!-- dl-list BASICS/19.md -->

<span id="section-1"></span><span id="ai-infra-from-one-gpu-to-a-group"></span><span id="section-5"></span><span id="training-and-debugging"></span>

## Training and diagnosis { #training }

Follow one training run, then trace how initialization affects signals and gradients. Compare optimizer trajectories and diagnose training through residual connections, normalization and validation shifts.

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

## One transformation across tasks { #synthesis }

Let $T$ translate an object inside the frame. The same transformation imposes different constraints on different tasks.

| Task | Desired response | Where to look |
| --- | --- | --- |
| Classification | Preserve the class, $f(Tx)=f(x)$ | [Background correlations](../BASICS/fitnet.md) and [learned features](../BASICS/26.md#trained) |
| Localization | Translate the box | [Position encoding](../TOPICS/vision.md) and [label transforms](../TOPICS/augmentation.md#targets) |
| Segmentation | Translate the mask, $f(Tx)=T f(x)$ | [Pooling](../BASICS/26.md#figure-b26) and [multi-scale fusion](../DEEP_LEARNING/readout.md#multiscale) |

The first property is **invariance**. The others illustrate **equivariance**. These are desired responses. Strides, boundary padding and sampling can break the relationships in a real network.

Generation also has to recover the distribution over locations. Producing only a subset of positions can indicate [mode collapse](../PRINCIPLES/adversary.md) even when every generated image has the correct class.
