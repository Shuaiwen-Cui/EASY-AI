---
hide:
  - toc
---

# Explore by question

Start with a question. Make a prediction in the diagram, jump to the derivation or test a claim from the original paper. Each topic includes a small example you can run locally and three questions. Ready to evaluate a comparison in a paper? Try [testing a claim about rank in LoRA](lora.md#quiz-3).

<!-- easy-ai-pack -->

<div class="study-jumps" markdown>

**Learning and generation** [LoRA](#lora) [VAE](#vae) [Diffusion](#diffusion) [DPO](#dpo)

**Features and representations** [Activations](#activations) [Vision Transformer](#vision) [Object detection](#detection) [CLIP](#clip) [GNNs](#graph)

**Evidence and causality** [Conformal prediction](#conformal) [Retrieval & citations](#rag) [pass@k](#passk) [Causal inference](#causal)

**Efficient computation** [Block attention](#attention) [KV cache](#kvcache) [Quantization](#quantization) [Mixed precision](#precision) [MoE](#moe)

**Modeling and applications** [Flow matching](#flow) [Physics-informed learning](#physics) [Kalman filter](#kalman) [PID control](#pid) [Imitation learning](#imitation) [Anomaly detection](#anomaly) [Recommender systems](#ranking) [Tool use](#agents)

**Long sequences and generation** [Rotary position embeddings](#rope) [Selective state space models](#ssm) [Constrained decoding](#constrained) [Speculative decoding](#speculative)

**How models learn** [Active learning](#acquire) [Data augmentation](#augmentation) [Self-supervised learning](#selfsupervised) [Double descent](#descent2) [Scaling laws](#scaling)

</div>

## Learning and generation { #area-learn }

<div class="study-topic" markdown>

![](../static/images/topics/lora.svg)

<span class="study-label">01　Fine-tuning · LoRA</span>

### [What can two small matrices teach a model?](lora.md) { #lora }

Move a pen along a tangent. Give it a second direction and see which targets come within reach and when training still stalls.

[Explore →](lora.md#intuition) [Which factor moves first?](lora.md#derive) [Is higher rank better?](lora.md#research)

Review　[18 · Matrix rank](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/diffusion.svg)

<span class="study-label">02　Generation · Diffusion</span>

### [How do we reverse the noise?](diffusion.md) { #diffusion }

Watch two peaks blur into one. Step backward using a mean or a random draw and compare the outcomes.

[Explore →](diffusion.md#intuition) [Reverse one step](diffusion.md#derive) [Why learn the variance?](diffusion.md#research)

Review　[17 · Gaussian mixtures](../BASICS/17.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vae.svg)

<span class="study-label">03　Generative models · Variational autoencoders</span>

### [Why does adding a little noise to an autoencoder let it generate new samples?](vae.md) { #vae }

An exactly solvable linear VAE shows how the pull toward the prior trades reconstruction against generation, and where posterior collapse begins.

[Explore →](vae.md#intuition) [Derive the optimum](vae.md#derive) [Generative models today](vae.md#research)

Review　[Entropy and KL divergence](../BASICS/information.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/dpo.svg)

<span class="study-label">04　Direct preference optimization · DPO</span>

### [Can a lower loss make a preferred answer rarer?](dpo.md) { #dpo }

A model can give three answers. A reader compares two. Track the share that goes to the third.

[Explore →](dpo.md#intuition) [Take a gradient step](dpo.md#derive) [Check Cal-DPO](dpo.md#research)

Review　[30 · Language modeling and sampling](../BASICS/30.md)

</div>

## Features and representations { #area-represent }

<div class="study-topic" markdown>

![](../static/images/topics/activations.svg)

<span class="study-label">05　Activations · Sparsity</span>

### [Eight activations, one batch of numbers](activations.md) { #activations }

Follow one probe from input to output. Why might the same 128 zeros have very different implications for computation?

[Explore →](activations.md#intuition) [What happens at zero?](activations.md#derive) [Can we drop tiny outputs?](activations.md#research)

Review　[20 · Activations](../DEEP_LEARNING/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/vision.svg)

<span class="study-label">06　Vision Transformer · ViT</span>

### [Can a model tell when the roof is on the ground?](vision.md) { #vision }

Rearrange four patches of a house. Move the labels with them or keep the labels fixed and compare all 24 layouts.

[Explore →](vision.md#intuition) [Compute a row](vision.md#derive) [Which layouts tie?](vision.md#research)

Review　[26 · CNNs and pooling](../BASICS/26.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/detection.svg)

<span class="study-label">07　Object detection · IoU and NMS</span>

### [Two boxes cover the same cat. Which one should stay?](detection.md) { #detection }

Tune the overlap threshold and watch duplicate boxes disappear. When two cats overlap, deleting too eagerly removes a real cat.

[Explore →](detection.md#intuition) [Compute IoU and AP](detection.md#derive) [Can we skip NMS?](detection.md#research)

Review　[11 · PR curves and AP](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/clip.svg)

<span class="study-label">08　Image–text contrast · CLIP</span>

### [Why can another correct caption get penalized?](clip.md) { #clip }

Arrange three images and three captions in a grid. Read the same cell as an image search and as a caption search.

[Explore →](clip.md#intuition) [Average both losses](clip.md#derive) [Fix false negatives](clip.md#research)

Review　[09 · Cross-entropy](../BASICS/09.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/graph.svg)

<span class="study-label">09　Graph neural networks · GNN</span>

### [Can a model tell one hexagon from two triangles?](graph.md) { #graph }

Exchange notes along the edges. Start every node at 1 and trace where the difference disappears.

[Explore →](graph.md#intuition) [Trace a message](graph.md#derive) [Count return walks](graph.md#research)

Review　[Matrix products](../BASICS/matrices.md)

</div>

## Evidence and causality { #area-evidence }

<div class="study-topic" markdown>

![](../static/images/topics/conformal.svg)

<span class="study-label">10　Intervals · Conformal prediction</span>

### [You predicted 20 pages. Is 28 surprising?](conformal.md) { #conformal }

Hide one card at a time. Watch the same prediction go from a miss to a hit as you change the coverage target.

[Explore →](conformal.md#intuition) [Why the eighth score?](conformal.md#derive) [What if the group changes?](conformal.md#research)

Review　[07 · Errors](../EXPERIMENTS/two-lines.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/rag.svg)

<span class="study-label">11　Retrieval · RAG</span>

### [Why can RAG find the right sources and still get the answer wrong?](rag.md) { #rag }

Find two facts in five notices. Track them into the final answer and check what each citation actually supports.

[Explore →](rag.md#intuition) [Is recall enough?](rag.md#derive) [How did the original RAG work?](rag.md#research)

Review　[11 · Recall and precision](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/passk.svg)

<span class="study-label">12　Generation evaluation · pass@k</span>

### [More attempts, fewer correct submissions?](passk.md) { #passk }

The right answer is on the table. Turn over another card and compare the verifier’s choice with the vote.

[Explore →](passk.md#intuition) [Count subsets](passk.md#derive) [When does it hurt?](passk.md#research)

Review　[30 · Sampling](../BASICS/30.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/causal.svg)

<span class="study-label">13　Causal inference · Confounding</span>

### [Why do fewer players finish with a hint?](causal.md) { #causal }

Compare easy and hard puzzles separately. Change just their proportions to reverse the overall gap.

[Explore →](causal.md#intuition) [Match difficulty](causal.md#derive) [Test assumptions](causal.md#research)

Review　[36 · Group comparisons](../BASICS/36.md)

</div>

## Efficient computation { #area-compute }

<div class="study-topic" markdown>

![](../static/images/topics/attention.svg)

<span class="study-label">14　Inference · FlashAttention</span>

### [Can you erase half the scores and still get attention right?](attention.md) { #attention }

Read one block at a time. Let the largest score arrive late and watch earlier contributions change.

[Explore →](attention.md#intuition) [How do we rescale?](attention.md#derive) [What gets cheaper?](attention.md#research)

Review　[29 · Attention](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kvcache.svg)

<span class="study-label">15　Inference · KV cache and GQA</span>

### [What can we reuse for the next token?](kvcache.md) { #kvcache }

Let the tiny decoder read a sentence, then edit the beginning. Trace the first error caused by a stale cache.

[Explore →](kvcache.md#intuition) [Size the cache](kvcache.md#derive) [What changes with GQA?](kvcache.md#research)

Review　[29 · Causal attention](../LLM/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/quantization.svg)

<span class="study-label">16　Compression · Quantization</span>

### [Why can one drumbeat silence four quiet notes?](quantization.md) { #quantization }

Give a sound a limited set of levels. Follow rounding errors through one layer to see whether they grow or cancel.

[Explore →](quantization.md#intuition) [Measure layer error](quantization.md#derive) [Choose the scale](quantization.md#research)

Review　[04 · Vectors and dot products](../FOUNDATIONS/index.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/precision.svg)

<span class="study-label">17　Training efficiency · Mixed precision</span>

### [Why does a gradient become 0 when stored as FP16?](precision.md) { #precision }

Compare how large and how fine a number FP32, FP16 and BF16 can hold, then drag the loss scale to rescue underflowing gradients.

[Explore →](precision.md#intuition) [Derive range and scaling](precision.md#derive) [The full recipe](precision.md#research)

Review　[24 · Gradient clipping](../BASICS/24.md#clipping)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/moe.svg)

<span class="study-label">18　Mixture of experts · MoE</span>

### [Will two uses of “ball” reach the same expert?](moe.md) { #moe }

Follow a router as it chooses experts. With six tokens and six slots, find out why some tokens still miss out.

[Explore →](moe.md#intuition) [Count assignments](moe.md#derive) [Where does bias go?](moe.md#research)

Review　[15 · Ensembles](../BASICS/15.md)

</div>

## Modeling and applications { #area-use }

<div class="study-topic" markdown>

![](../static/images/topics/flow.svg)

<span class="study-label">19　Flow matching</span>

### [Why do straight training lines produce curved paths?](flow.md) { #flow }

Choose a velocity where two paths meet. Give two solvers the same number of evaluations and see where they send a cloud of points.

[Explore →](flow.md#intuition) [Derive the field](flow.md#derive) [Check the exact solution](flow.md#research)

Review　[06 · Derivatives](../BASICS/06.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/physics.svg)

<span class="study-label">20　Physics-informed learning</span>

### [Why can a spring hit every marked position and still move incorrectly?](physics.md) { #physics }

Put the spring equation into the loss. Change the times you check and a seemingly perfect trajectory breaks down.

[Explore →](physics.md#intuition) [Derive the loss](physics.md#derive) [Shift the test grid](physics.md#research)

Review　[Automatic differentiation](../BASICS/autodiff.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/kalman.svg)

<span class="study-label">21　State estimation · Kalman filter</span>

### [The wheels slip and the sensor is noisy. How does the cart know where it is?](kalman.md) { #kalman }

Track a slipping cart and compare trusting the plan, trusting the sensor and weighting both. Then multiply two normal distributions to see where the gain comes from.

[Explore →](kalman.md#intuition) [Derive the gain](kalman.md#derive) [Scale up to robots](kalman.md#research)

Review　[05 · Probability and Bayes](../BASICS/05.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/pid.svg)

<span class="study-label">22　Robot control · PID</span>

### [Why does a cart overshoot its goal and swing back?](pid.md) { #pid }

Drive a cart to its target against a headwind and add P, I and D one at a time to see how steady-state error and swinging are solved.

[Explore →](pid.md#intuition) [Derive error and damping](pid.md#derive) [Where it sits in a robot](pid.md#research)

Review　[31 · Path planning](../BASICS/31.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/imitation.svg)

<span class="study-label">23　Imitation learning · DAgger</span>

### [The model copied an expert driver. Why does one pothole send it off the road?](imitation.md) { #imitation }

A model that only saw demonstrations in the lane center cannot recover after a pothole pushes it aside. Compare more data with DAgger.

[Explore →](imitation.md#intuition) [Bound the error](imitation.md#derive) [How robots learn today](imitation.md#research)

Review　[33 · Exploration](../BASICS/33.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/anomaly.svg)

<span class="study-label">24　Anomaly detection · Mahalanobis distance</span>

### [Temperature and current are both in range. Why is this still an anomaly?](anomaly.md) { #anomaly }

Compare per-reading limits with the Mahalanobis distance. After whitening, the tilted ellipse becomes a circle and points that break the correlation stand out.

[Explore →](anomaly.md#intuition) [Derive distance and threshold](anomaly.md#derive) [High dimensions and time series](anomaly.md#research)

Review　[18 · PCA](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/ranking.svg)

<span class="study-label">25　Recommender systems</span>

### [Why didn’t the book you wanted most make the list?](ranking.md) { #ranking }

Follow a book as the candidate pool grows from five to seven. Adjust the reranker and compare relevance with variety.

[Explore →](ranking.md#intuition) [Discount by rank](ranking.md#derive) [Rerank the top five](ranking.md#research)

Review　[11 · Ranking and recall](../BASICS/11.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/agents.svg)

<span class="study-label">26　Tool use</span>

### [Both say “48 pages left.” Which answer has evidence?](agents.md) { #agents }

Check the edition and the borrowing record. Let a lookup time out and decide when the assistant should retry or stop.

[Explore →](agents.md#intuition) [Work out retry costs](agents.md#derive) [Audit the trace](agents.md#research)

Review　[30 · Text generation](../BASICS/30.md)

</div>

## Long sequences and generation { #area-sequence }

<div class="study-topic" markdown>

![](../static/images/topics/rope.svg)

<span class="study-label">27　Rotary position embeddings</span>

### [Why can two tokens move together without changing their attention score?](rope.md) { #rope }

Turn two hands together and cancel their shared angle. Stretch the window by four and find the hardest positions to tell apart.

[Explore →](rope.md#intuition) [Derive the relative angle](rope.md#derive) [Check effective length](rope.md#research)

Review　[28 · Tokens and positions](../BASICS/28.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/ssm.svg)

<span class="study-label">28　Selective state space models</span>

### [A missing beat or a real zero — does memory change?](ssm.md) { #ssm }

Pass a series of readings through a memory cell. Track what remains of the first input, then combine updates in parallel.

[Explore →](ssm.md#intuition) [Expand the weights](ssm.md#derive) [Check the parallel scan](ssm.md#research)

Review　[27 · Recurrent networks](../BASICS/27.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/constrained.svg)

<span class="study-label">29　Constrained decoding</span>

### [Why so many cat cards when every card is valid?](constrained.md) { #constrained }

Build cat and dog cards piece by piece. Compare allowing each legal next step with conditioning on a valid finished card.

[Explore →](constrained.md#intuition) [Trace token boundaries](constrained.md#derive) [Compare card probabilities](constrained.md#research)

Review　[28 · Tokenization](../BASICS/28.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/speculative.svg)

<span class="study-label">30　Speculative decoding</span>

### [Can a wrong draft still give the target distribution?](speculative.md) { #speculative }

Split two models’ probabilities into ten pieces and recover the missing mass. Count the time cost of the first rejection.

[Explore →](speculative.md#intuition) [Derive the correction](speculative.md#derive) [Estimate the speedup](speculative.md#research)

Review　[30 · Language modeling](../BASICS/30.md)

</div>

## How models learn { #area-learning }

<div class="study-topic" markdown>

![](../static/images/topics/acquire.svg)

<span class="study-label">31　Active learning</span>

### [With one test, should you pick the most uncertain setting?](acquire.md) { #acquire }

A lamp has seven settings. Spend one test at different settings and compare information gained with mistakes prevented.

[Explore →](acquire.md#intuition) [Count the errors left](acquire.md#derive) [Correct selection bias](acquire.md#research)

Review　[Entropy](../BASICS/information.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/augmentation.svg)

<span class="study-label">32　Data augmentation · Transfer learning</span>

### [Why do extra rotated samples sometimes help and sometimes hurt?](augmentation.md) { #augmentation }

The same rotated copies lift a radius task from 56% to 95% yet drag a top-or-bottom task down to one half. Then count how many labels a bad augmentation corrupts.

[Explore →](augmentation.md#intuition) [Count wrong labels](augmentation.md#derive) [Transfer and self-supervision](augmentation.md#research)

Review　[12 · Generalization](../BASICS/12.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/selfsupervised.svg)

<span class="study-label">33　Self-supervised learning</span>

### [If two views match perfectly, has the model learned anything?](selfsupervised.md) { #selfsupervised }

Tint the same picture two ways. Watch four images collapse into a single point, then find a zero-loss representation that still confuses two images.

[Explore →](selfsupervised.md#intuition) [Prevent collapse](selfsupervised.md#derive) [Test redundancy](selfsupervised.md#research)

Review　[18 · Principal components](../BASICS/18.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/descent2.svg)

<span class="study-label">34　Double descent</span>

### [What happens if we add parameters after a perfect fit?](descent2.md) { #descent2 }

Fit three tuning records with five knobs. Locate the error peak, then change the test sounds and reverse the last part of the curve.

[Explore →](descent2.md#intuition) [Find the minimum norm](descent2.md#derive) [Change the test range](descent2.md#research)

Review　[Low-rank approximation](../BASICS/svd.md)

</div>

<div class="study-topic" markdown>

![](../static/images/topics/scaling.svg)

<span class="study-label">35　Scaling laws</span>

### [Does a bigger model win on a fixed training budget?](scaling.md) { #scaling }

Divide compute between parameters and training tokens. Compare optima under different coefficient precision, then include generation costs.

[Explore →](scaling.md#intuition) [Allocate training compute](scaling.md#derive) [Count inference costs](scaling.md#research)

Review　[Tiny decoder](../BASICS/decoder.md)

</div>

New to models? Begin with [five dots and a sixth prediction](../BASICS/first-model.md) or use the [roadmap](../index.md#map).
