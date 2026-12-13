# Machine Learning

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**What does a model learn from data?**

Start with a prediction. See how errors guide changes to the model and how new data tests what it learned. Then remove the labels and look for structure in the data.

[First prediction :material-arrow-right:](../BASICS/first-model.md) [Compare algorithms](../BASICS/index.md#algorithm-tour)

</div>

## Learning path { #path }

Each chapter returns to the same reading log. What counts as a good result when predicting a page count, deciding whether a reader meets a goal, or compressing the log?

<div class="ml-links" markdown>

[Further study](#questions) [Practice](#checkpoint)

</div>

### Data and tasks { #core-1 }

<!-- ml-list BASICS/first-model.md -->

[Reading log · Can the baseline use the test mean? :material-arrow-right:](../BASICS/03.md#diary){ .ml-diary-link }

### Mathematical tools { #core-2 }

<!-- ml-list FOUNDATIONS/index.md -->

[Reading log · Does equal loss imply the same update direction? :material-arrow-right:](../BASICS/06.md#diary){ .ml-diary-link }

### Regression and classification { #core-3 }

<!-- ml-list EXPERIMENTS/two-lines.md -->

[Reading log · How likely is the reader to reach six pages? :material-arrow-right:](../BASICS/09.md#diary){ .ml-diary-link }

### Evaluation and generalization { #core-4 }

<!-- ml-list MACHINE_LEARNING/index.md -->

[Reading log · Do five correct decisions justify the threshold? :material-arrow-right:](../BASICS/12.md#diary){ .ml-diary-link }

### Classical supervised learning { #core-5 }

<!-- ml-list BASICS/13.md -->

[Reading log · How many votes can one wrong label change? :material-arrow-right:](../BASICS/15.md#diary){ .ml-diary-link }

### Unsupervised learning { #core-6 }

<!-- ml-list BASICS/16.md -->

[Reading log · Why do prediction and compression favor different lines? :material-arrow-right:](../BASICS/18.md#diary){ .ml-diary-link }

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

## Practice { #checkpoint }

[Should a new route use a different model?](../MACHINE_LEARNING/dispatch.md) Use the validation results to choose a model and explain when your conclusion would change.

[Why did the model fail?](../MACHINE_LEARNING/modelclinic.md) Change one condition at a time to distinguish limited model capacity, label noise and missing information.
