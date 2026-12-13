# Feedback control and dynamic response

A robot’s high-level policy decides where to go, and a low-level controller makes sure it gets there steadily. The most common low-level controller is **PID**: it applies one force for the current error (P), one for the accumulated error (I) and one for how fast the error changes (D), then adds them up.

Fix the target at position 1 and apply a constant disturbance. Track steady-state error, overshoot and settling speed. Derive the response from second-order dynamics, then examine how prediction changes action timing.

## Each term handles one thing { #intuition }

The cart has mass 1, a little friction and a constant headwind of 0.6. The violet line is position over time, and the green band is ±5% around the target. Drag the proportional gain $K_p$, then switch controllers.

<div data-ai-demo="b31c" data-autoplay="true"></div>

With **P only**, the push is proportional to the error. When the cart stops, the push must exactly cancel the headwind, so the error cannot be 0. With $K_p=4$ the cart stops 0.15 short. Raising $K_p$ from 2 to 16 shrinks the error but makes the cart lunge harder, and overshoot rises from 5% to 72%. **Adding I**, the integral keeps adding push while any error remains, so the final error reaches zero, but the swinging stays. **Adding D** applies a force against velocity, which acts as damping. With $K_p=4$, overshoot is only 4% and the cart enters and stays within ±5% after 1.7 seconds.

<div class="ai-quiz" role="group" aria-label="Steady-state error under P control">
  <strong>With P control only, Kp = 4 and a headwind of 0.6, how far from the target does the cart end up?</strong>
  <button type="button" data-correct="true" data-why="At rest Kp·e must equal the 0.6 headwind, so e = 0.6/4 = 0.15.">0.15</button>
  <button type="button" data-why="With zero error the P term outputs 0 and cannot resist the headwind, so the cart is pushed back.">0</button>
  <button type="button" data-why="0.6 is the headwind itself. The P term cancels it with Kp times the error.">0.6</button>
  <output aria-live="polite"></output>
</div>

## Step response of a second-order system { #derive }

Let $x$ be the position, the target 1, the error $e=1-x$, the friction coefficient $c=0.6$ and the headwind $d=-0.6$. The PID push is

$$
u=K_pe+K_i\int_0^te\,\mathrm d\tau-K_d\dot x.
$$

The D term uses $-\dot x$ instead of $\dot e$. The two are equal for a fixed target, and this choice avoids a spike in the D term when the target jumps. Without the I term, Newton’s second law gives

$$
\begin{aligned}
&\ddot x+(c+K_d)\dot x+K_p x\\
&\qquad=K_p+d.
\end{aligned}
$$

**Steady-state error.** When the cart is at rest, $\dot x=\ddot x=0$, so $x=1+d/K_p$ and the error is $-d/K_p=0.6/K_p$. A larger $K_p$ shrinks the error, but under a constant disturbance it never reaches 0. The integral changes this: at steady state the integral alone must supply the 0.6 push, and the integral stops changing only when $e=0$, so the error must end at 0.

**Swinging.** This is a spring-damper system with natural frequency $\omega=\sqrt{K_p}$ and damping ratio

$$
\zeta=\frac{c+K_d}{2\sqrt{K_p}}.
$$

With P only and $K_p=4$, $\zeta=0.6/4=0.15$, so the overshoot is about $e^{-\pi\zeta/\sqrt{1-\zeta^2}}\approx62\%$ of the 0.85 the cart actually travels. It peaks near 1.38, matching the 38% in the figure. Adding $K_d=2.4$ gives $\zeta=3/4=0.75$, and the overshoot drops to about 3%. The figure also has the integral term, which brings it to 4%. Raising $K_p$ lowers $\zeta$, so tuning P alone always trades a small error against less swinging.

<div class="ai-quiz" role="group" aria-label="Choose Kd for a damping ratio of 1">
  <strong>With Kp = 4 and friction c = 0.6, what Kd makes the damping ratio ζ exactly 1 (no overshoot)?</strong>
  <button type="button" data-why="Kd = 1 gives ζ = 1.6/4 = 0.4, which still overshoots.">1</button>
  <button type="button" data-correct="true" data-why="(0.6 + Kd)/(2·√4) = 1, so 0.6 + Kd = 4 and Kd = 3.4.">3.4</button>
  <button type="button" data-why="Kd = 4 gives ζ = 4.6/4 = 1.15, above 1, so the response is slower than necessary.">4</button>
  <output aria-live="polite"></output>
</div>

### From error feedback to replanning { #horizonintro }

PID constructs an action from the error. Known dynamics also let us predict the consequences of candidate actions. Start a discrete system at zero position and velocity with target position 6 and actions $u_t\in\{-1,0,1\}$.

$$
\begin{aligned}
x_{t+1}&=x_t+v_t,\\
v_{t+1}&=v_t+u_t,\\
\ell_j&=(x_{j+1}-6)^2+0.25u_j^2,\\
J_t&=\sum_{j=t}^{5}\ell_j.
\end{aligned}
$$

The initial plan minimizes cost over $3^6=729$ sequences. At $t=2$ an external disturbance adds 2 to position without changing velocity. Teal dots mark the original plan, purple traces measurements and orange predicts future positions from the current state. The six cells distinguish executed and pending actions in the same colors.

<div data-ai-demo="horizon" data-autoplay="true"></div>

Pause at $t=2$. With $x_2=3,\ v_2=2$, every action leads to position 5 next. Holding velocity as planned takes position to 7 one step later. Reoptimizing the remaining four actions calls for immediate braking, giving $v_3=1$ and $x_4=6$.

Here the terminal time is fixed and the remaining horizon shrinks. Optimizing a fixed number of steps ahead each time, applying only the first action and solving again with the next estimated state gives receding-horizon model predictive control.

## Where PID sits in a robot system { #research }

**Layered control.** A learned policy usually outputs targets only a few to a few dozen times per second, such as the next joint angles or velocities. The PID inside the motor driver runs thousands of times per second, tracking those targets and absorbing fast disturbances such as friction and load changes. The policy learns where to go, and PID handles getting there. Most outputs of [behavior cloning](imitation.md) and [reinforcement learning](../BASICS/32.md) are handed to this layer.

**Details in practice.** Motor output has a limit. If the cart is stuck, the error persists and the integral keeps growing, so once the cart is freed it overshoots enormously. This is **integral windup**, and a common remedy is to pause integration while the output is saturated. The D term amplifies measurement noise, so velocity is usually low-pass filtered first, or taken from a [Kalman filter](kalman.md) estimate.

**Going beyond PID.** Model predictive control (MPC) uses a dynamics model at every step to predict a stretch of the future, solves for an optimal sequence of controls, applies only the first one and recomputes at the next step. It handles thrust limits and obstacle constraints directly, at the cost of solving an optimization problem at every step.

<div class="ai-quiz" role="group" aria-label="Integral windup">
  <strong>The motor is at maximum output, the cart is still stuck and the error persists. What happens to the integral term?</strong>
  <button type="button" data-correct="true" data-why="A persistent error keeps the integral accumulating. Once the cart is freed, the huge integral drives it far past the target.">It keeps growing and causes a large overshoot once freed</button>
  <button type="button" data-why="The integral sees only the error. It does not know the motor is at its limit.">It stops accumulating on its own</button>
  <button type="button" data-why="While the error is positive the integral can only increase, not return to zero.">It gradually returns to 0</button>
  <output aria-live="polite"></output>
</div>

### Does a gain tuned in simulation stay stable on the real cart? { #sim2real }

Robot controllers and policies are often trained in a simulator first because simulation is fast, safe and does not break hardware. But the simulator’s mass, friction and motor response never match the real robot exactly. This mismatch is the **sim-to-real gap**. A minimal system shows it: each step does $x\leftarrow x+b\,u$ with control $u=-kx$, so each step keeps $1-bk$ of the error. When $|1-bk|<1$ the error dies out; otherwise it keeps swinging or even grows.

The simulator has $b=1$, and $k=1$ clears the error in one step. But once the real $b$ reaches 2, $1-bk=-1$ and the error flips back and forth without decaying. **Domain randomization** draws $b$ at random between 0.5 and 2.5 during training and picks the gain with the lowest average cost, which turns out to be $k=0.6$. Drag the real $b$ and compare the two gains.

<div data-ai-demo="b31d" data-autoplay="true"></div>

At the simulator’s $b=1$, the randomized gain has a total cost of 1.19, slightly worse than 1.00. At $b=2.4$ the gain tuned on the fixed simulator never settles, while the randomized gain costs only 1.24. As with noise-aware training, this trades a little nominal performance for robustness to unknown changes. Real robots also randomize mass, friction, latency, sensor noise and the lighting and textures of images. The range must cover the real values without being so wide that the policy becomes overly cautious.

<div class="ai-quiz" role="group" aria-label="Domain randomization">
  <strong>If training randomized b only between 0.5 and 1.5, how would the chosen gain change?</strong>
  <button type="button" data-why="A narrower range no longer has to handle strongly reacting cases like b = 2.5, so the gain can be more aggressive.">More cautious, with k below 0.6</button>
  <button type="button" data-correct="true" data-why="The strongest reaction is only 1.5, so k can be larger and faster within that range. But if the real b reaches 2.4, it may never settle.">More aggressive, with k above 0.6, but more likely to fail when the real b is large</button>
  <button type="button" data-why="The randomization range decides which cases must be covered. Change the range and the k with the lowest average cost changes too.">Unchanged at 0.6</button>
  <output aria-live="polite"></output>
</div>

[Kalman filter](kalman.md) · [Imitation learning](imitation.md) · [Embodied AI overview](../ROUTES/embodied.md)
