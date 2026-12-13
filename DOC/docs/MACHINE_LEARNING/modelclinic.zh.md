# 同一批数据换了一个标签，哪种算法先变？

面对同一批标注数据，单阈值、两次切分、手工特征和最近邻，哪一个最值得相信？先预测它们各自会在哪里犯错，再去看分数。

## 先认识这四位选手 { #intuition }

取从 −5 到 5 的 11 个整数作训练输入。真实标签由它到中心 $c$ 的距离决定，超过 2.5 记为 1，否则为 0。先令 $c=0$。两端是 1，中间是 0。模型只看训练输入与标签，不能读真实中心。

- **单阈值**在数轴切一刀，允许左侧或右侧为 1。

- **双阈值**切两刀，区间外为 1。这里穷举全部候选对，不做贪心选点。

- **绝对值**先把输入换成 $|x|$，再用一个阈值判定大于它时为 1。

- **1-NN**照着最近训练点的标签回答。

前三项用训练错误数最小的规则。切点按从小到大枚举半整数，包含样本范围外侧的切点，平局取最先出现的规则。单阈值在同一个切点先试右侧为 1，再试左侧为 1。每个训练点左右各 0.25 处放一条验证记录，一共 22 条，始终用真实标签打分。

<div data-ai-demo="modelclinic" data-autoplay="true"></div>

上排标出训练标签。每个模型都写出判为 1 的条件，下面一排数字是按坐标排序的验证预测。右侧依次显示训练、验证错误数。下划线标出被翻转的训练标签和验证中猜错的位置。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>中心为 0、标签干净时，单阈值为什么至少错 3 条训练记录？</strong>
  <button type="button" data-correct="true" data-why="若保住两端，只能连中间也判正。舍弃一端恰好错 3 个。">两端各有 3 个正例，中间有 5 个负例</button>
  <button type="button" data-why="已经穷举全部切点，缺的是表达能力。">是优化器没找到好位置</button>
  <output aria-live="polite"></output>
</div>

## 做两次只改一个条件的实验 { #derive }

**第一次，中心保持 0，翻转位置 0 的标签。** 最近邻会记住错误，训练仍然全对。验证点 −0.25 和 0.25 都离 0 最近，于是一起被带错。双阈值要包住中间那段负类，保留旧边界只需付出一个训练错误。两个验证点因此都答对。

**第二次，恢复干净标签，再把中心改成 1。** 此时 $-2$ 是正例，$+2$ 是负例。但两者的绝对值相同。$-3$ 和 $+3$ 也一样。任何只看绝对值的分类器都至少错两条训练记录。双阈值可以改用区间 $[-1.5,3.5]$，保持全对。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>只保留绝对值，再增加很多非线性项，能把第二种情况完全分开吗？</strong>
  <button type="button" data-why="无论对绝对值做多少次运算都找不回正负号。">能</button>
  <button type="button" data-correct="true" data-why="相同输入只能得到相同的确定预测。">不能</button>
  <output aria-live="polite"></output>
</div>

## 拿到新数据时，先排查哪一步？ { #research }

1. **先检查评测。** 验证集是否代表未来？这里人为让每个验证点都紧挨训练点，天然有利于局部规则。不能据此给算法排出永久名次。

2. **再看错在什么位置。** 一整段都错，检查模型能画出的边界。只有一处异常带错邻居，优先复核标签。两条不同记录变成相同输入，检查特征变换。

3. **最后才选模型。** 按[交叉验证](nesting.md)选择规则与超参数，并保留独立测试。若怀疑边界不对称，可以在训练数据上学习中心，把 $|x|$ 改成 $|x-c|$，比较收益是否稳定。

**留一个反例给自己。** 保持中心 0，改动标签的位置换成 2。绝对值规则验证错 4 个，最近邻只错 2 个。这里有两个训练误差相同的最优阈值，先选较小的一个会同时改变正、负两侧。试着把平局规则也纳入解释。

## 最后用 Python 核对

```python
xs = list(range(-5, 6))
val = [x + d for x in xs for d in (-0.25, 0.25)]
cuts = [i - 5.5 for i in range(12)]
def run(center, flip):
    truth = lambda x: abs(x-center) > 2.5
    labels = {x: truth(x) != (x == flip) for x in xs}
    errors = lambda f: sum(f(x) != labels[x] for x in xs)
    one = [lambda x, t=t, s=s: (x-t)*s > 0 for t in cuts for s in (1, -1)]
    two = [lambda x, a=a, b=b: x<a or x>b for a in cuts for b in cuts if a<b]
    mag = [lambda x, t=t: abs(x)>t for t in cuts if t>=-0.5]
    rules = [min(group, key=errors) for group in (one, two, mag)]
    rules.append(lambda x: labels[round(x)])
    return [(errors(f), sum(f(x) != truth(x) for x in val)) for f in rules]
for setting in [(0, None), (0, 0), (1, None), (0, 2)]:
    print(setting, run(*setting))
```
