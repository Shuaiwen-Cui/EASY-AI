# EASY-AI

用动画理解人工智能。把直线转一点，误差会变小吗？相册找猫的准确率达到 98%，怎么会一只猫也没找到？从可以亲手改变的图开始，沿着具体数字走到公式，再用反例检验直觉。

教材提供中文和英文两版，在浏览器里可以直接操作图形、改参数、验证猜测。序章、基础课、算例和专题里，选 A 或 B 就能定格对照，观察只改一个条件会怎样。完整选题见[课程大纲](DOC/COURSE-OUTLINE.zh.md)。

- 在各栏导读点“本栏动画”可以直接筛选该方向的图解。[课程目录](DOC/docs/BASICS/index.zh.md)里的“找一幅图”支持中英文概念和缩写。输入 `attention`、`导数` 或 `RAG`，选择问题看动画，或点 A、B 打开相应的定格画面。
- [初识预测](DOC/docs/BASICS/first-model.zh.md)联动展示数据空间中的拟合与参数空间中的损失。改变斜率，观察残差、均方误差和梯度。
- [连续课程](DOC/docs/BASICS/index.zh.md)包含 **12 章 36 讲、98 个课内交互演示**。每讲都有推导、即时自测和 Python 复算。每章末尾提供 3 套数据，每套有 2 个递进问题，支持小数和分数作答。
- [经典算法动画](DOC/docs/BASICS/index.zh.md#algorithm-tour)用同一批二维样本串起逻辑回归、KNN、SVM、决策树、随机森林和 K-means，另有线性回归与朴素贝叶斯的独立算例。
- [十个原理问题](DOC/docs/BASICS/index.zh.md#principles)连接规则推理、统计学习与深度网络。每篇从一道可改变条件的问题出发，包含两道自测，最后再用 Python 核算。详见[本轮复盘](DOC/ML-AI-REVIEW.zh.md)。
- [AI Infra](DOC/docs/INFRA/profile.zh.md) 共 10 篇，从算力、带宽与输入管线讲到通信、显存分片、流水线、恢复、KV 分页和服务目标。
- [机器学习导读](DOC/docs/ROUTES/ml.zh.md)用同一组观测串起回归、分类、评估、集成与降维。用 [路线变化综合题](DOC/docs/MACHINE_LEARNING/dispatch.zh.md)检验能否从误差、样本和未来分布独立做判断。再用 [四种规则的错例对照](DOC/docs/MACHINE_LEARNING/modelclinic.zh.md)区分模型限制、错误标签和特征丢失。
- [深度学习导读](DOC/docs/ROUTES/dl.zh.md)围绕“网络应该保留什么信息”组织课程。沿着同一张特征图，观察池化怎样丢失位置、注意力怎样汇集线索，再检验为什么物体框得准，像素却可能标错。
- 每种语言有 293 道自测。可以先要一步提示，答完查看针对所选选项的解释，或清空本题再试一次。
- 133 段 Python 示例都可单独下载，也可以从课程目录的“完整算例”一节下载带双语复算手册的完整 ZIP。每段带有参考输出、重点行解释和本地核对功能，可以从[初识预测](DOC/docs/BASICS/first-model.zh.md)开始。
- [中英概念速查](http://127.0.0.1:9510/zh/BASICS/terms/)可按中文、英文、符号和缩写查询 311 个概念。打开课文中的“查概念”或点带虚线的词，可直接看定义、小例子与易混点。
- [完整算例](DOC/docs/BASICS/index.zh.md#examples)涵盖矩阵相乘、熵与 KL 散度、[概率校准](DOC/docs/BASICS/calibration.zh.md)、[二阶提升树](DOC/docs/BASICS/boost.zh.md)、[模型选择](DOC/docs/BASICS/pipeline.zh.md)、低秩近似、[训练异或网络](DOC/docs/BASICS/xor.zh.md)、[自动微分](DOC/docs/BASICS/autodiff.zh.md)、[归一化](DOC/docs/BASICS/norms.zh.md)、[网络诊断](DOC/docs/BASICS/fitnet.zh.md)、[Transformer 模块](DOC/docs/DEEP_LEARNING/transformer.zh.md)、[图像分类与语义分割](DOC/docs/DEEP_LEARNING/readout.zh.md)、[CTC 对齐](DOC/docs/BASICS/ctc.zh.md)、[微型解码器](DOC/docs/BASICS/decoder.zh.md)、[策略梯度](DOC/docs/BASICS/policy.zh.md)和[时间序列预测](DOC/docs/BASICS/series.zh.md)。
- [按问题选读](DOC/docs/TOPICS/index.zh.md)包含 **35 个专题**，每篇配三道自测，从具体问题走到论文。每个专题都能直接进入看图、推导和验证三个环节。

| 想弄清的问题 | 可以先读 |
| --- | --- |
| 一个可靠的答案要通过哪些检验？ | [共形预测](DOC/docs/TOPICS/conformal.zh.md) · [检索与引用](DOC/docs/TOPICS/rag.zh.md) · [多次抽样与 pass@k](DOC/docs/TOPICS/passk.zh.md) |
| 模型怎样处理输入、生成图像？ | [八种激活函数](DOC/docs/TOPICS/activations.zh.md) · [视觉 Transformer](DOC/docs/TOPICS/vision.zh.md) · [扩散模型](DOC/docs/TOPICS/diffusion.zh.md) |
| 哪些参数需要修改，哪些专家会被选中？ | [LoRA](DOC/docs/TOPICS/lora.zh.md) · [混合专家](DOC/docs/TOPICS/moe.zh.md) |
| 怎样表示图和文字？ | [图神经网络](DOC/docs/TOPICS/graph.zh.md) · [图文对比与 CLIP](DOC/docs/TOPICS/clip.zh.md) |
| 观察到差异，能推出什么？ | [因果推断](DOC/docs/TOPICS/causal.zh.md) · [偏好优化与 DPO](DOC/docs/TOPICS/dpo.zh.md) |
| 算得更快、更省空间，会改变结果吗？ | [分块注意力](DOC/docs/TOPICS/attention.zh.md) · [KV 缓存与 GQA](DOC/docs/TOPICS/kvcache.zh.md) · [低比特量化](DOC/docs/TOPICS/quantization.zh.md) |
| 弹簧轨迹和生成路径怎样检验？ | [物理约束](DOC/docs/TOPICS/physics.zh.md) · [流匹配](DOC/docs/TOPICS/flow.zh.md) |
| 一本书从哪里找，读到哪里了？ | [推荐系统](DOC/docs/TOPICS/ranking.zh.md) · [工具调用](DOC/docs/TOPICS/agents.zh.md) |
| 长序列怎么定位、记忆？ | [旋转位置编码](DOC/docs/TOPICS/rope.zh.md) · [选择性状态空间模型](DOC/docs/TOPICS/ssm.zh.md) |
| 生成时怎样保证格式、校正概率？ | [约束解码](DOC/docs/TOPICS/constrained.zh.md) · [推测解码](DOC/docs/TOPICS/speculative.zh.md) |
| 标签不够时，怎样学习？ | [主动学习](DOC/docs/TOPICS/acquire.zh.md) · [自监督学习](DOC/docs/TOPICS/selfsupervised.zh.md) |
| 参数多了，效果会更好吗？ | [双下降](DOC/docs/TOPICS/descent2.zh.md) · [模型缩放定律](DOC/docs/TOPICS/scaling.zh.md) |

预览启动后可打开[路线图](http://127.0.0.1:9510/zh/#map)、[课程目录](http://127.0.0.1:9510/zh/BASICS/)或[任务定义](http://127.0.0.1:9510/zh/BASICS/01/)。自动播放可按标签页关闭。课内动画支持暂停、复位、变速和放大，分步演示还可前后逐帧查看。

## 本地预览

首次使用时，在仓库根目录安装文档依赖。

```bash
python -m pip install -r DOC/requirements.txt
```

Windows 双击 [preview.bat](preview.bat)，Linux 和 macOS 运行 `sh preview.sh`。如果系统中只有 `python3`，安装时也用 `python3`。

打开 [中文路线图](http://127.0.0.1:9510/zh/) 或 [English](http://127.0.0.1:9510/)。保存 Markdown 后页面会自动刷新。按 `Ctrl+C` 停止预览。

## 整本离线阅读

安装好文档依赖后，在仓库根目录运行 `python DOC/package_offline.py`。将 `DOC/.cache/EASY-AI-offline.zip` 解压，在 `START.txt` 所在目录运行下方命令，然后打开[中文路线图](http://127.0.0.1:9511/zh/)或[英文路线图](http://127.0.0.1:9511/)。读完按 Ctrl+C 停止。

```bash
python -m http.server 9511 --bind 127.0.0.1 --directory site
```

离线阅读只需要 Python 3.8 或更新版本和浏览器。公式、找图、自测和动画都在本机运行。访问原论文及 GitHub 需要网络，运行个别 Python 示例另需手册中列出的库。

## Linux 服务器自动更新

将仓库克隆到服务器，例如 `/srv/EASY-AI`。服务器需安装 Git、Python 3 和 venv。用可写入本地项目目录、能免交互拉取上游分支的普通账户运行 [Ops.sh](Ops.sh)。首次运行会创建 `.venv` 并安装文档依赖。将 Nginx 或 Apache 的站点目录指向 **`/srv/EASY-AI/DOC/site/`**，该目录每次发布都会被整体替换。

```sh
EASY_AI_SITE_URL=https://example.com/EASY-AI/ sh /srv/EASY-AI/Ops.sh
```

脚本从当前分支的上游执行 `git pull --ff-only`，再构建中英文站点。拉取或构建失败时，原站点仍可访问。安装了 `flock` 时，脚本还会阻止重复运行。

请将示例路径和公网地址换成实际值，网址要包含部署子路径和末尾的 `/`。未设置 `EASY_AI_SITE_URL` 时使用相对链接。需要定时更新时，在同一账户的 `crontab -e` 中加入以下配置。示例每 15 分钟检查一次，`--if-changed` 会在 Git 版本和公网地址都与上次成功发布时一致且关键文件存在时跳过构建。手动运行时省略该参数即可强制重建。

```cron
EASY_AI_SITE_URL=https://example.com/EASY-AI/
*/15 * * * * /bin/sh /srv/EASY-AI/Ops.sh --if-changed >> "$HOME/easy-ai-ops.log" 2>&1
```

## 添加笔记

在 [DOC/docs](DOC/docs/) 中编辑中英文 Markdown 文件。新增页面时，参考[写作与构建说明](DOC/README.md)和[误差与回归示例](DOC/docs/EXPERIMENTS/two-lines.zh.md)。
