# What happens if we add parameters after a perfect fit?

A toy synthesizer has five knobs. You write a program to predict the pitch change from the amount you turn each knob. Someone copied one reading incorrectly. Once the program uses the third knob it can reproduce even that mistake, yet it does worse on a separate sound check.

Let it see two more knobs. Can it reduce the effect of the mistake? **Keep the faulty reading and watch how the model accounts for it.**

## Fit the same three readings five times { #intuition }

Call the turns A through E. Forward is positive, backward negative. Only the first two knobs are wired up. The true pitch change is $2A+B$. The other three do nothing. We can check the program against this rule, but it sees only the table during training. Reset all knobs before each row. Unlisted knobs stay at zero.

| Row | Knobs turned | Reading |
| --- | --- | --- |
| 1 | A forward 1 step | 2 |
| 2 | B forward 1 step | 1 |
| 3 | C forward half a step, D and E forward 1 step each | 1 |

**Training.** Let the program use the first $p$ knobs from left to right. For $p=3$, it predicts $aA+bB+cC$. Lowercase letters are learned weights. There is no intercept. Fit each model from scratch, minimizing training error first. If several solutions tie, choose the one with the smallest sum of squared weights.

**Sound check.** Turn each knob backward 1 step on its own, for 5 tests. The correct answers are $-2,-1,0,0,0$ in order. Both scores use mean squared error. Divide the sum of squared errors by 3 for training and by 5 for testing. These are designed checks. If each test is equally likely, the displayed test error is the expected loss.

<div data-descent2="curve">From 1 to 5 weights, training MSE is 2/3, 1/3, 0, 0, 0. Test MSE is 1/5, 0, 4/5, 4/25, 4/45. Correcting the faulty reading makes the last four test errors zero.</div>

Press **Reset**, then **+**. The horizontal axis counts available weights. Lower is better on the vertical axis. Teal squares track training and violet dots track testing. Fainter marks show later fits. The faders give exact weights. A dash marks a knob still unavailable. Error readings use up to three decimal places.

- **From 1 to 2.** Adding B lets the program learn $b=1$. It gets the previously missed test on B right. Training row 3 is still wrong, yet all tests pass.
- **At 3.** C moved just half a step but has to explain a reading of 1, forcing $c=2$. Turn C back one step by itself. The program predicts $-2$, while the pitch stays unchanged. This one mistake raises test error to $4/5$.
- **At 4 and 5.** Training error stays at zero while the fader for C drops. Watch how much D and E take on.

Matching every training reading exactly is called **interpolation**. Here the first interpolating fit produces a peak in test error, with a descent on either side. This shape is called **double descent**. Even after the second drop, the model using just A and B still wins.

### Does parameter count set the height of the peak?

Stop at $p=3$. Change only C in row 3 from 0.5 to 0.25. The reading stays at 1. Now $c=4$, and test error becomes $16/5=3.2$. Notice the change in the vertical scale too. With the same sample count, parameter count and matrix rank, the peak has quadrupled.

Now change the reading in row 3 to 0. The program interpolates as early as $p=2$ with no peak. A training matrix of rank 2 already accommodates **this particular set** of readings. Three independent rows would be needed to fit arbitrary triples.

<div class="ai-quiz" role="group" aria-label="Check both denominators">
  <strong>Return to the original table. Why do A and B alone give training error 1/3 and test error 0?</strong>
  <button type="button" data-why="Every training reading still counts. Row 3 now has two zeros as inputs and a target of 1.">Leaving out C automatically drops the last training row</button>
  <button type="button" data-correct="true" data-why="On row 3 the model predicts 0, missing the recorded 1 by 1. The tests check the true rule, so all five pass.">Training checks the copied readings. Testing checks the true pitch.</button>
  <button type="button" data-why="Every squared error is nonnegative. A zero mean requires a correct answer on every test.">Positive and negative errors cancel across the five tests</button>
  <output aria-live="polite"></output>
</div>

## Infinitely many perfect fits. Which one does the program choose? { #derive }

Go back to C moving half a step and row 3 reading 1. Fix $p=4$. The first two rows already determine $a=2,b=1$. The last row requires only

$$
\tfrac12 c+d=1.
$$

Below, the horizontal axis shows weight $c$ and the vertical axis shows weight $d$. **Training error stays at zero** along the violet line. The orange ring marks the current solution. The teal dot is the point nearest the origin on that line. Watch test error as the ring approaches the dot.

<div data-descent2="weights">As d rises from 0 to 0.8 and then 1, c falls from 2 to 0.4 and then 0. All three choices fit every reading. The last two weights have squared sums of 4, 0.8 and 1.</div>

Press **Reset**, then drag $d$ from 0 to 1. At either end C or D absorbs the discrepancy alone, with the sum of squares changing from 4 to 1. Step back twice to $d=0.8$. Now $c=0.4$. Letting C help just a little lowers the sum to $0.16+0.64=0.8$.

Why stop here? The first two weights are fixed, so minimize $N=c^2+d^2$. Substitute $c=2-2d$ and complete the square.

$$
\begin{aligned}
N&=4(1-d)^2+d^2\\
 &=5(d-0.8)^2+0.8.
\end{aligned}
$$

The squared term reaches zero. That gives the shortest vector, the **minimum-norm solution**. On the sound check, A and B are already correct. E lacks a weight and happens to be correct too. The remaining two squared errors sum to exactly $N$, so test error is $0.8/5=0.16$.

<div class="ai-quiz" role="group" aria-label="Change the reading">
  <strong>Change the reading to 0.5. The violet line shifts toward the origin. Which solution is now shortest?</strong>
  <button type="button" data-why="Half of 0.4 plus 0.8 still gives 1. The old solution is off the new line.">c = 0.4, d = 0.8</button>
  <button type="button" data-why="This fits, but the sum of squares is 0.25. Move right along the violet line to shorten the vector.">c = 0, d = 0.5</button>
  <button type="button" data-correct="true" data-why="The line is half as far from the origin. Both coordinates of the nearest point halve, giving a squared sum of 0.2.">c = 0.2, d = 0.4</button>
  <output aria-live="polite"></output>
</div>

### Add E without drawing in higher dimensions

Call the reading on row 3 $\delta$ and the turn of C $h$. Consider $p\ge 3$. Collect the available inputs after B on that row in a vector $r$, with corresponding weights $w$. For $p=5$,

$$
r=(h,1,1),\quad w=(c,d,e).
$$

The fitting condition is $r\cdot w=\delta$. Write $q=r\cdot r$. For $q>0$, first find a solution along $r$, then try adding a vector $z$.

$$
\begin{aligned}
q&=h^2+(p-3),\\
w_*&=(\delta/q)r,\\
w&=w_*+z.
\end{aligned}
$$

Since $r\cdot w_*=\delta$, preserving the reading requires $r\cdot z=0$. The new segment is perpendicular to the old vector. By the Pythagorean theorem,

$$
\|w\|^2=\delta^2/q+\|z\|^2.
$$

Only $z=0$ gives the shortest vector. Under the original five equal turns, its test error is

$$
R_p=\frac{\delta^2}{5q}.
$$

Each extra knob sharing the load adds 1 to $q$ in the denominator. With the default settings, $p=5$ gives $q=9/4$, so

$$
w_*=(2/9,4/9,4/9).
$$

Test error is $4/45$. Replace the faulty reading by equally likely values of $+1$ or $-1$ and refit each time. The last weights change sign, but the test error stays the same because the numerator contains $\delta^2$. Averaging over these two noise values leaves the peak intact.

Keeping $w=(2,0,0)$ would also fit every reading, yet test error would stay at $4/5$. **Extra parameters make choices available. The learning algorithm chooses among them.**

**Almost zero versus exactly zero.** Try a setting beyond the controls on paper. Take $p=3,\delta=1$. For $h>0$ we get $c=1/h$, so a smaller turn of C requires a larger weight. At $h=0$ the third row vanishes, rank drops to 2, and no $c$ can fit that reading. The shortest solution picks $c=0$, giving training error $1/3$ and zero test error.

### How could training lead to this choice?

Use half the sum of squared residuals as the training objective. In full-batch gradient descent from zero, these last weights move only along $r$. Let $s=\delta-r\cdot w$ be the remaining discrepancy and $\eta$ the step size. Then

$$
\begin{aligned}
w'&=w+\eta s r,\\
s'&=(1-\eta q)s.
\end{aligned}
$$

Take $\eta=1/4$. In our figures $0<q\le 3$, so the discrepancy shrinks by a constant factor at every step. The limit is the solution along $r$. Any perpendicular component present at initialization would survive the updates. [Proposition 1 of Hastie et al.](https://hastie.su.domains/Papers/21-AOS2133.pdf#page=10) gives the general result and step size conditions for linear least squares.

There is also a [singular value decomposition](../BASICS/svd.md#intuition) view. The three training rows are perpendicular with lengths $1,1,\sqrt q$. Multiply the matrix by its transpose. Off-diagonal entries vanish, and diagonal entries are squared row lengths. Taking square roots gives the singular values, precisely these three lengths in some order. When the direction associated with the third row is weak, fitting a unit discrepancy stretches $w$ to length $1/\sqrt q$.

## Freeze the weights and change the sound check { #research }

Keep the three models fitted to the original readings with $p=3,4,5$. Still turn A, B and C back 1 step each. Now turn D and E back $u,v$ steps respectively. Each knob still gets just one test.

<div data-descent2="probes">With D and E both turned back 1 step, the three errors fall from 0.8 to 0.16 and about 0.089. Move D by 3 steps and E by 6. Errors rise from 0.8 to 1.184 and about 1.788 without retraining.</div>

Each bar represents a fixed set of learned weights. From bottom to top, violet, teal and orange show how C, D and E contribute to mean squared error. Only a model using E gets an orange section. The fractions are predictions. Subtract the target of zero from each, square the result and divide by 5 to get that segment’s height.

Press **Reset**. Drag E from 1 to 2 and compare the last two bars. Then set D to 3 and drag E to 6. For the largest model the last three predictions are $-2/9,-12/9,-24/9$, all with target zero. We get

$$
\begin{aligned}
R_3&=4/5,\\
R_4&=(4+144)/125,\\
R_5&=\frac{4+144+576}{405}.
\end{aligned}
$$

Here $R_4$ uses $c=2/5,d=4/5$. Moving D back three steps multiplies the second squared contribution by nine. **Training errors, matrix ranks and all learned weights stay fixed, yet the descending right branch now rises throughout.** Whether shorter weights improve predictions also depends on which components new inputs amplify.

<div class="ai-quiz" role="group" aria-label="Find the reversal">
  <strong>Hold D at 3 steps. Starting from 1 step, when does increasing E first push the last bar above the middle bar?</strong>
  <button type="button" data-why="The last bar is 404/405, still below 1.184.">4</button>
  <button type="button" data-correct="true" data-why="The last bar reaches 548/405, above 1.184. The squared cost of E grows with its turn. One step earlier it was still too small.">5</button>
  <button type="button" data-why="The last bar has already reached about 1.788. One step back it still beats the middle bar in height.">6</button>
  <output aria-live="polite"></output>
</div>

### Can we predict which bar is taller without trying every turn?

Adding E changes the weights on C and D from $2/5,4/5$ to $2/9,4/9$. Each shrinks to $5/9$ of its previous value, leaving just $25/81$ of its squared cost. Call the savings $S$ and the new orange cost $T$. Then

$$
\begin{aligned}
S&=\tfrac{56}{81}R_4,\\
T&=\tfrac15(4v/9)^2,\\
R_5-R_4&=T-S.
\end{aligned}
$$

The final bar is taller whenever $T>S$. Hold D at 3 steps. The displayed savings stay near 0.819. As E moves from 4 to 5 steps, the orange cost grows from about 0.632 to 0.988, crossing that threshold.

### Check the arithmetic with fractions

Keep the first $p$ columns of each training record. Nonzero rows are perpendicular, so solve each independently as above and add their contributions. A zero row always predicts zero regardless of the weights. It still counts toward training error.

```python
from fractions import Fraction as F

def dot(a, b):
    return sum(x*y for x, y in zip(a, b))

def fit(p, h=F(1, 2), delta=1):
    rows = [(1, 0, 0, 0, 0), (0, 1, 0, 0, 0), (0, 0, h, 1, 1)]
    rows = [x[:p] for x in rows]
    y = (2, 1, delta)
    assert all(dot(a, b) == 0 for i, a in enumerate(rows) for b in rows[:i])
    w = [F(0)] * p
    for x, target in zip(rows, y):
        size = dot(x, x)
        if size:
            w = [a + F(target)*b/size for a, b in zip(w, x)]
    train = sum((dot(w, x)-t)**2 for x, t in zip(rows, y)) / 3
    return w + [F(0)] * (5-p), train

def test(w, u=1, v=1):
    moves = (-1, -1, -1, -u, -v)
    targets = (-2, -1, 0, 0, 0)
    errors = [a*x-y for a, x, y in zip(w, moves, targets)]
    return sum(e*e for e in errors) / 5

for p in range(1, 6):
    w, train = fit(p)
    print(p, train, test(w), test(w, 3, 6))

assert test(fit(3, F(1, 4))[0]) == F(16, 5)
assert all(test(fit(p, delta=0)[0]) == 0 for p in range(2, 6))
assert fit(4)[0][2:4] == [F(2, 5), F(4, 5)]
assert test(fit(5)[0]) == F(4, 45)
assert test(fit(5)[0], 3, 6) == F(724, 405)
```

The four columns show weight count, training error, equal-turn test error and amplified test error. Change the last knob’s training turn from 1 to 0. Before running it, predict the relationship between the last two rows. Checked separately, the last two assertions should fail. The new column is all zeros, so the minimum-norm solution assigns zero weight to it. The two test scores now match their counterparts in the previous row.

### Three questions for the papers

- **Where is the peak?** [Figure 2 of Belkin et al.](https://www.cs.columbia.edu/~djhsu/papers/biasvariance-pnas.pdf#page=3) varies the number of random Fourier features with 10,000 training images from MNIST. Align training loss, coefficient norm and test loss around 10,000 features. Some models on the right beat the minimum on the left. Our left minimum is already zero, so that outcome is impossible here.
- **Which term decreases?** [Theorem 1 and equation (10) of Hastie et al.](https://hastie.su.domains/Papers/21-AOS2133.pdf#page=12) concern a different experiment. Take independent standard normal inputs, a correctly specified linear model, fixed true weight length and independent zero-mean noise. Let sample and feature counts grow together with $p/n$ tending to $\gamma>1$. For noise variance 1, the variance term of limiting risk for predicting the true mean is $1/(\gamma-1)$. Moving $\gamma$ from 2 to 3 halves that term, yet squared bias rises from $1/2$ to $2/3$ of the true squared weight norm. For a true squared norm of 4, total risk actually rises from 3 to $19/6$. The formula does not apply directly to our three fixed records.
- **What changes on the horizontal axis?** [Figures 1 and 2 of Nakkiran et al.](https://openreview.net/pdf?id=B1g5sA4twr#page=2) compare ResNet18 models of varying widths with 15% training label noise on CIFAR-10. Read horizontally at fixed training duration, then vertically at fixed width. The authors also observed double descent across training epochs. Our five fits vary only the input columns and do not simulate neural network training.

For your own experiment, fix the split and scoring rule in advance. Repeat training and plot training and validation errors together. Change the noise level and check whether the peak moves. Once a set of questions has helped you choose a model, follow [the selection experiment in lesson 12](../BASICS/12.md#selection) and reserve fresh data to assess your choice.
