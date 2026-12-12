# 文档维护

在仓库根目录运行 `preview.bat` 或 `sh preview.sh`。预览脚本优先使用根目录下的 `.venv`，也可以直接使用已安装[文档依赖](requirements.txt)的 Python 环境。

## 新增一篇笔记

1. 把[中文模板](templates/note.zh.md)和[英文模板](templates/note.en.md)复制到相应目录。以实验为例，使用 `docs/EXPERIMENTS/example.zh.md` 和 `docs/EXPERIMENTS/example.en.md`。
2. 写明要预测的量、操作步骤、关键参数、可手算的例子和一个换条件的追问。检查两种语言使用相同的样本。
3. 在 [mkdocs.yml](mkdocs.yml) 的 `nav` 中给 `Experiments` 增加 `- Example: EXPERIMENTS/example.md`，在中文的 `nav_translations` 中添加 `Example: 实验示例`。其他普通站内链接也省略语言后缀。
4. 将基础课程加入[基础篇目录](docs/BASICS/index.zh.md)和[学习地图](docs/MAP/index.zh.md)，同步英文页。第 04、07、08、10、20、21、29 讲保留旧网址，其余讲次在 `docs/BASICS/`。

## 常用写法

- 首页内容在 [index.zh.md](docs/index.zh.md) 和 [index.en.md](docs/index.en.md)。共用插图放在 `docs/static/images/`。
- 数学公式用 `$...$` 或 `$$...$$`，流程图用 `mermaid` 代码块。浏览器首次加载 MathJax 和 Mermaid 时需要联网。
- [比较两条直线](docs/EXPERIMENTS/two-lines.zh.md)展示如何让同一组数据贯穿动画、手算与 Python。[激活函数](docs/DEEP_LEARNING/index.zh.md)展示如何从一个输入过渡到一批样本。
- 查看动画只需要浏览器。独立执行第 02、20 讲的部分代码需要 NumPy，第 20、22、23、24 讲还会用到 PyTorch。其余 Python 示例只依赖标准库。文档构建不依赖机器学习库。

## 增加或复用动画

在 Markdown 中单独留一行 HTML，上下各空一行。用下面的例子从输入 −2 开始播放。

```html
<div data-ai-demo="activation" data-x="-2" data-autoplay="true"></div>
```

`data-x` 省略时使用实验的初始值。将 `data-autoplay` 改成 `false` 可以从静止画面开始。读者操作滑块、预设值或选项时播放暂停。画面滚出视窗或切换标签页后停止刷新，系统开启减少动态效果时默认静止。

| 实验标识 | 主控变量 |
| --- | --- |
| `projection`、`lines`、`descent` | 角度、第五个观测值、迭代次数 |
| `classification` | 阈值的百分数，例如 40 表示 0.40 |
| `activation`、`distribution` | 单点输入、同一批输入的均值 |
| `chain`、`attention` | 从 0 开始的计算步骤 |
| `windows` | 两个窗口起点的间距 |

编号实验的控件与绘图在同一个注册表中。`b01` 到 `b10` 及 `b29` 对应 [intro.js](docs/javascripts/intro.js)，`b11` 到 `b18` 对应 [classical.js](docs/javascripts/classical.js)，`b19` 到 `b27` 对应 [neural.js](docs/javascripts/neural.js)，其余编号在 [systems.js](docs/javascripts/systems.js)。同一讲的第二张图可以加 `a` 后缀。每个实验提供 `options` 和 `draw(x, choice, width)`。上表中的命名实验沿用 [models.js](docs/javascripts/models.js) 和 [diagrams.js](docs/javascripts/diagrams.js)。所有实验共用 [labs.js](docs/javascripts/labs.js) 播放器。

## 检查构建

从仓库根目录执行以下命令。

```bash
python -m mkdocs build --strict --config-file DOC/mkdocs.yml
```

若修改了动画计算，在装有 Node.js 的环境中运行 `node --test DOC/tests/*.test.cjs`。再打开中英文页面检查自动播放、暂停、跳到关键帧、选择答案和重新播放。用正文手算值对照图表和 Python 输出。

生成结果位于 `DOC/site/`，Git 会忽略这个目录。预览地址默认是 `http://127.0.0.1:9510/`。正式部署前，可通过环境变量 `EASY_AI_SITE_URL` 指定站点的完整地址。
