# How does a weight get its gradient?

In [the activation experiment](index.md) you chose the upstream gradient $g$. Now the loss function will supply it. One neuron takes $x=2$ with fixed bias −1 and target 1. **Does a large loss guarantee a weight update?** Follow the two passes, then switch to ReLU with weight zero.

<div data-ai-demo="chain" data-autoplay="true"></div>

## Multiply from right to left

At the default $w=0.75$, the neuron receives $x$ and the ReLU receives $z=2w-1=0.5$. By step **3** the output is $a=\operatorname{ReLU}(z)=0.5$ and the loss is $L=(a-1)^2/2=0.125$.

Follow the lower row from right to left. In step **4**, differentiating the square gives a factor of 2 that cancels the $1/2$. The error $a-1$ remains. This is the upstream gradient $g$ for the activation. Step **5** multiplies by the ReLU slope of 1 on the positive side. Step **6** multiplies by 2, the rate at which $z$ changes with $w$.

$$
\begin{aligned}
\frac{\partial L}{\partial a}&=a-1=-0.5,\\
\frac{\partial L}{\partial z}&=-0.5\times1=-0.5,\\
\frac{\partial L}{\partial w}&=-0.5\times2=-1.
\end{aligned}
$$

You can check that factor of 2 directly. Raising $w$ by 0.01 raises $z$ by 0.02. The final gradient is negative, so a small **increase** in weight reduces the loss. With learning rate 0.1, plain gradient descent subtracts $0.1\times(-1)$ from the weight, taking it from 0.75 to 0.85. The prediction becomes 0.7 and loss falls to 0.045.

## See the chain rule in a tiny change

Work out the loss for the new weight $w=0.75+h$. For $h\ge 0$ the ReLU stays active, so the output is $0.5+2h$. Subtract the target 1, square and divide by 2.

$$
\begin{aligned}
L&=\tfrac12(2h-0.5)^2\\
 &=0.125-h+2h^2.
\end{aligned}
$$

The gradient of −1 predicts a change of $-h$. The expansion adds $2h^2$. At $h=0.01$ the predicted drop is 0.01. The actual drop is 0.0098, giving loss 0.1152. A tenfold smaller step shrinks the gap from 0.0002 to 0.000002.

**How far can we move in this direction and still reduce loss?** The loss falls when $-h+2h^2<0$, which holds exactly for $0<h<0.5$. Jump from 0.75 to **1.5 · ReLU** in the diagram and the step is 0.75. Loss rises from 0.125 to 0.5.

## Error without an update

Compare steps **4 and 5**. Choose **0 · ReLU**. Now $z=-1$ and loss is 0.5. The error −1 reaches the activation, then vanishes when multiplied by the zero slope. Choose **1 · ReLU** instead. The slope is 1, but the output hits the target and the error starts at zero. The final weight gradient alone cannot distinguish these cases.

Return to weight zero and switch to **0 · LeakyReLU**. With slope 0.1 on the negative side, the output becomes −0.1. Loss increases to 0.605, but the weight now receives a gradient of −0.22.

Suppose the bias could also move. For $z=wx+b$, the local derivatives are $\partial z/\partial b=1$ and $\partial z/\partial w=x=2$. Look at $\partial L/\partial z$ in the diagram. The bias receives this number and the weight receives twice as much.

- Stay on **0 · LeakyReLU**. The gradient at $z$ is $(-0.1-1)\times0.1=-0.11$, giving a bias gradient of −0.11 and a weight gradient of −0.22.
- Switch back to **0.75 · ReLU**. The gradient at $z$ returns to −0.5, giving a bias gradient of −0.5 and a weight gradient of −1.

Both calculations reuse the loss gradient at $z$ and differ only in their last factor. Reuse like this saves work during backpropagation.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Raise the weight from 0.75 to 1.5. With ReLU, which way does gradient descent move it?</strong>
  <button type="button" data-why="The output already exceeds the target. Check a−1.">Up</button>
  <button type="button" data-why="Now z=2, so the gradient is 1×1×2=2. Subtracting it reduces the weight." data-correct="true">Down</button>
  <button type="button" data-why="The ReLU input is positive and its slope is one.">No change</button>
  <output aria-live="polite"></output>
</div>

At $w=1.5$, the prediction 2 overshoots the target by 1. The gradient is $1\times1\times2=2$. Plain gradient descent subtracts a positive amount. A learning rate of 0.1 takes the weight to 1.3.

## Estimate the gradient from losses

Evaluate the loss just above and below each weight. Column three gives the numeric gradient. Column four checks whether one update reduces the loss.

```python
def loss(w, leak):
    z = 2 * w - 1
    a = z if z > 0 else leak * z
    return (a - 1) ** 2 / 2

h = 1e-5
for w, leak in [(0.75, 0), (0, 0), (0, 0.1)]:
    grad = (loss(w + h, leak) - loss(w - h, leak)) / (2 * h)
    print(w, leak, round(grad, 2), loss(w - 0.1 * grad, leak) < loss(w, leak))
```

The three gradients are approximately −1, 0 and −0.22. This example uses one sample, one path and plain gradient descent. Other samples or other loss terms can change the total gradient.

## Does a zero batch gradient prove the ReLU is dead?

Keep the input and $w=0.75$ unchanged. Add a second observation with target 0. Both activations are 0.5 and both local slopes are 1. The two weight gradients are −1 and +1. Averaging cancels them.

This model has to give the same prediction $a$ for identical inputs. With equal weight on both targets, the mean loss is

$$
\begin{aligned}
\bar L&=\tfrac14[(a-1)^2+a^2]\\
      &=\tfrac12(a-0.5)^2+0.125.
\end{aligned}
$$

Predicting 0.5 already minimizes mean loss at 0.125. Both predictions miss their targets, yet moving either way increases the error for one of them.

## Can we change the last layer halfway through backpropagation? { #weight-versions }

We already have the last layer’s gradient. Can we update its weight immediately and keep passing the error back? Here is a network with **one example, two layers and two weights**. Mixing values from different passes can send the first weight in the wrong direction.

Keep the neuron above and set $w_0=1.5$. Put a multiplier $v_0=0.5$ after it. This time the target is 0, so the error $e$ equals the output.

$$
\begin{aligned}
a&=\max(0,2w-1),\\
e&=va,\\
L&=e^2/2.
\end{aligned}
$$

Press Reset and leave the learning rate at **0.5**. All three rows start at the same point. Which dot will move right?

<div data-ai-demo="b21a" data-autoplay="true"></div>

### Keep the two sets of values separate

Initially the hidden value is $a=2$, the error is $e_0=1$ and the loss is 0.5. At the multiplication $e=va$, the backward path to $v$ multiplies by $a$. The path to $a$ multiplies by $v$. Both paths use the same incoming error.

Stop at **2**. Write down the candidate weight for the last layer. On the two cards, subscript 0 marks the original values. Subscript 1 here marks the values after changing $v$ while holding $w$ fixed.

$$
\begin{aligned}
g_v&=e_0 a=2,\\
v_1&=v_0-\eta g_v\\
   &=0.5-0.5\times2\\
   &=-0.5.
\end{aligned}
$$

Teal keeps the original values and purple shows the values after changing $v$. From step 2 onward, all the curves below hold $v$ at its candidate value and preview how changing $w$ affects loss. Horizontal position gives $w$, the dot’s height gives loss and the dashed line marks the starting weight 1.5. A thick segment traces the move.

Return to the path through $a$. Here $2w-1>0$, so going back from $a$ to $w$ multiplies by 2. That gives the first layer’s gradient $g=2ev$. Step through **3, 4 and 5**. Watch the subscripts in each row.

- **A Joint**. Take $e_0$ and $v_0$ to get the gradient at the original point. Collect both gradients before updating the weights together. The curve previews the result at the candidate multiplier, while A still reads the teal card to differentiate.
- **B Mixed**. Replace the multiplier with $v_1$ but carry back the old error $e_0$. No single forward pass here produced this pair.
- **C Fresh**. Accept $v_1$ first and redo the multiplication to get $e_1=-1$. This takes the derivative with respect to $w$ at the new point. It updates in stages.

$$
\begin{aligned}
g_A&=2e_0v_0=1,\\
g_B&=2e_0v_1=-1,\\
g_C&=2e_1v_1=1.
\end{aligned}
$$

At **8**, each row finishes one step using $w_1=w_0-\eta g$. The moving dots preview fractions of this one step. A and C reach $w_1=1$, giving output −0.5 and loss 0.125. B reaches $w_1=2$, giving output −1.5 and raising loss to **1.125**.

### Can the sign alone rule out B?

Keep the target at 0 and the ReLU active. Substitute $e=va$ into the derivative.

$$
\frac{\partial L}{\partial w}
=2v^2 a\ge 0.
$$

When $v$ changes sign, the error changes sign too. The two negatives cancel in the product. B changed just one factor. Its answer of −1 cannot be the slope anywhere on this part of the curve.

Check with the same finite difference as above. Fix $v_1=-0.5$ and try 1.49 and 1.51 for $w$. The outputs are −0.99 and −1.01, giving losses of 0.49005 and 0.51005. The difference in losses is 0.02. Divide by the spacing of 0.02 to get **+1**. This part of the loss is quadratic, so the symmetric difference is exact in real arithmetic.

<div class="ai-quiz" role="group" aria-label="Check which pass produced each value">
  <strong>Switch the learning rate to 0.25. All three rows end with zero loss. Do the first weights agree too?</strong>
  <button type="button" data-why="A reads the gradient at the original point. At that point v was still 0.5 and the gradient for w was 1.">Yes, all three keep w at 1.5</button>
  <button type="button" data-correct="true" data-why="The new multiplier is zero, so any w gives zero output. A still subtracts 0.25 using the original gradient. B and C both multiply by zero.">A reaches 1.25 while B and C stay at 1.5</button>
  <button type="button" data-why="C recomputes the error. The new multiplier and error are both zero, giving C a first-layer gradient of zero.">A and C reach 1.25 while only B stays at 1.5</button>
  <output aria-live="polite"></output>
</div>

### Can a falling loss rule out a mix-up?

Choose **0.4**. At step 2, changing $v$ alone to −0.3 takes loss from 0.5 to 0.18. At step 8, B uses −0.6 to push $w$ up to 1.74. Loss climbs back to about 0.2768. **Comparing just the start and finish hides the mistake behind the improvement from the last layer.**

Why did A and C agree at the default rate? Keep the same starting point and zero target. Let $r$ be the new multiplier divided by the old one. We have $g_v=v_0a^2$. Recomputing the error after changing $v$ scales it by the same factor.

$$
\begin{aligned}
r&=v_1/v_0=1-4\eta,\\
e_1&=r e_0,\\
g_B&=r g_A,\\
g_C&=r^2g_A.
\end{aligned}
$$

The default gives $r=-1$, whose square is exactly 1. At learning rate 0.4, $r=-0.6$ and C’s gradient is only 0.36 times A’s. Change the target to 2 and the error becomes $va-2$, breaking this scaling. At the original starting point the error is −1 and the true gradient $2e_0v_0$ is also −1. A negative sign alone would no longer prove a mix-up.

<div class="frame-picks" markdown>

**Compare frames**　[Mixed subscripts](?lab=b21a&x=4&mode=0#figure-b21a)　[Wrong direction](?lab=b21a&x=8&mode=0#figure-b21a)　[Change just the last layer](?lab=b21a&x=2&mode=1#figure-b21a)　[Lower loss despite the bug](?lab=b21a&x=8&mode=1#figure-b21a)

</div>

When writing a training loop, decide **where to evaluate each gradient**. To reproduce A, follow [training loops](../BASICS/22.md) and finish the backward pass before calling the optimizer. Even if the parameters are written separately, the gradients stay the same as long as the backward pass still reads the original values.

We constructed B by hand. [PyTorch’s in-place checks](https://docs.pytorch.org/docs/stable/notes/autograd.html#in-place-correctness-checks) record versions of tensors saved for backward. Reading a saved tensor after its version changes raises an error. Follow the [worked example of automatic differentiation](../BASICS/autodiff.md#research) to see how a backward pass reads its records.

[Revisit activations](index.md) · [Chain rule and backpropagation](https://d2l.ai/chapter_multilayer-perceptrons/backprop.html)

**Deep dive**　[Two matrices multiply. One is all zeros. Which one gets a gradient first?](../TOPICS/lora.md#derive)

**Worked example**　[Train two networks. Why do only the output weights move at first?](../BASICS/xor.md)

## Chapter practice · Trace a rhythm score { #practice }

<div data-practice="7">Compute the hidden response to the beats. Trace back through the local slopes.</div>

[Review activation slopes](index.md)

<div class="dl-next" markdown>

Slopes multiply along one path. Where do the contributions meet when a weight is used twice?

[Features and gradients](../ROUTES/dl.md#features) [Automatic differentiation :material-arrow-right:](../BASICS/autodiff.md)

</div>
