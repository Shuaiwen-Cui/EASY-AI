---
hide:
  - navigation
  - toc
---

# Course index

[Roadmap](../index.md#map)　[First prediction](first-model.md)　[Explore by question](../TOPICS/index.md)

<div class="atlas-jumps" markdown>

[Browse lessons](#overview) [Find a diagram](#find)
[Eight algorithms in motion](#algorithm-tour)
[AI Infra](#infra)
[Principles and derivations](#principles)
[Worked examples](#examples)
[Follow a question](#paths)
[From basics to papers](#bridges)
[Concept glossary](terms.md)

</div>

<!-- easy-ai-finder -->

## Browse lessons { #overview }

<span id="01"></span>

### Machine Learning { #part-1 }

Follow the [machine learning guide](../ROUTES/ml.md) from data to evaluation, or [compare eight algorithms](../ROUTES/ml.md#algorithm-tour).

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b01" markdown>

![](../static/images/chapters/1.svg)

Data and tasks

</div>

[**Problem definition** <span>How do targets and costs define a task?</span>](../BASICS/01.md)

[**Tensors and broadcasting** <span>Which axes share a bias and which axes reduce the loss?</span>](../BASICS/02.md)

[**Splitting data** <span>Can test observations change preprocessing?</span>](../BASICS/03.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Column centering](../BASICS/03.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b02" markdown>

![](../static/images/chapters/2.svg)

Mathematical tools

</div>

[**Vector projection** <span>How do rescaling and rotation affect similarity?</span>](../FOUNDATIONS/index.md)

[**Bayes' rule** <span>How does prevalence change the posterior?</span>](../BASICS/05.md)

[**Derivatives** <span>When does a secant converge to the tangent?</span>](../BASICS/06.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Conditional risk](../BASICS/06.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b03" markdown>

![](../static/images/chapters/3.svg)

Regression and classification

</div>

[**Regression losses** <span>How does an outlier change the ranking under MAE and MSE?</span>](../EXPERIMENTS/two-lines.md)

[**Gradient descent** <span>When do iterates converge, oscillate or diverge?</span>](../MACHINE_LEARNING/descent.md)

[**Classification losses** <span>Why can correct predictions have nonzero gradients?</span>](../BASICS/09.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Batch gradients](../BASICS/09.md#practice)

</div>

</div>

</div>

<span id="02"></span>

<div id="part-2" class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b04" markdown>

![](../static/images/chapters/4.svg)

Evaluation and generalization

</div>

[**Confusion matrix** <span>Why can equal accuracy imply different costs?</span>](../MACHINE_LEARNING/index.md)

[**ROC, PR and calibration** <span>Which metrics are stable under a prevalence change?</span>](../BASICS/11.md)

[**Generalization** <span>How does regularization trade bias against variance?</span>](../BASICS/12.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Thresholds and cost](../BASICS/12.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b05" markdown>

![](../static/images/chapters/5.svg)

Classical supervised learning

</div>

[**KNN and SVM** <span>How do neighborhoods and margins set boundaries?</span>](../BASICS/13.md)

[**Trees** <span>Does greedy splitting give the best tree?</span>](../BASICS/14.md)

[**Ensembles** <span>How does averaging differ from fitting residuals?</span>](../BASICS/15.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Residual fitting](../BASICS/15.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b06" markdown>

![](../static/images/chapters/6.svg)

Unsupervised learning

</div>

[**K-means** <span>How does initialization affect clustering?</span>](../BASICS/16.md)

[**Mixtures and EM** <span>How do densities determine responsibilities and updates?</span>](../BASICS/17.md)

[**PCA and SVD** <span>How do variance and reconstruction error trade off?</span>](../BASICS/18.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Reduction and reconstruction](../BASICS/18.md#practice)

</div>

</div>

</div>

<span id="03"></span>

### Deep Learning { #part-3 }

The [deep learning guide](../ROUTES/dl.md) connects training, images and sequences, attention, prediction and generation.

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b07" markdown>

![](../static/images/chapters/7.svg)

Neural networks

</div>

[**Perceptrons and XOR** <span>Follow four points through a nonlinear hidden layer. Can a line separate them now?</span>](../BASICS/19.md)

[**Activations** <span>Use identical inputs to compare outputs, slopes and gradients.</span>](../DEEP_LEARNING/index.md)

[**Backpropagation** <span>Walk backward. Which local multiplier blocks the gradient?</span>](../DEEP_LEARNING/backprop.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Trace a rhythm score](../DEEP_LEARNING/backprop.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b08" markdown>

![](../static/images/chapters/8.svg)

Training and debugging

</div>

[**Training loops** <span>Skip a gradient reset. Which extra term survives?</span>](../BASICS/22.md)

[**Optimizers** <span>Compare SGD, momentum and AdamW in a narrow valley.</span>](../BASICS/23.md)

[**Training stability** <span>How does a shortcut change the paths a gradient can take?</span>](../BASICS/24.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · A brightness update](../BASICS/24.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b09" markdown>

![](../static/images/chapters/9.svg)

Images and sequences

</div>

[**Convolution** <span>Slide a kernel. Which input pixels affect one output point?</span>](../BASICS/25.md)

[**CNNs and residual blocks** <span>Change stride and pooling. Which details are lost?</span>](../BASICS/26.md)

[**Recurrent networks** <span>Move a cue to the beginning. How long does its effect remain?</span>](../BASICS/27.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Read two pixel frames](../BASICS/27.md#practice)

</div>

</div>

</div>

<span id="04"></span>

### Large Models { #part-4 }

The [large models guide](../ROUTES/lm.md) goes from generating a token to serving many requests.

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b10" markdown>

![](../static/images/chapters/10.svg)

Transformers and language models

</div>

[**Tokens and embeddings** <span>Retokenize a phrase. How do sequence length and positions change?</span>](../BASICS/28.md)

[**Causal attention** <span>Change only a future value. Should the current output change?</span>](../LLM/index.md)

[**Sampling** <span>Change temperature for fixed logits. What happens to rare tokens?</span>](../BASICS/30.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Predict the next word](../BASICS/30.md#practice)

</div>

</div>

</div>

### Embodied AI { #part-5 }

Follow a slipping cart in the [embodied AI guide](../ROUTES/embodied.md) to study planning, sensing and control.

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b11" markdown>

![](../static/images/chapters/11.svg)

Search and reinforcement learning

</div>

[**BFS and A\*** <span>Change the heuristic and compare visited cells in the same maze.</span>](../BASICS/31.md)

[**Values and returns** <span>Move the reward farther away. Does discounting change the chosen path?</span>](../BASICS/32.md)

[**Exploration** <span>Change exploration probability. When does a better route appear?</span>](../BASICS/33.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Treasure by the bridge](../BASICS/33.md#practice)

</div>

</div>

</div>

### From prediction to deployment { #part-6 }

Connect [prediction and evaluation](../ROUTES/ml.md#further-8) with [serving](../ROUTES/other.md#service) to check data, timing and outcomes.

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b12" markdown>

![](../static/images/chapters/12.svg)

Engineering and experimentation

</div>

[**Features in time** <span>How do event, availability and prediction times align?</span>](../BASICS/34.md)

[**Inference services** <span>Increase batch size. Do throughput and latency move together?</span>](../BASICS/35.md)

[**Online evaluation** <span>How do sample mix and randomization affect an experiment?</span>](../BASICS/36.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Stratification and standardization](../BASICS/36.md#practice)

</div>

</div>

</div>

## AI Infra · Training and serving { #infra }

Start with [one training trace](../INFRA/profile.md). Locate time, account for memory and communication, then ask if a speedup serves more requests on time. All hardware and workload figures are illustrative.

### One device and its inputs

<div class="atlas-worked" markdown>

[<b>Start</b> **Profiling and critical paths** <span>Why does a fourfold kernel speedup yield a modest gain?</span>](../INFRA/profile.md)

[<b>GPU</b> **GPU compute and bandwidth** <span>Is the GPU limited by compute or memory traffic?</span>](../INFRA/roofline.md)

[<b>Input</b> **Input pipelines** <span>Why can the GPU still wait after faster reads?</span>](../INFRA/prefetch.md)

</div>

### Distributed training and recovery

<div class="atlas-worked" markdown>

[<b>Sync</b> **Gradient synchronization** <span>How do four devices agree on one gradient?</span>](../INFRA/collective.md)

[<b>Memory</b> **Training memory and sharding** <span>How much memory does training a billion parameters take?</span>](../INFRA/sharding.md)

[<b>Scale</b> **Parallelism and pipeline bubbles** <span>Where does time go in a four-stage pipeline?</span>](../INFRA/pipelinepp.md)

[<b>Recover</b> **Checkpoints and recovery** <span>Do frequent checkpoints finish training sooner?</span>](../INFRA/recovery.md)

</div>

### Inference and service quality

<div class="atlas-worked" markdown>

[<b>Cache</b> **Paged KV memory** <span>Why can free cache space fail to admit a request?</span>](../INFRA/paging.md)

[<b>Schedule</b> **Prefill and decode scheduling** <span>Why can a long prompt stall a streaming response?</span>](../INFRA/prefilling.md)

[<b>Serve</b> **Service objectives and goodput** <span>Can higher throughput mean fewer on-time responses?</span>](../INFRA/goodput.md)

</div>

## Principles and derivations { #principles }

Predict what changes when one condition moves. Check the animation and the arithmetic. Then explain which assumption the conclusion depends on.

<div class="atlas-worked" markdown>

[<b>Reason</b> **Constraint satisfaction** <span>Can rules alone produce a schedule?</span>](../PRINCIPLES/constraints.md)

[<b>Estimate</b> **Likelihood and prediction** <span>How do likelihood, posterior mode and prediction differ?</span>](../PRINCIPLES/likelihood.md)

[<b>Decide</b> **Base rates and decisions** <span>How does prior shift affect precision?</span>](../PRINCIPLES/shift.md)

[<b>Test</b> **Paired model comparison** <span>How does discordance affect evidence at a fixed accuracy gap?</span>](../PRINCIPLES/compare.md)

[<b>Explain</b> **Feature importance** <span>Does zero permutation importance justify removal?</span>](../PRINCIPLES/reliance.md)

[<b>Infer</b> **Bayesian networks** <span>How does conditioning on an effect change independence?</span>](../PRINCIPLES/evidence.md)

[<b>Attend</b> **Three kinds of attention** <span>Who asks the question and which keys are visible?</span>](../PRINCIPLES/routing.md)

[<b>Reuse</b> **Transfer learning** <span>Can a new head recover a missing distinction?</span>](../PRINCIPLES/transfer.md)

[<b>Generate</b> **Generative adversarial networks** <span>Can fooling a fixed critic miss half the data?</span>](../PRINCIPLES/adversary.md)

[<b>Plan</b> **Game trees** <span>Will the opponent minimize your score or flip a coin?</span>](../PRINCIPLES/game.md)

</div>

## Worked examples { #examples }

<!-- easy-ai-pack -->

<div class="atlas-worked" markdown>

[<b>Prerequisite · Tensors and dot products</b> **Matrix multiplication** <span>Where is the feature axis contracted and how do gradients flow?</span>](../BASICS/matrices.md)

[<b>Prerequisite · Probability and cross-entropy</b> **Entropy and KL** <span>How much of cross-entropy comes from mismatch?</span>](../BASICS/information.md)

[<b>Prerequisite · Classification and calibration</b> **Probability calibration** <span>Why do bin boundaries affect calibration error?</span>](../BASICS/calibration.md)

[<b>Prerequisite · Losses and ensembles</b> **Second-order boosting** <span>How do gradient and curvature determine a split?</span>](../BASICS/boost.md)

[<b>Prerequisite · Data splits and neighbors</b> **Model selection** <span>What must be estimated within each fold?</span>](../BASICS/pipeline.md)

[<b>Prerequisite · Projection and PCA</b> **Singular values** <span>How do singular values set approximation error?</span>](../BASICS/svd.md)

[<b>Prerequisite · Activations and backpropagation</b> **Training XOR** <span>Two networks fit the corners. What do they predict in the middle?</span>](../BASICS/xor.md)

[<b>Prerequisite · Activations and backpropagation</b> **Weight initialization** <span>How can signals and gradients traverse a deep network?</span>](../DEEP_LEARNING/initialization.md)

[<b>Prerequisite · Derivatives and gradients</b> **Automatic differentiation** <span>One input takes two paths. Which gradient comes back?</span>](../BASICS/autodiff.md)

[<b>Prerequisite · Tensors and training stability</b> **Normalization axes** <span>Split a 3D tensor to see how the next frame can affect the first.</span>](../BASICS/norms.md)

[<b>Prerequisite · Network training</b> **Network diagnostics** <span>Why does a background swap break every prediction?</span>](../BASICS/fitnet.md)

[<b>Prerequisite · Attention and residuals</b> **Transformer blocks** <span>Why do two attention heads read different numbers from the same map?</span>](../DEEP_LEARNING/transformer.md)

[<b>Prerequisite · Convolution and pooling</b> **Classification and semantic segmentation** <span>How can a correct class and a perfect box still miss a pixel?</span>](../DEEP_LEARNING/readout.md)

[<b>Prerequisite · Classification and recurrence</b> **CTC alignment** <span>How do we sum over alignments with only sequence labels?</span>](../BASICS/ctc.md)

[<b>Prerequisite · Tokens and attention</b> **Tiny decoder** <span>Can we catch a model peeking at the answer by training just one weight?</span>](../BASICS/decoder.md)

[<b>Prerequisite · Values and policies</b> **Policy gradients** <span>Can a zero reward improve the next choice?</span>](../BASICS/policy.md)

[<b>Prerequisite · Splits and time features</b> **Time series forecasting** <span>Which observations can each forecast use?</span>](../BASICS/series.md)

</div>

## Classic algorithms in motion { #algorithm-tour }

**Follow the same points.** Move the [logistic cutoff](09.md#algorithm-09), compare [KNN and SVM boundaries](13.md#algorithm-13), then see [a tree partition the plane](14.md#algorithm-14) and [a forest vote](15.md#algorithm-15). Remove the labels and track [three K-means centers](16.md#algorithm-16).

**Change the prediction task.** Watch [linear regression find a slope](../EXPERIMENTS/two-lines.md#algorithm-07) or see [naive Bayes fooled by copies](05.md#algorithm-05).

## Reading the animations

**Predict, then compare.** Move one slider and watch which quantities change. Switch between A and B to compare [the cost of errors at equal accuracy](../MACHINE_LEARNING/index.md#figure-classification) or see how many bits it costs to [halve a probability](information.md#figure-information-surprise).

**Control playback.** Choose Reset to return to the example in the text. Step through a calculation, slow it down or enlarge the view. With autoplay off, you can still play individual diagrams. Reduced motion starts them paused.

**Save a frame.** The link icon copies a bookmark with the current settings. Try [a gradient step that goes too far](06.md?lab=b06a&x=0&mode=2#figure-b06a) or [a flow that reverses order](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve).

**Read the notation.** $x_i$ means item $i$ and $\sum$ means sum. With a prediction $\hat{y}=6$ and observation $y=5$, the difference $\hat{y}-y=1$ tells us we overestimated by one page.

**Check your reasoning.** In [the first prediction](first-model.md#read-output), why do two 4.5s lead to 2.25? Download the Python example, run the command shown and use Compare to locate differences. Try another dataset in the chapter exercises.

## Follow a question { #paths }

<div class="atlas-routes" markdown>

**Why can a weight stay still while a model keeps making mistakes?**<br>
[Compare losses](../EXPERIMENTS/two-lines.md) → [Find a downhill step](../MACHINE_LEARNING/descent.md) → [Check the slope](../DEEP_LEARNING/index.md) → [Trace a gradient](../DEEP_LEARNING/backprop.md) → [Compare eight activations](../TOPICS/activations.md)

**How can choosing one token at a time produce a sentence?**<br>
[Compare vectors](../FOUNDATIONS/index.md) → [Represent text](../BASICS/28.md) → [Limit what a token sees](../LLM/index.md) → [Sample the next token](../BASICS/30.md) → [Train one weight](../BASICS/decoder.md)

**Can a photo search be 98% accurate and still miss every cat?**<br>
[Count conditional outcomes](../BASICS/05.md) → [Separate the errors](../MACHINE_LEARNING/index.md) → [Change the proportion of cats](../BASICS/11.md)

</div>

## From first principles to papers { #bridges }

Pick a question to open its animation. Use the links below each question to review the basics, follow a derivation or test a specific claim.

### Learning and generation { #bridge-learn }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/prediction.svg)

[**How do residuals, MSE and test risk relate?**](../BASICS/first-model.md#intuition)

[Define the task](../BASICS/01.md) → [Find the optimum](../BASICS/first-model.md#derive) → [Retest on new data](../BASICS/first-model.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/lora.svg)

[**Which directions can a small update learn?**](../TOPICS/lora.md#intuition)

[Matrix rank](../BASICS/18.md) → [Derive one step](../TOPICS/lora.md#derive) → [Compare ranks](../TOPICS/lora.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/diffusion.svg)

[**How can noise turn into two distinct peaks?**](../TOPICS/diffusion.md#intuition)

[Separate two groups](../BASICS/17.md) → [Reverse a step](../TOPICS/diffusion.md#derive) → [Vary reverse variance](../TOPICS/diffusion.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/dpo.svg)

[**Will the model write the preferred answer more often?**](../TOPICS/dpo.md#intuition)

[Sampling](../BASICS/30.md) → [Compare odds](../TOPICS/dpo.md#derive) → [Check Cal-DPO](../TOPICS/dpo.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/vae.svg)

[**Why does adding a little noise to an autoencoder let it generate new samples?**](../TOPICS/vae.md#intuition)

[Compress and restore](../BASICS/18.md) → [Derive the optimum](../TOPICS/vae.md#derive) → [Generative models today](../TOPICS/vae.md#research)

</div>

</div>

### Features and representations { #bridge-represent }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/activations.svg)

[**Both give 50% zeros. What changes?**](../TOPICS/activations.md#intuition)

[Read a slope](../DEEP_LEARNING/index.md) → [Derive gate gradients](../TOPICS/activations.md#derive) → [Test sparsity](../TOPICS/activations.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/vision.svg)

[**Which features survive a permutation of image patches?**](../TOPICS/vision.md#intuition)

[Pooling](../BASICS/26.md) → [Add positions](../TOPICS/vision.md#derive) → [Check the ViT ablation](../TOPICS/vision.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/clip.svg)

[**Can one picture have two correct captions?**](../TOPICS/clip.md#intuition)

[Cross-entropy](../BASICS/09.md) → [Match both ways](../TOPICS/clip.md#derive) → [Check negatives](../TOPICS/clip.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/graph.svg)

[**Can messages reveal the size of a cycle?**](../TOPICS/graph.md#intuition)

[Matrix products](../BASICS/matrices.md) → [Pass messages](../TOPICS/graph.md#derive) → [Encode returns](../TOPICS/graph.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/detection.svg)

[**Do overlapping boxes refer to the same object?**](../TOPICS/detection.md#intuition)

[Convolution finds edges](../BASICS/26.md) → [Compute IoU and AP](../TOPICS/detection.md#derive) → [Can we skip NMS?](../TOPICS/detection.md#research)

</div>

</div>

### Evidence and causality { #bridge-evidence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/conformal.svg)

[**How do residual ranks determine interval coverage?**](../TOPICS/conformal.md#intuition)

[Count outcomes](../BASICS/05.md) → [Rank errors](../TOPICS/conformal.md#derive) → [Test for shifts](../TOPICS/conformal.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/rag.svg)

[**Right sources, wrong answer. Why?**](../TOPICS/rag.md#intuition)

[Precision and recall](../BASICS/11.md) → [Trace claims](../TOPICS/rag.md#derive) → [Read the RAG paper](../TOPICS/rag.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/passk.svg)

[**Why can one more candidate hurt?**](../TOPICS/passk.md#intuition)

[Sampling](../BASICS/30.md) → [Count subsets](../TOPICS/passk.md#derive) → [Test a verifier](../TOPICS/passk.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/causal.svg)

[**When does standardization identify a causal effect?**](../TOPICS/causal.md#intuition)

[Compare groups](../BASICS/36.md) → [Match weights](../TOPICS/causal.md#derive) → [Bound effects](../TOPICS/causal.md#research)

</div>

</div>

### Efficient computation { #bridge-compute }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/attention.svg)

[**Can we compute attention in blocks?**](../TOPICS/attention.md#intuition)

[Compute a row](../LLM/index.md) → [Merge blocks](../TOPICS/attention.md#derive) → [Check memory I/O](../TOPICS/attention.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/kvcache.svg)

[**What can the next decoding step reuse?**](../TOPICS/kvcache.md#intuition)

[Tiny decoder](../BASICS/decoder.md) → [Size a cache](../TOPICS/kvcache.md#derive) → [Test shared keys](../TOPICS/kvcache.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/quantization.svg)

[**Which errors grow when we use fewer bits?**](../TOPICS/quantization.md#intuition)

[Dot products](../FOUNDATIONS/index.md) → [Split output error](../TOPICS/quantization.md#derive) → [Check scaling](../TOPICS/quantization.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/moe.svg)

[**Six slots. Why can’t six tokens fit?**](../TOPICS/moe.md#intuition)

[Combine predictions](../BASICS/15.md) → [Trace routing](../TOPICS/moe.md#derive) → [Test routing bias](../TOPICS/moe.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/precision.svg)

[**Why does a gradient become 0 when stored as FP16?**](../TOPICS/precision.md#intuition)

[Signals and gradients](../BASICS/24.md) → [Derive range and scaling](../TOPICS/precision.md#derive) → [The full recipe](../TOPICS/precision.md#research)

</div>

</div>

### Modeling and applications { #bridge-use }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/flow.svg)

[**Why do straight training lines produce curved paths?**](../TOPICS/flow.md#intuition)

[Derivatives](../BASICS/06.md) → [Derive the field](../TOPICS/flow.md#derive) → [Check the exact solution](../TOPICS/flow.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/physics.svg)

[**Why can a spring hit every marked position and still move incorrectly?**](../TOPICS/physics.md#intuition)

[Automatic differentiation](../BASICS/autodiff.md) → [Derive the loss](../TOPICS/physics.md#derive) → [Shift the test grid](../TOPICS/physics.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/ranking.svg)

[**How do retrieval, ranking and reranking constrain quality?**](../TOPICS/ranking.md#intuition)

[Ranking and recall](../BASICS/11.md) → [Discount by rank](../TOPICS/ranking.md#derive) → [Rerank the top five](../TOPICS/ranking.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/agents.svg)

[**Both say “48 pages left.” Which answer has evidence?**](../TOPICS/agents.md#intuition)

[Text generation](../BASICS/30.md) → [Work out retry costs](../TOPICS/agents.md#derive) → [Audit the trace](../TOPICS/agents.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/kalman.svg)

[**The wheels slip and the sensor is noisy. How does the cart know where it is?**](../TOPICS/kalman.md#intuition)

[Closed-loop control](../ROUTES/embodied.md) → [Derive the gain](../TOPICS/kalman.md#derive) → [Scale up to robots](../TOPICS/kalman.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/pid.svg)

[**Why does a cart overshoot its goal and swing back?**](../TOPICS/pid.md#intuition)

[Closed-loop control](../ROUTES/embodied.md) → [Derive error and damping](../TOPICS/pid.md#derive) → [Where it sits in a robot](../TOPICS/pid.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/imitation.svg)

[**The model copied an expert driver. Why does one pothole send it off the road?**](../TOPICS/imitation.md#intuition)

[Policy gradients](../BASICS/policy.md) → [Bound the error](../TOPICS/imitation.md#derive) → [How robots learn today](../TOPICS/imitation.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/anomaly.svg)

[**Why can individually typical features be jointly anomalous?**](../TOPICS/anomaly.md#intuition)

[PCA and variance](../BASICS/18.md) → [Derive distance and threshold](../TOPICS/anomaly.md#derive) → [High dimensions and time series](../TOPICS/anomaly.md#research)

</div>

</div>

### Long sequences and generation { #bridge-sequence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/rope.svg)

[**Why can two tokens move together without changing their attention score?**](../TOPICS/rope.md#intuition)

[Tokens and positions](../BASICS/28.md) → [Derive the relative angle](../TOPICS/rope.md#derive) → [Check effective length](../TOPICS/rope.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/ssm.svg)

[**A missing beat or a real zero — does memory change?**](../TOPICS/ssm.md#intuition)

[Recurrent networks](../BASICS/27.md) → [Expand the weights](../TOPICS/ssm.md#derive) → [Check the parallel scan](../TOPICS/ssm.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/constrained.svg)

[**Why so many cat cards when every card is valid?**](../TOPICS/constrained.md#intuition)

[Tokenization](../BASICS/28.md) → [Trace token boundaries](../TOPICS/constrained.md#derive) → [Compare card probabilities](../TOPICS/constrained.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/speculative.svg)

[**Can a wrong draft still give the target distribution?**](../TOPICS/speculative.md#intuition)

[Language modeling](../BASICS/30.md) → [Derive the correction](../TOPICS/speculative.md#derive) → [Estimate the speedup](../TOPICS/speculative.md#research)

</div>

</div>

### How models learn { #bridge-learning }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](../static/images/topics/acquire.svg)

[**Does maximum uncertainty maximize query value?**](../TOPICS/acquire.md#intuition)

[Entropy](../BASICS/information.md) → [Count the errors left](../TOPICS/acquire.md#derive) → [Correct selection bias](../TOPICS/acquire.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/selfsupervised.svg)

[**If two views match perfectly, has the model learned anything?**](../TOPICS/selfsupervised.md#intuition)

[Principal components](../BASICS/18.md) → [Prevent collapse](../TOPICS/selfsupervised.md#derive) → [Test redundancy](../TOPICS/selfsupervised.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/descent2.svg)

[**Why can test error fall beyond interpolation?**](../TOPICS/descent2.md#intuition)

[Low-rank approximation](../BASICS/svd.md) → [Find the minimum norm](../TOPICS/descent2.md#derive) → [Change the test range](../TOPICS/descent2.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/scaling.svg)

[**Does a bigger model win on a fixed training budget?**](../TOPICS/scaling.md#intuition)

[Tiny decoder](../BASICS/decoder.md) → [Allocate training compute](../TOPICS/scaling.md#derive) → [Count inference costs](../TOPICS/scaling.md#research)

</div>

<div class="atlas-bridge" markdown>

![](../static/images/topics/augmentation.svg)

[**Why do extra rotated samples sometimes help and sometimes hurt?**](../TOPICS/augmentation.md#intuition)

[Regularization and overfitting](../BASICS/12.md) → [Count wrong labels](../TOPICS/augmentation.md#derive) → [Transfer and self-supervision](../TOPICS/augmentation.md#research)

</div>

</div>

[Back to the map ↑](../index.md#map)　[Explore by question →](../TOPICS/index.md)
