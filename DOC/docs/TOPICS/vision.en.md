# Can a vision transformer tell that the roof is on the ground?

Cut a picture of a house along its two center lines. You have two roof tiles and two wall tiles. Swap the top and bottom rows. The mistake jumps out at you. Yet one way of reading images gives both arrangements **exactly the same output**.

Where did the information disappear? First use a single number to describe a patch. Then see if an attention head can recover the layout. Finally, check all 24 permutations for a pair that fools it.

## Read an image as four tokens { #intuition }

In the [two-head example](../DEEP_LEARNING/transformer.md#figure-patchmix), max pooling gave the values and a score bias favored one position. Now project each patch linearly and allow position information to enter before attention. Inspect the projection first.

Our house is an $8\times8$ single-channel image. Color shows each number. The orange roof is $+1$, teal walls are $-1$ and blank pixels are 0. All patches use the same weights, so a single [matrix multiplication](../BASICS/matrices.md) can process all four.

<div data-vision="patch">Each patch contains 16 numbers. Multiply each by 0.1 and sum. Each roof tile gives 1 and each wall tile gives −1.</div>

Select **A**. Read the grid on the right row by row. There is 1 orange square in the first row, then 2, 3 and 4. Let $L$ be the sum of the left two columns, $R$ the sum of the right two. There are 3 colored squares on the left and 7 on the right.

- **Uniform.** Multiply every pixel by 0.1 and add the 16 terms. A gives 1. Switch to its mirror image B. The two sums become 7 and 3. The output is still 1.
- **Favor right.** Give the left columns weight 0.09 and the right columns 0.11. A gives $0.27+0.77=1.04$ and B gives $0.63+0.33=0.96$. One number now distinguishes the directions of the slopes.

This is **patch projection**. Flatten each grid in row order, multiply by 16 corresponding weights and sum to get one coordinate. Another set of weights could produce a second coordinate. A full ViT learns many such sets. If all we keep is the uniform projection, no later computation can reconstruct the two different slopes from 1 and 1.

### Swap two tiles to separate two kinds of position

We just studied left and right **inside a patch**. Return to the uniform values $[1,1,-1,-1]$ and ask which patch is above another. Pick any two tiles to swap them, or use a preset below the board.

<div data-vision="swap">With fixed row positions, the original house gives 0.5 and the roof below gives −0.5. Removing positions or moving them with the tiles makes a swap invisible to this readout.</div>

1. **Reset** and choose **No positions**. Try **House** and **Roof below**. Both give 0. Select **Favor orange** and both give 0.5. The model has a strong preference and still has no idea where the roof is.
2. **Reset** and keep **Fixed positions**. Select **Roof below**. This time the score changes from $0.5$ to $-0.5$. The weights of the two upper slots stayed in place while the values changed.
3. Leave the roof below and choose **Carry positions**. The score returns to 0.5. A and B took their “I am at the top” labels with them. As far as the model can tell, only the presentation order of four labeled cards has changed.

The letters are tracking labels for you. The model receives only numerical features.

<div class="ai-quiz" role="group" aria-label="Check the spatial information">
  <strong>Keep positions fixed and color preference neutral. What happens if you swap only the two top tiles?</strong>
  <button type="button" data-why="A position code can be coarse. Check whether these two slots have different factors.">Every change of position must affect the score</button>
  <button type="button" data-correct="true" data-why="Both slots are in the same row with equal weights. Even unequal values would have an unchanged sum of contributions.">This swap leaves the score unchanged</button>
  <button type="button" data-why="Exchanging the contributions of the two rows can flip the sign. This move stays within one row.">The sign flips</button>
  <output aria-live="polite"></output>
</div>

## Get 0.5 from five weights in one row { #derive }

Add a **summary token** called CLS to the four patches. It asks what is in the picture. We compute just [one row of attention](../LLM/index.md) from CLS to all five positions, including itself. Patches may attend to each other without the causal mask used for next-token prediction.

### Keep one spatial direction

Let $p$ be $+1$ in the top row and $-1$ in the bottom row. Add position $(0,p,0)$ to patch content $(v,0,0)$ to get $(v,p,0)$. CLS is $(0,0,1)$. Read the third coordinate as the query, which gives 1 for CLS. Each key is a scalar and the first coordinate is the value.

$$
\begin{aligned}
k_i&=\lambda p_i+\beta v_i,\\
a_i&=\exp(k_i),\\
\alpha_i&=a_i/\sum_j a_j,\\
s&=\sum_i\alpha_i v_i.
\end{aligned}
$$

In the diagram **exp** gives the unnormalized $a_i$. The last column is each contribution to $s$. The parameter $\lambda$ controls position, $\beta$ controls color. With **Fixed positions** and **Neutral**, $\lambda=\ln 2,\ \beta=0$. Each top slot gets a factor of 2 and each bottom slot $1/2$. CLS has value 0, but its exponential is $e^0=1$.

| Position | Factor | Weight | Value in house | Contribution |
| --- | ---: | ---: | ---: | ---: |
| CLS | 1 | 1/6 | 0 | 0 |
| Each top tile | 2 | 1/3 | 1 | 1/3 |
| Each bottom tile | 1/2 | 1/12 | −1 | −1/12 |

The denominator is $Z=1+2+2+0.5+0.5=6$. The score is $2/3-2/12=1/2$. If you got $3/5$, check whether you left CLS out of the denominator. It contributes no value directly but takes a share of the attention.

Choose **Favor orange** to set $\beta=\ln 2$. For the original house, the top factors become 4 and the bottom factors $1/4$. The score is now $7.5/9.5=15/19$. Move the roof to the bottom. The color and position preferences cancel on every tile. All five factors are 1.

### Why can't more layers recover missing positions?

Remove all positional cues, share the patch projection and apply the same operations to every row. Stack five rows into $X$. Let a permutation matrix $P$ reorder them while **keeping CLS fixed**. Queries, keys and values are row-wise projections, so they inherit the same reordering.

Write $S$ for the scaled score matrix. Its rows correspond to queries and columns to the positions being read. Reordering both sides permutes both rows and columns.

$$
\begin{aligned}
S'&=PSP^\top,\\
A&=\mathrm{softmax}_{\rm row}(S),\\
A'&=PAP^\top.
\end{aligned}
$$

The last step follows because permuting a row leaves its sum of exponentials unchanged. Probabilities move along with their scores. Multiply by the reordered values and use $P^\top P=I$.

$$
A'(PV)=PAV.
$$

Each patch output moves with its input. That is **permutation equivariance**. CLS stays in place and its output stays identical. That is **permutation invariance**. Concatenating heads, applying row-wise feed-forward layers or normalization, and adding residuals all preserve this property. The argument extends to any stack of these layers under deterministic inference. Compare with the set attention blocks in [Section 3 of Set Transformer](https://arxiv.org/pdf/1810.00825#page=3).

The assumptions matter. Pixel order inside each patch is still available. Convolutions across patches, relative position biases or position-dependent masks can change the argument. With an absolute position table $E$, moving the content gives $PX+E$. Moving the labels too gives $P(X+E)$. The last two position modes in the second diagram implement this distinction.

## How many different scores can 24 layouts produce? { #research }

Set the color preference to zero. Change just the patch projection and the four positive position factors. **×2** uses $8,4,2,1$ in reading order, while **×3** uses $27,9,3,1$. A position score equal to the natural log of each factor produces these weights before normalization. The CLS factor remains 1.

<div data-vision="census">Favor right and ×2 give CADB and DBCA the same score, −0.3125. With ×3 all 24 layouts have distinct scores on these inputs.</div>

Choose **Reset**. The purple outline selects CADB, with C and A above D and B. Teal marks other arrangements with the same score. You can also use the arrow keys. Keep **Favor right** and change **×2** to **×3**. Does the match survive?

| Position factors | Uniform pixels | Favor right |
| --- | ---: | ---: |
| None | 1 | 1 |
| Row | 3 | 6 |
| ×2 | 6 | 23 |
| ×3 | 6 | 24 |

The 3 in the first numeric column comes from placing 0, 1 or 2 roof tiles on top. Uniform pixel weights collapse A and B to the same value, and likewise C and D. Even if every slot has a distinct weight, we can distinguish at most 6 ways of choosing two roof positions out of four.

**Where did 23 come from?** Multiply the right-favoring patch values by 100 to get $104,96,-102,-98$. Under ×2 two layouts have numerators

$$
\begin{aligned}
N_1&=-816+416-196+96\\
   &=-500,\\
N_2&=-784+384-204+104\\
   &=-500.
\end{aligned}
$$

Divide both by $100(1+8+4+2+1)=1600$. Each is exactly $-0.3125$. Different contributions have canceled in the weighted sum. Switching to ×3 separates these 24 pictures. That gives no guarantee for other images. Some tasks may even benefit from ignoring changes in position.

<div class="ai-quiz" role="group" aria-label="Information lost in the patch projection">
  <strong>Suppose A and B become identical after projection, and so do C and D. Assign four distinct weights to the four positions. At most how many layouts can the readout distinguish?</strong>
  <button type="button" data-correct="true" data-why="Choose two roof positions in 4 × 3 / 2 = 6 ways. Swapping within a pair leaves the input unchanged. Some of these choices could still tie.">6</button>
  <button type="button" data-why="This accounts for swapping A and B. Remove the duplicates caused by swapping C and D as well.">12</button>
  <button type="button" data-why="With identical values at a given position, multiplying by its weight gives the same result. Try swapping just A and B.">24</button>
  <output aria-live="polite"></output>
</div>

### Compare with the original ViT paper

[Dosovitskiy et al., Section 3.1 and Equation 1](https://arxiv.org/pdf/2010.11929#page=3) project patches with a shared linear map, prepend a classification token and add position embeddings. The full model learns the projection and attention parameters. Here we use one coordinate, one attention row and no classification head.

Open [Appendix D.4, Table 8](https://arxiv.org/pdf/2010.11929#page=17). Keep the ViT-B/16 ImageNet five-shot linear evaluation and compare only the default input column. The reported values are 0.61382 without positions, 0.64206 with 1D and 0.64001 with 2D position embeddings. The first two differ by **2.824 percentage points**. A 1D table can give every location a distinct ID. These results do not establish a general advantage for 2D embeddings. Our 23/24 counts distinct scores and cannot be read as classification accuracy.

Now read the **Every Layer** column of Table 8. With separate position embeddings added at each layer, the 1D and 2D scores are 0.63964 and 0.64046 respectively.

<div class="ai-quiz" role="group" aria-label="Compare position embeddings within each column">
  <strong>Subtract 1D accuracy from 2D accuracy within each column. What are the differences in percentage points for the default input and Every Layer columns, in that order?</strong>
  <button type="button" data-why="This subtracts 2D from 1D. In the default column the 2D score of 0.64001 is below the 1D score of 0.64206, so the first difference is negative.">+0.205 and −0.082</button>
  <button type="button" data-why="The second difference uses 0.64046 − 0.64206 across columns. In Every Layer the 1D reference also changes, to 0.63964.">−0.205 and −0.160</button>
  <button type="button" data-correct="true" data-why="The differences are −0.00205 and +0.00082. Multiply by 100 for percentage points. 1D leads slightly in the default column, while 2D leads slightly with separate embeddings per layer.">−0.205 and +0.082</button>
  <output aria-live="polite"></output>
</div>

**What does halving the patch size cost?** A square image of side $H$ is cut into non-overlapping squares of side $P$, assuming exact divisibility. Including CLS gives $T=(H/P)^2+1$ tokens. A 224-pixel image with 16-pixel patches gives 197 tokens. Reducing the patch size to 8 or doubling image width and height to 448 both give 785. A full score matrix for one head grows from 38,809 to 616,225 entries. The two changes have different implications for image detail and projection dimensions. See [blockwise attention](attention.md) to explore why storing the whole matrix can be avoided.

### Reproduce the census with the standard library

The code groups by integer numerator to avoid rounding. For the row-only case it doubles all four patch factors, which preserves score equality. It does not report actual scores for that row. To recover them, double the CLS factor too.

```python
from itertools import permutations

roof = ["000+", "00++", "0+++", "++++"]
wall = ["0---", "0-0-", "0-0-", "0---"]
def mirror(rows):
    return [s[::-1] for s in rows]

patches = [roof, mirror(roof), wall, mirror(wall)]
value = {"+": 1, "0": 0, "-": -1}

def project(patch, detail):
    kernel = [9, 9, 11, 11] if detail else [10]*4
    return sum(value[c]*w for row in patch
               for c, w in zip(row, kernel))

factors = [(1, 1, 1, 1), (4, 4, 1, 1), (8, 4, 2, 1), (27, 9, 3, 1)]
for detail in (False, True):
    v = {k: project(p, detail) for k, p in zip("ABCD", patches)}
    counts = []
    for h in factors:
        groups = {}
        for order in permutations("ABCD"):
            n = sum(v[k]*w for k, w in zip(order, h))
            groups.setdefault(n, []).append("".join(order))
        counts.append(len(groups))
        assert sum(map(len, groups.values())) == 24
        if h[0] == 8 and detail:
            assert groups[-500] == ["CADB", "DBCA"]
            print(groups[-500], -500 / (100*(1 + sum(h))))
    print(list(v.values()), counts)

for side, patch in [(224, 16), (224, 8), (448, 16)]:
    tokens = (side // patch)**2 + 1
    print(side, patch, tokens, tokens**2)
```

The two count lists should be `[1, 3, 6, 6]` and `[1, 6, 23, 24]`. Change the weights in the two right columns from 11 to 10. Predict what happens to the tied pair from the new patch values. Then update the assertion involving −500 and test your prediction.

[Review convolution](../BASICS/25.md) · [Compare text positions](../BASICS/28.md) · [Trace a tiny decoder](../BASICS/decoder.md)

<div class="dl-next" markdown>

One vector might identify a house. To label the roof pixel by pixel, which positions must remain distinct?

[Attention and Transformers](../ROUTES/dl.md#attention) [Classification and semantic segmentation :material-arrow-right:](../DEEP_LEARNING/readout.md)

</div>
