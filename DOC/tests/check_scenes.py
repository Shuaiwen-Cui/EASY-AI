"""Round-trip a nondefault bookmark on each standalone diagram in both languages."""

import argparse
import json
from pathlib import Path
import re

from check_browser import SITE, find_chrome, preview

CASES = json.loads(Path(__file__).with_name("scene_cases.json").read_text(encoding="utf-8"))

# Stub writes on this temporary profile. Never touch the OS clipboard.
CLIP = """
Object.defineProperty(navigator, 'clipboard', {value:{
  async writeText(value) {
    if (window.refuse) throw Error("clipboard disabled");
    window.copied = value;
  }
}});
"""

CHECK = """(async()=>{
  const fail = [];
  const root = document.querySelector("article :target");
  const here = location.href;
  if(!root || !root.hasAttribute("data-bookmarked")) return ["no restoration"];
  if(!EasyScenes.isPaused(root)) fail.push("bookmark playing");
  const tools = root.nextElementSibling;
  if(!tools?.matches('.scene-tools'))return ["missing controls"];
  const button = tools.querySelector(".scene-copy");
  const link = () => EasyScenes.link(root, here);
  if(link()!==here)fail.push("different state "+link());
  const translation = [...document.querySelectorAll("a.md-select__link[hreflang]")]
    .find(a=>a.hreflang!==document.documentElement.lang);
  const other = new URL(translation.href);
  if(other.search!==location.search || other.hash!==location.hash) fail.push("lost settings on language switch");
  if(/NaN|undefined/.test(root.textContent))fail.push("invalid readout");
  if(tools.scrollWidth>tools.clientWidth+2 || root.scrollWidth>root.clientWidth+2)fail.push("overflow");
  window.refuse=false;
  button.click();
  await Promise.resolve();
  if(window.copied!==here)fail.push("copy mismatch");
  window.refuse=true;
  button.click();
  await Promise.resolve();
  await Promise.resolve();
  const address=tools.querySelector("input");
  if(!address?.readOnly || address.value!==here || address.selectionStart!==0 ||
     address.selectionEnd!==here.length || tools.scrollWidth>tools.clientWidth+2) fail.push("manual copy");
  address?.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
  if(tools.querySelector("input") || document.activeElement!==button) fail.push("dismissal");
  // Even if the page preference changes, a permalink must stay paused.
  const autoplay=document.querySelector(".motion-switch");
  autoplay.click();
  autoplay.click();
  if(link()!==here || !EasyScenes.isPaused(root))fail.push("resumed bookmark");
  const slider=root.querySelector('input[type=range]:not(:disabled)');
  if(slider) {
    for(const value of [slider.min,slider.max]){
      slider.value=value;
      slider.dispatchEvent(new Event("input",{bubbles:true}));
      await Promise.resolve();
      const newURL=link();
      if(!newURL||!EasyScenes.isPaused(root))fail.push("slider state "+value);
      if(newURL && new URL(translation.href).search!==new URL(newURL).search)fail.push("stale translation");
    }
  }
  const guide=tools.nextElementSibling;
  if(!guide?.matches(".scene-guide"))return ["missing comparison"];
  const picks=[...guide.querySelectorAll("button.pair-option")];
  if(picks.length!==2) return ["expected two working presets"];
  if(guide.querySelector("a")?.hash!==location.hash)fail.push("figure link");
  for(const selected of [picks[0],picks[1],picks[0]]) {
    selected.click();
    await Promise.resolve();
    const state=root.id.slice(7)+"."+selected.dataset.values;
    if(!EasyScenes.isPaused(root) || new URL(link()).searchParams.get("scene")!==state)
      fail.push("wrong preset "+state);
    if(location.href!==here || new URL(translation.href).searchParams.get("scene")!==state)
      fail.push("language preset mismatch");
    if(picks.some(p=>p.getAttribute("aria-pressed")!==String(p===selected) || p.getAttribute("aria-controls")!==root.id))
      fail.push("selection");
    if(/NaN|undefined/.test(root.textContent)||!selected.querySelector("b")?.textContent)fail.push("bad preset readout");
    if([guide,tools,root,...picks].some(p=>p.scrollWidth>p.clientWidth+2))fail.push("preset overflow");
  }
  return fail;
})()"""


def destinations():
    paths = {}
    for part in ("BASICS", "TOPICS"):
        for page in (SITE / part).rglob("index.html"):
            for key in re.findall(r'<div id="figure-([a-z0-9]+-[a-z0-9-]+)"', page.read_text("utf-8")):
                if key in paths:
                    raise ValueError("Duplicate scene " + key)
                paths[key] = page.parent.relative_to(SITE).as_posix() + "/"
    return paths


def run(browser, base, keys):
    paths = destinations()
    if not keys and paths.keys() != CASES.keys():
        raise ValueError(f"Missing figure or case {paths.keys() ^ CASES.keys()}")
    browser.send("Page.addScriptToEvaluateOnNewDocument", source=CLIP)
    count = 0
    failed = []
    for key in keys or CASES:
        state = ".".join([key, *map(str, CASES[key])])
        route = paths[key] + f"?scene={state}#figure-{key}"
        for lang, width in [("zh/",320),("",1366)]:
            browser.open(base + lang + route, width, not lang, reduced=False)
            problems = browser.js(CHECK) + browser.errors
            if problems:
                print(lang + key, problems, flush=True)
                failed.append(key)
            count += 1
    if not keys or "flow-field" in keys:
        for state in ["flow-field.50.450.2", "flow-meet.50.1.2", "flow-field.50.1", "flow-field.50.1.2&scene=a"]:
            browser.open(base + paths["flow-field"] + "?scene=" + state + "#figure-flow-field", 320, False)
            if browser.js('!!document.querySelector("[data-bookmarked]")') or browser.errors:
                raise ValueError((state,browser.errors))
    print(f"{count} bookmark checks, {len(failed)} failures", flush=True)
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chrome")
    parser.add_argument("keys", nargs="*")
    args = parser.parse_args()
    with preview(args.chrome or find_chrome()) as (browser, base):
        run(browser,base,args.keys)
