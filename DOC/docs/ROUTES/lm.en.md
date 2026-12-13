# Large Models

<div class="route-lead" markdown>

![](../static/images/chapters/10.svg)

**How can a model tell which cat is chasing the other?**

Follow a sentence from tokens through attention to next-token probabilities. Then investigate adaptation, retrieval and the memory cost of long answers.

[Start with tokens :material-arrow-right:](../BASICS/28.md) [Inside a tiny decoder](../BASICS/decoder.md) [Find diagrams](../BASICS/index.md?subject=lm#find)

</div>

<span id="section-2"></span><span id="transformers-and-generation"></span>

## Transformers and generation { #generation }

Split a sentence into tokens. Follow the context available to each token, then choose the next one from a row of scores.

<!-- lm-list BASICS/28.md -->

<span id="section-3"></span><span id="scaling-and-adaptation"></span>

## Scaling and adaptation { #adaptation }

How much model and how much data fit a training budget? With an existing model, how can a small update change its answers?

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

How can the answer be checked against evidence and used by another program? Account for repeated sampling when reporting success.

<!-- lm-list TOPICS/rag.md -->
