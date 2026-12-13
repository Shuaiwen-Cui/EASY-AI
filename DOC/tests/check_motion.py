"""Check real autoplay, tab preferences and opt-in playback on an offline build."""
import argparse
import time

from check_browser import SITE, find_chrome, preview

STATE = """[...document.querySelectorAll('article button[data-playing]')]
    .map(b=>b.dataset.playing==='true')"""
CLICK = "document.querySelector('article .motion-switch').click()"


def expect(browser, condition, description):
    if browser.errors or not browser.js(condition):
        url = browser.js("location.href")
        raise RuntimeError(f"{description} at {url}: {browser.js(STATE)} {browser.errors}")


def scope(browser, base, width):
    def visit(path, *, reduced=False):
        browser.open(base + path, width, width > 600, reduced=reduced)

    visit("zh/BASICS/09/")
    expect(browser, f"{STATE}.every(Boolean)", "Default autoplay")
    browser.js("document.querySelector('article button[data-playing]').click()")
    browser.js(CLICK)
    expect(browser, f"{STATE}.every(v=>!v) && EasyMotion.paused", "Pause all")
    browser.js(CLICK)
    expect(browser, f"String({STATE})==='false,true,true'", "Keep an explicit pause")
    browser.js(CLICK)
    visit("BASICS/09/?lab=b09a&x=1&mode=1#figure-b09a")
    expect(browser, f"{STATE}.every(v=>!v)", "Pause across languages")
    browser.js(CLICK)
    expect(browser, f"String({STATE})==='true,true,false'", "Keep bookmarked frame")
    browser.js(CLICK)
    visit("zh/MACHINE_LEARNING/descent/")
    expect(browser, f"{STATE}.every(v=>!v)", "Pause on lesson 08")
    browser.js("document.querySelector('.fit-slider button').click()")
    expect(browser, "document.querySelector('.fit-slider button').dataset.playing==='true' && EasyMotion.paused", "Manual playback")
    visit("BASICS/01/")
    expect(browser, f"{STATE}.every(v=>!v)", "Manual playback is local")
    browser.js("""(() => {
        const x=document.querySelector('article input[type=range]');
        x.value=x.max;
        x.dispatchEvent(new Event('input',{bubbles:true}));
    })()""")
    browser.js(CLICK)
    expect(browser, f"String({STATE})==='false,true'", "Keep slider selection")
    browser.js("document.querySelector('#figure-b01a .pair-option').click()")
    expect(browser, f"{STATE}.every(v=>!v)", "Pause on comparison")
    browser.js(CLICK)
    browser.js(CLICK)
    expect(browser, f"{STATE}.every(v=>!v)", "Keep comparison while resuming")
    browser.js("document.querySelector('#figure-b01a .play-toggle').click()")
    expect(browser, "document.querySelector('#figure-b01a .pair-option[aria-pressed=true]') === null",
           "Playing must clear the paused highlight")
    visit("zh/BASICS/09/", reduced=True)
    expect(browser, f"{STATE}.every(v=>!v) && document.querySelector('.motion-switch').disabled",
           "Respect reduced motion")
    browser.js("document.querySelector('article button[data-playing]').click()")
    expect(browser, f"String({STATE})==='true,false,false'", "Allow manual playback with reduced motion")
    visit("zh/MACHINE_LEARNING/descent/")
    # Wait for actual visible frame progress, then check for an absence of drift.
    browser.js("document.querySelector('[data-reading]').scrollIntoView({block:'center',behavior:'instant'})")
    read = "document.querySelector('.fit-slider input').value"
    start = browser.js(read)
    limit = time.monotonic() + 5
    while browser.js(read) == start and time.monotonic() < limit:
        time.sleep(.075)
    if start == browser.js(read):
        raise RuntimeError("Reading animation stalled")
    browser.js(CLICK)
    freeze = browser.js(read)
    time.sleep(1.15)
    if freeze != browser.js(read):
        raise RuntimeError("Reading animation drifted while paused")
    browser.js(CLICK)
    print(f"OK {width}px • manual, deep links, navigation, system setting, freeze", flush=True)


def players(browser, base):
    pages = frames = 0
    for p in sorted(SITE.rglob("index.html")):
        path = p.relative_to(SITE).as_posix().removesuffix("index.html")
        if "javascripts/motion.js" not in p.read_text("utf-8"):
            continue
        zh = path.startswith("zh/")
        browser.open(base + path, 320 if zh else 1366, zh, reduced=False)
        result = browser.js("""(() => {
            const toggle=document.querySelector("article .motion-switch");
            const nodes=[...document.querySelectorAll('article div[id^="figure-"],article [data-reading]')];
            if (!toggle || !nodes.length) return "missing";
            if (document.documentElement.scrollWidth > document.documentElement.clientWidth+1) return "overflow";
            const status=()=>nodes.map(root=>root.querySelector('button[data-playing]')?.dataset.playing);
            if (!status().every(v=>v==='true')) return "startup";
            toggle.click();
            if (!status().every(v=>v==='false')) return "pause";
            toggle.click();
            if (!status().every(v=>v==='true')) return "resume";
            return nodes.length;
        })()""")
        if not isinstance(result, int) or browser.errors:
            raise RuntimeError(f"{path} {result} {browser.js(STATE)} {browser.errors}")
        pages += 1
        frames += result
    if not pages:
        raise RuntimeError("Build the course first")
    print(f"OK {pages} pages • {frames} players started, paused and resumed", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chrome")
    parser.add_argument("--quick", action="store_true")
    args = parser.parse_args()
    with preview(args.chrome or find_chrome()) as (browser, base):
        for width in (320, 1366):
            scope(browser, base, width)
        if not args.quick:
            players(browser, base)
