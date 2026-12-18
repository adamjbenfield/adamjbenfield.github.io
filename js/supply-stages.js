// Teaching traces for successive builds. These are not samples from the bench.
(() => {
  const panel = document.querySelector(".supply-walkthrough");
  if (!panel) return;
  const stages = [
    {
      name: "AC input", title: "The voltage changes direction",
      description: "The transformer supplies 12 V RMS. The sine wave reaches about 17 V either side of zero and repeats every 20 ms.",
      min: -20, max: 20, step: 10
    },
    {
      name: "Diode bridge", title: "Both half-cycles drive the load",
      description: "Two diodes conduct on each half-cycle. With the 1 kΩ load alone, the voltage falls to zero between peaks. The peaks are now 10 ms apart.",
      min: 0, max: 20, step: 5
    },
    {
      name: "100 µF filter", title: "The capacitor supplies the load between peaks",
      description: "With the 1 kΩ load and no regulator, the capacitor charges near each peak and discharges through the resistor. The expanded scale shows the voltage drop between peaks.",
      min: 13, max: 17, step: 1
    },
    {
      name: "Zener output", title: "The Zener limits the voltage variation",
      description: "The 180 Ω resistor feeds the load and Zener. The flat trace shows an ideal 12 V output. On the bench I measured 11.51 V DC with 36.6 mV peak-to-peak ripple.",
      min: 10, max: 14, step: 1
    }
  ];
  panel.innerHTML = `
    <div class="supply-head"><h3>Follow the waveform</h3><span>Illustrative traces</span></div>
    <div class="supply-controls" role="group" aria-label="Select a circuit stage">
      ${stages.map((s, i) => `<button type="button"><span>0${i+1}</span> ${s.name}</button>`).join("")}
    </div>
    <div class="supply-detail">
      <svg role="img" viewBox="0 0 400 200"></svg>
      <div aria-live="polite"><h4></h4><p></p></div>
    </div>
    <small>Each step adds components to the circuit. The voltage scale changes between steps. See the LTspice and oscilloscope captures below for the actual results.</small>`;

  const buttons = [...panel.querySelectorAll("button")];
  const graph = panel.querySelector("svg");
  // Approximate two conducting diodes with a constant 1.4 V total drop.
  // Pre-charge over two cycles before plotting the filter-only RC response.
  function draw(index) {
    const s = stages[index];
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    panel.querySelector("h4").textContent = s.title;
    panel.querySelector("p").textContent = s.description;
    graph.setAttribute("aria-label", s.name + ", illustrative voltage from 0 to 40 milliseconds. " + s.title);
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const x = 44 + 84 * i, y = 16 + 37 * i;
      grid += `<path d="M${x} 16v148 M44 ${y}h336" />
        <text x="${x}" y="184" text-anchor="middle">${i * 10}${i === 4 ? " ms" : ""}</text>
        <text x="37" y="${y+4}" text-anchor="end">${s.max-i*s.step} V</text>`;
    }
    let path = "", capacitor = 0;
    for (let i = -800; i <= 800; i++) {
      const ac = 12 * Math.SQRT2 * Math.sin(Math.PI * i / 200);
      const bridge = Math.max(0, Math.abs(ac) - 1.4);
      capacitor = Math.max(bridge, capacitor * Math.exp(-0.05 / 100));
      if (i < 0) continue;
      // Idealised regulated level, without inventing a measured ripple shape.
      const voltage = [ac, bridge, capacitor, 12][index];
      const y = 16 + 148 * (s.max - voltage) / (s.max - s.min);
      path += (i ? "L" : "M") + (44 + 0.42 * i).toFixed(2) + " " + y.toFixed(2);
    }
    graph.innerHTML = `<g stroke="#293746">${grid}</g>
      <path d="${path}" stroke="#8abaff" stroke-width="2.3" fill="none"/>`;
  }
  buttons.forEach((button, i) => button.onclick = () => draw(i));
  draw(0);
  panel.hidden = false;
})();
