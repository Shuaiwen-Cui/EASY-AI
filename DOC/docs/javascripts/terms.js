// A bilingual glossary with ordinary links underneath the search UI.
// Reading a lesson never downloads the full glossary until the first lookup.
(() => {
  function canonical(s) {
    // "LN" is the normalization layer. "ln" is the natural logarithm.
    const text=s.normalize("NFKC");
    if (/^\s*L[\s.]*N\.?\s*$/.test(text)) return "LN";
    // In the normal distribution, Φ is cumulative area and φ is density.
    // Keep the distinction in both Unicode and TeX queries.
    if (/^(?:Φ|\\Phi)(?:\(x\))?$/.test(text.replace(/\s/g,""))) return "Φ";
    if (/^(?:φ|\\phi)(?:\(x\))?$/.test(text.replace(/\s/g,""))) return "φ";
    return text.toLowerCase()
      .replace(/[’']/g,"").replace(/[\s._‐‑‒–—-]+/g,"").trim();
  }
  function rank(item,q) {
    if (!q) return 0;
    if (item.keys.includes(q)) return 0;
    if (item.keys.some(k=>k.startsWith(q))) return 1;
    if (item.keys.some(k=>k.includes(q))) return 2;
    return 3;
  }
  function matching(entries,query,group="") {
    const q=canonical(query);
    const candidates=entries.filter(x=>!group||x.group===group);
    if (!q) return candidates;
    const buckets=[[],[],[],[]];
    for(const item of candidates) {
      const level=rank(item,q);
      if(level<3 || (q.length>=2 && item.body.includes(q))) buckets[level].push(item);
    }
    const named=buckets.slice(0,3).flat();
    return named.length?named:buckets[3];
  }
  if (typeof module!=="undefined") {
    module.exports={canonical,matching};
    return;
  }

  const zh=document.documentElement.lang.startsWith("zh");
  const tr=(cn,en)=>zh?cn:en;
  const showCount=n=>zh?n+" 个词条":n+" "+(n===1?"entry":"entries");
  function index(root) {
    return Array.from(root.querySelectorAll(".lex-entry"),node=>{
      const head=node.querySelector("h3");
      const title=head.querySelector("a").textContent;
      const names=[title,head.querySelector("span").textContent,
        ...node.querySelector(".lex-alias").textContent.split(" · ")];
      return {
        node,title,id:head.id,group:node.dataset.family,
        keys:names.map(canonical).filter(Boolean),
        body:canonical(node.textContent)
      };
    });
  }
  function toolbar() {
    const tools=document.createElement("div");
    tools.className="lex-tools";
    tools.innerHTML=`<div class="lex-search" role="search">
      <label><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg>
        <input type="search" autocomplete="off" spellcheck="false" maxlength="100"
        aria-label="${tr("按名称、缩写或释义查找","Search names, abbreviations and definitions")}"
        placeholder="${tr("查梯度、∂、GQA","Try ∂, gradient, GQA")}"></label>
      <button type="button">${tr("清空","Clear")}</button></div>
      <div class="lex-summary" role="status" aria-live="polite" aria-atomic="true"></div>`;
    return tools;
  }
  function status(tools,list,related=false) {
    const info=tools.querySelector(".lex-summary");
    info.textContent=list.length ?
      (related?tr("本讲相关 · ","This lesson · "):"")+showCount(list.length) :
      tr("没找到，可以换个关键词或清空筛选。","No matches. Try another word or clear the filters.");
  }
  function bindPage(root) {
    const tools=toolbar();
    const entries=index(root);
    if (!entries.length) return;
    const headings=Array.from(root.querySelectorAll("h2"));
    const choices=document.createElement("div");
    choices.className="lex-groups";
    choices.setAttribute("role","group");
    choices.setAttribute("aria-label",tr("按主题筛选","Filter by topic"));
    const input=tools.querySelector("input");
    let group="";
    const pairs=[["",tr("全部","All")], ...headings.map(h=>[h.id.slice(6),h.textContent])];
    const buttons=pairs.map(([id,name])=>{
      const b=document.createElement("button");
      b.type="button";b.textContent=name;
      b.onclick=()=>{group=id;apply()};
      choices.append(b);
      return b;
    });
    tools.querySelector(".lex-search").after(choices);
    const signs=document.createElement("div");
    signs.className="lex-symbols";
    signs.setAttribute("role","group");
    const caption=document.createElement("span");
    caption.textContent=tr("常见符号","Notation");
    signs.setAttribute("aria-label",caption.textContent);
    signs.append(caption);
    const quick=["∑","∏","∂","∇","E[X]","‖x‖","Aᵀ","|x|","ln","argmax","C(n,k)","φ(x)","Φ(x)","‖A‖F"];
    for (const sign of quick) {
      const button=document.createElement("button");
      const term=matching(entries,sign)[0];
      if (!term) continue;
      button.type="button";
      button.textContent=sign;
      button.title=term.title;
      button.setAttribute("aria-label",sign+" · "+term.title);
      button.onclick=()=>{group="";input.value=sign;apply()};
      signs.append(button);
    }
    choices.after(signs);
    root.before(tools);
    let matches=[];
    const first=document.createElement("a");
    first.className="lex-first";
    tools.append(first);
    function apply(){
      matches=matching(entries,input.value,group);
      const visible=new Set(matches);
      const topics=new Set(matches.map(item=>item.group));
      for(const item of entries) item.node.hidden=!visible.has(item);
      for(const h of headings) h.hidden=!topics.has(h.id.slice(6));
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(group===pairs[i][0])));
      status(tools,matches);
      first.hidden=!input.value.trim()||!matches.length;
      if (!first.hidden) {
        first.href="#"+matches[0].id;
        first.textContent=tr("跳到","Jump to ")+matches[0].title+" ↓";
      }
    }
    function clear(){
      group="";input.value="";apply();
    }
    tools.querySelector("button").onclick=()=>{clear();input.focus()};
    input.addEventListener("input",apply);
    input.addEventListener("keydown",e=>{
      if (e.key==="Enter"&&!e.isComposing&&matches.length) {
        e.preventDefault();
        const title=matches[0].node.querySelector("h3 a");
        title.click();
        title.focus({preventScroll:true});
        title.scrollIntoView({block:"center"});
      }
    });
    addEventListener("hashchange",()=>{
      const target=document.getElementById(location.hash.slice(1));
      if (target&&root.contains(target)&&target.closest("[hidden]")) {
        clear();
        target.scrollIntoView();
      }
    });
    apply();
  }

  const directory=document.querySelector("article .lex-directory");
  if(directory){bindPage(directory);return}
  const launcher=document.querySelector("article .lex-launch");
  if (!launcher||typeof HTMLDialogElement==="undefined"||typeof fetch!=="function") return;
  const url=new URL(launcher.href);
  if (url.origin!==location.origin || !/^https?:$/.test(url.protocol)) return;
  const links=Array.from(document.querySelectorAll("article a.lex-hint, article a.lex-sign"));
  let pending,dialog,results,tools,input,entries,related,opener,returnSpot;
  function loadIndex() {
    if(pending) return pending;
    pending=fetch(url,{mode:"same-origin",credentials:"same-origin"})
      .then(res=>{if(!res.ok)throw Error("Missing glossary");return res.text()})
      .then(html=>{
        // Parse only the static entries. Theme scripts, styles and navigation
        // are outside this fragment and never enter the lesson.
        const start=html.indexOf('<section class="lex-directory">');
        const end=html.indexOf("</article>",start);
        if (start<0||end<0) throw Error("Missing directory");
        const parsed=new DOMParser().parseFromString(html.slice(start,end),"text/html");
        const data=index(parsed);
        if (!data.length) throw Error("No entries");
        // Build a fresh node from plain text for every element in the modal.
        // All links stay on this origin and use the glossary's base path.
        for (const item of data) {
          const original=item.node;
          const clean=document.createElement("section");
          clean.className="lex-entry";
          const title=document.createElement("h3");
          const name=document.createElement("a");
          name.href=new URL("#"+item.id,url);
          name.textContent=item.title;
          const second=document.createElement("span");
          second.lang=zh?"en":"zh";
          second.textContent=original.querySelector("h3 span").textContent;
          title.append(name," ",second);
          clean.append(title);
          for (const line of original.querySelectorAll("p")) {
            const copy=document.createElement("p");
            copy.className=line.className;
            const label=line.querySelector("b");
            if(label){
              const bold=document.createElement("b");
              bold.textContent=label.textContent;
              copy.append(bold,line.textContent.slice(label.textContent.length));
            }else copy.textContent=line.textContent;
            clean.append(copy);
          }
          const go=original.querySelector(".lex-go");
          const lesson=new URL(go.getAttribute("href"),url);
          if(lesson.origin!==location.origin)throw Error("Unexpected destination");
          item.inLesson=lesson.pathname===location.pathname;
          const target=document.createElement("a");
          target.href=lesson;
          target.textContent=go.textContent;
          target.className="lex-go";
          if(item.inLesson) target.onclick=e=>{
            if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
            returnSpot=null;
            dialog.close();
          };
          clean.append(target);
          item.node=clean;
        }
        return data;
      }).catch(err=>{pending=null;throw err});
    return pending;
  }
  function update(focusId="") {
    const suggested=!focusId&&!input.value.trim()&&related.length;
    const list=focusId?entries.filter(x=>x.id===focusId):
      suggested?related:matching(entries,input.value);
    if(focusId&&list.length) input.value=list[0].title;
    status(tools,list,!!suggested);
    results.replaceChildren(...list.map(x=>x.node));
    results.scrollTop=0;
  }
  function build(){
    dialog=document.createElement("dialog");
    dialog.className="lex-modal md-typeset";
    dialog.setAttribute("aria-labelledby","lex-title");
    dialog.innerHTML=`<div class="lex-window">
       <div class="lex-top"><b id="lex-title">${tr("概念速查","Quick lookup")}</b>
       <a>${tr("完整词表","Full glossary")} ↗</a>
       <button type="button" class="lex-close" aria-label="${tr("关闭","Close")}" autofocus><span>${tr("关闭","Close")} </span><span aria-hidden="true">×</span></button></div>
       <div class="lex-results" tabindex="0" role="region" aria-label="${tr("查询结果","Lookup results")}"></div>
       </div>`;
    dialog.querySelector(".lex-top a").href=url;
    results=dialog.querySelector(".lex-results");
    tools=toolbar();results.before(tools);
    input=tools.querySelector("input");
    input.oninput=()=>{if(entries)update()};
    tools.querySelector("button").onclick=()=>{input.value="";if(entries)update();input.focus()};
    dialog.querySelector(".lex-close").onclick=()=>dialog.close();
    dialog.addEventListener("click",e=>{if(e.target===dialog) dialog.close()});
    dialog.addEventListener("close",()=>{
      document.documentElement.classList.remove("lex-open");
      const spot=returnSpot;
      returnSpot=null;
      if(!spot || !opener?.isConnected || location.href!==spot.href)return;
      opener.focus({preventScroll:true});
      // An equation or diagram above the opener may have finished laying
      // out while the dialog was open. Restore the line, not window.scrollY.
      const offset=opener.getBoundingClientRect().top-spot.y;
      if(Math.abs(offset)>1)scrollBy({top:offset,behavior:"instant"});
    });
    document.body.append(dialog);
  }
  async function lookup(event) {
    if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if (!dialog) build();
    opener=event.currentTarget;
    returnSpot={href:location.href,y:opener.getBoundingClientRect().top};
    const id=opener.hash.slice(1);
    input.value="";results.replaceChildren();
    tools.querySelector(".lex-summary").textContent=tr("正在打开词表…","Opening the glossary…");
    document.documentElement.classList.add("lex-open");
    dialog.showModal();
    if(!id)input.focus({preventScroll:true});
    const active=opener;
    try {
      entries=await loadIndex();
      if(!dialog.open||active!==opener)return;
      const ids=new Set(links.map(a=>a.hash.slice(1)));
      related=entries.filter(x=>x.inLesson||ids.has(x.id));
      update(input.value?"":id);
    }catch(err) {
      tools.querySelector(".lex-summary").textContent=tr(
        "暂时无法载入，请试试上方的完整词表。",
        "Could not load entries. Try the full glossary above.");
    }
  }
  for (const a of [launcher,...links]) {
    a.setAttribute("aria-haspopup","dialog");
    a.addEventListener("click",lookup);
  }
})();
