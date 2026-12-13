# Why can free cache space fail to admit a request?

Generation retains past keys and values for each active sequence. [KV caching](../TOPICS/kvcache.md) explains the compute savings. Now many sequences grow and leave at different times. How should a server allocate that memory?

## Empty slots and allocatable pages { #intuition }

Shrink KV capacity to 24 token slots. A, B and C hold 3, 5 and 6 tokens. D needs 4. Each outline is one page assigned to one request without prefix sharing. Crosses are spare slots owned by that request. Dots belong to free pages.

<div data-ai-demo="paging" data-autoplay="true"></div>

With pages of size 8, each request occupies one page. Only 14 slots hold data, leaving 10 inside allocated pages. With size 4, the three requests occupy five pages, leaving one for D.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With page size 4, how many slots are stranded inside the three allocations?</strong>
  <button type="button" data-why="4 of those form a free page.">10</button>
  <button type="button" data-correct="true" data-why="They leave 1, 3 and 2 slots.">6</button>
  <output aria-live="polite"></output>
</div>

## Convert tokens to bytes { #derive }

For page size $B$, a request of length $L_i$ reserves $B\lceil L_i/B\rceil$ slots. Round each separately. Its final page wastes at most $B-1$ slots. A page table maps consecutive logical positions to potentially scattered physical pages, avoiding full maximum-length reservation.

Assume 32 layers, 8 KV heads per layer, head dimension 128 and 2 bytes per scalar. K and V cost $2\times32\times8\times128\times2$ bytes per token, or 131072 bytes, equal to 128 KiB. Our 24 slots total 3 MiB. Real budgets also account for weights, temporary storage and page tables.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Keeping query heads fixed, what if KV heads drop from 8 to 4?</strong>
  <button type="button" data-correct="true" data-why="Each position stores half as many keys and values.">Halves</button>
  <button type="button" data-why="The cache stores K and V.">Unchanged</button>
  <output aria-live="polite"></output>
</div>

## Why not one token per page? { #research }

Smaller pages reduce slack but need more mappings and allocations. Kernel access efficiency matters too. Identical prefixes can share pages provided diverging writes cannot overwrite one another. Hold length distributions fixed and report waiting time alongside throughput.

See [PagedAttention](https://arxiv.org/abs/2309.06180). Next consider [when to admit new requests](prefilling.md).

## Check the arithmetic in Python

```python
from math import ceil
for b in (1, 2, 4, 8):
    reserved = sum(b * ceil(n / b) for n in (3, 5, 6))
    free = 24 - reserved
    print(b, reserved - 14, free, free >= b * ceil(4 / b))
```
