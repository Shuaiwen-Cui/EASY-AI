"""Build page-specific lesson assets and an accessible in-page reading path."""

import re
from html import escape

from mkdocs.utils import get_relative_url

STOPS = (
    ("intuition", "看图找规律", "Explore"),
    ("derive", "动手推导", "Derive"),
    ("research", "读论文做验证", "Investigate"),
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
    if "arithmatex" in html:
        scripts.append("mathjax")
        if extra.get("math_bundle"):
            scripts.append(extra["math_bundle"])
    if reading:
        styles.append("atlas")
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
    styles.extend(components)
    scripts.extend(components)
    return styles, scripts


def lesson_links(html, page, zh):
    """Make the diagram, question and Python example addressable without JS."""
    demos = re.findall(r'<div data-ai-demo="([a-z0-9]+)"', html)
    if not demos:
        return html
    if len(set(demos)) != len(demos):
        raise ValueError(f"Duplicate diagram name on {page.url}")
    html = re.sub(r'<div data-ai-demo="([a-z0-9]+)"',
                  r'<div id="figure-\1" data-ai-demo="\1"', html)
    html = html.replace('<div class="ai-quiz"', '<div id="quiz" class="ai-quiz"', 1)
    html = html.replace('<div class="language-python highlight"',
                        '<div id="run-example" class="language-python highlight"', 1)
    label = "本讲导航" if zh else "Lesson navigation"
    index = get_relative_url("BASICS/", page.url.removeprefix("zh/"))
    links = [
        ("figure-" + name, ("图 " if zh else "Fig. ") + str(i))
        for i, name in enumerate(demos, 1)
    ]
    if 'id="quiz"' in html:
        links.append(("quiz", "自测" if zh else "Quiz"))
    if 'id="run-example"' in html:
        links.append(("run-example", "复算" if zh else "Python"))
    # MkDocs collected the source IDs just before this hook. Include the
    # generated targets in its subsequent cross-page validation as well.
    if page.present_anchor_ids is not None:
        page.present_anchor_ids.update(key for key, _ in links)
    stops = "".join(f'<a href="#{key}">{text}</a>' for key, text in links)
    parent = "基础篇" if zh else "Foundations"
    nav = (f'<nav class="lesson-path" aria-label="{label}">'
           f'<span><a href="{index}">{parent}</a>　/　{escape(page.title)}</span>'
           f'<span>{stops}</span></nav>\n')
    return html.replace('<h1 ', nav + '<h1 ', 1)


def on_page_content(html, *, page, config, **kwargs):
    """Link the three stages of a long lesson without hiding any content."""
    zh = config.theme["language"] == "zh"
    html = lesson_links(html, page, zh)
    if not all(f'<h2 id="{key}"' in html for key, *_ in STOPS):
        return html
    label = "本讲阅读路线" if zh else "Reading path"
    links = "".join(
        f'<a href="#{key}"><span>{i:02}</span>{cn if zh else en}</a>'
        for i, (key, cn, en) in enumerate(STOPS, 1)
    )
    marker = '<h2 id="intuition"'
    rail = f'<nav class="study-path" aria-label="{label}">{links}</nav>\n'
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
