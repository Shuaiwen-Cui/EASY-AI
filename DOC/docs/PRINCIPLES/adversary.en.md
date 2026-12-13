# Adversarial learning, optimal discriminators and mode collapse

In a generative adversarial network (GAN), the discriminator estimates whether a sample came from the data. The generator adjusts its distribution using that feedback. Holding a discriminator fixed and reoptimizing it after each change give different objectives. A two-mode distribution lets us compute both exactly.

## Mix real and generated examples { #intuition }

Real patterns A and B occur equally often. The generator assigns fraction $q$ to A and the rest to B. Mix equal numbers of real and generated samples. Predict the chance that a pattern came from real data. Each frame recomputes the best discriminator for the current mixture.

<div data-ai-demo="adversary" data-autoplay="true"></div>

Set $q$ to 1. Use exactly 100 real and 100 generated patterns in these proportions. Just 50 of the 150 A patterns are real, so $D^*(A)=1/3$. All 50 B patterns are real.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At q = 0.5 what score should A receive?</strong>
  <button type="button" data-correct="true" data-why="Real and generated A have equal counts.">0.5</button>
  <button type="button" data-why="The patterns look identical and the source label is hidden.">1</button>
  <output aria-live="polite"></output>
</div>

## Why is this score optimal? { #derive }

At one pattern let the real mass be $p$ and generated mass $g$. For a realness score $d$, the discriminator maximizes the two log scores together.

$$
p\log d+g\log(1-d).
$$

When both masses are positive the derivative $p/d-g/(1-d)$ changes from positive to negative at $d=p/(p+g)$. For $g=0$ and $p>0$ only the first term remains, maximized at 1. These scores are the teal bars.

**Now update G.** Freeze that D. A generator chasing higher realness scores can switch entirely to B. Move the slider to 0 and let D adapt. The scores reverse. This illustrates how alternating responses can oscillate or map many inputs to one output, a form of **mode collapse**.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Does switching entirely from A to B improve coverage?</strong>
  <button type="button" data-why="Fooling the previous discriminator and covering both patterns are distinct objectives.">Yes</button>
  <button type="button" data-correct="true" data-why="Both omit half the real probability mass.">No</button>
  <output aria-live="polite"></output>
</div>

## Does chance accuracy prove success? { #research }

At a distribution match the best discriminator assigns 0.5 everywhere in this balanced mixture. An untrained discriminator could do that too. Check quality, diversity and coverage independently. The diagram shows ideal responses. Neural networks need not optimize each step exactly. Compare the training signal of a [VAE](../TOPICS/vae.md).

## Check the arithmetic in Python

```python
for q in (0, 0.5, 1):
    fake = (q, 1 - q)
    scores = [0.5 / (0.5 + g) for g in fake]
    print(q, [round(d, 4) for d in scores])
```

<div class="dl-next" markdown>

A discriminator scores whole samples. Can a model learn to remove perturbations at different noise levels instead?

[Generative models](../ROUTES/dl.md#generation) [Diffusion models :material-arrow-right:](../TOPICS/diffusion.md)

</div>
