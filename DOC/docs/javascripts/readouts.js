// Compare displayed outputs locally. No interpreter, clipboard API or storage.
(() => {
  "use strict";
  const numeric = /(?<![a-zA-Z0-9_.])([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?![a-zA-Z0-9_.])/;
  function difference(actual, expected) {
    const rows = x=>x.trim().split(/\r\n?|\n/).map(s=>s.trim().replace(/[ \t]+/g," "));
    if (!actual.trim()) return {type:"empty"};
    const got = rows(actual), wanted = rows(expected);
    for (let i=0; i<Math.max(got.length,wanted.length); i++) {
      const line = i+1;
      if (i >= got.length) return {type:"missing", line};
      if (i >= wanted.length) return {type:"extra", line};
      if (got[i] === wanted[i]) continue;
      const a=got[i].split(numeric), b=wanted[i].split(numeric);
      if (a.length !== b.length || b.some((s,j)=>!(j%2) && a[j]!==s)) {
        return {type:"format",line};
      }
      for (let j=1; j<b.length; j+=2) {
        const x=Number(a[j]), y=Number(b[j]);
        if (!Number.isFinite(x) || !Number.isFinite(y) ||
            Math.abs(x-y)>1e-12*Math.max(1,Math.abs(x),Math.abs(y))) {
          return {type:"value",line,number:(j+1)/2,expected:b[j]};
        }
      }
    }
    return {type:"same"};
  }
  if (typeof module!=="undefined") module.exports={difference};
  if (typeof document==="undefined") return;
  const zh=document.documentElement.lang.startsWith("zh");
  const t=(cn,en)=>zh?cn:en;
  const make=(tag,cls,label)=>{
    const node=document.createElement(tag);
    node.className=cls;
    if (tag==="button") node.type="button";
    if (label) node.textContent=label;
    return node;
  };
  for (const block of document.querySelectorAll("article .py-source")) {
    const out=block.nextElementSibling;
    if (!out?.matches(".py-output") || block.querySelector(".py-wrap")) continue;
    const code=block.querySelector(".highlight");
    const wrap=make("button","py-wrap",t("自动折行","Wrap lines"));
    wrap.setAttribute("aria-pressed","false");
    wrap.onclick=()=>wrap.setAttribute("aria-pressed",String(code.classList.toggle("py-wrapped")));
    block.querySelector(".py-strip").append(wrap);
    const expected=out.querySelector("samp").textContent;
    const toggle=make("button","py-check",t("核对我的输出","Compare"));
    const ref=out.querySelector(".py-strip a");
    ref.before(toggle);
    const box=make("div","py-compare");
    box.id="check-"+out.id;
    box.hidden=true;
    toggle.setAttribute("aria-controls",box.id);
    toggle.setAttribute("aria-expanded","false");
    const input=make("textarea","py-paste");
    input.rows=4;
    input.id="paste-"+out.id;
    input.maxLength=12000;
    input.spellcheck=false;
    input.autocomplete="off";
    input.autocapitalize="off";
    const label=make("label","",t("粘贴程序打印的结果。只在本页逐行核对，跳过首尾空白和细小舍入差异。",
      "Paste the printed output. This page compares lines locally, ignoring leading and trailing whitespace and tiny rounding differences."));
    label.htmlFor=input.id;
    const compare=make("button","py-test",t("开始核对","Compare"));
    const close=make("button","py-dismiss",t("清空并关闭","Clear and close"));
    const feedback=make("p","py-message");
    feedback.setAttribute("role","status");
    const lines=Array.from(out.querySelectorAll(".py-row"));
    function clear() {
      feedback.textContent="";
      for (const row of lines) row.classList.remove("py-diff");
    }
    input.oninput=clear;
    compare.onclick=()=>{
      clear();
      const {type,line,number,expected:value}=difference(input.value,expected);
      const messages={
        same:t("与参考输出一致。试着改一个输入，先猜哪行会变。","The output matches. Change one input and predict which line will move."),
        empty:t("请粘贴运行结果，省略命令本身。","Paste the program output without the command."),
        extra:t(`从第 ${line} 行起多出了内容。检查是否重复粘贴。`,`Extra output starts at line ${line}. Check for duplicated lines.`),
        missing:t(`从第 ${line} 行起缺少输出。检查程序是否运行到最后。`,`Output stops before line ${line}. Did the program finish?`),
        format:t(`第 ${line} 行的文字、符号或数字个数不同。先核对是否少了一列或多了命令提示符。`,`Check line ${line} for a different label, punctuation, missing column or terminal prompt.`),
        value:t(`第 ${line} 行，第 ${number} 个数。参考值为 ${value}。如果改了输入，先从这一处差异往回找。`,`Line ${line}, number ${number} differs. The reference has ${value}. If you changed an input, trace the first difference back to it.`)
      };
      feedback.textContent=messages[type];
      if (line) lines[line-1]?.classList.add("py-diff");
    };
    box.append(label,input,compare,close,feedback);
    out.querySelector(".py-note").after(box);
    toggle.onclick=()=>{
      box.hidden=!box.hidden;
      toggle.setAttribute("aria-expanded",String(!box.hidden));
      if (box.hidden) toggle.focus({preventScroll:true});
      else input.focus();
    };
    close.onclick=()=>{
      input.value="";
      clear();
      toggle.click();
    };
    box.onkeydown=event=>{
      if (event.key==="Escape" && !event.isComposing) {
        event.preventDefault();
        event.stopPropagation();
        toggle.click();
      }
    };
  }
})();
