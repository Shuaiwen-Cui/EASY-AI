"""Build page-specific lesson assets and an accessible in-page reading path."""

import json
import math
import re
from html import escape
from pathlib import Path

from mkdocs.utils import get_relative_url

STOPS = (
    ("intuition", "看图找规律", "Explore"),
    ("derive", "动手推导", "Derive"),
    ("research", "读论文做验证", "Investigate"),
)

guides = {}
scene_guides = {}


def on_config(config):
    """Read each comparison once per build, including after a watch rebuild."""
    guides.clear()
    scene_guides.clear()
    directory = Path(__file__).with_name("guides")
    for path in sorted((directory / "scenes").glob("*.json")):
        for name, data in json.loads(path.read_text(encoding="utf-8")).items():
            if name in scene_guides or not re.fullmatch(r"[a-z][a-z0-9]*-[a-z0-9-]+", name):
                raise ValueError(f"Duplicate or invalid scene comparison {name}: {path}")
            for label in ("question", "insight"):
                if len(data[label]) != 2 or not all(isinstance(v, str) and v.strip() for v in data[label]):
                    raise ValueError(f"Missing bilingual {label}: {name}")
            a, b = data["frames"]
            for values, cn, en, result_cn, result_en in (a, b):
                if not 1 <= len(values) <= 16 or any(type(n) is not int or abs(n)>10**8 for n in values):
                    raise ValueError(f"Invalid scene values for {name}")
                if not all(isinstance(v, str) and v.strip() for v in (cn, en, result_cn, result_en)):
                    raise ValueError(f"Incomplete comparison for {name}")
            if len(a[0]) != len(b[0]) or sum(x!=y for x, y in zip(a[0], b[0])) != 1:
                raise ValueError(f"Change one scene control at a time in {name}")
            scene_guides[name] = data
    for path in sorted(directory.glob("*.json")):
        for name, data in json.loads(path.read_text(encoding="utf-8")).items():
            if name in guides or not re.fullmatch(r"[a-z0-9]+", name):
                raise ValueError(f"Duplicate or invalid comparison {name} in {path}")
            for label in ("question", "insight"):
                if len(data[label]) != 2 or not all(data[label]):
                    raise ValueError(f"Missing bilingual {label} for {name}")
            a, b = data["frames"]
            if (a[0] == b[0]) == (a[1] == b[1]):
                raise ValueError(f"Change one control at a time in {name}")
            for x, mode, cn, en, result_cn, result_en in (a, b):
                if not math.isfinite(x) or not isinstance(mode, int) or mode < 0:
                    raise ValueError(f"Invalid frame in {name}")
                if not all((cn, en, result_cn, result_en)):
                    raise ValueError(f"Incomplete comparison for {name}")
            guides[name] = data


def comparison(name, zh):
    """Two fully readable cases become controls when the lesson player loads."""
    scene = name in scene_guides
    data = scene_guides[name] if scene else guides[name]
    i = 0 if zh else 1
    question = escape(data["question"][i])
    insight = escape(data["insight"][i])
    choices = []
    for letter, row in zip("AB", data["frames"]):
        if scene:
            state, *labels = row
            attributes = 'data-values="' + ".".join(map(str, state)) + '"'
        else:
            x, mode, *labels = row
            attributes = f'data-point="{x}" data-mode="{mode}"'
        setting, result = escape(labels[i]), escape(labels[2+i])
        choices.append(
            f'<span class="pair-option" {attributes}>'
            f'<i>{letter}</i><span>{setting}<b>{result}</b></span></span>'
        )
    return (
        f'<section class="frame-pair" aria-labelledby="compare-{name}">'
        f'<strong id="compare-{name}">{question}</strong>'
        f'<div class="pair-choices">{"".join(choices)}</div>'
        f'<div class="pair-note">{insight}</div></section>'
    )


def lesson_bundle(number):
    if number <= 10 or number == 29:
        return "intro"
    if number <= 18:
        return "classical"
    if number <= 27:
        return "neural"
    return "systems"


def page_assets(html, extra):
    """Return the ordered CSS and JS dependencies of an already rendered article."""
    styles, scripts = [], []
    demos = re.findall(r'data-ai-demo="([a-z0-9]+)"', html)
    reading = "data-reading" in html
    components = {
        key: dependency for key, dependency in extra["course_components"].items()
        if re.search(rf'\bdata-{re.escape(key)}(?=[\s=>])', html)
    }
    if demos or reading or components:
        scripts.append("motion")
    if "arithmatex" in html:
        scripts.append("mathjax")
        if extra.get("math_bundle"):
            scripts.append(extra["math_bundle"])
    if reading:
        styles.append("atlas")
    if 'class="lex-launch"' in html or 'class="lex-directory"' in html:
        styles.append("terms")
        scripts.append("terms")
    if 'class="py-output"' in html:
        styles.append("readouts")
        scripts.append("readouts")
    if "study-" in html:
        styles.append("study")
    if demos or 'class="ai-quiz"' in html:
        styles.append("labs")
        scripts.append("questions")
    if demos or reading or "models" in components.values():
        scripts.append("models")
    if demos:
        if "activation" in demos:
            scripts.append("activation")
        scripts.append("diagrams")
        for demo in demos:
            match = re.fullmatch(r"b(\d\d)[a-z]?", demo)
            if match:
                bundle = lesson_bundle(int(match[1]))
                if bundle not in scripts:
                    scripts.append(bundle)
        scripts.append("labs")
    if reading:
        scripts.append("reading")
    practice = re.search(r'<div data-practice="(\d+)">', html)
    if practice:
        chapter = int(practice[1])
        if not 1 <= chapter <= 12:
            raise ValueError(f"Unknown chapter {chapter}")
        track = ("intro", "classical", "neural", "systems")[(chapter - 1) // 3]
        styles.append("practice")
        scripts.extend([f"practice/{track}", "practice"])
    if components:
        styles.append("scenes")
        scripts.append("scenes")
    styles.extend(components)
    scripts.extend(components)
    return styles, scripts


def on_page_markdown(markdown, *, page, **kwargs):
    """Keep manually assigned section IDs intact across languages."""
    page.shared_sections = set(re.findall(
        r'^#{2,5} .+?\{\s*#([a-zA-Z][\w-]*)\s*\}\s*$', markdown, re.M
    ))
    return markdown


def paired_headings(html, page):
    """Pair translated headings in reading order, preserving old permalinks."""
    count = 0

    def mark(match):
        nonlocal count
        count += 1
        if match[1] in page.shared_sections or match[1].startswith(("term-", "terms-")):
            return match[0]
        alias = f"section-{count}"
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add(alias)
        return match[0] + f'<span class="section-alias" id="{alias}" aria-hidden="true"></span>'

    return re.sub(r'<h[2-5] id="([^"]+)">', mark, html)


def numbered_stops(html, page, zh, components):
    """Create addressable figures, quizzes and code examples from the article."""
    keys = "|".join(re.escape(s) for s in ("ai-demo", *components))
    figures = []
    links = []

    def mark_figure(m):
        kind, name = m.groups()
        slug = name if kind == "ai-demo" else f"{kind}-{name}"
        anchor = "figure-" + slug
        if anchor in figures:
            raise ValueError(f"Duplicate diagram on {page.url}: {slug}")
        figures.append(anchor)
        links.append((anchor, ("图 " if zh else "Fig. ") + str(len(figures))))
        return f'<div id="{anchor}" data-{kind}="{name}"'

    html = re.sub(rf'<div data-({keys})="([a-z0-9-]+)"', mark_figure, html)
    if not figures:
        return html, ""

    html = re.sub(
        r'(<div id="figure-[a-z0-9]+" data-ai-demo="([a-z0-9]+)"[^>]*>)(?=</div>)',
        lambda m: m[1] + comparison(m[2], zh), html
    )

    # Standalone players rebuild their contents on mount. Keep the static
    # teaching material just outside the player so it survives remounts.
    def after_scene(match):
        name = match[1]
        if name not in scene_guides:
            raise ValueError(f"Missing comparison for {name} on {page.url}")
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add("compare-" + name)
        return match[0] + f'<div class="scene-guide">{comparison(name, zh)}</div>'

    html = re.sub(r'<div id="figure-([a-z][a-z0-9]*-[a-z0-9-]+)"[^>]*>[^<]*</div>',
                  after_scene, html)
    for css, anchor, cn, en in [
        ("ai-quiz", "quiz", "自测", "Quiz"),
        ("language-python highlight", "run-example", "复算", "Python"),
    ]:
        token = f'<div class="{css}"'
        total = html.count(token)
        parts = html.split(token)
        for i in range(1, total + 1):
            stop = anchor if i == 1 else f"{anchor}-{i}"
            number = f" {i}" if total > 1 else ""
            links.append((stop, (cn if zh else en) + number))
            parts[i] = f'<div id="{stop}" class="{css}"' + parts[i]
        html = "".join(parts)
    if '<div data-practice="' in html:
        if '<h2 id="practice">' not in html:
            raise ValueError(f"Missing #practice heading on {page.url}")
        links.append(("practice", "章末练习" if zh else "Practice"))
        variants = ("practice-2", "practice-3")
        aliases = "".join(
            f'<span class="practice-alias" aria-hidden="true" id="{key}"></span>' for key in variants
        )
        html = html.replace('<h2 id="practice">', '<h2 id="practice">' + aliases, 1)
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.update(variants)
    if page.present_anchor_ids is not None:
        page.present_anchor_ids.update(key for key, _ in links)
    stops = "".join(f'<a href="#{key}">{text}</a>' for key, text in links)
    return html, stops


def on_page_content(html, *, page, config, **kwargs):
    """Add a compact route to each lesson. All text stays visible and printable."""
    zh = config.theme["language"] == "zh"
    html = paired_headings(html, page)
    html, stops = numbered_stops(html, page, zh, config["extra"]["course_components"])
    long_lesson = all(f'<h2 id="{key}"' in html for key, *_ in STOPS)
    if not long_lesson and not stops:
        return html
    label = "本讲导航" if zh else "Lesson navigation"
    glossary = get_relative_url("BASICS/terms/", page.url.removeprefix("zh/"))
    lookup = "查概念" if zh else "Glossary"
    stops += f'<a href="{glossary}" class="lex-launch">{lookup}</a>'
    if not long_lesson:
        index = get_relative_url("BASICS/", page.url.removeprefix("zh/"))
        parent = "基础篇" if zh else "Foundations"
        nav = (f'<nav class="lesson-path" aria-label="{label}">'
               f'<span><a href="{index}">{parent}</a>　/　{escape(page.title)}</span>'
               f'<span>{stops}</span></nav>\n')
        return html.replace('<h1 ', nav + '<h1 ', 1)

    links = "".join(
        f'<a href="#{key}"><span>{i:02}</span>{cn if zh else en}</a>'
        for i, (key, cn, en) in enumerate(STOPS, 1)
    )
    marker = '<h2 id="intuition"'
    rail = (f'<nav aria-label="{label}"><div class="study-path">{links}</div>'
            f'<div class="study-shortcuts">{stops}</div></nav>\n')
    return html.replace(marker, rail + marker, 1)


def on_page_context(context, *, page, config, **kwargs):
    styles, scripts = page_assets(page.content or "", config["extra"])
    context["lesson_styles"] = [f"stylesheets/{name}.css" for name in styles]
    context["lesson_scripts"] = [f"javascripts/{name}.js" for name in scripts]
    return context


def on_post_page(output, **kwargs):
    # Static i18n already links the exact translated article and lists both
    # alternatives in the root sitemap. Material interprets alternate <link>
    # URLs as language roots and would fetch a nonexistent sitemap in each
    # chapter. Keep the relationship on the visible language links instead.
    output = re.sub(r'<link rel="alternate" [^>]*\bhreflang="[^"]+"[^>]*>', "", output)
    return re.sub(r'<a (?=[^>]*\bhreflang="[^"]+")(?=[^>]*\bclass="md-select__link")',
                  '<a rel="alternate" ', output)
