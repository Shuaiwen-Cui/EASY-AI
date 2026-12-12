"""Build page-specific lesson assets and an accessible in-page reading path."""

import re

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


def on_page_content(html, *, config, **kwargs):
    """Link the three stages of a long lesson without hiding any content."""
    if not all(f'<h2 id="{key}"' in html for key, *_ in STOPS):
        return html
    zh = config.theme["language"] == "zh"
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
