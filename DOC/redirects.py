"""Keep old bookmarks working after folding the map and examples into lessons."""

from pathlib import Path


def on_post_build(config):
    site = Path(config["site_dir"])
    for directory in (site, site / "zh"):
        if not (directory / "index.html").exists():
            continue
        for old, target in {
            "MAP": "../#map",
            "EXPERIMENTS": "../#map",
            "EXPERIMENTS/windows": "../../BASICS/03/#windows",
        }.items():
            page = directory / old / "index.html"
            page.parent.mkdir(exist_ok=True, parents=True)
            page.write_text(
                '<!doctype html><meta charset="utf-8"><title>EASY-AI</title>'
                '<meta name="robots" content="noindex">'
                f'<meta http-equiv="refresh" content="0;url={target}">'
                f'<a href="{target}">EASY-AI →</a>\n',
                encoding="utf-8",
            )
