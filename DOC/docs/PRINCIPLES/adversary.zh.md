# 对抗学习、最优判别器与模式坍塌

生成对抗网络（GAN）中，判别器估计样本来自真实数据的概率，生成器根据判别器的反馈调整分布。固定判别器和随生成分布重新优化判别器，对应两个不同的目标。用离散双峰分布可以精确比较两者。

## 先把来源标签混在一起 { #intuition }

真实图案 A、B 各一半。生成器把比例 $q$ 分给 A，其余分给 B。把等量真样本和生成样本混合，让判别器只凭图案猜它来自真实数据的概率。图上每一帧都重新算出当前最优判别器。

<div data-ai-demo="adversary" data-autoplay="true"></div>

把 $q$ 拉到 1。取 100 张真图和 100 张生成图，按比例配齐。150 张 A 里只有 50 张真，所以 $D^*(A)=1/3$。50 张 B 都是真的。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>若 q = 0.5，最优判别器对 A 打几分？</strong>
  <button type="button" data-correct="true" data-why="真 A 和生成 A 一样多。">0.5</button>
  <button type="button" data-why="图案相同，鉴定师看不到来源标签。">1</button>
  <output aria-live="polite"></output>
</div>

## 为什么最好的鉴定师会打这个分？ { #derive }

固定一个图案，真实质量为 $p$，生成质量为 $g$。设判真分数为 $d$。把真、假两份对数得分相加，鉴定师希望它尽量大。

$$
p\log d+g\log(1-d).
$$

当两项质量都为正时，导数 $p/d-g/(1-d)$ 从正变负，交点给出 $d=p/(p+g)$。若 $g=0$ 且 $p>0$，只剩第一项，最优分数为 1。这就是图里的青色横条。

**轮到生成器。** 暂时冻结这个 D。若生成器只追求让生成样本获得高判真分数，把概率全移去 B 便可取胜。可把滑块移到 0 后，判别器也重新学习了，分数立即颠倒。这解释了对抗训练为何可能振荡，或把多种输入映到同一种输出，出现**模式崩溃**。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>从全画 A 变成全画 B，覆盖改善了吗？</strong>
  <button type="button" data-why="骗过上一个判别器和覆盖两种图案是两个目标。">改善了</button>
  <button type="button" data-correct="true" data-why="两次都漏掉一半真实质量。">没有</button>
  <output aria-live="polite"></output>
</div>

## 判别准确率一半，任务就完成了吗？ { #research }

分布匹配时最优判别器处处给 0.5，在这个平衡混合中无法区分来源。但一个没学会的判别器也能给出同样结果。还需独立检查质量、多样性和各类型覆盖。本图展示理想响应，实际神经网络并不保证每一步都达到最优。对比 [VAE](../TOPICS/vae.md) 依靠什么训练信号。

## 最后用 Python 核对

```python
for q in (0, 0.5, 1):
    fake = (q, 1 - q)
    scores = [0.5 / (0.5 + g) for g in fake]
    print(q, [round(d, 4) for d in scores])
```

<div class="dl-next" markdown>

判别器给整份样本打分。若改成在每个噪声水平预测一次扰动，能否逐步生成样本？

[生成模型](../ROUTES/dl.md#generation) [扩散模型 :material-arrow-right:](../TOPICS/diffusion.md)

</div>
