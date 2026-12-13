# Other

<div class="route-lead" markdown>

![](../static/images/chapters/12.svg)

**Where does time go between training and serving a model?**

AI infrastructure spans training, distributed execution and inference. Trace compute, communication and memory through one update, then measure latency and throughput from the request side. Reasoning and games explore how explicit constraints guide decision search.

[Start with a training trace :material-arrow-right:](../INFRA/profile.md) [Reasoning and games](#reasoning) [Find diagrams](../BASICS/index.md?subject=other#find)

</div>

<span id="section-1"></span><span id="section-3"></span><span id="ai-infra-ai-infrastructure"></span><span id="ai-infra-training"></span>

## Training performance { #training }

Locate the step that determines total time. Is the GPU computing, moving data or waiting for the next batch?

<!-- other-list INFRA/profile.md -->

## Distributed training { #distributed }

Multiple devices share work and exchange results. What can be split, what must be synchronized and where can training resume after failure?

<!-- other-list INFRA/collective.md -->

<span id="section-4"></span><span id="section-6"></span><span id="ai-infra-serving"></span><span id="engineering-and-evaluation"></span>

## Batching and service quality { #service }

Batching can save work while making the earliest request wait longer. Text generation also involves [caching and scheduling](lm.md#serving).

<!-- other-list BASICS/35.md -->

<span id="section-2"></span><span id="section-5"></span><span id="reasoning-from-rules"></span><span id="reasoning-and-games"></span>

## Reasoning and games { #reasoning }

First eliminate impossible assignments. [Path search](../BASICS/31.md) compares the cost of feasible choices. A game tree also considers what an opponent might do.

<!-- other-list PRINCIPLES/constraints.md -->

<span id="section-7"></span><span id="section-8"></span><span id="applications"></span><span id="book-indexes"></span>

[Course index](../BASICS/index.md) · [Explore by question](../TOPICS/index.md) · [Concept glossary](../BASICS/terms.md)
