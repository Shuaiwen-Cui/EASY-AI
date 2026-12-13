# Two drumbeats, but which frames should get a label?

A short recording comes with just two words, “boom boom”. You know someone hit the drum twice. Nobody marked where each beat starts. If a model divides the clip into four pieces, does the first beat belong in piece 1 or piece 2? **Do we need both timestamps before we can teach the model to listen?**

In [Recurrent networks](27.md), a network reads a sequence in order. Now ask a network to score a few symbols at each position. **Connectionist Temporal Classification (CTC)** lets us train it using just the ordered transcript. We count every way of producing that transcript.

## See how one blank keeps two beats apart { #intuition }

### Separate the sound from the writing

Use **A** for a drumbeat and **B** for a bell. A dot **·** marks a blank. It writes nothing at that position. A frame is one position where the model outputs a set of probabilities. A drumbeat may span several frames. A blank can occur even when the recording contains sound.

Try four frames first. Both `AA·A` and `A·AA` can mean “boom boom”. The extra frame belongs to the first beat in one path and the second beat in the other. Without timestamps we need not choose either as the one correct alignment.

To count every possibility, shrink the example to **three frames**. These model outputs were chosen for hand calculation. Each row is a symbol. Each column is a frame and sums to 1. Imagine the network applying [Softmax](09.md#figure-b09) at each frame.

| Symbol | Frame 1 | Frame 2 | Frame 3 |
| --- | ---: | ---: | ---: |
| A drum | 0.6 | 0.2 | 0.6 |
| B bell | 0.1 | 0.3 | 0.1 |
| · blank | 0.3 | 0.5 | 0.3 |

Choose one symbol per column. The resulting sequence is a **path**. Start with `A·A`. If you erase the dot first, then merge adjacent identical letters, what will you lose?

<div data-ctc="collapse">The path A·A has probability 0.6 × 0.5 × 0.6 = 0.18. Merge adjacent repeats and then remove blanks to get AA. Reversing the order gives A by mistake.</div>

Press **Reset**, then **Next** to check each frame. Selecting a path takes you straight to the final comparison.

1. **Read three frames.** The outlines mark the selected probabilities. A starts at 0.6. A blank brings the product to $0.6\times0.5=0.3$. The last A gives $0.3\times0.6=0.18$.
2. **Merge adjacent identical symbols first.** `AAA` becomes A and `ABB` becomes AB. The dot in `A·A` keeps the two As apart.
3. **Remove all blanks.** `A·A` becomes AA. Stop there. The red row shows how reversing the order loses one beat. Try `···`. The three blanks leave the empty transcript ∅, with no letters at all.

### Why can we multiply the three probabilities?

Call the recording $x$. At frame $t$, write the probability of symbol $k$ as $p_t(k)$. Given the input, standard CTC multiplies the probabilities of the symbols selected along a path. For a three-frame path $\pi$ this gives

$$
\begin{aligned}
P(\pi\mid x)&=p_1(\pi_1)\\
&\quad\times p_2(\pi_2)\\
&\quad\times p_3(\pi_3).
\end{aligned}
$$

This is a modeling assumption. Once the input is given, the symbol chosen in one frame does not change the next frame’s probability table. Those probabilities can still come from a network that reads the surrounding context. Neighboring sound waves can certainly be similar. Compare the two path examples in [Graves et al., Section 3.1, equations (2) and (3)](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=3).

**The frame count sets a hard limit.** AB fits into two frames. AA needs at least one blank between its letters, so it needs three frames. A transcript of length $U$ with $r$ adjacent repeated pairs needs at least $U+r$ frames. One frame per letter plus a blank for every repeated pair is sufficient. If the network compresses three time positions into two output frames, AA must have probability zero.

<div class="ai-quiz" role="group" aria-label="Check the order of operations">
  <strong>What is the transcript of the four-frame path A A · A?</strong>
  <button type="button" data-why="Erasing the dot first would join all three As. The dot is still present when merging and separates the last A.">A</button>
  <button type="button" data-correct="true" data-why="Merge the first two adjacent As. This leaves A · A, which becomes AA when the blank is removed.">AA</button>
  <button type="button" data-why="Removing the blank alone would leave three As. The first two have no intervening blank and count only once.">AAA</button>
  <output aria-live="polite"></output>
</div>

## Derive a training signal without timestamps { #derive }

### Six ways to write one beat

Keep the same table. What probability does it give **one drumbeat A**? A can start anywhere in the three frames but must form a single run. Any B adds a bell, and `A·A` adds a second beat.

Measure probability 1 in 1000 units. For example, `A··` has probability $0.6\times0.5\times0.3=0.09$, or 90 units.

| Run length | Paths | Units per path |
| --- | --- | --- |
| 1 | `A··`, `·A·`, `··A` | 90, 18, 90 |
| 2 | `AA·`, `·AA` | 36, 36 |
| 3 | `AAA` | 72 |

Multiply for “and” along a path. Distinct paths are mutually exclusive, so add for “or” across paths. A gets $198+72+72=342$ units, giving probability **0.342**.

Three frames give $3^3=27$ paths. Thirty frames give $3^{30}$. Can we reuse the work that many paths have in common?

### Paths that meet can share the remaining computation

Expand the target A into three slots **· A ·**. Call the leading blank s0, the drumbeat s1 and the trailing blank s2. Both s0 and s2 read a blank. One has yet to see a beat, the other has finished it. **Paths at the same frame and slot have the same possible continuations.**

Read time from left to right. Each cell counts the units carried by all partial paths reaching it. Column 0 is before the sound starts, with all 1000 units at s0. The Frame 2 and Frame 3 buttons jump to the last letter of the target at that frame.

<div data-ctc="forward">For target A the last column contains 45, 198 and 144. Add only the final two cells to get 342. Target AA gets 180 units and AB gets 120.</div>

Press **Reset** and keep **A**. Moving one column right consumes one frame. A purple arrow stays in the same slot. A teal arrow advances one slot. **Sum the incoming units, then multiply by the current frame’s probability for the destination symbol.**

1. **Frame 1.** Slot s0 keeps $1000\times0.3=300$ units. Slot s1 gets $1000\times0.6=600$. The 100 units for B can never produce A. Leave them out and keep the original scale.
2. **Press Frame 2.** To reach s1, stay at s1 or move from s0. Together those give $600+300=900$. Multiply by 0.2 to get 180. This column also has 150 at s0 and 300 at s2.
3. **Press Frame 3.** Slot s1 gets $(180+150)\times0.6=198$. Advance one step and s2 gets $(300+180)\times0.3=144$.
4. **Press Sum.** Paths ending in A finish at s1. Those ending in a trailing blank finish at s2. Together they still give 342. The 45 units at s0 have yet to emit anything and must be excluded.

This 198 happens to match the first row of our earlier table. Check its members. The 198 here consists of `··A`, `·AA` and `AAA`, worth 90, 36 and 72 units respectively.

### Why does AB get an extra arrow?

Choose **AA**, then **Frame 2**. The expanded target is **· A · A ·**. Its second A is at s3. Can the 600 units at the first A in frame 1 go straight there? The red cross blocks that route. Two consecutive frames of A would collapse to one A. A blank at s2 must intervene. The earliest possible second A is at frame 3. Press **Sum**. Only `A·A` contributes, with 180 units.

Switch to **AB**, then **Frame 2**. Now an orange arrow appears. Two different adjacent letters survive merging. Jumping straight from s1 to s3 is legal. Multiply those 600 units by the 0.3 for B to get 180. At frame 3, s3 gets $(180+300+180)\times0.1=66$ units and the final blank gets 54, totaling 120.

Let $F_t(j)$ count the units at frame $t$ in slot $j$, and let $c_j$ be that slot’s symbol. Call the incoming total $S$. Write $i=t-1$ and take out-of-range entries as zero.

$$
\begin{aligned}
S&=F_i(j)+F_i(j-1)\\
 &\quad+\delta_j F_i(j-2),\\
F_t(j)&=S\,p_t(c_j).
\end{aligned}
$$

The switch $\delta_j$ is 1 only if $j\ge 2$, the current slot is a letter, and it differs from the letter two slots back. Otherwise it is 0. For a nonempty target, finish by adding the last letter and the trailing blank. An empty target has only one slot and permits only blanks.

This way of combining calculations that have made the same progress is called **dynamic programming**. Compare the [forward recurrence in Section 4.1](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=4) with [Figure 3 and the final sum in equation (8)](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=5). Here we number slots from s0 and retain partial paths even if they will run out of frames. For $U$ letters there are $2U+1$ slots. Over $T$ frames we compute $T(2U+1)$ cells with at most three sources each. Scoring one target needs only two columns at a time.

### What can frame 2 learn without a frame label?

Suppose the training transcript really is **A**. Select **A**, then **Train**. Keep just the 342 units consistent with A and regroup them by the symbol at frame 2.

- **A at frame 2.** `·A·`, `AA·`, `·AA` and `AAA` contribute $18+36+36+72=162$ units.
- **B at frame 2.** No valid paths, so 0 units.
- **Blank at frame 2.** `A··` and `··A` contribute $90+90=180$ units.

Given the correct transcript, the conditional probability of A at frame 2 is $162/342=9/19$, about 47.37%. Blank gets $10/19$, about 52.63%. These are **posterior probabilities**. The left column shows the original model probabilities. The right column conditions on the target. It gives the learning direction while leaving the physical timing of the drumbeat unknown.

Stay on Train and change the transcript back to **AA**. There is only one way to fit AA into three frames, so the middle blank now has posterior probability **100%**. The same probability table gives a different learning signal for the same frame when the transcript changes.

Switch back to **A**, press **Train** and then **Next**. The lower panel switches from the posterior to predictions after one update. The model now gives A a probability of 26.33% in the middle frame. The probability of the full transcript A rises from 34.2% to 39.84%. The upper table keeps the original numbers for comparison. We will derive the update below.

## Research · Can we train by summing and transcribe by taking the maximum? { #research }

### One strong path loses to six weaker paths

During training the teacher supplies the target. Now hide the words and let the model transcribe the sound. Picking the most likely symbol in each frame is **greedy decoding**. Since we multiply the probabilities, this really does find a most probable path.

<div data-ctc="decode">Count all 27 paths from highest probability to lowest. Path 1 gives AA 180 units from A·A. By path 5, A has 252 units. It finishes with 342, ahead of AA at 180.</div>

Keep A at **0.6** in the first and last frames. The top shows one path at a time. Below, each row collects paths with the same transcript. Purple is the previous total, orange is the new contribution and a teal outline marks the current leader. Each full bar represents 400 units. Ties follow the order A, B, blank, comparing frames from left to right.

1. **Path 1.** `A·A` earns 180 units. Greedy submits AA.
2. **Path 5.** Paths 3 and 4 already gave A 90 units each. Path 5, `AAA`, adds 72. A takes the lead with 252 units, with more paths still to count.
3. **All.** The 27 paths form 9 outcomes totaling 1000 units. A gets 342, matching the second diagram. The greedy answer AA has only 180.

[Section 3.2, equation (4) of the original paper](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=3) uses an approximation sign. **Collapsing a most probable path can miss the most probable transcript.** Our second diagram scores a specified target efficiently. It does not list all possible transcripts. The paper also explores searching by prefixes. Exhaustively listing 27 paths works only for a small experiment like this one.

<div class="ai-quiz" role="group" aria-label="Distinguish paths and transcripts">
  <strong>Set A to 0.8 in the first and last frames, keeping B at 0.1 and leaving 0.1 for blank. Keep the middle frame unchanged. What happens?</strong>
  <button type="button" data-why="The path counts stay the same, but the path probabilities change. The six paths for A total only 242 units.">A has six paths, so A still wins</button>
  <button type="button" data-correct="true" data-why="A·A gets 0.8 × 0.5 × 0.8 = 0.32. After all paths are counted, AA with 320 beats A with 242 and every other row.">Greedy and summation both choose AA</button>
  <button type="button" data-why="A blank emits nothing for that frame. An empty transcript requires three blanks, with probability only 0.1 × 0.5 × 0.1 = 0.005.">Blank wins in the middle, so the transcript is empty</button>
  <output aria-live="polite"></output>
</div>

### Turn the posterior into an actual update

Return to the original table with target **A**. The loss is the negative natural logarithm of its probability, $L=-\ln(0.342)\approx1.07294$. Frame 2 has three scores $z_k$ before Softmax, one each for A, B and blank. Write $p_k$ for its original probability and $q_k$ for its posterior. The training signal in [equation (16) of the paper](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=6) can be written as

$$
\frac{\partial L}{\partial z_k}=p_k-q_k.
$$

Why subtract those two numbers? Consider one path choosing symbol $i$ at frame 2. Take the natural logarithm of Softmax and write $Z=\sum_j e^{z_j}$. Then

$$
\begin{aligned}
\ln p_i&=z_i-\ln Z,\\
\frac{\partial\ln p_i}{\partial z_k}
 &=\mathbf 1_{i=k}-p_k.
\end{aligned}
$$

The first term contributes 1 if the indices match and 0 otherwise. Scores at other frames stay fixed, so this is also the derivative of the log probability of the whole path. Call each valid path’s probability $w_\pi$ and their total $P$. When differentiating $L=-\ln P$, each path receives its own weight.

$$
\begin{aligned}
\partial L&=-\frac{\sum_\pi\partial w_\pi}{P}\\
&=-\sum_\pi\frac{w_\pi}{P}
  \,\partial\ln w_\pi.
\end{aligned}
$$

These weights sum to 1. Their weighted average of “did this path choose $k$?” is exactly $q_k$. Applying the minus sign gives $p_k-q_k$. For longer sequences, forward and backward tables can supply these weights. Here we have just one frame after frame 2. The 180 units at s1 can finish with A or blank. Multiply by the sum of those two probabilities to get $180(0.6+0.3)=162$. This recovers the A contribution without listing its four paths.

| Frame 2 | Prior | Posterior | Gradient |
| --- | ---: | ---: | ---: |
| A | 0.2 | 0.4737 | −0.2737 |
| B | 0.3 | 0 | +0.3000 |
| · | 0.5 | 0.5263 | −0.0263 |

Start from $z_k=\ln p_k$. With a step size of 1, subtract each gradient from its score. Apply Softmax again. Frame 2’s probability of A rises from 0.2 to about 0.2633 and the loss falls from 1.07294 to 0.92035. The blank score rises too, since its posterior exceeds its original probability.

### Check the recurrence by enumeration and the gradient by small perturbations

The code uses `-` for blank. The first three lines print A’s probability at the outer frames, the greedy transcript, the most probable transcript after summing and its probability. The last round restores the outer frames to 0.6 before checking all three scores with [finite differences](autodiff.md#figure-autodiff-check).

```python
from itertools import product
from math import exp, isclose, log, prod

letters = "AB-"

def collapse(path):
    return "".join(c for i, c in enumerate(path)
                   if c != "-" and (i == 0 or c != path[i-1]))

def forward(rows, target):
    states = "-" + "".join(c + "-" for c in target)
    old = [1.] + [0.] * (len(states)-1)
    for row in rows:
        new = []
        for j, c in enumerate(states):
            mass = old[j]
            if j >= 1:
                mass += old[j-1]
            if j >= 2 and c != "-" and c != states[j-2]:
                mass += old[j-2]
            new.append(mass * row[c])
        old = new
    return sum(old[-2:])

middle = dict(zip(letters, [.2, .3, .5]))
for a in [.4, .8, .6]:
    edge = dict(zip(letters, [a, .1, .9-a]))
    rows = [edge, middle, edge]
    scores = {}
    joint = dict.fromkeys(letters, 0.)
    for path in product(letters, repeat=3):
        y = collapse(path)
        p = prod(row[c] for row, c in zip(rows, path))
        scores[y] = scores.get(y, 0.) + p
        if y == "A":
            joint[path[1]] += p
    assert len(scores) == 9 and isclose(sum(scores.values()), 1)
    for y in scores:
        assert isclose(scores[y], forward(rows, y))
    greedy = collapse([max(r, key=r.get) for r in rows])
    winner = max(scores, key=scores.get)
    print(a, greedy or "empty", winner, round(scores[winner], 3))

assert collapse("A-A") == "AA" and collapse("AAA") == "A"
assert forward(rows[:2], "AA") == 0
assert isclose(scores["AA"], .18) and isclose(scores["AB"], .12)

def loss(z):
    norm = sum(exp(x) for x in z)
    row = dict(zip(letters, [exp(x)/norm for x in z]))
    return -log(forward([edge, row, edge], "A"))

z = [log(middle[c]) for c in letters]
q = [joint[c] / scores["A"] for c in letters]
g = [middle[c]-v for c, v in zip(letters, q)]
for i in range(3):
    plus, minus = z.copy(), z.copy()
    plus[i] += 1e-5
    minus[i] -= 1e-5
    slope = (loss(plus)-loss(minus)) / 2e-5
    assert abs(slope-g[i]) < 1e-8
after = [x-dx for x, dx in zip(z, g)]
print("posterior", [round(x, 4) for x in q])
print("gradient", [round(x, 4) for x in g])
print("loss", round(loss(z), 5), round(loss(after), 5))
assert loss(after) < loss(z)
```

Insert 0.74 and 0.75 before 0.6 in the loop. Why does the greedy answer stay put while the winner after summing changes? Let A have probability $a$ at both ends, leaving $0.9-a$ for blank. With A in the middle, avoiding B at both ends yields A, contributing a fixed $0.2\times0.9^2=0.162$. With a blank in the middle, one end must be A and the other blank. Hence

$$
\begin{aligned}
P(A)&=0.162+a(0.9-a),\\
P(AA)&=0.5a^2.
\end{aligned}
$$

These two formulas compare only two outcomes. Check the other seven in code to confirm the winner. The hand calculation updates just three independent scores at frame 2. A real network also propagates gradients into parameters shared across frames. Long products can become so small that they round to zero. [The end of Section 4.1](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=5) describes rescaling. This experiment checks the sums and gradients. It does not reproduce the speech recognition experiments in Section 5.

<div class="dl-next" markdown>

Stretching audio may preserve the transcript. Can we keep both direction and pixel labels when flipping an arrow?

[Prediction targets and outputs](../ROUTES/dl.md#outputs) [Data augmentation :material-arrow-right:](../TOPICS/augmentation.md)

</div>
