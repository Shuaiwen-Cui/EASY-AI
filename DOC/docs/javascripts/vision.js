// Four 4×4 image patches. Keeping scores as ratios of integers lets us
// distinguish a true collision from one caused by rounded display values.
(() => {
  const letters = "ABCD";
  const mirror = rows => rows.map(row => [...row].reverse());
  const roof = [[0,0,0,1],[0,0,1,1],[0,1,1,1],[1,1,1,1]];
  const wall = [[0,-1,-1,-1],[0,-1,0,-1],[0,-1,0,-1],[0,-1,-1,-1]];
  const tiles = [roof,mirror(roof),wall,mirror(wall)];
  const sum = items => items.reduce((a,b)=>a+b,0);
  function encode(tile, detail=false) {
    const flat = tile.flat();
    const left = sum(flat.filter((_,i)=>i%4<2));
    const right = sum(flat.filter((_,i)=>i%4>=2));
    const total = left+right, diff=right-left;
    // 100 times the value. Pixel weights are 10 and 10, or 9 and 11.
    const raw = 10*total + (detail?diff:0);
    return {left,right,total,diff,raw,value:raw/100};
  }
  const modes = [[1,1,1,1],[2,2,.5,.5],[8,4,2,1],[27,9,3,1]];
  const place = (key, i, tile) => key==="carried" ? modes[1][tile] : modes[key][i];
  function read(order, key, detail=false, content=false) {
    const parts = Array.from(order,(letter,i)=>{
      const tile=letters.indexOf(letter);
      const e = encode(tiles[tile],detail);
      const location = place(key,i,tile);
      // Optional content score uses the unmodified sign of the color sum.
      const bias = content ? 2**(e.total/10) : 1;
      return {letter,location,bias,weight:location*bias,...e};
    });
    parts.unshift({letter:"CLS",location:1,bias:1,weight:1,value:0,raw:0});
    const z=sum(parts.map(d=>d.weight));
    const numerator=sum(parts.map(d=>d.weight*d.raw));
    for (const d of parts) {
      d.alpha=d.weight/z;
      d.contribution=d.alpha*d.value;
    }
    return {parts,z,numerator,score:numerator/(100*z)};
  }
  const permutations = s => s.length ? Array.from(s,c=>permutations(s.replace(c,"")).map(t=>c+t)).flat() : [""];
  const orders = permutations(letters);
  function census(key, detail) {
    const groups = new Map();
    for (const order of orders) {
      const result=read(order,key,detail);
      // The denominator is independent of the permutation in this experiment.
      const k=result.numerator;
      if (!groups.has(k)) groups.set(k,[]);
      groups.get(k).push(order);
    }
    return groups;
  }
  if (typeof module!=="undefined") {
    module.exports={tiles,encode,read,orders,census,modes};
    return;
  }

  const t=(cn,en)=>document.documentElement.lang.startsWith("zh")?cn:en;
  const f=(x,d=4)=>String(Number(x.toFixed(d))).replace("-","−");
  const tab=(name,labels,heading)=>
    `<div class="vt-options" aria-label="${heading}" role="group">${labels.map((label,i)=>
      `<button type="button" data-vt="${name}" data-index="${i}">${label}</button>`).join("")}</div>`;
  const stat=(key,value)=>`<span>${key}<b>${value}</b></span>`;
  const press=(items,k)=>items.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===k)));
  function pixels(tile, fromX=0, fromY=0, gap=.24) {
    const paths=["",""];
    tiles[tile].forEach((row,y)=>row.forEach((v,x)=>{
      if (!v) return;
      const d=10-gap*2;
      paths[v===1?0:1]+=`M${fromX+x*10+gap} ${fromY+y*10+gap}h${d}v${d}h-${d}Z`;
    }));
    return `<path d="${paths[0]}" class="vt-roof"/><path d="${paths[1]}" class="vt-wall"/>`;
  }
  function picture(order) {
    return `<svg viewBox="0 0 80 80" aria-hidden="true">${Array.from(order,(c,i)=>pixels(letters.indexOf(c),40*(i%2),40*(i>>1),0)).join("")}</svg>`;
  }
  const square = letter => `<svg aria-hidden="true" viewBox="0 0 40 40">${pixels(letters.indexOf(letter))}</svg><b>${letter}</b>`;
  const board = () => `<div class="vt-board">${Array.from(letters,(c,i)=>`<button type="button" data-place="${i}">${square(c)}</button>`).join("")}</div>`;
  const detailOptions=t(["等权","右侧稍重"],["Uniform","Favor right"]);
  const places=t(["左上","右上","左下","右下"],["Top left","Top right","Bottom left","Bottom right"]);
  function projector(area, control) {
    area.innerHTML=tab("detail",detailOptions,t("像素的权重","Pixel weights"))+
      `<div class="vt-project">${board()}<div class="vt-window"></div></div>
      <div class="vt-caption"></div>
      <div class="vt-stats"></div>
      <div class="vt-equation"></div>`;
    const buttons=area.querySelectorAll("[data-place]");
    const details=area.querySelectorAll("[data-vt=detail]");
    let current=0,detail=0;
    const render=()=>{
      press(details,detail); press(buttons,current);
      const rows=tiles[current], x=encode(rows,detail);
      const letter=letters[current];
      const name=t("图块 ","Patch ")+letter;
      const caption=t("从左到右逐行读取","Read rows from left to right");
      area.querySelector(".vt-caption").textContent=name+" · "+caption;
      area.querySelector(".vt-window").innerHTML =
        `<div class="vt-pixels" role="img" aria-label="${name} · ${rows.map(r=>r.join(", ")).join(" / ")}">
        ${rows.flat().map(v=>`<span class="${v===1?'vt-plus':v===-1?'vt-minus':''}">${v===1?"+1":f(v)}</span>`).join("")}</div>
        <div class="vt-halves"><b>× ${detail?"0.09":"0.10"}</b><b>× ${detail?"0.11":"0.10"}</b></div>`;
      const labels=[t("左半和 L","Left sum L"),t("右半和 R","Right sum R"),t("读数 v","Value v")];
      area.querySelector(".vt-stats").innerHTML=stat(labels[0],f(x.left))+stat(labels[1],f(x.right))+stat(labels[2],f(x.value));
      area.querySelector(".vt-equation").textContent=detail ?
        `0.09 × (${f(x.left)}) + 0.11 × (${f(x.right)}) = ${f(x.value)}` :
        `0.10 × [${f(x.left)} + (${f(x.right)})] = ${f(x.value)}`;
      return name+" · "+labels[0]+" "+x.left+" · "+labels[1]+" "+x.right+" · v = "+x.value;
    };
    buttons.forEach((b,i)=>{
      b.setAttribute("aria-label",places[i]+" · "+letters[i]);
      b.onclick=()=>control(()=>{current=i});
    });
    details.forEach((b,i)=>b.onclick=()=>control(()=>{detail=i}));
    return {render, next(){current=(current+1)%4}, reset(){current=detail=0},
      read:()=>[current,detail],
      valid:([i,d])=>i>=0 && i<tiles.length && d>=0 && d<detailOptions.length,
      restore(values){[current,detail]=values},
    };
  }

  function compare(area,control) {
    const layouts=["ABCD","ACBD","CDAB","BADC"];
    const labels=t(["原图","交错","屋顶在下","左右换"],["House","Mixed","Roof below","Swap sides"]);
    const keys=[0,1,"carried"];
    const codes=t(["无位置","位置固定","位置跟图走"],["No positions","Fixed positions","Carry positions"]);
    const biases=t(["不偏爱颜色","偏爱橙色"],["Neutral","Favor orange"]);
    area.innerHTML=tab("position",codes,t("位置编码","Position codes"))+
      tab("bias",biases,t("内容分数","Content score"))+
      `<div class="vt-compare">${board()}
        <table class="vt-table">
          <thead><tr><th>${t("块","Tile")}</th><th>exp</th><th>α</th><th>v</th><th>αv</th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <div class="vt-caption"></div>`+tab("layout",labels,t("拼图","Layouts"))+`<div class="vt-stats"></div>`;
    const items=key=>area.querySelectorAll("[data-vt="+key+"]");
    const squares=area.querySelectorAll("[data-place]");
    let order=letters, selected=-1, code=1, bias=0;
    function render() {
      const data=read(order,keys[code],false,bias), base=read(letters,keys[code],false,bias);
      press(items("position"),code); press(items("bias"),bias);
      press(items("layout"),layouts.indexOf(order)); press(squares,selected);
      squares.forEach((b,i)=>{
        const p=data.parts[i+1];
        if(b.querySelector("b").textContent!==order[i]) b.innerHTML=square(order[i]);
        b.setAttribute("aria-label",places[i]+" · "+order[i]+t("，值 "," value ")+f(p.value)+t("，权重 "," weight ")+f(p.alpha));
      });
      area.querySelector("tbody").innerHTML=data.parts.map((p,i)=>
        `<tr class="${i===selected+1 && selected!==-1?'vt-active':''}"><th scope="row">${p.letter}</th>
           <td>${f(p.weight)}</td><td>${f(p.alpha,3)}</td><td>${f(p.value)}</td><td>${f(p.contribution,3)}</td></tr>`).join("");
      area.querySelector(".vt-caption").textContent=selected===-1?
        t("点两块交换位置，或选一种排法。","Pick two tiles to swap them, or choose a layout.") :
        order[selected]+t(" 已选。点另一块交换，再点自己取消。"," selected. Choose another tile or tap again to cancel.");
      const now=t("当前读数","Now");
      area.querySelector(".vt-stats").innerHTML=stat(t("总和 Z","Sum Z"),f(data.z))+stat(t("原图读数","House"),f(base.score))+stat(now,f(data.score));
      return order+" · "+codes[code]+" · "+biases[bias]+" · Z = "+f(data.z)+" · "+now+" "+f(data.score);
    }
    items("position").forEach((b,i)=>b.onclick=()=>control(()=>{code=i}));
    items("bias").forEach((b,i)=>b.onclick=()=>control(()=>{bias=i}));
    items("layout").forEach((b,i)=>b.onclick=()=>control(()=>{order=layouts[i];selected=-1}));
    squares.forEach((b,i)=>b.onclick=()=>control(()=>{
      if (selected===-1) {selected=i;return}
      const a=Array.from(order);
      [a[selected],a[i]]=[a[i],a[selected]];
      order=a.join(""); selected=-1;
    }));
    return {render,next(){
      order=layouts[(layouts.indexOf(order)+1)%layouts.length];selected=-1;
    },reset(){order=letters;code=1;bias=0;selected=-1},
      // Manual swaps can reach all 24 orders, including a pending first tile.
      read:()=>[orders.indexOf(order),code,bias,selected],
      valid:([i,c,b,s])=>i>=0 && i<orders.length && c>=0 && c<keys.length &&
        b>=0 && b<biases.length && s>=-1 && s<squares.length,
      restore([i,c,b,s]){order=orders[i];code=c;bias=b;selected=s},
    };
  }

  function survey(area,control) {
    const titles=t(["无位置","只看行","×2","×3"],["None","Row","×2","×3"]);
    const series=[[0,0],[1,0],[2,0],[2,1],[3,1]];
    let key=2,detail=1,focus="CADB";
    area.innerHTML=tab("detail",detailOptions,t("像素的权重","Pixel weights"))+
      tab("place",titles,t("位置权重","Position factors"))+
      `<div class="vt-factors"></div><div class="vt-mini" role="group" aria-label="${t('选择排法','Choose a layout')}">
       ${orders.map(order=>`<button type="button" data-order="${order}">${picture(order)}<span>${order}</span></button>`).join("")}
       </div><div class="vt-legend">${t("紫框是当前排法，青框表示读数相同。","Purple selects a layout. Teal marks others with its score.")}</div>
       <div class="vt-stats"></div><div class="vt-equation"></div>`;
    const mini=area.querySelector(".vt-mini");
    const buttons=Array.from(mini.children);
    const items=key=>area.querySelectorAll("[data-vt="+key+"]");
    function render() {
      const data=read(focus,key,detail), groups=census(key,detail);
      const group=groups.get(data.numerator);
      press(items("detail"),detail);press(items("place"),key);
      press(buttons,orders.indexOf(focus));
      buttons.forEach(b=>{
        const order=b.dataset.order;
        const active=order===focus, same=group.includes(order);
        b.tabIndex=active?0:-1;
        b.classList.toggle("vt-same",!active && same);
        b.setAttribute("aria-label",order+" · "+f(read(order,key,detail).score,6)
            +(!active && same?t("，读数相同",", same score"):""));
      });
      area.querySelector(".vt-factors").textContent=t("位置因子","Position factors")+"   ["+modes[key].join(", ")+"]";
      const distinct=t("读数种类","Distinct");
      const same=t("同分排法","With score");
      const result=f(data.score,6);
      area.querySelector(".vt-stats").innerHTML=stat(distinct,groups.size+" / 24")+stat(same,group.length)+stat(focus,result);
      const scale=key===1?2:1; // Preserve the half weights on the lower row.
      const terms=data.parts.slice(1).map(d=>scale*d.raw*d.weight).map(v=>v<0?"("+f(v)+")":v);
      area.querySelector(".vt-equation").textContent=`[${terms.join(" + ")}] / ${100*scale*data.z} ≈ ${result}`;
      const peers=group.length<=6 ? group.join(", ") : group.length;
      return focus+" · "+distinct+" "+groups.size+" · "+same+" "+peers+" · "+result;
    }
    items("detail").forEach((b,i)=>b.onclick=()=>control(()=>{detail=i}));
    items("place").forEach((b,i)=>b.onclick=()=>control(()=>{key=i}));
    buttons.forEach(b=>b.onclick=()=>control(()=>{focus=b.dataset.order}));
    mini.addEventListener("keydown", event=>{
      const cols=getComputedStyle(mini).gridTemplateColumns.split(" ").length;
      const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[event.key];
      if(!step) return;
      event.preventDefault();
      const i=(orders.indexOf(focus)+step+orders.length)%orders.length;
      buttons[i].click();buttons[i].focus();
    });
    return {render,next(){
      const i=series.findIndex(([p,d])=>key===p&&detail===d);
      [key,detail]=series[(i+1)%series.length];
    },reset(){key=2;detail=1;focus="CADB"},
      read:()=>[orders.indexOf(focus),key,detail],
      valid:([i,k,d])=>i>=0 && i<orders.length && k>=0 && k<modes.length && d>=0 && d<detailOptions.length,
      restore([i,k,d]){focus=orders[i];key=k;detail=d},
    };
  }

  function mount(node) {
    const kind=node.dataset.vision;
    const titles={patch:t("把图块变成一个数","From patch to number"),
      swap:t("交换拼图，跟踪读数","Swap and trace"),
      census:t("同分的拼图","Score twins")};
    const defaults={patch:3400,swap:4900,census:5100};
    node.innerHTML=`<div class="vt-bar"><strong>${titles[kind]}</strong>
      <div><button type="button" class="vt-run"></button>
      <button type="button" class="vt-reset">${t("复位","Reset")}</button></div></div>
      <div class="vt-area"></div><span class="vt-live" role="status" aria-live="polite"></span>`;
    const run=node.querySelector(".vt-run"), status=node.querySelector(".vt-live");
    const preference=matchMedia("(prefers-reduced-motion: reduce)");
    let visible=false, playing=!preference.matches && !globalThis.EasyMotion?.paused, handle;
    const scene=({patch:projector,swap:compare,census:survey})[kind](node.querySelector(".vt-area"),control);
    function refresh() {
      clearInterval(handle);
      run.textContent=playing?t("暂停","Pause"):t("播放","Play");
      run.dataset.playing=String(playing);
      if(visible && playing && !document.hidden) {
        handle=setInterval(()=>{scene.next();scene.render()},defaults[kind]);
      }
    }
    function control(fn) {
      playing=false;refresh();fn();
      status.textContent=scene.render();
    }
    run.onclick=()=>{playing=!playing;refresh()};
    node.querySelector(".vt-reset").onclick=()=>control(scene.reset);
    node.addEventListener("focusin",e=>{
      if(e.target!==run && playing){playing=false;refresh()}
    });
    preference.addEventListener("change",()=>{playing=false;refresh()});
    document.addEventListener("visibilitychange",refresh);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(node);
    scene.render();refresh();
    globalThis.EasyScenes?.register(node, {
      read: scene.read,
      valid: scene.valid,
      restore: values => control(() => scene.restore(values)),
    });
  }
  document.querySelectorAll("[data-vision]").forEach(mount);
})();
