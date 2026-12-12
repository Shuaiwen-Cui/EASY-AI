---
hide:
  - toc
---

# Deep dives

Start with a question. Make a prediction in the diagram, jump to the derivation or test a claim from the original paper. Each topic includes a small example you can run locally.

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

New to models? Begin with [five dots and a sixth prediction](../BASICS/first-model.md) or use the [learning map](../index.md#map).
