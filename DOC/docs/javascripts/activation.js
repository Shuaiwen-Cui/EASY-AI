// Single-point comparison. The shared player drives all four plots.
function activationValue(value, number) {
  if (value === 0) return "0";
  // Preserve the sign and at least three significant digits near a stationary point.
  const places = Math.max(4, 2 - Math.floor(Math.log10(Math.abs(value))));
  return places <= 6 ? number(value, places) : value.toExponential(2).replaceAll("-", "−");
}
if (typeof module !== "undefined") module.exports = { activationValue };

function activationPlots(root, tr, number) {
  const words = {
    output: tr("输出", "Output"),
    slope: tr("斜率", "Slope"),
    gradient: tr("传回输入的梯度", "Input gradient"),
    undefined: tr("不可导", "undefined"),
  };
  function graph(panel, [name, f, derivative], words) {
    panel.innerHTML =
      '<div class="numbers"><strong>' +
      name +
      "</strong>" +
      '<div class="values"><span>' +
      words.output +
      " <b></b></span>" +
      "<span>" +
      words.slope +
      ' <b></b></span></div></div><svg role="img"></svg>';
    const backLabel = document.createElement("div");
    backLabel.className = "back-label";
    backLabel.innerHTML = words.gradient + "　<b></b>";
    panel.append(backLabel);
    const back = backLabel.querySelector("b");
    const svg = panel.querySelector("svg");
    const [output, slope] = panel.querySelectorAll("b");
    let transform;
    const render = (width) => {
      const height = width < 200 ? 126 : 154;
      const X = (x) => 22 + ((width - 40) * (x + 4)) / 8;
      const Y = (y) => 9 + ((height - 31) * (4.25 - y)) / 5.5;
      svg.setAttribute("viewBox", [0, 0, width, height].join(" "));
      const lines = [];
      function axis(x1, y1, x2, y2, tick, tx, ty, anchor) {
        const color = tick === 0 ? "var(--md-default-fg-color--lighter)" : "var(--a-grid)";
        lines.push(
          '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '"/>',
          '<text x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '">' + number(tick, 0) + "</text>"
        );
      }
      for (const t of [-1, 0, 1, 2, 4]) axis(X(-4), Y(t), X(4), Y(t), t, 17, Y(t) + 4, "end");
      for (const t of width < 200 ? [-4, 0, 4] : [-4, -2, 0, 2, 4])
        axis(X(t), 9, X(t), height - 22, t, X(t), height - 6, "middle");
      const points = Array.from({ length: 201 }, (_, i) => {
        const t = (i - 100) / 25;
        return X(t) + "," + Y(f(t));
      });
      svg.innerHTML =
        lines.join("") +
        '<polyline points="' +
        points.join(" ") +
        '" fill="none" stroke="var(--a-line)" stroke-width="2.6"/>' +
        '<line class="cursor" stroke="currentColor" opacity=".5" stroke-dasharray="2 3"/>' +
        '<line class="tangent" stroke="var(--a-tan)" stroke-width="2.4" stroke-dasharray="5 3"/>' +
        '<circle r="4.8" fill="var(--a-line)" stroke="var(--md-default-bg-color)" stroke-width="1.6"/>';
      const cursor = svg.querySelector(".cursor"),
        tangent = svg.querySelector(".tangent"),
        dot = svg.querySelector("circle");
      const line = (el, a, b, c, d) => {
        el.setAttribute("x1", X(a));
        el.setAttribute("y1", Y(b));
        el.setAttribute("x2", X(c));
        el.setAttribute("y2", Y(d));
      };
      transform = (x, y, m) => {
        dot.setAttribute("cx", X(x));
        dot.setAttribute("cy", Y(y));
        line(cursor, x, -1.25, x, y);
        tangent.style.display = m === null ? "none" : "";
        if (m === null) return;
        const a = Math.max(-4, x - 0.92),
          b = Math.min(4, x + 0.92);
        line(tangent, a, y + m * (a - x), b, y + m * (b - x));
      };
    };
    return {
      resize() {
        if (svg.clientWidth) render(svg.clientWidth);
      },
      update(x, upstream) {
        const y = f(x),
          m = derivative(x);
        output.textContent = activationValue(y, number);
        slope.textContent = m === null ? words.undefined : activationValue(m, number);
        back.textContent = m === null ? "—" : activationValue(m * upstream, number);
        svg.setAttribute(
          "aria-label",
          [
            name,
            "x=" + x,
            words.output + " " + output.textContent,
            words.slope + " " + slope.textContent,
            words.gradient + " " + back.textContent,
          ].join(", ")
        );
        if (transform) transform(x, y, m);
      },
    };
  }

  const plots = EasyAI.activations.map((spec) => {
    const panel = document.createElement("div");
    panel.className = "panel";
    root.append(panel);
    return graph(panel, spec, words);
  });
  return {
    resize: () => plots.forEach((plot) => plot.resize()),
    draw: (x, g) => plots.forEach((plot) => plot.update(x, g)),
  };
}
