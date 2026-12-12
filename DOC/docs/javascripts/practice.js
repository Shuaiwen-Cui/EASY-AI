// Self-contained worked problems. Each chapter uses one of four tiny case banks.
// Text is never evaluated as an expression, and answers live only in this DOM.
(() => {
  function numberFrom(text, isPercent = false) {
    let value = text.normalize("NFKC").trim().replace(/−/g,"-").replace(/[⁄∕]/g,"/");
    if (!value) return {error:"empty"};
    const explicit = value.endsWith("%");
    if (explicit && !isPercent) return {error:"unit"};
    if (explicit) value = value.slice(0,-1).trim();
    const parts = value.split("/").map(x=>x.trim());
    if (parts.length>2 || parts.some(n=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(n))) return {error:"format"};
    const [a,b=1] = parts.map(Number);
    if (!b) return {error:"zero"};
    const number = (a/b) * (isPercent && parts.length===2 && !explicit ? 100 : 1);
    return Number.isFinite(number) ? {number} : {error:"format"};
  }
  function grade(q, text) {
    const {number, error} = numberFrom(text, q.unit==="%");
    if (error) return {state:"invalid", error};
    const tolerance = (q.digits ? .5 * 10**-q.digits : 0) + 1e-10;
    if (Math.abs(number-q.answer)<=tolerance) return {state:"right"};
    if (q.unit==="%" && Math.abs(100*number-q.answer)<=tolerance) return {state:"scale"};
    const trap = q.traps.filter(([v]) => Math.abs(v-number)<=Math.max(tolerance,Number.isInteger(v)?1e-9:.00500001))
      .sort(([a],[b]) => Math.abs(number-a)-Math.abs(number-b))[0];
    if (trap) return {state:"retry", insight:trap[1]};
    return {state:"retry", insight:q.hint};
  }

  function meter(value, max, signed) {
    const amount = max===0 ? 0 : Math.min(1,Math.abs(value)/max);
    const width = (signed ? 50 : 100)*amount;
    const start = signed ? (value<0 ? 50-width : 50) : 0;
    return {start, width};
  }
  if (typeof module !== "undefined") {
    module.exports = {numberFrom, grade, meter};
    return;
  }
  const zh = document.documentElement.lang.startsWith("zh");
  const t = (a,b) => zh?a:b;
  const h = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const size = d => d===0 ? t("整数","Integer") : t("可保留 "+d+" 位小数", "Round to "+d+" decimal"+(d===1?"":"s"));
  const errors = {
    empty:t("先填入你的计算结果。","Enter a number first."),
    unit:t("这题不需要百分号。若答案是四分之一，可填 0.25 或 1/4。","This question takes a number. One quarter is 0.25 or 1/4."),
    zero:t("分母不能为零。先检查你想把哪一组当作整体。","The denominator cannot be zero. Check which group is the whole."),
    format:t("请填一个数或分数，如 −0.5 或 −1/2。只填最后的结果。","Enter one number or fraction, such as −0.5 or −1/2. Leave out intermediate calculations."),
    scale:t("检查百分号前的数。若想表示四分之一，请填 25、25% 或 1/4。","Check the percent scale. A quarter can be written 25, 25% or 1/4."),
  };
  const sources = [() => practiceIntro, () => practiceClassical, () => practiceNeural, () => practiceSystems];

  function dataGrid(info) {
    const values = info.rows.flatMap(row=>info.meters.map(i=>row[i])).filter(Number.isFinite);
    const max = Math.max(0,...values.map(Math.abs));
    const signed = values.some(v=>v<0);
    const cell = (v,i) => {
      const label = h(typeof v === "number" ? String(v).replace("-", "−") : v);
      if (!info.meters.includes(i) || !Number.isFinite(v)) return i===0 ?
        `<th scope="row">${label}</th>` : `<td>${label}</td>`;
      const {start,width} = meter(v,max,signed);
      return `<td>${label}<span aria-hidden="true" class="pc-meter${signed?" pc-signed":""}"><i style="left:${start}%;width:${width}%" class="${v<0?"pc-neg":"pc-pos"}"></i></span></td>`;
    };
    return `<table class="pc-table" aria-label="${h(info.title)}"><thead><tr>${info.head.map(v=>'<th scope="col">'+h(v)+'</th>').join("")}</tr></thead><tbody>${info.rows.map(r=>'<tr>'+r.map(cell).join("")+'</tr>').join("")}</tbody></table>`;
  }
  function askQuestion(q, i, prefix) {
    const id = prefix + "-" + (i+1);
    const form = document.createElement("form");
    form.className="pc-question";
    form.setAttribute("novalidate","");
    form.setAttribute("autocomplete","off");
    form.innerHTML = `
      <label for="${id}"><span>${i+1}</span> ${h(q.ask)}</label>
      <div class="pc-entry">
        <span><input id="${id}" type="text" aria-describedby="${id}-units ${id}-feedback" spellcheck="false" maxlength="42" autocapitalize="off">
        ${q.unit?'<b aria-hidden="true">'+h(q.unit)+'</b>':""}</span>
        <button type="submit">${t("核对","Check")}</button>
        <button type="button" aria-controls="${id}-feedback">${t("看解法","Solution")}</button>
      </div>
      <div class="pc-units" id="${id}-units">${h(q.unit ? q.unit+" · " : "")}${size(q.digits)}${q.unit==="%" ? t("。25、25% 和 1/4 都表示 25%。", ". 25, 25% and 1/4 all mean 25%.") : ""}</div>
      <div class="pc-feedback" id="${id}-feedback" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const input=form.querySelector("input"), feedback=form.querySelector(".pc-feedback");
    function say(state,title,why) {
      feedback.dataset.state=state;
      const verdict=document.createElement("strong");
      verdict.textContent=title;
      feedback.replaceChildren(verdict," ",why);
      input.setAttribute("aria-invalid",String(state==="invalid"));
    }
    form.onsubmit=event=>{
      event.preventDefault();
      const {state,error,insight}=grade(q,input.value);
      if(state==="right") say(state,t("答对了。","Correct."),q.solution);
      else if(state==="invalid") say(state,t("检查输入。","Check the input."),errors[error]);
      else say(state,t("再算一步。","Try again."),insight || errors.scale);
    };
    form.querySelector("[type=button]").onclick=()=>say("solution",t("解法","Solution"),q.solution);
    input.oninput=()=>{
      input.removeAttribute("aria-invalid");
      if(feedback.dataset.state!=="solution") feedback.replaceChildren();
    };
    return form;
  }

  function mount(root) {
    const chapter = Number(root.dataset.practice);
    const cases = sources[Math.floor((chapter-1)/3)]();
    const key = "chapter-"+chapter;
    const label = t("第 "+chapter+" 章 · 换组数据","Chapter "+chapter+" · Change the data");
    const choices=[0,1,2];
    root.innerHTML = `
      <div class="pc-bar">
        <strong>${label}</strong>
        <div role="group" aria-label="${label}">
          ${choices.map(i=>`<button type="button" aria-label="${t("第 "+(i+1)+" 组","Case "+(i+1))}" aria-controls="${key}-case-${i}">${i+1}</button>`).join("")}
        </div>
      </div>`;
    const buttons = Array.from(root.querySelectorAll(".pc-bar button"));
    const panels = choices.map(i=>{
      const info=cases(chapter,i,zh);
      const panel=document.createElement("div");
      panel.className="pc-case";
      panel.id=key+"-case-"+i;
      panel.innerHTML=`<div class="pc-intro"><strong>${h(info.title)}</strong>
        <p>${h(info.prompt)}</p></div>${dataGrid(info)}
        <p class="pc-tip">${t("可以输入小数、负数或分数，例如 −1/2。","Decimals, negative numbers and fractions such as −1/2 are welcome.")}</p>`;
      panel.append(...info.questions.map((q,j)=>askQuestion(q,j,panel.id)));
      const takeaway=document.createElement("p");
      takeaway.className="pc-explain";
      takeaway.textContent=info.takeaway;
      panel.append(takeaway);
      root.append(panel);
      return panel;
    });
    function select(active, manual=false) {
      for (const i of choices) {
        buttons[i].setAttribute("aria-pressed",String(i===active));
        panels[i].hidden=i!==active;
      }
      // The fragment records only the case, never a learner's answers.
      const id=active===0 ? "practice" : "practice-"+(active+1);
      document.getElementById("practice").dataset.currentCase=id;
      if (manual) history.replaceState(history.state,"","#"+id);
      if (manual || location.hash==="#"+id) dispatchEvent(new Event("practicechange"));
    }
    function readCase() {
      if (location.hash==="#practice-2") return 1;
      if (location.hash==="#practice-3") return 2;
      return 0;
    }
    buttons.forEach((b,i)=>b.addEventListener("click",()=>select(i,true)));
    addEventListener("hashchange",()=>{
      if (/^#practice(-[23])?$/.test(location.hash)) select(readCase());
    });
    select(readCase());
  }
  for (const root of document.querySelectorAll("[data-practice]")) mount(root);
})();
