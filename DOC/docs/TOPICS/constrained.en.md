# Why so many cat cards when every card is valid?

You build a card dispenser that accepts just four designs.

`[CAT]`　`[CAT]!`　`[DOG]`　`[DOG]!`

Give the same model two different checkers. One waits until the whole card is written, discards bad cards and tries again. The other rules out bad choices as the model writes. **Every card you receive passes inspection, yet one machine gives you 20% cats and the other 60%.** Where do the extra cats come from?

Try running the checker first, then the dispenser. All the numbers come from a small model you can count by hand.

## Halfway through a card, can you still finish? { #intuition }

The text written so far is a **prefix**. The four allowed designs define our **grammar**. Start by writing one character at a time. To test a character, imagine appending it. Which rows would still begin with the text on your card?

<div data-constrained="prefix">The prefix [C leaves two possible cat cards. At [CAT] you may stop or add !. Adding ? instead leaves no matching card.</div>

Press **Reset** and follow `[CAT]!`. Checked rows still match. Teal tiles are characters already written. Orange outlines show the next choices. `EOS` signals the end of a sequence without printing a character.

- **Length 2.** `[C` rules out the dog cards. Both remaining rows suggest `A`, so there is only one next character. Stopping here would leave both cards unfinished.
- **Length 5.** `[CAT]` is a finished card and the beginning of a longer one. Send `EOS` or add `!`.
- **Length 6.** Switch to `[CAT]?`. No row survives. This is a trial. The checker would block `?` before committing it.

These are two separate tests. A **viable** prefix matches at least one card. **Stopping** requires the text to be a complete card already. Even the longest card here uses only 6 characters, but the model also needs a chance to send the end signal. A short generation limit can cut off a promising beginning.

<div class="ai-quiz" role="group" aria-label="Check the end signal">
  <strong>What can follow [DOG]?</strong>
  <button type="button" data-why="Stopping works, but the longer dog card also starts here.">Only EOS</button>
  <button type="button" data-correct="true" data-why="The short card is complete. The longer one needs one more !. Each choice leads to a card.">EOS or !</button>
  <button type="button" data-why="No design allows a question mark. Adding ! later cannot erase it.">! or ?</button>
  <output aria-live="polite"></output>
</div>

## Why discard a whole token when its first three characters fit? { #derive }

A [token](../BASICS/28.md) is a chunk the model emits in a single step. Suppose the machine has already written `[C`. It can emit `AT]` in one go, finishing the word and closing the bracket. It could also propose `AT]?`. Both chunks begin the same way.

<div data-constrained="token">After [C, the token AT] can close the card. The final character of AT]? breaks the format, blocking that whole token. Without a standalone ], choosing AT leads to a dead end.</div>

Each candidate gets a fresh trial from **the same prefix**. “Fits” counts cards whose text still matches. The last column asks whether the text already forms a complete card. Decide whether to keep the token only after reading its last row.

1. Select `AT]?`. At `]` both cat cards still fit and one is complete. At `?` the count drops to 0. You cannot keep the first three characters and send back the fourth. The committed text is still `[C`.
2. Select `AT`. You have `[CAT` and still need `]`. A standalone `]` in the vocabulary lets you close the card, then send `EOS`.
3. Keep `AT` selected and set **Standalone ]** to **No**. Two cards still match but no token begins with `]`. Allowing `AT` would leave you stuck on the next step. Choosing `AT]` still works.

**Check the vocabulary yourself.** Both versions include `[`, `C`, `D`, `!` and the eight chunks below. Only the first adds a standalone `]`. Both allow the end signal `EOS`. The six buttons highlight a few candidates worth testing.

| Two letters | Close bracket | Add exclamation | Add question mark |
| --- | --- | --- | --- |
| `AT` | `AT]` | `AT]!` | `AT]?` |
| `OG` | `OG]` | `OG]!` | `OG]?` |

### How does the checker guide a model?

Test each candidate and keep those that can reach a complete card using the available vocabulary. Test the end signal separately against the current text. Mark blocked choices with 0 and allowed ones with 1. This row of switches is a **mask**. Zero out the blocked probabilities and divide each surviving probability by their sum. This is **local renormalization**. It fails if that sum is 0.

[Park et al., ICML 2025](https://proceedings.mlr.press/v267/park25l.html) study the mismatch between model tokens and grammar units. In [the authors’ v2 manuscript, section 2.2 and Figure 1](https://arxiv.org/pdf/2502.05111v2#page=2), trace how one model token can span multiple grammar units. We can list every possible card here. Larger grammars call for tracking how far the parser has read.

<div class="ai-quiz" role="group" aria-label="Check a completion against the vocabulary">
  <strong>Switch to [D and remove the standalone ]. Which token can you allow?</strong>
  <button type="button" data-why="This leaves [DOG. No next token starts with a closing bracket.">OG</button>
  <button type="button" data-why="The bracket completes a card but you cannot ignore the question mark in the same token.">OG]?</button>
  <button type="button" data-correct="true" data-why="This completes [DOG]! in one step. You can send EOS without a separate closing bracket.">OG]!</button>
  <output aria-live="polite"></output>
</div>

## If both branches can finish, why measure how often they finish? { #research }

Back to the two dispensers. The model always starts with `[`. It then gives probability only to the following choices. Start with the default settings.

| Prefix | Next chunk and probability |
| --- | --- |
| `[` | `C` at 60%, `D` at 40% |
| `[C` | `AT]` at 10%, `AT]?` at 90% |
| `[D` | `OG]` at 60%, `OG]?` at 40% |

Next, toss a fair coin. On heads, add `!` and stop. On tails, stop immediately. Toss even if a question mark is present. The coin cannot repair a bad card, so we can group the two outcomes together when counting cats and dogs.

<div data-constrained="mass">Of 100 cells in the base model, 60 start with a cat and only 6 of those are valid. Of the 40 dog cells, 24 survive. The whole-card filter gives cats 6/30 or 20%. Local masking gives them 60%.</div>

Press **Reset**. Keep `P(C)` at 60% and pause **C valid** at 10%. Each cell represents 1% of the original probability. The first 6 rows take the cat branch. In each row of 10 cells, only 1 purple square survives. The last 4 rows take the dog branch and keep 6 teal dots each. Crosses are cards spoiled by question marks. During playback, the second bar moves from the original mix to the filtered one.

**Filter whole cards.** Put only the filled cells into a bag. Draw uniformly from these 30 cells and cats account for $6/30=20\%$. Generating from the original model and independently retrying until a card passes gives the same proportion.

**Mask at every step.** At the choice between `C` and `D`, both can still finish. Their probabilities remain 60% and 40%. Inside the cat branch, `AT]?` gets blocked. The probability of `AT]` rises from 10% to $0.1/0.1=1$. All 54 cells that would have failed stay on the cat side. Dogs follow the same rule. Bring back the coin to check each finished card.

| Outcome | Base model | Local mask | Whole-card filter |
| --- | ---: | ---: | ---: |
| `[CAT]` | 3% | 30% | 10% |
| `[CAT]!` | 3% | 30% | 10% |
| `[DOG]` | 12% | 20% | 40% |
| `[DOG]!` | 12% | 20% | 40% |
| All invalid | 70% | 0% | 0% |

Both branches have exactly two valid endings. Their **probabilities** differ. Move **C valid** to 60%. Each row on either branch keeps 6 cells and the two bars agree. Move farther right and the local mask now gives cats too small a share.

**Change just the opening choice.** Reset **C valid** to 10% and switch `P(C)` to 50%. Cats and dogs now have 5 rows each. Cats keep 5 cells and dogs keep 30. The cat share on the second bar is $5/35=1/7$, displayed as 14.3%.

<div class="ai-quiz" role="group" aria-label="Count the mass before changing the denominator">
  <strong>Keep P(C) at 60% and move C valid to 40%. What fraction of valid cards are cats under whole-card filtering?</strong>
  <button type="button" data-why="24% is the original probability of getting a valid cat. You still need to divide by the probability of all valid cards.">24%</button>
  <button type="button" data-correct="true" data-why="Cats have 6 × 4 = 24 cells. Dogs have 4 × 6 = 24. Each gets half of the 48 surviving cells.">50%</button>
  <button type="button" data-why="That is the first-step probability of C and the result of local masking. The whole-card filter accounts for each branch’s success rate.">60%</button>
  <output aria-live="polite"></output>
</div>

### Can we sample correctly without drawing a whole card first?

Let $G$ mean that the output is valid and properly terminated. Write $s$ for the token path so far, $t$ for the next token and $st$ for the extended path. Use $P$ for the original **unmasked** model. Define

$$
h(s)=P(G\mid s).
$$

To choose $t$ and finish successfully, first take that step and then succeed from the new position. By [conditional probability](../BASICS/05.md),

$$
P(t,G\mid s)=P(t\mid s)h(st).
$$

When $h(s)>0$, write $Q$ for the next-token distribution conditional on eventual success.

$$
Q(t\mid s)=\frac{P(t\mid s)h(st)}{h(s)}.
$$

The denominator sums the numerators over all possible next tokens. At the default settings, cats get weight $0.6\times0.1=0.06$, dogs $0.4\times0.6=0.24$. Thus cats get only $0.06/0.30=0.2$ at the very first choice. Multiply these steps along a path and each intermediate $h$ cancels between one numerator and the next denominator. A valid ending has $h=1$, leaving the original path probability divided by $P(G)$.

Compare [Park et al., Grammar-Aligned Decoding, NeurIPS 2024, equations (1)–(2)](https://proceedings.neurips.cc/paper_files/paper/2024/file/2bdc2267c3d7d01523e2e17ac0a754f3-Paper-Conference.pdf#page=3). The local mask gives every viable branch a future weight of 1. When all allowed candidates with positive model probability at a prefix have the same positive chance of finishing, that common factor cancels. If their chances differ, their relative probabilities change.

**Token paths and text.** In the second diagram, `AT]` and `AT` followed by `]` can produce the same text. The equation works on token paths. If both paths have positive probability, add their contributions when counting cards. The third diagram deliberately gives each finished design a single positive-probability path.

### Check three proportions by enumerating 8 paths

Enumerate cat or dog, valid or spoiled, and with or without an exclamation mark. `None` means `EOS`. With `mask=True`, filter and renormalize at every step. With `mask=False`, keep all original outputs and normalize only the four valid cards at the end. In this model every candidate that passes the prefix test has a vocabulary completion.

```python
from fractions import Fraction as F

cards = ("[CAT]", "[CAT]!", "[DOG]", "[DOG]!")

def weights(s, k):
    if s == "[":
        return {"C": 6, "D": 4}
    if s in ("[C", "[D"):
        token, n = ("AT]", k) if s == "[C" else ("OG]", 6)
        return {token: n, token + "?": 10 - n}
    return {None: 1} if s.endswith("!") else {None: 1, "!": 1}

def run(k, mask):
    out = {}
    def visit(s, p):
        def allowed(t):
            if t is None:
                return s in cards
            return any(card.startswith(s + t) for card in cards)

        parts = [(t, w) for t, w in weights(s, k).items()
                 if w and (not mask or allowed(t))]
        total = sum(w for t, w in parts)
        if not total:
            raise ValueError("no allowed mass at " + s)
        for t, w in parts:
            q = p * F(w, total)
            if t is None:
                out[s] = out.get(s, 0) + q
            else:
                visit(s + t, q)
    visit("[", F(1))
    assert sum(out.values()) == 1
    return out

def cats(dist):
    return sum(dist.get(s, 0) for s in cards[:2])

for k, expected in [(1, F(1, 5)), (4, F(1, 2)), (6, F(3, 5))]:
    raw, local = run(k, False), run(k, True)
    z = sum(raw[s] for s in cards)
    exact = {s: raw[s] / z for s in cards}
    assert set(local) == set(cards)
    assert cats(local) == F(3, 5) and cats(exact) == expected
    assert (local == exact) == (k == 6)
    print(k, z, cats(local), cats(exact))

assert cats(run(0, False)) == 0
try:
    run(0, True)
except ValueError as error:
    print(error)
else:
    raise AssertionError("expected a dead end")
```

The first 3 lines begin with the number of successful cells per 10 in each cat row. Next come **the original valid fraction, the local cat share, and the cat share among valid originals**. The first line should be `1 3/10 3/5 1/5`. Add `(8, F(2, 3))` and try again. Cats now get $48/(48+24)=2/3$, above the local share of $3/5$.

Finally set the cat success rate to 0. The grammar still allows `AT]` but the model gives it no probability. Choosing `C` locally leads to `no allowed mass at [C`. The exact conditional distribution would avoid this branch from the start. If both branches have zero valid mass, the target conditional distribution itself is undefined.

### What if a large model has too many suffixes to enumerate?

Read [the authors’ v4 manuscript, Algorithm 1 and Theorem 2](https://arxiv.org/pdf/2405.21047v4#page=6). ASAp starts with an upper bound of 1 for unknown, potentially valid futures. After each sampled path it works backward to remove known invalid probability. Try one update at the default settings.

- If the first card is a cat, we learn that only 10% of the cat branch survives. Dogs remain unexplored. The next cat probability is $0.06/(0.06+0.4)=3/23$, even below the target $1/5$.
- Visit the dog branch to learn that it keeps only 60%. In this tiny model the later coin flip cannot spoil either valid branch, so both estimates are now exact.

The paper gives a limiting guarantee under assumptions including almost sure termination of the original model. Compare [Figures 5b and 5c and the results in section 4 of that version](https://arxiv.org/pdf/2405.21047v4#page=9). One example converges quickly and another slowly. At a finite budget, local masking can even have lower KL divergence.

**Check where zero lies.** Figure 5 labels divergence from the original model $P$. Let $R$ put mass only on valid outputs the model can generate, and let $Z=P(G)$. For a valid card, $P(w)=ZQ(w)$. Substituting into [KL divergence](../BASICS/information.md#derive) adds the same term $-\log Z$ to each card’s log ratio. Averaging under $R$ preserves that term.

$$
\begin{aligned}
D(R\Vert P)&=D(R\Vert Q)\\
&\quad-\log Z.
\end{aligned}
$$

For a fixed model and constraint the two values differ by a constant. Here $Z=0.30$. Even with perfect alignment, the first value is about 1.204 in natural log units. Changing the grammar can change that offset. In a replication, check validity, the mix of cats and dogs among valid outputs, and task success separately. A beautifully formatted cat card still fails a request for a dog.

[Revisit token sampling](../BASICS/30.md) · [Sampling more versus selecting correctly](passk.md)
