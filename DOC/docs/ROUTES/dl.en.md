# Deep Learning

<div class="route-lead" markdown>

![](../static/images/chapters/7.svg)

**Can a second layer separate points a line cannot?**

Start with the four points of XOR. Watch the hidden layer change their coordinates, trace an error back to the weights, then explore images, sequences and generation.

[Start with a perceptron :material-arrow-right:](../BASICS/19.md) [Compare eight activations](../TOPICS/activations.md)

</div>

## AI Infra · From one GPU to a group

After backprop, compare [compute and bandwidth](../INFRA/roofline.md). Follow one update through [gradient synchronization](../INFRA/collective.md), [training memory](../INFRA/sharding.md) and [parallelism](../INFRA/pipelinepp.md). What should a [checkpoint](../INFRA/recovery.md) preserve?

## From one gradient to a network diagnosis

1. **Build.** After 19–21, trace a forward and backward pass in the [XOR network](../BASICS/xor.md). Check a gradient by perturbation. Revisit [matrix products](../BASICS/matrices.md) if shapes get confusing.
2. **Debug.** After 22–24, run the [background reversal test](../BASICS/fitnet.md). Explain training loss, validation loss and the boundary, then name one change worth testing.
3. **Choose an architecture.** After 25–27, count [multi-channel convolution](../BASICS/25.md#channels) parameters and explain [recurrent memory](../BASICS/27.md).
4. **Connect to attention.** Compare [attention masks](../LLM/index.md) with [vision Transformers](../TOPICS/vision.md). Determine which positions can exchange information before exploring generation, graph learning or multimodal models.

## What information survives training?

- **Sequences.** Start with [recurrent state](../BASICS/27.md), then compare [three kinds of attention](../PRINCIPLES/routing.md). Hide the future and recompute the denominator.
- **New tasks.** Follow [augmentation](../TOPICS/augmentation.md) with [transfer learning](../PRINCIPLES/transfer.md). Which inputs become indistinguishable?
- **Generation.** Compare a [VAE](../TOPICS/vae.md) and a [GAN](../PRINCIPLES/adversary.md). What signal does a generator get if it copies one pattern well and omits another?

<!-- easy-ai-route -->
