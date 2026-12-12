# EASY-AI

用动画和 Python 实验学习 AI 原理，练习把推理过程讲给面试官听。提供中英文两版，使用 Material for MkDocs。

基础篇包含 **12 章 36 讲，42 个交互动画**。每讲都配有可手算的例子、即时反馈、Python 复算和 60 秒面试题。12 个专题目前以规划为主。详见[课程大纲](DOC/COURSE-OUTLINE.zh.md)。

预览启动后可打开[基础篇目录](http://127.0.0.1:9510/zh/BASICS/)、[第 01 讲](http://127.0.0.1:9510/zh/BASICS/01/)或[学习地图](http://127.0.0.1:9510/zh/MAP/)。动画支持暂停、复位、变速和放大，分步演示还可前后逐帧查看。

## 本地预览

首次使用时，在仓库根目录安装文档依赖。

```bash
python -m pip install -r DOC/requirements.txt
```

Windows 双击 [preview.bat](preview.bat)，Linux 和 macOS 运行 `sh preview.sh`。如果系统中只有 `python3`，安装时也用 `python3`。

打开 [中文首页](http://127.0.0.1:9510/zh/) 或 [English](http://127.0.0.1:9510/)。保存 Markdown 后页面会自动刷新。按 `Ctrl+C` 停止预览。

## 添加笔记

在 [DOC/docs](DOC/docs/) 中编辑中英文 Markdown 文件。新增页面时，参考[写作与构建说明](DOC/README.md)和[实验示例](DOC/docs/EXPERIMENTS/two-lines.zh.md)。
