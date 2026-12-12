// A one-head next-token model. The same forward pass drives both diagrams.
(() => {
  const embeddings = [[1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0]];
  const softmax = scores => {
    const top = Math.max(...scores);
    const unscaled = scores.map(v => Math.exp(v - top));
    const sum = unscaled.reduce((a, b) => a + b);
    return unscaled.map(v => v / sum);
  };

  // Only train the scalar w in the last two columns of the readout.
  // Subscripts refer to tokens in the vocabulary, not sequence positions.
  function forward(subject, target, peek, w = 1, kappa = Math.log(3)) {
    const words = [subject, 2, target];
    const X = words.map(i => embeddings[i]);
    const query = X[1][1];
    const keys = X.map(x => -kappa * x[1]);
    const values = X.map(x => x[0]);
    const scores = keys.map((k, i) => i === 2 && !peek ? -Infinity : query * k);
    const attention = softmax(scores);
    const parts = attention.map((p, i) => p * values[i]);
    const c = parts.reduce((a, b) => a + b);
    const [x, y] = X[1];
    const hidden = [x + c, y];
    const z = [-y, -y, -y, w * hidden[0], -w * hidden[0]];
    const p = softmax(z);
    const loss = -Math.log(p[target]);
    const delta = p[3] - p[4] - (target === 3 ? 1 : -1);
    const grad = delta * hidden[0];
    const dKappa = delta * w * attention[1] * c;
    return { words, X, query, keys, values, scores, attention, parts, c, hidden, z, p, loss, grad, dKappa };
  }

  // For each subject, four examples. A swapped ending is an exception.
  function batch(exceptions, peek, w) {
    let loss = 0, grad = 0;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 4; j++) {
        const target = j < exceptions ? 4 - i : 3 + i;
        const r = forward(i, target, peek, w);
        loss += r.loss / 8;
        grad += r.grad / 8;
      }
    }
    return {loss, grad};
  }

  function train(exceptions, steps = 40) {
    const rows = [];
    let cleanW = 1, peekW = 1;
    for (let step = 0; step <= steps; step++) {
      const clean = batch(exceptions, false, cleanW);
      const leak = batch(exceptions, true, peekW);
      const replay = batch(exceptions, false, peekW);
      rows.push({step, cleanW, peekW, clean: clean.loss, leak: leak.loss, replay: replay.loss});
      cleanW -= clean.grad;
      peekW -= leak.grad;
    }
    return rows;
  }

  if (typeof module === "object") {
    module.exports = {forward, batch, train, softmax};
    return;
  }

  const zh = document.documentElement.lang.startsWith("zh");
  const tr = (cn, en) => zh ? cn : en;
  const names = tr(["小猫", "青蛙", "追", "球", "虫"], ["Cats", "Frogs", "chase", "balls", "bugs"]);
  const f = (x, d = 3) => Number(x.toFixed(d)).toString().replace("-", "−");
  const pc = x => (100 * x).toFixed(1) + "%";
  const vec = row => "(" + row.map(x => f(x)).join(", ") + ")";
  const txt = (x,y,str,cls="",align="middle") =>
    `<text x="${x}" y="${y}" class="${cls}" text-anchor="${align}">${str}</text>`;
  const line = (x1,y1,x2,y2,cls="") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  const rect = (x,y,w,h,cls="") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" class="${cls}"/>`;
  const circle = (x,y,r,cls="") => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  const frame = (s, desc) => `<svg viewBox="0 0 350 246" role="img" aria-label="${desc}">${s}</svg>`;
  const colors = ["dec-purple", "dec-teal", "dec-orange"];
  const stages = tr(["查表", "打分", "混合", "预测", "更新"], ["Look up", "Score", "Mix", "Predict", "Update"]);

  function trace(subject, target, peek, w, step) {
    const r = forward(subject, target, peek, w);
    const {words, X, keys, values, attention, parts, c, hidden, z, p, grad} = r;
    const token = i => names[words[i]];
    const goal = names[target];
    const choice = names[p[3] > p[4] ? 3 : 4];
    const x = i => 63 + 112 * i;
    const col = i => i === 2 && !peek ? "dec-muted" : colors[i];
    let s = "", note = "";
    if (step < 3) {
      for (let i = 0; i < 3; i++) {
        s += rect(x(i)-50,6,100,31,col(i)+" dec-bg") + txt(x(i),27,token(i),col(i)+" dec-big");
      }
    }
    if (step === 0) {
      s += txt(175,60,tr("编号  →  嵌入向量", "Token ID  →  embedding"),"dec-muted");
      X.forEach((row,i) => {
        s += txt(x(i),87,"#"+words[i]+"  "+vec(row),col(i));
        s += line(x(i),98,x(i),113,"dec-dotted");
        s += rect(x(i)-49,117,98,67,col(i)+" dec-bg");
        s += txt(x(i),141,"K = "+f(keys[i]),col(i));
        s += txt(x(i),170,"V = "+f(values[i]),col(i)+" dec-big");
      });
      s += txt(175,212,tr("第 2 位「追」发出查询  Q = 1", "Query at position 2 (chase)   Q = 1"),"dec-teal dec-big");
      s += txt(175,237,"(a, b)   →   Q = b,   K = −b ln 3,   V = a");
      note = tr("先看每个词的两个坐标。第一格给出要取回的值，第二格参与打分。橙色的答案只能在故意泄漏时参与计算。",
        "The first coordinate supplies a value. The second controls matching. Only the leaky model can read the answer.");
    } else if (step === 1) {
      s += txt(175,60,tr("分数 QK", "Score QK"),"dec-muted");
      attention.forEach((a,i) => {
        s += txt(x(i),86,i === 2 && !peek ? "−∞" : i === 1 ? "−ln 3" : "0",col(i)+" dec-big");
        s += txt(x(i),115,["exp → 1", "exp → ⅓", peek ? "exp → 1" : "exp → 0"][i],col(i));
        s += rect(x(i)-47,127,94,10,"dec-track");
        if (a > 0) s += rect(x(i)-47,127,a*94,10,col(i)+" dec-solid");
        s += txt(x(i),161,pc(a),col(i)+" dec-big");
      });
      s += txt(175,196,tr("除以三项之和", "Divide by the sum"),"dec-muted");
      s += txt(175,226,peek ? "1 + ⅓ + 1 = 7/3" : "1 + ⅓ + 0 = 4/3","dec-big");
      note = peek ? tr("答案占了 3/7。换成另一个答案，键仍是 0，下一步的值会变。","The answer gets 3/7. Change its identity. The key is still 0, but the value changes next.")
        : tr("未来分数先改成负无穷，再算指数。第三项完全退出分母，前两项按 3∶1 分配。","Replace the future score with negative infinity. Its exponential vanishes, leaving a 3 to 1 split.");
    } else if (step === 2) {
      parts.forEach((v,i) => {
        s += txt(x(i),61,pc(attention[i])+" × "+f(values[i]),col(i));
        s += txt(x(i),88,f(v),col(i)+" dec-big");
        s += `<path d="M${x(i)} 98 C${x(i)} 126 175 110 175 137" class="${col(i)} dec-flow" stroke-width="${1+7*attention[i]}" opacity="${attention[i] ? .8 : .25}"/>`;
      });
      s += rect(117,137,116,34,"dec-purple dec-bg") + txt(175,160,"c = "+f(c),"dec-big dec-purple");
      s += txt(175,200,tr("把读出的值加回「追」", "Add the readout back to chase"),"dec-muted");
      s += txt(175,229,`(0, 1) + (${f(c)}, 0) = ${vec(hidden)}`,"dec-big");
      note = peek ? tr("第三项的值是 ±2，权重和第一项一样。它能压过主语，直接改变混合结果的符号。",
          "The answer has value ±2 with the same weight as the subject. It controls the sign of the sum.")
        : tr("换主语会让 c 变号。只换答案，最后一项依然乘以 0，c 保持不动。","Switching the subject flips c. Changing only the answer leaves c fixed because the final weight is zero.");
    } else if (step === 3) {
      s += txt(175,20,`w = ${f(w)}    ·    h = ${vec(hidden)}`,"dec-big");
      [tr("词元","Token"),tr("分数","Logit"),tr("概率","Probability")].forEach((str,i) =>
        s += txt([39,105,243][i],49,str,"dec-muted"));
      p.forEach((v,i) => {
        const y=73+i*33, cls=i === target ? "dec-orange" : i > 2 ? "dec-purple" : "dec-muted";
        s += txt(39,y+5,names[i],cls+(i === target ? " dec-big" : "")) + txt(105,y+5,f(z[i]),cls);
        s += rect(139,y-6,128,12,"dec-track") + rect(139,y-6,128*v,12,cls+" dec-solid");
        s += txt(337,y+5,pc(v),cls,"end");
      });
      s += txt(175,239,tr("橙色为目标  ·  首选","Orange = target  ·  Top pick")+"   "+choice,"dec-big");
      note = tr("读出层只给最后两个词相反的分数。其余三个词也占概率。只有把五项一起归一化，才能得到目标词的概率。",
        "The final two logits have opposite signs. All five words share probability, so all five enter the denominator.");
    } else {
      const y = target === 3 ? "1" : "(−1)";
      s += txt(175,23,tr("目标词", "Target")+"   "+goal+"    ·    "+pc(p[target]),"dec-orange dec-big");
      s += txt(175,51,`−ln(${f(p[target],4)}) ≈ ${f(r.loss)}`,"dec-big");
      s += line(14,69,336,69);
      s += txt(175,92,tr("损失对 w 的导数", "Derivative with respect to w"),"dec-muted");
      s += txt(175,118,`${f(c)} × [${f(p[3])} − ${f(p[4])} − ${y}]`);
      s += txt(175,146,"g ≈ "+f(grad),"dec-purple dec-big");
      s += rect(10,163,330,77,"dec-teal dec-bg");
      s += txt(175,187,tr("学习率为 1，下一步的参数", "Next weight at learning rate 1"),"dec-teal");
      s += txt(175,220,`${f(w)} − (${f(grad)}) ≈ ${f(w-grad)}`,"dec-teal dec-big");
      note = tr("点一次「走一步」，用这个新参数重新预测同一句。上式使用显示位数，图中的更新使用未舍入的数。",
        "Choose “Apply” to predict again with this weight. The labels are rounded, but the update uses full precision.");
    }
    return {svg:frame(s,stages[step]+" · "+note), note, r};
  }

  const keys = ["clean", "leak", "replay"];
  const legends = tr(["遮住训练", "偷看训练", "再遮住测"], ["Masked", "Leaky", "Re-masked"]);
  function plot(rows, index, exceptions) {
    const item = rows[index];
    const limit = [1,2,4][exceptions];
    const x = i => 44 + i*7.2, y = loss => 204-157*loss/limit;
    let s = txt(44,22,tr("平均损失 ↓", "Mean loss ↓"),"dec-big","start");
    s += txt(332,22,tr("更新 ","Step ")+index+" / 40","dec-muted","end");
    for (let i=0; i<=4; i++) {
      const v = limit*i/4;
      s += txt(34,y(v)+4,f(v),"dec-muted","end") + line(44,y(v),332,y(v));
      s += txt(x(i*10),228,i*10,"dec-muted");
    }
    s += line(x(index),35,x(index),211,"dec-dotted");
    keys.forEach((k,j) => {
      const coords = rows.slice(0,index+1).map(d => x(d.step)+","+y(d[k])).join(" ");
      s += `<polyline points="${coords}" class="dec-curve ${colors[j]}" ${j===2?'stroke-dasharray="6 4"':j===1?'stroke-dasharray="1 4"':''}/>`;
      s += circle(x(index),y(item[k]),j===2 ? 3.1 : 4.6,colors[j]+" dec-solid");
    });
    return frame(s,keys.map((k,i) => legends[i]+" "+f(item[k])).join(" · "));
  }

  const button = (key,label,extra="") => `<button type="button" data-dec="${key}" ${extra}>${label}</button>`;
  const group = (key,labels,legend) =>
    `<div class="dec-pick" role="group" aria-label="${legend}">${labels.map((n,i)=>button(key+i,n)).join("")}</div>`;
  const playbar = max => `<div class="dec-bar">${button("play",tr("播放","Play"))}
    <input type="range" min="0" max="${max}" value="0" step="1"
      aria-label="${max===4 ? tr("计算阶段","Calculation stage") : tr("更新次数","Number of updates")}">
    ${button("reset",tr("复位","Reset"))}</div>`;
  const status = `<div class="dec-results"></div><div class="dec-explain"></div>
    <span class="dec-spoken" role="status" aria-live="polite"></span>`;
  const stat = (i,key,number) => `<span class="${colors[i]}">${key}<b>${number}</b></span>`;
  const subjectLabel = tr("主语","Subject"), targetLabel = tr("答案","Target");
  const maskLabel = tr("能看答案吗？","See target?");
  const choices = tr(["遮住","偷看"],["Mask","Peek"]);
  const countLabel = tr("每 4 句中有几句例外？","Exceptions per four sentences?");
  const steps = 40;
  function mount(root) {
    const demo = root.dataset.decoder === "trace";
    root.innerHTML = (demo ?
      playbar(4) +
      `<div class="dec-tokens">
        ${group("subject",names.slice(0,2),subjectLabel)}
        <b>${names[2]}</b>
        ${group("target",names.slice(3),targetLabel)}
      </div>
      <div class="dec-switch">${maskLabel} ${group("mask",choices,maskLabel)}</div>` :
      playbar(steps) +
      `<div class="dec-switch">${countLabel} ${group("exc",[0,1,2],countLabel)}</div>`) +
      '<div class="dec-art"></div>' +
      (demo ? group("step",stages,tr("计算阶段","Calculation stage")) : "") + status +
      (demo ? `<div class="dec-action"><span></span>${button("apply",tr("走一步","Apply"))}</div>` :
        `<div class="dec-action">${button("less",tr("上一步","Previous"))}<span></span>${button("more",tr("下一步","Next"))}</div>`);

    const a = selector => root.querySelector(selector);
    const btn = key => a(`[data-dec="${key}"]`);
    const range = a("input");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let subject, target, peek, w, step, n, tape, exc, rows;
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused, visible = false, id;
    function initialize() {
      subject = 0; target = 3; peek = false; w = 1; step = 0; n = 0; tape = 0; exc = 1;
      if (!demo) rows = train(exc);
    }
    function pressed(key, length, active) {
      for (let i=0; i<length; i++) btn(key+i).setAttribute("aria-pressed", String(i===active));
    }
    function paint(event = false) {
      range.value = step;
      let description;
      if (demo) {
        const {svg, note, r} = trace(subject,target,peek,w,step);
        pressed("subject",2,subject);
        pressed("target",2,target-3);
        pressed("mask",2,+peek);
        pressed("step",5,step);
        a(".dec-art").innerHTML = svg;
        a(".dec-explain").textContent = note;
        a(".dec-results").innerHTML = stat(0,tr("读出 c","Read c"),f(r.c)) +
          stat(1,"P("+names[target]+")",pc(r.p[target])) + stat(2,tr("损失","Loss"),f(r.loss));
        a(".dec-action span").textContent = tr("单句更新 ","Updates ")+n+" / 5  ·  w = "+f(w);
        btn("apply").disabled = n>=5;
        description = [stages[step],...r.words.map(i=>names[i]),choices[+peek],note,
          "w = "+f(w),"c = "+f(r.c),tr("目标概率","Target probability")+" "+pc(r.p[target]),
          tr("损失","Loss")+" "+f(r.loss),tr("梯度","Gradient")+" "+f(r.grad)].join(" · ");
      } else {
        const d = rows[step];
        pressed("exc",3,exc);
        a(".dec-art").innerHTML = plot(rows,step,exc);
        a(".dec-results").innerHTML = keys.map((k,i) => stat(i,legends[i],f(d[k]))).join("");
        const note = step===0 ?
          tr("两个模型都从 w = 1 起步。橙点与紫点重合。仅仅看到答案，青点就低了。","Both models start at w = 1. Orange and purple coincide. Seeing the target already lowers the teal point.") :
          exc===0 ?
          tr("没有例外，主语就能确定答案。恢复遮挡后损失也在下降，训练时的数字仍然偏低。","With no exceptions, the subject determines the answer. Re-masked loss also falls, but the leaky loss is optimistic.") :
          tr("青线和橙线用同一个 w。遮住答案后，w 越大，猜错例外句的代价就越高。",
            "Teal and orange use the very same w. Once the target is hidden, bigger weights make wrong guesses on exceptions more costly.");
        a(".dec-explain").textContent = note;
        a(".dec-action span").textContent = tr("遮住 / 偷看","Mask / peek")+"   w"+ " = "+f(d.cleanW,2)+" / "+f(d.peekW,2);
        btn("less").disabled = step===0;
        btn("more").disabled = step===steps;
        description = [tr("步数 ","Step ")+step,...keys.map((k,i)=>legends[i]+" "+f(d[k])),note].join(" · ");
      }
      range.setAttribute("aria-valuetext",description);
      if (event) a(".dec-spoken").textContent = description;
    }
    function timer() {
      clearInterval(id);
      btn("play").textContent = playing ? tr("暂停","Pause") : tr("播放","Play");
      btn("play").dataset.playing = String(playing);
      if (playing && visible && !document.hidden) {
        id = setInterval(()=>{
          step = (step+1) % (demo ? 5 : steps+1);
          paint();
        }, demo ? 4400 : 440);
      }
    }
    // Each update can use a different sentence and mask. Replay the three
    // choices as one base-8 digit, preserving leading zeros via the count.
    function update(s, t, p) {
      w -= forward(s,t,p,w).grad;
      tape = tape*8 + 4*s + 2*(t-3) + Number(p);
      n++;
    }
    function act(action) {
      if (action==="play") {
        playing = !playing;
        timer();
        return;
      }
      playing = false;
      timer();
      if (action==="reset") initialize();
      if (action==="range") step = +range.value;
      if (action==="more") step = Math.min(steps,step+1);
      if (action==="less") step = Math.max(0,step-1);
      if (action==="apply" && n<5) {
        update(subject,target,peek);
        step = 3;
      }
      if (action.startsWith("step")) step = +action.slice(-1);
      if (action.startsWith("subject")) subject = +action.slice(-1);
      if (action.startsWith("target")) target = 3 + Number(action.slice(-1));
      if (action.startsWith("mask")) peek = action.endsWith("1");
      if (action.startsWith("exc")) {
        exc = +action.slice(-1);
        rows = train(exc);
      }
      paint(true);
    }
    initialize();
    paint();
    range.addEventListener("input",()=>act("range"));
    root.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>act(b.dataset.dec)));
    document.addEventListener("visibilitychange",timer);
    reduced.addEventListener("change",()=>{ playing = false; timer(); });
    new IntersectionObserver(([entry])=>{ visible = entry.isIntersecting; timer(); }).observe(root);
    timer();
    globalThis.EasyScenes?.register(root,{
      read: () => demo ? [step,subject,target-3,+peek,n,tape] : [step,exc],
      valid: ([x,a,b,p,count,history]) => x>=0 && (demo ?
        x<=4 && [a,b,p].every(v=>v===0 || v===1) && count>=0 && count<=5 &&
        history>=0 && history<8**count :
        x<=steps && a>=0 && a<=2),
      restore: ([x,a,b,p,count,history]) => {
        playing = false;
        timer();
        step = x;
        if (demo) {
          subject = a; target = 3+b; peek = Boolean(p);
          n = 0; tape = 0; w = 1;
          for (let i=count-1; i>=0; i--) {
            const digit = Math.floor(history / 8**i) % 8;
            update(digit>>2,3+((digit>>1)&1),Boolean(digit&1));
          }
        } else {
          exc = a;
          rows = train(exc);
        }
        paint(true);
      }
    });
  }
  document.querySelectorAll("[data-decoder]").forEach(mount);
})();
