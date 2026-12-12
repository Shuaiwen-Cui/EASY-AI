// Knowledge checks work independently of the type of diagram on the page.
(() => {
  const zh = document.documentElement.lang.startsWith("zh");
  document.querySelectorAll(".ai-quiz").forEach((quiz, n) => {
    const output = quiz.querySelector("output");
    const choices = quiz.querySelectorAll("button");
    if (!output) return;
    output.id ||= "feedback-" + (n + 1);
    for (const choice of choices) {
      choice.setAttribute("aria-controls", output.id);
      choice.setAttribute("aria-pressed", "false");
      choice.addEventListener("click", () => {
        choices.forEach(item => item.setAttribute("aria-pressed", String(item === choice)));
        const correct = choice.dataset.correct === "true";
        const verdict = correct ? (zh ? "答对了。" : "Correct. ") : (zh ? "再想一想。" : "Try again. ");
        output.textContent = verdict + choice.dataset.why;
        output.classList.toggle("correct", correct);
      });
    }
  });
})();
