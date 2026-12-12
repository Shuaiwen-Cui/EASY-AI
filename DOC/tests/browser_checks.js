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
  const diagrams = all('article [data-ai-demo], article [data-reading], article [data-forecast], article [data-lora], article [data-streaming], article [data-conformal], article [data-gallery], article [data-rag], article [data-diffusion], article [data-quantization], article [data-matrices], article [data-information], article [data-svd], article [data-decoder]');
  check(html.scrollWidth <= html.clientWidth + 1, 'page overflows');
  check(!all('article details:not([open])').length, 'folded explanation');
  check(!all('article img').some(img => img.loading !== 'lazy' && !img.naturalWidth), 'broken illustration');
  for (const url of performance.getEntriesByType("resource").map(r => r.name)) {
    if (/^https?:/.test(url)) check(new URL(url).origin === location.origin, 'external request: '+url);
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
  for (const diagram of diagrams) {
    const name = diagram.dataset.aiDemo || diagram.getAttributeNames().find(k => k.startsWith('data-'));
    check(diagram.querySelector("button"), name+' not mounted');
    check(diagram.scrollWidth <= diagram.clientWidth + 2, name+' overflows');
    if (diagram.dataset.aiDemo) {
      check(diagram.querySelector('[data-scene]')?.childElementCount > 0, name+' missing initial frame');
      check(diagram.querySelector('.play-toggle')?.dataset.playing === 'false', name+' ignores reduced motion');
      check(diagram.id === "figure-"+name && !!document.querySelector('.lesson-path a[href="#'+diagram.id+'"]'),
            name+" missing figure shortcut");
      check(diagram.querySelector(".frame-link")?.getAttribute("aria-label"), name+" missing share label");
    }
    for (const slider of diagram.querySelectorAll('input[type=range]')) {
      for (const v of [slider.min, slider.max]) {
        slider.value = v;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        check(!/\bNaN\b/.test(diagram.textContent), name+' invalid value at '+v);
        check(diagram.scrollWidth <= diagram.clientWidth + 2, name+' overflows at '+v);
      }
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
