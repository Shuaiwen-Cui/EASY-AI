---
hide:
  - toc
---

# Deep dives

Start with a question. Make a prediction in the diagram, jump to the derivation or test a claim from the original paper. Each topic includes a small example you can run locally.

<div class="study-jumps" markdown>

[Conformal prediction](#conformal) [LoRA](#lora) [Block attention](#attention) [Activations](#activations) [Retrieval & citations](#rag) [Diffusion](#diffusion) [Quantization](#quantization) [Vision Transformer](#vision) [MoE](#moe) [KV cache](#kvcache) [pass@k](#passk)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/conformal.svg)

<span class="study-label">01　Intervals · Conformal prediction</span>

## [You predicted 20 pages. Is 28 surprising?](conformal.md) { #conformal }

Hide one card at a time. Watch the same prediction go from a miss to a hit as you change the coverage target.

[Explore →](conformal.md#intuition) [Why the eighth score?](conformal.md#derive) [What if the group changes?](conformal.md#research)

Review　[07 · Errors](../EXPERIMENTS/two-lines.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/lora.svg)

<span class="study-label">02　Fine-tuning · LoRA</span>

## [What can two small matrices teach a model?](lora.md) { #lora }

Move a pen along a tangent. Give it a second direction and see which targets come within reach and when training still stalls.

[Explore →](lora.md#intuition) [Which factor moves first?](lora.md#derive) [Is higher rank better?](lora.md#research)

Review　[18 · Matrix rank](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/attention.svg)

<span class="study-label">03　Inference · FlashAttention</span>

## [Can you erase half the scores and still get attention right?](attention.md) { #attention }

Read one block at a time. Let the largest score arrive late and watch earlier contributions change.

[Explore →](attention.md#intuition) [How do we rescale?](attention.md#derive) [What gets cheaper?](attention.md#research)

Review　[29 · Attention](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/activations.svg)

<span class="study-label">04　Activations · Sparsity</span>

## [Eight activations, one batch of numbers](activations.md) { #activations }

Follow one probe from input to output. Why might the same 128 zeros have very different implications for computation?

[Explore →](activations.md#intuition) [What happens at zero?](activations.md#derive) [Can we drop tiny outputs?](activations.md#research)

Review　[20 · Activations](../DEEP_LEARNING/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/rag.svg)

<span class="study-label">05　Retrieval · RAG</span>

## [Why can RAG find the right sources and still get the answer wrong?](rag.md) { #rag }

Find two facts in five notices. Track them into the final answer and check what each citation actually supports.

[Explore →](rag.md#intuition) [Is recall enough?](rag.md#derive) [How did the original RAG work?](rag.md#research)

Review　[11 · Recall and precision](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/diffusion.svg)

<span class="study-label">06　Generation · Diffusion</span>

## [How do we reverse the noise?](diffusion.md) { #diffusion }

Watch two peaks blur into one. Step backward using a mean or a random draw and compare the outcomes.

[Explore →](diffusion.md#intuition) [Reverse one step](diffusion.md#derive) [Why learn the variance?](diffusion.md#research)

Review　[17 · Gaussian mixtures](../BASICS/17.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/quantization.svg)

<span class="study-label">07　Compression · Quantization</span>

## [Why can one drumbeat silence four quiet notes?](quantization.md) { #quantization }

Give a sound a limited set of levels. Follow rounding errors through one layer to see whether they grow or cancel.

[Explore →](quantization.md#intuition) [Measure layer error](quantization.md#derive) [Choose the scale](quantization.md#research)

Review　[04 · Vectors and dot products](../FOUNDATIONS/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vision.svg)

<span class="study-label">08　Vision Transformer · ViT</span>

## [Can a model tell when the roof is on the ground?](vision.md) { #vision }

Rearrange four patches of a house. Move the labels with them or keep the labels fixed and compare all 24 layouts.

[Explore →](vision.md#intuition) [Compute a row](vision.md#derive) [Which layouts tie?](vision.md#research)

Review　[26 · CNNs and pooling](../BASICS/26.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/moe.svg)

<span class="study-label">09　Mixture of experts · MoE</span>

## [Will two uses of “ball” reach the same expert?](moe.md) { #moe }

Follow a router as it chooses experts. With six tokens and six slots, find out why some tokens still miss out.

[Explore →](moe.md#intuition) [Count assignments](moe.md#derive) [Where does bias go?](moe.md#research)

Review　[15 · Ensembles](../BASICS/15.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kvcache.svg)

<span class="study-label">10　Inference · KV cache and GQA</span>

## [What can we reuse for the next token?](kvcache.md) { #kvcache }

Let the tiny decoder read a sentence, then edit the beginning. Trace the first error caused by a stale cache.

[Explore →](kvcache.md#intuition) [Size the cache](kvcache.md#derive) [What changes with GQA?](kvcache.md#research)

Review　[29 · Causal attention](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/passk.svg)

<span class="study-label">11　Generation evaluation · pass@k</span>

## [More attempts, fewer correct submissions?](passk.md) { #passk }

The right answer is on the table. Turn over another card and compare the verifier’s choice with the vote.

[Explore →](passk.md#intuition) [Count subsets](passk.md#derive) [When does it hurt?](passk.md#research)

Review　[30 · Sampling](../BASICS/30.md)

</div>

New to models? Begin with [five dots and a sixth prediction](../BASICS/first-model.md) or use the [learning map](../index.md#map).
