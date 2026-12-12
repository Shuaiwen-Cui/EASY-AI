// Load the renderer only on pages with formulas.
if (document.querySelector(".arithmatex")) {
  window.MathJax = {
    options: { ignoreHtmlClass: ".*", processHtmlClass: "arithmatex" }
  };
  const script = document.createElement("script");
  script.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js";
  script.async = true;
  document.head.appendChild(script);
}
