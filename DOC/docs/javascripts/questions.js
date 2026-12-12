// Each question is self-contained. No answers or inputs leave the page.
(() => {
  "use strict";
  const zh = document.documentElement.lang.startsWith("zh");
  const t = (cn,en) => zh ? cn : en;
  document.querySelectorAll(".ai-quiz").forEach((quiz, n) => {
    const output = quiz.querySelector("output");
    const choices = quiz.querySelectorAll("button[data-why]");
    const tip = quiz.querySelector(".quiz-tip");
    const key = quiz.querySelector(".quiz-key");
    if (!output || !choices.length || !tip || !key) return;
    output.id ||= "feedback-" + (n + 1);
    const actions = document.createElement("span");
    actions.className = "quiz-actions";
    const hint = document.createElement("button");
    const clear = document.createElement("button");
    hint.type = clear.type = "button";
    hint.className = "quiz-hint";
    clear.className = "quiz-retry";
    hint.setAttribute("aria-controls",tip.id);
    clear.setAttribute("aria-controls",output.id);
    clear.textContent = t("重新作答","Try from scratch");
    clear.hidden=true;
    function cue(open) {
      hint.setAttribute("aria-expanded",String(open));
      hint.textContent = open ? t("收起提示","Hide hint") : t("给我一步提示","Give me a hint");
      tip.hidden=!open;
    }
    function reset() {
      choices.forEach(choice=>choice.setAttribute("aria-pressed","false"));
      output.textContent="";
      output.classList.remove("correct");
      cue(false);
      clear.hidden=true;
      choices[0].focus({preventScroll:true});
      if (choices[0].getBoundingClientRect().top < 70) quiz.scrollIntoView({block:"start"});
    }
    cue(false);
    actions.append(hint,clear);
    tip.before(actions);
    hint.addEventListener("click",()=>cue(tip.hidden));
    clear.addEventListener("click",reset);
    for (const choice of choices) {
      choice.setAttribute("aria-controls", output.id);
      choice.setAttribute("aria-pressed", "false");
      choice.addEventListener("click", () => {
        choices.forEach(item => item.setAttribute("aria-pressed", String(item === choice)));
        const correct = choice.dataset.correct === "true";
        const verdict = correct ? t("答对了。","Correct. ") : t("再想一想。","Try again. ");
        output.textContent = verdict + choice.dataset.why;
        output.classList.toggle("correct", correct);
        clear.hidden=false;
      });
    }
    quiz.classList.add("quiz-active");
    if (Array.from(choices).some(node=>node.textContent.length>(zh?14:29))) {
      quiz.classList.add("quiz-long");
    }
  });
})();
