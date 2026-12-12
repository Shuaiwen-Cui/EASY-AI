# 随站分发的第三方文件

## MathJax 3.2.2

[MathJax](https://github.com/mathjax/MathJax/tree/3.2.2) 以 Apache License 2.0 发布。教材使用[本地托管的组合组件](https://docs.mathjax.org/en/v3.2/web/components/combined.html)，直接把 TeX 排成带有字形的 SVG。配置代码在 [mathjax.js](docs/javascripts/mathjax.js)，只有带公式的文章才加载该组件。

文件取自 [npm 发布包](https://registry.npmjs.org/mathjax/-/mathjax-3.2.2.tgz)，下载后与[发布元数据](https://registry.npmjs.org/mathjax/3.2.2)中的完整性摘要核对。两个文件都保留原始字节，许可证文件在站内使用 .txt 扩展名。

| 包内路径 | 仓库文件 | SHA-256 |
| --- | --- | --- |
| es5/tex-svg.js | [tex-svg.js](docs/javascripts/vendor/mathjax-3.2.2/tex-svg.js) | `d4295dc33744836935c1399feece5159577b34c5c8ffb9f1c6324cd82e03a882` |
| LICENSE | [LICENSE.txt](docs/javascripts/vendor/mathjax-3.2.2/LICENSE.txt) | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |

升级时同步修改 [mkdocs.yml](mkdocs.yml) 中的 `extra.math_bundle`，更新摘要和许可说明。屏蔽站外请求后，在两种语言中验证行内公式、长式、矩阵、中文注释和辅助 MathML。若新文章用到组合包未提供的 TeX 扩展，需要另外验证其离线依赖。
