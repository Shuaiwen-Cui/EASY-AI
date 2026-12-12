// Page-scoped MathJax. The self-hosted SVG bundle includes the TeX font paths.
window.MathJax = {
  options: { ignoreHtmlClass: ".*", processHtmlClass: "arithmatex" },
  svg: { fontCache: "local" },
  startup: {
    pageReady() {
      return MathJax.startup.defaultPageReady().then(() => {
        // SVG glyphs can overhang the path box. Only a genuinely wide equation
        // needs a scroll container, even if the browser reports extra ink.
        const observer = new ResizeObserver(entries => {
          for (const {target, contentRect} of entries) {
            const formula = target.querySelector("mjx-container > svg");
            if (!formula) continue;
            const wide = formula.getBoundingClientRect().width > contentRect.width + 1;
            target.toggleAttribute("data-scroll", wide);
            if (wide) target.setAttribute("tabindex", "0");
            else target.removeAttribute("tabindex");
          }
        });
        document.querySelectorAll("article .arithmatex").forEach(n => observer.observe(n));
      });
    }
  },
};
