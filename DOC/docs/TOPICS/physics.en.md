# Why can a spring hit every marked position and still move incorrectly?

Pull a cart attached to a spring to the right and let go. A camera takes just a few pictures. You draw a trajectory through every recorded position, then check the equation of motion at the time of every picture. It passes each check. **Can you tell what happened between pictures?**

Scientific machine learning can combine observations and known laws in a training objective. We will run two carts together, update one parameter by hand and finally build an incorrect trajectory that passes every scheduled check.

## Can a glance at a cart tell us where it goes next? { #intuition }

Mark 0 where the spring is neither stretched nor compressed. Take rightward as positive. Use the stretch at release as the distance unit. The teal cart starts at 1 on the right and is released from rest. Purple represents the model. If both start at the same position and satisfy the same equation at every instant, must they stay together?

<div data-physics="spring">Choose Push. Both carts start at 1. Purple has an extra initial velocity of 0.5. At π/2 teal is at 0 and purple at 0.5, yet the purple equation residual is still 0.</div>

Press **Reset**. Teal runs on the upper rail and purple on the lower rail. Arrows above the carts show velocity. Longer arrows mean faster motion. A dot alone means rest. The plot puts time on the horizontal axis and position on the vertical axis. Drag its vertical line directly or choose **π/2**. Teal is passing through 0 while purple is still at 0.5. Look at **Residual r**. It is still 0.

### The equation checks acceleration

Stretch a spring farther and it pulls back harder. Call its stiffness $k$ and the cart’s mass $M$. Consider horizontal motion with no friction or other applied forces. Let $s$ be the original time and use $t=s\sqrt{k/M}$ as our new time coordinate. The [harmonic oscillator equation](https://arxiv.org/pdf/2112.05620#page=3) becomes quite short.

$$
\begin{aligned}
M\frac{d^2x}{ds^2}&=-kx,\\
\frac{d^2x}{dt^2}+x&=0.
\end{aligned}
$$

Each derivative with respect to the original time brings in one conversion factor. Two derivatives give $k/M$, canceling the original coefficients. Primes below denote derivatives with respect to the new time $t$. The slope $x'$ of the position curve is velocity. The rate of change $x''$ of velocity is acceleration. At position 1 on the right, acceleration should be −1. **A cart accelerating to the left can still be moving to the right** while its velocity remains positive.

Call the predicted position $u$. The equation asks for acceleration $-u$. Subtract this required value from the computed acceleration $u''$. The difference is the **physics residual**.

$$
r(t)=u''(t)+u(t).
$$

At **π/2** the purple cart has position 0.5 and acceleration −0.5. They do add up to 0. This checks the acceleration of the purple cart at its own position. To ask whether it tracks teal, check the position error $u-x$.

### How many answers does a missing initial value allow?

Teal follows $x(t)=\cos t$. With **Push**, the purple cart has an extra $0.5\sin t$. Differentiate either cosine or sine twice and it becomes its own negative. Every combination in this family therefore has zero residual everywhere.

$$
\begin{aligned}
u(t)&=p\cos t+v\sin t,\\
u(0)&=p,\qquad u'(0)=v.
\end{aligned}
$$

Setting the initial position $p$ to 1 fixes only the first term. Specifying velocity $v=0$ at release picks out teal. Try the other predictions to see which check is missing.

- **At rest**. Purple stays at 0 with no displacement or acceleration. The equation agrees, but the camera recorded a start at 1.
- **Double frequency**. Both initial values match. Choose **0**. The purple acceleration is −4 and the residual is −3. At **π/4** the residual briefly becomes 0. A single check there would miss the error.
- **Release**. Both initial values and the equation agree. The trajectories coincide, with the dashed teal curve still visible.

Keep **Purple model** on **Release**. Change only **Teal launch** from **0** to **0.5**. Predict the result, then choose **π/2** to check the position error and residual.

<div class="ai-quiz" role="group" aria-label="A new launch">
  <strong>Now actually give teal a rightward initial velocity of 0.5, still starting at 1. A model trained only on releases from rest keeps predicting cos t. What happens at π/2?</strong>
  <button type="button" data-why="Many initial velocities are possible at that starting position. The prediction cos t has no record of this push.">Position error and residual both 0</button>
  <button type="button" data-correct="true" data-why="The true position is now 0.5 and the model gives 0. Prediction minus truth is −0.5. The curve cos t still satisfies the equation.">Position error −0.5, residual 0</button>
  <button type="button" data-why="The push changed the initial velocity. The spring still follows the same law after release, and the second derivative of cos t is still −cos t.">Position error 0, residual −0.5</button>
  <output aria-live="polite"></output>
</div>

## How much should the equation count when a picture is noisy? { #derive }

Return to release from rest. To see exactly what one update does, use a single photo taken at $\pi/2$. The true position is 0. We **deliberately add a reading error of 0.2**. The model receives only $y=0.2$. We reserve the second half of the plotted trajectory for checks and hide its positions during training.

### Start with one parameter we can fit by hand

Choose from a narrow family of curves. The parameter $a$ sets the center of oscillation. The cart always starts at 1. Each shift of the center to the right reduces the amplitude by the same amount.

$$
\begin{aligned}
u_a(t)&=a+(1-a)\cos t,\\
u_a'(t)&=-(1-a)\sin t,\\
u_a''(t)&=-(1-a)\cos t.
\end{aligned}
$$

At 0 every candidate starts at 1 with velocity 0. At $\pi/2$ the model predicts exactly $a$. Add the first and third lines and the cosine terms cancel, also leaving $a$.

Now allow a mistake in our estimate of equilibrium. If the spring is assumed to pull toward $b$, the equation reads $u''=-(u-b)$. The true $b$ is 0. The figure also lets you enter 0.4 deliberately. Our two checks produce two simple differences.

$$
\begin{aligned}
e_{\rm data}&=a-y,\\
r_b&=u_a''+u_a-b\\
&=a-b.
\end{aligned}
$$

<div data-physics="fit">Set sample y = 0.2, right side b = 0 and penalty λ = 1. Starting from a = 0.4, the first update reaches 0.25 and the second reaches 0.175. The optimum is 0.1.</div>

Press **Reset**. The orange diamond in the motion plot is the observation. Shading marks the second half held out for testing. In the loss plot, purple shows the current parameter, the teal ring marks the calculated minimum and the orange tangent shows the slope. **Time tracks a single trip. The update count tracks how often the model has changed.** Switching settings replays from the same start to the selected step.

### How do the two pulls combine?

Square each difference and use $\lambda$ to weight the equation term. Our position and time are dimensionless. For this family the residual is identical at every time. Averaging over additional points in the first half has no effect.

$$
\begin{aligned}
L(a)&=\tfrac12(a-y)^2\\
&\quad+\tfrac\lambda2(a-b)^2,\\
L'(a)&=(a-y)\\
&\quad+\lambda(a-b).
\end{aligned}
$$

Go from **0** to **1**. We use [gradient descent](../MACHINE_LEARNING/descent.md) with learning rate 0.25. Under the defaults, the data term contributes 0.2 to the slope and the equation term contributes 0.4.

$$
\begin{aligned}
L'(0.4)&=0.2+0.4=0.6,\\
a_1&=0.4-0.25(0.6)\\
&=0.25.
\end{aligned}
$$

Step to **2**. The slope becomes $0.05+0.25=0.3$ and the new parameter is 0.175. It is now below the observation of 0.2. The data term wants to increase it, while the equation term still wants to decrease it. At the minimum the two contributions cancel.

$$
a_*=\frac{y+\lambda b}{1+\lambda}.
$$

Set $\lambda$ to **3** and select **1**. Why does a single update land on the ring? The slope $L'(a)$ equals $(1+\lambda)(a-a_*)$. This time it is exactly 4 times the distance from the optimum, including its sign, and our rate is exactly 1/4. A different loss or rate could remove this coincidence.

### Check answers the model never received

At $\pi$ the teal cart should reach −1. The photo captured a position at $\pi/2$ but never gave the model the velocity of −1 there. We can check a **held-out position** and an **unmeasured velocity** separately. Both errors below are prediction minus truth.

$$
\begin{aligned}
u_a(\pi)&=-1+2a,\\
\Delta x(\pi)&=2a,\\
u'_a(\pi/2)&=-1+a,\\
\Delta v(\pi/2)&=a.
\end{aligned}
$$

Keep $y=0.2$ fixed and look at the optimum $a_*$. The table uses exact optima. The purple dot may still be approaching after finitely many steps.

| $b$ | $\lambda$ | $a_*$ | $\Delta x(\pi)$ |
| ---: | ---: | ---: | ---: |
| 0 | 0 | 0.2 | 0.4 |
| 0 | 1 | 0.1 | 0.2 |
| 0 | 3 | 0.05 | 0.1 |
| 0.4 | 1 | 0.3 | 0.6 |
| 0.4 | 3 | 0.35 | 0.7 |

Look closely at the last two rows. With a wrong equation, raising its weight reduces $|a_*-b|$ from 0.1 to 0.05 while the actual position error rises from 0.6 to 0.7. Enforcing the equation more strictly also strengthens the effect of the mistaken assumption.

<div class="ai-quiz" role="group" aria-label="Make the sample and equation pull in opposite directions">
  <strong>Set y = −0.2, b = 0.4 and λ = 1. What is the held-out position error Δx(π) at the minimum?</strong>
  <button type="button" data-why="That would follow the measurement alone. Here λ = 1 and the equation also affects the minimum.">−0.4</button>
  <button type="button" data-why="0.1 is the optimal parameter and also the velocity error. At π the amplitude change contributes another shift.">0.1</button>
  <button type="button" data-correct="true" data-why="The optimum is (−0.2 + 0.4)/2 = 0.1. The center moves 0.1 right and the leftward excursion shrinks by 0.1, for a total of 0.2.">0.2</button>
  <output aria-live="polite"></output>
</div>

### What changes with a neural network?

We ran real optimization on a single coefficient. Writing cosine into the candidates gave the model a strong hint. In a **physics-informed neural network (PINN)**, a network $N_\theta$ with many trainable parameters can predict the curve from time. To enforce the start exactly, we can use a construction like [equation 13 in Lagaris et al.](https://arxiv.org/pdf/physics/9705023#page=6).

$$
u_\theta(t)=p+vt+t^2N_\theta(t).
$$

At 0 the final term and its first derivative vanish. With a sufficiently smooth network, position $p$ and velocity $v$ hold automatically. The network must still learn the rest of the trajectory. For a network trained on only one launch, replacing $p,v$ in the formula gives no guarantee later on. For many launches, one option is to feed initial values to the network, train across different starts and reserve new starts for testing.

[The continuous-time model and equation 4 in Raissi et al.](https://arxiv.org/pdf/1711.10561#page=5) illustrate another approach. Their Burgers equation example adds a mean squared error on initial and boundary data to a mean squared equation residual. Applied to a spring, this means choosing times at which to check the equation. These **collocation points** can be selected even where there is no photograph.

[Automatic differentiation](../BASICS/autodiff.md) has two jobs here. First differentiate twice with respect to the input time to compute acceleration at each check. Then differentiate the entire loss with respect to network parameters to decide how to update them. The first task asks how the cart moves. The second asks how the model should change. We need reliable second derivatives. A trajectory made from line segments has zero second derivative inside every segment and kinks with no derivative at the turns.

## The equation holds at every check. What about between them? { #research }

Our second figure had a special property. Knowing the residual at one time told us the residual everywhere. Now remove that restriction by adding small bumps to the correct trajectory.

$$
u(t)=\cos t+A\sin^4(mt).
$$

Take $A=0.2$ and $m=2$. Check the times $0,\pi/2,\pi$ first. At each one $\sin(2t)=0$. The bumps vanish along with their slopes and second derivatives. Even the initial conditions remain intact. **We built this counterexample by hand. It is independent of any network training run.**

<div data-physics="grid">All three samples have zero residual. At π/4 the probe shows position error 0.2 and residual −3. Checking five points instead gives a mean squared residual of 3.6.</div>

Press **Reset**. Both horizontal axes show time. One plot shows position error and the other shows the signed residual. The teal rings mark the times chosen for checks. Drag the vertical probe across either plot to move both to the same time. Switching samples keeps the curve fixed and changes only the test locations and statistics.

### Catch the error twice

Put the probe at **π/4**. This is the top of a bump. Position is 0.2 too high yet the velocity error is 0. To find the extra acceleration, set $z=\sin^2(mt)$. The position error is $Az^2$. Differentiating twice with respect to time gives

$$
\begin{aligned}
\Delta v&=4Am\sin^3(mt)\\
&\quad{}\times\cos(mt),\\
\Delta x''&=4Am^2\big[3z(1-z)\\
&\qquad{}-z^2\big].
\end{aligned}
$$

At the top, $z=1$ and the extra acceleration is $-4Am^2=-3.2$. Add the position error 0.2 to get residual −3. Move the probe to **π/8**. Position is off by only 0.05 but velocity error reaches +0.4. Both carts are moving left and the model cart is slower. Checking position alone can hide a substantial velocity discrepancy.

1. Switch from **3** to **5** samples. The two new checks land on the two peaks, both giving −3. The mean squared residual rises from 0 to $(9+9)/5=3.6$.
2. Keep **5** samples and change $m$ to **4**. The bumps come closer together and all the rings return to zero. The probe at **π/8** now gives −12.6. The residual plot changes its vertical scale with frequency.
3. Select **5 plus π/8**. Adding just one check brings the mean squared residual to $12.6^2/6=26.46$. The previous probe has joined the test set. If you then use that point for training, reserve fresh locations for evaluation.

<div class="ai-quiz" role="group" aria-label="Try smaller bumps">
  <strong>Use m = 4, A = 0.05 and 5 samples. What are the maximum absolute sampled residual and the signed residual at a separate probe at π/8?</strong>
  <button type="button" data-why="The samples still sit at zeros. At π/8, however, sin(4t) equals 1 and the bump remains.">0 and 0</button>
  <button type="button" data-correct="true" data-why="All five checks miss the bumps. The residual at a peak is A(1 − 4m²), giving 0.05 × (1 − 64) = −3.15.">0 and −3.15</button>
  <button type="button" data-why="That would keep A at 0.2. With frequency fixed, cutting amplitude to a quarter also cuts the residual to a quarter.">0 and −12.6</button>
  <output aria-live="polite"></output>
</div>

### When does a small residual really bound the position error?

For the correct equation, write $e=u-x$. The true trajectory satisfies $x''+x=0$, so the error satisfies $e''+e=r$. With exact initial position and velocity, we have an answer you can verify by differentiating.

$$
e=\int_0^t\sin(t-s)r(s)\,ds.
$$

Think of the residual at each instant as giving the cart a small push. The sine factor says how much displacement it still contributes now. Differentiate once and sine becomes cosine. The sine at the upper limit is zero. Differentiate again and the upper limit contributes $r(t)$ while the integral becomes $-e(t)$. This recovers the error equation.

If $|r|\leq\rho$ **throughout the interval**, the fact that sine has magnitude at most 1 gives $|e(t)|\leq t\rho$. The bound grows with time. Errors in the starting position and velocity would also contribute the two motions from the first figure.

How can we go from sample readings to an entire interval? Suppose we have independent grounds to trust $|r'|\leq K$ throughout, and any time is at most $h$ from its nearest collocation point. The residual can change by at most $Kh$ over that distance. Therefore

$$
|r(t)|\leq\max_j|r(t_j)|+Kh.
$$

The extra condition controls how fast the residual varies between samples. Even checking $r'$ at the same points can miss the problem. Near a zero, our bump behaves like a fourth power and the residual like a square, so even $r'$ vanishes there. With the wrong equation, first recover the correct residual. In the second figure the true $r$ equals $r_b+b$.

### Have researchers observed anything like this?

[The spring experiments in figures 2 and 3 of Leiteritz and Pflüger](https://arxiv.org/pdf/2112.05620#page=4) used a fully connected neural network, initial position −2 and initial velocity 0. A run with 68 random checks followed the oscillation well. In another run with 32 points the prediction drifted toward rest after a large gap. The authors note that random runs can vary. **The numbers 68 and 32 describe those runs and give no general threshold.**

[Figure 3 of the 2026 preprint by Andersen and Matsubara](https://arxiv.org/pdf/2605.30910#page=5) plots residuals across a selected region in a convection problem. Look along the vertical line. The unregularized example has lower residuals near the collocation point. A comparison with double-backpropagation regularization is smoother. That was a different equation and training procedure. Our handmade curve shows only that finite checks can miss errors.

Also see [Wu et al. on sampling strategies](https://arxiv.org/abs/2207.10289). They studied uniform sampling, resampling and moving points based on residuals. Try this in the third figure. If you could choose the largest residual only among the existing five points, would you detect the problem at $m=4$? All candidates give 0. To catch the error, first generate candidates between points.

### Check the derivatives from positions with the standard library

Use [central differences](../BASICS/autodiff.md#figure-autodiff-check) to estimate velocity and acceleration from position as an independent check. The figures use analytic expressions for velocities and residuals.

The first line gives the pushed cart’s initial position, initial velocity, position at $\pi/2$ and residual there. Each of the next six lines prints $b,\lambda$, the optimum, the parameter after 12 steps, held-out position error and velocity error. The last four lines print frequency, sample count, maximum absolute sampled residual, mean squared sampled residual and the residual at $\pi/8$.

```python
from math import cos, isclose, pi, sin

h = 1e-4


def slope(f, t):
    return (f(t + h) - f(t - h)) / (2*h)


def residual(f, t):
    acc = (f(t + h) - 2*f(t) + f(t - h)) / h**2
    return acc + f(t)


def show(*xs):
    print(*(round(x, 5) or 0 for x in xs))


def push(t):
    return cos(t) + 0.5*sin(t)


show(push(0), slope(push, 0), push(pi/2), residual(push, pi/2))


def train(y, b, weight):
    def loss(a):
        return ((a-y)**2 + weight*(a-b)**2) / 2

    a = 0.4
    for _ in range(12):
        g = a-y + weight*(a-b)
        assert abs(g - slope(loss, a)) < 1e-8
        a -= 0.25*g

    def u(t):
        return a + (1-a)*cos(t)

    best = (y + weight*b) / (1 + weight)
    dx = u(pi) + 1
    dv = slope(u, pi/2) + 1
    assert isclose(dx, 2*a, abs_tol=1e-8)
    assert isclose(dv, a, abs_tol=1e-8)
    show(b, weight, best, a, dx, dv)


for b in (0, 0.4):
    for weight in (0, 1, 3):
        train(0.2, b, weight)


def check(m, points):
    def u(t):
        return cos(t) + 0.2*sin(m*t)**4

    def r(t):
        z = sin(m*t)**2
        return 0.2*(12*m*m*z + (1-16*m*m)*z*z)

    for j in range(65):
        t = pi*j/64
        assert abs(r(t) - residual(u, t)) < 2e-5
    peak = max(abs(r(t)) for t in points)
    mse = sum(r(t)**2 for t in points) / len(points)
    show(m, len(points), peak, mse, r(pi/8))


grid = [j*pi/4 for j in range(5)]
check(2, grid[::2])
check(2, grid)
check(4, grid)
check(4, grid + [pi/8])
```

Across the final two lines the maximum absolute sampled residual should rise from 0 to 12.6. Replace 0.2 in `train(0.2, b, weight)` with 0. When the equation is correct too, all three penalty weights have the same optimum. Have they arrived at the same parameter after 12 steps?

[Follow gradients through a computation graph](../BASICS/autodiff.md) · [Hold out future observations](../BASICS/series.md)

<div class="dl-next" markdown>

The equation gave us an extra check. Without a known equation, can two views of the same image teach a model useful features?

[Learning signals and transfer](../ROUTES/dl.md#supervision) [Self-supervised learning :material-arrow-right:](selfsupervised.md)

</div>
