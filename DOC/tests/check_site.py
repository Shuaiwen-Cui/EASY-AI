"""Check the generated bilingual site without a browser, network or extra packages."""

import argparse
from collections import Counter
from functools import lru_cache
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from zipfile import ZipFile
from urllib.parse import parse_qs, unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
BASE = "https://local.invalid/"
problems = []


@lru_cache(maxsize=None)
def site_file(filename):
    return (SITE / filename).is_file()


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.name = path.relative_to(SITE).as_posix()
        self.ids = set()
        self.links = set()
        self.article = False
        self.route_depth = 0
        self.catalog = []
        self.exercise_links = []
        self.reading_paths = []
        self.dl_links = []
        self.in_dl_next = False
        self.footer_next = None
        self.diary_links = []
        self.lang = ""
        self.demos = []
        self.quizzes = []
        self.tips = 0
        self.answer_keys = 0
        self.feedback = set()
        self.scripts = []
        self.languages = {}
        self.bookmarks = []
        self.sources = set()
        self.downloads = []
        self.references = []
        self.capturing_output = False
        self.pair_frames = []
        self.pair_scenes = []
        self.signs = []
        self.math = 0
        self.heading = 0
        self.sections = []
        self.practice = None
        self.stops = set()
        html = path.read_text(encoding="utf-8")
        self.check('<p><div id="quiz' not in html, "quiz nested in a paragraph")
        self.check(not re.search(r'>\s*(?:[0-3]\d|(?:主线|进阶|Core|Further) \d+)\s+·\s'
                                 r'|<a href="#(?:figure-|quiz|run-example)[^"]*">'
                                 r'(?:Fig\.|图|自测|Quiz|复算|Python) \d+</a>',
                                 html), "use named course and navigation labels")
        self.feed(html)
        self.close()

    def check(self, condition, msg):
        if not condition:
            problems.append(f"{self.name}: {msg}")

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        if "id" in a:
            self.check(a["id"] not in self.ids, f"duplicate id {a['id']}")
            self.ids.add(a["id"])
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "article":
            self.article = True
        if tag == "div" and "dl-next" in classes:
            self.in_dl_next = True
        if self.in_dl_next and tag == "a" and "lex-hint" not in classes:
            target = urlsplit(urljoin(BASE + self.name, a["href"]))
            self.dl_links.append((target.path.lstrip("/"), target.fragment))
        if tag == "a" and "md-footer__link--next" in classes:
            self.footer_next = urlsplit(urljoin(BASE + self.name, a["href"])).path.lstrip("/")
        if self.article and tag == "a" and "ml-diary-link" in classes:
            target = urlsplit(urljoin(BASE + self.name, a["href"]))
            self.diary_links.append((target.path.lstrip("/"), target.fragment))
        if tag == "a" and "md-select__link" in classes and a.get("hreflang"):
            self.languages[a["hreflang"]] = urlsplit(urljoin(BASE + self.name, a["href"])).path
        if self.article and tag == "a" and "lex-sign" in classes:
            self.signs.append(urlsplit(a["href"]).fragment)
        if self.article and tag == "a" and "lab=" in a.get("href", ""):
            target = urlsplit(urljoin(BASE + self.name, a["href"]))
            query = parse_qs(target.query)
            name = query.get("lab", [""])[0]
            self.check(target.fragment == "figure-" + name, f"frame id mismatch for {a['href']}")
            self.check("x" in query and all(len(v) == 1 for v in query.values()),
                       f"missing or ambiguous frame for {a['href']}")
            path = target.path.removeprefix("/zh/").lstrip("/").removesuffix("index.html")
            self.bookmarks.append((path, name, query.get("x"), query.get("mode", ["0"])))
        if tag == "script" and a.get("src") and "javascripts/" in a["src"]:
            name = a["src"].split("/")[-1]
            self.scripts.append("practice/" + name if "/practice/" in a["src"] else name)
        if tag in ("a", "script", "img", "source", "link"):
            url = a.get("href", a.get("src"))
            if url:
                self.links.add(url)
        if not self.article:
            return
        if tag == "div" and (self.route_depth or "route-list" in classes):
            self.route_depth += 1
        if self.route_depth and tag == "a" and "route-practice" in classes:
            dest = urlsplit(urljoin(BASE + self.name, a["href"]))
            self.exercise_links.append((dest.path.lstrip("/"), dest.fragment))
        if self.route_depth and tag == "a" and a.get("href", "").endswith("#research"):
            self.reading_paths.append(urlsplit(urljoin(BASE + self.name, a["href"])).path.lstrip("/"))
        if self.route_depth and tag == "a" and "route-entry" in classes:
            self.catalog.append(urlsplit(urljoin(BASE + self.name, a["href"])).path.lstrip("/"))
        if tag == "a" and a.get("href", "").startswith(("https://", "http://")):
            address = a["href"]
            self.check("`" not in unquote(address) and "<" not in address, f"malformed source {address}")
            self.sources.add(address)
        if tag == "a" and a.get("download","").endswith(".py"):
            location = urlsplit(urljoin(BASE + self.name, a["href"])).path
            self.check(location == "/assets/python/"+a["download"], "wrong download destination")
            self.downloads.append(a["download"])
        if tag == "samp":
            self.capturing_output = True
            self.references.append("")
        if tag == "h1":
            self.heading += 1
        if tag in ("h2", "h3", "h4", "h5"):
            self.sections.append((tag, a.get("id")))
        if "section-alias" in classes:
            self.sections[-1] = (self.sections[-1][0], a.get("id"))
        if tag == "div" and (a.get("id") or "").startswith(("figure-", "quiz", "run-example")):
            self.stops.add(a["id"])
        self.check(tag != "details" or "open" in a, "folded lesson content")
        if "arithmatex" in classes:
            self.math += 1
        if "pair-option" in classes:
            if "data-values" in a:
                self.check(tag == "span" and a["data-values"], "missing scene comparison")
                self.pair_scenes.append(a["data-values"])
            else:
                self.check(tag == "span" and "data-point" in a and "data-mode" in a,
                           "static comparison missing a frame")
                self.pair_frames.append((a.get("data-point"), a.get("data-mode")))
        if tag == "div":
            if "data-practice" in a:
                self.check(self.practice is None, "two chapter exercises on one page")
                self.practice = int(a["data-practice"])
            # Every lesson component has one primary data marker. Include new
            # diagrams automatically, even if their build registration is missing.
            markers = [(k, v) for k, v in attrs if k.startswith("data-") and
                       k not in ("data-autoplay", "data-practice")]
            if markers:
                self.check(len(markers) == 1, f"ambiguous diagram markers {markers}")
                self.demos.append(markers[0])
        if "quiz-tip" in classes:
            self.tips += 1
            self.check(a.get("id") == f"hint-{self.tips}", "wrong hint id")
        if "quiz-key" in classes:
            self.answer_keys += 1
        if "ai-quiz" in classes:
            self.quizzes.append([])
        if tag == "output" and self.quizzes:
            self.check(a.get("aria-live") == "polite", "quiz feedback needs a polite live region")
            self.check(len(self.quizzes) not in self.feedback, "duplicate quiz output")
            self.feedback.add(len(self.quizzes))
        if tag == "button" and ("data-why" in a or "data-correct" in a):
            self.check(a.get("data-why", "").strip(), "missing feedback")
            self.quizzes[-1].append(a.get("data-correct") == "true")

    def handle_data(self, text):
        if self.capturing_output:
            self.references[-1] += text

    def handle_endtag(self, tag):
        if tag == "div":
            self.in_dl_next = False
        if tag == "div" and self.route_depth:
            self.route_depth -= 1
        if tag == "samp":
            self.capturing_output = False
        if tag == "article":
            self.article = False

    def validate(self, pages):
        for address in sorted(self.links):
            url = urlsplit(urljoin(BASE + self.name, address))
            if url.netloc != "local.invalid":
                continue
            filename = unquote(url.path).lstrip("/")
            if not filename or filename.endswith("/"):
                filename += "index.html"
            self.check(site_file(filename), f"missing {address}")
            if filename in pages and url.fragment:
                self.check(unquote(url.fragment) in pages[filename].ids, f"bad anchor {address}")
        if not self.lang:  # A bookmark redirect has only a title and a target link.
            self.check(len(self.links) == 1, "missing lang")
            return
        self.check(self.heading == 1, f"expected one main heading, got {self.heading}")
        zh = self.name.startswith("zh/")
        self.check(self.lang == ("zh" if zh else "en"), f"wrong language {self.lang}")
        path = self.name.removeprefix("zh/").removesuffix("index.html")
        self.check(self.languages == {"en": "/" + path, "zh": "/zh/" + path},
                   f"wrong translation targets {self.languages}")
        self.check(len(set(self.scripts)) == len(self.scripts), "duplicate script")
        self.check(("readouts.js" in self.scripts) == bool(self.downloads), "readout loader mismatch")
        self.check(len(self.downloads) == len(self.references) == sum(item.startswith("run-example") for item in self.stops),
                   "missing download or readout")
        for file, text in zip(self.downloads, self.references):
            self.check(file in manifest and manifest[file]["stdout"] == text, f"wrong output for {file}")
        self.check(("mathjax.js" in self.scripts) == bool(self.math), "math loader mismatch")
        self.check(("tex-svg.js" in self.scripts) == bool(self.math), "math bundle mismatch")
        if "mathjax.js" in self.scripts and "tex-svg.js" in self.scripts:
            self.check(self.scripts.index("mathjax.js") < self.scripts.index("tex-svg.js"),
                       "math configuration must precede the renderer")
        self.check(self.tips == self.answer_keys == len(self.quizzes), "missing static hints or keys")
        self.check(len(self.feedback) == len(self.quizzes), "missing quiz output")
        self.check(("questions.js" in self.scripts) == bool(self.quizzes), "feedback loader mismatch")
        self.check("sections.js" in self.scripts, "missing language navigation")
        self.check(("motion.js" in self.scripts) == bool(self.demos), "autoplay preference loader mismatch")
        expected = []
        basics = [name for kind, name in self.demos if kind == "data-ai-demo"]
        standalone = [kind[5:] for kind, _ in self.demos if kind not in {"data-reading", "data-ai-demo"}]
        self.check(("scenes.js" in self.scripts) == bool(standalone), "frame links loader mismatch")
        for bundle in standalone:
            if "scenes.js" in self.scripts and bundle + ".js" in self.scripts:
                self.check(self.scripts.index("scenes.js") < self.scripts.index(bundle + ".js"),
                           "frame links must load before " + bundle)
        self.check(len(self.pair_scenes) == 2*len(standalone), "need two static cases per scene")
        for kind, name in self.demos:
            if kind not in {"data-ai-demo", "data-reading"}:
                self.check("compare-"+kind[5:]+"-"+name in self.ids, f"missing scene comparison for {name}")
        self.check(len(self.pair_frames) == 2*len(basics), "need two static cases per lab")
        self.check(all("compare-"+name in self.ids for name in basics), "missing comparison")
        for kind, name in self.demos:
            if kind == "data-reading":
                continue
            code = name if kind == "data-ai-demo" else kind[5:] + "-" + name
            expected.append("figure-" + code)
        expected += ["quiz" if i == 0 else f"quiz-{i+1}" for i in range(len(self.quizzes))]
        self.check(set(expected) <= self.stops, "missing figure or quiz anchor")
        for anchor in self.stops:
            self.check("#" + anchor in self.links, f"no shortcut to {anchor}")
        self.check(("practice.js" in self.scripts) == bool(self.practice), "unexpected exercise loader")
        if self.practice:
            bank = ("intro", "classical", "neural", "systems")[(self.practice-1)//3]
            self.check(f"practice/{bank}.js" in self.scripts, "wrong chapter case bank")
            self.check("practice" in self.ids and "#practice" in self.links, "no exercise shortcut")
        if "TOPICS/" in self.name and not self.name.endswith("TOPICS/index.html"):
            self.check(len(self.quizzes) >= 3 and "quiz-3" in self.ids,
                       "include an independent research check")
        if basics or standalone:
            self.check(len(self.quizzes) >= 2, "add a second check that changes one assumption")
        for answers in self.quizzes:
            self.check(len(answers) > 1 and sum(answers) == 1, f"ambiguous quiz {answers}")
        for kind, name in self.demos:
            script = "labs" if kind == "data-ai-demo" else kind[5:]
            self.check(script + ".js" in self.scripts, f"missing {script} for {name}")
            if "motion.js" in self.scripts and script + ".js" in self.scripts:
                self.check(self.scripts.index("motion.js") < self.scripts.index(script + ".js"),
                           f"autoplay setting must precede {script}")
        if any(kind != "data-reading" for kind, _ in self.demos):
            self.check(bool(self.quizzes), "diagram has no comprehension check")
        if not zh:
            other = pages.get("zh/" + self.name)
            self.check(other is not None, "missing translation")
            if other:
                self.check(self.sections == other.sections, "different section order or shared anchors")
                self.check(self.pair_scenes == other.pair_scenes, "different comparison scenes")
                self.check(self.pair_frames == other.pair_frames, "different comparison settings")
                self.check(self.stops == other.stops, "different lesson shortcuts")
                self.check(self.practice == other.practice, "different exercise")
                self.check(self.demos == other.demos, "different diagrams")
                self.check(self.bookmarks == other.bookmarks, "different frame bookmarks")
                self.check(self.signs == other.signs, "different mathematical notation hints")
                self.check(self.quizzes == other.quizzes, "different quiz structure or answers")
                self.check(self.sources == other.sources, "different external references "
                           + str(self.sources ^ other.sources))
                self.check(self.downloads == other.downloads, "different localized downloads")
                self.check(self.scripts == other.scripts, "different scripts")
        else:
            self.check(self.name[3:] in pages, "missing translation")
        if any(k not in ("data-ai-demo", "data-reading") for k, _ in self.demos) or (
                "TOPICS/" in self.name and not self.name.endswith("TOPICS/index.html")):
            self.check({"intuition", "derive", "research"} <= self.ids, "missing reading stage")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=SITE, help="Check a separate build directory")
    SITE = parser.parse_args().site.resolve()
    if not (SITE / "index.html").exists():
        raise SystemExit("Run python -m mkdocs build --strict --config-file DOC/mkdocs.yml first.")
    renderer = SITE / "javascripts" / "vendor" / "mathjax-3.2.2"
    for name, digest in {
        "tex-svg.js": "d4295dc33744836935c1399feece5159577b34c5c8ffb9f1c6324cd82e03a882",
        "LICENSE.txt": "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    }.items():
        if sha256((renderer / name).read_bytes()).hexdigest() != digest:
            problems.append(f"MathJax integrity check failed for {name}")
    reviewed = json.loads((ROOT / "tests/reviewed.json").read_text(encoding="utf-8"))
    manifest = {key.lower().replace("/", "-").replace(":", "-")+".py": value for key, value in reviewed.items()}
    for name, record in manifest.items():
        download = SITE / "assets/python" / name
        if not download.is_file() or sha256(download.read_bytes()).hexdigest() != record["sha256"]:
            problems.append(f"unverified download {name}")
    pages = {p.name: p for p in map(Page, SITE.rglob("index.html"))}
    zip_path = "assets/EASY-AI-python.zip"
    with ZipFile(SITE / zip_path) as archive:
        prefix = "EASY-AI-python/"
        expected = {"scripts/"+s for s in manifest} | {"LICENSE","README.md","guide.zh.md","guide.en.md","SHA256SUMS"}
        if sorted(archive.namelist()) != sorted(prefix + s for s in expected):
            problems.append("Unexpected or duplicate entries in Python archive")
        entries = {s: archive.read(prefix+s) for s in expected}
        sums = dict(line.split("  ", 1)[::-1] for line in entries["SHA256SUMS"].decode().splitlines())
        if sums != {name: sha256(data).hexdigest() for name,data in entries.items() if name != "SHA256SUMS"}:
            problems.append("Incorrect hashes in Python companion")
        for filename in manifest:
            if entries["scripts/"+filename] != (SITE / "assets/python" / filename).read_bytes():
                problems.append(f"Archive copy differs for {filename}")
        for lang in ("zh", "en"):
            lines = entries[f"guide.{lang}.md"].decode()
            blocks = lines.split("\n## ")[1:]
            if len(blocks) != len(manifest):
                problems.append(f"Wrong number of examples in {lang} archive guide")
            for filename,record in manifest.items():
                matched = [b for b in blocks if f"python -X utf8 scripts/{filename}\n" in b]
                if len(matched)!=1 or "\n"+record["stdout"]+"\n" not in matched[0]:
                    problems.append(f"Wrong reference output in {lang} guide for {filename}")
    guide_params = json.loads((SITE / "assets/figures.json").read_text(encoding="utf-8"))
    diagrams = guide_params["diagrams"]
    if len(diagrams) != len(set(d["key"] for d in diagrams)):
        problems.append("Repeated diagram in the finder")
    for lang in ("", "zh/"):
        home = pages[lang + "index.html"]
        for folder in ["BASICS/", "TOPICS/"]:
            index = pages[lang + folder + "index.html"]
            index.check("python-pack" in index.ids and any(href.endswith(zip_path) for href in index.links),
                        "No Python companion download")
        for stage, subject in enumerate(("ml", "dl", "lm", "embodied", "other")):
            hub = pages[lang + "ROUTES/" + subject + "/index.html"]
            routes = {d["route"] for d in diagrams if d["stage"] == stage}
            hub.check(bool(routes) and sorted(hub.catalog) == sorted(lang+r for r in routes),
                      "the subject catalog and interactive lesson inventory must match")
            exercises = [(r, "practice") for r in hub.catalog if pages[r+"index.html"].practice]
            hub.check(hub.exercise_links == exercises, "missing or misplaced chapter exercises")
            hub.check(set(hub.reading_paths) <= set(hub.catalog), "reading path belongs to another guide")
            hub.check(any(link.endswith(f"?subject={subject}#find") for link in hub.links),
                      "missing subject-specific diagram finder")
            for route in sorted(routes):
                lesson = pages[lang + route + "index.html"]
                lesson.check(len(lesson.quizzes) >= 2, "each lesson needs two knowledge checks")
                if subject in ("ml", "dl"):
                    lesson.check(lesson.downloads, "ML/DL lessons need a runnable example")
        dl = pages[lang + "ROUTES/dl/index.html"]
        order = dl.catalog
        for current, following in zip([lang + "ROUTES/dl/"] + order, order):
            lesson = pages[current + "index.html"]
            lesson.check(lesson.footer_next == following, f"DL footer should continue to {following}")
        for current, following in zip(order, order[1:] + [lang + "ROUTES/dl/"]):
            lesson = pages[current + "index.html"]
            lesson.check(len(lesson.dl_links) == 2 and
                         lesson.dl_links[0][0] == lang + "ROUTES/dl/" and
                         lesson.dl_links[0][1] in dl.ids and
                         lesson.dl_links[1] == (following, "synthesis" if current == order[-1] else ""),
                         f"DL transition should lead to {following}")
        # The chapter numbers come from the bilingual book index, independently
        # of the sidebar. A new optional lesson must not interrupt a first pass.
        hub = pages[lang + "ROUTES/ml/index.html"]
        numbered = {d["number"]: lang + d["route"] for d in diagrams
                    if d["stage"] == 0 and d["number"]}
        core = [numbered[f"{i:02d}"] for i in range(19)]
        hub.check(hub.catalog[:len(core)] == core, "ML must start with the prologue and 01–18")
        hub.check(hub.diary_links == [(r, "diary") for r in core[3::3]],
                  "each ML chapter should link to its own reading example")
        for current, following in zip([lang + "ROUTES/ml/"] + core, core):
            lesson = pages[current + "index.html"]
            lesson.check(lesson.footer_next == following, f"Next should continue to {following}")
        for chapter, route in enumerate(core[3::3], 1):
            lesson = pages[route + "index.html"]
            lesson.check(lesson.practice == chapter and "diary" in lesson.ids and
                         sum(s.startswith("figure-diary") for s in lesson.stops) == 1,
                         "expected one reading example and the corresponding chapter exercise")
        home.check("reading.js" not in home.scripts and not home.demos, "unexpected roadmap demo")
        lesson = pages[lang + "MACHINE_LEARNING/descent/index.html"]
        lesson.check("reading.js" in lesson.scripts and "reading" in lesson.ids, "missing reading plot")
        index = pages[lang + "BASICS/index.html"]
        home.check("map" in home.ids and "find" not in home.ids and "finder.js" not in home.scripts,
                   "keep the roadmap focused on subjects")
        index.check("find" in index.ids and "finder.js" in index.scripts, "missing diagram finder")
        catalog = {d["key"] for d in diagrams}
        all_keys = {s[7:] for p in pages.values() if p.lang == home.lang for s in p.stops if s.startswith("figure-")}
        home.check(catalog == all_keys, "different diagram inventory "+str(catalog ^ all_keys))
        for d in diagrams:
            target = pages[lang + d["route"] + "index.html"]
            key = d["key"]
            home.check("figure-" + key in target.ids and len(d["cases"]) == 2, "bad figure path "+key)
            for params, cn, en in d["cases"]:
                query = parse_qs(params)
                home.check(cn and en, "missing case labels")
                if "-" in key:
                    parts = query["scene"][0].split(".")
                    home.check(parts[0] == key and ".".join(parts[1:]) in target.pair_scenes, "wrong scene "+key)
                else:
                    state = (query["x"][0], query.get("mode", ["0"])[0])
                    home.check(query["lab"] == [key] and state in target.pair_frames, "wrong lab "+key)
        for term in guide_params["terms"]:
            dest, anchor = term["link"].split("#")
            home.check(anchor in pages[lang+dest+"index.html"].ids and
                       "term-"+term["id"] in pages[lang+"BASICS/terms/index.html"].ids, "unresolved term "+term["id"])
    for page in pages.values():
        page.validate(pages)
    counts = Counter(p.lang or "redirects" for p in pages.values())
    if counts["en"] < 38 or counts["en"] != counts["zh"]:
        problems.append(f"unexpected page counts: {counts}")
    chapter_ids = sorted(p.practice for p in pages.values() if p.lang == "en" and p.practice)
    if chapter_ids != list(range(1,13)):
        problems.append(f"unexpected chapter exercises: {chapter_ids}")
    if Counter(name for page in pages.values() for name in page.downloads) != Counter(dict.fromkeys(manifest, 2)):
        problems.append("Each verified .py file should have two localized links")
    if problems:
        raise SystemExit("\n".join(problems))
    print(f"OK {counts['en']} pairs, {counts['redirects']} redirects, "
          f"{sum(len(p.links) for p in pages.values())} link targets, "
          f"{sum(len(p.demos) for p in pages.values())} diagrams, "
          f"{sum(len(p.quizzes) for p in pages.values())} quizzes, {len(manifest)} Python files")
