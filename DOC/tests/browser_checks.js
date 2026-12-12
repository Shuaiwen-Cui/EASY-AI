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
  check(!all('article img').some(img => img.loading !== 'lazy' && !img.naturalWidth), 'broken illustration');
  for (const url of performance.getEntriesByType("resource").map(r => r.name)) {
    if (/^https?:/.test(url)) check(new URL(url).origin === location.origin, 'external request: '+url);
  }
  const directory=document.querySelector("article .lex-directory");
  if (directory) {
    const entries=all(".lex-entry");
    check(entries.length>=192 && entries.every(e=>!e.hidden),"incomplete glossary");
    check(entries.every(e=>e.querySelector("h3 span[lang]") && e.querySelector(".lex-eg") &&
      e.querySelector(".lex-note") && e.querySelector(".lex-go").hash),"incomplete glossary card");
    const input=document.querySelector("article .lex-search input");
    const search=q=>{input.value=q;input.dispatchEvent(new Event("input",{bubbles:true}))};
    const found=()=>all("article .lex-entry:not([hidden]) h3").map(h=>h.id);
    const quick=all("article .lex-symbols button");
    check(quick.length===10,"missing notation controls");
    for (const [i,id] of ["summation","product-symbol","partial-derivative","gradient","expectation",
                           "vector-norm","transpose","absolute-value","logarithm","argmax"].entries()) {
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
    if (diagram.dataset.aiDemo) {
      check(diagram.querySelector('[data-scene]')?.childElementCount > 0, name+' missing initial frame');
      check(diagram.querySelector('.play-toggle')?.dataset.playing === 'false', name+' ignores reduced motion');
      check(diagram.id === "figure-"+name && !!document.querySelector('.lesson-path a[href="#'+diagram.id+'"]'),
            name+" missing figure shortcut");
      check(diagram.querySelector(".frame-link")?.getAttribute("aria-label"), name+" missing share label");
      const range=diagram.querySelector('input[type=range]');
      const select=diagram.querySelector(".adjust select:not(.playback-rate)");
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
        check(text().includes("D ≈ 0.44"),"graph first arrival");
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
    for (const b of box.querySelectorAll('button[data-why]')) {
      b.click();
      const feedback = box.querySelector('output');
      check(feedback?.textContent.includes(b.dataset.why) &&
            feedback.classList.contains('correct') === (b.dataset.correct === 'true') &&
            b.getAttribute('aria-pressed') === 'true' &&
            box.querySelectorAll('[aria-pressed=true]').length===1,'quiz: '+b.textContent);
    }
  }
  for (const node of all('article :is(button,label,.step-note,.reading)')) {
    if(node.clientWidth) check(node.scrollWidth <= node.clientWidth+3, 'clipped control '+node.textContent.slice(0,32));
  }
  return {calculations, formulas:math.length, diagrams:diagrams.length, quizzes:quizzes.length, issues};
})()
