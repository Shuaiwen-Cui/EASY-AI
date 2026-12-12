---
hide:
  - navigation
  - toc
  - footer
title: EASY-AI · A visual guide to artificial intelligence
---

<div class="atlas-hero" markdown>
<div class="atlas-lead" markdown>

<span class="atlas-kicker">A visual guide to AI</span>

# How does AI<br>learn from data?

Each white dot is a reading session. At two pages per minute, the model predicts ten pages in five minutes. The reader actually finished eleven.

**Drag the slider** to shrink the orange gaps. Which reading speed gives the best predictions across all five sessions?

[Predict session six :material-arrow-right:](BASICS/first-model.md){ .atlas-primary }
[Learning map :material-arrow-down:](#map){ .atlas-secondary }

</div>
<div class="atlas-plot" data-reading>
<p>The observations are (1, 2), (2, 5), (3, 5), (4, 7) and (5, 11). At two pages per minute the mean squared error reaches its minimum of 0.8.</p>
</div>
</div>

<div class="atlas-key" markdown>

**Why stop at two pages per minute?** The predictions are 2, 4, 6, 8 and 10 pages. The five gaps are 0, 1, 1, 1 and 1. Square them and take the average to get **0.8**. A steeper line closes the last gap but increases the overall error. [See the calculation →](MACHINE_LEARNING/descent.md#reading)

</div>

## Learning map { #map }

<div class="atlas-jumps" markdown>

[01　Data and math](#part-1)
[02　Evaluating models](#part-2)
[03　Neural networks](#part-3)
[04　Language and decisions](#part-4)
[Follow a question](#paths)
[Deep dives →](TOPICS/index.md)

</div>

[Predict a sixth reading session](BASICS/first-model.md) or [derive the best prediction](BASICS/first-model.md#derive). Ready for papers? Try [prediction intervals](TOPICS/conformal.md), [LoRA](TOPICS/lora.md) or [blockwise attention](TOPICS/attention.md). Below are the **36 foundation lessons in 12 chapters**.

### 01　From examples to predictions { #part-1 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b01" markdown>

![](static/images/chapters/1.svg)

**B01** Data and tasks

</div>

[<b>01</b> **Problem definition** <span>Can the same rainfall data predict a number, a category or a decision?</span>](BASICS/01.md)

[<b>02</b> **Tensors and broadcasting** <span>Slide offsets along the batch or feature axis. Which entries change together?</span>](BASICS/02.md)

[<b>03</b> **Splitting data** <span>Move a held-out point. Can it change standardized training values?</span>](BASICS/03.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b02" markdown>

![](static/images/chapters/2.svg)

**B02** Mathematical tools

</div>

[<b>04</b> **Vector projection** <span>Triple the length. Compare the dot product with the cosine.</span>](FOUNDATIONS/index.md)

[<b>05</b> **Bayes' rule** <span>If fewer photos contain cats, can we still trust the matches?</span>](BASICS/05.md)

[<b>06</b> **Derivatives** <span>Bring two points closer. When will a secant approach a tangent?</span>](BASICS/06.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b03" markdown>

![](static/images/chapters/3.svg)

**B03** Regression and optimization

</div>

[<b>07</b> **Regression losses** <span>Move one point. Can the two error metrics disagree?</span>](EXPERIMENTS/two-lines.md)

[<b>08</b> **Gradient descent** <span>Which steps cross the minimum and still converge?</span>](MACHINE_LEARNING/descent.md)

[<b>09</b> **Classification losses** <span>Shift all logits together. Do probabilities or cross-entropy change?</span>](BASICS/09.md)

</div>

</div>

### 02　Choosing and testing a model { #part-2 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b04" markdown>

![](static/images/chapters/4.svg)

**B04** Evaluation and generalization

</div>

[<b>10</b> **Confusion matrix** <span>Which missed cats reappear as the threshold falls?</span>](MACHINE_LEARNING/index.md)

[<b>11</b> **ROC, PR and calibration** <span>What happens to ROC and PR when fewer photos contain cats?</span>](BASICS/11.md)

[<b>12</b> **Generalization** <span>Resample the training set. How much do the fitted curves move?</span>](BASICS/12.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b05" markdown>

![](static/images/chapters/5.svg)

**B05** Classical supervised learning

</div>

[<b>13</b> **KNN and SVM** <span>Add a neighbor or move a support vector. Where does the boundary change?</span>](BASICS/13.md)

[<b>14</b> **Trees** <span>Slide the split. How much impurity disappears?</span>](BASICS/14.md)

[<b>15</b> **Ensembles** <span>Add one tree at a time. Compare voting with fitting negative gradients.</span>](BASICS/15.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b06" markdown>

![](static/images/chapters/6.svg)

**B06** Unsupervised learning

</div>

[<b>16</b> **K-means** <span>Change only the starting centers. Which groups switch?</span>](BASICS/16.md)

[<b>17</b> **Mixtures and EM** <span>Separate two distributions. How do assignment probabilities change?</span>](BASICS/17.md)

[<b>18</b> **PCA and SVD** <span>Rotate one axis. What happens to reconstruction error when projected variance peaks?</span>](BASICS/18.md)

</div>

</div>

### 03　How neural networks learn { #part-3 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b07" markdown>

![](static/images/chapters/7.svg)

**B07** Neural networks

</div>

[<b>19</b> **Perceptrons and XOR** <span>Follow four points through a nonlinear hidden layer. Can a line separate them now?</span>](BASICS/19.md)

[<b>20</b> **Activations** <span>Use identical inputs to compare outputs, slopes and gradients.</span>](DEEP_LEARNING/index.md)

[<b>21</b> **Backpropagation** <span>Walk backward. Which local multiplier blocks the gradient?</span>](DEEP_LEARNING/backprop.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b08" markdown>

![](static/images/chapters/8.svg)

**B08** Training and debugging

</div>

[<b>22</b> **Training loops** <span>Skip a gradient reset. Which extra term survives?</span>](BASICS/22.md)

[<b>23</b> **Optimizers** <span>Compare SGD, momentum and AdamW in a narrow valley.</span>](BASICS/23.md)

[<b>24</b> **Training stability** <span>How does a shortcut change the paths a gradient can take?</span>](BASICS/24.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b09" markdown>

![](static/images/chapters/9.svg)

**B09** Images and sequences

</div>

[<b>25</b> **Convolution** <span>Slide a kernel. Which input pixels affect one output point?</span>](BASICS/25.md)

[<b>26</b> **CNNs and residual blocks** <span>Change stride and pooling. Which details are lost?</span>](BASICS/26.md)

[<b>27</b> **Recurrent networks** <span>Move a cue to the beginning. How long does its effect remain?</span>](BASICS/27.md)

</div>

</div>

### 04　From language to decisions { #part-4 }

<div class="atlas-sequence" markdown>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b10" markdown>

![](static/images/chapters/10.svg)

**B10** Transformers and language models

</div>

[<b>28</b> **Tokens and embeddings** <span>Retokenize a phrase. How do sequence length and positions change?</span>](BASICS/28.md)

[<b>29</b> **Causal attention** <span>Change only a future value. Should the current output change?</span>](LLM/index.md)

[<b>30</b> **Sampling** <span>Change temperature for fixed logits. What happens to rare tokens?</span>](BASICS/30.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b11" markdown>

![](static/images/chapters/11.svg)

**B11** Search and reinforcement learning

</div>

[<b>31</b> **BFS and A\*** <span>Change the heuristic and compare visited cells in the same maze.</span>](BASICS/31.md)

[<b>32</b> **Values and returns** <span>Move the reward farther away. Does discounting change the chosen path?</span>](BASICS/32.md)

[<b>33</b> **Exploration** <span>Change exploration probability. When does a better route appear?</span>](BASICS/33.md)

</div>

<div class="atlas-chapter" markdown>

<div class="atlas-caption" id="b12" markdown>

![](static/images/chapters/12.svg)

**B12** Engineering and experimentation

</div>

[<b>34</b> **Features in time** <span>Turn the clock back. Was this value available at prediction time?</span>](BASICS/34.md)

[<b>35</b> **Inference services** <span>Increase batch size. Do throughput and latency move together?</span>](BASICS/35.md)

[<b>36</b> **Online evaluation** <span>Can you do better on both easy and hard questions and still score lower overall?</span>](BASICS/36.md)

</div>

</div>

## Follow a question { #paths }

<div class="atlas-routes" markdown>

**Why can a weight stay still while a model keeps making mistakes?**<br>
[Compare losses](EXPERIMENTS/two-lines.md) → [Find a downhill step](MACHINE_LEARNING/descent.md) → [Check the slope](DEEP_LEARNING/index.md) → [Trace a gradient](DEEP_LEARNING/backprop.md) → [Compare eight activations](TOPICS/activations.md)

**How can choosing one token at a time produce a sentence?**<br>
[Compare vectors](FOUNDATIONS/index.md) → [Represent text](BASICS/28.md) → [Limit what a token sees](LLM/index.md) → [Sample the next token](BASICS/30.md)

**Can a photo search be 98% accurate and still miss every cat?**<br>
[Count conditional outcomes](BASICS/05.md) → [Separate the errors](MACHINE_LEARNING/index.md) → [Change the proportion of cats](BASICS/11.md)

</div>

## Questions for further study

Find full tutorials in [Deep dives](TOPICS/index.md). For these open-ended questions, follow the chapter links to explore the underlying ideas.

<div class="atlas-future" markdown>

**Small language models**　[B08](#b08) · [B10](#b10)<br>
Follow a token across layers. Which cached states can be shared?

**Adaptation and alignment**　[B10](#b10) · [B11](#b11)<br>
Vary the update rank. Track parameter count and held-out error.

**Retrieval-augmented generation**　[B02](#b02) · [B04](#b04) · [B10](#b10)<br>
Follow evidence from a document chunk to a citation. Where can it disappear?

**Agents**　[B10](#b10) · [B12](#b12)<br>
Time out a tool call. How does the agent retry, reroute or stop?

**Vision and multimodality**　[B09](#b09) · [B10](#b10)<br>
Hide an image patch. Which text scores move most?

**Diffusion and flow matching**　[B02](#b02) · [B08](#b08)<br>
Fix initial noise and change the number of sampling steps.

**Recommendation and search**　[B04](#b04) · [B05](#b05) · [B12](#b12)<br>
Follow a candidate through retrieval, ranking and reranking.

**Embodied AI**　[B09](#b09) · [B11](#b11)<br>
Perturb a single observation. Does the error compound in a closed loop?

**ML systems**　[B08](#b08) · [B10](#b10) · [B12](#b12)<br>
Extend the context. Compare cache use, queueing and time to first token.

**Time series and anomaly detection**　[B01](#b01) · [B04](#b04) · [B09](#b09)<br>
How much can neighboring windows of daily reading data overlap?

**Edge AI and TinyML**　[B08](#b08) · [B12](#b12)<br>
Slide the quantization range to trade clipping against rounding error.

**Scientific ML**　[B02](#b02) · [B07](#b07) · [B09](#b09)<br>
Adjust the physics penalty and compare data error with physical residuals.

</div>
