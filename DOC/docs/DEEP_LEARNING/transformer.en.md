# Multi-head attention and the Transformer block

Each attention head takes a weighted sum over positions. With equal weights, permutations preserve the result. With a preference for the upper left, moving the same peak can change the readout. Compare two heads and trace how their outputs combine into one representation.

## Fix the query and move the peak { #intuition }

Reuse the $4\times4$ [pooling experiment](../BASICS/26.md#figure-b26). One cell is 9 and the rest are 1. Number them 0 to 15 in row-major order. Take the maximum $m$ in each nonoverlapping $2\times2$ block and set $v=(m-1)/8$. Exactly one block now has value 1.

Fix the query at the **upper-left block**. It can read all four blocks, including itself. The top panels show the input and the block values. Below, fractions are weights. The dot marks the only nonzero value. Multiply each weight by its value and sum to get one head's reading.

<div data-ai-demo="patchmix" data-autoplay="true"></div>

Move the peak from cell 0 to 1. Both readings stay fixed. Move to cell 2. Head A still reads $1/4$, but head B falls from $5/8$ to $1/8$. What matters is **crossing the window boundary**. Attention cannot recover the lost within-window position from these four values alone.

<div class="ai-quiz" role="group" aria-label="What changes when the peak moves from cell 0 to 1?">
  <button type="button" data-why="Head B distinguishes blocks but never sees a within-block coordinate.">Only B changes</button>
  <button type="button" data-why="Neither the four values nor the weights change." data-correct="true">Neither reading changes</button>
  <output aria-live="polite"></output>
</div>

## Mix positions, then channels { #derive }

[Attention](../PRINCIPLES/routing.md) uses queries and keys to choose weights. Let $X$ contain $n$ rows of $d$ channels each. Each head $h$ has its own projections. Each output row still corresponds to its query position.

$$
\begin{aligned}
Q_h &= XW_h^Q, \\
K_h &= XW_h^K, \\
V_h &= XW_h^V.
\end{aligned}
$$

Compute the scores $S_h$ for each pair of positions. Apply softmax to each row and use the weights to sum the value vectors.

$$
\begin{aligned}
S_h &= \frac{Q_h K_h^\top}{\sqrt{d_k}}+B_h, \\
H_h &= \operatorname{softmax}(S_h)V_h .
\end{aligned}
$$

$B_h$ is an optional position bias. To isolate it, set all content scores to zero and share the value column across heads. Head A has zero bias. For the upper-left query, head B has biases $(\ln 5,0,0,0)$. Exponentiation gives $5,1,1,1$, so the first block receives $5/8$. Choose Uniform to remove that preference. In a trained model, weights can also depend on content.

**Concatenation and residuals.** Call the two readings $A,B$. Concatenate them and mix them into an average and a local excess over the average. Take $x=(v_0,0)$, where $v_0$ is the upper-left block value.

$$
\begin{aligned}
u &= x+[A,B]\begin{bmatrix}1&-1\\0&1\end{bmatrix}\\
  &= (v_0+A,\ B-A).
\end{aligned}
$$

**Position-wise feed-forward layer.** Apply the same parameters separately at every position. Let $F(u)=(0,\max(0,u_2))$ amplify only positive values of the second channel, counting channels from 1. The second residual addition gives $z=u+F(u)$.

| Peak | Heads $(A,B)$ | First sum $u$ | Second sum $z$ |
| --- | --- | --- | --- |
| Upper left | $(0.25,0.625)$ | $(1.25,0.375)$ | $(1.25,0.75)$ |
| Upper right | $(0.25,0.125)$ | $(0.25,-0.125)$ | $(0.25,-0.125)$ |

With the peak at the upper right, ReLU outputs zero in the second channel. The negative input still travels through the residual connection. This calculation leaves out normalization so we can check the two additions separately.

<div class="ai-quiz" role="group" aria-label="With uniform weights, does the output change from cell 0 to cell 2?">
  <button type="button" data-why="The residual input drops from 1 to 0 while the average stays at 0.25." data-correct="true">Yes, channel one falls by 1</button>
  <button type="button" data-why="Only the difference is zero. The residual path still carries the input.">No, both heads average</button>
  <output aria-live="polite"></output>
</div>

### Which gradients reach queries, keys and values? { #attentiongradient }

Inspect one row of one head with scalar keys and values. Fix $k=(-1,0,1)$ and vary query $q$. The top panel shows weights $p_i$. The bottom panel shows derivatives of output $y$ with respect to scores $s_i$. Changing the values leaves the top panel fixed.

<div data-ai-demo="attngrad" data-autoplay="true"></div>

Write $s_i=qk_i$, $p=\operatorname{softmax}(s)$ and $y=\sum_i p_i v_i$. Raising one score takes weight away from others. Expanding the softmax derivative introduces a difference relative to the current output.

$$
\begin{aligned}
\frac{\partial p_j}{\partial s_i}
&=p_j(\mathbf1[i=j]-p_i)\\
g_i=\frac{\partial y}{\partial s_i}
&=p_i(v_i-y)\\
\frac{\partial y}{\partial q}
&=\sum_i g_i k_i\\
\frac{\partial y}{\partial k_i}
&=qg_i,\quad
\frac{\partial y}{\partial v_i}=p_i
\end{aligned}
$$

At $q=0$ all weights are $1/3$. For $v=(0,2,1)$ the output is 1 and the score gradients are $-1/3,1/3,0$. The query derivative is $1/3$ while all key derivatives vanish. Equalize all values and the score gradients disappear. Gradients still reach the values.

For vector values, upstream gradient $u=\nabla_y L$ projects each difference to a scalar $g_i=p_i u^\top(v_i-y)$. Query and key gradients also include $1/\sqrt{d_k}$. The score gradients always sum to zero, reflecting invariance to a common score shift.

## What changes in a full block? { #research }

In the [Vision Transformer encoder](https://arxiv.org/pdf/2010.11929#page=3), take $X$ to include position embeddings and omit dropout. Normalize before computing each update.

$$
\begin{aligned}
U &= X+\operatorname{MHA}(\operatorname{LN}(X)),\\
Z &= U+\operatorname{MLP}(\operatorname{LN}(U)).
\end{aligned}
$$

Suppose four patches have eight channels each and two heads produce four channels each. Each attention matrix is $4\times4$. Concatenation yields $4\times8$. The feed-forward layer might expand each row from 8 to 32 features and return to 8. **Attention can read across rows. The feed-forward layer mixes channels within each row.** Both updates must return to the input shape for addition.

The [original Transformer](https://arxiv.org/pdf/1706.03762#page=3) normalizes after each residual addition. The numerical table above omits both variants. Trace the path around a branch to see whether that path passes through normalization.

### A complete forward and backward pass { #blockpass }

Use the two residual additions above with two positions and three channels per row. The inputs are $(1,0,-1)$ and $(0,1,0.5)$ with position already included. Attach a loss only to the first position, $L=Z_{11}^2/2$. Indices start at 1.

<div data-ai-demo="adjointblock" data-autoplay="true"></div>

The forward sweep shows the current matrix. In reverse, the value stays above its derivative. The two parallel heads are displayed in sequence. Use these rules to reproduce the block.

- Both LayerNorm operations use rowwise population variance plus $10^{-5}$ with no affine transformation. Call the first output $H$.
- Take scalar queries, keys and values from columns $(1,2,3)$ and $(2,3,1)$ of $H$. Form dot products, mask, normalize each row to obtain $P_h$ and multiply by the value column. Project the two outputs $a,b$ into $A=(a,b,(a+b)/2)$.
- Set $U=X+A$ and $B=\mathrm{LN}(U)$. The feed-forward branch computes $F_j=\mathrm{ReLU}(B_j+0.25B_{j+1})/2$ with cyclic columns. Finally $Z=U+F$.

**Read the two backward paths.** Write $\bar U=\partial L/\partial U$ and let $J_F$ map perturbations of $B$ to perturbations of $F$. View matrices as flattened for this expression.

$$
\bar U=\bar Z+J_{\rm LN}^\top J_F^\top\bar Z
$$

The first term follows the identity. The second crosses the feed-forward branch and normalization. At $X$ the same addition occurs, but attention also connects rows. Full attention gives $\partial L/\partial X_{23}\approx1.821$. With a causal mask the first row can access only itself and all second-row input gradients vanish. A loss on the second row can restore gradients there.

### Separate the two paths

With uniform attention, neither head distinguishes the two locations, yet the first output channel distinguishes cells 0 and 2. Remove the residual contribution $v_0$ in the code and the last assertion fails.

```python
def block(peak, gain=5):
    # Four 2-by-2 max pools over a 4-by-4 map, in row-major order.
    h = [9 if i == peak else 1 for i in range(16)]
    values = [(max(h[j+k] for k in (0, 1, 4, 5)) - 1) / 8
              for j in (0, 2, 8, 10)]
    a = sum(values) / 4
    b = (gain * values[0] + sum(values[1:])) / (gain + 3)
    u = (values[0] + a, b - a)
    z = (u[0], u[1] + max(0, u[1]))
    return a, b, z

for peak in (0, 1, 2):
    print(peak, *block(peak))
assert block(0) == block(1)
assert block(0, 1)[2][1] == block(2, 1)[2][1] == 0
assert block(0, 1)[2][0] != block(2, 1)[2][0]
```

<div class="dl-next" markdown>

A bias identified the upper-left block. With content alone, can a model locate the roof above the walls?

[Attention and Transformers](../ROUTES/dl.md#attention) [Vision Transformer :material-arrow-right:](../TOPICS/vision.md)

</div>
