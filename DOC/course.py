"""Build page-specific lesson assets and an accessible in-page reading path."""

import json
import math
import re
from html import escape, unescape
from pathlib import Path

from mkdocs.utils import get_relative_url

STOPS = (
    ("intuition", "看图找规律", "Explore"),
    ("derive", "动手推导", "Derive"),
    ("research", "读论文做验证", "Investigate"),
)

# These in-course labs use the ML section as their directory. Reuse their
# bilingual figure titles and prompts without duplicating cards in the course index.
ML_LABS = frozenset({
    "sampling", "residuals", "logodds", "ridgepath", "pairedboot",
    "nesting", "linkage", "geodesic", "dispatch",
    "kernellift", "multitest", "pseudolabel", "modelclinic",
    "diarysplit", "diaryslope", "diaryscore", "diarycut", "diaryvotes", "diaryaxis",
})

guides = {}
scene_guides = {}
finder = {}
hints = {}
course_questions = {}
course_resources = {}
figure_titles = {}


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
    # The first page of each teaching tab is its landing page. Lookup,
    # breadcrumbs and the site navigation use the same ownership of lessons.
    course_questions.clear()
    course_resources.clear()
    subjects = {}
    for index, section in enumerate(config["nav"][1:]):
        pages = next(iter(section.values()))
        for group in pages[1:]:
            for lesson in next(iter(group.values())):
                path = next(iter(lesson.values()))
                if path in subjects:
                    raise ValueError(f"Multiple subjects for {path}")
                subjects[path] = index
    finder.clear()
    finder.update(build_finder(config, subjects))
    hints.clear()
    for path in sorted(Path(__file__).with_name("hints").glob("*.json")):
        for slug, rows in json.loads(path.read_text(encoding="utf-8")).items():
            if slug in hints or not rows or not (Path(config["docs_dir"]) / f"{slug}.zh.md").is_file():
                raise ValueError(f"Invalid or repeated hint group {slug}")
            for pair in rows:
                if len(pair) != 2 or not all(isinstance(text, str) and text.strip() for text in pair):
                    raise ValueError(f"Missing bilingual cue in {slug}")
            hints[slug] = rows



def route_resources(catalog, subjects):
    """Reuse the illustrated reading paths and practice links in their own subjects."""
    bridges = {}
    for card in re.findall(r'<div class="atlas-bridge" markdown>\n(.*?)\n</div>', catalog, re.S):
        image, start, prior, derive, research = re.findall(r'\]\(([^)]+)\)', card)
        source = start.removeprefix("../").removesuffix("#intuition")
        if source not in subjects or source in bridges or [start, derive, research] != [
            f"../{source}#{section}" for section, *_ in STOPS
        ]:
            raise ValueError(f"Check the illustrated reading path for {source}")
        # The index and all five guides sit one level below the docs root.
        bridges[source] = (image, card.strip().splitlines()[-1])
    practice = {source: label for label, source in re.findall(
        r'^\[(:material-pencil-outline: .+?)\]\(\.\./([^)]+)#practice\)$', catalog, re.M
    )}
    if not bridges or not practice or not practice.keys() <= subjects.keys():
        raise ValueError("Check the reading paths and chapter exercises in the course index")
    return bridges, practice


def build_finder(config, subjects):
    """Keep the course index labels and A/B links tied to the actual chapters."""
    root = Path(config["docs_dir"])
    listings = {}
    for path in sorted(Path(__file__).with_name("finder").glob("*.json")):
        for key, record in json.loads(path.read_text(encoding="utf-8")).items():
            if key in listings or len(record) != 3 or not all(str(s).strip() for s in record):
                raise ValueError(f"Invalid figure labels for {key} in {path}")
            listings[key] = record
    figure_titles.clear()
    figure_titles.update(listings)
    data = {**guides, **scene_guides}
    if data.keys() != listings.keys():
        raise ValueError(f"Different questions and figure labels: {listings.keys() ^ data.keys()}")

    # Older copies of the book used numeric searches. Keep these aliases
    # independent of the displayed course titles and the current reading order.
    aliases = {f"BASICS/{n:02}.md": f"{n:02}" for n in range(1, 37)}
    aliases.update({
        "FOUNDATIONS/index.md": "04", "EXPERIMENTS/two-lines.md": "07",
        "MACHINE_LEARNING/descent.md": "08", "MACHINE_LEARNING/index.md": "10",
        "DEEP_LEARNING/index.md": "20", "DEEP_LEARNING/backprop.md": "21",
        "LLM/index.md": "29",
    })

    def lessons(language):
        catalog = (root / f"BASICS/index.{language}.md").read_text(encoding="utf-8")
        course_resources[language] = route_resources(catalog, subjects)
        topics = (root / f"TOPICS/index.{language}.md").read_text(encoding="utf-8")
        first = ("初识预测", "残差、均方误差与样本外风险如何联系？") if language == "zh" else (
            "First prediction", "How do residuals, MSE and test risk relate?"
        )
        yield "BASICS/first-model.md", "00", *first
        rows = re.findall(r'^\[(?:<b>.*?</b> )?\*\*(.*?)\*\* <span>(.*?)</span>\]\(\.\./([^)]+)\)', catalog, re.M)
        for title, question, url in rows:
            yield url, aliases.get(url, ""), title.replace(r"\*", "*"), question
        locale = 0 if language == "zh" else 1
        for source in subjects:
            key = Path(source).stem
            if source.startswith("MACHINE_LEARNING/") and key in ML_LABS:
                yield source, "", listings[key][locale], data[key]["question"][locale]
        for title, question, url in re.findall(r'<span class="study-label">([^<]+)</span>\s*### \[(.*?)\]\(([^)]+)\)', topics):
            yield "TOPICS/" + url, "", title, question

    book, visited = [], set()
    labels = list(lessons("zh")), list(lessons("en"))
    for cn, en in zip(course_resources["zh"], course_resources["en"]):
        if cn.keys() != en.keys():
            raise ValueError("Different reading paths or exercises across languages")
    if len(labels[0]) != len(labels[1]):
        raise ValueError("Different lesson counts")
    kinds = "|".join(re.escape(k) for k in ("ai-demo", *config["extra"]["course_components"]))
    for cn, en in zip(*labels):
        if cn[:2] != en[:2]:
            raise ValueError(f"Map entries differ: {cn} and {en}")
        source, number, _, _ = cn
        stage = subjects[source]
        course_questions[source] = (cn[3], en[3])
        path = source.removesuffix(".md")
        route = path.removesuffix("/index") + "/"
        page = (root / (path + ".zh.md")).read_text(encoding="utf-8")
        for kind, name in re.findall(rf'<div data-({kinds})="([a-z0-9-]+)"', page):
            lab = kind == "ai-demo"
            key = name if lab else kind + "-" + name
            if key in visited:
                raise ValueError(f"Repeated figure in the learning map: {key}")
            visited.add(key)
            question = data[key]
            cases = []
            for frame in question["frames"]:
                if lab:
                    x, mode, *names = frame
                    params = f"lab={key}&x={x}" + (f"&mode={mode}" if mode else "")
                else:
                    values, *names = frame
                    params = "scene=" + key + "." + ".".join(map(str, values))
                cases.append([params, *names[:2]])
            book.append(dict(key=key, route=route, stage=stage, number=number,
                             chapter=[cn[2], en[2]], label=listings[key],
                             question=question["question"], cases=cases))
    if visited != data.keys():
        raise ValueError(f"Check the learning map for {visited ^ data.keys()}")
    terms = []
    for path in sorted(Path(__file__).with_name("glossary").glob("*.json")):
        for entry in json.loads(path.read_text(encoding="utf-8")):
            name, anchor = entry["link"].split("#")
            dest = name.removesuffix(".md").removesuffix("/index") + "/#" + anchor
            terms.append(dict(id=entry["id"], link=dest,
                              names=[entry["zh"], entry["en"], *entry["aliases"]]))
    return {"diagrams": book, "terms": terms}


def figure_finder(zh, root):
    """Show three real questions, including clickable comparisons without JS."""
    by_key = {item["key"]: item for item in finder["diagrams"]}
    i = 0 if zh else 1
    cards = []
    for key in ("classification", "information-surprise", "dpo-trajectory"):
        item = by_key[key]
        path = root + item["route"]
        frames = "".join(
            f'<a href="{path}?{escape(row[0])}#figure-{key}"><b>{letter}</b> {escape(row[i+1])}</a>'
            for letter, row in zip("AB", item["cases"])
        )
        cards.append(
            f'<li class="ff-card ff-s{item["stage"]}">'
            f'<span>{escape(item["chapter"][i])}</span>'
            f'<a class="ff-open" href="{path}#figure-{key}">'
            f'<strong>{escape(item["label"][i])}</strong>{escape(item["question"][i])}</a>'
            f'<div class="ff-pair">{frames}</div></li>'
        )
    title = "找一幅图" if zh else "Find a diagram"
    hint = "点问题看动画，选 A 或 B 看定格。" if zh else "Open a question to play, or A and B to compare."
    path = root + ("../" if zh else "")
    return (
        f'<section id="find" class="figure-finder" aria-labelledby="ff-title" '
        f'data-root="{root}" data-index="{path}assets/figures.json">'
        f'<div class="ff-heading"><strong id="ff-title">{title}</strong><span>{hint}</span></div>'
        f'<ul class="ff-results" id="ff-results">{"".join(cards)}</ul></section>'
    )


def on_post_build(config):
    destination = Path(config["site_dir"]) / "assets/figures.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(finder, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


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
    roadmap = 'class="atlas-hero"' in html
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
    if 'class="ml-links"' in html:
        styles.append("ml")
    if roadmap:
        styles.append("roadmap")
    if 'class="figure-finder"' in html:
        styles.extend(["atlas", "finder"])
        scripts.append("finder")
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
                bundle = "algorithms" if demo.endswith("b") else lesson_bundle(int(match[1]))
                if bundle not in scripts:
                    scripts.append(bundle)
        if set(demos) & {"pipeline", "fitnet", "channels", "density", "patchmix", "pixelhead", "convgrad", "multiscale"}:
            scripts.append("workshop")
        if set(demos) & {"constraints", "game", "likelihood", "shift", "compare",
                         "reliance", "evidence", "routing", "transfer", "adversary"}:
            styles.append("principles")
            scripts.append("principles")
        if set(demos) & {"profile", "roofline", "prefetch", "collective", "sharding",
                         "pipelinepp", "recovery", "paging", "prefilling", "goodput"}:
            styles.extend(["principles", "infra"])
            scripts.append("infra")
        if ML_LABS.intersection(demos):
            styles.extend(["principles", "ml"])
            scripts.append("ml")
        if set(demos) & {"eigendrift", "riskpath", "normpath", "dualpath", "capacity", "functional", "digitshift"}:
            scripts.append("geometry")
        if set(demos) & {"matchmask", "flowmass", "hiddenmap", "surface", "depthflow", "attngrad", "digitnet", "adaptcnn"}:
            if "geometry" not in scripts:
                scripts.append("geometry")
            if set(demos) & {"digitnet", "adaptcnn"}:
                scripts.append("digittrace")
            scripts.append("network")
        if set(demos) & {"influence", "pairedgap", "adjointblock", "kernelstep", "fusionpath", "copies", "vaepath"}:
            if "geometry" not in scripts:
                scripts.append("geometry")
            scripts.append("connections")
        if set(demos) & {"targetmask", "prefpath", "corrstate", "horizon", "overlapgrad", "replaymem"}:
            if "geometry" not in scripts:
                scripts.append("geometry")
            scripts.append("courseviews")
        if set(demos) & {"initatlas", "fangain", "initaxes"}:
            if "geometry" not in scripts:
                scripts.append("geometry")
            scripts.append("initialization")
            styles.append("initialization")
        if "hiddenmap" not in demos:
            scripts.append("labs")
    if reading:
        styles.append("reading")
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
    if "hiddenmap" in demos:
        scripts.append("labs")
    return styles, scripts


def lesson_source(lesson):
    return re.sub(r"\.(?:zh|en)\.md$", ".md", lesson.file.src_uri)


def route_list(group, zh):
    """Use the sidebar as the sole source of lesson order and titles."""
    bridges, practice = course_resources["zh" if zh else "en"]
    blocks = ['<div class="route-list" markdown>']
    for lesson in group.children:
        source = lesson_source(lesson)
        prompt = course_questions[source][0 if zh else 1]
        title = escape(lesson.title).replace("*", "&#42;")
        entry = f"[**{title}** <span>{escape(prompt)}</span>](../{source})" + "{ .route-entry }"
        if source in bridges:
            image, steps = bridges[source]
            blocks.extend(['<div class="route-bridge" markdown>',
                           f"![]({image})", entry, steps, "</div>"])
        else:
            blocks.append(entry)
        if source in practice:
            blocks.append(f"[{practice[source]}](../{source}#practice)" + "{ .route-practice }")
    blocks.append("</div>")
    return "\n\n".join(blocks)


def on_page_markdown(markdown, *, page, config, **kwargs):
    """Keep manually assigned section IDs intact across languages."""
    source = lesson_source(page)
    if source.startswith("ROUTES/"):
        subject = Path(source).stem
        groups = page.parent.children[1:]
        starts = [lesson_source(g.children[0]) for g in groups]
        pattern = rf"<!-- {subject}-list (\S+) -->"
        if re.findall(pattern, markdown) != starts:
            raise ValueError(f"Keep the {subject} reading path in sidebar order")
        listings = {key: route_list(group, config.theme["language"] == "zh")
                    for key, group in zip(starts, groups)}
        markdown = re.sub(pattern, lambda m: listings[m[1]], markdown)
    page.shared_sections = set(re.findall(
        r'^#{2,5} .+?\{\s*#([a-zA-Z][\w-]*)\s*\}\s*$', markdown, re.M
    ))
    return markdown


def paired_headings(html, page):
    """Pair translated headings in reading order, preserving old permalinks."""
    count = 0

    def mark(match):
        nonlocal count
        # Extra algorithm panels have stable bilingual IDs. Keep all old section-N links.
        if match[1].startswith("algorithm-") or match[1] == "diary":
            return match[0]
        count += 1
        if match[1] in page.shared_sections or match[1].startswith(("term-", "terms-")):
            return match[0]
        alias = f"section-{count}"
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add(alias)
        return match[0] + f'<span class="section-alias" id="{alias}" aria-hidden="true"></span>'

    return re.sub(r'<h[2-5] id="([^"]+)">', mark, html)


def jump_group(key, title, targets, zh):
    """Keep one direct link or offer a list of named destinations."""
    if len(targets) == 1:
        return f'<a href="#{targets[0][0]}">{title}</a>'
    close = "关闭" if zh else "Close"
    items = "".join(f'<a href="#{anchor}">{escape(name)}</a>' for anchor, name in targets)
    return (f'<button type="button" class="jump-open" popovertarget="jump-{key}">{title}</button>'
            f'<span class="jump-list" id="jump-{key}" popover="auto" role="group" aria-label="{title}">'
            f'<strong>{title}</strong>'
            f'<button type="button" popovertarget="jump-{key}" popovertargetaction="hide" '
            f'aria-label="{close}">×</button>{items}</span>')


def example_titles(html, page, zh):
    # Some pairs of code blocks share one heading but test different claims.
    pairs = {
        "BASICS/09.md": (("分类概率", "交叉熵的梯度"), ("Class probabilities", "Cross-entropy gradients")),
        "DEEP_LEARNING/index.md": (("中心差分", "自动微分"), ("Central differences", "Automatic differentiation")),
        "EXPERIMENTS/two-lines.md": (("比较两条直线", "最小二乘拟合"), ("Compare two lines", "Least squares")),
    }
    if lesson_source(page) in pairs:
        return pairs[lesson_source(page)][0 if zh else 1]
    names = []
    for m in re.finditer(r'<h[1-5] [^>]+>(.*?)</h[1-5]>|<div class="language-python highlight"', html, re.S):
        if m[1] is not None:
            heading = unescape(re.sub("<[^>]+>", "", m[1])).rstrip("¶").strip()
        else:
            names.append(heading)
    return names


def lesson_stops(html, page, zh, components):
    """Create addressable figures, quizzes and code examples from the article."""
    keys = "|".join(re.escape(s) for s in ("ai-demo", *components))
    figures = []
    links = []
    shortcuts = []

    def mark_figure(m):
        kind, name = m.groups()
        slug = name if kind == "ai-demo" else f"{kind}-{name}"
        anchor = "figure-" + slug
        if anchor in figures:
            raise ValueError(f"Duplicate diagram on {page.url}: {slug}")
        figures.append(anchor)
        links.append((anchor, figure_titles[slug][0 if zh else 1]))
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
    shortcuts.append(jump_group("figures", "动画" if zh else "Animations", links, zh))
    for css, anchor, cn, en in [
        ("ai-quiz", "quiz", "自测", "Quiz"),
        ("language-python highlight", "run-example", "复算", "Python"),
    ]:
        token = f'<div class="{css}"'
        total = html.count(token)
        if not total:
            continue
        parts = html.split(token)
        if total == 1:
            names = [cn if zh else en]
        elif anchor == "quiz":
            names = [unescape(re.sub("<[^>]+>", "", re.search(r"<strong>(.*?)</strong>", part, re.S)[1]))
                     for part in parts[1:]]
        else:
            names = example_titles(html, page, zh)
        if len(names) != total or len(set(names)) != total:
            raise ValueError(f"Missing or repeated {anchor} shortcut titles on {page.url}")
        for i in range(1, total + 1):
            stop = anchor if i == 1 else f"{anchor}-{i}"
            links.append((stop, names[i - 1]))
            parts[i] = f'<div id="{stop}" class="{css}"' + parts[i]
        shortcuts.append(jump_group(anchor, cn if zh else en, links[-total:], zh))
        html = "".join(parts)
    if '<div data-practice="' in html:
        if '<h2 id="practice">' not in html:
            raise ValueError(f"Missing #practice heading on {page.url}")
        links.append(("practice", "章末练习" if zh else "Practice"))
        shortcuts.append(jump_group("practice", links[-1][1], links[-1:], zh))
        variants = ("practice-2", "practice-3")
        aliases = "".join(
            f'<span class="practice-alias" aria-hidden="true" id="{key}"></span>' for key in variants
        )
        html = html.replace('<h2 id="practice">', '<h2 id="practice">' + aliases, 1)
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.update(variants)
    if page.present_anchor_ids is not None:
        page.present_anchor_ids.update(key for key, _ in links)
    return html, "".join(shortcuts)



def quiz_hints(html, page, zh):
    """Keep a first step and a printable worked answer with every question."""
    slug = page.url.removeprefix("zh/").rstrip("/")
    if "/" not in slug:
        slug += "/index"
    notes = hints.get(slug, [])
    total = html.count('class="ai-quiz"')
    if total != len(notes):
        raise ValueError(f"Expected {total} quiz hints on {page.url}, found {len(notes)}")
    if not total:
        return html
    index = 0

    def attach(m):
        nonlocal index
        hint = escape(notes[index][0 if zh else 1])
        index += 1
        choices = re.findall(r'<button ([^>]*data-correct="true"[^>]*)>([^<]*)</button>', m[0])
        if len(choices) != 1:
            raise ValueError(f"Expected one answer to {slug} question {index}")
        attrs, answer = choices[0]
        reason = re.search(r'data-why="([^"]+)"', attrs)
        if not reason:
            raise ValueError(f"Explain the answer to {slug} question {index}")
        nudge = "第一步" if zh else "First step"
        label = "参考答案" if zh else "Answer"
        # The original text is already escaped inside attributes. Decode and
        # re-escape when changing contexts from attribute to element content.
        key = escape(unescape(answer))
        why = escape(unescape(reason[1]))
        return (
            m[1] + f'<span class="quiz-tip" id="hint-{index}"><b>{nudge}</b> {hint}</span>'
            + m[2] + f'<span class="quiz-key"><b>{label} · {key}</b> {why}</span></div>'
        )

    # Markdown may wrap a raw quiz after a table in a paragraph and turn
    # the break before its output into a hard line break. Normalize only
    # those quiz wrappers. A div cannot be a child of a paragraph.
    html = re.sub(r'<p>(<div id="quiz(?:-\d+)?" class="ai-quiz"(?:(?!</div>).)*?)'
                  r'(?:<br />\s*)?(<output aria-live="polite"></output>)</p>\s*</div>',
                  r'\1\2</div>', html, flags=re.S)
    html = re.sub(r'(<div id="quiz(?:-\d+)?" class="ai-quiz"(?:(?!</div>).)*?)'
                  r'(<output aria-live="polite"></output>)\s*</div>', attach, html, flags=re.S)
    if total != index:
        raise ValueError(f"Missing hint associations on {page.url} ({index}/{total})")
    return html


def on_page_content(html, *, page, config, **kwargs):
    """Add a compact route to each lesson. All text stays visible and printable."""
    zh = config.theme["language"] == "zh"
    if "<!-- easy-ai-finder -->" in html:
        root = get_relative_url("./", page.url.removeprefix("zh/"))
        html = html.replace("<!-- easy-ai-finder -->", figure_finder(zh, root))
        if page.present_anchor_ids is not None:
            page.present_anchor_ids.add("find")
    html = paired_headings(html, page)
    html, stops = lesson_stops(html, page, zh, config["extra"]["course_components"])
    html = quiz_hints(html, page, zh)
    long_lesson = all(f'<h2 id="{key}"' in html for key, *_ in STOPS)
    if not long_lesson and not stops:
        return html
    label = "本讲导航" if zh else "Lesson navigation"
    glossary = get_relative_url("BASICS/terms/", page.url.removeprefix("zh/"))
    lookup = "查概念" if zh else "Glossary"
    stops += f'<a href="{glossary}" class="lex-launch">{lookup}</a>'
    if not long_lesson:
        tab = page.ancestors[-1]
        index = get_relative_url(tab.children[0].url, page.url)
        parent = escape(tab.title)
        nav = (f'<nav class="lesson-path" aria-label="{label}">'
               f'<span><a href="{index}">{parent}</a>　/　{escape(page.title)}</span>'
               f'<span>{stops}</span></nav>\n')
        return html.replace('<h1 ', nav + '<h1 ', 1)

    steps = STOPS
    if ("PRINCIPLES/" in page.url or "INFRA/" in page.url
            or page.url.rstrip("/").split("/")[-1] in ML_LABS):
        steps = (*STOPS[:2], ("research", "换条件再想", "Change one assumption"))
    links = "".join(
        f'<a href="#{key}">{cn if zh else en}</a>'
        for key, cn, en in steps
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
