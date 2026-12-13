# Data parallelism and gradient synchronization

Data parallelism keeps replicas of one model on different devices, each processing different samples. Independent updates can move replicas apart. How can we compute a shared update for the combined batch?

## Follow column A around a ring { #intuition }

Each row is a GPU and each column is a 1 MB gradient block. To show the arithmetic, assume each block has identical entries and display one representative. Every rank sends one block to its successor per round.

<div data-ai-demo="collective" data-autoplay="true"></div>

In column A, G0 sends 1 to G1. G1 forwards the sum 3 to G2. G2 sends 6 to G3, which adds 4 to make 10. Other columns start from different positions simultaneously. Teal marks completed reductions, purple marks copies received later.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Can every rank update a full replica after round 3?</strong>
  <button type="button" data-why="The results exist globally but are distributed.">Yes</button>
  <button type="button" data-correct="true" data-why="Each rank has one complete sum.">No</button>
  <output aria-live="polite"></output>
</div>

## Why send less than twice the gradient size? { #derive }

**ReduceScatter** leaves the summed vector distributed. **AllGather** forwards completed blocks for three more rounds, replacing partial results. Together they implement sum AllReduce. With equally sized local batches of mean gradients, divide by 4 to obtain 2.5.

For $M$ bytes split equally over $N$ ranks, each sends $M/N$ bytes per round. Each phase has $N-1$ rounds, giving sent bytes per rank of

$$
V=2(N-1)M/N.
$$

Each GPU sends 6 MB and receives 6 MB. With balanced full-duplex links, startup $\alpha$ per round and bandwidth $W$, time is approximately $2(N-1)\alpha+V/W$. Bucketing small gradients amortizes startup. Oversized buckets delay the first transfer.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Two ranks process 1 and 3 samples with gradient means 2 and 6. Global mean?</strong>
  <button type="button" data-correct="true" data-why="The sum is 2 plus 18 divided by 4.">5</button>
  <button type="button" data-why="Averaging ranks overweights the smaller batch.">4</button>
  <output aria-live="polite"></output>
</div>

### Gradient readiness and overlap { #overlapgradintro }

Purple blocks show a backward pass that produces one layer's gradient per millisecond for 8 layers. Group $b$ consecutive layers into a bucket. Synchronization can start once all its gradients are ready. Teal blocks share a serial communication stream that can run alongside computation. Each transfer costs $\alpha$ to launch plus 0.4 ms per layer.

<div data-ai-demo="overlapgrad" data-autoplay="true"></div>

Bucket $j$ becomes ready at $jb$ milliseconds. Write $E_{j-1}$ for the previous finish time and set $E_0=0$. Then

$$
\begin{aligned}
S_j &=\max(jb,E_{j-1}),\\
E_j &=S_j+\alpha+0.4b.
\end{aligned}
$$

The orange segment $E_{8/b}-8$ measures the wait after backward computation. At $\alpha=0.8$, single-layer buckets arrive every 1 ms but take 1.2 ms each, pushing the finish to 10.6 ms. With two layers per bucket each transfer fits before the next arrival, bringing the finish to 9.6 ms. Combining all eight minimizes transfer work but postpones every transfer until computation ends.

Reduce launch cost to 0.2 ms and compare the two smallest buckets. This model assumes equal layer sizes and no resource contention. Check readiness and actual overlap in a trace.

## Why might adding devices slow a step? { #research }

With fixed global batch size, compute per rank falls while rounds increase. Inspect when the slowest rank reaches synchronization and how much transfer overlaps backprop. One long sequence can leave peers waiting inside a collective even on a fast link.

A ring is one implementation. See [NCCL collective operations](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) for the semantics. Next see why [sharding](sharding.md) can keep just the reduced slice at first.

## Check the arithmetic in Python

```python
a = [[i + 1] * 4 for i in range(4)]
for t in range(6):
    sent = [(i - t) % 4 for i in range(4)]
    values = [a[i][j] for i, j in enumerate(sent)]
    for i, j in enumerate(sent):
        row = a[(i + 1) % 4]
        row[j] = row[j] + values[i] if t < 3 else values[i]
    if t in (2, 5):
        print(t + 1, a)
```
