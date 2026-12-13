# State estimation and Kalman filtering

Two sources of uncertainty affect the state estimate. The motion model predicts displacement 1 each step, but random deviations accumulate under integration. Position measurements are noisy. Which weights on prediction and observation minimize error variance?

A **Kalman filter** weights the two by how reliable each is, predicting and then correcting at every step. First we watch it track the cart, then derive where the weights come from, and finally see how it extends to real robots.

## Predict one step, then correct with a reading { #intuition }

The vertical axis is how far the cart is from its plan. The dashed violet line is the plan, always 0. Black is the true position, orange dots are sensor readings and teal is the Kalman estimate. Drag the step, then change the sensor noise.

<div data-ai-demo="b33c" data-autoplay="true"></div>

Following the plan alone, the slip errors add up. With independent slips the variance grows by $q$ every step, so after $t$ steps the standard deviation is $\sqrt{tq}$ and the grey band opens like a horn. The teal band of the Kalman estimate widens only for the first few steps and then keeps a constant width: each reading cancels part of the new uncertainty from that step’s slip.

Switch to “Noisy” and the gain $K$ falls from 0.39 to 0.22, making the estimate smoother but slower. Switch to “Precise” and $K$ rises to 0.62, so the estimate hugs the orange dots. At step 10 with medium noise, the estimate is off by 0.39, the sensor alone by 1.26 and the plan alone by 3.08.

<div class="ai-quiz" role="group" aria-label="How the gain changes">
  <strong>If the sensor changes from σ = 1 to σ = 2, what happens to the Kalman gain?</strong>
  <button type="button" data-why="Readings are less reliable, so a new reading should carry less weight. In the figure K falls from 0.39 to 0.22." data-correct="true">It falls</button>
  <button type="button" data-why="The gain is the weight on the reading. Noisier readings deserve less trust.">It rises</button>
  <button type="button" data-why="K = P⁻/(P⁻ + r) contains the sensor variance r. When r changes, so does K.">It stays the same</button>
  <output aria-live="polite"></output>
</div>

## Why is the weight P⁻/(P⁻ + r)? { #derive }

Write the model out. Each step plans a move of $u$ and slips by $w_t\sim\mathcal N(0,q)$. The reading $z_t$ is the true position plus noise $v_t\sim\mathcal N(0,r)$.

$$
\begin{aligned}
x_t&=x_{t-1}+u+w_t,\\
z_t&=x_t+v_t.
\end{aligned}
$$

**Predict**: $\hat x^-=\hat x+u$, and the uncertainty grows to $P^-=P+q$. **Update**:

$$
\begin{aligned}
K&=\frac{P^-}{P^-+r},\\
\hat x&=\hat x^-+K\,(z-\hat x^-),\\
P&=(1-K)\,P^-.
\end{aligned}
$$

These three lines come from one simple fact. The prediction gives $\mathcal N(\hat x^-,P^-)$ and the reading gives $\mathcal N(z,r)$, and the product of two normal densities is again normal. The new mean averages the two with weights proportional to the inverse variances, and the new variance satisfies $1/P=1/P^-+1/r$. The figure fixes the prediction at $\mathcal N(0,1)$. Drag the sensor’s standard deviation.

<div data-ai-demo="b33d" data-autoplay="true"></div>

The fused result always lies between the prediction and the reading and is narrower than both. Two independent pieces of information together are always more certain than either one alone.

Back to the cart. With $q=0.25$, $r=1$ and a known start, $P=0$. At step 1, $P^-=0.25$, $K=0.25/1.25=0.2$ and $P=0.2$. After that $K$ grows until it settles at the steady state where $P^-=P^-r/(P^-+r)+q$. Solving gives $P^-\approx0.64$ and $K\approx0.39$, exactly the reading in the figure.

<div class="ai-quiz" role="group" aria-label="Fuse two normal distributions">
  <strong>The prediction is N(0, 1), the reading is z = 2 and the sensor variance is also 1. What are the fused mean and variance?</strong>
  <button type="button" data-why="The mean is right. The variance satisfies 1/P = 1/1 + 1/1, so P = 0.5, smaller than either.">Mean 1, variance 1</button>
  <button type="button" data-why="Both sides are equally reliable, so K = 0.5 and the mean is the midpoint 1. 1/P = 1 + 1 gives P = 0.5." data-correct="true">Mean 1, variance 0.5</button>
  <button type="button" data-why="The mean is 2 only if we trust the reading completely (K = 1). Here both are equally reliable.">Mean 2, variance 0.5</button>
  <output aria-live="polite"></output>
</div>

### Correlation and effective information { #corrstateintro }

Observe one scalar state $n$ times at the same instant with prior variance 1. Split measurement error into a shared term $b$ and individual terms $e_i$. These centered Gaussian terms are mutually independent and independent of the prior error. Their variances are $\rho$ and $1-\rho$ respectively. Each measurement has unit noise variance and every pair has correlation $\rho$.

$$
\begin{aligned}
\bar y &= x+b+\frac{1}{n}\sum_i e_i,\\
R_n &= \rho+\frac{1-\rho}{n},\\
P^+ &= \frac{R_n}{1+R_n}.
\end{aligned}
$$

<div data-ai-demo="corrstate" data-autoplay="true"></div>

Purple uses the true noise variance $R_n$ of the mean. Orange assumes independent readings. Setting $1/n_{\mathrm{eff}}=R_n$ expresses the precision as a count of independent measurements. With $\rho=0.5$, even infinitely many readings only approach two independent observations and posterior variance $1/3$. With $\rho=1$ every reading repeats the same error. All information arrives with the first observation.

The state is fixed during these measurements. A moving system requires propagation of state and process noise before its next update.

## From one track to a real robot { #research }

**Multidimensional state.** A real cart also needs its speed. Write the state as a vector $\mathbf x=(\text{position},\text{velocity})$, describe the motion with a matrix $F$ and what the sensor measures with $H$. $P$ becomes a covariance matrix and the gain becomes $K=P^-H^\top(HP^-H^\top+R)^{-1}$. Even if the sensor measures only position, the velocity can be estimated from how consecutive readings change.

**Nonlinearity.** Robots turn, and a GPS measures distances and angles, none of which is linear. The extended Kalman filter (EKF) linearizes around the current estimate using a [Jacobian](../BASICS/autodiff.md). If the robot could be in either of two corridors, a single normal distribution cannot express that, so a particle filter represents the distribution with a cloud of weighted samples instead.

**The cost of a wrong model.** The Kalman filter assumes independent normal noise and accurate values of $q$ and $r$. If the slip noise $q$ is set far below its true value, the filter trusts its own prediction too much, $K$ shrinks, the readings barely matter and the error keeps growing. When tuning, check the **innovation** $z-\hat x^-$: if it varies well beyond the range predicted by $P^-+r$, the model is overconfident.

<div class="ai-quiz" role="group" aria-label="Process noise set too small">
  <strong>What happens if the slip noise q is set far below its true value?</strong>
  <button type="button" data-why="A smaller q means a smaller P⁻ and K close to 0. The filter barely looks at the readings while the real slips keep adding up." data-correct="true">The gain is too small, readings are ignored and the error grows</button>
  <button type="button" data-why="A larger gain is what happens when q is set too large: the estimate jitters with every reading.">The gain grows and the estimate jitters with the readings</button>
  <button type="button" data-why="The gain formula contains q, so a wrong q changes K directly.">Nothing changes</button>
  <output aria-live="polite"></output>
</div>

[Kalman’s 1960 paper](https://doi.org/10.1115/1.3662552) · [Review the embodied AI overview](../ROUTES/embodied.md) · [Values and returns](../BASICS/32.md)
