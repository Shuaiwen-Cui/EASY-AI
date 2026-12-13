# 文档维护

在仓库根目录运行 `preview.bat` 或 `sh preview.sh`。预览脚本优先使用根目录下的 `.venv`，也可以直接使用已安装[文档依赖](requirements.txt)的 Python 环境。

## 新增一篇笔记

1. 从[中文模板](templates/note.zh.md)和[英文模板](templates/note.en.md)起步，使用相同文件名及不同语言后缀，例如 `docs/BASICS/example.zh.md` 和 `docs/BASICS/example.en.md`。
2. 用一个具体的问题引出图。解释每个坐标、颜色和记号，给出可手算的数值和一个换条件的追问。两种语言使用相同样本，正文直接展示关键推导、反例和答案。
3. 在 [mkdocs.yml](mkdocs.yml) 对应章节的 `nav` 加入新页面，中文的 `nav_translations` 加入译名。普通站内链接及导航省略语言后缀。
4. 在[课程目录](docs/BASICS/index.zh.md)和对应的英文页面更新课程信息。[路线图](docs/index.zh.md#map)只概括各个学习方向。导航、标题和交叉引用直接写知识点名称。保留原文件路径、锚点与搜索别名，便于继续使用旧书签。数据划分已包括[滑窗与数据重合](docs/BASICS/03.zh.md#windows)。[旧地址跳转](redirects.py)用于保留已有书签。

## 常用写法

- 路线图内容在 [index.zh.md](docs/index.zh.md) 和 [index.en.md](docs/index.en.md)。梯度下降的直线拟合动画在 [reading.js](docs/javascripts/reading.js)，五个观测点与[梯度下降推导](docs/MACHINE_LEARNING/descent.zh.md#reading)一致。共用插图放在 `docs/static/images/`。
- 数学公式用 `$...$` 或 `$$...$$`，流程图用 `mermaid` 代码块。含公式的页面会加载站内 MathJax，不需要访问外部 CDN。Mermaid 流程图仍需另行加载渲染器。
- [比较两条直线](docs/EXPERIMENTS/two-lines.zh.md)展示如何让同一组数据贯穿动画、手算与 Python。[激活函数](docs/DEEP_LEARNING/index.zh.md)展示如何从一个输入过渡到一批样本。
- 查看动画只需要浏览器。独立执行第 02、20 讲的部分代码需要 NumPy，第 20、22、23、24 讲还会用到 PyTorch。其余 Python 示例只依赖标准库。文档构建不依赖机器学习库。

## 增加或复用动画

在 Markdown 中单独留一行 HTML，上下各空一行。用下面的例子从输入 −2 开始播放。

```html
<div data-ai-demo="activation" data-x="-2" data-autoplay="true"></div>
```

`data-x` 省略时使用实验的初始值。将 `data-autoplay` 改成 `false` 可以从静止画面开始。读者操作滑块、预设值或选项时播放暂停。画面滚出视窗或切换标签页后停止刷新，系统开启减少动态效果时默认静止。

每幅课内动画在 [guides](guides) 里有一组双语定格对照。每组写一个问题、两组设置和结果、一个解释。每帧依次给出滑块数值、从 0 开始的选项序号、中文设置、英文设置、中文结果和英文结果。两帧只改一个控制量。构建时先生成静态文字，播放器加载后才把它们变成可按的 A、B 两个按钮。可参照 [投影与分类示例](guides/visual.json)。

[动画偏好](docs/javascripts/motion.js)只在带动画的页面加载。新播放器启动前同时检查系统设置和 `!globalThis.EasyMotion?.paused`。播放按钮每次刷新都要设置 `button.dataset.playing = String(playing)`，以便读者批量暂停并保留自己调整过的画面。关闭自动播放后仅在当前标签页的 `sessionStorage` 保存 `easy-ai.autoplay=off`。不记录页面、帧或答题过程，存储不可用时退回单页设置。

用图中的链接按钮复制当前状态。连续课程正文还可链接到预设画面，如 `[切线方向](?lab=b06a&x=90&mode=0#figure-b06a)`。参数 x 使用滑块原始值，mode 是从 0 开始的选项序号。图的标识和选项顺序关系到旧书签，新增选项时尽量追加到末尾。

| 实验标识 | 主控变量 |
| --- | --- |
| `projection`、`lines`、`descent` | 角度、第五个观测值、迭代次数 |
| `classification` | 阈值的百分数，例如 40 表示 0.40 |
| `activation`、`distribution` | 单点输入、同一批输入的均值 |
| `chain`、`attention` | 从 0 开始的计算步骤 |
| `windows` | 两个窗口起点的间距 |

编号实验的控件与绘图在同一个注册表中。`b01` 到 `b10` 及 `b29` 对应 [intro.js](docs/javascripts/intro.js)，`b11` 到 `b18` 对应 [classical.js](docs/javascripts/classical.js)，`b19` 到 `b27` 对应 [neural.js](docs/javascripts/neural.js)，其余编号在 [systems.js](docs/javascripts/systems.js)。同一讲的第二张图可以加 `a` 后缀。每个实验提供 `options` 和 `draw(x, choice, width)`。上表中的命名实验沿用 [models.js](docs/javascripts/models.js) 和 [diagrams.js](docs/javascripts/diagrams.js)。这些连续课程动画共用 [labs.js](docs/javascripts/labs.js) 播放器。小测由 [questions.js](docs/javascripts/questions.js) 处理。

后缀为 `b` 的第三幅课内图由 [algorithms.js](docs/javascripts/algorithms.js) 提供。分组、树和分类边界共用其中的 20 个点。修改数据后请同步核对两种语言的例子、[定格读数](guides/algorithms.json)和[图目](finder/algorithms.json)。动画的整数步是算法的实际更新，步间位置用于展示移动过程。

## 维护中英概念速查

[四组词条](glossary/)按课文主题组织。每条包含永久不变的英文短标识、中文名、英文名、别名、定义、算例、易混点和课内链接。定义、例子和提醒各写成中文在前、英文在后的二元素数组，使用纯文字。链接相对于 `docs`，不写语言后缀，指向一幅具体动画或一段讲解，例如 `BASICS/06.md#figure-b06a`。

[词表构建钩子](lexicon.py)把同一份 JSON 写入两种语言的完整词表。默认全部展开。正文中只给部分词语添加链接，每段最多一处，每页最多五处。一个词在不同领域里含义不同时，在 `CONTEXT` 指定能明确解释的页面，或加入 `BROAD` 只供主动搜索。

完整词表和词条书签均可在无脚本时阅读。课文内的[速查窗口](docs/javascripts/terms.js)只在第一次查询时读取同站词表。关闭后保留阅读位置。修改数据会触发本地预览重建，调整 Python 钩子需要重启预览。运行 `node --test DOC/tests/terms.test.cjs` 可检查两种语言的词名与检索。浏览器回归还会核对导航、查词前后的滚动位置与跳转。

## 增加专题

参考[序章](docs/BASICS/first-model.zh.md)的三个二级标题，保留同名锚点 `#intuition`、`#derive` 和 `#research`。[构建钩子](course.py)会自动加入页内跳转。让同一算例从直觉延续到推导，再用一个能复现的小对照说明原论文结论的适用范围。注明数据来自演示还是论文，直接链接原文对应章节。

公式下的“读符号”由 [lexicon.py](lexicon.py) 根据展示公式中的 TeX 命令自动添加。每课最多两处，同一个符号只解释一次。为避免误读，希腊字母等随上下文改变含义的变量不自动标注。查词支持直接输入 ∏、∂、∇ 和对应的 TeX 命令。

独立组件使用形如 `<div data-forecast="risk"></div>` 的容器。把标识加入 [mkdocs.yml](mkdocs.yml) 的 `extra.course_components`，值写 `standalone`，若需共用数据则写 `models`。添加同名脚本、样式和数值测试。只有含有对应图的页面会加载这些文件。[问题索引](docs/TOPICS/index.zh.md)提供看图、推导、原论文三个入口。记得同步目录页的快速定位链接、课程目录的“从基础读到论文”和相关基础讲末尾的追问。每幅图的容器只用一个主数据属性，站点检查会自动核对动画锚点、双语顺序和资源加载，浏览器检查会遍历所有带动画锚点的组件。修改 Python 构建钩子后需重启本地预览。

## 检查构建

[机器学习与深度学习复盘](ML-DL-REVIEW.zh.md)记录了学习目标、核对方法和下一轮缺口。两份导读里的每篇课文应能从图表检索找到，配有至少两道自测和可复算的 Python。行程预测、背景反转、密度聚类、多通道卷积、双头注意力和逐像素预测共用 [workshop.js](docs/javascripts/workshop.js) 的计算与绘图。

从仓库根目录执行以下命令。

```bash
python -m mkdocs build --strict --config-file DOC/mkdocs.yml
python DOC/tests/check_site.py
python -I -B DOC/tests/check_examples.py --stdlib-only
```

[输出提示](readouts)与 [脚本清单](tests/reviewed.json) 共用同一个键。每项依次填写参考输出中从 1 开始的行号、中文读法、英文读法。让读者能从数据独立复算该行。[发布钩子](readouts.py)只取源码并校验摘要，构建时不执行示例。每个下载文件的内容要与两个页面中的代码相同。用 `#read-output`、`#read-output-2` 引用完整输出。核对框仅在页面中比较文本和数字，不运行输入内容。对数值采用绝对和相对容差各 1e−12。

在已安装 NumPy 和 PyTorch 的环境中，去掉 `--stdlib-only` 可验证全部中英文 Markdown 里的 Python 代码块。脚本会先比对两版源码和 [reviewed.json](tests/reviewed.json) 的 SHA-256，再检查断言和输出。新增或改写代码时先检查其行为、用另一种方法核对结果，再更新摘要和预期输出。只在受信任的仓库中运行示例。

[二阶提升树的可下载示例](docs/assets/examples/boost_seeds.py)另用 NumPy 和 XGBoost 3.1.3 做过验证。运行 `python -I -B DOC/docs/assets/examples/boost_seeds.py` 可核对树文件里的分界点、叶子修正量、增益与最小子叶约束。构建静态网站无需安装 XGBoost。

若修改了动画计算，在装有 Node.js 的环境中运行 `node --test DOC/tests/*.test.cjs`。再打开中英文页面检查自动播放、暂停、跳到关键帧、选择答案和重新播放。用正文手算值对照图表和 Python 输出。

每次严格构建还会生成 `site/assets/EASY-AI-python.zip`。压缩包按教材顺序整理这些脚本，配套中英文复算手册和 SHA-256 清单。若新增一页代码，要将该页加入导航，确保归档顺序与教材一致。课程目录和问题索引用 `<!-- easy-ai-pack -->` 标记下载入口。站点检查会逐项比较压缩包和页面下载的内容。

## 第一条提示怎么写

为每道自测提供双语[起步提示](hints)，按对应 Markdown 源文件和题目顺序排列。先介绍画哪条线、固定哪个条件或算哪一项，把最后的判断留给读者。按钮只控制这条可选提示。除即时反馈外，构建时会保留带推理的答案，供打印和不启用脚本时阅读。浏览器回归需核对打开、关闭、重做、焦点和各题选择互不影响。

## 章末练习

12 个章末在同一讲的末尾使用 `#practice` 和 `<div data-practice="1">`，数字对应章节编号。每章的三套数据包含同一个情境的两道手算题。每道题给出精度、提示、解法和常见错误值的解释。[题库](docs/javascripts/practice/)按章加载，[判题器](docs/javascripts/practice.js)只处理有限数字、分数和带单位的百分数。百分数题中 `1/4`、`25` 和 `25%` 等价。

切换数据组时保留当前页面的输入，地址片段只标记题组，例如 `#practice-2`。不收集分数或把答题内容发送到服务器。增加题目时独立复算数值和误答，运行 Node 测试并在浏览器实际提交三组答案。

## 各栏导读与全书索引

五个栏目都按 [站点导航](mkdocs.yml) 中的分组和顺序列课。新增分组时，在两种语言的 [导读](docs/ROUTES) 对应位置放入首篇课文的路径，例如 <code>&lt;!-- ml-list BASICS/34.md --&gt;</code>。同组其他课文会自动加入。[构建脚本](course.py) 从课程目录复用插图、推导、验证和练习链接。移动课文时，这些链接与“本栏动画”的检索范围一起更新。

全书的课程目录、按问题选读和概念速查归在路线图下。路线图展示项目介绍和五个学习方向，并提供初识预测、课程目录和概念速查入口。

## 课程目录中的动画检索

[检索标题和关键词](finder)与 [A、B 对照](guides)一一对应。新增图时，补一个短中文标题、短英文标题和中英文检索词。课内的动画入口也使用这些标题，同一页的图名要能区分各自讲的原理。构建时从课程目录和问题索引取课程名称与路径，再配对词条和动画参数。三个起步问题用静态链接，即使浏览器禁用脚本也能使用。从导读选择“本栏动画”、输入关键词或选范围时才加载本站索引，输入不会发出。

## 中英对照与书签

正文二至五级标题请保持中英顺序和级别一致。[课程钩子](course.py)保留原始标题链接，并为自动生成的标题加上跨语言的小节编号。长期引用的段落建议两版都显式写相同的标识，例如 `## 从误差走到梯度 { #derive }`。语言菜单将读者带到对应小节。定格图仍可同时传递当前参数。

独立动画的 A、B 对照放在 [guides/scenes](guides/scenes)，每个键对应一个图号。两帧各有五项，依次为状态整数数组、中文设置、英文设置、中文读数、英文读数。两组数组只改一项，结果在两种语言下都要能从画面中复算出来。使用 `#compare-图号` 可直接引用对照问题，用“复制这一帧的链接”可保留实际参数。

在独立动画第一次绘制后调用 `globalThis.EasyScenes?.register(root, {read, valid, restore})`。参考[流匹配](docs/javascripts/flow.js)和[扩散模型](docs/javascripts/diffusion.js)。`read()` 用固定长度的整数数组记录当前选择、步数和随机种子编号。最多 16 项，每个数的绝对值不超过一亿。小数用步数或整数倍记录。`valid(values)` 检查每项取值和组合限制，检查时保持原状态。`restore(values)` 暂停并根据校验过的值恢复所有控件和图形。已发布的数组顺序要保持兼容。将一组有辨识度的非默认值写到 [scene_cases.json](tests/scene_cases.json)，键用图号去掉 `figure-`。测试脚本会在临时浏览器中打开两种语言，核查复制、手动选取和定格状态。

[站点检查](tests/check_site.py)会核对两种语言的小节与图表顺序。课内图的标识形如 `#figure-b06a`，算例和专题图形如 `#figure-decoder-training`。第一个自测用 `#quiz`，同页第二个用 `#quiz-2`。Python 复算用 `#run-example`，其余按同样规则编号。

## 检查整本离线包

运行 `python DOC/package_offline.py` 将在临时目录严格构建和检查双语站点，再打包为 `DOC/.cache/EASY-AI-offline.zip`。离线包使用本机端口 9511，独立于 9510 预览站。解压后按 `START.txt` 阅读。用下面的命令可以直接测试解压后的文件。请使用新的解压目录，避免混入旧版文件。

```bash
python -m zipfile -e DOC/.cache/EASY-AI-offline.zip DOC/.cache/unpacked
python DOC/tests/check_site.py --site DOC/.cache/unpacked/EASY-AI/site
python DOC/tests/check_browser.py --site DOC/.cache/unpacked/EASY-AI/site --width 320
```

## 浏览器回归

装有 Chrome 或 Chromium 及 Python 的 `websocket-client` 包时，可在严格构建后运行下列可选测试。脚本使用一次性浏览器配置和仅绑定到本机的静态服务器，检查双语离线公式、页面宽度、读屏数学标记、动画、减少动态效果与反馈按钮。测试还检查站外请求及资源错误。可用 `--chrome` 指定浏览器程序。

```bash
python DOC/tests/check_browser.py
python DOC/tests/check_browser.py --width 1280 zh/BASICS/06/ TOPICS/activations/
python DOC/tests/check_navigation.py
python DOC/tests/check_motion.py
python DOC/tests/check_scenes.py
```

MathJax 的本地来源与授权见[第三方文件](THIRD-PARTY.md)。语言选择器直接指向对应文章，语言关系同时保存在站点根目录的 `sitemap.xml`。修改部署地址后检查生成的 canonical 链接。

生成结果位于 `DOC/site/`，Git 会忽略这个目录。预览地址默认是 `http://127.0.0.1:9510/`。正式部署前，可通过环境变量 `EASY_AI_SITE_URL` 指定站点的完整地址。
