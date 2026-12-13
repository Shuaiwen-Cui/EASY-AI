# Conditional velocities and trajectories in flow matching

Flow matching learns a velocity field $v(x,t)$ over space and time. Training targets can come from straight lines between paired samples. At generation time, start from noise and integrate $\mathrm dx/\mathrm dt=v(x,t)$.

When multiple training paths cross at the same time, squared error favors their conditional mean velocity. That mean can change with position, so the integrated trajectory can curve.

## One intersection, two opposing instructions { #intuition }

Start on a number line. The chart shows time horizontally and position vertically. The steeper the line, the greater the speed. An upward slope means positive velocity and a downward slope means negative velocity.

- The teal line goes from $-2$ to $4$ in one time unit. Its velocity is $6$.
- The orange line goes from $2$ to $0$ in the same time. Its velocity is $-2$.

<div data-flow="meet">The lines meet at t = 0.5, x = 1. With equal weights, predicting either 6 or −2 has mean squared error 32. Predicting 2 minimizes it at 16.</div>

Press **Reset**. At $t=0.5$ both points are at $x=1$. Knowing only “halfway, at position 1” cannot tell us where a dot started. Try predicting $6$ and then $-2$. In each case one prediction is exact and the other misses by 8. Mean squared error is 32.

Give the records equal weight and choose a single velocity $u$. Average the squared errors and complete the square to locate the minimum.

$$
\begin{aligned}
L(u)&=\tfrac12(u-6)^2\\
&\quad+\tfrac12(u+2)^2\\
&=(u-2)^2+16.
\end{aligned}
$$

Now choose **2**. Both predictions miss by 4. Mean squared error falls to 16. The best answer at the intersection is the average instruction. Even the best answer can have a positive loss.

<div class="ai-quiz" role="group" aria-label="Best prediction at the crossing">
  <strong>Use three copies of the teal record and one copy of the orange one. Which velocity is best at the crossing?</strong>
  <button type="button" data-why="This would give the two lines equal weight. Now three of the four records say +6.">2</button>
  <button type="button" data-correct="true" data-why="The mean is (6 + 6 + 6 − 2) / 4 = 4. Predicting 4 gives a mean squared error of 12 with the new weights.">4</button>
  <button type="button" data-why="The most common instruction is 6. Squared error also considers the distance to −2. Following teal exactly costs 64 / 4 = 16.">6</button>
  <output aria-live="polite"></output>
</div>

### From two records to a cloud of points

Draw a pair of positions $X_0,X_1$ from the starting and target distributions. Write $X_t$ for a point on the line and $D$ for its velocity.

$$
\begin{aligned}
X_t&=(1-t)X_0+tX_1,\\
D&=X_1-X_0.
\end{aligned}
$$

A training example can draw a random $t$, feed $(t,X_t)$ to the network and ask it to predict $D$. For a given time and position, average the possible velocities according to their conditional probabilities. This produces the optimal velocity field for squared error.

$$
v(t,x)=E[D\mid X_t=x].
$$

Call the conditional mean $m$. Decompose $D-u$ as $(D-m)+(m-u)$. When we square and average under this condition, the cross term vanishes because the first part has conditional mean zero. Predicting $u$ costs an extra $(m-u)^2$ compared with predicting $m$. The same step appears in [the bias and variance decomposition](../BASICS/12.md).

For a continuous distribution the probability of hitting an exact real number is usually zero. Picture collecting points in a narrow interval and shrinking it. In practice the model learns by regression on many labeled velocities. We need no exact collisions in the dataset.

**A limitation of the picture.** If these two lines were the entire population, everything would collapse to a single point halfway through. A deterministic rule with a unique solution from each position and time cannot split one point back into two. The picture isolates how squared error selects a velocity. To check the whole generation process we will use continuous distributions that keep some width throughout.

## Calculate the distribution at each instant { #derive }

Start with a standard normal distribution. Move its center from 0 to 2 and finish with the same standard deviation of 1. Adding 2 to every starting position would work. How we pair training endpoints changes the route in between.

<div data-flow="field">For independent pairs the standard deviation falls from 1 to about 0.707 before recovering. Aligned pairs keep it at 1. With correlation −0.8 it falls to about 0.316.</div>

Select **Independent** and start at **1**. The path chart uses five points as landmarks. The density plot represents the full distribution. Read the intersections of the vertical line with the paths to see the positions at one instant.

1. **Stop at 0.** The purple point starts at 1 with velocity 1. The short orange line marks the tangent.
2. **Stop at 0.5.** The center has reached 1. The purple point is near 1.707 with velocity 2. The points are closest together and the density peaks highest.
3. **Stop at 1.** The purple point reaches 3 with velocity 3. It sped up along a curved path and finished 2 units beyond its start.

Choose **Aligned**. Pair every starting point with an endpoint exactly 2 units higher. Its rank in the target distribution matches its original rank. The whole cloud translates together. Try **Negative**. The start and target distributions stay the same as before, yet the cloud gets narrower halfway through.

### Find the center and spread

Let $A,B$ be independent standard normal variables. Generate an endpoint pair with correlation $\rho$ as follows.

$$
\begin{aligned}
X_0&=A,\\
X_1&=2+\rho A+\sqrt{1-\rho^2}\,B.
\end{aligned}
$$

The two random terms in the second line are uncorrelated and their variances add to 1. The part shared with $X_0$ is $\rho A$, so the covariance is $\rho$. Setting $\rho=0$ gives independent endpoints. Setting $\rho=1$ aligns their ranks.

The interpolated position $X_t$ is also normal. Its mean is $2t$. Write its variance as $V(t)$, keeping the covariance term in the expansion.

$$
\begin{aligned}
V(t)&=(1-t)^2+t^2\\
&\quad+2t(1-t)\rho\\
&=1-2(1-\rho)t(1-t).
\end{aligned}
$$

Halfway between independent endpoints, we add half of each independent random offset. Their variances give $1/4+1/4=1/2$. The chart reports the **standard deviation** $\sqrt{V(t)}$, about 0.707.

### From a paired velocity to a velocity at a position

Subtract the movement of the center. Let $Y=X_t-2t$. Both $Y$ and $D-2$ have mean zero. Split $D-2$ into a multiple $cY$ and a remainder $R$. Choose $c$ so the remainder is uncorrelated with $Y$.

$$
\begin{aligned}
D-2&=cY+R,\\
0&=E[RY],\\
c&=\frac{E[(D-2)Y]}{V(t)}.
\end{aligned}
$$

We can compute the numerator directly. The covariance of $D$ with $X_0$ is $\rho-1$, and its covariance with $X_1$ is $1-\rho$. Weight them by the interpolation coefficients.

$$
\begin{aligned}
E[(D-2)Y]&=(1-t)(\rho-1)\\
&\quad+t(1-\rho)\\
&=(1-\rho)(2t-1).
\end{aligned}
$$

Both $R$ and $Y$ are linear combinations of the same two independent normal variables. They are jointly normal, so zero covariance implies independence here. Even after observing $Y$, the mean of $R$ is zero. **This step uses the Gaussian assumption.** In general, uncorrelated variables can still be dependent.

$$
\begin{aligned}
c(t)&=\frac{(1-\rho)(2t-1)}{V(t)},\\
v(t,x)&=2+c(t)(x-2t).
\end{aligned}
$$

For the first half $c(t)$ is negative or zero. When it is negative, points to the right of the center move more slowly than the center. Those on its left move faster. The cloud contracts. In the second half the sign reverses. With aligned pairs, $c(t)$ stays zero and everyone moves at velocity 2.

### Check that a curved path follows the arrows

Discard the paired training endpoint. For generation, draw just a starting position $a$. Call the resulting position $Z_t$. Its derivative must agree with the velocity under it at every instant. This is an ordinary differential equation.

$$
\begin{aligned}
Z_0&=a,\\
\frac{dZ_t}{dt}&=v(t,Z_t).
\end{aligned}
$$

Try keeping each point the same number of standard deviations from the center as the spread changes.

$$
Z_t=2t+\sqrt{V(t)}\,a.
$$

Differentiate, using $V'(t)=2(1-\rho)(2t-1)$.

$$
\begin{aligned}
Z'_t&=2+\frac{V'(t)}{2\sqrt{V(t)}}a\\
&=2+c(t)(Z_t-2t).
\end{aligned}
$$

Both initial position and velocity agree. If $a$ is standard normal, $Z_t$ is normal with mean $2t$ and variance $V(t)$. It therefore has **exactly the same position distribution** as the training lines at every instant. Yet an independently paired training endpoint has no relation to the starting point. The generated path always goes from $a$ to $a+2$.

[The original Flow Matching paper](https://arxiv.org/abs/2210.02747) studies a wider family of probability paths. Our construction uses linear interpolation as in [Rectified Flow](https://arxiv.org/abs/2209.03003). Compare [equation (3) and the conditional expectation that follows in the authors’ explanation](https://rectifiedflow.github.io/blog/2024/intro/) to see why straight-line velocities can supervise training. Here we calculated the ideal field directly, without training a network.

### From a trajectory to a two-dimensional density { #transport }

Keep the preceding translation and scale horizontally and use an independent vertical Gaussian with the same scale and mean zero. Start from a standard bivariate normal. With $\sigma_t=\sqrt{V(t)}$, every initial point $a$ moves to $(2t,0)+\sigma_t a$. Height encodes density. The orange base circle has radius $\sigma_t$.

<div data-ai-demo="flowmass" data-autoplay="true"></div>

Both axes scale by $\sigma_t$, so area scales by the Jacobian determinant $\sigma_t^2$. As the same samples occupy less area, probability per unit area grows. Peak density is $1/(2\pi\sigma_t^2)$. Hold $t=0.5$ and switch from independent to negatively correlated coupling. Watch the area shrink as the peak rises.

A thin ring of radius $r$ and thickness $\mathrm dr$ has area approximately $2\pi r\,\mathrm dr$. Integrate density times this area to get the enclosed probability.

$$
\begin{aligned}
P_t&=\int_0^{\sigma_t}
\frac{r}{\sigma_t^2}e^{-r^2/(2\sigma_t^2)}\,\mathrm dr\\
&=1-e^{-1/2}\approx39.35\%.
\end{aligned}
$$

The region itself moves with the flow. Density at a fixed location and probability within a fixed radius can both change. Next, approximate the trajectories with finite steps and test whether the distribution retains the correct width.

## What can go wrong in one step with an exact velocity? { #research }

In practice we rarely have a closed-form solution. **Euler's method** reads one velocity and assumes it stays constant over a short interval of length $h$.

$$
z_{k+1}=z_k+h\,v(t_k,z_k).
$$

Use independent pairs. At the start $c(0)=-1$, giving a velocity of $2-a$. If we jump straight from 0 to 1, all starting points land on the same number.

$$
z_1=a+(2-a)=2.
$$

<div data-flow="solve">For independent pairs, one Euler update collapses the standard deviation to zero. With four velocity calls, four Euler steps give 0.72 and two Heun steps give 0.9375. The exact answer is 1.</div>

Set the budget to **1**. One plot follows the point starting at $+1$ and shows its signed offset from the moving center. The other plot shows the endpoints from $-1,0,1$. The +1 label follows the point that started on the right. A check of the mean alone would suggest success, even though all the samples have collapsed together.

### Predict once and correct once

Heun's method takes a trial step using the starting velocity and reads the velocity at that tentative destination. It averages the two velocities and steps again from the original position.

$$
\begin{aligned}
v_0&=v(t,z),\\
\tilde z&=z+h v_0,\\
v_1&=v(t+h,\tilde z),\\
z_{\rm new}&=z+\tfrac h2(v_0+v_1).
\end{aligned}
$$

Find the trial step and averaging in the [second-order correction in the EDM sampler](https://github.com/NVlabs/edm/blob/main/generate.py#L43-L52). That implementation uses a different time schedule and final-step convention. Here steps are uniform and every Heun step reads the field twice.

Compare the methods by **number of velocity calls**. Choose independent pairs and a budget of 4. Euler takes four steps and Heun takes two. The exact final offset is 1. Euler gives 0.72 and Heun 0.9375. Check Heun by hand. At the start, midpoint and end, $c$ takes the values $-1,0,1$. The first step multiplies the offset by 0.75 and the second by 1.25.

<div class="ai-quiz" role="group" aria-label="Distinguish the mean and the distribution">
  <strong>Choose correlation ρ = −0.8 and take one Euler step. What is the output standard deviation?</strong>
  <button type="button" data-why="−0.8 is the signed scale. The point starting at +1 finishes left of center, reversing the order. A standard deviation cannot be negative.">−0.8</button>
  <button type="button" data-why="0.64 is the variance. Scaling the random offset by −0.8 multiplies the variance by the square of 0.8.">0.64</button>
  <button type="button" data-correct="true" data-why="One step gives 2 + ρa. Multiply the original standard deviation of 1 by the absolute scale to obtain 0.8. Even a close spread can hide a change in point correspondence.">0.8</button>
  <output aria-live="polite"></output>
</div>

### Test numerical solutions against the exact one

The program prints correlation, evaluation budget and the final signed scales for Euler and Heun. Every step scales and translates the starting position. Subtract the endpoints of two symmetric starts and divide by 2 to recover that scale. Its magnitude gives the standard deviation. The program also checks the derivative of the analytic trajectory point by point using central differences.

```python
from math import isclose, sqrt

def width(t, rho):
    return sqrt(1 - 2*(1-rho)*t*(1-t))

def velocity(t, x, rho):
    c = (1-rho)*(2*t-1) / width(t, rho)**2
    return 2 + c*(x-2*t)

def solve(start, rho, n, heun=False):
    x, h = start, 1/n
    for i in range(n):
        t = i*h
        a = velocity(t, x, rho)
        if heun:
            b = velocity(t+h, x+h*a, rho)
            a = (a+b)/2
        x += h*a
    return x

def scale(rho, n, heun=False):
    lo, mid, hi = [solve(x, rho, n, heun) for x in (-1, 0, 1)]
    assert isclose(mid, 2) and isclose(lo+hi, 4)
    return (hi-lo)/2

for rho in (0, 1, -0.8):
    for budget in (2, 4, 8, 16):
        e = scale(rho, budget)
        h = scale(rho, budget//2, True)
        print(rho, budget, f"{e:.5f}", f"{h:.5f}")
    assert isclose(scale(rho, 1), rho, abs_tol=1e-12)
    for a in (-2, -1, 0, 1, 2):
        def path(t):
            return 2*t + width(t, rho)*a
        for i in range(1, 100):
            t, d = i/100, 1e-5
            slope = (path(t+d)-path(t-d))/(2*d)
            assert abs(slope-velocity(t, path(t), rho)) < 1e-7
```

**Predict before changing the code.** Use $\rho=-0.8$ and just two calls. Euler gives a scale of 0.1 and Heun gives $-0.62$. For a start $a$, the final position is the center 2 plus the signed scale times $a$. Check the cloud first, then one point.

- **How wide is the distribution?** The standard deviations are 0.1 and 0.62. The second is closer to the target of 1, so Heun has the smaller error in width.
- **Where does +1 land?** It should reach 3. Euler lands at 2.1, off by 0.9. Heun lands at 1.38, off by 1.62 and left of center. Euler is closer this time.

The sign changes which starting point reaches which destination. A histogram alone cannot reveal a reflection of a symmetric cloud about its center.

Use aligned pairs as a control. Pairing each starting point with the endpoint of our exact generated trajectory gives the start plus 2, equivalent to $\rho=1$. Refitting now gives constant velocity 2. A single Euler step suffices. Changing the pairing can therefore reduce numerical error. High-dimensional models also have estimation error, finite data and computational constraints. This calculation cannot predict image quality or wall-clock speed.

Finally check the boundary. Setting $\rho=-1$ makes the variance vanish halfway through, leaving a zero denominator. That returns us to the difficulty in the first picture. The code deliberately avoids this singularity.

Look for the cost of sampling in [Lipman et al., Flow Matching, Table 1 and Section 6.1](https://arxiv.org/html/2210.02747v2#S6.T1). Compare two flow matching runs on CIFAR-10. Given the same error tolerances, the adaptive solver chooses how often to evaluate the velocity field. NFE reports the average number of calls. FID measures the gap between feature distributions of generated and real images. Lower is better.

| Training path | NFE | FID |
| --- | ---: | ---: |
| Diffusion | 183 | 8.06 |
| Optimal transport (OT) | 142 | 6.35 |

<div class="ai-quiz" role="group" aria-label="Distinguish function evaluations from elapsed time">
  <strong>Using the diffusion path as the reference, which comparison follows directly from these rows?</strong>
  <button type="button" data-why="The table counts function calls. To compare elapsed time, measure both runs on the same hardware with the same batch size, including time per call and other operations.">OT cuts mean sampling time by about 22.4%</button>
  <button type="button" data-correct="true" data-why="The mean falls by 183 − 142 = 41 calls. With the original 183 calls as the denominator, 41 ÷ 183 is about 22.4%. FID falls by 8.06 − 6.35 = 1.71.">OT averages about 22.4% fewer calls and scores 1.71 lower on FID</button>
  <button type="button" data-why="Both runs used the same tolerances. Diffusion averaged 183 calls, and the 142 for OT is also an average. To compare at a fixed budget, give both methods the same call limit and measure again.">With both limited to 142 calls, OT scores 1.71 lower on FID</button>
  <output aria-live="polite"></output>
</div>

[Derivatives and tangents](../BASICS/06.md) · [Decomposing errors](../BASICS/12.md) · [Reverse sampling in diffusion](diffusion.md)

<div class="dl-next" markdown>

Return to the opening question. What must survive to predict direction, label arrow pixels or generate a new image?

[Generative models](../ROUTES/dl.md#generation) [Synthesis :material-arrow-right:](../ROUTES/dl.md#synthesis)

</div>
