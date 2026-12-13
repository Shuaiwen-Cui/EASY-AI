// An on-demand index of the teaching questions, kept separate from full-text search.
(() => {
  "use strict";
  const tidy = s=>s.normalize("NFKC").toLowerCase().replace(/[‐‑‒–—\-_/·]+/g," ").replace(/\s+/g," ").trim();
  const compact = s=>tidy(s).replace(/\s/g,"");
  function concept(terms,query) {
    // Preserve meaningful distinctions such as ln vs LN and φ vs Φ.
    // NFKC would otherwise turn the mathematical indicator 𝟙 into lesson 1.
    if(/^[0-9０-９]+$/.test(query.trim()))return null;
    const keepCase=s=>s.normalize("NFKC").replace(/\s+/g,"");
    const raw=keepCase(query);
    if(!raw)return null;
    const exact=terms.find(item=>item.names.some(s=>keepCase(s)===raw));
    if(exact || !compact(raw) || (raw.length===1 && !/[a-zA-Z]/.test(raw)))return exact||null;
    const alternatives=terms.filter(item=>item.names.some(s=>compact(s)===compact(raw)));
    return alternatives.length===1?alternatives[0]:null;
  }
  function contains(field,word) {
    // RAG cannot match stoRAGe, KL cannot match weeKLy.
    if(/^[a-z0-9]{1,3}$/.test(word))return tidy(field).split(/[^a-z0-9]+/).includes(word);
    return compact(field).includes(word);
  }
  function match(items,query,stage=-1,term=null) {
    const q=query.trim()==="𝟙"?"𝟙":tidy(query);
    const number=q.match(/^(?:第\s*|lesson\s*)?([0-3]?\d)(?:\s*讲)?$/)?.[1];
    const words=q.split(" ").filter(Boolean);
    const hits=[];
    for (const item of items) {
      if (stage>=0 && item.stage!==stage) continue;
      if (number && item.number===number.padStart(2,"0")) {
        hits.push({item,score:99});
        continue;
      }
      if (number)continue;
      if(term && term.link===item.route+"#figure-"+item.key) {
        hits.push({item,score:95});
        continue;
      }
      if (q==="𝟙") continue;
      if (!q) { hits.push({item,score:0});continue; }
      if (term?.id==="logarithm" && query.normalize("NFKC").replace(/\s/g,"")==="ln") continue;
      if ([...item.question,...item.label.slice(0,2)].some(name=>tidy(name)===q)) {
        hits.push({item,score:1000});
        continue;
      }
      const titles=item.label.slice(0,2).map(compact);
      const fields=[item.label.slice(0,2).join(" "),item.chapter.join(" "),
        item.label[2],item.question.join(" "),item.key.split("-")[0]];
      let score=titles.includes(compact(q))?45:0;
      if (fields.some(field=>contains(field,compact(q)))) score+=10;
      for (const word of words) {
        const where=fields.findIndex(field=>contains(field,word));
        if (where<0) {score=-1;break;}
        score+=6-where;
      }
      if (score>0) hits.push({item,score});
    }
    return hits.sort((a,b)=>b.score-a.score).map(hit=>hit.item);
  }
  if (typeof module!=="undefined") module.exports={match,concept};
  if(typeof document==="undefined")return;
  const box=document.querySelector("#find[data-index]");
  if (!box) return;
  const lang=document.documentElement.lang.startsWith("zh")?0:1;
  const t=(cn,en)=>lang?en:cn;
  const make=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(tag==="button")node.type="button";
    if(text)node.textContent=text;
    return node;
  };
  const root=box.dataset.root;
  const list=box.querySelector(".ff-results");
  const initial=Array.from(list.children);
  const panel=make("div","ff-panel");
  panel.setAttribute("role","search");
  panel.setAttribute("aria-labelledby","ff-title");
  const row=make("div","ff-search");
  const input=make("input","ff-query");
  input.type="search";
  input.placeholder=t("梯度、注意力、PCA","Gradient, attention, PCA");
  input.maxLength=320;
  input.autocomplete="off";
  input.spellcheck=false;
  input.setAttribute("aria-label",t("按概念或问题找图","Find a figure by concept or question"));
  input.setAttribute("aria-controls",list.id);
  const reset=make("button","ff-reset",t("重置","Reset"));
  const filters=make("div","ff-filters");
  filters.setAttribute("role","group");
  filters.setAttribute("aria-label",t("选择范围","Choose a section"));
  const subjects=["ml","dl","lm","embodied","other"];
  function rememberSubject() {
    // Keep copied URLs and the language switch in the same subject.
    const setScope=url=>{
      if(stage<0)url.searchParams.delete("subject");
      else url.searchParams.set("subject",subjects[stage]);
      return url.href;
    };
    const next=setScope(new URL(location.href));
    if(location.href!==next)history.replaceState(history.state,"",next);
    for(const link of document.querySelectorAll(".md-select__link[hreflang]"))
      link.href=setScope(new URL(link.href));
  }
  const types=[t("机器学习","Machine Learning"),t("深度学习","Deep Learning"),
    t("大模型","Large Models"),t("具身智能","Embodied AI"),t("其他","Other")];
  const summary=make("span","ff-count");
  summary.setAttribute("role","status");
  const options=[t("浏览全部","Browse all"),...types].map((label,i)=>{
    const node=make("button","",label);
    node.setAttribute("aria-pressed","false");
    node.onclick=()=>{
      stage=i-1;
      rememberSubject();
      showAll=true;
      update();
    };
    filters.append(node);
    return node;
  });
  row.append(input,reset);
  filters.append(summary);
  const cross=make("div","ff-concept");
  panel.append(row,filters,cross);
  list.before(panel);
  const pages=make("div","ff-pages");
  const back=make("button","",t("← 上一组","← Previous"));
  const more=make("button","",t("下一组 →","Next →"));
  const pageName=make("span");
  pages.append(back,pageName,more);
  pages.hidden=true;
  list.after(pages);
  let source=null, active=0, stage=-1, showAll=false, page=0;
  const size=6;
  function card(record) {
    const {label,chapter,stage,route,key,question,cases}=record;
    const item=make("li","ff-card ff-s"+stage);
    const type=make("span","",chapter[lang]);
    const title=make("a","ff-open");
    title.href=root+route+"#figure-"+key;
    title.append(make("strong","",label[lang]),question[lang]);
    const pair=make("div","ff-pair");
    for(const [i,frame] of cases.entries()) {
      const go=make("a");
      const letter=i?"B":"A";
      go.href=root+route+"?"+frame[0]+"#figure-"+key;
      go.setAttribute("aria-label",label[lang]+" · "+letter+" · "+frame[1+lang]);
      go.append(make("b","",letter)," "+frame[1+lang]);
      pair.append(go);
    }
    item.append(type,title,pair);
    return item;
  }
  async function update(next=0,move=false) {
    const token=++active;
    const query=input.value.trim();
    page=next;
    cross.replaceChildren();
    const defaults=!query && stage===-1 && !showAll;
    options.forEach((b,i)=>b.setAttribute("aria-pressed",String(!defaults && i===stage+1)));
    pages.hidden=true;
    if(defaults) {
      summary.textContent="";
      list.replaceChildren(...initial);
      return;
    }
    if(!source){
      summary.textContent=t("载入图目…","Loading diagrams…");
      source=fetch(box.dataset.index).then(r=>{
        if(!r.ok)throw Error();
        return r.json();
      });
    }
    try {
      const data=await source;
      if(token!==active)return;
      const term=concept(data.terms,query);
      if(term){
        const explain=make("a","",t("查概念 · ","Glossary · ")+term.names[lang]);
        explain.href=root+"BASICS/terms/#term-"+term.id;
        const pageLink=make("a","",t("读对应讲解 →","Read the explanation →"));
        pageLink.href=root+term.link;
        cross.append(explain,pageLink);
      }
      const hits=match(data.diagrams,query,stage,term);
      if (!hits.length) {
        summary.textContent=t("没有匹配的图","No matches");
        const hint=term&&stage===-1?t("这个概念有文字讲解，可以从上面的链接读起。",
          "This concept has a written explanation. Follow either link above.") : stage===-1 ? t("试试较短的关键词，如“梯度”或“KL”。","Try a shorter term like “gradient” or “KL”.")
          : t("选“浏览全部”把搜索范围扩大到整本书。","Choose Browse all to search the whole book.");
        list.replaceChildren(make("li","ff-none",hint));
        return;
      }
      const start=page*size;
      list.replaceChildren(...hits.slice(start,start+size).map(card));
      summary.textContent=t("找到 "+hits.length+" 幅图",hits.length+(hits.length===1?" diagram":" diagrams"));
      pages.hidden=hits.length<=size;
      pageName.textContent=(page+1)+" / "+Math.ceil(hits.length/size);
      back.disabled=page===0;
      more.disabled=start+size>=hits.length;
      if(move) {
        list.querySelector(".ff-open").focus({preventScroll:true});
        list.scrollIntoView({block:"start",behavior:"instant"});
      }
    } catch {
      if(token!==active)return;
      source=null;
      summary.textContent=t("未能加载索引，请重试。下方三道例题仍可打开。",
        "Index unavailable. Try again or open one of the three examples.");
      list.replaceChildren(...initial);
    }
  }
  back.onclick=()=>{if(page>0)update(page-1,true);};
  more.onclick=()=>{if(!more.disabled)update(page+1,true);};
  reset.onclick=()=>{
    input.value="";
    stage=-1;
    rememberSubject();
    showAll=false;
    update();
    input.focus();
  };
  input.oninput=event=>{if(!event.isComposing)update();};
  input.addEventListener("compositionend",()=>update());
  input.addEventListener("keydown",event=>{
    if(event.isComposing)return;
    if(event.key==="Escape"){
      event.preventDefault();
      event.stopPropagation();
      reset.click();
    }
    if(event.key==="Enter"){
      event.preventDefault();
      if(!input.value.trim())showAll=true;
      update(0,true);
    }
  });
  // Each course landing page opens the same finder with its own scope.
  const subject=new URLSearchParams(location.search).get("subject");
  stage=subjects.indexOf(subject);
  if(stage>=0)rememberSubject();
  if(input.value || stage>=0)update();
})();
