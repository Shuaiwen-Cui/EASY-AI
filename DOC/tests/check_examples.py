"""Check bilingual Python examples against a reviewed source and output manifest.

Run python -I -B check_examples.py from anywhere in the checkout.
The strict run needs NumPy and PyTorch. --stdlib-only is a partial run.
If an example changes, inspect its side effects and independently check the
mathematics BEFORE manually updating its digest and expected stdout. Do not
auto-approve changed code. This is a regression check, not a sandbox.
"""
import argparse
import ast
import contextlib
import hashlib
import io
import json
import math
import re
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
FENCE = re.compile(r"^(?P<marker>`{3,}|~{3,})[ \t]*(?:python(?:3)?|py)\b[^\n]*\n"
                   r"(?P<body>.*?)^(?P=marker)[ \t]*$", re.M | re.S | re.I)
NUMBER = re.compile(r"([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?)")


def collect(docs, manifest):
    codes = {}
    for path in sorted(docs.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        for i, match in enumerate(FENCE.finditer(text), 1):
            relative = path.relative_to(docs).as_posix()
            base, sep, lang = relative[:-3].rpartition(".")
            if not sep or lang not in {"zh", "en"}:
                raise ValueError(f"Unpaired Python example at {relative}")
            label = f"{relative}:{text.count(chr(10), 0, match.start()) + 1}"
            key = f"{base}:{i}"
            body = match["body"]
            digest = hashlib.sha256(body.encode("utf-8")).hexdigest()
            if key not in manifest or digest != manifest[key]["sha256"]:
                raise ValueError(f"Review source before running {label} (SHA256 {digest})")
            tree = ast.parse(body, filename=label)
            deps = set()
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    deps.update(a.name.split(".")[0] for a in node.names)
                elif isinstance(node, ast.ImportFrom):
                    deps.add(node.module.split(".")[0])
            if deps - {"math", "random", "statistics", "itertools", "fractions", "numpy", "torch"}:
                raise ValueError(f"Unexpected dependencies at {label}")
            codes.setdefault(key, {})[lang] = (label, body, deps)
    if not codes or set(codes) != set(manifest):
        raise ValueError(f"Missing example(s): {sorted(set(manifest) - set(codes))}")
    for key, pair in codes.items():
        if set(pair) != {"zh", "en"} or pair["zh"][1] != pair["en"][1]:
            raise ValueError(f"Examples disagree at {key}")
    return codes


def matches(actual, expected):
    # Ignore formatting differences in whitespace and last bits of floats.
    def split(s):
        return NUMBER.split(" ".join(s.split()))

    a, b = split(actual), split(expected)
    if len(a) != len(b):
        return False
    return all(
        x == y if i % 2 == 0 else math.isclose(float(x), float(y), rel_tol=1e-12, abs_tol=1e-12)
        for i, (x, y) in enumerate(zip(a, b))
    )


def main():
    if not sys.flags.isolated or not sys.dont_write_bytecode or not __debug__:
        raise SystemExit("Run with python -I -B and without -O to preserve assertions.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--docs", type=Path, help="path to the docs source tree")
    parser.add_argument("--stdlib-only", action="store_true", help="skip NumPy and PyTorch examples")
    args = parser.parse_args()
    docs = args.docs or next(
        (d / "docs" for d in HERE.parents if (d / "mkdocs.yml").is_file()), None
    )
    if docs is None or not docs.is_dir():
        parser.error("Pass --docs pointing at the documentation source.")
    manifest = json.loads((HERE / "reviewed.json").read_text(encoding="utf-8"))
    # Complete the entire source audit before executing anything.
    pairs = collect(docs, manifest)
    passed = skipped = 0
    for key, pair in pairs.items():
        if args.stdlib_only and pair["zh"][2] & {"torch", "numpy"}:
            skipped += 2
            print("SKIP", key)
            continue
        outputs = []
        for label, source, _ in pair.values():
            with contextlib.redirect_stdout(io.StringIO()) as stdout:
                exec(compile(source, label, "exec"), {"__name__": "__main__"})
            actual = stdout.getvalue().strip()
            expected = manifest[key]["stdout"]
            if not matches(actual, expected):
                raise ValueError(f"{label}\nExpected {expected!r}\nActual   {actual!r}")
            outputs.append(actual)
        if outputs[0] != outputs[1]:
            raise ValueError(f"Different localized outputs for {key}")
        passed += 2
    print(f"{len(pairs)} pairs reviewed, {passed} blocks passed, {skipped} skipped.")


if __name__ == "__main__":
    main()
