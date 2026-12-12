# EASY-AI

用动画理解人工智能。把直线转一点，误差会变小吗？相册找猫的准确率达到 98%，怎么会一只猫也没找到？从可以亲手改变的图开始，沿着具体数字走到公式，再用反例检验直觉。

基础篇包含 **12 章 36 讲、49 个课内交互演示**，提供中文和英文两版。12 组章末练习各有 3 套数据、2 个递进问题，可以用小数或分数作答，核对解法和常见误区。首页另有一个会自己学习阅读速度的模型。每讲都可以直接阅读推导、尝试即时自测，或用 Python 复算。[序章](DOC/docs/BASICS/first-model.zh.md)紧接首页，从五次阅读记录走到第六次预测。[四个完整算例](DOC/docs/BASICS/index.zh.md#examples)从手算矩阵乘法、熵与 KL 散度、低秩近似，一路讲到[训练微型解码器](DOC/docs/BASICS/decoder.zh.md)。[专题篇](DOC/docs/TOPICS/index.zh.md)覆盖共形预测、LoRA、分块注意力、[八种激活函数](DOC/docs/TOPICS/activations.zh.md)、[检索与引用](DOC/docs/TOPICS/rag.zh.md)、[扩散模型](DOC/docs/TOPICS/diffusion.zh.md)和[低比特量化](DOC/docs/TOPICS/quantization.zh.md)。在首页[从基础读到论文](http://127.0.0.1:9510/zh/#bridges)可直接走到每个问题的基础、推导和验证。更多选题见[课程大纲](DOC/COURSE-OUTLINE.zh.md)。

预览启动后可打开[首页学习地图](http://127.0.0.1:9510/zh/#map)、[基础篇目录](http://127.0.0.1:9510/zh/BASICS/)或[第 01 讲](http://127.0.0.1:9510/zh/BASICS/01/)。课内动画支持暂停、复位、变速和放大，分步演示还可前后逐帧查看。

## 本地预览

首次使用时，在仓库根目录安装文档依赖。

```bash
python -m pip install -r DOC/requirements.txt
```

Windows 双击 [preview.bat](preview.bat)，Linux 和 macOS 运行 `sh preview.sh`。如果系统中只有 `python3`，安装时也用 `python3`。

打开 [中文首页](http://127.0.0.1:9510/zh/) 或 [English](http://127.0.0.1:9510/)。保存 Markdown 后页面会自动刷新。按 `Ctrl+C` 停止预览。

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

在 [DOC/docs](DOC/docs/) 中编辑中英文 Markdown 文件。新增页面时，参考[写作与构建说明](DOC/README.md)和[第 07 讲示例](DOC/docs/EXPERIMENTS/two-lines.zh.md)。
