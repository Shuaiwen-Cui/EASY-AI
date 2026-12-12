# Can a model tell one hexagon from two triangles?

Six people form a circle and pass notes. Six others form two separate circles. You can see the difference at a glance. If each person can see only their note and ask their two neighbors, how many rounds will it take them to tell which group they are in?

Follow one message first. Then let everyone start with the same note. Finally, give each message a way to report how many steps it took to return to its starting point.

## Who receives the next message? { #intuition }

Draw people as **nodes**. Connect each pair that can exchange notes with an **edge**. This is a graph. Each node holds one number, its feature. A starts with 6. The other five nodes start with 0. Each person adds their number to those of their two neighbors and divides by 3. Everyone swaps notes simultaneously. One exchange is one layer.

<div data-graph="send">After one layer A, B and F each have 2. The others have 0. D first receives a signal at layer three, reaching 4/9.</div>

Choose **Reset**. The orange ring marks receiver B. Dashed teal lines lead to its two neighbors. Read the old numbers in the circles and the new ones on the buttons. Choose a letter to change receivers.

1. **Inspect B at layer 0.** A supplies 6, B and C each supply 0. B gets $(6+0+0)/3=2$ in the next layer. A and F also get 2. All old notes disappear together. Nobody can pass those twos on yet.
2. **Stay at layer 0 and inspect C.** Its neighbor B still holds 0. Getting $2/3$ here would mean you used B's new note a round early. Move to layer 1 to see C receiving $2/3$ next.
3. **Choose D and move to layer 2.** One signal came via B and C, the other via F and E. C and E each hold $2/3$ while D still holds 0. After one more exchange D gets $4/9$.

Count routes to check the $4/9$ at layer 3. The shortest routes from A to D use three edges, one route in each direction. Each edge multiplies the contribution by $1/3$. Together they deliver $2\times6/3^3=4/9$. With an extra layer you would also count routes with a single stay in place.

<div class="ai-quiz" role="group" aria-label="Synchronous updates">
  <strong>Choose “Neighbors only” to average just the two adjacent values. How much does A hold after two layers?</strong>
  <button type="button" data-why="A does drop to zero after one layer. B and F each receive 3 and can send a signal back next.">0</button>
  <button type="button" data-correct="true" data-why="B and F each send half of 3 back to A. C and E each receive the other 1.5.">3</button>
  <button type="button" data-why="A path that reaches B or F can keep going. The two paths toward C and E do not return to A.">6</button>
  <output aria-live="polite"></output>
</div>

## Does more depth always bring more information? { #derive }

### From three notes to a graph convolution

Let $A$ denote the adjacency matrix. A 1 in row $i$, column $j$ means those two nodes are neighbors. Stack the numbers into a column $h$. In [matrix multiplication](../BASICS/matrices.md) the dot product with row $i$ sums both neighbors. The identity matrix $I$ lets each node see itself as well. On this hexagon the update is

$$
P=(A+I)/3,\quad h'=Ph.
$$

Rows sum to 1, giving an average. Here each column also sums to 1. That accounts for exactly one copy of every old value across all destinations, so **the total is conserved**. When nodes have different numbers of neighbors, normalizing each row need not make the columns sum to one.

In [Kipf and Welling's graph convolutional network (GCN), Equation 2](https://arxiv.org/pdf/1609.02907#page=2), each node gets a row of features in a matrix $H$. Add self-loops to form $\tilde A=A+I$. Place its row sums on the diagonal of $\tilde D$. Separate propagation from learning.

$$
\begin{aligned}
S&=\tilde D^{-1/2}\tilde A\tilde D^{-1/2},\\
H'&=\sigma(SHW).
\end{aligned}
$$

$S$ decides how much to send and where. Shared weights $W$ mix features and $\sigma$ adds a nonlinearity. Here $\tilde D=3I$, so $S=P$. The animation keeps one feature, takes $W=1$ and uses the identity activation to isolate propagation.

### Find where the information disappears

In the single cycle A, B, C, D, E and F are linked in order, closing back to A. Replace C–D and F–A by C–A and F–D to make two triangles. The letters and positions are guides for your eyes. The model receives the numbers and the connections.

<div data-graph="read">Identical initial ones stay identical. With 6 only at A, sums still match. At layer 2 the sums of squares are 76/9 and 12.</div>

Try three settings. A **readout** combines the node results into a single result for the graph.

- **All ones · sum.** Every node sees three ones. Their mean is 1, bringing us back to the same problem. Even a learned rule gives equal outputs on equal inputs if it is shared and uses only the node's own feature and the unordered collection of neighbors' features, including repeats. By induction both graphs always have the same six identical vectors. Any permutation-invariant readout using only these vectors must tie.
- **Mark A · sum.** Place 6 on A and 0 elsewhere. The second triangle never receives a message. D in the large cycle does. The node values differ, yet both sums stay at 6. The difference is lost when pooling.
- **Mark A · sum of squares.** Squaring before adding puts more weight on large values. After one layer both sides have three twos and three zeros. After two layers the triangles still have that pattern, with a sum of squares of 12. The large cycle has one 2, two copies each of $4/3$ and $2/3$, and one 0.

$$
4+2(4/3)^2+2(2/3)^2=76/9.
$$

Marking a node changes the input. If no starting point is supplied, marking the first row can introduce a dependence on numbering. **Relabel the nodes and repeat** as a check. All nodes happen to be equivalent within each example here. On other graphs the choice can matter.

### How much contrast survives one more layer?

Keep “Mark A · sum of squares”. The mean stays at 1. Summing the squared differences from 1 gives $\sum_i h_i^2-6$. As the readout approaches 6, the nodes become more alike. This is **oversmoothing**. We can calculate the rate exactly here.

Write two directions in order from A to F.

$$
\begin{aligned}
u&=(2,1,-1,-2,-1,1),\\
v&=(1,-1,1,-1,1,-1).
\end{aligned}
$$

Average each entry with its two neighbors. The first entry of $u$ goes from 2 to $4/3$, the second from 1 to $2/3$. Check the rest to get $Pu=2u/3$ and $Pv=-v/3$. This illustrates [scaling along particular directions](../BASICS/svd.md), with a negative sign reversing one of them.

Subtract the all-ones vector at layer 1. The result is exactly $(2u-v)/3$. Each extra layer multiplies the two directions by their respective factors. For $k\ge1$,

$$
h_k-\mathbf1=(2/3)^k u+(-1/3)^k v.
$$

Both terms vanish in the limit, leaving six ones on the large cycle. The two triangles average only within each component and stay at three twos and three zeros. Try “Neighbors only” in the first figure. Now each round maps the alternating pattern $v$ to $-v$ without shrinking its amplitude. This even cycle without self-loops alternates between odd and even steps. The argument depends on the propagation matrix. Other deep networks can behave differently.

## Can we find two small cycles without singling anyone out? { #research }

[Xu et al., Lemma 2](https://arxiv.org/pdf/1810.00826#page=4) relate neighborhood aggregation to the Weisfeiler–Lehman (WL) test for distinguishing graphs. Start every node with the same color. At each round recolor nodes according to their own color and how many neighbors of each color they see. Every node in our two graphs sees two neighbors of the same color. No second color ever appears. This exposes a blind spot of the test.

Give **each node** a structural feature. Start there and choose either adjacent edge with equal probability at each step, without staying still. Record the probability of being back at the starting point after $k$ steps. Earlier returns are allowed. Doing this separately at every node avoids choosing a special index.

<div data-graph="walk">Of eight three-step walks from the orange ring, zero return on the hexagon and two on a triangle. At four steps both have six returns.</div>

Each circle counts **walks ending at that node**. The orange ring marks the start of this example. In the two-cycle graph the walker can visit only its own component. Every walk has two possible continuations per step, giving $2^k$ walks. The bottom two rows count only returns to the orange ring. Shading highlights columns where the two graphs differ.

1. **Stop after three steps.** On a triangle, three lefts or three rights complete a lap. The return probability is $2/8$. Three steps cannot complete a lap of the hexagon, and opposite moves cannot cancel in an odd number of steps. Its probability is 0.
2. **Move to four steps.** Going straight four times completes no whole number of laps on either graph. Each needs two lefts and two rights, in 6 possible orders. Keeping only this column loses the previous distinction.
3. **Switch to an octagon and two squares.** Both have 0 returns at three steps. At four steps the small cycles have the 6 canceling walks plus two complete laps in opposite directions.

<div class="ai-quiz" role="group" aria-label="Change the cycle lengths">
  <strong>For a decagon and two pentagons, at what step do return counts first differ?</strong>
  <button type="button" data-why="Both graphs allow left then right, or right then left. Backtracking says little about cycle length.">Step 2</button>
  <button type="button" data-why="Four moves cannot complete a pentagon. Both graphs have just the 6 orders of two lefts and two rights.">Step 4</button>
  <button type="button" data-correct="true" data-why="A pentagon now allows two complete laps, one in each direction. A decagon has zero returns.">Step 5</button>
  <output aria-live="polite"></output>
</div>

### From counting to structural encodings in papers

If $r$ moves go right, the net displacement is $2r-k$. On a cycle of length $n$ you return exactly when the displacement is a multiple of $n$. Choose the rightward steps in $\binom{k}{r}$ ways. Sum the qualifying terms and divide by $2^k$ to reproduce any cell.

In matrix form, the transition matrix without self-loops is $T=A/2$. Matrix multiplication multiplies probabilities along each walk and adds over walks reaching the same destination. The diagonal entry $(T^k)_{ii}$ gives the probability of returning to $i$ from $i$. [Dwivedi et al., Equation 10](https://arxiv.org/pdf/2110.07875#page=5) collect these probabilities at several lengths as a random walk positional encoding. Every node gets its own vector. Even when all nodes within each graph have the same vector, it can differ across graphs.

Read [GraphGPS, Appendix Table B.1](https://arxiv.org/pdf/2205.12454#page=20). On ZINC, holding the GINE and Transformer columns fixed, the reported test mean absolute errors are 0.113 without an encoding and 0.070 with a 20-step random walk structural encoding. Compare the variation, parameter counts and other encodings in that table. Here we reproduced only the cycle probabilities. Testing model performance would require repeated training with a fixed split and training budget.

### Check two independent algorithms

The animation passes counts to adjacent nodes. The Python below enumerates every sequence of left and right moves. Use fractions to check three readouts first, then find the earliest difference. Change the last 5 to 6 and predict the first column with two extra returns.

```python
from itertools import product
from fractions import Fraction as F

def step(x, n):
    def at(i, d):
        return x[i//n*n + (i+d) % n]
    return [sum(at(i, d) for d in (-1, 0, 1))/3 for i in range(len(x))]

for n in (6, 3):
    x = [F(6)] + [F(0)]*5
    for k in range(3):
        print(n, k, sum(x), sum(v*v for v in x))
        assert step([F(1)]*6, n) == [1]*6
        x = step(x, n)

def back(n, k):
    moves = product((-1, 1), repeat=k)
    return sum(sum(path) % n == 0 for path in moves)

for n in (3, 4, 5):
    a = [back(2*n, k) for k in range(1, 9)]
    b = [back(n, k) for k in range(1, 9)]
    print(n, a, b)
    if n <= len(a):
        assert a[:n-1] == b[:n-1] and b[n-1] - a[n-1] == 2
    else:
        assert a == b
```

**A further counterexample.** Take $n=9$ and observe just eight steps. An 18-cycle and two 9-cycles agree on all eight columns. Replace both occurrences of `range(1, 9)` by `range(1, n + 1)` to include the first difference. A finite return vector also has a limited view.

[Revisit matrix multiplication](../BASICS/matrices.md) · [Compare image convolution](../BASICS/25.md) · [Position in vision models](vision.md)
