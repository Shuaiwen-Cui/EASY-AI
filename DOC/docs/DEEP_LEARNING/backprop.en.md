# How does a weight get its gradient?

One neuron takes $x=2$ with fixed bias −1 and target 1. **Does a large loss guarantee a weight update?** Follow the two passes, then switch to ReLU with weight zero.

<div data-ai-demo="chain" data-autoplay="true"></div>

## Multiply from right to left

At the default $w=0.75$, the forward pass gives $z=2w-1=0.5$, $a=\operatorname{ReLU}(z)=0.5$ and $L=(a-1)^2/2=0.125$. Each backward step multiplies by the local derivative of the operation you just crossed.

$$
\frac{\partial L}{\partial w}
=\underbrace{(a-1)}_{-0.5}
\ \underbrace{f'(z)}_{1}
\ \underbrace{x}_{2}=-1
$$

The negative sign tells us that a small **increase** in the weight reduces the loss. With learning rate 0.1, the new weight is 0.85, the prediction becomes 0.7 and loss falls to 0.045. The final factor of two is the sensitivity of $z$ to $w$. Whenever $w$ rises by 0.01, $z=2w-1$ rises by 0.02.

## See the chain rule in a tiny change

Raise the weight from 0.75 to 0.76. A forward pass gives $z=a=0.52$ and loss $0.48^2/2=0.1152$. The actual change is −0.0098. The gradient predicted $-1\times0.01=-0.01$. The gap of 0.0002 comes from using a first-order approximation. Try a step ten times smaller and compare the gap.

## Error without an update

Choose **0 · ReLU**. Now $z=-1$ and loss is 0.5. The local slope is zero, so the product vanishes. Change only the activation to **0 · LeakyReLU**. With slope 0.1 on the negative side, the output becomes −0.1. Loss increases to 0.605, but the weight now receives a gradient of −0.22.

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

Keep the input and $w=0.75$ unchanged. Add a second observation with target 0. Both activations are 0.5 and both local slopes are 1. The two weight gradients are −1 and +1. Averaging cancels them. Check activations, local slopes and individual gradient contributions separately.

[Revisit activations](index.md) · [Chain rule and backpropagation](https://d2l.ai/chapter_multilayer-perceptrons/backprop.html)

**Deep dive**　[Two matrices multiply. One is all zeros. Which one gets a gradient first?](../TOPICS/lora.md#derive)

**Worked example**　[Train two networks. Why do only the output weights move at first?](../BASICS/xor.md)

## Chapter practice · Trace a rhythm score { #practice }

<div data-practice="7">Compute the hidden response to the beats. Trace back through the local slopes.</div>

[Review Activation slopes](index.md)
