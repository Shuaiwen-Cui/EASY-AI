# 加快读取后，GPU 为什么还会空等？

CPU 读取、解压、变换和送入一批数据合计 8 ms，GPU 算这一批需要 5 ms。算完再准备下一批，每次都要 13 ms。能不能在 GPU 算第一批时就准备第二批？

## 让同一个编号跨过两行 { #intuition }

图中把准备工作合成一个生产者，GPU 是消费者。假设资源独立，缓冲区足够大，紫色批次结束后同号的青色块才可开始。斜纹表示没有工作。

<div data-ai-demo="prefetch" data-autoplay="true"></div>

准备时间为 8 ms 时，四批分别在 8、16、24、32 ms 就绪。第一批算完时是 13 ms，下一批还要等 3 ms。这个空隙重复三次，一共浪费 9 ms。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>加大缓冲区能消除稳定的 3 ms 缺口吗？</strong>
  <button type="button" data-why="预先多放几批只会延后第一次断供。">可以，只要多放几批</button>
  <button type="button" data-correct="true" data-why="消耗速度比生产速度快，库存终会耗尽。">不能长期消除</button>
  <output aria-live="polite"></output>
</div>

## 何时该停止增加读取线程？ { #derive }

设准备耗时为 $d$，计算耗时为 $g$。第 $i$ 批完成准备的时刻是 $id$。它既要等数据，也要等上一批算完。令 $e_0=0$，完成时刻满足

$$
e_i=\max(id,e_{i-1})+g.
$$

第一批花 $d+g$，其后每隔 $\max(d,g)$ 完成一批。把 $d$ 从 5 降到 2，四批总时间从 25 降到 22 ms，省下的全在启动时。批数趋于无穷时，两者都是每秒 200 批。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>平均准备只要 4 ms，是否保证不再断供？</strong>
  <button type="button" data-correct="true" data-why="慢文件和长样本可能突然耗光缓存。">仍可能断供</button>
  <button type="button" data-why="平均值忽略了连续慢批次。">保证</button>
  <output aria-live="polite"></output>
</div>

## 给数据管线做一次诊断 { #research }

把真实输入依次换成已经解码的内存数据和设备上的固定张量。前一次主要去掉存储与解码，后一次进一步去掉传输。记录队列深度、每批等待时间的高分位和有效样本吞吐，确认多进程读取没有重复样本。

页锁定主机内存可用于异步传输。能否与计算重叠还要看硬件、流和依赖关系，缓冲区本身也占内存。对照 [PyTorch 性能指南](https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html)。

## 最后用 Python 核对

```python
for prep in (8, 5, 2):
    end = 0
    for i in range(1, 5):
        end = max(i * prep, end) + 5
    print(prep, end, end - prep - 20)
```
