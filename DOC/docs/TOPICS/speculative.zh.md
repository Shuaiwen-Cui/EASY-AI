# 草稿猜错了，还能按大模型的概率生成吗？

让打字助手反复续写同一个开头，每次只接 A、B、C 中的一个。大模型选 A 的概率是 40%，小模型是 60%。**两个模型都把 A 排第一，能放心让小模型代写吗？**

[第 30 讲](../BASICS/30.md)介绍过按概率抽词元。这里希望最终读到的每一串字母，都和大模型独自抽样时一样可能。**推测解码**先让运行更快的小模型试写一段，再让目标模型一次检查多个位置。能否省时间，取决于写下的草稿有多少能留下，以及检查要花多久。

## A 排第一，为什么还要拒绝它？ { #intuition }

把概率画成十格。**一格代表 10% 的机会**，十格合在一起只抽一个字母。上排是草稿分布 $q$，下排实线框是目标分布 $p$。两边用同一份词表，均按 A、B、C 排列。

<div data-speculative="mass">草稿有 6、2、2 格，目标要 4、3、3 格。先留下 4、2、2 格。拒绝的 2 格由 B 和 C 各补 1 格。若按目标重抽这部分，A 会占到 48%。</div>

点**复位**，用 **+** 逐步看。先别动草稿和规则。

1. **第 1 步，找多出来的格子。** A 多两格，B、C 各少一格。两边第一名相同，直接照抄仍会让 A 出现得太多。
2. **第 2 步，只留两边都有的部分。** 假如草稿抽到了 A，六格里有四格能留，所以再抽一张独立的签，以 $4/6$ 的概率接受它。抽到 B 或 C 则全留。合起来有 $4+2+2=8$ 格不用改，**总接受率是 80%**。
3. **第 3、4 步，给空框分配机会。** 剩下的两格已经确定要重抽。A 的份额已够，只在 B 和 C 之间平分。于是 B 有直接留下的 20%，再加上 $20\%\times1/2=10\%$，刚好凑齐 30%。

**停在最后一步，试两个看似合理的替代方案。**

- 选**重抽 p**。仍先留八格，却把退回的两格按原目标重抽。A 白白多拿 $20\%\times40\%=8\%$，结果是 48%、26%、26%。
- 选**只留 A**。只要小模型抽到目标的第一名就收下，其余再抽 $p$。这次光是直接留下的 A 就有 60%，最后达到 $60\%+40\%\times40\%=76\%$。如果目标本来就是每次只取第一名，那是另一种生成任务。

<div class="ai-quiz" role="group" aria-label="比较接受率和重抽去向">
  <strong>改选 6·3·1 和「按缺口补」。已经知道这次拒绝了 A，下一步抽到 C 的概率是多少？</strong>
  <button type="button" data-why="20% 是发生拒绝的概率。题目已经告诉你拒绝发生了。">20%</button>
  <button type="button" data-why="平分适用于 B、C 各缺一格。现在 B 已够三格。">50%</button>
  <button type="button" data-correct="true" data-why="留下 4、3、1 格，两个空框都在 C 列。总接受率仍是 80%，重抽的去向却变了。">100%</button>
  <output aria-live="polite"></output>
</div>

### 为什么总能刚好填满？

在同一个前缀下，给每个字母 $x$ 单独记账。草稿已经抽到它时，接受概率 $a$ 是目标份额除以草稿份额，最多为 1。乘回抽到它的概率，得到直接保留的份额 $K$。为方便阅读，下式省略 $x$。

$$
\begin{aligned}
a&=\min(1,p/q),\\
K&=qa=\min(p,q),\\
d&=p-K.
\end{aligned}
$$

$d$ 是该字母的缺口，也就是 $p-q$ 的正部。把所有 $K$ 加起来得到接受率 $\alpha$。因为目标总和为 1，**所有缺口之和正好等于拒绝概率** $1-\alpha$。一旦拒绝，就按缺口大小抽。这叫**残差重采样**。记最终输出为 $Y$。

$$
\begin{aligned}
r(x)&=\frac{d(x)}{1-\alpha},\\
P(Y=x)&=K+(1-\alpha)r(x)\\
&=K+d\\
&=p(x).
\end{aligned}
$$

这还解释了为什么不能再多留一点。直接留下的份额既不能超过草稿提供的量，也不能超过目标需要的量。这个办法让每个字母都达到了两者中较小的那个上限。可对照 [Leviathan 等的证明，附录 A.1](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=11)。

**试两个边界。** 选「按缺口补」和 **10·0·0**，草稿永远抽不到 B、C，不用为它们算 $p/q$。它们照样能从重抽中出现。选 **4·3·3**，所有字母都接受，根本不会用到分母为零的 $r$。

## 第二个词元没通过，第三个还能用吗？ { #derive }

现在让概率随前缀改变。开头最偏爱 A，写下 A 后最偏爱 B，写下 B 后最偏爱 C，写下 C 后又最偏爱 A。偏爱的字母在草稿里占六格，在目标里占四格。另两个字母在草稿里各占两格，在目标里各占三格。

图中固定几张签，方便回放。每次抽签都在 0 到 1 之间，从左往右读。真实抽样要用独立的均匀随机数。一次回放不能代表所有草稿。

<div data-speculative="block">小模型逐个写出 ABC。目标模型同时计算空前缀、A、AB、ABC 后的四行概率。先接受 A，再拒绝 B，在 A 和 C 之间补抽到 C，本轮输出 AC。三次都通过时还可以再抽一个。</div>

**复位后按步骤核对。** 这是[原论文算法 1](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=3)中草稿长度为 3 的一次执行。

- **第 1–3 步，依次写草稿。** 三张签是 0.15、0.55、0.85。第二次给定 A，草稿三段长度是 0.2、0.6、0.2。0.55 落在中段，所以写 B。这时 ABC 还没有交给读者。
- **第 4 步，一次算出四行。** 现在草稿已知。借助[因果掩码](../BASICS/decoder.md)，目标模型可以并行算出每个前缀之后的分布。核对 B 时只看前缀 A 那一行，不能把 B 自己也喂给这个位置偷看。最后一行预测 ABC 后面还能写什么。
- **第 5、6 步，从左到右判定。** 这里恰好每个候选都是当时最受偏爱的字母，所以门槛都是 $4/6$。第一签 $1/4$ 通过，第二签 $3/4$ 拒绝。即使第三签能过，也不能跳过 B 去收下 C。
- **第 7 步，换掉 B，结束本轮。** 给定 A，目标是 3、4、3 格，草稿是 2、6、2 格。缺口为 1、0、1。最后一签 $3/4$ 落在 C，输出 **AC**。

**这个 C 和原稿第三个 C 长得一样，能复用原来的计算吗？** 看作废的 AB 那一行，它说下一个 C 有 40% 的机会。实际前缀已经是 AC，下一次 C 只有 30%。继续生成时，只能复用与真实前缀一致的 [KV 缓存](kvcache.md)。

停在结尾，把最后一签换成 **1/4**，结果变成 **AA**。保持这一签，在「哪次核对抽到 $3/4$」里选**都不**，核对时三次都用 $1/4$。第 4 行终于能用，直接按目标抽出 A，本轮输出 **ABCA**。全过时没有缺口要补，加抽用的是新的完整分布。

### 一轮长度会变，整串的概率会不会变？

以已经写出 A 为例。第二位直接留下 C 的机会是 20%，拒绝 B 再补到 C 的机会是 10%。两条路都得到 AC，却只有后一条路在此结束本轮。无论走哪条路，下一次生成都必须从 AC 出发。

草稿是按顺序抽的。前面能否通过只用到前面的候选和核对签，不会偷看后面的签。因此走到某一位时，尚未检查的下一个草稿仍按当前前缀的 $q$ 分布。上一节的证明可以逐位再用。补抽后另起一轮也一样。于是连续读到 ACC 的概率是

$$
\begin{aligned}
P(AC)&=0.4\times0.3,\\
P(ACC)&=0.12\times0.3\\
&=0.036.
\end{aligned}
$$

**分布相同不要求同一个随机种子逐字复现。** 两种生成方式用签的次数和顺序可以不同。核对时还要用真正抽样时的分布，包括温度或截断带来的变化。

在 [Transformers v4.46.3 的 `_speculative_sampling`](https://github.com/huggingface/transformers/blob/v4.46.3/src/transformers/generation/utils.py#L4025-L4074) 中找三处。`probability_ratio` 对应接受门槛，`cumsum` 数出第一次失败前连续通过的个数，`clamp` 把负缺口截成零。已接受的草稿若正好触发结束词元或长度上限，会跳过加抽。本页计算都假设还有足够的生成空间。

<div class="ai-quiz" role="group" aria-label="计算本轮输出长度">
  <strong>改成第 3 次核对抽到 3/4，最后一签为 1/4。本轮输出什么？</strong>
  <button type="button" data-why="AB 已通过，仍要在拒绝 C 的位置补一个。">AB</button>
  <button type="button" data-correct="true" data-why="给定 AB，缺口在 A、B 各一格。1/4 在前半段，补 A 后停下。">ABA</button>
  <button type="button" data-why="原稿 C 没过。只有 ABC 全部通过才有资格用第 4 行。">ABCA</button>
  <output aria-live="polite"></output>
</div>

## 多写一个草稿词元，为什么反而更慢？ { #research }

先分清两个数。**给定草稿是 A 的接受概率**在第一幅图里是 $2/3$。**抽草稿之前的总接受率**是 $0.8$。第二幅图恰好抽到 ABC。预测许多轮的速度时，要连其他草稿一起算。

记草稿长度为 $k$，对应论文的 $\gamma$。每轮最终输出的词元数记作 $L$。第一次就拒绝也能补一个，所以 $L\ge1$。要输出至少两个，第一位必须通过。要至少三个，前两位都得通过。在这个例子里，换前缀只会调换三列的顺序，总接受率始终为 $\alpha=0.8$。

<div data-speculative="cost">草稿长度为 3 时，至少输出 1 到 4 个词元的概率依次是 1、0.8、0.64、0.512，平均输出 2.952 个。每词草稿耗时 0.2，整轮验证耗时 1，总耗时 1.6。速度约为逐词的 1.85 倍。</div>

把滑块拖到 **k = 3**。上方每根柱子表示「至少」的概率，标签取整。假设某一轮输出 3 个，就会给前三根柱子各贡献一次。所以把各柱代表的概率相加，恰好得到每轮的平均产出。

$$
\begin{aligned}
E[L]&=\sum_{i=0}^k\alpha^i,\\
E[L]_{k=3}&=1+0.8+0.64\\
&\quad+0.512=2.952.
\end{aligned}
$$

这个求和式在 $\alpha=1$ 时也能用。真实前缀难度不同，如果难处常连在一起，光知道全局平均接受率就不够了。可以逐轮记录有多大比例走到了第 2、3、4 个输出，再把这些比例连同第 1 个的 100% 相加。

### 同样的产出，两条时间条谁更短？

让目标模型单独生成一个词元耗时 1。草稿每词耗时 $c$，整轮并行验证耗时 $V$，两段时间不重叠。先按[原论文定理 3.8 的简化假设](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=4)，取 $V=1$，忽略其他开销。图中另一档 $V=1+0.2k$ 是额外设计的对照。每条横带里一小格代表 1 个时间单位。

$$
\begin{aligned}
T&=kc+V,\\
S&=\frac{E[L]}{T}.
\end{aligned}
$$

上条是逐词生成同等平均产出所需时间，下条是整轮耗时。长时间连续生成时，速度倍数 $S$ 大于 1 才划算。

- **保留默认参数。** $k=3$ 时，$2.952/1.6=1.845$。把长度从 4 加到 5，平均多交付 $0.8^5=0.32768$ 个词元，耗时多 0.2。新增部分每单位时间只交付约 1.64 个，低于原来的 1.87，整体速度降到约 1.84 倍。
- **保持长度 5，改成 $c=0.5$ 和较贵的验证。** 草稿花 2.5，验证花 2。产出仍是 3.68928 个，速度只剩约 0.82 倍。即使提前拒绝，整段草稿和并行检查都已经付过费。

<div class="ai-quiz" role="group" aria-label="区分接受率和速度">
  <strong>草稿长度 3，每词耗时 0.5，验证耗时 1。若总接受率降为 0.4，速度约为逐词的多少倍？</strong>
  <button type="button" data-why="0.4 是下一项通过的概率。即使第一项就没过，本轮也会输出一个。">0.40 倍</button>
  <button type="button" data-correct="true" data-why="平均产出为 1 + 0.4 + 0.16 + 0.064 = 1.624。耗时 3 × 0.5 + 1 = 2.5，相除约 0.65。">0.65 倍</button>
  <button type="button" data-why="这是每轮平均产出。你还要付写三个草稿词元的时间。">1.62 倍</button>
  <output aria-live="polite"></output>
</div>

### 用分数把 27 种开头全算一遍

下面的 Python 只用标准库。`cycle` 列出一轮可能交付的文字和对应概率。通过就继续，拒绝就补一个并结束，草稿用尽时加抽一个。这里把尚未使用的草稿省略了，因为给定当前前缀，它们所有可能的概率加起来是 1。这个写法用来算概率，不用来测耗时。

`finish` 在交付不足三位时开启新一轮，超过三位只读前三位。最后用目标模型的条件概率连乘，逐一检查全部 $3^3=27$ 种开头。

```python
from fractions import Fraction as F
from itertools import product

letters = "ABC"

def row(s, draft=False):
    top = letters[(letters.index(s[-1]) + 1) % 3] if s else "A"
    hi, lo = (6, 2) if draft else (4, 3)
    return {x: F(hi if x == top else lo, 10) for x in letters}

def cycle(s, k):
    p, q = row(s), row(s, True)
    if k == 0:
        for x in letters:
            yield s + x, p[x]
        return
    gap = {z: max(p[z] - q[z], 0) for z in letters}
    for x in letters:
        if not q[x]:
            continue
        a = min(1, p[x] / q[x])
        for text, w in cycle(s + x, k - 1):
            yield text, q[x] * a * w
        if a < 1:
            for z in letters:
                if gap[z]:
                    r = gap[z] / sum(gap.values())
                    yield s + z, q[x] * (1 - a) * r

first = dict.fromkeys(letters, F(0))
length = dict.fromkeys(range(1, 5), F(0))
for s, w in cycle("", 3):
    first[s[0]] += w
    length[len(s)] += w
print("first", *first.values())
print("length", *length.values())
mean = sum(n * w for n, w in length.items())
print("mean", float(mean), "speed", float(mean / F(8, 5)))
assert first == row("") and sum(length.values()) == 1

joint = {"".join(t): F(0) for t in product(letters, repeat=3)}

def finish(s, w):
    if len(s) >= 3:
        joint[s[:3]] += w
        return
    for text, v in cycle(s, 3):
        finish(text, w * v)

finish("", F(1))
for s, w in joint.items():
    expected = F(1)
    for i, x in enumerate(s):
        expected *= row(s[:i])[x]
    assert w == expected
print("strings", len(joint), "ABC", joint["ABC"], "ACC", joint["ACC"])
```

先找 `length` 行。它依次给出本轮**恰好**交付 1、2、3、4 个词元的概率。前三个数相加得到 $61/125$，剩下的 $64/125=0.512$ 就是图里第 4 根柱子。最后的 `ACC` 应为 $9/250$。

**每次只改一处。** 把 `(6, 2)` 换为 `(10, 0)`。平均产出降到 1.624，27 个断言仍全部通过。还原后把计算缺口的那行换成 `gap = p`。这次第一位 A 的概率变成 $12/25$，程序在 `first` 的断言处停下。回第一幅图选「重抽 p」，核对同一个 48%。

### 怎样从论文里分辨公式和实测？

1. **复算理论值。** 选 $\alpha=0.8$、$c=0$、$V=1$。切换 $k=2$ 和 $5$，可核对[原论文表 1](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=5)速度列的 2.44 和 3.69。这里把草稿时间设成了零。
2. **看实测反例。** [同文表 2](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf#page=6)在单张 TPU v4、批量 1、温度 1 的英译德实验中，用 T5-XXL 作目标。T5-base 草稿的接受率为 0.68，速度 2.4 倍。T5-large 接受率升到 0.71，速度却只有 1.4 倍。两行的草稿长度也从 5 变到 3，无法把差异单独归给模型大小。
3. **把一条草稿换成一棵树。** [EAGLE-2 图 7](https://arxiv.org/pdf/2406.16858#page=5)同时探索多条后续路径。假设两条路径的父节点和子节点分数分别是 $(0.2,0.9)$ 与 $(0.8,0.5)$。只看末步会选 0.9，沿路相乘则是 0.18 对 0.40。第一步很难走通时，后面再有把握也未必用得上。这些分数用来安排探索顺序，不能替代核对时的 $p/q$。

打开 [EAGLE-2 表 3](https://arxiv.org/pdf/2406.16858#page=8)，只看 Vicuna 7B、温度 0、MT-bench，保持重排开启。对照 `w/o value` 与完整版，平均接受长度从 4.39 变为 4.98，速度倍数从 3.21 变为 3.62，算一算 $3.62/3.21-1$，相对提高约 $12.8\%$。再关掉重排，对照 `w/o both` 与 `w/o reranking`，你算出的相对增幅还一样吗？

这里可以复核表里的算术。要复测延迟，还需固定模型、设备、批量、生成上限和提示集，分别记录草稿、验证和其他开销，再用总输出词元数除以总时间。本页程序没有运行真实模型。**能保持目标分布，和能在一台具体机器上省时间，是需要分别验证的两件事。**

[回看生成与采样](../BASICS/30.md) · [追踪缓存](kvcache.md) · [比较连续组批](../BASICS/35.md)
