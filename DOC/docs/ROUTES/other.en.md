# Other

<div class="route-lead" markdown>

![](../static/images/chapters/12.svg)

**What systems connect training to deployment?**

Follow data, compute, communication and serving to reason about speed, memory and deadlines. Also explore reasoning, applications and indexes.

[Start AI Infra :material-arrow-right:](../INFRA/profile.md) [Concept glossary](../BASICS/terms.md)

</div>

## AI Infra · AI infrastructure

1. **Locate the bottleneck.** Use a [training trace](../INFRA/profile.md), [GPU limits](../INFRA/roofline.md) and [prefetching](../INFRA/prefetch.md).
2. **Scale training.** Trace [gradient synchronization](../INFRA/collective.md), budget [memory](../INFRA/sharding.md), choose [parallelism](../INFRA/pipelinepp.md) and test [recovery](../INFRA/recovery.md).
3. **Evaluate service quality.** Compare [KV paging](../INFRA/paging.md) and [prefill scheduling](../INFRA/prefilling.md), then measure [goodput](../INFRA/goodput.md).

## Reasoning from rules

[Constraint satisfaction](../PRINCIPLES/constraints.md) asks which assignments work. [Path search](../BASICS/31.md) attaches costs to actions and compares routes to a goal. [Game trees](../PRINCIPLES/game.md) introduce an opponent. Why should an opponent and a random event combine scores differently?

<!-- easy-ai-route -->
