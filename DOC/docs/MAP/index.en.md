# Learning map

All **36 lessons in 12 chapters** of [Foundations](../BASICS/index.md) include an animated lab, Python check and interview exercise. The **12 special topics** are a roadmap with a working time-series example.

## Choose a question

Follow a path to study. For interview practice, hide the animation and answer the question in one minute.

<div class="ai-paths" markdown>

**Training** · Why can a weight stay fixed when loss is high?<br>
[Loss](../EXPERIMENTS/two-lines.md) → [Descent](../MACHINE_LEARNING/descent.md) → [Activations](../DEEP_LEARNING/index.md) → [Backpropagation](../DEEP_LEARNING/backprop.md)

**Language models** · How can we test whether the model sees the future?<br>
[Projection](../FOUNDATIONS/index.md) → [Causal attention](../LLM/index.md)

**Industrial AI** · What risks can 98% accuracy hide in a vibration detector?<br>
[Thresholds](../MACHINE_LEARNING/index.md) → [Overlapping windows](../EXPERIMENTS/windows.md)

</div>

## Foundations

Open a chapter. Predict what will change in the diagram and what should stay fixed.

???+ example "B01　Data and tasks"

    - **01 · [Problem definition](../BASICS/01.md)**　Keep the signal, switch between a number, a class and an action. How do the labels change?
    - **02 · [Tensors and broadcasting](../BASICS/02.md)**　Slide offsets along the batch or feature axis. Which entries change together?
    - **03 · [Splitting data](../BASICS/03.md)**　Move a held-out point. Can it change standardized training values?

??? example "B02　Mathematical tools"

    - **04 · [Vector projection](../FOUNDATIONS/index.md)**　Triple the length. Compare the dot product with the cosine.
    - **05 · [Bayes' rule](../BASICS/05.md)**　Shrink the share of anomalies while holding detection rates fixed. How credible is an alert?
    - **06 · [Derivatives](../BASICS/06.md)**　Bring two points closer. When will a secant approach a tangent?

??? example "B03　Regression and optimization"

    - **07 · [Regression losses](../EXPERIMENTS/two-lines.md)**　Move one point. Can the two error metrics disagree?
    - **08 · [Gradient descent](../MACHINE_LEARNING/descent.md)**　Which steps cross the minimum and still converge?
    - **09 · [Classification losses](../BASICS/09.md)**　Shift all logits together. Do probabilities or cross-entropy change?

??? example "B04　Evaluation and generalization"

    - **10 · [Confusion matrix](../MACHINE_LEARNING/index.md)**　Lower the cutoff. Which misses become hits?
    - **11 · [ROC, PR and calibration](../BASICS/11.md)**　When prevalence changes, do ROC and PR move together?
    - **12 · [Generalization](../BASICS/12.md)**　Resample the training set. How much do the fitted curves move?

??? example "B05　Classical supervised learning"

    - **13 · [KNN and SVM](../BASICS/13.md)**　Add a neighbor or move a support vector. Where does the boundary change?
    - **14 · [Trees](../BASICS/14.md)**　Slide the split. How much impurity disappears?
    - **15 · [Ensembles](../BASICS/15.md)**　Add one tree at a time. Compare voting with fitting negative gradients.

??? example "B06　Unsupervised learning"

    - **16 · [K-means](../BASICS/16.md)**　Change only the starting centers. Which groups switch?
    - **17 · [Mixtures and EM](../BASICS/17.md)**　Separate two distributions. How do assignment probabilities change?
    - **18 · [PCA and SVD](../BASICS/18.md)**　Rotate one axis. What happens to reconstruction error when projected variance peaks?

??? example "B07　Neural networks"

    - **19 · [Perceptrons and XOR](../BASICS/19.md)**　Follow four points through a nonlinear hidden layer. Can a line separate them now?
    - **20 · [Activations](../DEEP_LEARNING/index.md)**　Use identical inputs to compare outputs, slopes and gradients.
    - **21 · [Backpropagation](../DEEP_LEARNING/backprop.md)**　Walk backward. Which local multiplier blocks the gradient?

??? example "B08　Training and debugging"

    - **22 · [Training loops](../BASICS/22.md)**　Skip a gradient reset. Which extra term survives?
    - **23 · [Optimizers](../BASICS/23.md)**　Compare SGD, momentum and AdamW in a narrow valley.
    - **24 · [Training stability](../BASICS/24.md)**　Inspect each layer. What extra route does a residual connection provide?

??? example "B09　Images and sequences"

    - **25 · [Convolution](../BASICS/25.md)**　Slide a kernel. Which input pixels affect one output point?
    - **26 · [CNNs and residual blocks](../BASICS/26.md)**　Change stride and pooling. Which details are lost?
    - **27 · [Recurrent networks](../BASICS/27.md)**　Move a cue to the beginning. How long does its effect remain?

??? example "B10　Transformers and language models"

    - **28 · [Tokens and embeddings](../BASICS/28.md)**　Retokenize a phrase. How do sequence length and positions change?
    - **29 · [Causal attention](../LLM/index.md)**　Change only a future value. Should the current output change?
    - **30 · [Sampling](../BASICS/30.md)**　Change temperature for fixed logits. What happens to rare tokens?

??? example "B11　Search and reinforcement learning"

    - **31 · [BFS and A\*](../BASICS/31.md)**　Change the heuristic and compare visited cells in the same maze.
    - **32 · [Values and returns](../BASICS/32.md)**　Move the reward farther away. Does discounting change the chosen path?
    - **33 · [Exploration](../BASICS/33.md)**　Change exploration probability. When does a better route appear?

??? example "B12　Engineering and experimentation"

    - **34 · [Features in time](../BASICS/34.md)**　Delay a feature. Was it available at prediction time?
    - **35 · [Inference services](../BASICS/35.md)**　Increase batch size. Do throughput and latency move together?
    - **36 · [Online evaluation](../BASICS/36.md)**　Change the audience mix. Can an aggregate trend reverse within groups?

## Special topics

The B codes list suggested prerequisite chapters. In T10, for example, check window overlap before designing validation.

- **T01 · Small language models**　Follow a token across layers. Which cached states can be shared? *B08 · B10*

- **T02 · Adaptation and alignment**　Vary the update rank. Track parameter count and held-out error. *B10 · B11*

- **T03 · Retrieval-augmented generation**　Follow evidence from a document chunk to a citation. Where can it disappear? *B02 · B04 · B10*

- **T04 · Agents**　Time out a tool call. How does the agent retry, reroute or stop? *B10 · B12*

- **T05 · Vision and multimodality**　Hide an image patch. Which text scores move most? *B09 · B10*

- **T06 · Diffusion and flow matching**　Fix initial noise and change the number of sampling steps. *B02 · B08*

- **T07 · Recommendation and search**　Follow a candidate through retrieval, ranking and reranking. *B04 · B05 · B12*

- **T08 · Embodied AI**　Perturb a single observation. Does the error compound in a closed loop? *B09 · B11*

- **T09 · ML systems**　Extend the context. Compare cache use, queueing and time to first token. *B08 · B10 · B12*

- **T10 · [Time series and anomaly detection](../EXPERIMENTS/windows.md)**　Change window stride. How much raw data do the two splits share? *B01 · B04 · B09*

- **T11 · Edge AI and TinyML**　Slide the quantization range to trade clipping against rounding error. *B08 · B12*

- **T12 · Scientific ML**　Adjust the physics penalty and compare data error with physical residuals. *B02 · B07 · B09*
