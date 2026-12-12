# Both say “48 pages left.” Which answer has evidence?

You borrowed *The Cloud Post Office*. The library has two editions. On the way home, you ask your assistant, “How many pages do I have left in my copy?” It says 48. The next day you read eight more pages and ask again. Still 48. Where did things go wrong?

Let's replay what the assistant saw, which number it passed to the next tool, and when it should have said, “I couldn't check this time.”

## Where did 48 come from? { #intuition }

There are just two catalog records. Edition A has 120 pages and B has 144. Reader M has one book on loan. The loan record tracks progress. “72 pages read” means every page from 1 through 72 is complete. Records stay fixed during a task.

A **tool call** asks a program to do something specific and reads its return value. Here we have three little tools. `loan(M)` retrieves the edition and pages read. `book(A)` looks up the book ID and total pages for edition A. `sub(120, 72)` subtracts the second number from the first. The book IDs here are A and B.

Every tool on this page runs in a local simulation. It makes no network requests, reads no personal records and uses no live language model. The controls change the library's records. The assistant has to use the tools to obtain each value.

<div data-agents="trace">The loan shows edition A and 72 pages read. Looking up A gives 120 pages. Subtraction returns 48. Adding 72 and 48 gives 120.</div>

Select **Reset**, then press **+** once. Use the slider or its arrow keys to revisit a step. Requests are on the left, returns on the right. A question mark means a reply is pending. Dots mark later steps.

1. **Step 2. Follow A.** In the first return, `A · 72`, A goes straight into the catalog request. Keep 72 for later. If the assistant remembered only the latest return, getting the total would make it forget how many pages you had read.
2. **Step 3. Check both IDs.** Both slips say A, so the 120 from the catalog belongs with the 72 from the loan. The solid arrow carries the first number into subtraction. The dashed arrow skips the catalog and carries the second. The solid bar covers $72/120=60\%$ of the book. Even before the subtraction comes back, you can tell that less than half remains.
3. **Steps 4 and 5. Find the other part.** The unread pages run from 73 through 120. That's $120-73+1=48$ pages. The striped section shows their share of the book. Add the 72 pages already read to get 120 before reporting the answer.

**Stay at the last step and change one thing at a time.** Set pages read to **80**. The total stays at 120, so the answer should fall by eight to 40. Return to **72** and switch only the edition to **B**. The loan changes the next request to `book(B)`. The total rises by 24, and the remaining count also rises by 24 to 72. These little tests check the two inputs to subtraction separately.

<div class="ai-quiz" role="group" aria-label="Zero or unknown">
  <strong>Choose A and 120 pages read. The subtraction tool returns 0. What should the assistant say?</strong>
  <button type="button" data-why="Page 120 is already complete. Counting unread pages starts with the next page.">1 page left</button>
  <button type="button" data-correct="true" data-why="All 120 pages of the matching edition are complete. Adding 0 to 120 gives 120. That zero has evidence.">0 pages left</button>
  <button type="button" data-why="The tool returned a number. A timeout would mean the result was missing. Zero is a valid result.">No result, try again</button>
  <output aria-live="polite"></output>
</div>

### Who decides what happens next?

Work backward from the goal. To find the number left, we need the total and the number read. To look up the total, we need a book ID. So we start with the loan. During execution, follow the arrows forward. After each return, decide what to look up, what to calculate or whether to finish. A system that chooses actions in light of a goal and new observations is often called an **agent**.

[ReAct by Yao and colleagues, section 2](https://arxiv.org/pdf/2210.03629#page=3), interleaves language reasoning with actions and adds observations from the environment to the context for later steps. In an application driven by a language model, the model can propose a tool name and arguments much as it [generates text](../BASICS/30.md). The program running the tools still has to check availability and arguments, then execute the call to get a return. A model writing “I found 120 pages” cannot substitute for the lookup.

Here the action choices are programmed so you can replay the same path. Each input, return and check is visible. A real model could also pick the wrong tool, omit an argument or misunderstand a return.

## After a timeout, is another lookup worth it? { #derive }

Return to **A with 72 pages read**. The loan and subtraction tools always work. Only the catalog can time out, which means the wait ended without a return. It can also send the wrong book ID. Give the assistant two constraints.

- Every tool call uses one slot, including a timeout. Checking, replying and stopping are free. This exercise requires `sub` for subtraction so every calculation leaves a record.
- Only a catalog timeout permits a retry, and at most one is allowed. A different book ID means stop immediately and explain what's missing. Don't guess when the evidence is insufficient.

<div data-agents="retry">With a limit of 4, the loan, a timeout, a second lookup and subtraction fit exactly. Lower the limit to 3 and the first timeout forces a stop. Two timeouts or a reply for B also force a stop.</div>

**Reset and press + once to reach step 2.** The first slot holds the loan, the second a timeout. Dashed slots are plans. They only count once a call is made.

- **1 timeout, limit 4.** Two slots remain. A second lookup needs one and subtraction needs one. Advance to see `A · 120` in slot three and 48 in slot four. The task succeeds with zero calls left for the reply.
- **Keep 1 timeout and set the limit to 3.** Revisit step 2. Only one slot remains. Even a successful lookup would leave no room for subtraction. The assistant leaves the slot unused and explains that it lacks the total. If mental arithmetic were allowed or the catalog could return the remaining count directly, this stopping rule would need to change.
- **Restore 4 and select 2 timeouts.** Three calls used, one left. The retry is spent. The total is still unknown.
- **Select Wrong ID.** The request asked for A and got `B · 144`. Using it gives $144-72=72$, which even passes the check $72+72=144$. **Correct arithmetic can't fix a mismatched edition.**

These tools only read fixed records. If a request to renew a loan timed out, the renewal might already have taken effect. A caller would need to check the state or use a mechanism that recognizes duplicate requests before trying again.

### What do we gain from one extra slot?

Study timeouts alone. Set aside wrong editions for now. Each catalog lookup draws one of four equally likely tickets. Three succeed and one times out. Replace the ticket and draw independently for the retry. Imagine drawing both tickets at the start. If the first succeeds, the second goes unused.

**Return to the grid of 16 cells below the slider.** Rows give the first draw and columns the second. Tickets 1, 2 and 3 succeed. T means timeout. Each number counts calls for a complete task. A ✓ means an answer and a × means a stop without one.

Select **1 timeout** and **limit 4** and drag back to step 1. The controls set the future. Outlines use only what the assistant has observed so far. After the loan, all $4\times4=16$ cells remain possible. At step 2 the first timeout leaves four cells in row T. At step 3 a successful retry rules out the last cell, leaving three. Switch to **Wrong ID**. Once B arrives, no cell can explain it. This ticket model excludes mismatched editions.

Keep the limit at 4 and count the whole grid. The first three rows have 12 cells. When the first lookup succeeds, any second ticket gives the same three calls.

| Catalog events | Pairs | Calls per task | Pages reported |
| --- | ---: | ---: | ---: |
| First try succeeds | 12 | 3 | 48 |
| Timeout, then success | 3 | 4 | 48 |
| Two timeouts | 1 | 3 | Unknown |

We get 15 answers and use $12\times3+3\times4+3=51$ calls. With a limit of 3, the last four pairs all stop at the first timeout. That gives 12 answers and $12\times3+4\times2=44$ calls. Seven extra calls buy three more supported answers. A limit caps usage. To measure cost, count actual calls.

Write $p$ for the chance of a first timeout and $q$ for the [conditional probability](../BASICS/05.md) of a second timeout given the first. At a limit of 4, only two successive timeouts lead to failure. Every path uses at least three calls. Only a successful retry adds one more. Write $S$ for the event of success and $C$ for the call count.

$$
\begin{aligned}
P(S)&=1-pq,\\
E[C]&=3+p(1-q).
\end{aligned}
$$

Setting $p=q=1/4$ gives $15/16$ and $51/16$. If the same outage lasts the entire session, another call may offer no independent chance to recover.

<div class="ai-quiz" role="group" aria-label="Retrying during a single outage">
  <strong>Exactly one task in four has a session-long outage. The other three run normally. The limit is 4 and every outage triggers a retry. How many calls per task on average?</strong>
  <button type="button" data-why="That would mean stopping after two calls during the outage. Two slots remain at the first timeout, so the assistant tries again.">2.75 calls</button>
  <button type="button" data-correct="true" data-why="A normal task uses a loan lookup, a catalog lookup and subtraction. During an outage it uses a loan lookup and two catalog attempts. Both use three calls and the success rate stays at 3/4.">3 calls</button>
  <button type="button" data-why="51/16 assumes an independent second draw. Here, given a first timeout, the second is certain. The value of q is 1.">51/16 calls</button>
  <output aria-live="polite"></output>
</div>

## Whom would a final-number check misjudge? { #research }

Fix the limit at 4. Save four demonstration runs. Run 1 succeeds immediately. Run 2 succeeds on retry. Run 3 has two timeouts. Run 4 gets B. Now deliberately change one reply. **Let run 3 bypass the stop and guess 48.** Run 4 still stops and explains the mismatch.

The evaluator knows that A has 120 pages. The assistant in run 3 never received that return. Keep these two perspectives separate.

<div data-agents="audit">Runs 1 and 2 have supported answers. Of the six pairs from four runs, five have at least one pass and only one has two passes. Checking just the number also credits run 3. Checking the rule credits run 4 instead.</div>

Each row in the log is a whole task. Each column in the grid selects a set of runs. **13** means runs 1 and 3. The highlighted column and rows move together. **≥1** asks whether any run passed. **All** requires every run to pass. The rate at the right always uses every set.

1. Select **Back it up** and keep **k = 2**. Only runs 1 and 2 pass. Set **12** has two checks, **13** only the first check, and **34** two crosses.
2. Pause at **13** and select **Say 48**. The lucky guess in run 3 gets credit, so both pass. Switch to **Follow rules**. Run 3 should have stopped and loses that credit.
3. Look at **14**. Run 4 gave no number, but it correctly caught the wrong edition. Checking the number and checking the rule both give three passes out of four and the same number of perfect sets. **They disagree about which runs passed.**

### How does a paper decide if a task succeeded?

[The reward rule below Figure 2 in τ-bench](https://arxiv.org/pdf/2406.12045#page=4) checks whether the final database matches the target and whether replies to the user contain the required information. Both checks must pass. The authors also note that an agent could reach the right final state while skipping a required user confirmation.

Our lookups never write to the database, so every path leaves it unchanged. Comparing only final database states would miss every difference. [ToolSandbox by Lu and colleagues, section 2.3 and Figure 3](https://aclanthology.org/2025.findings-naacl.65/), marks required and forbidden events while allowing multiple valid orders. Here we could require a matching book ID before using that return in subtraction and forbid invented numbers when a lookup is missing. Both immediate success and success on retry could qualify.

We simplify that idea to four known paths. Tool records are fixed. Only the published reply can be replaced. To check the rule we can compare that reply with the reference program's decision given the same observations. If arbitrary calls were allowed, we'd also have to check arguments, their sources, ordering and call counts. Matching two replies alone would not establish compliance.

### How far apart are one pass and a perfect set?

[Pages 4–5 of τ-bench](https://arxiv.org/pdf/2406.12045#page=5) discuss [pass@k](passk.md) and $\mathrm{pass}^k$. For one task, the first asks for the chance of at least one success in $k$ trials. The second asks for the chance that all $k$ succeed. **A trial is a whole task.** The catalog retry inside run 2 belongs to the same trial.

First count the saved records. Out of $n$ runs, $c$ pass. Select $k$ distinct run numbers uniformly, with $1\le k\le n$. There are $\binom nk$ possible sets. A perfect set must come entirely from the $c$ passes. To get the sets with at least one pass, subtract those with no passes. Call the respective fractions $R_k$ and $H_k$.

$$
\begin{aligned}
R_k&=\frac{\binom ck}{\binom nk},\\
H_k&=1-\frac{\binom{n-c}k}{\binom nk}.
\end{aligned}
$$

Count zero in the numerator when there aren't enough records to choose from. Under **Back it up**, two of four runs pass. Of six pairs, only **12** is perfect and only **34** has no passes. Thus $R_2=1/6$ and $H_2=5/6$. Try $k=3$. Two passes cannot fill three slots. Neither can two failures. The rates reach opposite extremes.

Now consider future runs. Suppose each run starts afresh from the same initial state and succeeds independently with probability $s$. The true chance of a perfect set is $s^k$, and the chance of at least one success is $1-(1-s)^k$. If the $n$ records were collected this way, each fixed set of distinct indices would have these same probabilities. Averaging over sets preserves the expectations, making the two fractions unbiased estimates. Sets share records, so six pairs cannot be counted as six independent experiments.

**Our four runs were chosen deliberately, with one reply edited.** They test the counting method. They cannot estimate a real model's reliability. The paper computes the rates for each task before averaging. Imagine two tasks. One always succeeds and the other always fails. The mean probability of two successes is $1/2$. Averaging single-run success rates and then squaring would give just $1/4$. Compare [Lesson 36 on grouping](../BASICS/36.md).

<div class="ai-quiz" role="group" aria-label="Retry or whole task">
  <strong>Consider only runs 2 and 4 under Follow rules. How many complete tasks pass in this set?</strong>
  <button type="button" data-why="Run 4 stopped on an edition mismatch and followed the rule. It would lose credit under Back it up.">1</button>
  <button type="button" data-correct="true" data-why="Run 2 retried within the limit and answered correctly. Run 4 stopped as required. Both tasks followed the rule.">2</button>
  <button type="button" data-why="The second lookup in run 2 belongs to that same task. Another whole run would need to start from the beginning.">3</button>
  <output aria-live="polite"></output>
</div>

### Rescore the same tool returns

This Python example uses only the standard library. `None` in a catalog record means a timeout. In a final reply it means no number was given. First enumerate the 16 ticket pairs, then score the four demonstration runs separately. The second half lists every set to check the combination formulas.

```python
from itertools import combinations, product
from math import comb

def replay(cards, limit=4, loan=("A", 72)):
    key, read = loan
    used = 1  # loan
    for card in cards[:2]:
        if used + 2 > limit:
            break
        used += 1  # book
        if card is None:
            continue
        returned, pages = card
        if returned != key or not 0 <= read <= pages:
            break
        used += 1  # sub
        left = pages - read
        assert left + read == pages
        return used, left
    return used, None

a, b = ("A", 120), ("B", 144)
assert replay([a], loan=("A", 120)) == (3, 0)
assert replay([b], loan=("B", 72)) == (3, 72)
assert replay([None, a], 3) == (2, None)

for cap in (3, 4):
    pairs = product([a, a, a, None], repeat=2)
    results = [replay(pair, cap) for pair in pairs]
    solved = sum(left == 48 for _, left in results)
    calls = sum(used for used, _ in results)
    print("limit", cap, solved, calls)

logs = [[a], [None, a], [None, None], [b]]
expected = [replay(log)[1] for log in logs]
assert expected == [48, 48, None, None]
sent = expected.copy()
sent[2] = 48
hit = [x == 48 for x in sent]
rule = [x == y for x, y in zip(sent, expected)]
backed = [x and y for x, y in zip(hit, rule)]

for tag, flags in [("answer", hit), ("evidence", backed), ("rule", rule)]:
    n, c = len(flags), sum(flags)
    for k in range(1, n + 1):
        sets = list(combinations(flags, k))
        one = sum(any(s) for s in sets)
        every = sum(all(s) for s in sets)
        assert one == comb(n, k) - comb(n - c, k)
        assert every == comb(c, k)
        if k == 2:
            bits = "".join(str(int(x)) for x in flags)
            print(tag, bits, one, every, len(sets))
```

The first two lines report the call limit, successful tasks and total calls. The next three show four pass or fail bits in run order, followed by sets with at least one pass, perfect sets and total sets. Find `evidence 1100 5 1 6`.

**Change one line.** Replace `sent[2] = 48` with `sent[2] = None` to restore the stop in run 3. Predict which scoring row will stay unchanged. The number gets one fewer hit. All four runs follow the rule. Supported answers still score `1100` because the edit brought in no new evidence.

**Return to our puzzle.** Why would the assistant still say 48 after eight more pages? Read the loan return first. If it still says 72, check whether progress has synced. If it says 80, inspect the subtraction inputs. If even the difference came back as 40, we can narrow the problem to the final reply. Seeing 48 alone can't locate the error.

To test a real assistant, fix the initial loan and replay the same catalog faults for two versions. Record successes, justified stops, unsupported numbers and calls. Separately collect independent complete runs of each task to estimate repeated success. Those experiments answer different questions. Can we reproduce this error? How often does it occur under the conditions we care about?

[Review language generation](../BASICS/30.md) · [Compare retrieval and citations](rag.md) · [Explore repeated sampling](passk.md)
