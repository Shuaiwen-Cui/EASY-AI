# Machine Learning

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**What does a model learn from data?**

Start with a prediction. See how errors guide changes to the model and how new data tests what it learned. Then remove the labels and look for structure in the data.

[First prediction :material-arrow-right:](../BASICS/first-model.md) [Compare eight algorithms](#algorithm-tour) [Find diagrams](../BASICS/index.md?subject=ml#find)

</div>

## Learning path { #path }

Start with a line through a scatterplot. Turn residuals into a loss, follow the gradient to update parameters, then compare classification boundaries, generalization and unsupervised geometry.

<div class="ml-links" markdown>

[Further study](#questions) [Practice](#checkpoint)

</div>

### Data and tasks { #core-1 }

<!-- ml-list BASICS/first-model.md -->

[Test the baseline for leakage :material-arrow-right:](../BASICS/03.md#diary){ .ml-diary-link }

### Mathematical tools { #core-2 }

<!-- ml-list FOUNDATIONS/index.md -->

[Gradients at equal loss :material-arrow-right:](../BASICS/06.md#diary){ .ml-diary-link }

### Regression and classification { #core-3 }

<!-- ml-list EXPERIMENTS/two-lines.md -->

[Binarize the target :material-arrow-right:](../BASICS/09.md#diary){ .ml-diary-link }

### Evaluation and generalization { #core-4 }

<!-- ml-list MACHINE_LEARNING/index.md -->

[Thresholds and validation :material-arrow-right:](../BASICS/12.md#diary){ .ml-diary-link }

### Classical supervised learning { #core-5 }

<!-- ml-list BASICS/13.md -->

[Label noise and voting :material-arrow-right:](../BASICS/15.md#diary){ .ml-diary-link }

### Unsupervised learning { #core-6 }

<!-- ml-list BASICS/16.md -->

[Regression versus orthogonal projection :material-arrow-right:](../BASICS/18.md#diary){ .ml-diary-link }

### Compare classic algorithms { #algorithm-tour }

Watch [logistic regression](../BASICS/09.md#algorithm-09), [neighbors and SVMs](../BASICS/13.md#algorithm-13), [a decision tree](../BASICS/14.md#algorithm-14) and [a random forest](../BASICS/15.md#algorithm-15) divide the same points. Which boundaries are straight, curved or stepped? Remove the labels and see how [K-means](../BASICS/16.md#algorithm-16) groups them.

Change the task. Compare how [linear regression](../EXPERIMENTS/two-lines.md#algorithm-07) fits numbers and how [naive Bayes](../BASICS/05.md#algorithm-05) combines evidence for a class.

## Further study { #questions }

### Features and decision boundaries { #further-1 }

Start with the [dot product](../FOUNDATIONS/index.md). How do the features determine which boundaries a model can draw?

<!-- ml-list BASICS/matrices.md -->

### Model diagnostics { #further-2 }

Use [generalization error](../BASICS/12.md) to separate limits of the model from sampling variability and optimization issues.

<!-- ml-list MACHINE_LEARNING/residuals.md -->

### Decisions under uncertainty { #further-3 }

Connect [calibration](../BASICS/11.md) to decisions. Should the threshold change when the population or costs change?

<!-- ml-list BASICS/calibration.md -->

### Model selection and interpretation { #further-4 }

Examine which features [tree ensembles](../BASICS/15.md) rely on, then test the chosen model on independent data.

<!-- ml-list BASICS/boost.md -->

### Statistical inference and model comparison { #further-5 }

Could sampling variation explain the gap between scores in the [travel time example](../BASICS/pipeline.md)?

<!-- ml-list MACHINE_LEARNING/sampling.md -->

### Geometry and labeling { #further-6 }

Change the distance measure or dimension, inspect the [clusters](../BASICS/16.md), and decide which points are worth labeling.

<!-- ml-list MACHINE_LEARNING/linkage.md -->

### Association and causality { #further-7 }

Use [conditional probability](../BASICS/05.md) to distinguish observed differences from the effects of an intervention.

<!-- ml-list PRINCIPLES/evidence.md -->

### Forecasting, ranking and evaluation { #further-8 }

Track which information is available during training, backtesting and deployment. Then examine how retrieval, ranking and traffic allocation affect evaluation.

<!-- ml-list BASICS/34.md -->

## Practice { #checkpoint }

[Should a new route use a different model?](../MACHINE_LEARNING/dispatch.md) Derive the crossover, then test how occlusion and feature selection affect [handwritten digits](../MACHINE_LEARNING/dispatch.md#protocol).

[Why did the model fail?](../MACHINE_LEARNING/modelclinic.md) Change one condition at a time to distinguish limited model capacity, label noise and missing information.
