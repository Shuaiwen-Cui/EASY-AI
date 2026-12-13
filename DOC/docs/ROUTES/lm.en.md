# Large Models

<div class="route-lead" markdown>

![](../static/images/chapters/10.svg)

**How does a language model turn conditional probabilities into a sequence?**

Given a prefix, a model produces a distribution over the next token. Training changes that distribution, decoding selects a token and the inference system determines the cost. Retrieval and tools connect generation to evidence and verifiable actions.

[Start with tokens :material-arrow-right:](../BASICS/28.md) [Inside a tiny decoder](../BASICS/decoder.md) [Find diagrams](../BASICS/index.md?subject=lm#find)

</div>

<span id="section-2"></span><span id="transformers-and-generation"></span>

## Transformers and generation { #generation }

Trace text into vectors and context through causal attention. Align predictions with targets, then compare training losses with generation decisions in one decoder.

<!-- lm-list BASICS/28.md -->

<span id="section-3"></span><span id="scaling-and-adaptation"></span>

## Scaling and adaptation { #adaptation }

Pretraining learns token distributions. Supervised fine-tuning can restrict target positions. Preference learning compares responses. Use the compute budget to reason about scale, data and trainable parameters.

<!-- lm-list TOPICS/scaling.md -->

<span id="section-4"></span><span id="inference-efficiency"></span>

## Inference efficiency { #inference }

Every step reads the context. Which results can be reused, what data can move less often, and when might an approximation change the answer?

<!-- lm-list TOPICS/attention.md -->

<span id="section-1"></span><span id="ai-infra-from-one-token-to-many-users"></span>

## Serving language models { #serving }

Each conversation needs space for a growing cache. Can a long prompt be processed without stalling active replies? Check [goodput](../INFRA/goodput.md) to count requests that finish on time.

<!-- lm-list INFRA/paging.md -->

<span id="section-5"></span><span id="retrieval-tools-and-evaluation"></span>

## Retrieval, tools and evaluation { #evaluation }

Retrieval determines which evidence reaches the context. Tools can change external state. Constrained decoding restricts the output space. Evaluate evidence, execution and selection separately.

<!-- lm-list TOPICS/rag.md -->
