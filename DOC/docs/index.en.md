---
hide:
  - navigation
  - toc
  - footer
title: Roadmap
---

<div class="atlas-hero" markdown>
<div class="atlas-lead" markdown>

<span class="atlas-kicker">EASY-AI · Roadmap</span>

# How does AI<br>learn from data?

Each white dot is a reading session. At two pages per minute, the model predicts ten pages in five minutes. The reader actually finished eleven.

**Drag the slider** to shrink the orange gaps. Which reading speed gives the best predictions across all five sessions?

[Predict session six :material-arrow-right:](BASICS/first-model.md){ .atlas-primary }
[Choose a path :material-arrow-down:](#map){ .atlas-secondary }

</div>
<div class="atlas-plot" data-reading>
<p>The observations are (1, 2), (2, 5), (3, 5), (4, 7) and (5, 11). At two pages per minute the mean squared error reaches its minimum of 0.8.</p>
</div>
</div>

<div class="atlas-key" markdown>

**Why stop at two pages per minute?** The predictions are 2, 4, 6, 8 and 10 pages. The five gaps are 0, 1, 1, 1 and 1. Square them and take the average to get **0.8**. A steeper line closes the last gap but increases the overall error. [See the calculation →](MACHINE_LEARNING/descent.md#reading)

</div>

## Choose a path { #map }

<div class="atlas-tracks" markdown>

[![](static/images/chapters/3.svg) **Machine Learning** <span>Data & prediction</span>](ROUTES/ml.md)

[![](static/images/chapters/7.svg) **Deep Learning** <span>Networks & generation</span>](ROUTES/dl.md)

[![](static/images/chapters/10.svg) **Large Models** <span>Tokens & inference</span>](ROUTES/lm.md)

[![](static/images/chapters/11.svg) **Embodied AI** <span>Planning & control</span>](ROUTES/embodied.md)

[![](static/images/chapters/12.svg) **Other** <span>Systems & applications</span>](ROUTES/other.md)

</div>

<div class="atlas-jumps" markdown>

[Eight algorithms in motion](BASICS/index.md#algorithm-tour)
[Twelve worked examples](#examples)
[Follow a question](#paths)
[From basics to papers](#bridges)
[Concept glossary](BASICS/terms.md)

</div>

New to AI? [Predict session six](BASICS/first-model.md). Curious about the math? [Derive the best prediction](BASICS/first-model.md#derive). Ready to dig deeper? [Follow a question to a paper](#bridges). For a sequential route, follow lessons 01–36 below.

<!-- easy-ai-finder -->

### Machine Learning { #part-1 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b01" markdown>

![](static/images/chapters/1.svg)

Data and tasks

</div>

[<b>01</b> **Problem definition** <span>Can the same rainfall data predict a number, a category or a decision?</span>](BASICS/01.md)

[<b>02</b> **Tensors and broadcasting** <span>Slide offsets along the batch or feature axis. Which entries change together?</span>](BASICS/02.md)

[<b>03</b> **Splitting data** <span>Move a held-out point. Can it change standardized training values?</span>](BASICS/03.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Center two columns](BASICS/03.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b02" markdown>

![](static/images/chapters/2.svg)

Mathematical tools

</div>

[<b>04</b> **Vector projection** <span>Triple the length. Compare the dot product with the cosine.</span>](FOUNDATIONS/index.md)

[<b>05</b> **Bayes' rule** <span>If fewer photos contain cats, can we still trust the matches?</span>](BASICS/05.md)

[<b>06</b> **Derivatives** <span>Bring two points closer. When will a secant approach a tangent?</span>](BASICS/06.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Weather and loss](BASICS/06.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b03" markdown>

![](static/images/chapters/3.svg)

Regression and optimization

</div>

[<b>07</b> **Regression losses** <span>Move one point. Can the two error metrics disagree?</span>](EXPERIMENTS/two-lines.md)

[<b>08</b> **Gradient descent** <span>Which steps cross the minimum and still converge?</span>](MACHINE_LEARNING/descent.md)

[<b>09</b> **Classification losses** <span>Shift all logits together. Do probabilities or cross-entropy change?</span>](BASICS/09.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Four cards, one step](BASICS/09.md#practice)

</div>

</div>

</div>

<div id="part-2" class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b04" markdown>

![](static/images/chapters/4.svg)

Evaluation and generalization

</div>

[<b>10</b> **Confusion matrix** <span>Which missed cats reappear as the threshold falls?</span>](MACHINE_LEARNING/index.md)

[<b>11</b> **ROC, PR and calibration** <span>What happens to ROC and PR when fewer photos contain cats?</span>](BASICS/11.md)

[<b>12</b> **Generalization** <span>Resample the training set. How much do the fitted curves move?</span>](BASICS/12.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Pick meteor photos](BASICS/12.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b05" markdown>

![](static/images/chapters/5.svg)

Classical supervised learning

</div>

[<b>13</b> **KNN and SVM** <span>Add a neighbor or move a support vector. Where does the boundary change?</span>](BASICS/13.md)

[<b>14</b> **Trees** <span>Slide the split. How much impurity disappears?</span>](BASICS/14.md)

[<b>15</b> **Ensembles** <span>Add one tree at a time. Compare voting with fitting negative gradients.</span>](BASICS/15.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · A second tree for seedlings](BASICS/15.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b06" markdown>

![](static/images/chapters/6.svg)

Unsupervised learning

</div>

[<b>16</b> **K-means** <span>Change only the starting centers. Which groups switch?</span>](BASICS/16.md)

[<b>17</b> **Mixtures and EM** <span>Separate two distributions. How do assignment probabilities change?</span>](BASICS/17.md)

[<b>18</b> **PCA and SVD** <span>Rotate one axis. What happens to reconstruction error when projected variance peaks?</span>](BASICS/18.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Compress a park map](BASICS/18.md#practice)

</div>

</div>

</div>

### Deep Learning { #part-3 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b07" markdown>

![](static/images/chapters/7.svg)

Neural networks

</div>

[<b>19</b> **Perceptrons and XOR** <span>Follow four points through a nonlinear hidden layer. Can a line separate them now?</span>](BASICS/19.md)

[<b>20</b> **Activations** <span>Use identical inputs to compare outputs, slopes and gradients.</span>](DEEP_LEARNING/index.md)

[<b>21</b> **Backpropagation** <span>Walk backward. Which local multiplier blocks the gradient?</span>](DEEP_LEARNING/backprop.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Trace a rhythm score](DEEP_LEARNING/backprop.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b08" markdown>

![](static/images/chapters/8.svg)

Training and debugging

</div>

[<b>22</b> **Training loops** <span>Skip a gradient reset. Which extra term survives?</span>](BASICS/22.md)

[<b>23</b> **Optimizers** <span>Compare SGD, momentum and AdamW in a narrow valley.</span>](BASICS/23.md)

[<b>24</b> **Training stability** <span>How does a shortcut change the paths a gradient can take?</span>](BASICS/24.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · A brightness update](BASICS/24.md#practice)

</div>

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b09" markdown>

![](static/images/chapters/9.svg)

Images and sequences

</div>

[<b>25</b> **Convolution** <span>Slide a kernel. Which input pixels affect one output point?</span>](BASICS/25.md)

[<b>26</b> **CNNs and residual blocks** <span>Change stride and pooling. Which details are lost?</span>](BASICS/26.md)

[<b>27</b> **Recurrent networks** <span>Move a cue to the beginning. How long does its effect remain?</span>](BASICS/27.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Read two pixel frames](BASICS/27.md#practice)

</div>

</div>

</div>

### Large Models { #part-4 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b10" markdown>

![](static/images/chapters/10.svg)

Transformers and language models

</div>

[<b>28</b> **Tokens and embeddings** <span>Retokenize a phrase. How do sequence length and positions change?</span>](BASICS/28.md)

[<b>29</b> **Causal attention** <span>Change only a future value. Should the current output change?</span>](LLM/index.md)

[<b>30</b> **Sampling** <span>Change temperature for fixed logits. What happens to rare tokens?</span>](BASICS/30.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Predict the next word](BASICS/30.md#practice)

</div>

</div>

</div>

### Embodied AI { #part-5 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b11" markdown>

![](static/images/chapters/11.svg)

Search and reinforcement learning

</div>

[<b>31</b> **BFS and A\*** <span>Change the heuristic and compare visited cells in the same maze.</span>](BASICS/31.md)

[<b>32</b> **Values and returns** <span>Move the reward farther away. Does discounting change the chosen path?</span>](BASICS/32.md)

[<b>33</b> **Exploration** <span>Change exploration probability. When does a better route appear?</span>](BASICS/33.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Treasure by the bridge](BASICS/33.md#practice)

</div>

</div>

</div>

### Other { #part-6 }

<div class="atlas-sequence atlas-single" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b12" markdown>

![](static/images/chapters/12.svg)

Engineering and experimentation

</div>

[<b>34</b> **Features in time** <span>Turn the clock back. Was this value available at prediction time?</span>](BASICS/34.md)

[<b>35</b> **Inference services** <span>Increase batch size. Do throughput and latency move together?</span>](BASICS/35.md)

[<b>36</b> **Online evaluation** <span>Can you do better on both easy and hard questions and still score lower overall?</span>](BASICS/36.md)

<div class="atlas-challenge" markdown>

[:material-pencil-outline: Practice · Compare two filters](BASICS/36.md#practice)

</div>

</div>

</div>

## Twelve worked examples { #examples }

<!-- easy-ai-pack -->

<div class="atlas-worked" markdown>

[<b>After 02 and 04</b> **Matrix multiplication** <span>Edit one game score. Which outputs change?</span>](BASICS/matrices.md)

[<b>After 05 and 09</b> **Entropy and KL** <span>What does a wrong distribution cost, even if the top choice is right?</span>](BASICS/information.md)

[<b>After 09 and 11</b> **Probability calibration** <span>Does 80% confidence require eight correct answers in every ten?</span>](BASICS/calibration.md)

[<b>After 09 and 15</b> **Second-order boosting** <span>Three seeds sprout and three do not. Why isolate only the last seed?</span>](BASICS/boost.md)

[<b>After 04 and 18</b> **Singular values** <span>Stretch a circle into an ellipse. Which direction would you keep?</span>](BASICS/svd.md)

[<b>After 19–21</b> **Training XOR** <span>Two networks fit the corners. What do they predict in the middle?</span>](BASICS/xor.md)

[<b>After 06 and 21–22</b> **Automatic differentiation** <span>One input takes two paths. Which gradient comes back?</span>](BASICS/autodiff.md)

[<b>After 02 and 24</b> **Normalization axes** <span>Can the next frame change the output for the first one?</span>](BASICS/norms.md)

[<b>After 09 and 27</b> **CTC alignment** <span>Two drumbeats, three frames. Where do the labels go?</span>](BASICS/ctc.md)

[<b>After 28–30</b> **Tiny decoder** <span>Can we catch a model peeking at the answer by training just one weight?</span>](BASICS/decoder.md)

[<b>After 32–33</b> **Policy gradients** <span>Can a zero reward improve the next choice?</span>](BASICS/policy.md)

[<b>After 03 and 34</b> **Time series forecasting** <span>Is forecasting a week tonight the same as predicting tomorrow every day?</span>](BASICS/series.md)

</div>

## Follow a question { #paths }

<div class="atlas-routes" markdown>

**Why can a weight stay still while a model keeps making mistakes?**<br>
[Compare losses](EXPERIMENTS/two-lines.md) → [Find a downhill step](MACHINE_LEARNING/descent.md) → [Check the slope](DEEP_LEARNING/index.md) → [Trace a gradient](DEEP_LEARNING/backprop.md) → [Compare eight activations](TOPICS/activations.md)

**How can choosing one token at a time produce a sentence?**<br>
[Compare vectors](FOUNDATIONS/index.md) → [Represent text](BASICS/28.md) → [Limit what a token sees](LLM/index.md) → [Sample the next token](BASICS/30.md) → [Train one weight](BASICS/decoder.md)

**Can a photo search be 98% accurate and still miss every cat?**<br>
[Count conditional outcomes](BASICS/05.md) → [Separate the errors](MACHINE_LEARNING/index.md) → [Change the proportion of cats](BASICS/11.md)

</div>

## From first principles to papers { #bridges }

Pick a question to open its animation. Use the links below each question to review the basics, follow a derivation or test a specific claim.

### Learning and generation { #bridge-learn }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/prediction.svg)

[**Why can a perfect fit miss the next point?**](BASICS/first-model.md#intuition)

[Define the task](BASICS/01.md) → [Find the optimum](BASICS/first-model.md#derive) → [Retest on new data](BASICS/first-model.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/lora.svg)

[**Which directions can a small update learn?**](TOPICS/lora.md#intuition)

[Matrix rank](BASICS/18.md) → [Derive one step](TOPICS/lora.md#derive) → [Compare ranks](TOPICS/lora.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/diffusion.svg)

[**How can noise turn into two distinct peaks?**](TOPICS/diffusion.md#intuition)

[Separate two groups](BASICS/17.md) → [Reverse a step](TOPICS/diffusion.md#derive) → [Vary reverse variance](TOPICS/diffusion.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/dpo.svg)

[**Will the model write the preferred answer more often?**](TOPICS/dpo.md#intuition)

[Sampling](BASICS/30.md) → [Compare odds](TOPICS/dpo.md#derive) → [Check Cal-DPO](TOPICS/dpo.md#research)

</div>

</div>

### Features and representations { #bridge-represent }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/activations.svg)

[**Both give 50% zeros. What changes?**](TOPICS/activations.md#intuition)

[Read a slope](DEEP_LEARNING/index.md) → [Derive gate gradients](TOPICS/activations.md#derive) → [Test sparsity](TOPICS/activations.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/vision.svg)

[**Can a model detect a rearranged house?**](TOPICS/vision.md#intuition)

[Pooling](BASICS/26.md) → [Add positions](TOPICS/vision.md#derive) → [Check the ViT ablation](TOPICS/vision.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/clip.svg)

[**Can one picture have two correct captions?**](TOPICS/clip.md#intuition)

[Cross-entropy](BASICS/09.md) → [Match both ways](TOPICS/clip.md#derive) → [Check negatives](TOPICS/clip.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/graph.svg)

[**Can messages reveal the size of a cycle?**](TOPICS/graph.md#intuition)

[Matrix products](BASICS/matrices.md) → [Pass messages](TOPICS/graph.md#derive) → [Encode returns](TOPICS/graph.md#research)

</div>

</div>

### Evidence and causality { #bridge-evidence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/conformal.svg)

[**Can we put a range around a prediction?**](TOPICS/conformal.md#intuition)

[Count outcomes](BASICS/05.md) → [Rank errors](TOPICS/conformal.md#derive) → [Test for shifts](TOPICS/conformal.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/rag.svg)

[**Right sources, wrong answer. Why?**](TOPICS/rag.md#intuition)

[Precision and recall](BASICS/11.md) → [Trace claims](TOPICS/rag.md#derive) → [Read the RAG paper](TOPICS/rag.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/passk.svg)

[**Why can one more candidate hurt?**](TOPICS/passk.md#intuition)

[Sampling](BASICS/30.md) → [Count subsets](TOPICS/passk.md#derive) → [Test a verifier](TOPICS/passk.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/causal.svg)

[**Can both groups improve while the total drops?**](TOPICS/causal.md#intuition)

[Compare groups](BASICS/36.md) → [Match weights](TOPICS/causal.md#derive) → [Bound effects](TOPICS/causal.md#research)

</div>

</div>

### Efficient computation { #bridge-compute }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/attention.svg)

[**Can we compute attention in blocks?**](TOPICS/attention.md#intuition)

[Compute a row](LLM/index.md) → [Merge blocks](TOPICS/attention.md#derive) → [Check memory I/O](TOPICS/attention.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/kvcache.svg)

[**What can the next decoding step reuse?**](TOPICS/kvcache.md#intuition)

[Tiny decoder](BASICS/decoder.md) → [Size a cache](TOPICS/kvcache.md#derive) → [Test shared keys](TOPICS/kvcache.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/quantization.svg)

[**Which errors grow when we use fewer bits?**](TOPICS/quantization.md#intuition)

[Dot products](FOUNDATIONS/index.md) → [Split output error](TOPICS/quantization.md#derive) → [Check scaling](TOPICS/quantization.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/moe.svg)

[**Six slots. Why can’t six tokens fit?**](TOPICS/moe.md#intuition)

[Combine predictions](BASICS/15.md) → [Trace routing](TOPICS/moe.md#derive) → [Test routing bias](TOPICS/moe.md#research)

</div>

</div>

### Modeling and applications { #bridge-use }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/flow.svg)

[**Why do straight training lines produce curved paths?**](TOPICS/flow.md#intuition)

[Derivatives](BASICS/06.md) → [Derive the field](TOPICS/flow.md#derive) → [Check the exact solution](TOPICS/flow.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/physics.svg)

[**Why can a spring hit every marked position and still move incorrectly?**](TOPICS/physics.md#intuition)

[Automatic differentiation](BASICS/autodiff.md) → [Derive the loss](TOPICS/physics.md#derive) → [Shift the test grid](TOPICS/physics.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/ranking.svg)

[**Why didn’t the book you wanted most make the list?**](TOPICS/ranking.md#intuition)

[Ranking and recall](BASICS/11.md) → [Discount by rank](TOPICS/ranking.md#derive) → [Rerank the top five](TOPICS/ranking.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/agents.svg)

[**Both say “48 pages left.” Which answer has evidence?**](TOPICS/agents.md#intuition)

[Text generation](BASICS/30.md) → [Work out retry costs](TOPICS/agents.md#derive) → [Audit the trace](TOPICS/agents.md#research)

</div>

</div>

### Long sequences and generation { #bridge-sequence }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/rope.svg)

[**Why can two tokens move together without changing their attention score?**](TOPICS/rope.md#intuition)

[Tokens and positions](BASICS/28.md) → [Derive the relative angle](TOPICS/rope.md#derive) → [Check effective length](TOPICS/rope.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/ssm.svg)

[**A missing beat or a real zero — does memory change?**](TOPICS/ssm.md#intuition)

[Recurrent networks](BASICS/27.md) → [Expand the weights](TOPICS/ssm.md#derive) → [Check the parallel scan](TOPICS/ssm.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/constrained.svg)

[**Why so many cat cards when every card is valid?**](TOPICS/constrained.md#intuition)

[Tokenization](BASICS/28.md) → [Trace token boundaries](TOPICS/constrained.md#derive) → [Compare card probabilities](TOPICS/constrained.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/speculative.svg)

[**Can a wrong draft still give the target distribution?**](TOPICS/speculative.md#intuition)

[Language modeling](BASICS/30.md) → [Derive the correction](TOPICS/speculative.md#derive) → [Estimate the speedup](TOPICS/speculative.md#research)

</div>

</div>

### How models learn { #bridge-learning }

<div class="atlas-bridges" markdown>

<div class="atlas-bridge" markdown>

![](static/images/topics/acquire.svg)

[**With one test, should you pick the most uncertain setting?**](TOPICS/acquire.md#intuition)

[Entropy](BASICS/information.md) → [Count the errors left](TOPICS/acquire.md#derive) → [Correct selection bias](TOPICS/acquire.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/selfsupervised.svg)

[**If two views match perfectly, has the model learned anything?**](TOPICS/selfsupervised.md#intuition)

[Principal components](BASICS/18.md) → [Prevent collapse](TOPICS/selfsupervised.md#derive) → [Test redundancy](TOPICS/selfsupervised.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/descent2.svg)

[**What happens if we add parameters after a perfect fit?**](TOPICS/descent2.md#intuition)

[Low-rank approximation](BASICS/svd.md) → [Find the minimum norm](TOPICS/descent2.md#derive) → [Change the test range](TOPICS/descent2.md#research)

</div>

<div class="atlas-bridge" markdown>

![](static/images/topics/scaling.svg)

[**Does a bigger model win on a fixed training budget?**](TOPICS/scaling.md#intuition)

[Tiny decoder](BASICS/decoder.md) → [Allocate training compute](TOPICS/scaling.md#derive) → [Count inference costs](TOPICS/scaling.md#research)

</div>

</div>

[Back to the map ↑](#map)　[Explore by question →](TOPICS/index.md)
