# Machine Learning

<div class="route-lead" markdown>

![](../static/images/chapters/1.svg)

**How many pages will you read in session six?**

Set aside a few points, fit a line to the rest and check how well it predicts the points you held back. Compare neighbors and trees as predictors, then remove the labels and explore the groups that remain.

[Make a prediction :material-arrow-right:](../BASICS/first-model.md) [Eight algorithms in motion](../BASICS/index.md#algorithm-tour)

</div>

<div class="ml-links" markdown>

[Five steps](#path)
[By question](#questions)
[Route decision](../MACHINE_LEARNING/dispatch.md)
[Model diagnosis](../MACHINE_LEARNING/modelclinic.md)

</div>

## A first pass in five steps { #path }

<div class="ml-road" markdown>

**01–03　Frame the task**[Who does a row represent?](../BASICS/01.md)<br>
Name the prediction time, available inputs and target. If one person appears ten times, decide [how to split the data](../BASICS/03.md).

**04–06　Measure differences**[Projection](../FOUNDATIONS/index.md) · [Probability](../BASICS/05.md) · [Derivatives](../BASICS/06.md)<br>
Use a vector for data, a probability table for uncertainty and a derivative to justify an update.

**07–12　Fit and evaluate**[Regression](../EXPERIMENTS/two-lines.md) · [Classification](../BASICS/09.md) · [Thresholds](../BASICS/11.md) · [Generalization](../BASICS/12.md)<br>
Start with a baseline. Measure the size and pattern of errors and check sensitivity to another sample.

**13–15　Compare candidates**[Neighbors and margins](../BASICS/13.md) · [Trees](../BASICS/14.md) · [Ensembles](../BASICS/15.md)<br>
Change a unit or add an outlier. Predict which boundary will move. Then try [trip prediction](../BASICS/pipeline.md).

**16–18　Work without labels**[Clustering](../BASICS/16.md) · [Soft assignments](../BASICS/17.md) · [Projection](../BASICS/18.md)<br>
Explain what the algorithm preserves. Check whether changing scale or neighborhoods alters the structure.

</div>

## Follow a question { #questions }

- **Would another sample agree?** Connect [sampling distributions](../MACHINE_LEARNING/sampling.md), [paired classification](../PRINCIPLES/compare.md) and the [grouped bootstrap](../MACHINE_LEARNING/pairedboot.md). Distinguish intervals for averages from [individual predictions](../TOPICS/conformal.md).
- **Can equal scores hide different mistakes?** Compare [residuals](../MACHINE_LEARNING/residuals.md), [complete separation](../MACHINE_LEARNING/logodds.md) and [collinearity](../MACHINE_LEARNING/ridgepath.md).
- **How does a probability lead to action?** Compare [estimation and prediction](../PRINCIPLES/likelihood.md) with [prevalence and cost](../PRINCIPLES/shift.md). Identify each denominator on a confusion matrix.
- **Which information matters?** Shuffle a column in [feature importance](../PRINCIPLES/reliance.md). Then read [Bayesian networks](../PRINCIPLES/evidence.md) and [causal inference](../TOPICS/causal.md) to distinguish observation from intervention.
- **Are two groups separate?** Change [hierarchical linkage](../MACHINE_LEARNING/linkage.md) and the [neighborhood radius](../MACHINE_LEARNING/geodesic.md). Find the edge that reverses your conclusion.
- **When does a feature change help?** Lift opposite corners in [kernel methods](../MACHINE_LEARNING/kernellift.md) and explain why a different lift fails.
- **One significant feature in ten tests?** Compare the risk of any false alarm with the expected fraction of false discoveries in [multiple testing](../MACHINE_LEARNING/multitest.md).
- **Do unlabeled data always help?** Track the first error through [semi-supervised learning](../MACHINE_LEARNING/pseudolabel.md) and identify which predictions it changes.

## Can you do these four things? { #checkpoint }

1. Compute first-fold MAE for [trip prediction](../BASICS/pipeline.md) before running code. Which quantities must be refit in each fold?
2. Hold out each group in [nested validation](../MACHINE_LEARNING/nesting.md) and explain why the winning score cannot independently evaluate selection.
3. Decide [whether to switch models on new routes](../MACHINE_LEARNING/dispatch.md). Give a calculation, the most fragile assumption and the next data you would collect.
4. In [diagnosing model errors](../MACHINE_LEARNING/modelclinic.md), flip one label, then separately shift the true boundary. Distinguish limited capacity, label noise and lost information.

## AI Infra · What slows training?

After selecting a model, use a [trace](../INFRA/profile.md) to separate input, compute and waits. Follow the [data pipeline](../INFRA/prefetch.md) to assess more readers, then set [service objectives](../INFRA/goodput.md) for quality and speed.

<!-- easy-ai-route -->
