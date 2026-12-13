# Reconstruction and prior regularization in a VAE

An autoencoder constrains reconstruction at encoded examples. Drawing from a chosen prior can expose the decoder to regions rarely visited during training. Generation therefore depends on how the encoding distribution relates to the sampling distribution.

A **variational autoencoder** (VAE) makes two changes. The encoder outputs a distribution, and a KL divergence pulls these distributions toward one shared prior such as $\mathcal N(0,1)$. The aim is to improve coverage of regions familiar to the decoder. Good samples are not guaranteed. Using a linear VAE that can be solved exactly, this page shows how the strength $\beta$ of that pull trades reconstruction against generation.

## Pulling toward the prior, from weak to strong { #intuition }

Four training samples sit at $-3,-1,1,3$. The encoder maps a sample $x$ to $\mathcal N(ax,s^2)$ and the decoder maps a code $z$ back to $bz$. The top panel is the latent space: short violet ticks mark the four code centers, teal shows the four code distributions combined, and the dashed curve is the prior. The bottom panel shows where each sample is reconstructed. Drag $\beta$.

<div data-ai-demo="b19c" data-autoplay="true"></div>

At $\beta=0.01$ each code is almost a point and reconstruction error is only 0.01, but gaps separate the four spikes, so most codes drawn from the prior fall into a gap. At $\beta=1$ the codes overlap and together look much like the prior, while reconstruction error rises to 1 and samples are pulled toward 0. By $\beta=5$ the encoder ignores its input altogether, codes every sample as $\mathcal N(0,1)$ and reconstructs everything as 0. This is **posterior collapse**.

<div class="ai-quiz" role="group" aria-label="Posterior collapse">
  <strong>Once β reaches 5, what are the KL and the reconstruction error?</strong>
  <button type="button" data-correct="true" data-why="The encoder outputs N(0, 1) for every sample, identical to the prior, so the KL is 0. The decoder can only output the mean 0, so reconstruction error equals the data variance, 5.">KL is 0, reconstruction error is 5</button>
  <button type="button" data-why="A larger β pushes the KL down, not up.">KL is largest, reconstruction error is 0</button>
  <button type="button" data-why="When the code ignores the input, the decoder learns nothing about it, so reconstruction error is the full data variance.">Both are 0</button>
  <output aria-live="polite"></output>
</div>

## Which two parts make up the loss? { #derive }

For each sample, a VAE minimizes

$$
\begin{aligned}
R&=\frac{\mathbb E_{q(z\mid x)}\|x-\hat x(z)\|^2}{2\sigma^2},\\
K&=D_{\mathrm{KL}}(q(z\mid x)\Vert p(z)),\\
L&=R+\beta K.
\end{aligned}
$$

$R$ measures reconstruction cost and $K$ measures divergence from the prior $p(z)=\mathcal N(0,1)$.

With $\beta=1$ this is the negative evidence lower bound (ELBO) up to a constant for fixed decoder variance. Treating a sampled value as fixed loses its dependence on the encoder parameters. **Reparameterization** rewrites it as $z=\mu(x)+s(x)\,\varepsilon$ with $\varepsilon\sim\mathcal N(0,1)$. All the randomness moves into $\varepsilon$, so gradients flow through $\mu$ and $s$ back to the encoder.

In this linear model, $q(z\mid x)=\mathcal N(ax,s^2)$ and $\hat x=bz$. Let the data variance be $v$ (here $v=5$) and the decoder noise $\sigma^2=1$. Setting the derivatives with respect to $a,b,s$ to 0 gives

$$
\begin{aligned}
b^2&=v-\beta\sigma^2,\\
a&=b/v,\\
s^2&=\beta\sigma^2/v.
\end{aligned}
$$

Substituting back, reconstruction error is exactly $\beta\sigma^2$ and the KL is $\tfrac12\ln\bigl(v/(\beta\sigma^2)\bigr)$. At $\beta=1$ the KL is $\tfrac12\ln5\approx0.80$. Once $\beta\sigma^2$ reaches $v$, $b^2$ cannot be positive and the optimum becomes $a=b=0$, which is posterior collapse. The two quantities also satisfy

$$
\mathrm{MSE}=v\,e^{-2\,\mathrm{KL}}.
$$

Mean KL **upper-bounds** the mutual information. Insert the aggregate posterior $q(z)$ into the log ratio and take expectations.

$$
\begin{aligned}
\mathbb E_x K
&=I(X;Z)\\
&\quad+D_{\mathrm{KL}}(q(z)\Vert p(z)).
\end{aligned}
$$

The second term measures mismatch with the prior. Variance can match while shapes differ. Four equally likely inputs carry at most $\ln 4\approx1.386$ nats, yet at $\beta=0.01$ mean KL reaches 3.107 nats. The excess cannot be input information. Along this model's optimum curve, each additional 0.5 nat of mean KL divides reconstruction error by $e$. In addition, the combined code distribution always has variance $a^2v+s^2=1$, matching the prior. $\beta$ changes only its shape, from four spikes toward a smooth curve.

<div class="ai-quiz" role="group" aria-label="Reparameterization">
  <strong>Why write sampling as z = μ + s·ε?</strong>
  <button type="button" data-why="The resulting z has exactly the same distribution, so the rewrite does not speed up sampling.">It makes sampling faster</button>
  <button type="button" data-correct="true" data-why="The randomness lives only in ε, so z is differentiable with respect to μ and s and the reconstruction gradient reaches the encoder.">It lets gradients pass through sampling to the encoder</button>
  <button type="button" data-why="The KL term already has a closed form for normal distributions and does not need this rewrite.">It makes the KL term computable</button>
  <output aria-live="polite"></output>
</div>

### Which gradients reach a sampled latent variable? { #pathwise }

Fix $\beta=1$, $b=2$, $\mu=0.4x$ and $s=\sqrt{0.2}$. Sweep noise $\varepsilon$ horizontally. Each position uses the same draw in $z=\mu+s\varepsilon$ and the single-sample reconstruction loss $R_\varepsilon=(bz-x)^2/2$.

<div data-ai-demo="vaepath" data-autoplay="true"></div>

Purple shows reconstruction loss. Bars give derivatives with respect to mean and standard deviation. Hold noise fixed and let $g=b(bz-x)$. The two gradients are $g$ and $g\varepsilon$. Zero noise eliminates the scale gradient even when the mean gradient persists.

For actual standard normal draws, $\mathbb E[\varepsilon]=0$ and $\mathbb E[\varepsilon^2]=1$ give expected reconstruction gradient $b^2s$ with respect to $s$. Adding the KL contribution $s-1/s$ gives $5s-1/s=0$. Individual gradients can fluctuate at a stationary point of the expectation. A uniform slider sweep cannot substitute for Gaussian weighting.

### Cross-check reconstruction error independently { #verify }

Square the error $(1-ab)x-bs\varepsilon$. The cross term vanishes for independent zero-mean noise. With unit decoder variance, check which branch applies at $\beta=8$.

```python
from math import sqrt, log

v = 5
for beta in (0.01, 1, 5, 8):
    b = sqrt(max(0, v-beta))
    a, s2 = b/v, min(beta/v, 1)
    mse = (1-a*b)**2 * v + b*b*s2
    kl = (a*a*v + s2 - 1 - log(s2))/2
    print(beta, round(mse, 4), round(kl, 4), round(a*a*v + s2, 4))
```

## What do VAEs do in today’s generative models? { #research }

**Compared with GANs and diffusion models.** [VAEs](https://arxiv.org/abs/1312.6114) train stably and have an explicit lower bound on likelihood, but with a squared-error reconstruction their images look blurry, for the reason seen above: reconstructions shrink toward the average. GANs pit a generator against a discriminator and produce sharper images, but training is unstable and may produce only a few kinds of samples, which is **mode collapse**. [Diffusion models](diffusion.md) denoise step by step, giving high quality at the cost of slow sampling.

**As a compressor.** Many image generators first use a VAE to compress images into much smaller latents, train a diffusion model in that latent space, and finally decode the result back into an image with the VAE decoder. The diffusion model then handles far less data. Replacing continuous codes with the nearest vector from a codebook gives a VQ-VAE, which turns an image into a sequence of discrete tokens for a language-model-style generator.

**Avoiding posterior collapse.** When the decoder is powerful, such as an autoregressive text decoder, it can reconstruct samples well without looking at the code, and the KL term then squeezes the code into the prior. Common remedies are to raise $\beta$ slowly from 0 to 1 early in training (KL annealing) or to grant each dimension a small free allowance of KL.

<div class="ai-quiz" role="group" aria-label="Latent diffusion">
  <strong>When a diffusion model is trained in latent space, what does the VAE do?</strong>
  <button type="button" data-correct="true" data-why="The encoder compresses images into much smaller latents where the diffusion model learns to denoise, and the decoder turns the result back into an image.">Compresses images into latents and decodes generated latents back into images</button>
  <button type="button" data-why="Denoising is the diffusion model’s job. The VAE only moves data into and out of latent space.">Removes noise from the image step by step</button>
  <button type="button" data-why="Judging real versus fake is the discriminator’s job in a GAN.">Judges whether a generated image looks real</button>
  <output aria-live="polite"></output>
</div>

[The paper by Kingma and Welling](https://arxiv.org/abs/1312.6114) · [Diffusion models](diffusion.md) · [Entropy and KL divergence](../BASICS/information.md)

<div class="dl-next" markdown>

A VAE learns from reconstruction. Can a learned discriminator reveal which examples a generator misses?

[Generative models](../ROUTES/dl.md#generation) [Generative adversarial networks :material-arrow-right:](../PRINCIPLES/adversary.md)

</div>
