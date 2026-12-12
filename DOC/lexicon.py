"""Build a static bilingual terminology index and a few links in each lesson.

Each source record contains both languages. No user text or remote service
is needed to look up a word, and the links work without JavaScript.
"""

import json
import re
from html import escape
from pathlib import Path

from mkdocs.utils import get_relative_url

ROOT = Path(__file__).resolve().parent / "glossary"
GROUPS = {
    "intro": ("数据与数学", "Data and math"),
    "classical": ("建模与评估", "Models and evaluation"),
    "neural": ("神经网络", "Neural networks"),
    "systems": ("语言、决策与系统", "Language, decisions and systems"),
}
MARKER = "<!-- easy-ai-glossary -->"
TERM_PATH = "BASICS/terms/"
# Some common words have several meanings even within this book. They are
# searchable but do not become automatic inline links.
BROAD = {"model", "shape", "sample", "parameter", "label", "gate", "rank",
         "expectation", "token", "latency", "position", "sampling", "kernel",
         "threshold", "temperature", "feature", "bias", "weight", "variance"}
# Avoid inferring a metric from "recall the previous step" or confusing
# permuting image patches with reranking retrieved documents.
CONTEXT = {
    "precision": {"BASICS/11/", "MACHINE_LEARNING/", "TOPICS/rag/"},
    "recall": {"BASICS/11/", "MACHINE_LEARNING/", "TOPICS/rag/"},
    "stride": {"BASICS/25/", "BASICS/26/"},
    "reranking": {"TOPICS/rag/"},
}
groups, patterns = {}, {}


def load_terms(key):
    path = ROOT / (key + ".json")
    entries = json.loads(path.read_text(encoding="utf-8"))
    for item in entries:
        if set(item) != {"id", "zh", "en", "definition", "example", "pitfall", "aliases", "link"}:
            raise ValueError(f"{path} has an invalid entry: {item.get('id')}")
        if not re.fullmatch(r"[a-z][a-z0-9-]*", item["id"]):
            raise ValueError(f"Invalid term: {item['id']}")
        if not re.fullmatch(r"[A-Za-z0-9_-]+/[A-Za-z0-9_-]+\.md#[a-z0-9-]+", item["link"]):
            raise ValueError(f"Missing local explanation: {item['id']}")
        for field in ("definition", "example", "pitfall"):
            pair = item[field]
            if not isinstance(pair, list) or len(pair) != 2 or not all(s.strip() for s in pair):
                raise ValueError(f"Missing translation: {item['id']} {field}")
        if not isinstance(item["aliases"], list) or not all(item[k].strip() for k in ("zh", "en")):
            raise ValueError(f"Missing terms: {item['id']}")
    return entries


def on_pre_build(**kwargs):
    # Reload on every build, including live preview after a definition changes.
    groups.clear()
    ids = set()
    by_language = {"zh": {}, "en": {}}
    for key in GROUPS:
        entries = groups[key] = load_terms(key)
        for item in entries:
            slug = item["id"]
            if slug in ids:
                raise ValueError(f"Duplicate term: {slug}")
            ids.add(slug)
            if slug in BROAD:
                continue
            for lang, lookup in by_language.items():
                name = item[lang]
                if len(name) >= (2 if lang == "zh" else 4):
                    lookup[name.lower()] = slug
                for alias in item["aliases"]:
                    if re.fullmatch(r"[A-Z][A-Za-z0-9@-]{2,10}", alias) and sum(c.isupper() for c in alias) >= 2:
                        lookup[alias.lower()] = slug
    for lang, lookup in by_language.items():
        han, latin = [], []
        for name in sorted(lookup, key=len, reverse=True):
            (han if re.search(r"[\u3400-\u9fff]", name) else latin).append(re.escape(name))
        parts = han + [r"(?<![a-z0-9_])(?:" + "|".join(latin) + r")(?![a-z0-9_])"]
        patterns[lang] = (re.compile("|".join(parts), re.I), lookup)


def course_link(address):
    page, key = address.split("#")
    target = page.removesuffix(".md").removesuffix("/index") + "/"
    return get_relative_url(target, TERM_PATH) + "#" + key


def render_entry(item, lang, key):
    zh = lang == "zh"
    i = 0 if zh else 1
    alt = "en" if zh else "zh"
    anchor = "term-" + item["id"]
    words = " · ".join(escape(w) for w in item["aliases"])
    name = escape(item[lang])
    other = escape(item[alt])
    definition, example, trap = (escape(item[f][i]) for f in ("definition", "example", "pitfall"))
    ex, caution, more = ("例子", "易混点", "回到讲解") if zh else ("Example", "Watch for", "Open lesson")
    address = escape(course_link(item["link"]))
    return (
        f'<section class="lex-entry" data-family="{key}" aria-labelledby="{anchor}">'
        f'<h3 id="{anchor}"><a href="#{anchor}">{name}</a>'
        f' <span lang="{alt}">{other}</span></h3>'
        f'<p class="lex-alias">{words}</p>'
        f'<p class="lex-def">{definition}</p>'
        f'<p class="lex-eg"><b>{ex}</b> {example}</p>'
        f'<p class="lex-note"><b>{caution}</b> {trap}</p>'
        f'<a class="lex-go" href="{address}">{more} <span aria-hidden="true">→</span></a>'
        '</section>'
    )


def on_page_markdown(markdown, *, config, **kwargs):
    if MARKER not in markdown:
        return markdown
    lang = config.theme["language"]
    index = 0 if lang == "zh" else 1
    parts = ['<section class="lex-directory">']
    for key, entries in groups.items():
        parts.append(f'<h2 id="terms-{key}">{GROUPS[key][index]}</h2>')
        parts.extend(render_entry(item, lang, key) for item in entries)
    parts.append("</section>")
    return markdown.replace(MARKER, "\n".join(parts))


# Add unobtrusive help to the first occurrences of unambiguous operators.
# Match the TeX source only in display math. No modifications inside MathJax.
SYMBOLS = {
    "binom": ("combinations", "C(n,k)", "组合数", "Combinations"),
    "sum": ("summation", "∑", "逐项相加", "Summation"),
    "prod": ("product-symbol", "∏", "逐项相乘", "Product"),
    "partial": ("partial-derivative", "∂", "偏导数", "Partial derivative"),
    "nabla": ("gradient", "∇", "梯度", "Gradient"),
    "top": ("transpose", "Aᵀ", "转置", "Transpose"),
    "ln": ("logarithm", "ln", "自然对数", "Natural log"),
    "log": ("logarithm", "log", "对数", "Logarithm"),
    "exp": ("exponential", "exp", "指数函数", "Exponential"),
}
OPERATOR = re.compile(r"\\([A-Za-z]+)")


def explain_symbols(html, target, lang):
    used = set()
    label = "读符号" if lang == "zh" else "Notation"
    slots = 2

    def caption(match):
        nonlocal slots
        if not slots:
            return match[0]
        items = []
        for token in OPERATOR.findall(match[1]):
            if token not in SYMBOLS:
                continue
            key, symbol, zh, en = SYMBOLS[token]
            if key in used:
                continue
            used.add(key)
            text = zh if lang == "zh" else en
            items.append(
                f'<a class="lex-sign" href="{target}#term-{key}">'
                f'<b aria-hidden="true">{symbol}</b> {text}</a>'
            )
            if len(items) >= 2:
                break
        if not items:
            return match[0]
        slots -= 1
        return (match[0] + f'<span class="lex-notation"><span>{label}</span>'
                + "".join(items) + "</span>")

    return re.sub(r'<div class="arithmatex">(.*?)</div>', caption, html, flags=re.S)


def on_page_content(html, *, page, config, **kwargs):
    # Only regular lesson paragraphs, never a link, title, code block, formula,
    # control or quiz. Limit the number of links to preserve reading flow.
    if 'class="lex-launch"' not in html:
        return html
    lang = config.theme["language"]
    source = page.url.removeprefix("zh/")
    target = get_relative_url(TERM_PATH, source)
    pattern, lookup = patterns[lang]
    known = set()

    def annotate(match):
        if len(known) >= 5:
            return match[0]
        chunk = match[1]
        for token in pattern.finditer(chunk):
            slug = lookup.get(token[0].lower())
            if not slug or slug in known:
                continue
            if slug in CONTEXT and source not in CONTEXT[slug]:
                continue
            if slug == "vector" and source == "BASICS/13/":
                continue
            known.add(slug)
            link = f'<a class="lex-hint" href="{target}#term-{slug}">{token[0]}</a>'
            return '<p>' + chunk[:token.start()] + link + chunk[token.end():]
        return match[0]

    marked = re.sub(r"<p>([^<&]+)", annotate, html)
    return explain_symbols(marked, target, lang)
