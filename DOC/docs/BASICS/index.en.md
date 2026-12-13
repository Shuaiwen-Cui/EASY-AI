# Course index

Start with a prediction, see how a model learns and test it on new data.

[Predict session six](first-model.md){ .md-button }
[Problem definition :material-arrow-right:](01.md){ .md-button .md-button--primary }
[Roadmap](../index.md#map){ .md-button }
[Concept glossary](terms.md){ .md-button }

## Classic algorithms in motion { #algorithm-tour }

**Follow the same points.** Move the [logistic cutoff](09.md#algorithm-09), compare [KNN and SVM boundaries](13.md#algorithm-13), then see [a tree partition the plane](14.md#algorithm-14) and [a forest vote](15.md#algorithm-15). Remove the labels and track [three K-means centers](16.md#algorithm-16).

**Change the prediction task.** Watch [linear regression find a slope](../EXPERIMENTS/two-lines.md#algorithm-07) or see [naive Bayes fooled by copies](05.md#algorithm-05).

## Reading the animations

**Predict, then compare.** Move one slider and watch which quantities change. Switch between A and B to compare [the cost of errors at equal accuracy](../MACHINE_LEARNING/index.md#figure-classification) or see how many bits it costs to [halve a probability](information.md#figure-information-surprise).

**Control playback.** Choose Reset to return to the example in the text. Step through a calculation, slow it down or enlarge the view. With autoplay off, you can still play individual diagrams. Reduced motion starts them paused.

**Save a frame.** The link icon copies a bookmark with the current settings. Try [a gradient step that goes too far](06.md?lab=b06a&x=0&mode=2#figure-b06a) or [a flow that reverses order](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve).

**Read the notation.** $x_i$ means item $i$ and $\sum$ means sum. With a prediction $\hat{y}=6$ and observation $y=5$, the difference $\hat{y}-y=1$ tells us we overestimated by one page.

**Check your reasoning.** In [the first prediction](first-model.md#read-output), why do two 4.5s lead to 2.25? Download the Python example, run the command shown and use Compare to locate differences. Try another dataset in the chapter exercises.

<!-- easy-ai-pack -->

## Worked examples { #examples }

Change one condition, watch what stays fixed, then check your explanation by hand and in code.

- **[Matrix multiplication](matrices.md)**　Edit one game score. Which outputs change? Prerequisite · Tensors and dot products

- **[Entropy and KL](information.md)**　What does a wrong distribution cost, even if the top choice is right? Prerequisite · Probability and cross-entropy

- **[Probability calibration](calibration.md)**　Does 80% confidence require eight correct answers in every ten? Prerequisite · Classification and calibration

- **[Second-order boosting](boost.md)**　Three seeds sprout and three do not. Why isolate only the last seed? Prerequisite · Losses and ensembles

- **[Model selection](pipeline.md)**　How do you compare four predictors with missing data? Prerequisite · Data splits and neighbors

- **[Singular values](svd.md)**　Stretch a circle into an ellipse. Which direction would you keep? Prerequisite · Projection and PCA

- **[Training XOR](xor.md)**　Two networks fit the corners. What do they predict in the middle? Prerequisite · Activations and backpropagation

- **[Automatic differentiation](autodiff.md)**　One input takes two paths. Which gradient comes back? Prerequisite · Derivatives and gradients

- **[Normalization axes](norms.md)**　Can the next frame change the output for the first one? Prerequisite · Tensors and training stability

- **[Network diagnostics](fitnet.md)**　Why does a background swap break every prediction? Prerequisite · Network training

- **[CTC alignment](ctc.md)**　Two drumbeats, three frames. Where do the labels go? Prerequisite · Classification and recurrence

- **[Tiny decoder](decoder.md)**　Can we catch a model peeking at the answer by training just one weight? Prerequisite · Tokens and attention

- **[Policy gradients](policy.md)**　Can a zero reward improve the next choice? Prerequisite · Values and policies

- **[Time series forecasting](series.md)**　Is forecasting a week tonight the same as predicting tomorrow every day? Prerequisite · Splits and time features

## Machine learning · data and math { #01-from-examples-to-predictions }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Data and tasks](../static/images/chapters/1.svg)

**Data and tasks**

[Problem definition](01.md)

[Tensors and broadcasting](02.md)

[Splitting data](03.md)

[Practice · Center two columns](03.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Mathematical tools](../static/images/chapters/2.svg)

**Mathematical tools**

[Vector projection](../FOUNDATIONS/index.md)

[Bayes' rule](05.md)

[Derivatives](06.md)

[Practice · Weather and loss](06.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Regression and classification](../static/images/chapters/3.svg)

**Regression and classification**

[Regression losses](../EXPERIMENTS/two-lines.md)

[Gradient descent](../MACHINE_LEARNING/descent.md)

[Classification losses](09.md)

[Practice · Four cards, one step](09.md#practice){ .book-practice }

</div>

</div>

## Machine learning · models and evaluation { #02-choosing-and-evaluating-models }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Evaluation and generalization](../static/images/chapters/4.svg)

**Evaluation and generalization**

[Confusion matrix](../MACHINE_LEARNING/index.md)

[ROC, PR and calibration](11.md)

[Generalization](12.md)

[Practice · Pick meteor photos](12.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Classical supervised learning](../static/images/chapters/5.svg)

**Classical supervised learning**

[KNN and SVM](13.md)

[Trees](14.md)

[Ensembles](15.md)

[Practice · A second tree for seedlings](15.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Unsupervised learning](../static/images/chapters/6.svg)

**Unsupervised learning**

[K-means](16.md)

[Mixtures and EM](17.md)

[PCA and SVD](18.md)

[Practice · Compress a park map](18.md#practice){ .book-practice }

</div>

</div>

## Deep learning { #03-how-networks-learn }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Neural networks](../static/images/chapters/7.svg)

**Neural networks**

[Perceptrons and XOR](19.md)

[Activations](../DEEP_LEARNING/index.md)

[Backpropagation](../DEEP_LEARNING/backprop.md)

[Practice · Trace a rhythm score](../DEEP_LEARNING/backprop.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Training and debugging](../static/images/chapters/8.svg)

**Training and debugging**

[Training loops](22.md)

[Optimizers](23.md)

[Training stability](24.md)

[Practice · A brightness update](24.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Images and sequences](../static/images/chapters/9.svg)

**Images and sequences**

[Convolution](25.md)

[CNNs and residual blocks](26.md)

[Recurrent networks](27.md)

[Practice · Read two pixel frames](27.md#practice){ .book-practice }

</div>

</div>

## Large models, embodied AI and systems { #04-from-models-to-systems }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Transformers and language models](../static/images/chapters/10.svg)

**Transformers and language models**

[Tokens and embeddings](28.md)

[Causal attention](../LLM/index.md)

[Sampling](30.md)

[Practice · Predict the next word](30.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Search and reinforcement learning](../static/images/chapters/11.svg)

**Search and reinforcement learning**

[BFS and A\*](31.md)

[Values and returns](32.md)

[Exploration](33.md)

[Practice · Treasure by the bridge](33.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Engineering and experimentation](../static/images/chapters/12.svg)

**Engineering and experimentation**

[Features in time](34.md)

[Inference services](35.md)

[Online evaluation](36.md)

[Practice · Compare two filters](36.md#practice){ .book-practice }

</div>

</div>
