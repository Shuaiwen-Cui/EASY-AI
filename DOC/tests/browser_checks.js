// Evaluated in a fresh page by check_browser.py after load.
(async () => {
  const all = selector => Array.from(document.querySelectorAll(selector));
  const issues = [];
  const check = (condition, msg) => { if (!condition) issues.push(msg); };
  if (window.MathJax?.startup?.promise) await MathJax.startup.promise;
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const html = document.documentElement;
  const math = all('article .arithmatex');
  const quizzes = all('article .ai-quiz');
  const diagrams = all('article div[id^="figure-"], article [data-reading]');
  check(html.scrollWidth <= html.clientWidth + 1, 'page overflows');
  check(!all('article details:not([open])').length, 'folded explanation');
  for (const toggle of all("article .jump-open")) {
    const list = document.getElementById(toggle.getAttribute("popovertarget"));
    const links = Array.from(list.querySelectorAll("a"));
    const labels = links.map(a=>a.textContent.trim());
    check(links.length>1 && labels.every(Boolean) && new Set(labels).size===links.length,
          "missing or duplicate shortcut names");
    check(links.every(a=>document.getElementById(a.hash.slice(1))), "missing shortcut destination");
    toggle.click();
    const rect=list.getBoundingClientRect();
    check(list.matches(":popover-open") && rect.width>0 && rect.left>=-1 && rect.right<=html.clientWidth+1 &&
          list.scrollWidth<=list.clientWidth+1, "shortcut menu overflow");
    list.querySelector("button").click();
    check(!list.matches(":popover-open"), "shortcut menu did not close");
  }
  for (const img of all('article img')) {
    if (img.loading !== 'lazy') check(img.complete && img.naturalWidth > 0, 'broken illustration '+img.src);
  }
  for (const url of performance.getEntriesByType("resource").map(r => r.name)) {
    if (/^https?:/.test(url)) check(new URL(url).origin === location.origin, 'external request: '+url);
  }
  const directory=document.querySelector("article .lex-directory");
  if (directory) {
    const entries=all(".lex-entry");
    check(entries.length>=256 && entries.every(e=>!e.hidden),"incomplete glossary");
    check(entries.every(e=>e.querySelector("h3 span[lang]") && e.querySelector(".lex-eg") &&
      e.querySelector(".lex-note") && e.querySelector(".lex-go").hash),"incomplete glossary card");
    const input=document.querySelector("article .lex-search input");
    const search=q=>{input.value=q;input.dispatchEvent(new Event("input",{bubbles:true}))};
    const found=()=>all("article .lex-entry:not([hidden]) h3").map(h=>h.id);
    const quick=all("article .lex-symbols button");
    check(quick.length===14,"missing notation controls");
    for (const [i,id] of ["summation","product-symbol","partial-derivative","gradient","expectation",
                           "vector-norm","transpose","absolute-value","logarithm","argmax",
                             "combinations","density","cdf","frobenius"].entries()) {
      quick[i].click();
      check(document.querySelector(".lex-first").hash==="#term-"+id,"notation lookup: "+id);
    }
    for(const [query,id] of [["LN","layernorm"],["ln","logarithm"],["\\partial","partial-derivative"]]){
      search(query);
      check(document.querySelector(".lex-first").hash==="#term-"+id,"symbol shortcut: "+query);
    }
    search("g q a");
    check(found()[0]==="term-gqa","missing subword match");
    document.querySelectorAll("article .lex-groups button")[1].click();
    check(found().length===0,"glossary topic filter");
    document.querySelector("article .lex-search button").click();
    check(found().length===entries.length,"glossary reset");
    search(html.lang==="zh"?"Recall":"召回率");
    check(found().includes("term-recall"),"missing cross-language match");
    search("");
  }
  if (diagrams.some(el=>el.id)) {
    const launch=document.querySelector("article .lex-launch");
    check(!!launch,"glossary shortcut absent");
    check(!performance.getEntriesByType("resource").some(r=>r.name===launch.href),
          "full glossary loaded before lookup");
    const hints=all("article .lex-hint");
    check(hints.length<=5 && hints.every(a=>!!a.closest("p") && !a.closest("code,.arithmatex,.ai-quiz")),
          "intrusive glossary links");
    const signs=all("article a.lex-sign");
    check(all(".lex-notation").length<=2 && signs.every(a=>
      a.closest(".lex-notation")?.previousElementSibling?.matches("div.arithmatex")),
      "notation hints inside math or too frequent");
    check(new Set(signs.map(a=>a.hash)).size===signs.length,"repeated symbol");
    const actual=signs[0] || hints[0] || launch;
    const original=location.href;
    actual.scrollIntoView({block:"center",behavior:"instant"});
    // Browser scroll anchoring can compensate for shifts higher up the
    // document. Measure the text the reader sees, not the document offset.
    const y=actual.getBoundingClientRect().top;
    actual.click();
    for(let n=0;n<60&&!document.querySelector(".lex-modal .lex-entry");n++)
      await new Promise(r=>setTimeout(r,25));
    const dialog=document.querySelector("dialog.lex-modal");
    check(dialog.open && dialog.querySelector(".lex-entry"),"lookup has no content");
    if(actual.hash)check(dialog.querySelector("h3 a")?.hash===actual.hash,"wrong inline definition");
    const input=dialog.querySelector("input");
    input.value="GQA";input.dispatchEvent(new Event("input",{bubbles:true}));
    const jump=dialog.querySelector(".lex-entry .lex-go");
    check(jump?.hash==="#figure-kvcache-heads" && jump.pathname.endsWith("TOPICS/kvcache/") &&
          jump.pathname.includes("/zh/")===(html.lang==="zh"),"localized lesson jump failed");
    check(dialog.scrollWidth<=dialog.clientWidth+2,"lookup clipped");
    check(dialog.querySelector(".lex-search button").offsetHeight<=51,"wrapped clear button");
    // Simulate an early paragraph growing as a local math font loads.
    if (location.pathname.endsWith("BASICS/12/")) {
      const line=document.createElement("div");
      line.style.height="18px";
      document.querySelector("article").prepend(line);
    }
    dialog.querySelector(".lex-close").click();
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    for (let n=0;n<20 && html.classList.contains("lex-open");n++)
      await new Promise(done=>requestAnimationFrame(done));
    const offset=actual.getBoundingClientRect().top-y;
    check(!dialog.open && !html.classList.contains("lex-open") && location.href===original &&
          document.activeElement===actual && Math.abs(offset)<3,"lookup lost place: "+offset);
  }
  for (const item of math) {
    const graphic = item.querySelector('mjx-container > svg');
    const label = item.textContent.trim().slice(0,60);
    check(graphic && item.querySelector('mjx-assistive-mml') &&
          !item.querySelector('[data-mml-node=merror]'), 'bad math: '+label);
    if (!graphic) continue;
    const rect = graphic.getBoundingClientRect();
    check(rect.width > 0 && rect.height > 0, 'empty math: '+label);
    check(rect.width <= item.clientWidth+1, 'wide math: '+label);
    if (item.tagName === 'DIV') check(item.scrollWidth <= item.clientWidth+3, 'display scroll: '+label);
  }
  const switches=all("article .motion-switch");
  check(switches.length===Number(diagrams.length>0),"autoplay switch missing or duplicated");
  if (switches.length) {
    const toggle=switches[0];
    check(toggle.disabled && toggle.getAttribute("role")==="switch" &&
          toggle.getAttribute("aria-checked")==="false","autoplay switch ignores system setting");
  }
  for (const diagram of diagrams) {
    const play=diagram.querySelectorAll("button[data-playing]");
    check(play.length===1 && play[0].dataset.playing==="false",diagram.id+" running despite reduced motion");
    const name = diagram.dataset.aiDemo || diagram.getAttributeNames().find(k => k.startsWith('data-'));
    check(diagram.querySelector("button"), name+' not mounted');
    check(diagram.scrollWidth <= diagram.clientWidth + 2, name+' overflows');
    if (diagram.id.startsWith("figure-") && !diagram.dataset.aiDemo) {
      const address = globalThis.EasyScenes?.link(diagram,location.href);
      check(address && new URL(address).hash === "#"+diagram.id, "missing state for "+diagram.id);
      check(diagram.nextElementSibling?.querySelector(".scene-copy")?.getAttribute("aria-controls")===diagram.id,
            "missing scene link for "+diagram.id);
    }
    if (diagram.dataset.aiDemo) {
      check(diagram.querySelector('[data-scene]')?.childElementCount > 0, name+' missing initial frame');
      check(diagram.querySelector('.play-toggle')?.dataset.playing === 'false', name+' ignores reduced motion');
      check(diagram.id === "figure-"+name && !!document.querySelector(':is(.lesson-path,.study-shortcuts) a[href="#'+diagram.id+'"]'),
            name+" missing figure shortcut");
      check(diagram.querySelector(".frame-link")?.getAttribute("aria-label"), name+" missing share label");
      const range=diagram.querySelector('input[type=range]');
      const select=diagram.querySelector(".adjust select:not(.playback-rate)");
      const presets=Array.from(diagram.querySelectorAll(".frame-pair button.pair-option"));
      check(presets.length===2 && diagram.querySelector(".pair-note")?.textContent.trim(),
            "incomplete comparison for "+name);
      const href=location.href;
      for (const pick of [...presets,presets[0]]) {
        pick.click();
        check(+range.value===+pick.dataset.point && (select?.selectedIndex||0)===+pick.dataset.mode,
              "failed comparison "+name);
        check(pick.getAttribute("aria-pressed")==="true" &&
              presets.filter(p=>p.getAttribute("aria-pressed")==="true").length===1 &&
              document.getElementById(pick.getAttribute("aria-controls"))?.childElementCount,
              "comparison highlight "+name);
        check(location.href===href && play[0].dataset.playing==="false" &&
              diagram.scrollWidth<=diagram.clientWidth+2 && pick.scrollWidth<=pick.clientWidth+2,
              "comparison interrupted reading "+name);
        const scene=diagram.querySelector("[data-scene]");
        check(!/\bNaN\b/.test(scene.textContent) &&
              ![...scene.querySelectorAll(".readings b,svg text")].some(el=>el.textContent==="undefined"),
              "comparison value "+name);
        const lang=new URL(document.querySelector("a.md-select__link[hreflang]").href);
        const copy=EasyAI.frames.read(lang.search,name,{
          min:+range.min,max:+range.max,step:+range.step,choices:select?.options
        });
        check(copy && copy.x===+range.value && copy.mode===(select?.selectedIndex||0) &&
              lang.hash==="#"+diagram.id,"comparison language link "+name);
      }
      for (const anchor of all('article a[href*="lab="]')) {
        const url=new URL(anchor.href);
        if (url.pathname!==location.pathname || url.hash!=="#"+diagram.id) continue;
        const data=EasyAI.frames.read(url.search,name,{
          min:+range.min,max:+range.max,step:+range.step,choices:select?.options
        });
        check(!!data,"invalid input or mode for "+anchor.href);
      }
    }
    for (const slider of diagram.querySelectorAll('input[type=range]')) {
      for (const v of [slider.min, slider.max]) {
        slider.value = v;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        check(!/\bNaN\b/.test(diagram.textContent), name+' invalid value at '+v);
        check(diagram.scrollWidth <= diagram.clientWidth + 2, name+' overflows at '+v);
      }
    }
    if (diagram.dataset.acquire || diagram.dataset.selfsupervised || diagram.dataset.descent2 || diagram.dataset.scaling) {
      const seek=x=>{
        const input=diagram.querySelector("input");
        input.value=x;input.dispatchEvent(new Event("input",{bubbles:true}));
      };
      const press=(s,i=0)=>diagram.querySelectorAll(s)[i].click();
      const shows=(s,v)=>diagram.querySelector(s).textContent.includes(v);
      if (diagram.dataset.acquire) {
        const values=()=>Array.from(diagram.querySelectorAll(".aq-stats b"),el=>el.textContent).join(" ");
        press(".aq-reset");
        if (diagram.dataset.acquire==="ask") {
          seek(3);
          check(values()==="5 3 3" && shows(".aq-status","[5, 5]"),"three binary tests");
          press(".aq-cut",0);
          check(values()==="0 1 3","in order wins for the lowest cut");
        } else if (diagram.dataset.acquire==="risk") {
          check(values()==="34/128 26/128 8","first test at the entropy maximum");
          check(Array.from(diagram.querySelectorAll(".aq-twins span")).every(el=>
            Math.abs(el.getBoundingClientRect().top-diagram.querySelector(".aq-twins span").getBoundingClientRect().top)<2),"broken query labels");
          seek(6);
          check(values()==="34/128 10/128 24","prefer frequent settings");
          press(".aq-mode",0);
          check(values()==="16/56 10/56 6","usage changes the evaluation denominator");
        } else {
          check(values()==="42.86% 28.57% 28.57%","inverse probability correction");
          press(".aq-mode",3);press(".aq-cut",0);
          check(values().startsWith("50%") && values().endsWith("14.29%"),"missing support, different ground truth");
        }
        press(".aq-reset");
      }
      if (diagram.dataset.descent2) {
        const word=s=>shows(".ddn-reader",s);
        press(".ddn-reset");
        if (diagram.dataset.descent2==="curve") {
          press(".ddn-pick1",1);seek(3);
          check(word("3.2"),"amplification at interpolation");
        } else if (diagram.dataset.descent2==="weights") {
          seek(8);check(word("0.4") && word("0.8") && word("0.16"),"shortest exact fit");
        } else {
          press(".ddn-pick0",1);seek(6);
          check(word("1.184") && word("1.788"),"new test points flip the slope");
        }
        press(".ddn-reset");
      }
      if (diagram.dataset.selfsupervised) {
        const state=n=>press('[data-ssl-key="mode"][data-ssl-value="'+n+'"]');
        const word=s=>shows(".ssl-live",s);
        press('[data-ssl-action="reset"]');
        if (diagram.dataset.selfsupervised==="views") {
          state(1);seek(5);
          check(word("I = 0") && word("(0, 0)"),"same code for every view");
        } else if (diagram.dataset.selfsupervised==="spread") {
          state(2);seek(5);check(word("0.495"),"one dimension's variance is too small");
        } else {
          state(1);seek(4);
          check(word("C = 0") && word("1.414"),"nonlinear dependence at zero covariance");
        }
        press('[data-ssl-action="reset"]');
      }
      if (diagram.dataset.scaling) {
        const state=n=>press('[data-scl="'+n+'"]');
        const word=s=>shows("[role=status]",s);
        state("reset");
        if (diagram.dataset.scaling==="tokens") {
          state("0-1");seek(3);
          check(word("0.288") && word("BAB"),"greedy continuation and teacher forcing differ");
        } else if (diagram.dataset.scaling==="budget") {
          state("0-1");state("1-1");seek(3);
          check(word("1.5841") && word("50.502"),"unrounded compute minimum");
        } else {
          state("0-0");state("1-1");seek(28);
          check(word("25.87"),"training and inference costs combined");
        }
        state("reset");
      }
    }
    if (diagram.dataset.rope) {
      const press=(name,i=0)=>diagram.querySelectorAll(".rp-"+name)[i].click();
      const values=()=>Array.from(diagram.querySelectorAll(".rp-outputs strong"),el=>el.textContent).join(" ");
      press("reset");
      if (diagram.dataset.rope==="turn") {
        check(values()==="2 −90° 0","initial perpendicular vectors");
        press("jump",3);
        check(values()==="2 −90° 0","shift preserves the score");
        press("start",1);
        check(values()==="2 0° 1","K now catches up");
      } else if (diagram.dataset.rope==="bands") {
        check(values()==="0.4619 0.5 16","fast and slow bands");
        press("select",0);
        check(values()==="0 1 4, 8, 12, 16","both frequencies alias");
      } else {
        press("select",1);press("jump",1);
        check(values()==="0.9595 0.9595 1","uniform interpolation");
        press("select",2);press("jump",2);
        check(values()==="0.4976 0.9619 4","preserving the fast rate");
      }
      press("reset");
    }
    if (diagram.dataset.ssm || diagram.dataset.constrained || diagram.dataset.speculative) {
      const pick=selector=>diagram.querySelector(selector).click();
      const seek=n=>{
        const slider=diagram.querySelector("input");
        slider.value=n;slider.dispatchEvent(new Event("input",{bubbles:true}));
      };
      if (diagram.dataset.ssm) {
        const state=(key,n)=>pick('[data-ssm-key="'+key+'"][data-ssm-value="'+n+'"]');
        const test=s=>diagram.querySelector(".ssm-live").textContent.includes(s);
        pick('[data-ssm-action="reset"]');
        if (diagram.dataset.ssm==="scan") {
          state("mode",2);state("start",4);seek(5);
          check(test("3, 1.5, 4.75, 4.75"),"order matters in a scan");
        } else if (diagram.dataset.ssm==="kernel") {
          state("skip",1);seek(3);
          check(test("0, 0, 4, 2"),"pulse response depends on the pattern");
        } else {
          state("pattern",2);state("start",4);seek(3);
          check(test("4, 6, 4, 4") && test("4, 6, 4, 2"),"separate zero and missing input");
        }
        pick('[data-ssm-action="reset"]');
      }
      if (diagram.dataset.constrained) {
        const state=(group,n)=>diagram.querySelectorAll(".cgd-pick"+group)[n].click();
        const test=s=>diagram.querySelector(".cgd-reader").textContent.includes(s);
        pick(".cgd-reset");
        if (diagram.dataset.constrained==="prefix") {
          state(0,2);seek(6);
          check(test("[CAT]?") && test("—"),"reject a trailing question mark");
        } else if (diagram.dataset.constrained==="token") {
          state(0,1);state(1,1);seek(3);
          check(test("[D + OG") && test("—"),"unfinished token suffix");
        } else {
          state(0,1);seek(8);
          check(test("50%") && test("40/70 = 57.1%"),"conditional mass differs");
        }
        pick(".cgd-reset");
      }
      if (diagram.dataset.speculative) {
        const state=value=>pick('[data-spd="'+value+'"]');
        const test=s=>diagram.textContent.includes(s);
        state("reset");
        if (diagram.dataset.speculative==="mass") {
          state("0-1");state("1-1");seek(4);
          check(test("48%") && test("36%") && test("16%"),"wrong redistribution");
        } else if (diagram.dataset.speculative==="block") {
          state("0-3");state("1-0");seek(8);
          check(test("ABCA"),"bonus token depends on accepted prefix");
        } else {
          state("1-2");state("2-1");seek(5);
          check(test("0.82×"),"expensive draft is slower");
        }
        state("reset");
      }
    }
    if (diagram.dataset.flow) {
      const press=(name,i=0)=>diagram.querySelectorAll(".fm-"+name)[i].click();
      const values=()=>Array.from(diagram.querySelectorAll(".fm-outputs strong"),el=>el.textContent).join(" ");
      press("reset");
      if (diagram.dataset.flow==="meet") {
        check(values()==="1 1 16","optimal shared velocity");
        press("select",4);
        check(values()==="1 1 32","one training velocity at the crossing");
      } else if (diagram.dataset.flow==="field") {
        check(values()==="1.707 2 0.707","Gaussian flow midpoint");
        press("select",1);press("start",0);
        check(values()==="−1 2 1","constant displacement");
        press("select",2);
        check(values().endsWith("0.316"),"negative correlation narrows the cloud");
      } else {
        check(values()==="σ = 0.72 σ = 0.9375","equal-budget Euler and Heun");
        press("jump",0);
        check(values()==="σ = 0 —","Euler collapse, Heun unavailable");
        press("select",2);press("jump",1);
        check(values()==="σ = 0.1 σ = 0.62" && diagram.textContent.includes("x = 1.38"),"signed scale and spread differ");
      }
    }
    if (diagram.dataset.ranking) {
      const get=(n,i=0)=>diagram.querySelectorAll(".rk-"+n)[i];
      const set=n=>{const s=diagram.querySelector("input");s.value=n;s.dispatchEvent(new Event("input"));};
      get("reset").click();
      if (diagram.dataset.ranking==="pool"){
        const inTop=()=>!!diagram.querySelector('[data-route="F"]');
        check(!inTop(),"F missing from initial candidates");
        set(6);check(inTop(),"F at rank five");
        set(7);check(!inTop(),"F removed by score");
        get("mode",1).click();check(inTop(),"F restored by reader");
      } else if(diagram.dataset.ranking==="discount") {
        set(6);check(get("stats").textContent.includes("0.554"),"top-five discount");
        get("mode",1).click();check(get("stats").textContent.includes("0.753"),"linear gain");
      } else {
        set(5);check(get("stats").textContent.includes("0.868"),"moderate diversification");
        get("mode",3).click();check(get("stats").textContent.includes("0.811"),"third topic");
      }
    }
    if (diagram.dataset.physics) {
      diagram.querySelector('[data-phy-action="reset"]').click();
      const choose=(k,v)=>diagram.querySelector('[data-phy-key="'+k+'"][data-phy-value="'+v+'"]').click();
      const has=n=>diagram.textContent.includes(n);
      if (diagram.dataset.physics==="spring") {
        choose("model",1);choose("tick",32);
        check(has("0.5"),"initial push at a quarter period");
        choose("model",0);choose("launch",0.5);choose("tick",32);
        check(has("−0.5"),"initial speed mismatch survives the equation check");
      } else if (diagram.dataset.physics==="fit") {
        choose("law",1);choose("penalty",2);choose("tick",12);
        check(has("0.35") && has("0.7"),"incorrect physical constraint");
      } else {
        choose("freq",1);choose("mesh",1);choose("tick",8);
        check(has("−12.6")&&!has("26.46"),"grid misses the peak");
        choose("mesh",2);
        check(has("26.46"),"extra sample exposes residual");
      }
    }
    if (diagram.dataset.agents) {
      const pick=k=>diagram.querySelector('[data-agt="'+k+'"]').click();
      const status=()=>diagram.querySelector('[role=status]').textContent;
      const finish=()=>{const s=diagram.querySelector("input");s.value=s.max;s.dispatchEvent(new Event("input"));};
      pick("reset");
      if (diagram.dataset.agents==="trace") {
        pick("copy1");pick("done1");finish();
        check(status().includes("64"),"edition B with 80 pages read");
      } else if(diagram.dataset.agents==="retry") {
        pick("limit1");pick("fault1");finish();
        check(status().includes("4 / 4") && status().includes("48"),"retry succeeded");
        pick("limit0");
        check(status().includes("2 / 3"),"reserve a call for subtraction");
      } else {
        pick("count1");pick("rule1");finish();
        check(status().includes("5 / 6") && status().includes("1 / 6"),"evidence across repetitions");
        pick("rule0");
        check(status().includes("6 / 6") && status().includes("3 / 6"),"answer-only score");
      }
    }
    if (diagram.dataset.xor) {
      const click = (name,i) => diagram.querySelector('[data-xr="'+name+'"][data-i="'+i+'"]').click();
      const read = selector => diagram.querySelector(selector).textContent;
      const reset = () => diagram.querySelector(".xr-reset").click();
      reset();
      if (diagram.dataset.xor === "train") {
        click("at",2);
        check(read(".xr-stats").includes("2 / 4") && read(".xr-keys").includes("0.5044"),"XOR step seven");
        click("at",3);
        check(read(".xr-stats").includes("4 / 4") && read(".xr-keys").includes("0.4997"),"XOR threshold");
        click("at",5);
        const ctx=diagram.querySelector("canvas").getContext("2d");
        const center=()=>ctx.getImageData(130,130,1,1).data;
        check(center()[1]>center()[2],"missing teal region");
        click("net",1);
        check(center()[1]<center()[2],"missing purple region");
        click("net",3);
        check(center()[3]===0 && read(".xr-stats").includes("0.6931"),"XOR zero init");
      }
      if (diagram.dataset.xor === "trace") {
        check(read(".xr-sum").includes("0.06015"),"missing first readout update");
        click("param",1);
        check(Array.from(diagram.querySelectorAll(".xr-rows b")).every(b=>b.textContent==="0.00000"),
              "XOR first batch used a new readout weight");
        click("time",1);
        check(read(".xr-sum").includes("0.50462"),"missing second update");
      }
      if (diagram.dataset.xor === "compare") {
        check(read(".xr-score").includes("40")&&diagram.querySelectorAll(".xr-miss").length===40,
              "XOR initial grid");
        click("batch",1);
        check(read(".xr-score").includes("52")&&diagram.querySelectorAll(".xr-miss").length===52,
              "XOR expanded training set");
        click("pair",1);
        check(read(".xr-duo").includes("100 / 100")&&diagram.querySelectorAll(".xr-miss").length===26,
              "XOR combined model");
        diagram.querySelector(".xr-toggle").click();
        check(!diagram.querySelector(".xr-miss"),"XOR error toggle");
      }
    }
    if (diagram.dataset.calibration) {
      const choose = (i,group=0) => diagram.querySelector('[data-cal-item="'+group+'-'+i+'"]').click();
      const see = () => diagram.querySelector('.cal-visual').textContent;
      if (diagram.dataset.calibration==='reliability') {
        choose(0);check(see().includes("7/10"),"calibration first ten");
        choose(1);check(see().includes("15/20"),"calibration another ten");
      } else if (diagram.dataset.calibration==='bins') {
        choose(0);check(see().includes("12%") && see().includes("0.1600"),"ECE in four bins");
        diagram.querySelector("[data-cal-flip]").click();
        check(see().includes("10%") && see().includes("0.1760"),"ECE and Brier diverge");
        diagram.querySelector("[data-cal-flip]").click();
        choose(1);check(see().includes("0 / 50") && see().includes("0.1600"),"ECE cancellation");
        choose(0,1);check(see().includes("4 / 50"),"ECE expose an error");
      } else {
        choose(2);check(see().includes("0.5919 → 0.5604"),"temperature helps A");
        choose(3);check(see().includes("0.4127 → 0.4708"),"temperature hurts B");
      }
    }
    if (diagram.dataset.boost) {
      const choose=i=>diagram.querySelectorAll('.bst-mode')[i].click();
      const scene=()=>diagram.querySelector('.bst-scene').textContent;
      const tick=v=>{
        const s=diagram.querySelector("input");
        s.value=v;
        s.dispatchEvent(new Event("input"));
      };
      if(diagram.dataset.boost==="rows") {
        tick(3);
        check(scene().includes("−1.40") && scene().includes("0.56"),"boost leaf stats");
        choose(1);check(scene().includes("−1.50") && scene().includes("0.75"),"boost even prior");
      } else if(diagram.dataset.boost==="gain") {
        tick(5);
        check(scene().includes("4.9551") && scene().includes("−10.000"),"boost isolate seed six");
        choose(2);check(scene().includes("k = 3") && scene().includes("1.3183"),"boost shrink leaves");
        choose(0);check(scene().includes("k = 3") && scene().includes("0.6533"),"boost residuals");
      } else {
        tick(20);
        check(scene().includes("6.5322") && scene().includes("−1.2161"),"boost overshoot");
        tick(6);check(scene().includes("1.3889"),"boost damped Newton");
      }
    }
    if (diagram.dataset.norms) {
      const pick=(key,i)=>diagram.querySelector('[data-key="'+key+'"][data-value="'+i+'"]').click();
      const art=()=>diagram.querySelector('.nrm-art').textContent;
      if(diagram.dataset.norms==="axes"){
        const blocks = Array.from(diagram.querySelectorAll(".nrm-grid [data-cell]"));
        const fold = diagram.querySelector(".nrm-fold");
        const selected = () => blocks.findIndex(el=>el.getAttribute("aria-pressed")==="true");
        const included = () => blocks.flatMap((el,i)=>el.classList.contains("nrm-in")?[i]:[]).join();
        check(blocks.length===8 && selected()===0 && included()==="0,2,4,6","BN slice");
        fold.click();
        check(diagram.querySelector(".nrm-closed") && selected()===0,"compact cube");
        fold.click();
        blocks[7].click();
        check(!diagram.querySelector(".nrm-closed") && selected()===7 && included()==="1,3,5,7","far cube cell");
        blocks[0].click();
        pick("batch",0);check(art().includes("−1.3416"),"norms batch U");
        pick("batch",1);check(!art().includes("−1.3416"),"norms batch V");
        check(blocks[2].textContent.trim()==="−9","edited cube value");
        check(diagram.querySelector(".nrm-tracks button strong").textContent==="0","linked BN output");
        pick("mode",2);check(art().includes("0.4472") && included()==="0,1","norms RMS axis");
      } else if (diagram.dataset.norms==="geometry") {
        pick("example",1);check(art().includes("0.822"),"norms translation");
        pick("example",0);
        const shift=diagram.querySelector(".nrm-shift input");
        shift.value="4";shift.dispatchEvent(new Event("input"));
        check(art().includes("0.822"),"norms translation slider");
        pick("example",7);check(art().includes("0.2582"),"norms small input");
      } else {
        pick("phase",3);check(art().includes("−0.0958"),"norms eval");
        pick("reverse",1);check(art().includes("−0.3101"),"norms train order");
      }
    }
    if (diagram.dataset.ctc) {
      const choose=op=>diagram.querySelector('[data-ctc-op="'+op+'"]').click();
      const art=()=>diagram.textContent;
      if (diagram.dataset.ctc==="collapse"){
        choose("choose0");check(art().includes("AA"),"CTC blank keeps duplicate");
        choose("choose3");check(art().includes("∅"),"CTC only blanks");
      } else if(diagram.dataset.ctc==="forward") {
        choose("choose0");choose("jump3");choose("next");
        check(art().includes("39.84"),"CTC gradient step");
        choose("jump2");
        for(const [i,v] of ["342","180","120"].entries()){
          choose("choose"+i);check(art().includes(v),"CTC target "+i);
        }
      } else {
        choose("jump2");
        check(art().includes("342") && art().includes("180"),"CTC sum by string");
        choose("choose2");check(art().includes("320"),"CTC altered frames");
      }
    }
    if (diagram.dataset.graph) {
      const pick = (selector,i=0)=>diagram.querySelectorAll(selector)[i].click();
      const seek = k=>{
        const range=diagram.querySelector("input");
        range.value=k;
        range.dispatchEvent(new Event("input",{bubbles:true}));
      };
      const text = ()=>diagram.querySelector(".gg-scene").textContent;
      pick(".gg-reset");
      if (diagram.dataset.graph==="send") {
        check(text().includes("B = 2"),"graph synchronous layer");
        pick(".gg-nodepick",3);seek(2);
        check(text().includes("D = 4/9 ≈ 0.44") && text().includes("(2/3 + 0 + 2/3) ÷ 3"),"graph first arrival");
        pick(".gg-mode",1);pick(".gg-nodepick");seek(1);
        check(text().includes("A = 3"),"graph return without self");
      } else if (diagram.dataset.graph==="read") {
        check(text().includes("8.44") && text().includes("12"),"graph nonlinear readout");
        pick(".gg-mode",0);seek(8);
        check((text().match(/Σ h = 6/g)||[]).length===2,"graph tied readouts");
      } else {
        check(text().includes("2 / 8 = 25%"),"graph triangle");
        pick(".gg-mode",2);seek(5);
        check(text().includes("2 / 32 = 6.25%"),"graph pentagon");
      }
      pick(".gg-reset");
    }
    if (diagram.dataset.causal==="worlds") {
      const step=i=>diagram.querySelector('[data-cs-pick="'+i+'"]').click();
      const guess=diagram.querySelector("[data-cs-guess]");
      const result=()=>diagram.querySelector(".cs-readout").textContent;
      step(1);
      check(guess.value==="16" && result().includes("+20 pp"),"causal matched rows");
      guess.value="5";guess.dispatchEvent(new Event("input",{bubbles:true}));
      check(result().includes("−2 pp"),"causal sign reversal");
      step(4);check(result().includes("−52 pp"),"causal lower bound");
      step(5);check(result().includes("+48 pp"),"causal upper bound");
      step(0);check(guess.disabled,"missing outcomes left blank");
    }
    if (diagram.dataset.dpo==="trajectory") {
      const first=()=>diagram.querySelector('[data-dop="first"]').click();
      const loss=()=>diagram.querySelector(".dop-stats").lastElementChild.textContent;
      first();
      check(loss().includes("0.4055"),"DPO first step: "+loss());
      diagram.querySelector('[data-dop="m0"]').click();
      first();check(loss().includes("0.4055"),"DPO margin invariance");
    }
    if (diagram.dataset.clip) {
      const cells=Array.from(diagram.querySelectorAll("[data-cell]"));
      check(cells.length===9 && cells.every(c=>c.getAttribute("aria-label")),"CLIP pair matrix");
      cells[0].click();
      cells[0].dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}));
      check(document.activeElement===cells[3],"CLIP keyboard movement");
      diagram.querySelector('[data-action="reset"]').click();
      if(diagram.dataset.clip==="labels") {
        const display=()=>diagram.querySelector(".clp-art").textContent;
        check(display().includes("0.0922"),"CLIP initial gradient: "+display());
        diagram.querySelector('[data-key="mask"][data-value="1"]').click();
        check(display().includes("0.0745"),"CLIP corrected gradient: "+display());
        diagram.querySelector('[data-action="reset"]').click();
      }
    }
    if (diagram.dataset.vision === "swap") {
      const tap = selector => diagram.querySelector(selector).click();
      tap(".vt-reset");
      tap('[data-vt=layout][data-index="2"]');
      const score=()=>diagram.querySelector(".vt-stats").lastElementChild.textContent;
      check(score().includes("−0.5"),"ViT roof swap");
      tap('[data-vt=position][data-index="2"]');
      check(score().includes("0.5") && !score().includes("−"),"ViT moving position labels");
    }
    if (diagram.dataset.vision === "census") {
      diagram.querySelector(".vt-reset").click();
      check(diagram.querySelector(".vt-same")?.dataset.order==="DBCA","ViT collision");
      diagram.querySelector('[data-vt=place][data-index="3"]').click();
      check(!diagram.querySelector(".vt-same") && diagram.querySelector(".vt-stats").textContent.includes("24 / 24"),
            "ViT all layouts separated");
    }
    if (diagram.dataset.decoder === "trace") {
      const click = id => diagram.querySelector('[data-dec="'+id+'"]').click();
      const read = () => diagram.querySelector('.dec-results').textContent;
      click("reset");
      click("step3");
      const bars = () => Array.from(diagram.querySelectorAll('.dec-art rect.dec-solid'), e => e.getAttribute("width"));
      const probs = bars();
      check(probs.length===5 && read().includes("57.3%"), "wrong decoder baseline");
      click("target1");
      check(read().includes("12.8%") && bars().every((p,i)=>p===probs[i]), "future leaks through mask");
      click("mask1");
      check(read().includes("46.7%") && +bars()[4]>+bars()[3], "missing leakage counterexample");
      click("reset");
      click("apply");
      check(diagram.querySelector('.dec-action').textContent.includes("1.416"), "wrong SGD step");
    }
    if (diagram.dataset.decoder === "training") {
      const read = diagram.querySelector('.dec-results').textContent;
      check(["0.928","0.057","1.558"].every(s=>read.includes(s)), "re-masking experiment drift");
    }
    if (diagram.dataset.aiDemo) {
      const translated = document.querySelector('.md-select__link[hreflang]');
      const url = new URL(translated.href);
      const choice = diagram.querySelector(".adjust select:not(.playback-rate)");
      const max = diagram.querySelector('input[type=range]').max;
      check(url.hash === "#"+diagram.id && url.searchParams.get("lab")===name &&
            +url.searchParams.get("x")===+max && +url.searchParams.get("mode")===(choice?.selectedIndex || 0),
            name+" translation loses input");
    }
  }
  let calculations=0;
  for (const section of all('article [data-practice]')) {
    const c=+section.dataset.practice;
    const banks=[()=>practiceIntro,()=>practiceClassical,()=>practiceNeural,()=>practiceSystems];
    const make=banks[Math.floor((c-1)/3)]();
    const choices=Array.from(section.querySelectorAll('.pc-bar button'));
    check(choices.length===3,"practice bank missing");
    for (let i=0;i<3;i++) {
      choices[i].click();
      const expected=make(c,i,html.lang==='zh');
      const key='B'+c+' case '+(i+1);
      const panel=section.querySelector('.pc-case:not([hidden])');
      const fragment=i===0?'#practice':'#practice-'+(i+1);
      check(location.hash===fragment && document.querySelector('.md-select__link[hreflang]').hash===fragment,
        key+" case bookmark missing");
      check(panel && panel.textContent.includes(expected.title) &&
        section.querySelectorAll('.pc-case:not([hidden])').length===1 &&
        choices[i].getAttribute("aria-pressed")==="true",key+" wrong data set");
      const forms=Array.from(panel.querySelectorAll('form'));
      check(forms.length===2,key+" missing question");
      for (const [j,form] of forms.entries()) {
        const q=expected.questions[j],input=form.querySelector("input"),feedback=form.querySelector("[role=status]");
        const trial=value=>{
          input.value=value;
          input.dispatchEvent(new Event('input',{bubbles:true}));
          form.requestSubmit();
          return feedback.dataset.state;
        };
        check(input.labels[0].textContent.includes(q.ask),key+' missing input label');
        check(trial("1/0")==="invalid" && input.getAttribute("aria-invalid")==="true", key+" unknown invalid input");
        for(const [v,why] of q.traps) {
          check(trial(String(v))==="retry" && feedback.textContent.includes(why),key+" wrong advice for "+v);
        }
        check(trial(String(q.answer))==="right" && feedback.textContent.includes(q.solution),key+" rejected "+q.answer);
        form.querySelector('[type=button]').click();
        check(feedback.dataset.state==="solution" && feedback.textContent.includes(q.solution),key+" solution mismatch");
        calculations++;
      }
      for (const el of [section,...panel.querySelectorAll('td,th,label,input,form,button,.pc-feedback,.pc-entry')]) {
        if(el.clientWidth) check(el.scrollWidth<=el.clientWidth+2,key+" clips "+el.textContent.slice(0,35));
      }
    }
    choices[0]?.click();
    check(section.querySelector('input')?.value===String(make(c,0,html.lang==='zh').questions[0].answer),
      "changing a case erased calculations");
  }
  for (const box of quizzes) {
    const help=box.querySelector(".quiz-hint"), retry=box.querySelector(".quiz-retry");
    const tip=box.querySelector(".quiz-tip"), key=box.querySelector(".quiz-key");
    const correct=box.querySelector('[data-correct="true"]');
    check(box.classList.contains("quiz-active") && key?.textContent.includes(correct.textContent) &&
          key.textContent.includes(correct.dataset.why) && getComputedStyle(key).display==="none","answer key");
    check(tip?.hidden && retry.hidden && help.getAttribute("aria-controls")===tip.id,"initial hints");
    help.click();
    check(help.getAttribute("aria-expanded")==="true" && tip.clientHeight>0 &&
          !box.querySelector('[aria-pressed=true]') && !box.querySelector("output").textContent &&
          box.scrollWidth<=box.clientWidth+3,"revealing hint changed selection or layout");
    help.click();
    check(tip.hidden && help.getAttribute("aria-expanded")==="false","hint did not close");
    for (const b of box.querySelectorAll('button[data-why]')) {
      b.click();
      const feedback = box.querySelector('output');
      check(feedback?.textContent.includes(b.dataset.why) &&
            feedback.classList.contains('correct') === (b.dataset.correct === 'true') &&
            b.getAttribute('aria-pressed') === 'true' &&
            box.querySelectorAll('[aria-pressed=true]').length===1,'quiz: '+b.textContent);
    }
    help.click();
    check(!retry.hidden && !!box.querySelector('[aria-pressed=true]'),"lost response on opening hint");
    retry.click();
    check(tip.hidden && retry.hidden && !box.querySelector("output").textContent &&
      !box.querySelector('[aria-pressed=true]') && document.activeElement===box.querySelector("button[data-why]"),
      "retry state");
  }
  for (const node of all('article :is(button,label,.step-note,.reading)')) {
    if(node.clientWidth) check(node.scrollWidth <= node.clientWidth+3, 'clipped control '+node.textContent.slice(0,32));
  }
  if (document.querySelector(".atlas-hero")) {
    const tabs=all(".md-tabs__link");
    const tracks=all(".atlas-tracks a");
    const expectedTabs=document.documentElement.lang.startsWith("zh")
      ? ["路线图","机器学习","深度学习","大模型","具身智能","其他"]
      : ["Roadmap","Machine Learning","Deep Learning","Large Models","Embodied AI","Other"];
    check(tabs.map(a=>a.textContent.trim()).join("|")===expectedTabs.join("|"),"roadmap tabs");
    check(tracks.length===5 && tracks.every((a,i)=>a.href===tabs[i+1]?.href),"subject links match navigation");
    check(document.querySelector(".atlas-hero").offsetWidth<=720,"roadmap width");
    check(tracks.every(a=>a.getBoundingClientRect().bottom<=innerHeight), "field map extends below first screen");
    check(all(".atlas-methods a").length===2 && all(".atlas-branches a").length===2 &&
          all(".atlas-related a").length===1, "roadmap relationships");
    check(!document.querySelector(".atlas-chapter, .figure-finder, #python-pack"), "detailed index on roadmap");
    check(all(".atlas-tools a").length===1 && document.querySelector(".atlas-tools a").pathname.endsWith("/BASICS/"), "course index shortcut");
  }
  if (document.querySelector(".route-lead")) {
    const slug = location.pathname.split("/").filter(Boolean).pop();
    const finder = document.querySelector(".route-lead a[href*='?subject=']");
    check(finder?.search==="?subject="+slug && finder.hash==="#find","subject diagram finder");
    for (const card of all(".route-bridge")) {
      const page=card.querySelector(".route-entry").pathname;
      const steps=Array.from(card.querySelectorAll("p:last-child a"));
      check(steps.length===3 && steps[1].pathname===page && steps[1].hash==="#derive" &&
            steps[2].pathname===page && steps[2].hash==="#research","illustrated reading path");
      check(card.querySelector("img")?.naturalWidth>0,"missing topic illustration");
    }
  }
  if (document.querySelector(".figure-finder")) {
    check(all(".atlas-caption").length===12,"missing chapters from course index");
    check(all(".ff-open").every(a=>a.pathname.startsWith(html.lang.startsWith("zh")?"/zh/":"/") &&
          !a.pathname.includes("/BASICS/BASICS/")), "invalid diagram link");
    const input=document.querySelector(".ff-query");
    const refs=()=>all(".ff-results .ff-open").map(e=>e.hash);
    const search=async q=>{
      input.value=q;
      input.dispatchEvent(new Event("input"));
      for(let attempt=0;attempt<100;attempt++){
        await new Promise(done=>setTimeout(done,10));
        if(!/Loading|载入/.test(document.querySelector(".ff-count").textContent))break;
      }
    };
    const pair=()=>all(".ff-pair a");
    check(refs().length===3 && pair().length===6,"initial questions");
    await search("attention");
    check(refs()[0]==="#figure-attention" && pair()[1]?.search==="?lab=attention&x=3&mode=3" &&
          pair()[1]?.pathname.includes("/zh/")===(html.lang==="zh"),"attention search");
    await search("RAG");
    check(refs().length===2 && refs().every(key=>key.startsWith("#figure-rag-")),"RAG exact match");
    await search("Dropout");
    check(!refs().length && document.querySelector(".ff-concept a")?.hash==="#term-dropout","glossary fallback");
    await search("损失函数");
    check(refs()[0]==="#figure-lines","loss lookup");
    await search("Φ (x)");
    check(document.querySelector(".ff-concept a")?.hash==="#term-cdf","capital phi with space");
    await search("ｌｎ");
    check(refs().every(key=>!key.includes("norms-")) && refs().length,"logarithm versus layer norm");
    for(const q of ["1","１"]){
      await search(q);
      check(!document.querySelector(".ff-concept a") && refs().join(",")==="#figure-b01,#figure-b01a",
            "numeric lesson "+q);
    }
    await search("𝟙");
    check(document.querySelector(".ff-concept a")?.hash==="#term-indicator" &&
          refs().join(",")==="#figure-classification","indicator rather than lesson one");
    for(const q of ["Leaky ReLU","LeakyReLU","ReLU²","Swish"]){
      await search(q);
      check(refs().includes("#figure-gallery-flow"),"activation alias "+q);
    }
    await search("第 06 讲");
    check(all(".ff-results .ff-card > span").length===3 &&
          all(".ff-results .ff-card > span").every(e=>!e.textContent.includes("06")),
          "legacy search should return topic names");
    check(refs().join(",")==="#figure-b06,#figure-b06a,#figure-diaryslope","lesson 06 and reading example");
    await search("gradient");
    check(refs().length===6,"gradient paging");
    const before=refs();
    all(".ff-pages button")[1].click();
    await Promise.resolve();
    check(refs().length && !before.includes(refs()[0]) && document.activeElement.matches(".ff-open"),"paging forward");
    all(".ff-pages button")[0].click();
    await Promise.resolve();
    check(refs()[0]===before[0],"paging backward");
    await search("<em>fictional</em>");
    check(refs().length===0 && !document.querySelector(".ff-results em"),"unknown query");
    await search("");
    const scopes=all(".ff-filters button");
    check(scopes.length===6,"all five subjects are searchable");
    for (const [i,word,expected] of [[1,"13","b13"],[1,"34","b34"],[1,"36","b36"],[2,"19","b19"],[3,"28","b28"],[4,"31","b31"],[5,"35","b35"]]) {
      scopes[i].click();
      await search(word);
      check(refs().includes("#figure-"+expected),"subject filter "+word);
      await search("01");
      check(Boolean(refs().length)===(i===1),"machine learning lesson leaked into another subject");
    }
    scopes[0].click();
    for(const term of ["矩阵","kv cache","SwiGLU","层归一化","主动学习","flow matching"]){
      await search(term);
      check(html.scrollWidth<=html.clientWidth+1,"figure search width "+term);
    }
    document.querySelector(".ff-reset").click();
    check(refs().length===3 && document.activeElement===input,"restore starter questions");
    scrollTo({top:0,behavior:"instant"});
  }
  const scripts=all("article .py-source");
  for(const source of scripts){
    const out=source.nextElementSibling;
    const file=source.querySelector("a[download]");
    const skip=source.querySelector('a[href^="#after-"]');
    check(skip && document.getElementById(skip.hash.slice(1))===out.nextElementSibling,
          "skip link misses the end of the example");
    const wrap=source.querySelector(".py-wrap");
    check(file?.href.endsWith("/"+file.download),"download mismatch");
    check(out?.classList.contains("py-output") && out.querySelectorAll(".py-row mark").length===1,
          "missing highlight");
    const plain=source.querySelector("pre code");
    const backup=plain.textContent;
    wrap.click();
    check(wrap.getAttribute("aria-pressed")==="true" &&
          getComputedStyle(plain).whiteSpace==="pre-wrap" && plain.scrollWidth<=plain.clientWidth+3,
          "wrap failed "+file.download);
    wrap.click();
    check(backup===plain.textContent && wrap.getAttribute("aria-pressed")==="false","code changed");
    const toggle=out.querySelector(".py-check");
    toggle.click();
    const paste=out.querySelector("textarea"), compare=out.querySelector(".py-test");
    check(document.activeElement===paste && html.scrollWidth<=html.clientWidth+1,"compare keyboard or overflow");
    const expected=out.querySelector("samp").textContent;
    const good=html.lang==="zh"?"与参考输出一致":"The output matches";
    paste.value=expected;
    compare.click();
    const message=out.querySelector(".py-message");
    check(message.textContent.includes(good) && !out.querySelector(".py-diff"),"matching output");
    paste.value=expected.replace(/(?<![A-Za-z0-9_.])[-+]?\d+\.?\d*(?:[eE][+-]?\d+)?(?![A-Za-z0-9_.])/,"77777");
    paste.dispatchEvent(new Event("input"));
    check(!message.textContent,"stale output feedback");
    compare.click();
    check(!message.textContent.includes(good) && out.querySelectorAll(".py-diff").length===1,"missed wrong output");
    paste.value="<em>untrusted</em>";
    compare.click();
    check(!message.querySelector("em") && !message.textContent.includes("untrusted"),"pasted markup");
    paste.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
    check(document.activeElement===toggle && paste.value==="<em>untrusted</em>" && toggle.getAttribute("aria-expanded")==="false",
          "escape should preserve the draft");
    toggle.click();
    out.querySelector(".py-dismiss").click();
    check(document.activeElement===toggle && !paste.value && toggle.getAttribute("aria-expanded")==="false",
          "clear on explicit close");
  }
  return {scripts:scripts.length, calculations, formulas:math.length, diagrams:diagrams.length, quizzes:quizzes.length, issues};
})()
