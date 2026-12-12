"""Exercise bookmarks and real language switches against a local build."""

import argparse
import json
import time

from check_browser import find_chrome, preview


def wait_for_page(browser, url):
    expected = json.dumps(url)
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        time.sleep(.06)
        if browser.js(f"location.href==={expected} && document.readyState==='complete'"
                      " && !!document.querySelector('article') && !!document.querySelector(':target')"):
            browser.js("""(async()=>{
              if(window.MathJax?.startup?.promise) await MathJax.startup.promise;
              await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
            })()""")
            gap = browser.js("""document.querySelector(':target').getBoundingClientRect().top -
                                 document.querySelector('.md-header').getBoundingClientRect().bottom""")
            if -2 <= gap < 510:
                if browser.errors:
                    raise RuntimeError(browser.errors)
                return
    raise RuntimeError(f"Expected {url}, got {browser.js('location.href')}, {browser.errors}")


def translate(browser, expected):
    browser.js("""(() => {
        const target = Array.from(document.querySelectorAll('.md-select__link[hreflang]'))
            .find(a=>a.hreflang!==document.documentElement.lang);
        target.focus({preventScroll:true});
        target.click();
    })()""")
    wait_for_page(browser, expected)


def check(browser, base, width):
    # Page-by-page direct targets, including the second question of a lesson.
    pairs = [
        "BASICS/#python-pack", "TOPICS/#python-pack", "#python-pack", "#find", "#examples", "#bridge-evidence", "TOPICS/#area-learn", "TOPICS/graph/#figure-graph-walk",
        "#bridge-use", "TOPICS/#area-use", "TOPICS/flow/#figure-flow-solve",
        "TOPICS/flow/#compare-flow-solve", "MACHINE_LEARNING/descent/#compare-b08a",
        "TOPICS/physics/#figure-physics-grid", "TOPICS/agents/#figure-agents-retry",
        "TOPICS/ranking/#figure-ranking-mmr",
        "#bridge-sequence", "TOPICS/#area-sequence", "TOPICS/rope/#figure-rope-extend",
        "TOPICS/constrained/#figure-constrained-token", "TOPICS/speculative/#figure-speculative-cost",
        "TOPICS/ssm/#figure-ssm-scan",
        "#bridge-learning", "TOPICS/#area-learning", "TOPICS/acquire/#figure-acquire-audit",
        "TOPICS/descent2/#figure-descent2-weights", "TOPICS/scaling/#figure-scaling-budget",
        "TOPICS/selfsupervised/#figure-selfsupervised-views",
        "TOPICS/clip/#figure-clip-labels", "TOPICS/dpo/#figure-dpo-trajectory",
        "TOPICS/causal/#figure-causal-worlds", "BASICS/terms/#term-gqa", "BASICS/xor/#figure-xor-compare",
        "BASICS/decoder/#research", "BASICS/decoder/#section-3",
        "BASICS/boost/#figure-boost-gain", "BASICS/ctc/#figure-ctc-forward",
        "BASICS/calibration/#figure-calibration-bins", "BASICS/norms/#figure-norms-geometry",
        "BASICS/information/#figure-information-teacher", "BASICS/matrices/#quiz-2",
        "BASICS/02/#read-output-2", "TOPICS/clip/#read-output",
        "BASICS/06/#run-example", "TOPICS/rag/#derive", "BASICS/03/#practice-3",
    ]
    for route in pairs:
        url = base + "zh/" + route
        browser.open(url, width, False)
        wait_for_page(browser, url)
        translate(browser, base + route)
    if not browser.js("document.querySelectorAll('.pc-bar button')[2].getAttribute('aria-pressed')==='true'"):
        raise RuntimeError("Chapter practice case lost in translation")
    path = "TOPICS/rope/"
    browser.open(base + path + "#figure-rope-turn", width, False)
    browser.js("""(() => {
        const root=document.getElementById('figure-rope-turn');
        root.querySelectorAll('.rp-select')[3].click();
        root.querySelectorAll('.rp-start')[1].click();
        root.querySelectorAll('.rp-jump')[3].click();
        root.scrollIntoView({block:'center',behavior:'instant'});
    })()""")
    translate(browser,base + "zh/" + path + "?scene=rope-turn.4.3.1#figure-rope-turn")
    if not browser.js("""document.querySelector('[data-rope=turn][data-bookmarked] .rp-outputs')
                         ?.textContent.includes('−90°')"""):
        raise RuntimeError("Lost rotary position or initial angle")

    # Change only the coupling. Switch languages while the explanation,
    # possibly below a tall diagram, is in view.
    path = "TOPICS/flow/"
    browser.open(base + "zh/" + path, width, False)
    browser.js("""(() => {
        const guide=document.querySelector('#compare-flow-solve').closest('.scene-guide');
        guide.querySelectorAll('button.pair-option')[1].click();
        guide.scrollIntoView({block:'start',behavior:'instant'});
    })()""")
    translate(browser,base + path + "?scene=flow-solve.1.1.3#figure-flow-solve")
    if not browser.js("""document.querySelector('#compare-flow-solve')
       .closest('.scene-guide').querySelectorAll('.pair-option')[1].getAttribute('aria-pressed')==='true'"""):
        raise RuntimeError("Comparison B lost in translation")

    # Combine a mode, a negative scale and a stepped budget, then leave the
    # saved figure. The next heading must drop all of the previous settings.
    path = "TOPICS/flow/"
    browser.open(base + "zh/" + path + "#figure-flow-solve", width, False)
    browser.js("""(() => {
        const root=document.getElementById('figure-flow-solve');
        root.querySelectorAll('.fm-select')[2].click();
        root.querySelectorAll('.fm-jump')[1].click();
        root.scrollIntoView({block:'center',behavior:'instant'});
    })()""")
    translate(browser,base + path + "?scene=flow-solve.1.2.3#figure-flow-solve")
    if not browser.js("""document.querySelector('[data-flow=solve][data-bookmarked]')
                          ?.textContent.includes('x = 1.38')"""):
        raise RuntimeError("Lost reflected trajectory")
    browser.js("""(() => {
        location.hash = '#intuition';
        document.getElementById('intuition').scrollIntoView({block:'start',behavior:'instant'});
    })()""")
    translate(browser,base + "zh/" + path + "#intuition")
    # The language switch must follow the actual row after a control change.
    browser.open(base + "zh/LLM/#figure-attention", width, True)
    browser.js("""(() => {
        const input = document.querySelector('[data-ai-demo=attention] input[type=range]');
        input.value=3;
        input.dispatchEvent(new Event('input',{bubbles:true}));
    })()""")
    translate(browser, base + "LLM/?lab=attention&x=3#figure-attention")
    if not browser.js("""document.querySelector('[data-ai-demo=attention] input[type=range]').value === '3'
        && document.querySelector('[data-ai-demo=attention] .play-toggle').dataset.playing === 'false'"""):
        raise RuntimeError("Language switch lost the selected attention score step")
    # Choose an unmasked negative value using only one comparison preset.
    browser.js("""(() => {
        const b = document.querySelectorAll('#figure-attention .pair-option')[1];
        b.scrollIntoView({behavior:'instant',block:'center'});
        b.click();
    })()""")
    translate(browser, base + "zh/LLM/?lab=attention&x=3&mode=3#figure-attention")
    if not browser.js("""document.querySelectorAll('#figure-attention .pair-option')[1]
        .getAttribute('aria-pressed')==='true' &&
        document.querySelector('#figure-attention [data-scene]').textContent.includes('−6.118')"""):
        raise RuntimeError("Negative value comparison lost in translation")
    # The discovery cards use real URLs that restore the intended frame.
    browser.open(base+"zh/#find",width,False)
    browser.js("""document.querySelectorAll(".ff-pair a")[5].click()""")
    expected="TOPICS/dpo/?scene=dpo-trajectory.5.2.1#figure-dpo-trajectory"
    wait_for_page(browser,base+"zh/"+expected)
    translate(browser,base+expected)
    # Moving between quite short index sections must not rewrite the URL to
    # the preceding section, even when both remain visible in the viewport.
    browser.open(base + "TOPICS/", width, True)
    for key in ("dpo", "rag", "graph", "attention", "activations"):
        selector = json.dumps(f'.study-jumps a[href="#{key}"]')
        browser.js(f"document.querySelector({selector}).click()")
        wait_for_page(browser, base + "TOPICS/#" + key)
    translate(browser, base + "zh/TOPICS/#activations")
    print(f"OK {width}px • {len(pairs)} section pairs, frame state, index jumps", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chrome")
    parser.add_argument("--width", type=int, action="append")
    args = parser.parse_args()
    with preview(args.chrome or find_chrome()) as (browser, base):
        for width in args.width or (320, 1366):
            check(browser, base, width)


if __name__ == "__main__":
    main()
