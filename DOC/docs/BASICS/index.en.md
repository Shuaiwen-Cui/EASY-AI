# Lesson index

You see a cat. A model gives you a score. What did the model learn, and what would count as a mistake? Explore **92 interactive diagrams in 36 lessons across 12 chapters**. Read in order or start with a picture that catches your eye.

[Predict session six](first-model.md){ .md-button }
[Start lesson 01 :material-arrow-right:](01.md){ .md-button .md-button--primary }
[Roadmap](../index.md#map){ .md-button }
[Concept glossary](terms.md){ .md-button }

## Classic algorithms in motion { #algorithm-tour }

**Follow the same points.** Move the [logistic cutoff](09.md#algorithm-09), compare [KNN and SVM boundaries](13.md#algorithm-13), then see [a tree partition the plane](14.md#algorithm-14) and [a forest vote](15.md#algorithm-15). Remove the labels and track [three K-means centers](16.md#algorithm-16).

**Change the prediction task.** Watch [linear regression find a slope](../EXPERIMENTS/two-lines.md#algorithm-07) or see [naive Bayes fooled by copies](05.md#algorithm-05).

## Reading the animations

Choose **Reset** to pause at the example in the text. Move one slider and watch what changes and what stays fixed. Step through a calculation with **Back** and **Next**, play it at **0.5×**, or use **Enlarge** on a small screen.

For a slower read, turn off **Autoplay in this tab**. All diagrams pause and you can play any one of them. Turn it back on and frames you adjusted or opened from a bookmark stay in place. The preference follows you between lessons and languages in this tab. If your browser blocks storage, it applies only to this page. System reduced motion starts each diagram paused.

The opening lesson, numbered lessons, worked examples and research topics all pair two frames, **A and B**, below each animation. Read the question, predict what a single change will do, then switch back and forth. Try the [two cutoffs for finding cats](../MACHINE_LEARNING/index.md#figure-classification). Accuracy stays fixed while the cost changes tenfold. Then try [halving a probability](information.md#figure-information-surprise). How many extra bits does it cost?

Use the **link icon** on a diagram to copy the current frame. Bookmark it to reopen the same input and settings, paused. Try the frame where [a downhill step goes too far](06.md?lab=b06a&x=0&mode=2#figure-b06a).

In worked examples and deep dives, **Copy frame link** also preserves settings and draws. Open [a flow that reverses order after two evaluations](../TOPICS/flow.md?scene=flow-solve.1.2.3#figure-flow-solve). Which side of the center holds the point marked +1? Switch to Chinese and check whether it still lands at 1.38.

In the equations, $x_i$ means item $i$, $\sum$ means add the terms, $y$ is an observation and $\hat{y}$ is a prediction. Predict six pages and read five, and $\hat{y}-y=1$. The positive sign tells you the prediction was one page too high.

**Want to check the numbers?** Start with [the opening example’s output](first-model.md#read-output). Why do two 4.5s lead to 2.25 in line 3? Read the highlighted line and its explanation, or download the script. Open a terminal in the download folder and run the command below the output. If you normally start Python 3 with `python3` or `py`, use that in place of `python`.

Select **Compare** and paste just the printed results. The page flags the first difference. Press Esc to hide the panel and keep editing later on this page. Use **Clear and close** to discard your input. Try changing the last value on line 3 to 2.5. Can you trace it back to the calculation?

Each chapter ends with a calculation you can try on three sets of data. Check one answer or read its solution. Switching sets on the same page keeps your inputs. Answers are never stored by the site.

<!-- easy-ai-pack -->

## Fourteen worked examples { #examples }

Read these alongside the numbered lessons. Change one condition, watch what stays fixed, then check your explanation by hand and in code.

- **[Matrix multiplication](matrices.md)**　Edit one game score. Which outputs change? (After 02 and 04)

- **[Entropy and KL](information.md)**　What does a wrong distribution cost, even if the top choice is right? (After 05 and 09)

- **[Probability calibration](calibration.md)**　Does 80% confidence require eight correct answers in every ten? (After 09 and 11)

- **[Second-order boosting](boost.md)**　Three seeds sprout and three do not. Why isolate only the last seed? (After 09 and 15)

- **[Model selection](pipeline.md)**　How do you compare four predictors with missing data? (After 03, 07 and 13)

- **[Singular values](svd.md)**　Stretch a circle into an ellipse. Which direction would you keep? (After 04 and 18)

- **[Training XOR](xor.md)**　Two networks fit the corners. What do they predict in the middle? (After 19–21)

- **[Automatic differentiation](autodiff.md)**　One input takes two paths. Which gradient comes back? (After 06 and 21–22)

- **[Normalization axes](norms.md)**　Can the next frame change the output for the first one? (After 02 and 24)

- **[Network diagnostics](fitnet.md)**　Why does a background swap break every prediction? (After 19–24)

- **[CTC alignment](ctc.md)**　Two drumbeats, three frames. Where do the labels go? (After 09 and 27)

- **[Tiny decoder](decoder.md)**　Can we catch a model peeking at the answer by training just one weight? (After 28–30)

- **[Policy gradients](policy.md)**　Can a zero reward improve the next choice? (After 32–33)

- **[Time series forecasting](series.md)**　Is forecasting a week tonight the same as predicting tomorrow every day? (After 03 and 34)

## Machine learning · data and math { #01-from-examples-to-predictions }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Data and tasks](../static/images/chapters/1.svg)

**Data and tasks**

[01　Problem definition](01.md)

[02　Tensors and broadcasting](02.md)

[03　Splitting data](03.md)

[Practice · Center two columns](03.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Mathematical tools](../static/images/chapters/2.svg)

**Mathematical tools**

[04　Vector projection](../FOUNDATIONS/index.md)

[05　Bayes' rule](05.md)

[06　Derivatives](06.md)

[Practice · Weather and loss](06.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Regression and optimization](../static/images/chapters/3.svg)

**Regression and optimization**

[07　Regression losses](../EXPERIMENTS/two-lines.md)

[08　Gradient descent](../MACHINE_LEARNING/descent.md)

[09　Classification losses](09.md)

[Practice · Four cards, one step](09.md#practice){ .book-practice }

</div>

</div>

## Machine learning · models and evaluation { #02-choosing-and-evaluating-models }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Evaluation and generalization](../static/images/chapters/4.svg)

**Evaluation and generalization**

[10　Confusion matrix](../MACHINE_LEARNING/index.md)

[11　ROC, PR and calibration](11.md)

[12　Generalization](12.md)

[Practice · Pick meteor photos](12.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Classical supervised learning](../static/images/chapters/5.svg)

**Classical supervised learning**

[13　KNN and SVM](13.md)

[14　Trees](14.md)

[15　Ensembles](15.md)

[Practice · A second tree for seedlings](15.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Unsupervised learning](../static/images/chapters/6.svg)

**Unsupervised learning**

[16　K-means](16.md)

[17　Mixtures and EM](17.md)

[18　PCA and SVD](18.md)

[Practice · Compress a park map](18.md#practice){ .book-practice }

</div>

</div>

## Deep learning { #03-how-networks-learn }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Neural networks](../static/images/chapters/7.svg)

**Neural networks**

[19　Perceptrons and XOR](19.md)

[20　Activations](../DEEP_LEARNING/index.md)

[21　Backpropagation](../DEEP_LEARNING/backprop.md)

[Practice · Trace a rhythm score](../DEEP_LEARNING/backprop.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Training and debugging](../static/images/chapters/8.svg)

**Training and debugging**

[22　Training loops](22.md)

[23　Optimizers](23.md)

[24　Training stability](24.md)

[Practice · A brightness update](24.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Images and sequences](../static/images/chapters/9.svg)

**Images and sequences**

[25　Convolution](25.md)

[26　CNNs and residual blocks](26.md)

[27　Recurrent networks](27.md)

[Practice · Read two pixel frames](27.md#practice){ .book-practice }

</div>

</div>

## Large models, embodied AI and systems { #04-from-models-to-systems }

<div class="ai-book" markdown>

<div class="ai-chapter" markdown>

![Transformers and language models](../static/images/chapters/10.svg)

**Transformers and language models**

[28　Tokens and embeddings](28.md)

[29　Causal attention](../LLM/index.md)

[30　Sampling](30.md)

[Practice · Predict the next word](30.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Search and reinforcement learning](../static/images/chapters/11.svg)

**Search and reinforcement learning**

[31　BFS and A\*](31.md)

[32　Values and returns](32.md)

[33　Exploration](33.md)

[Practice · Treasure by the bridge](33.md#practice){ .book-practice }

</div>

<div class="ai-chapter" markdown>

![Engineering and experimentation](../static/images/chapters/12.svg)

**Engineering and experimentation**

[34　Features in time](34.md)

[35　Inference services](35.md)

[36　Online evaluation](36.md)

[Practice · Compare two filters](36.md#practice){ .book-practice }

</div>

</div>
