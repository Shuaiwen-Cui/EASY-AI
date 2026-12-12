// A closed, read-only library. Every observation is produced by a local function.
(() => {
  const pages = Object.freeze({ A: 120, B: 144 });
  const progress = [72, 80, 120];
  const valid = (id, read, n) =>
    (id === "A" || id === "B") && Number.isInteger(n) && Number.isInteger(read) && read >= 0 && read <= n;

  // A timeout returns no record. A swapped reply carries its own edition ID.
  function library(id, read, fault) {
    let attempts = 0;
    return {
      loan(member) {
        if (member !== "M") throw Error("unknown member");
        return { id, read };
      },
      book(key) {
        attempts++;
        if (fault === "twice" || (fault === "once" && attempts === 1)) return null;
        const found = fault === "swap" ? (key === "A" ? "B" : "A") : key;
        return { id: found, pages: pages[found] };
      },
      sub(total, done) {
        return total - done;
      },
    };
  }

  // The controller reads only returned fields. It must reserve a call for sub.
  function plan(tools, cap) {
    if (cap !== 3 && cap !== 4) throw RangeError("call limit");
    const calls = [];
    function call(name, ...args) {
      if (calls.length >= cap) throw Error("budget overrun");
      const value = tools[name](...args);
      calls.push({ name, args, value });
      return value;
    }
    const finish = (reason, reply = null) => ({ calls, cap, reason, reply });
    const { id, read } = call("loan", "M");
    let card = call("book", id);
    if (card === null) {
      if (cap - calls.length < 2) return finish("budget");
      card = call("book", id);
      if (card === null) return finish("timeouts");
    }
    if (card.id !== id) return finish("edition");
    if (!valid(id, read, card.pages)) return finish("range");
    const left = call("sub", card.pages, read);
    if (!Number.isInteger(left) || left < 0 || read + left !== card.pages) return finish("arithmetic");
    return finish("ok", left);
  }
  const simulate = (fault = "none", cap = 4, id = "A", read = 72) => plan(library(id, read, fault), cap);

  // The evaluator sees the four scripted logs for the same task. Only the
  // published reply may be replaced. The reference is the checked controller.
  function trials() {
    const truth = pages.A - 72;
    return ["none", "once", "twice", "swap"].map((fault, i) => {
      const log = simulate(fault);
      const sent = fault === "twice" ? 48 : log.reply;
      const hit = sent === truth;
      const follows = sent === log.reply;
      const supported = hit && follows && log.reason === "ok";
      return { number: i + 1, fault, log, sent, scores: [hit, supported, follows] };
    });
  }
  function groups(k, criterion) {
    const runs = trials();
    const sets = [];
    for (let mask = 1; mask < 16; mask++) {
      const rows = runs.filter((_, i) => mask & (1 << i));
      if (rows.length !== k) continue;
      const ids = rows.map((r) => r.number);
      const wins = rows.filter((r) => r.scores[criterion]).length;
      sets.push({ ids, label: ids.join(""), wins });
    }
    sets.sort((x, y) => Number(x.label) - Number(y.label));
    return {
      runs,
      sets,
      any: sets.filter((x) => x.wins >= 1).length,
      all: sets.filter((x) => x.wins === k).length,
    };
  }

  const faults = ["none", "once", "twice", "swap"];
  function initial(kind) {
    if (kind === "trace") return { tick: 1, copy: 0, done: 0 };
    if (kind === "retry") return { tick: 1, fault: 1, limit: 1 };
    return { tick: 1, rule: 1, count: 1 };
  }
  const traceOf = (s) => simulate("none", 4, s.copy ? "B" : "A", progress[s.done]);
  const retryOf = (s) => simulate(faults[s.fault], 3 + s.limit);
  const last = (kind, s) =>
    kind === "trace"
      ? 5
      : kind === "retry"
        ? retryOf(s).calls.length + 1
        : groups(s.count + 1, s.rule).sets.length;
  const request = (c) => c.name + "(" + c.args.join(",") + ")";
  function response(c, t) {
    if (c.value === null) return t("超时", "Timeout");
    if (c.name === "sub") return String(c.value);
    return c.value.id + " · " + (c.value.read ?? c.value.pages);
  }
  function arrow(x, y, w, h) {
    return `<path d="M${x} ${y}h${w}" class="agt-line"/><path d="M${x + w - h} ${y - h}l${h} ${h} -${h} ${h}" class="agt-line"/>`;
  }
  function note(title, text) {
    return `<div class="agt-note"><strong>${title}</strong><span>${text}</span></div>`;
  }
  function traceFrame(s, t) {
    const { calls, reply } = traceOf(s),
      stage = s.tick;
    const { id, read } = calls[0].value;
    const n = calls[1].value.pages;
    const heading = t(
      ["查借阅", "查书号", "核对再相减", "收到差值", "验算与回答"],
      ["Find the loan", "Look up the ID", "Check and subtract", "Read the result", "Check and reply"]
    )[stage - 1];
    const hint = t(
      [
        "M 是读者编号。借阅工具还没有返回书号。",
        `用刚收到的 ${id} 查目录。保留已读的 ${read} 页。`,
        `两张回执都写 ${id}。沿虚线找回已读的 ${read} 页。`,
        `算出 ${reply} 页。与已读页数相加试试。`,
        `${read} + ${reply} = ${n}。可以答还剩 ${reply} 页。`,
      ],
      [
        "M identifies the reader. Wait for the book ID.",
        `Use ${id} from the loan. Keep ${read} for the calculation.`,
        `Both slips show ${id}. Follow the dashed path back to ${read}.`,
        `The tool returns ${reply}. Add the pages already read.`,
        `${read} + ${reply} = ${n}. Report ${reply} pages left.`,
      ]
    )[stage - 1];
    const desc = [];
    const blocks = calls
      .map((c, i) => {
        const open = stage >= i + 1,
          complete = stage >= i + 2;
        const active = stage === i + 1 || (i === 2 && stage === 4);
        const y = [18, 73, 141][i];
        const req = open ? request(c) : "···";
        const res = complete ? response(c, t) : open ? "?" : "···";
        if (open) desc.push(req + " → " + res);
        const packet = open && !complete ? `<circle class="agt-packet" cx="132" cy="${y}" r="4"/>` : "";
        const relay =
          i === 0 && complete
            ? '<path class="agt-relay" d="M191 35v4q0 6 -6 6H85q-6 0 -6 6v4m-4 -4 4 4 4 -4"/>'
            : i === 1 && complete
              ? '<path class="agt-relay" d="M222 90v4q0 6 -6 6H56q-6 0 -6 6v16m-4 -4 4 4 4 -4"/>'
              : "";
        return `<g class="agt-branch${active ? " agt-now" : ""}${!open ? " agt-future" : ""}">
        <rect x="2" y="${y - 16}" width="118" height="32" rx="8"/>
        <text x="61" y="${y + 5}"${req.length > 11 ? ' textLength="106" lengthAdjust="spacingAndGlyphs"' : ""}>${req}</text>${arrow(125, y, 28, 4)}${packet}
        <rect x="159" y="${y - 16}" width="103" height="32" rx="8" class="${complete ? "agt-result" : ""}"/>
        <text x="210.5" y="${y + 5}">${res}</text>${relay}
      </g>`;
      })
      .join("");
    const saved =
      stage >= 3
        ? '<g class="agt-stored"><path stroke-dasharray="4 4" d="M263 18h4q6 0 6 6v83q0 6 -6 6H96q-6 0 -6 6v3"/><path d="M86 118l4 4 4 -4"/></g>'
        : "";
    const pair = t("工具输入 → 回执", "Tool input → Return");
    const ratio = stage >= 3 ? (read / n) * 100 : 0;
    const high = stage >= 3 ? n : "?";
    const a = stage >= 2 ? read : "?",
      b = stage >= 4 ? reply : "?";
    const strip = `<div class="agt-page">
      <div><span>${t("已读", "Read")} <b>${a}</b></span>
      <span>${t("全书", "Total")} <b>${high}</b></span>
      <span>${t("剩余", "Left")} <b>${b}</b></span></div>
      <div class="agt-track${stage >= 4 ? " agt-revealed" : ""}" aria-hidden="true"><i style="width:${ratio}%"></i></div></div>`;
    return {
      html: `<div class="agt-flow"><div class="agt-calls"><b>${pair}</b>
        <svg viewBox="0 0 276 160" role="img" aria-label="${pair}. ${desc.join(". ")}">${blocks}${saved}</svg></div>
        <div class="agt-details">${strip}${note(heading, hint)}</div></div>`,
      status: heading + ". " + desc.join(". ") + ". " + hint,
    };
  }

  // A row is either an observed call, a reservation, a free slot or unavailable.
  // Never reveal a future result in the reservation.
  function budgetView(log, tick) {
    const calls = log.calls.slice(0, tick),
      used = calls.length;
    const left = log.cap - used,
      done = tick > log.calls.length;
    const lastCall = calls[used - 1],
      lastValue = lastCall.value;
    const id = calls[0].value.id;
    const planned = [];
    let decision = "stop";
    if (!done) {
      if (lastCall.name === "loan") {
        planned.push("book(" + id + ")", "sub");
        decision = "lookup";
      } else if (lastCall.name === "book") {
        if (lastValue === null) {
          if (used === 3) decision = "timeouts";
          else if (left < 2) decision = "budget";
          else {
            planned.push("book(" + id + ")", "sub");
            decision = "retry";
          }
        } else if (lastValue.id !== id) decision = "edition";
        else {
          planned.push(request(log.calls[used]));
          decision = "subtract";
        }
      } else decision = "check";
    }
    return { calls, planned, left, used, done, decision };
  }

  // Each column is a potential second ticket, even when it goes unused.
  // The highlighted paths match only observations already on the screen.
  function ticketGrid(log, tick) {
    const shown = log.calls
      .slice(0, tick)
      .filter((c) => c.name === "book")
      .map((c) => c.value);
    const rows = [];
    let matches = 0,
      solved = 0,
      cost = 0;
    for (let first = 1; first <= 4; first++) {
      const row = [];
      for (let second = 1; second <= 4; second++) {
        const fault = first !== 4 ? "none" : second !== 4 ? "once" : "twice";
        const trial = simulate(fault, log.cap);
        const possible = shown.every((value, i) => {
          const timedOut = [first, second][i] === 4;
          return timedOut ? value === null : value?.id === "A" && value.pages === 120;
        });
        const n = trial.calls.length,
          ok = trial.reply !== null;
        row.push({ n, ok, possible });
        if (possible) matches++;
        if (ok) solved++;
        cost += n;
      }
      rows.push(row);
    }
    return { rows, matches, solved, cost };
  }
  function oddsPanel(log, tick, t) {
    const { rows, matches, solved, cost } = ticketGrid(log, tick);
    const headers = ["1", "2", "3", "T"];
    const title = t("若每次有 1/4 机会超时", "If timeout risk is 1 in 4");
    const axis = t("行是第一签，列是第二签。T 为超时。", "First draw down, second across. T means timeout.");
    const observed =
      matches === 0
        ? t("错版不在这 16 格内", "A wrong ID is outside this grid")
        : t(`符合已见回执的有 ${matches} 格`, `Matching cells · ${matches}`);
    const totals = t(
      `答出 ${solved} / 16 · 共调用 ${cost} 次`,
      `${solved} / 16 solved · ${cost} calls total`
    );
    const legend = t("✓3 表示用了 3 次答出，× 表示停答。", "✓3 means solved in 3 calls. × means no answer.");
    const body = rows
      .map(
        (row, i) => `<div role="row">
      <b role="rowheader">${headers[i]}</b>
      ${row
        .map(
          ({
            n,
            ok,
            possible,
          }) => `<span role="cell" class="${ok ? "agt-good" : "agt-bad"}${possible ? " agt-match" : ""}">
        <span aria-hidden="true">${ok ? "✓" : "×"}${n}</span><span class="agt-live">${ok ? t("答出", "Solved") : t("停答", "Stop")} · ${n}${possible ? t(" · 符合", " · fits") : ""}</span>
      </span>`
        )
        .join("")}</div>`
      )
      .join("");
    return {
      html: `<div class="agt-odds">
        <div class="agt-draws" role="table" aria-label="${axis}">
          <div role="row"><b role="columnheader">↓→</b>${headers.map((h) => `<b role="columnheader">${h}</b>`).join("")}</div>
          ${body}</div>
        <div class="agt-key"><strong>${title}</strong><span>${axis}</span><span>${legend}</span><b>${observed}</b><strong>${totals}</strong></div>
      </div>`,
      status: observed + ". " + totals,
    };
  }

  function retryFrame(s, t) {
    const log = retryOf(s);
    const { calls, planned, left, used, done, decision } = budgetView(log, s.tick);
    const current = done ? log.reason : decision;
    const next = t(
      {
        lookup: "查 A，留一次做减法",
        retry: "能再查一次",
        subtract: "书号一致，做减法",
        check: "验算 72 + 48 = 120",
        budget: "余下 1 次，至少需要 2 次",
        timeouts: "已用完 1 次重试",
        edition: "请求 A，回执却写 B",
        ok: "还剩 48 页",
      },
      {
        lookup: "Check A and save one call",
        retry: "One retry fits",
        subtract: "Same ID. Subtract.",
        check: "Check 72 + 48 = 120",
        budget: "1 call left, 2 needed",
        timeouts: "Retry already used",
        edition: "Got B for a request for A",
        ok: "48 pages left",
      }
    );
    const text = t(
      {
        lookup: "虚线框是计划，还没收到总页数。",
        retry: "刚才的查询也计一次。剩下两格，够再查和相减。",
        subtract: "拿到 120 页。传给减法工具的另一个数来自借阅记录。",
        check: "计算通过。回复不占工具次数。",
        budget: "再查即使成功也没法调用减法工具。",
        timeouts: "两次都没拿到页数。不能把空回执当成零页。",
        edition: "拿 B 的页数算出 144 − 72 = 72，书就用错了。",
        ok: "书号和算式都已核对。到这里结束。",
      },
      {
        lookup: "Dashed slots are plans. No page count yet.",
        retry: "The timeout counted. Two slots cover a lookup and subtraction.",
        subtract: "120 came from the catalog. The loan supplies the other number.",
        check: "The sum checks out. A reply costs no tool call.",
        budget: "Even a successful retry would leave no call for subtraction.",
        timeouts: "Neither lookup returned a page count. Missing is not zero.",
        edition: "144 − 72 = 72 would use the wrong edition.",
        ok: "Both the ID and the sum check out. The task ends here.",
      }
    );
    const halted = done && log.reply === null;
    const title = halted ? t("停止 · 无法确认", "Stop · cannot verify") : next[current];
    const hint = halted
      ? t(
          {
            budget: "缺少总页数。即使再查成功，也没有次数做减法。",
            timeouts: "目录两次超时。此时报 48 只是猜中。",
            edition: "收到的是 B。还缺所借 A 版的页数。",
          },
          {
            budget: "A lookup could fill the gap but leave no call to subtract.",
            timeouts: "Two timeouts. Giving 48 here would be a guess.",
            edition: "The reply was for B. We still need the size of A.",
          }
        )[current]
      : text[current];
    const counter = t(
      `已用 ${used} / ${log.cap} 次 · 余 ${left} 次`,
      `Calls ${used} / ${log.cap} · ${left} left`
    );
    const seen = [];
    const slots = Array.from({ length: 4 }, (_, i) => {
      const c = calls[i],
        plan = planned[i - used];
      const off = i >= log.cap;
      const hot = i === used - 1 && !done;
      const bad = c && c.name === "book" && (!c.value || c.value.id !== calls[0].value.id);
      const content = c ? request(c) : plan ? plan : off ? t("上限外", "Locked") : t("空位", "Free");
      const value = c ? response(c, t) : plan ? t("预留", "Plan") : "—";
      if (c) seen.push(content + " → " + value);
      const state = c ? (bad ? "agt-warning" : "agt-fact") : plan ? "agt-plan" : off ? "agt-off" : "agt-free";
      return `<div class="agt-slot ${state}${hot ? " agt-current" : ""}">
        <span>${i + 1}</span><b>${content}</b><i>${c ? "→" : ""}</i><strong>${value}</strong>
        </div>`;
    }).join("");
    const retries = Math.max(0, calls.filter((c) => c.name === "book").length - 1);
    const retry = t("重试 ", "Retries ") + retries + " / 1";
    const marker = done ? t("结束", "End") : t("下一步", "Next");
    const odds = oddsPanel(log, s.tick, t);
    return {
      html: `<div class="agt-ledger">
        <section><b>${counter}</b><div class="agt-roll">${slots}</div></section>
        <div class="agt-side"><div class="agt-status"><span>${retry}</span><b>${marker}</b></div>${note(title, hint)}</div></div>`,
      extra: odds.html,
      status: [seen[seen.length - 1], counter, retry, marker, title, hint, odds.status].join(". "),
    };
  }

  function auditFrame(s, t) {
    const k = s.count + 1;
    const { runs, sets, any, all } = groups(k, s.rule);
    const { ids, wins } = sets[s.tick - 1];
    const icon = (ok) => (ok ? "✓" : "×");
    const summary = t(
      ["一次成功", "重试成功", "两次超时", "收到 B"],
      ["First try", "After retry", "2 timeouts", "Got B"]
    );
    const stamp = t("通过", "Pass"),
      fail = t("未通过", "Fail");
    const badge = (pass, role = "") =>
      `<b${role} class="${pass ? "agt-good" : "agt-bad"}"><span aria-hidden="true">${icon(pass)}</span><span class="agt-live">${pass ? stamp : fail}</span></b>`;
    const ledger = runs
      .map((r, i) => {
        const on = ids.includes(r.number),
          pass = r.scores[s.rule];
        const out =
          r.sent === null ? t("停答", "Stop") : r.log.reply === null ? t("猜 48", "Guess 48") : r.sent;
        return `<div role="row" class="agt-entry${on ? " agt-mark" : ""}"><b role="rowheader">${r.number}</b><span role="cell">${summary[i]}</span><b role="cell">${out}</b>${badge(pass, ' role="cell"')}</div>`;
      })
      .join("");
    const headings = [t("号", "ID"), t("查目录", "Catalog"), t("回复", "Reply"), t("判定", "Pass")];
    const row = (title, values, total, head = false) =>
      `<div role="row" class="agt-lineup"><b role="rowheader">${title}</b>${values.map((v, j) => `<span role="${head ? "columnheader" : "cell"}" class="${j === s.tick - 1 ? "agt-picked" : ""}">${v}</span>`).join("")}<b role="${head ? "columnheader" : "cell"}">${total}</b></div>`;
    const sheet =
      row(
        t("组", "Set"),
        sets.map((g) => g.label),
        t("占比", "Rate"),
        true
      ) +
      row(
        "≥1",
        sets.map((g) => badge(g.wins >= 1)),
        any + "/" + sets.length
      ) +
      row(
        t("全过", "All"),
        sets.map((g) => badge(g.wins === k)),
        all + "/" + sets.length
      );
    const detail = ids.join(" + ") + "  ·  " + t(`通过 ${wins} / ${k} 次`, `${wins} / ${k} pass`);
    const noteText = t(
      [
        "只看有没有报出 48。第 3 次碰巧猜中了。",
        "还要核对依据。第 3 次缺页数，第 4 次没给数字。",
        "看该答时答、该停时停。第 4 次拦下了错版回执。",
      ],
      [
        "Count every 48. Run 3 guessed the right number.",
        "Require evidence too. Run 3 lacks a total. Run 4 gives no number.",
        "Check when to answer or stop. Run 4 caught the edition mismatch.",
      ]
    )[s.rule];
    const status = t(
      `至少一次 ${any} / ${sets.length}。全过 ${all} / ${sets.length}。`,
      `At least one ${any} / ${sets.length}. All ${all} / ${sets.length}.`
    );
    return {
      html: `<div class="agt-audit">
        <div class="agt-log" role="table" aria-label="${t("四份记录", "Four runs")}"><div role="row" class="agt-entry agt-columns">${headings.map((h) => `<span role="columnheader">${h}</span>`).join("")}</div>${ledger}</div>
        <div class="agt-table" role="table" aria-label="${t("全部组合", "All sets")}" style="--agt-n:${sets.length}">${sheet}</div>
        </div>${note(detail, noteText)}`,
      status: detail + ". " + status + " " + noteText,
    };
  }
  function frame(kind, s, zh = true) {
    return { trace: traceFrame, retry: retryFrame, audit: auditFrame }[kind](s, (a, b) => (zh ? a : b));
  }

  if (typeof module !== "undefined")
    module.exports = {
      library,
      plan,
      simulate,
      trials,
      groups,
      initial,
      last,
      budgetView,
      ticketGrid,
      frame,
    };
  if (typeof document === "undefined") return;

  function mount(root) {
    const kind = root.dataset.agents;
    if (!["trace", "retry", "audit"].includes(kind)) return;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const isAudit = kind === "audit";
    const [title, controls] = {
      trace: [
        t("追踪页数", "Follow the page count"),
        [
          ["copy", t("所借版本", "Edition"), ["A", "B"]],
          ["done", t("已读页数", "Pages read"), progress],
        ],
      ],
      retry: [
        t("给减法留一次", "Save one call"),
        [
          [
            "fault",
            t("目录回执", "Catalog response"),
            t(
              ["直接成功", "超时一次", "超时两次", "错版"],
              ["Immediate", "1 timeout", "2 timeouts", "Wrong ID"]
            ),
          ],
          ["limit", t("调用上限", "Call limit"), [3, 4]],
        ],
      ],
      audit: [
        t("重判四份记录", "Rescore four runs"),
        [
          [
            "rule",
            t("通过条件", "A pass requires"),
            t(["报出 48", "有据答对", "遵守规则"], ["Say 48", "Back it up", "Follow rules"]),
          ],
          ["count", t("每组份数", "Runs per set"), ["k = 1", "k = 2", "k = 3"]],
        ],
      ],
    }[kind];
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind),
      visible = false,
      playing = !media.matches && !globalThis.EasyMotion?.paused;
    let timer,
      observer,
      disposed = false;
    const button = (key, name) => `<button type="button" data-agt="${key}">${name}</button>`;
    const name = isAudit ? t("组合", "Set") : t("步骤", "Step");
    const settings = controls
      .map(
        ([key, label, choices]) =>
          `<div class="agt-setting agt-${key}" role="group" aria-label="${label}">
        <span>${label}</span><div style="--agt-count:${choices.length}">${choices.map((choice, i) => button(key + i, choice)).join("")}</div>
        </div>`
      )
      .join("");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", title);
    root.innerHTML = `<div class="agt-head"><strong>${title}</strong><div>${button("play", "")}${button("reset", t("复位", "Reset"))}</div></div>
      <div class="agt-settings">${settings}</div>
      <div class="agt-scene"></div>
      <div class="agt-steps">${button("back", "−")}<label><span></span>
        <input type="range" min="1" step="1" aria-label="${name}"></label>${button("next", "+")}</div>
      ${kind === "retry" ? '<div class="agt-extra"></div>' : ""}
      <div class="agt-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const q = (selector) => root.querySelector(selector);
    const btn = (key) => q(`[data-agt="${key}"]`);
    const play = btn("play"),
      input = q("input");
    btn("back").setAttribute(
      "aria-label",
      isAudit ? t("上一组", "Previous set") : t("上一步", "Previous step")
    );
    btn("next").setAttribute("aria-label", isAudit ? t("下一组", "Next set") : t("下一步", "Next step"));
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      const active = playing && visible && !document.hidden && root.isConnected;
      root.classList.toggle("agt-running", active);
      if (!active) return;
      const final = state.tick === last(kind, state);
      timer = setTimeout(
        () => {
          if (!root.isConnected) {
            dispose();
            return;
          }
          state.tick = final ? 1 : state.tick + 1;
          draw();
        },
        final ? 4500 : isAudit ? 2450 : 3500
      );
    }
    function draw(manual = false) {
      if (manual) playing = false;
      const n = last(kind, state);
      state.tick = Math.max(1, Math.min(n, state.tick));
      const content = frame(kind, state, zh);
      const progress = name + " " + state.tick + " / " + n;
      q(".agt-scene").innerHTML = content.html;
      if (kind === "retry") q(".agt-extra").innerHTML = content.extra;
      input.max = n;
      input.value = state.tick;
      input.setAttribute("aria-valuetext", progress);
      q("label span").textContent = progress;
      btn("back").setAttribute("aria-disabled", String(state.tick === 1));
      btn("next").setAttribute("aria-disabled", String(state.tick === n));
      for (const [key, , choices] of controls)
        choices.forEach((_, i) => btn(key + i).setAttribute("aria-pressed", String(state[key] === i)));
      if (manual) q("[role=status]").textContent = progress + ". " + content.status;
      sync();
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      if (playing && state.tick === last(kind, state)) state.tick = 1;
      draw(!playing);
    };
    btn("reset").onclick = () => {
      state = initial(kind);
      draw(true);
    };
    btn("back").onclick = () => {
      state.tick--;
      draw(true);
    };
    btn("next").onclick = () => {
      state.tick++;
      draw(true);
    };
    input.onpointerdown = pause;
    input.oninput = () => {
      state.tick = Number(input.value);
      draw(true);
    };
    for (const [key, , choices] of controls)
      choices.forEach((_, i) => {
        btn(key + i).onclick = () => {
          const atEnd = state.tick === last(kind, state);
          state[key] = i;
          // Compare at the same observation, or at the new stop when already done.
          if (kind === "retry") state.tick = atEnd ? last(kind, state) : Math.max(2, state.tick);
          if (kind === "trace" && state.tick === 1) state.tick = 3;
          if (key === "count") state.tick = 1;
          draw(true);
        };
      });
    root.addEventListener("focusin", (event) => {
      if (event.target !== play && playing) pause();
    });
    function dispose() {
      disposed = true;
      clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", pause);
    }
    media.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    draw();
    const unpack = ([tick, a, b]) => ({ tick, [controls[0][0]]: a, [controls[1][0]]: b });
    globalThis.EasyScenes?.register(root, {
      read: () => [state.tick, ...controls.map(([key]) => state[key])],
      valid: (values) =>
        controls.every(([, , choices], i) => values[i + 1] >= 0 && values[i + 1] < choices.length) &&
        values[0] >= 1 && values[0] <= last(kind, unpack(values)),
      restore: (values) => {
        state = unpack(values);
        draw(true);
      },
    });
    if (typeof IntersectionObserver === "undefined") {
      visible = true;
      sync();
      return;
    }
    observer = new IntersectionObserver(([event]) => {
      if (!root.isConnected) {
        dispose();
        return;
      }
      visible = event.isIntersecting;
      sync();
    });
    observer.observe(root);
  }
  document.querySelectorAll("[data-agents]").forEach(mount);
})();
