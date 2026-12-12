# Why can RAG find the right sources and still get the answer wrong?

**When does Saturday's paper plane class at Starlight Hall start, and what should I bring?** An assistant says, “It starts at 10:00 [B]. Bring one sheet of A4 paper [B].” Both answers are correct. Yet you open notice B and find no mention of paper. Where did the mistake happen?

This can happen in retrieval-augmented generation (RAG). A system searches external material, passes selected text to a generator and asks it to answer the question. Check **what the search returned, what the generator received and what the answer cited** separately.

## Intuition · Follow a notice that nearly gets lost { #intuition }

### Find the answer yourself

Here is the entire collection. Each of these five fictional notices is a passage that can be retrieved independently. Cover the last column and find the two that directly establish the answers.

| ID | Original notice | Human check |
| --- | --- | --- |
| A | Sunday at Starlight Hall. The paper plane class starts at 09:00. Bring scissors. | Wrong day |
| B | Saturday at Starlight Hall. The paper plane class starts at 10:00. | Supports the time |
| C | Saturday at Starlight Hall. For the paper plane class, pack one sheet of A4 paper. | Supports the item |
| D | Saturday at Starlight Hall. The kite class starts at 14:00. Bring markers. | Wrong class |
| E | Saturday at Starlight Hall. Café service starts at 08:00. | Unrelated service |

Record **B and C** as the gold evidence for this question, one notice per requested fact. We choose this answer key before evaluating the system. The stars show it to you. The scoring function never sees them.

### Figure 1 · Which notices reach the context?

Let the animation run once. Select **C** and check the underlined words. Why does it initially score below A despite answering half the question? Pause at step 4. Lower the candidate count $K$ from 4 to 3 and watch which notice disappears.

<div data-rag="ranking"></div>

**Step 1. Count matches.** Extract five search phrases from the question in this order, “Starlight Hall”, “Saturday”, “paper plane”, “starts” and “bring”. For this experiment we use “starts” for “start” in the question. Score one point per phrase present, ignoring case and repetitions. A dot denotes zero. The thin line under a row shows its score out of 7, including up to 2 bonus points in a later step. Select a row and use the up and down keys to inspect nearby rows.

C says “pack” where the search expects “bring”. Its first three entries match, so it earns 3 points. A is for Sunday, but it matches the hall, class, “starts” and “bring”, earning 4 points. Treat the five indicators for each passage as a vector $x_d$. The query vector $q$ has five ones, so the score is a [dot product](../FOUNDATIONS/index.md).

$$
\begin{aligned}
s(d)&=q^\top x_d\\
s(C)&=1+1+1+0+0\\
&=3
\end{aligned}
$$

**Step 2. Keep the top $K$.** A, B and D earn 4 points each. C and E earn 3 each. Break ties alphabetically. Keeping four gives **A, B, D, C** in that order. Keep only three and C disappears. Dashed gray rows are out of this round.

**Step 3. Rerank only the shortlist.** Ask whether hall, day and class all match. Add 2 points if they do. B moves from 4 to 6, C from 3 to 5. A and D stay at 4. The arrows show the score changes. This rule checks conditions in the question without knowing the start time or what to bring.

**Step 4. Fill the context.** The context here is the text the reader actually receives. With $M=2$ slots, the first two notices in teal reach the reader. Each passage takes one slot in the diagram. Real models measure length in [tokens](../BASICS/28.md). A question and its answer also need room, and passages vary in length.

### Locate the point of failure

Keep $M=2$ and reproduce each row. Both fractions count the two gold passages.

| Pool size | Rerank | Gold in pool | Context | Gold in context |
| ---: | --- | --- | --- | --- |
| 3 | On | 1/2 | B, A | 1/2 |
| 4 | Off | 2/2 | A, B | 1/2 |
| 4 | On | 2/2 | B, C | 2/2 |

In row one, C never enters the pool. Reranking cannot rescue it. In row two, C is retrieved but ranks fourth, below the context cutoff. Only row three gives the reader both sources. Press “Check in Figure 2” to pass your current context to the next experiment in the same order.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Keep the pool at 3 and reranking on. Can increasing the context from 2 to 5 slots recover the notice about A4 paper?</strong>
  <button type="button" data-why="Capacity limits how many candidates fit. The current pool contains A, B and D. It lacks C.">Yes, all five could fit</button>
  <button type="button" data-why="C must first enter the pool. The current scoring rule needs at least four candidates to include it." data-correct="true">No, C has to enter the pool first</button>
  <output aria-live="polite"></output>
</div>

## Derivation · Retrieval, correctness and evidence { #derive }

### Figure 2 · Follow a citation back to its source

Figure 2 also works independently. Reset to **BC**, meaning B first, then C. Step 3 checks the time and step 4 checks the item. Watch the cited passage outlined in purple. When does it differ from the source outlined in teal?

<div data-rag="evidence"></div>

Three simple programs stand in for a generator. We have manually transcribed each time and item into two fields, leaving missing fields empty. The readers can only use the passages handed to them. A separate checker then consults the answer key.

1. **Cite first.** Check the session and read 10:00 from B and A4 paper from C, but attach B to both claims. Correct 2/2, supported 1/2. This reproduces the opening puzzle.
2. **Check scope.** Keep BC. Cite the passage that supplied each value. Both scores reach 2/2. Now switch to BA. A describes Sunday, so the reader leaves the item unanswered.
3. **First value.** Choose ABDC. Both B and C are present. The reader copies the first time and item it finds, getting 09:00 and scissors. Both citations identify a real passage, but it describes Sunday. Correct 0/2, supported 0/2.

Run a controlled comparison. Keep “First value” and switch between **AB** and **BA**. The same notices yield 09:00 in one order and 10:00 in the other. This follows from the first-value rule. It gives us no basis for assuming that real language models always prefer the start.

<div class="ai-quiz" role="group" aria-label="Change just the citation">
  <strong>The answer stays “10:00, A4 paper”. Both claims initially cite B. Change only the supply citation from B to C. Which score rises?</strong>
  <button type="button" data-why="Both facts were already right. The change affects where a reader checks them.">Answer accuracy</button>
  <button type="button" data-correct="true" data-why="B states the time and C states the supply. Both claims now appear in their cited notices. Support rises from 1/2 to 2/2.">Citation support</button>
  <button type="button" data-why="The candidate notices never changed. Retrieval recall stays where it was.">Candidate recall</button>
  <output aria-live="polite"></output>
</div>

### What do the two limits control?

Let $G$ be the set of gold sources, $T$ the top $K$ candidates, and $P$ the passages actually passed to the reader. Vertical bars count members of a set. Apply [recall](../MACHINE_LEARNING/index.md) twice to see how much required evidence survives each stage.

$$
\begin{aligned}
R_K &= \frac{|G\cap T|}{|G|}\\[3pt]
V_M &= \frac{|G\cap P|}{|G|}\\[3pt]
V_M &\le R_K
\end{aligned}
$$

The last line follows from $P\subseteq T$. When we only rerank, every displayed passage comes from the original shortlist. Reranking can raise visible coverage while candidate recall stays fixed. If the system launches another search, include its results when counting the expanded pool.

**Would a one-point bonus suffice?** Keep $K=4,M=2$ and call the bonus for matching all three conditions $b$. C has to beat A to join B in the two available slots.

$$
\begin{aligned}
s'(C)&=3+b\\
s'(A)&=4\\
3+b>4&\iff b>1
\end{aligned}
$$

With a bonus of 1, B scores 5 and A, C and D tie at 4. Alphabetical order still puts A ahead of C. A bonus of 2 is the smallest positive integer that works here. Changing the vocabulary or tie rule can change that threshold.

### Why keep the denominator at two?

Judge each field twice. **Correct** means that the value matches the answer key. **Supported** means that the citation is present in the context, describes the requested session and explicitly supplies that value. An unanswered field earns neither point.

Suppose the reader fills $n$ fields, of which $s$ have support. For $n>0$, the displayed support fraction splits into two factors.

$$
\frac{s}{2}
=\frac{n}{2}\cdot\frac{s}{n}
$$

Try BA with “Check scope”. The reader gives only the time. Its one stated fact has support, giving 1/1 for the last factor, but only half the request is complete. If it answers nothing, $s/n$ is undefined while the displayed $s/2$ stays zero. Abstaining can prevent a guess. We still want the missing information to be visible.

## Research · How did the original RAG models combine sources? { #research }

### Two passages, two probabilities

Our demo hands an ordered list of notices to a rule-based reader. In [Sections 2.1–2.3 of the original RAG paper](https://arxiv.org/pdf/2005.11401#page=3), Lewis and colleagues use inner products of learned query and document vectors for retrieval. The generator computes probabilities conditioned on the question and one passage at a time. The model weights predictions by the retriever's probabilities, summing only over the highest-ranked passages to approximate a sum over the entire collection. The paper presents two orders of operations.

Fix a target sequence of just two tokens. These are artificial tokens for a probability calculation, independent of the two answer fields above. Assume two passages with equal retrieval weights. For passage $d$, $a_d$ is the probability of the first target token and $b_d$ is the conditional probability of the second given the first.

| Passage | $a_d$ | $b_d$ |
| --- | ---: | ---: |
| B | 0.9 | 0.1 |
| C | 0.1 | 0.9 |

**RAG-Sequence** multiplies the probabilities under each passage first, then averages whole-sequence probabilities with the retrieval weights.

$$
\begin{aligned}
P_{\rm seq}
&=\tfrac12(a_Bb_B+a_Cb_C)\\
&=\tfrac12(0.09+0.09)\\
&=0.09
\end{aligned}
$$

**RAG-Token** averages over passages at each position first, then multiplies the two conditional probabilities.

$$
\begin{aligned}
P_1&=(a_B+a_C)/2\\
P_2&=(b_B+b_C)/2\\
P_{\rm tok}&=P_1P_2\\
&=0.5\times0.5=0.25
\end{aligned}
$$

Expand the second product and you find cross-passage combinations like $a_Bb_C$ and $a_Cb_B$. With two equally weighted passages, subtract the two probabilities and collect terms to see which one is larger.

$$
\begin{aligned}
\Delta &= P_{\rm seq}-P_{\rm tok}\\
4\Delta &= a_Bb_B+a_Cb_C\\
&\quad -a_Bb_C-a_Cb_B\\
&=(a_B-a_C)(b_B-b_C)
\end{aligned}
$$

Here B favors the first token and C favors the second. The factors have opposite signs, giving $\Delta=-0.16$. If the same passage strictly favored both tokens, the difference would be positive. For a single target token, both methods reduce to the same weighted average. These are constructed probabilities. A value of 0.25 describes this particular sequence and cannot rank overall model accuracy.

### Replay the experiment with the standard library

The five digits correspond to the five match columns in Figure 1. Each output line gives the candidate order, context order, number of gold passages retrieved and number visible. `check` returns the counts of correct and supported answers. The final lines independently verify the two probability calculations.

```python
from math import isclose

# ID -> (five matches, start time, item)
cards = {
    "A": ("10111", "09:00", "scissors"),
    "B": ("11110", "10:00", None),
    "C": ("11100", None, "A4"),
    "D": ("11011", "14:00", "markers"),
    "E": ("11010", "08:00", None),
}
gold = {"B", "C"}

def same_session(d):
    return cards[d][0].startswith("111")

def retrieve(k, m, bonus):
    def score(d):
        return cards[d][0].count("1")
    pool = sorted(cards, key=lambda d: (-score(d), d))[:k]
    def new_score(d):
        return score(d) + bonus * same_session(d)
    page = sorted(pool, key=lambda d: (-new_score(d), d))[:m]
    return "".join(pool), "".join(page)

def check(page, mode):
    correct = supported = 0
    for field, expected in [(1, "10:00"), (2, "A4")]:
        for d in page:
            if mode != "first" and not same_session(d):
                continue
            value = cards[d][field]
            if value is None:
                continue
            cite = page[0] if mode == "misplace" else d
            correct += value == expected
            supported += same_session(cite) and cards[cite][field] == value
            break
    return correct, supported

for k, m, bonus in [(3, 2, 2), (4, 2, 0), (4, 2, 2), (4, 4, 0)]:
    pool, page = retrieve(k, m, bonus)
    print(pool, page, len(gold.intersection(pool)), len(gold.intersection(page)))

assert retrieve(3, 2, 2)[1] == "BA"
assert retrieve(4, 2, 1)[1] == "BA"
assert retrieve(4, 2, 2)[1] == "BC"
assert check("BC", "misplace") == (2, 1)
assert check("BC", "strict") == (2, 2)
assert check("BA", "strict") == (1, 1)
assert check("ABDC", "first") == (0, 0)

a, b = (0.9, 0.1), (0.1, 0.9)
seq = sum(x * y for x, y in zip(a, b)) / 2
tok = (sum(a) / 2) * (sum(b) / 2)
assert isclose(seq, 0.09) and isclose(tok, 0.25)
assert isclose(4 * (seq - tok), (a[0] - a[1]) * (b[0] - b[1]))
```

### How can we evaluate citations from real models?

In [Section 3.3 and Figure 3 of ALCE](https://aclanthology.org/2023.emnlp-main.398.pdf#page=4), Gao and colleagues use a natural language inference model to check whether the passages cited for a statement jointly support it. They also evaluate irrelevant citations separately. Our experiment uses manually assigned fields and a denominator of two required facts. ALCE averages citation recall over generated statements. The 1/2 here cannot be reported directly as the paper's metric.

On page 4, look at Figure 3. Of the 3 statements, only statement 2 lacks support. Citation precision counts each use of a source. Of 6 citations, 4 score 1 point each. Statement 3 cites passages 2, 4 and 5. Passage 2 alone cannot support the claim, and passages 4 and 5 together still support it after removal. So this use of passage 2 scores 0.

<div class="ai-quiz" role="group" aria-label="Count statements and citations separately">
  <strong>In statement 3, remove only the citation to passage 2. Hold other citation scores fixed. What are the new citation recall and precision, in that order?</strong>
  <button type="button" data-why="The same two statements still have support. But there is 1 fewer citation, so precision can no longer use 6 as its denominator.">2/3 and 4/6</button>
  <button type="button" data-why="Removing an irrelevant citation can improve precision. Statement 2 still lacks evidence, so recall cannot reach 3/3.">3/3 and 4/5</button>
  <button type="button" data-correct="true" data-why="Statements 1 and 3 still have support, giving 2/3. A citation scoring 0 disappeared, so the total stays at 4 while the citation count drops to 5.">2/3 and 4/5</button>
  <output aria-live="polite"></output>
</div>

**A question to investigate.** When C goes missing, did the retriever miss a synonym or did the reader ignore available evidence? Replace “pack” with “bring” in C and change `11100` to `11101` in the code. Keep the original assertions at first and see which one fails. At $K=3$, can C now enter the pool? Then hold the passage set fixed, vary only its order and record answers, citations and abstentions for each field.

With a real [language model](../BASICS/30.md), repeat both comparisons on new questions that played no role in rule design. Keep the prompt, model version and generation settings fixed. Have people independently check whether the cited material supports the entire statement. Changing only retrieval or only passage order at a time helps identify where a fix is needed.

**Another question**　[Both say “48 pages left.” Which answer has evidence?](agents.md)
