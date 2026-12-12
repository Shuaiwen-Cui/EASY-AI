"""Build a clean, self-contained copy of the bilingual book for local reading."""
from importlib.metadata import distribution
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
OUT = ROOT / ".cache" / "EASY-AI-offline.zip"
START = """EASY-AI · 离线阅读 / Offline reading

1. 解压整个文件夹。请在本文件所在目录打开终端，运行下面的命令。
   Extract the entire folder. Open a terminal next to this file and run

   python -m http.server 9511 --bind 127.0.0.1 --directory site

   使用 Python 3.8 或更新版本。也可用 py 或 python3 替换 python。
   Use Python 3.8 or later. Replace python with py or python3 if needed.

2. 保持终端打开，复制下面任意一个地址到浏览器。结束时在终端按 Ctrl+C。
   Keep the terminal open. Visit a link below in your browser. Stop with Ctrl+C.

   中文   http://127.0.0.1:9511/zh/
   English   http://127.0.0.1:9511/

   直接双击 HTML 文件会让浏览器阻止部分搜索和数据加载。
   Opening HTML files directly can block search and data loading.
   如果端口已占用，将命令和地址里的 9511 一起改成 9512。
   If the port is busy, change 9511 to 9512 in both the command and the address.

3. 从五次阅读记录开始，再试试对比激活函数，或追踪一句话如何变成预测。
   Begin with five observations, compare activations or follow a decoder step by step.

   http://127.0.0.1:9511/zh/BASICS/first-model/
   http://127.0.0.1:9511/zh/TOPICS/activations/
   http://127.0.0.1:9511/zh/BASICS/decoder/

   http://127.0.0.1:9511/BASICS/first-model/
   http://127.0.0.1:9511/TOPICS/activations/
   http://127.0.0.1:9511/BASICS/decoder/

教材、动画、公式和自测可离线使用。论文原文和 GitHub 链接需要网络。
The lessons, animations, formulas and exercises work offline. Papers and GitHub links require internet access.

Python 复算手册及脚本 / Python companion and scripts
site/assets/EASY-AI-python.zip

阅读网站无需安装机器学习库。单独运行部分示例前，请查看手册中的依赖说明。
No ML packages are needed to read the book. Check the guide for dependencies before running individual examples.

Shuaiwen Cui · https://github.com/Shuaiwen-Cui/EASY-AI
"""


def build():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=OUT.parent) as temp:
        work = Path(temp)
        site = work / "site"
        env = dict(os.environ, EASY_AI_SITE_URL="http://127.0.0.1:9511/", PYTHONUTF8="1")
        subprocess.run([sys.executable, "-m", "mkdocs", "build", "--strict", "-f",
                        str(ROOT / "mkdocs.yml"), "-d", str(site)], env=env, check=True)
        subprocess.run([sys.executable, str(ROOT / "tests/check_site.py"), "--site", str(site)],
                       env=env, check=True)

        theme = distribution("mkdocs-material")
        licenses = [f for f in theme.files or [] if f.name == "LICENSE" and ".dist-info/" in str(f)]
        if len(licenses) != 1:
            raise RuntimeError("Could not identify the installed Material license")
        packed = work / OUT.name
        with ZipFile(packed, "w", compression=ZIP_DEFLATED) as archive:
            archive.writestr("EASY-AI/START.txt", START.encode("utf-8-sig"))
            archive.write(ROOT.parent / "LICENSE", "EASY-AI/LICENSE")
            archive.write(licenses[0].locate(), "EASY-AI/licenses/Material-for-MkDocs.txt")
            # Explicit names avoid matching license.svg on case-insensitive filesystems.
            for family, filename in (("material", "LICENSE"), ("fontawesome", "LICENSE.txt"),
                                     ("octicons", "LICENSE"), ("simple", "LICENSE.md")):
                license_file = theme.locate_file(f"material/templates/.icons/{family}/{filename}")
                archive.write(license_file, f"EASY-AI/licenses/{family}.txt")
            for file in sorted(site.rglob("*")):
                if file.is_symlink() or any(p.startswith(".") for p in file.relative_to(site).parts):
                    raise ValueError(f"Unexpected hidden file or symlink in build: {file}")
                if file.is_file():
                    archive.write(file, "EASY-AI/site/" + file.relative_to(site).as_posix())
        with ZipFile(packed) as archive:
            if len(set(archive.namelist())) != len(archive.namelist()):
                raise ValueError("Duplicate entries in offline archive")
            if archive.testzip() is not None:
                raise ValueError("Unreadable offline archive")
        packed.replace(OUT)
        print(OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    build()
