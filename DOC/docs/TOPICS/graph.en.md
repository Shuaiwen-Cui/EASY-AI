# Can a model tell one hexagon from two triangles?

Six people form a circle and pass notes. Six others form two separate circles. You can see the difference at a glance. If each person can see only their note and ask their two neighbors, how many rounds will it take them to tell which group they are in?

Follow one message first. Then let everyone start with the same note. Finally, give each message a way to report how many steps it took to return to its starting point.

## Who receives the next message? { #intuition }

Make each pixel a node and connect its four nearest grid neighbors. A convolution can weight left and right differently. Summing neighbors without direction can make bright-left and bright-right patterns indistinguishable. Direction and edge type affect which structures a model can tell apart.

Draw people as **nodes**. Connect each pair that can exchange notes with an **edge**. This is a graph. Each node holds one number, its feature. A starts with 6. The other five nodes start with 0. Each person adds their number to those of their two neighbors and divides by 3. Everyone swaps notes simultaneously. One exchange is one layer.

<div data-graph="send">After one layer A, B and F each have 2. The others have 0. D first receives a signal at layer three, reaching 4/9.</div>

Choose **Reset**. The orange ring marks receiver B. Dashed teal lines lead to its two neighbors. Read the old numbers in the circles and the new ones on the buttons. Choose a letter to change receivers.

1. **Inspect B at layer 0.** A supplies 6, B and C each supply 0. B gets $(6+0+0)/3=2$ in the next layer. A and F also get 2. All old notes disappear together. Nobody can pass those twos on yet.
2. **Stay at layer 0 and inspect C.** Its neighbor B still holds 0. Getting $2/3$ here would mean you used B's new note a round early. Move to layer 1 to see C receiving $2/3$ next.
3. **Choose D and move to layer 2.** One signal came via B and C, the other via F and E. C and E each hold $2/3$ while D still holds 0. After one more exchange D gets $4/9$.

**Why does D show about 0.44 when the numbers in the circles give 0.45?** Circles and buttons show at most two decimal places. Replacing both copies of $2/3$ by 0.67 nudges both contributions upward. Use the fractions beside the receiver and round only after averaging.

$$
\begin{aligned}
D_3&=\frac{2/3+0+2/3}{3}\\
   &=\frac49\approx 0.44.
\end{aligned}
$$

Here $D_3$ is D's value at layer 3. With the slider at layer 2 the circles show the old notes, while the buttons already show layer 3.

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
\begin{aligned}
P&=(A+I)/3,\\
h'&=Ph.
\end{aligned}
$$

Each row has three entries of $1/3$, so each node averages three values. Here each column also sums to 1. That accounts for exactly one copy of every old value across all destinations, so **the total is conserved**. When nodes have different numbers of neighbors, normalizing each row need not make the columns sum to one.

In [Kipf and Welling's graph convolutional network (GCN), Equation 2](https://arxiv.org/pdf/1609.02907#page=2), each node gets a row of features in a matrix $H$. Add self-loops to form $\tilde A=A+I$. Place its row sums on the diagonal of $\tilde D$. Separate propagation from learning.

$$
\begin{aligned}
S&=\tilde D^{-1/2}\tilde A\tilde D^{-1/2},\\
H'&=\sigma(SHW).
\end{aligned}
$$

$S$ decides how much to send and where. Shared weights $W$ mix features and $\sigma$ adds a nonlinearity. Here $\tilde D=3I$, so $S=P$. The animation keeps one feature, takes $W=1$ and uses the identity activation to isolate propagation.

### How can an average increase the total?

Let three people stand in a line and talk only to adjacent neighbors. Their notes start at $0,6,0$ from left to right. Everyone still includes their own note. Each end sees two notes and gets $6/2=3$. The middle sees three and gets $6/3=2$. The new total is **8**. Each end counted half the middle note, and the middle counted another third.

This makes the choice of propagation rule matter. Let $d_i$ be the sum in $\tilde A$ along row $i$, the number of notes read including one's own. Row averaging uses $P=\tilde D^{-1}\tilde A$. Along an edge, receiver $i$ gives sender $j$ weight $1/d_i$. The GCN above uses $1/\sqrt{d_i d_j}$. Keeping the unit weight and identity activation, each end gets $6/\sqrt6$. On a connected graph the two rules coincide everywhere only when every node has the same degree.

**What does row averaging still conserve?** On an undirected graph, multiply each person's number by the number of notes they read, then add. We started with $3\times6=18$. Each end now contributes $2\times3$ and the middle contributes $3\times2$, still totaling 18. The coefficient of any old value $h_j$ in the new weighted sum remains

$$
\begin{aligned}
\sum_i d_i P_{ij}
&=\sum_i \tilde A_{ij}\\
&=d_j.
\end{aligned}
$$

First $d_i$ cancels the averaging divisor in each row. The last equality uses the symmetry of an undirected graph. This argument covers plain row averaging. Learned weights or nonlinearities require a fresh check.

### Find where the information disappears

In the single cycle A, B, C, D, E and F are linked in order, closing back to A. Replace C–D and F–A by C–A and F–D to make two triangles. The letters and positions are guides for your eyes. The model receives the numbers and the connections.

<div data-graph="read">Identical initial ones stay identical. With 6 only at A, sums still match. At layer 2 the sums of squares are 76/9 and 12.</div>

Try three settings. A **readout** combines the node results into a single result for the graph.

- **All ones · sum.** Every node sees three ones. Their mean is 1, bringing us back to the same problem. Even a learned deterministic rule gives equal outputs on equal inputs if it is shared and uses only the node's own feature and the unordered collection of neighbors' features, including repeats. By induction both graphs always have the same six identical vectors. Any permutation-invariant readout using only these vectors must tie.
- **Mark A · sum.** Place 6 on A and 0 elsewhere. The second triangle never receives a message. D in the large cycle does. The node values differ, yet both sums stay at 6. The difference is lost when pooling.
- **Mark A · sum of squares.** Squaring before adding puts more weight on large values. After one layer both sides have three twos and three zeros. After two layers the triangles still have that pattern, with a sum of squares of 12. The large cycle has one 2, two copies each of $4/3$ and $2/3$, and one 0.

$$
\begin{aligned}
4&+2(4/3)^2\\
 &+2(2/3)^2\\
 &=76/9\approx 8.44.
\end{aligned}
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
\begin{aligned}
h_k-\mathbf1&=(2/3)^k u\\
&\quad+(-1/3)^k v.
\end{aligned}
$$

**Check the sum of squares in the figure.** The two directions have dot product 0 and squared lengths 12 and 6. Squaring each entry above and summing cancels the cross term. At layer $k$, call the sum of squares $E_k$. For $k\ge1$,

$$
\begin{aligned}
E_k-6&=12(4/9)^k\\
     &\quad+6(1/9)^k.
\end{aligned}
$$

At layer 3 the large cycle should read $572/81\approx7.06$. The mean accounts for 6. The remaining 1.06 or so measures how much the nodes still differ.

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

If $r$ moves go right, the net displacement is $2r-k$. On a cycle of length $n$ you return exactly when the displacement is a multiple of $n$. Choose the rightward steps in $\binom{k}{r}$ ways. Sum the qualifying terms for the **return count** in the table. Divide that count by $2^k$ for the **return probability** below the graph.

**How does a return differ from a first return?** Of the 6 four-step walks ending back at the start on the hexagon, 4 already visited it at step 2. Only left-left-right-right and right-right-left-left first return at step 4. The probability of being at the start after 4 steps is $6/16$, while the probability of first returning at step 4 is only $2/16$.

In matrix form, the transition matrix without self-loops is $T=A/2$. Matrix multiplication multiplies probabilities along each walk and adds over walks reaching the same destination. The diagonal entry $(T^k)_{ii}$ gives the probability of returning to $i$ from $i$. [Dwivedi et al., Equation 10](https://arxiv.org/pdf/2110.07875#page=5) collect these probabilities at several lengths as a random walk positional encoding. Every node gets its own vector. Even when all nodes within each graph have the same vector, it can differ across graphs.

Read [GraphGPS, Appendix B and Table B.1](https://arxiv.org/pdf/2205.12454#page=20). In the ZINC ablation study, keep the GINE and Transformer columns fixed. The authors used 4 random seeds. Lower test mean absolute error is better.

- Without an encoding, the error was $0.113\pm0.007$ with 423,873 parameters.
- With a 20-step random walk structural encoding, the error was $0.070\pm0.002$ with 423,717 parameters.

The means differ by 0.043. The lower error came with slightly fewer parameters. This comparison supports the encoding choice in that configuration. For another dataset or walk length, compare repeated runs with a fixed split and training budget. Here we reproduced only the return probabilities on cycles.

Another row of Table B.1 keeps GINE for local messages and the 20-step encoding, but removes the Transformer that supplies global attention. It reports an error of $0.070\pm0.004$ with 257,317 parameters.

<div class="ai-quiz" role="group" aria-label="Compare two rows with and without global attention">
  <strong>Keep GINE and the 20-step encoding fixed. How much do the parameter count and mean test error change when global attention is removed? Use the displayed values, new minus old.</strong>
  <button type="button" data-correct="true" data-why="257,317 − 423,717 = −166,400. Both means display as 0.070. The table gives no paired differences for individual seeds.">−166,400 and 0.000</button>
  <button type="button" data-why="0.004 − 0.002 compares the numbers after ±, which describe variation. Read the means before ±.">−166,400 and +0.002</button>
  <button type="button" data-why="The row with 423,873 parameters and error 0.113 has no structural encoding. Starting there changes both the encoding and global attention.">−166,556 and −0.043</button>
  <output aria-live="polite"></output>
</div>

### Check two independent algorithms

The animation passes counts to adjacent nodes. The Python below enumerates every sequence of left and right moves. Use fractions to check the readouts at layers 0, 1 and 2 first, then find the earliest difference. Change the last 5 to 6 and predict the first column with two extra returns.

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

<div class="dl-next" markdown>

Graph edges specify who can communicate. How can the receiving position choose whom to listen to?

[Space, time and neighborhoods](../ROUTES/dl.md#structure) [Three kinds of attention :material-arrow-right:](../PRINCIPLES/routing.md)

</div>
