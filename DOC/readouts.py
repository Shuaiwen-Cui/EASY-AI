"""Pair the exact source shown in a lesson with its reviewed reference output.

Build time is purely static. Only the separate test suite runs examples.
"""

import ast
from hashlib import sha256
from html import escape, unescape
import json
from pathlib import Path
import re

from mkdocs.utils import get_relative_url

HERE = Path(__file__).resolve().parent
FENCE = re.compile(r"^(?P<marker>`{3,}|~{3,})[ \t]*(?:python(?:3)?|py)\b[^\n]*\n"
                   r"(?P<body>.*?)^(?P=marker)[ \t]*$", re.M | re.S | re.I)
BLOCK = re.compile(r'<div id="(run-example(?:-\d+)?)" (class="language-python highlight">'
                   r'<pre>.*?<code>(.*?)</code></pre></div>)', re.S)
FOLDER = "assets/python"
examples = {}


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
            f'<a href="#{stop}">{view}</a></div>'
            f'<div {match[2]}</div>'
            f'<section id="{stop}" class="py-output" aria-labelledby="label-{stop}">'
            f'<div class="py-strip"><strong id="label-{stop}">{label}</strong>'
            f'<a href="#{script_id}">{back}</a></div>'
            f'<pre tabindex="0" aria-label="{label}"><samp>{shown}</samp></pre>'
            f'<p class="py-note"><b>{focus}</b> {note}</p>'
            f'<p class="py-run"><span>{"本地运行" if zh else "Run locally"}</span>'
            f'<code>python {filename}</code></p></section>'
        )

    updated = BLOCK.sub(render, html)
    if count != html.count('class="language-python highlight"'):
        raise ValueError(f"Unexpected Python block markup on {page.url}")
    return updated


def on_post_build(config):
    destination = Path(config["site_dir"]) / FOLDER
    destination.mkdir(parents=True, exist_ok=True)
    for filename, body, *_ in examples.values():
        (destination / filename).write_bytes(body.encode("utf-8"))
