# How much should a larger mistake count?

<!-- This example works as written. When changing topics, update the scene, values, code and sources in both languages. -->
<!-- Start with a familiar situation. Name the fixed conditions and the control to change, then ask for a prediction. -->

Two lines predict the same quantity. The solid line predicts 10 and the dashed line predicts 7. With an actual value of **11**, how far off is each one? What happens to the gap when we square the errors?

<!-- Keep the animation container on its own line. This example uses lines from lesson 07. Check the input range when switching scenes. -->
<div data-ai-demo="lines" data-x="11" data-autoplay="true"></div>

## Follow the fifth point

<!-- Pair color with position, shape or line style. Explain axes, units, two reproducible settings and the readouts. -->

The horizontal axis shows sample number and the vertical axis shows value. Only the fifth point, in orange, moves. The other five points and both lines stay fixed. Choose **11.0**. The solid line misses by 1 and the dashed line by 4. Choose **7.0**. The dashed line hits the point and the solid line misses by 3.

The MSE and MAE readings below the chart average all six points. Focusing on the orange point helps separate one error from the whole average.

## How does a factor of four become sixteen?

<!-- Connect the numbers to a general rule. Define symbols and include a boundary or counterexample. -->

Call the actual value $y$ and the prediction $\hat y$. Their difference is $e=y-\hat y$. Absolute error uses $|e|$ and squared error uses $e^2$. At 11 the absolute errors are 1 and 4. The squared errors are 1 and 16.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Move the fifth point to 8.5. Which line has a smaller squared error at this point?</strong>
  <button type="button" data-why="The solid line is 1.5 above the point. Check the dashed line as well.">Solid</button>
  <button type="button" data-correct="true" data-why="Both lines miss by 1.5, so both squared errors are 2.25.">Equal</button>
  <button type="button" data-why="The dashed line is 1.5 below the point. Squaring removes the sign.">Dashed</button>
  <output aria-live="polite"></output>
</div>

<!-- Show the full solution in the text so the reader can follow it without selecting an answer. -->

The actual value 8.5 sits halfway between the predictions. The errors are −1.5 and +1.5. Both square to 2.25. The two lines tie on this point while the other five can still decide the overall result.

## Check three values

<!-- Use a standalone example. State dependencies, expected output and an assertion for a meaningful case. -->

Python alone is enough. Each row gives the actual value followed by the squared errors for the solid and dashed lines.

```python
for y in (11, 7, 8.5):
    solid = (y - 10) ** 2
    dashed = (y - 7) ** 2
    print(y, solid, dashed)
    if y == 8.5:
        assert solid == dashed == 2.25
```

The first row is `11 1 16`. The second is `7 9 0`. The last shows equal errors.

## What if we multiply every value by ten?

<!-- Change one condition and explain the result directly. Link a related lesson or a reliable source for the main idea. -->

Scaling both targets and predictions by 10 also scales their differences by 10. Absolute error grows tenfold and squared error grows a hundredfold. Check the units and the scoring rule when interpreting an error value.

Read more in [scikit-learn on regression metrics](https://scikit-learn.org/stable/modules/model_evaluation.html).
