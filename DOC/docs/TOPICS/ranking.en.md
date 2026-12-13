# Why didn’t the book you wanted most make the list?

You often borrow astronomy books, but this weekend you are going to the coast. **F, Life in a Tide Pool**, is the book you want most. The recommendation page has five slots. The system finds five candidates, and F is missing. It finds one more, and F appears. Add one more and F disappears again.

Follow F through the system. The two disappearances call for different fixes.

## If the first stage misses a book, can the next one rescue it? { #intuition }

Here are two sets of scores for seven books. The model assigns $s$ points out of 100 based on what it knows. You read every description and give your own interest grade $y$. A 0 means no interest, 1 means you would browse, 2 means you want to read it, and 3 marks your favorite. **The model cannot see these grades.** We save them for evaluation. The books and scores are invented for this lesson.

| Book | Topic | $s$ | $y$ |
| :--- | :--- | ---: | ---: |
| A Moon Atlas | Sky | 100 | 2 |
| B Star Guide | Sky | 95 | 2 |
| C Meteors | Sky | 90 | 1 |
| D Jupiter at Night | Sky | 85 | 1 |
| E Telescopes | Sky | 80 | 1 |
| F Life in a Tide Pool | Coast | 70 | 3 |
| G Baking Cookies | Baking | 20 | 0 |

A fast first stage finds a small pool of **candidates**. This is **retrieval**. A second stage can spend more computation scoring candidates to decide what to show first. This is **ranking**. [Covington and colleagues describe such a two-stage recommender](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/) for YouTube. Here we fix the retrieval order as **A B C D G F E**. Only the second stage sorts by decreasing $s$. Find F in the top row and follow its teal line to the bottom row.

<div data-ranking="pool">With 5 candidates, F is missing. With 6, F ranks 5th. With 7, E pushes F down to 6th and the top five become A B C D E.</div>

Press **Reset** and keep **Model score**. Only books to the left of the orange gate can enter ranking. Dashed covers are outside the pool. A cross at the end of a line means a candidate missed the top five. The bottom row shows positions 1 through 5 from left to right.

1. **Pool size 5.** Retrieval stops at G. F never reaches the ranker. Switch to **Reader grade** to give the ranker the answers for this comparison. It still cannot show F. Return to **Model score**.
2. **Pool size 6.** F beats G by 70 points to 20 and takes the fifth slot.
3. **Pool size 7.** E scores 80, pushing F down to sixth. Now ranking by reader grade puts F first. This time F disappeared at the ranking stage.

### Does retrieving more always make the list better?

Count every book with $y>0$ as relevant. There are 6 in the whole catalog, so all three fractions under the diagram use 6 as their denominator. This is like asking how many of all the real cat photos we recovered in [The confusion matrix example](../MACHINE_LEARNING/index.md).

- **Pool hits** counts how many relevant books reached the candidate pool. Call this number $h$. Retrieval recall is $h/6$.
- **Hit limit** imagines putting the relevant candidates first. Only five books fit, and a missing book cannot take a slot.
- **Top 5 hits** counts relevant books actually shown. As long as the ranker can only choose from the pool, the following bound holds.

$$
\mathrm{Recall}@5\le\frac{\min(5,h)}{6}.
$$

Increasing the pool from 6 to 7 improves retrieval recall from $5/6$ to $6/6$. Top-five recall is $5/6$ in both cases, the best possible value each time. Yet your favorite F gave way to E, which you would only browse. Grouping all positive grades together erased exactly that difference.

<div class="ai-quiz" role="group" aria-label="Locate the stage that lost F">
  <strong>Keep the 5 candidates A B C D G. Change only F’s ranking score to 100. How many relevant books can appear in the top five at most?</strong>
  <button type="button" data-correct="true" data-why="Only A through D are relevant in this pool. Ranking never gets to read F’s new score.">4 books</button>
  <button type="button" data-why="All five slots can be filled, but G has grade 0. Count the available relevant books separately from the slots.">5 books</button>
  <button type="button" data-why="6 is the number of relevant books in the catalog. Here the candidate pool and the five slots both impose limits.">6 books</button>
  <output aria-live="polite"></output>
</div>

## Why does moving one book matter so much? { #derive }

Let all seven books enter the pool. Lift F out and leave the others in model order A B C D E G. Insert F at different positions, shifting the books below it down one slot. **We are moving F by hand to isolate the effect of position.** Which gains more, moving from 6th to 5th or from 5th to 4th?

<div data-ranking="discount">With exponential gains, placing F at ranks 6, 5, 4, 3, 2 and 1 gives nDCG@5 of about 0.554, 0.761, 0.784, 0.822, 0.868 and 1.000.</div>

Read down each column. Below the cover is the book’s **gain**, followed by the **discount** for that position. The pale bar shows the most a grade 3 book could earn there. The solid bar shows this book’s contribution. Each displayed number is rounded separately, while totals use unrounded values.

### From one column to the whole list

Start with **Exponential** gains. Grades 0, 1, 2 and 3 earn 0, 1, 3 and 7 points. Write $d_i$ for the weight at rank $i$. The first weight is 1 and the third is $1/2$. The formula below applies to the first five slots. Later weights are 0.

$$
\begin{aligned}
g(y)&=2^y-1,\\
d_i&=1/\log_2(i+1).
\end{aligned}
$$

Sum the five contributions to get **discounted cumulative gain**, or DCG. Let $y_i$ be the grade at position $i$ and write $D$ for the resulting DCG. The maximum possible over the catalog is the ideal DCG, or IDCG, written $D^*$. Divide by it to obtain the normalized score, nDCG.

$$
D=\sum_{i=1}^5 d_i\,g(y_i)
$$

$$
\mathrm{nDCG}@5=D/D^*
$$

We use the gain and discount form in [Burges, section 3, equation 5](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/MSR-TR-2010-82.pdf#page=5), taking logarithms to base 2. Another base greater than 1 scales numerator and denominator by the same positive constant. If every grade is 0, the denominator vanishes. The program below returns `None` in that case. When aggregating over readers, say how those lists are handled.

**Put F first.** F A B C D is in descending grade order. Why is this optimal? If a lower grade precedes a higher one, swapping them earns the **difference in gains times the difference in position weights**. The better book gets the larger weight. This can only increase the total or leave it unchanged. Books below the cutoff can take part in these swaps with weight 0.

$$
\begin{aligned}
D^*&=7+3d_2+3d_3\\
   &\quad +d_4+d_5\\
   &\approx11.210.
\end{aligned}
$$

**Put F third.** The list is now A B F C D. The second slot still holds a grade 2 book, so only the first and third contributions differ from the ideal. The loss is exactly $(7-3)(1-1/2)=2$. That gives $D\approx9.210$ and nDCG about **0.822**. Switch to **Linear** gains, using $g(y)=y$. No book moved, yet nDCG rose to **0.918**. The gain difference between grades 3 and 2 shrank from 4 to 1, and the ideal value changed too. Check gain conventions before comparing results.

<div class="ai-quiz" role="group" aria-label="Check the change at rank five">
  <strong>Return to exponential gains. How much DCG do we gain by moving F from 6th to 5th?</strong>
  <button type="button" data-why="That is F’s whole contribution at rank five. E used to earn points in that slot too.">2.708</button>
  <button type="button" data-correct="true" data-why="The fifth gain changes from 1 for E to 7 for F. The net increase is 6 times 0.38685.">2.321</button>
  <button type="button" data-why="This is close to the gain from swapping F with a grade 1 book between ranks four and five. The sixth slot earns nothing.">0.263</button>
  <output aria-live="polite"></output>
</div>

Going from fifth to fourth adds only $6(d_4-d_5)\approx0.263$. Both moves cover one slot, but crossing the cutoff matters much more. [The LambdaRank derivation, equation 6](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/MSR-TR-2010-82.pdf#page=8) weights a pair’s training signal by the absolute nDCG change caused by swapping the pair. Divide each DCG change above by $D^*$ to get that change in nDCG. A small change to a model score that leaves the order intact does nothing to nDCG itself. That makes direct optimization tricky.

### How can a list miss the favorite and still earn a perfect score?

Return to the first diagram with 5 candidates, A B C D G. They are already in descending grade order with $D\approx5.823$. If we find the ideal order only within these 5 candidates, the denominator is also 5.823 and the result is **1**. For a whole-catalog evaluation the denominator is 11.210, giving about **0.519**. One calculation tests the ordering within the pool. The other also accounts for what retrieval left out.

Combine the two checks. Write $U$ for the highest DCG achievable in the candidate pool. Whenever $U>0$, we can multiply and divide by that same number.

$
\frac{D}{D^*}=\frac{D}{U}\times\frac{U}{D^*}
$

The first factor measures **how well the ranker uses the pool**. The second gives **the ceiling imposed by retrieval**. With 5 candidates we get approximately $1\times0.519$. With all 7 we get about $0.554\times1$, so the entire loss now comes from ranking. If $U=0$ while $D^*>0$, all candidates have grade 0. The final score must be 0, and the first factor is undefined.

## Five astronomy books in a row. How can we offer something new? { #research }

Keep the pool at 7. Each book has a model score on its own. Suppose we have already picked *Moon Atlas* (A). Which would add more new material to this list, *Star Guide* (B) or *Life in a Tide Pool* (F)?

[Carbonell and Goldstein’s maximal marginal relevance (MMR), section 2](https://www.cs.cmu.edu/afs/cs/Web/People/jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf) selects one remaining candidate at a time. Call the selected set $S$ and divide the model score by 100 to get $r_i$. For easy arithmetic, set similarity to 1 for two books on the same topic and 0 otherwise.

$$
p_i=\max_{j\in S}\mathrm{sim}(i,j)
$$

$$
M_i=\lambda r_i-(1-\lambda)p_i
$$

Set $p_i=0$ before the first pick. Choose the highest net score $M_i$, breaking ties by higher original model score, then alphabetically. Notice the **maximum**. Whether one or three astronomy books have been selected, another astronomy book incurs the same penalty.

<div data-ranking="mmr">Weights 1, 0.80, 0.75 and 0.50 give ABCDE, ABFCD, AFBCD and AFGBC. The last list adds baking, but also includes G, a book the reader does not want.</div>

Press **Reset**. The short orange line marks the current slot. Each row below starts with a book and $r_i$. Teal adds relevance to the right, orange subtracts a repeat penalty to the left. The diamond marks the net score, printed at the far right. After each pick we recompute scores against the updated list. Move to slot 5 to see nDCG@5 for the complete list.

### Can we predict the second pick?

A always comes first because all the displayed $\lambda$ values are positive. Pause at slot 2 and choose **0.75**. B shares A’s topic. F has a different one.

$$
\begin{aligned}
M_B&=0.75(0.95)-0.25\\
   &=0.4625,\\
M_F&=0.75(0.70)=0.525.
\end{aligned}
$$

F leads. For F to beat B outright, the penalty it avoids must outweigh what it loses on model score.

$$
1-\lambda>0.25\lambda
$$

The threshold is **0.80**. Switch to it. Both books score 0.56, so our tie rule picks B. At slot 3, C earns 0.52 while F still earns 0.56 and wins. The first three slots now match A B F in the second diagram.

<div class="ai-quiz" role="group" aria-label="Check the repeat penalty">
  <strong>Keep 0.80 with A and B already selected. C has a model score of 90. Why does it still earn 0.52?</strong>
  <button type="button" data-why="Adding the two penalties would give 0.32. The formula only looks at the largest similarity.">Deduct 0.20 twice</button>
  <button type="button" data-correct="true" data-why="The maximum similarity is still 1. The relevance term is 0.72. Subtracting 0.20 gives 0.52.">Deduct 0.20 once</button>
  <output aria-live="polite"></output>
</div>

### Does an extra topic make the reader happier?

Lower the weight from **0.75** to **0.50** and compare slot 3. Both lists start with A and F. At 0.50, B gets $0.475-0.5=-0.025$. G shares no topic with the selected books, so it gets $0.5\times0.2=0.1$ and takes the third slot despite the reader’s lack of interest.

| $\lambda$ | Top 5 | Topics | nDCG |
| ---: | :--- | ---: | ---: |
| 1.00 | ABCDE | 1 | 0.554 |
| 0.80 | ABFCD | 2 | 0.822 |
| 0.75 | AFBCD | 2 | 0.868 |
| 0.50 | AFGBC | 3 | 0.811 |

From the second row to the third, the topic count stays fixed while F moves up one slot. From the third to the fourth, the topic count grows while relevant books fall from 5 to 4. Here nDCG uses only individual grades and positions. It gives no direct bonus for covering more topics. Someone studying the Moon might even want a whole page of astronomy books.

[Section 3 of the original MMR paper](https://www.cs.cmu.edu/afs/cs/Web/People/jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf) describes a pilot with 5 students. For a final search task 80% chose MMR, which means 4 people. That percentage measures a choice of search method. It cannot pick 0.75 for our reader, and the toy table measures no real reader’s satisfaction.

### Reproduce the three diagrams from one catalog

The program runs all three pool sizes. Then it tries all 2520 ordered choices of 5 books out of 7 to check the ideal DCG independently. The middle six lines compare the gain rules. The final four lines print weight as a percentage, list, topic count, relevant count and nDCG. Fractions keep floating-point noise from breaking the tie at 0.80.

```python
from fractions import Fraction
from itertools import permutations
from math import isclose, log2

ids = "ABCDEFG"
retrieval = "ABCDGFE"
s = dict(zip(ids, [100, 95, 90, 85, 80, 70, 20]))
y = dict(zip(ids, [2, 2, 1, 1, 1, 3, 0]))
topic = dict(zip(ids, "1111123"))

def dcg(order, linear=False):
    gains = [y[i] if linear else 2**y[i] - 1 for i in order[:5]]
    return sum(g/log2(r+1) for r, g in enumerate(gains, 1))

def ndcg(order, universe=ids, linear=False):
    ideal = sorted(universe, key=y.get, reverse=True)
    best = dcg(ideal, linear)
    return dcg(order, linear)/best if best else None

def hits(order):
    return sum(y[i] > 0 for i in order)

for m in (5, 6, 7):
    pool = retrieval[:m]
    shown = "".join(sorted(pool, key=lambda i: (-s[i], i))[:5])
    assert hits(shown) <= min(5, hits(pool))
    print(m, shown, hits(pool), hits(shown), round(ndcg(shown), 3))

ideal = max(dcg(p) for p in permutations(ids, 5))
assert isclose(ideal, dcg("FABCD"))
assert isclose(ideal - dcg("ABFCD"), 2)
assert ndcg("ABCDG", "ABCDG") == 1
assert ndcg("ABCDG") < 0.52 and ndcg("G", "G") is None
for pos in range(6, 0, -1):
    row = list("ABCDEG")
    row.insert(pos-1, "F")
    print(pos, round(ndcg(row), 3), round(ndcg(row, linear=True), 3))

def mmr(pool, weight, unit=100):
    chosen = ""
    for _ in range(min(5, len(pool))):
        def value(i):
            dup = max((int(topic[i] == topic[j]) for j in chosen), default=0)
            return weight * Fraction(s[i], unit) - (1-weight)*dup
        rest = [i for i in pool if i not in chosen]
        chosen += min(rest, key=lambda i: (-value(i), -s[i], i))
    return chosen

for percent in (100, 80, 75, 50):
    row = mmr(ids, Fraction(percent, 100))
    count = len({topic[i] for i in row})
    print(percent, row, count, hits(row), round(ndcg(row), 3))

w = Fraction(3, 4)
assert mmr(ids, w) == "AFBCD" and mmr(ids, w, unit=1) == "ABCDE"
assert mmr(ids, Fraction(4, 5)) == "ABFCD"
assert "F" not in mmr(retrieval[:5], w)
```

**Change two conditions.** First add 90 to the final loop of weight percentages. At slot 5, E earns $0.9(0.8)-0.1=0.62$ and F earns $0.9(0.7)=0.63$. Expect ABCDF and nDCG about 0.761. Then check the `unit=1` case near the end. With raw model points, E still earns $0.75(80)-0.25=59.75$, far above F’s 52.5. Even at weight 0.75 we are back to five astronomy books. When reproducing a study, check the scales of both relevance and similarity.

For a study with your own books, ask readers to grade them for two goals, finding a book on a given subject and exploring unfamiliar topics. Fix the candidate sets, gains and tie rules. Choose a weight on a [validation set](../BASICS/03.md), then check readers who did not participate in tuning. Report retrieval recall, catalog-wide nDCG and topic counts separately. If you only have clicks on displayed books, remember that readers who never saw F had no chance to click it. That alone cannot justify assigning it grade 0.

[Review precision and recall](../MACHINE_LEARNING/index.md) · [Separate ranking from calibration](../BASICS/11.md) · [See how retrieval affects answers](rag.md)
