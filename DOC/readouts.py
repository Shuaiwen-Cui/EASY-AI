"""Pair the exact source shown in a lesson with its reviewed reference output.

Build time is purely static. Only the separate test suite runs examples.
"""

import ast
from hashlib import sha256
from html import escape, unescape
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from mkdocs.utils import get_relative_url

HERE = Path(__file__).resolve().parent
FENCE = re.compile(r"^(?P<marker>`{3,}|~{3,})[ \t]*(?:python(?:3)?|py)\b[^\n]*\n"
                   r"(?P<body>.*?)^(?P=marker)[ \t]*$", re.M | re.S | re.I)
BLOCK = re.compile(r'<div id="(run-example(?:-\d+)?)" (class="language-python highlight">'
                   r'<pre>.*?<code>(.*?)</code></pre></div>)', re.S)
FOLDER = "assets/python"
examples = {}
ARCHIVE = "assets/EASY-AI-python.zip"


def on_config(config):
    examples.clear()
    reviewed = json.loads((HERE / "tests/reviewed.json").read_text(encoding="utf-8"))
    notes = {}
    for path in sorted((HERE / "readouts").glob("*.json")):
        for key, note in json.loads(path.read_text(encoding="utf-8")).items():
            if key in notes:
                raise ValueError(f"Repeated readout {key}")
            notes[key] = note
    if reviewed.keys() != notes.keys():
        raise ValueError(f"Unpaired readouts {reviewed.keys() ^ notes.keys()}")
    docs = Path(config["docs_dir"])
    names = set()
    for key, entry in reviewed.items():
        slug, number = key.split(":")
        if not re.fullmatch(r"[A-Za-z0-9_-]+/[A-Za-z0-9_-]+", slug) or not number.isdigit():
            raise ValueError(f"Invalid script key {key}")
        filename = slug.lower().replace("/", "-") + "-" + number + ".py"
        if filename in names:
            raise ValueError(f"Filename collision {filename}")
        names.add(filename)
        outputs = entry["stdout"].splitlines()
        row, zh, en = notes[key]
        if type(row) is not int or not 1 <= row <= len(outputs) or not (zh.strip() and en.strip()):
            raise ValueError(f"Incomplete explanation for {key}")
        for lang in ("en", "zh"):
            source = (docs / f"{slug}.{lang}.md").read_text(encoding="utf-8")
            body = list(FENCE.finditer(source))[int(number) - 1]["body"]
            if sha256(body.encode("utf-8")).hexdigest() != entry["sha256"]:
                raise ValueError(f"Review script and reference output for {key} ({lang})")
        imports = set()
        for node in ast.walk(ast.parse(body)):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            if isinstance(node, ast.ImportFrom):
                imports.add(node.module.split(".")[0])
        packages = [title for package, title in (("numpy", "NumPy"), ("torch", "PyTorch"))
                    if package in imports]
        examples[key] = (filename, body, packages, outputs, row, zh, en)


def on_page_content(html, *, page, config, **kwargs):
    if "<!-- easy-ai-pack -->" in html:
        zh = config.theme["language"] == "zh"
        page_path = ("zh/" if zh else "") + page.url.removeprefix("zh/")
        download = get_relative_url(ARCHIVE, page_path)
        count = len(examples)
        caption = f"下载 {count} 个 Python 示例" if zh else f"Download all {count} Python examples"
        description = ("含中英文复算手册、参考输出和依赖说明。解压后从 README.md 开始。"
                       if zh else "Includes both guides, expected outputs and dependencies. Unzip and open README.md.")
        html = html.replace("<!-- easy-ai-pack -->",
                            f'<aside id="python-pack" class="py-pack">'
                            f'<a download="EASY-AI-python.zip" href="{download}">{caption} ↓</a>'
                            f'<span>ZIP · {description}</span></aside>')
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add("python-pack")
    if 'class="language-python highlight"' not in html:
        return html
    zh = config.theme["language"] == "zh"
    path = page.url.removeprefix("zh/")
    slug = path.rstrip("/")
    if "/" not in slug:
        slug += "/index"
    page_path = ("zh/" if zh else "") + path
    count = 0

    def render(match):
        nonlocal count
        count += 1
        key = f"{slug}:{count}"
        filename, body, deps, lines, row, cn, en = examples[key]
        displayed = unescape(re.sub(r"<[^>]+>", "", match[3]))
        if displayed.rstrip() != body.rstrip():
            raise ValueError(f"Rendered Python differs from download for {key}")
        script_id = match[1]
        stop = script_id.replace("run-example", "read-output")
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add(stop)
        download = get_relative_url(FOLDER + "/" + filename, page_path)
        description = " + ".join(deps) if deps else ("仅用标准库" if zh else "Standard library only")
        save = "下载 .py" if zh else "Download .py"
        view = "看输出 ↓" if zh else "Output ↓"
        skip = "跳过复算 ↓" if zh else "Skip example ↓"
        back = "回看代码 ↑" if zh else "Source ↑"
        label = "参考输出" if zh else "Expected output"
        focus = f"看第 {row} 行" if zh else f"Read line {row}"
        note = escape(cn if zh else en)
        def output_row(i, text):
            value = escape(text)
            if i == row:
                value = f"<mark>{value}</mark>"
            return f'<span class="py-row" data-line="{i}">{value}</span>'

        shown = "\n".join(output_row(i, text) for i, text in enumerate(lines, 1))
        return (
            f'<div id="{script_id}" class="py-source">'
            f'<div class="py-strip"><span>Python 3 · {description}</span>'
            f'<a href="{download}" download="{filename}">{save}</a>'
            f'<a href="#{stop}">{view}</a><a href="#after-{script_id}">{skip}</a></div>'
            f'<div {match[2]}</div>'
            f'<section id="{stop}" class="py-output" aria-labelledby="label-{stop}">'
            f'<div class="py-strip"><strong id="label-{stop}">{label}</strong>'
            f'<a href="#{script_id}">{back}</a></div>'
            f'<pre tabindex="0" aria-label="{label}"><samp>{shown}</samp></pre>'
            f'<p class="py-note"><b>{focus}</b> {note}</p>'
            f'<p class="py-run"><span>{"本地运行" if zh else "Run locally"}</span>'
            f'<code>python -X utf8 {filename}</code></p></section>'
            f'<div id="after-{script_id}" tabindex="-1" class="py-resume"></div>'
        )

    updated = BLOCK.sub(render, html)
    if count != html.count('class="language-python highlight"'):
        raise ValueError(f"Unexpected Python block markup on {page.url}")
    return updated



def lesson_paths(items):
    """Follow the book's own order, including numbered lessons with legacy paths."""
    if isinstance(items, str):
        if items.endswith(".md"):
            yield items[:-3]
    elif isinstance(items, list):
        for item in items:
            yield from lesson_paths(item)
    elif isinstance(items, dict):
        for item in items.values():
            yield from lesson_paths(item)


def handbook(zh, order, docs):
    lang = "zh" if zh else "en"
    def t(cn, en):
        return cn if zh else en

    total = len(order)
    standard = sum(not examples[k][2] for k in order)
    lines = [
        "# EASY-AI · " + t("Python 复算手册", "Python companion"), "",
        t(f"全书共 {total} 个示例，其中 {standard} 个只用 Python 标准库。其余示例的依赖标在各节中。",
          f"{standard} of the {total} examples use only the Python standard library. Other dependencies are listed with each example."), "",
        t("解压后在这份手册所在的目录打开终端。先运行序章的命令，读一遍结果，再只改一个输入。",
          "Extract the archive and open a terminal in the folder containing this guide. Run the opening example, interpret its output, then change one input."), "",
        t("若平时用 `py` 或 `python3` 启动 Python 3，可以用它替换命令开头的 `python`。请保留断言检查。不同版本的库可能让输出的空白或末位小数略有差别。",
          "Replace `python` with `py` or `python3` if that is your Python 3 launcher. Leave assertions enabled. Spacing and the last decimal places can vary across library versions."), "",
        t("按教材顺序排列。每个脚本都可独立运行。", "The scripts follow the book’s order. Each one runs on its own."), "",
    ]
    for index, key in enumerate(order, 1):
        slug, number = key.split(":")
        filename, _, deps, outputs, row, cn, en = examples[key]
        text = (docs / f"{slug}.{lang}.md").read_text(encoding="utf-8")
        title = re.search(r"^# (.+)$", text, re.M)[1]
        if f"{slug}:2" in examples:
            title += t(" · 示例 ", " · Example ") + number
        requirements = " + ".join(deps) or t("标准库", "Standard library")
        lines += [
            f"## {index:02d}　{title}", "",
            f"[{filename}](scripts/{filename}) · {requirements}", "",
            "```sh", f"python -X utf8 scripts/{filename}", "```", "",
            t("参考输出", "Expected output"), "", "```text", *outputs, "```", "",
            t(f"**看第 {row} 行**　{cn}", f"**Read line {row}**　{en}"), ""
        ]
    return "\n".join(lines)


def write_archive(config):
    docs = Path(config["docs_dir"])
    subjects = list(dict.fromkeys(lesson_paths(config["nav"])))
    positions = {slug: i for i, slug in enumerate(subjects)}
    def sequence(key):
        slug, i = key.split(":")
        return positions[slug], int(i)

    order = sorted(examples, key=sequence)
    target = Path(config["site_dir"]) / ARCHIVE
    entries = {
        "README.md": "# EASY-AI\n\n[中文复算手册](guide.zh.md) · [English companion](guide.en.md)\n\n"
                     "[Shuaiwen Cui · EASY-AI](https://github.com/Shuaiwen-Cui/EASY-AI)\n\n"
                     "[License](LICENSE) · [SHA-256](SHA256SUMS)\n",
        "LICENSE": (HERE.parent / "LICENSE").read_text(encoding="utf-8"),
        "guide.zh.md": handbook(True, order, docs),
        "guide.en.md": handbook(False, order, docs),
    }
    for key in order:
        name, body, *_ = examples[key]
        entries["scripts/" + name] = body
    entries["SHA256SUMS"] = "".join(
        f"{sha256(body.encode('utf-8')).hexdigest()}  {name}\n" for name, body in entries.items()
    )
    # A stable timestamp, filename order and platform make clean rebuilds
    # comparable without including any working directory or machine metadata.
    with ZipFile(target, "w") as archive:
        for name, content in entries.items():
            info = ZipInfo("EASY-AI-python/" + name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content.encode("utf-8"), compress_type=ZIP_DEFLATED)


def on_post_build(config):
    destination = Path(config["site_dir"]) / FOLDER
    destination.mkdir(parents=True, exist_ok=True)
    for filename, body, *_ in examples.values():
        (destination / filename).write_bytes(body.encode("utf-8"))
    write_archive(config)
