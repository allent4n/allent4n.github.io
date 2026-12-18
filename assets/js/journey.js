/* Journey: step through the four models of the PhD arc. Each step redraws an
   architecture sketch and lights up the inputs it reads and outputs it writes. */
(function () {
  "use strict";
  var ZT = window.ZT, SITE = window.SITE;
  var stepsEl = document.getElementById("journeySteps");
  var diagram = document.getElementById("journeyDiagram");
  var detailEl = document.getElementById("journeyDetail");
  if (!ZT || !SITE || !stepsEl || !diagram || !detailEl) return;
  var S = ZT.svg, el = ZT.el;
  var steps = SITE.journey || [];
  var pubs = {};
  (SITE.publications || []).forEach(function (p) { pubs[p.id] = p; });
  var cur = 0;

  var IN = [
    { id: "text", label: "Text", y: 70, col: "var(--m-text)" },
    { id: "image", label: "Figures", y: 140, col: "var(--m-image)" },
    { id: "video", label: "Video", y: 210, col: "var(--m-video)" },
    { id: "audio", label: "Audio", y: 280, col: "var(--m-audio)" }
  ];
  var OUT = [
    { id: "summary", l1: "Text", l2: "summary", y: 100 },
    { id: "ga", l1: "Graphical", l2: "abstract", y: 180 },
    { id: "faceted", l1: "Faceted", l2: "abstract", y: 260 }
  ];
  var FACET = [0.9, 0.62, 0.4, 0.24];

  function curve(x1, y1, x2, y2) {
    var dx = (x2 - x1) * 0.5;
    return "M" + x1 + " " + y1 + " C" + (x1 + dx) + " " + y1 + " " + (x2 - dx) + " " + y2 + " " + x2 + " " + y2;
  }
  function box(x, y, w, h, opts) {
    opts = opts || {};
    return S("rect", { x: x, y: y, width: w, height: h, rx: opts.rx || 8, fill: opts.fill || "var(--surface)", "fill-opacity": opts.fo == null ? 1 : opts.fo, stroke: opts.stroke || "var(--line-2)", "stroke-width": opts.sw || 1.3 });
  }
  function label(x, y, lines, opts) {
    opts = opts || {};
    lines = Array.isArray(lines) ? lines : [lines];
    var t = S("text", { x: x, y: y - (lines.length - 1) * 7, "text-anchor": opts.anchor || "middle", "dominant-baseline": "middle", fill: opts.fill || "var(--ink)", "font-size": opts.size || 12, "font-weight": opts.weight || 600, "font-family": opts.mono ? "JetBrains Mono, monospace" : (opts.serif ? "Fraunces, Georgia, serif" : "Inter, system-ui, sans-serif"), "letter-spacing": opts.mono ? ".04em" : null });
    lines.forEach(function (ln, i) { t.appendChild(S("tspan", { x: x, dy: i === 0 ? 0 : 14 }, ln)); });
    return t;
  }
  function tag(x, y, text) { return label(x, y, text, { anchor: "start", mono: true, size: 9.5, fill: "var(--muted)", weight: 600 }); }
  function edge(d, cls, color) { return S("path", { d: d, class: "jd-edge " + (cls || ""), stroke: color || "var(--ink-2)", "stroke-opacity": cls === "flow" ? 0.85 : 0.4 }); }
  function snow(x, y) {
    var g = S("g", { stroke: "var(--ink-2)", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0.7 });
    for (var a = 0; a < 3; a++) {
      var ang = a * Math.PI / 3, dx = Math.cos(ang) * 4.5, dy = Math.sin(ang) * 4.5;
      g.appendChild(S("line", { x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy }));
    }
    return g;
  }
  function inEdge(id, x2, y2) {
    var src = IN.filter(function (i) { return i.id === id; })[0];
    return edge(curve(112, src.y, x2, y2), "flow", src.col);
  }
  function outEdge(x1, y1, id) {
    var dst = OUT.filter(function (o) { return o.id === id; })[0];
    return edge(curve(x1, y1, 528, dst.y), "flow", "var(--ink-2)");
  }

  /* ---------- motifs ---------- */
  var MOTIF = {
    multitask: function (g) {
      g.appendChild(inEdge("text", 190, 109));
      g.appendChild(inEdge("image", 190, 247));
      g.appendChild(edge(curve(286, 109, 304, 170)));
      g.appendChild(edge(curve(286, 247, 304, 194)));
      g.appendChild(edge(curve(376, 172, 392, 124)));
      g.appendChild(edge(curve(376, 192, 392, 238)));
      g.appendChild(box(190, 92, 96, 34, { fill: "var(--m-text)", fo: 0.16, stroke: "var(--m-text)" }));
      g.appendChild(label(238, 109, "Text encoder", { size: 11.5 }));
      g.appendChild(box(190, 230, 96, 34, { fill: "var(--m-image)", fo: 0.18, stroke: "var(--m-image)" }));
      g.appendChild(label(238, 247, "Image encoder", { size: 11.5 }));
      g.appendChild(box(304, 146, 72, 72, { stroke: "var(--ink-2)" }));
      g.appendChild(label(340, 182, ["Cross-", "modal", "attention"], { size: 11 }));
      g.appendChild(box(392, 104, 70, 40, { fill: "var(--accent)", fo: 0.1, stroke: "var(--accent)" }));
      g.appendChild(label(427, 124, ["Summary", "head"], { size: 11 }));
      g.appendChild(box(392, 218, 70, 40, { fill: "var(--accent)", fo: 0.1, stroke: "var(--accent)" }));
      g.appendChild(label(427, 238, ["Image", "selector"], { size: 11 }));
      g.appendChild(tag(304, 236, "MULTI-TASK"));
      g.appendChild(outEdge(462, 124, "summary"));
      g.appendChild(outEdge(462, 238, "ga"));
    },
    hierarchical: function (g) {
      var pairs = [{ m: "image", l: "× Figures", y: 96 }, { m: "video", l: "× Video", y: 160 }, { m: "audio", l: "× Audio", y: 224 }];
      pairs.forEach(function (p) {
        g.appendChild(inEdge("text", 190, p.y + 14));
        g.appendChild(inEdge(p.m, 190, p.y + 26));
      });
      pairs.forEach(function (p, i) { g.appendChild(edge(curve(294, p.y + 20, 322, 160 + i * 20))); });
      g.appendChild(edge(curve(392, 180, 404, 180)));
      g.appendChild(tag(190, 82, "LAYER 1 · PAIRWISE"));
      g.appendChild(tag(318, 126, "LAYER 2"));
      pairs.forEach(function (p) {
        g.appendChild(box(190, p.y, 104, 40));
        g.appendChild(S("rect", { x: 200, y: p.y + 15, width: 10, height: 10, rx: 3, fill: "var(--m-text)" }));
        g.appendChild(S("rect", { x: 213, y: p.y + 15, width: 10, height: 10, rx: 3, fill: "var(--m-" + p.m + ")" }));
        g.appendChild(label(230, p.y + 20, p.l, { anchor: "start", size: 11.5 }));
      });
      g.appendChild(box(322, 136, 70, 88, { stroke: "var(--ink-2)" }));
      g.appendChild(label(357, 180, ["Cross-", "modal", "fusion"], { size: 11 }));
      g.appendChild(box(404, 160, 58, 40, { fill: "var(--accent)", fo: 0.1, stroke: "var(--accent)" }));
      g.appendChild(label(433, 180, "Decoder", { size: 11 }));
      g.appendChild(outEdge(462, 180, "summary"));
    },
    bridgenet: function (g) {
      var mods = ["text", "image", "video", "audio"], names = ["Text", "Figures", "Video", "Audio"];
      mods.forEach(function (m, i) {
        var y = 92 + i * 48;
        g.appendChild(inEdge(m, 190, y + 15));
        g.appendChild(edge(curve(274, y + 15, 292, 110 + i * 48)));
      });
      g.appendChild(edge(curve(336, 184, 356, 184)));
      g.appendChild(tag(190, 80, "FROZEN"));
      mods.forEach(function (m, i) {
        var y = 92 + i * 48;
        g.appendChild(box(190, y, 84, 30, { fill: "var(--m-" + m + ")", fo: 0.16, stroke: "var(--m-" + m + ")" }));
        g.appendChild(label(200, y + 15, names[i], { anchor: "start", size: 11.5 }));
        g.appendChild(snow(262, y + 15));
      });
      g.appendChild(box(292, 86, 44, 196, { rx: 10 }));
      g.appendChild(label(314, 76, "BridgeNet", { size: 10, mono: true, fill: "var(--muted)" }));
      var pref = ["text", "text", "image", "image", "video", "video", "audio", "audio"];
      pref.forEach(function (m, k) { g.appendChild(S("rect", { x: 307, y: 96 + k * 22.5, width: 14, height: 14, rx: 3, fill: "var(--m-" + m + ")" })); });
      g.appendChild(tag(286, 298, "8 QUERIES"));
      g.appendChild(box(356, 132, 106, 104, { rx: 12, stroke: "var(--ink-2)" }));
      g.appendChild(label(409, 176, "LLM", { size: 19, serif: true }));
      g.appendChild(label(409, 200, "+ LoRA", { size: 10, mono: true, fill: "var(--muted)" }));
      g.appendChild(outEdge(462, 168, "summary"));
      g.appendChild(outEdge(462, 200, "ga"));
    },
    localize: function (g) {
      var segs = [[250, 286], [296, 350], [360, 410], [420, 456]], ys = [100, 112, 124, 136];
      g.appendChild(inEdge("text", 190, 120));
      g.appendChild(inEdge("video", 244, 120));
      g.appendChild(inEdge("audio", 244, 126));
      ys.forEach(function (y, i) { g.appendChild(edge(curve(226, y, segs[i][0] + 4, 112))); });
      g.appendChild(edge(curve(353, 134, 327, 198)));
      [0, 1, 2, 3].forEach(function (i) { g.appendChild(edge("M" + (207 + i * 40) + " 228 L" + (207 + i * 40) + " 246")); });
      g.appendChild(edge(curve(350, 263, 372, 255)));
      g.appendChild(tag(190, 80, "1 · LOCALIZE"));
      g.appendChild(box(190, 90, 36, 58, { rx: 5 }));
      ys.forEach(function (y, i) { g.appendChild(S("rect", { x: 196, y: y - 3, width: 24, height: 6, rx: 2, fill: "var(--ink)", "fill-opacity": FACET[i] })); });
      g.appendChild(box(244, 112, 218, 22, { rx: 5 }));
      segs.forEach(function (s, i) {
        g.appendChild(S("rect", { x: s[0], y: 116, width: s[1] - s[0], height: 14, rx: 3, fill: "var(--ink)", "fill-opacity": FACET[i] }));
        g.appendChild(label((s[0] + s[1]) / 2, 104, "IMRC"[i], { size: 10, mono: true, fill: "var(--muted)" }));
      });
      g.appendChild(tag(190, 186, "2 · SUMMARIZE WITH MEMORY"));
      [0, 1, 2, 3].forEach(function (i) {
        g.appendChild(S("rect", { x: 190 + i * 40, y: 198, width: 34, height: 30, rx: 6, fill: "var(--ink)", "fill-opacity": FACET[i] * 0.35, stroke: "var(--line-2)" }));
        g.appendChild(label(207 + i * 40, 213, "IMRC"[i], { size: 11.5, mono: true }));
      });
      g.appendChild(box(190, 246, 160, 34, { stroke: "var(--ink-2)" }));
      g.appendChild(label(270, 263, "Cross-modal memory", { size: 11.5 }));
      g.appendChild(box(372, 230, 90, 50, { fill: "var(--accent)", fo: 0.1, stroke: "var(--accent)" }));
      g.appendChild(label(417, 255, "Decoder", { size: 11.5 }));
      g.appendChild(outEdge(462, 255, "faceted"));
    }
  };

  /* ---------- base diagram ---------- */
  var svgRoot = S("svg", { viewBox: "0 0 640 352", role: "img", "aria-labelledby": "journeyDiagTitle" });
  var dTitle = S("title", { id: "journeyDiagTitle" }, "Architecture sketch");
  svgRoot.appendChild(dTitle);
  var inNodes = {}, outNodes = {};
  IN.forEach(function (n) {
    var g = S("g", { class: "jd-node" });
    g.appendChild(box(8, n.y - 19, 104, 38, { rx: 11 }));
    g.appendChild(S("rect", { x: 20, y: n.y - 5, width: 10, height: 10, rx: 3, fill: n.col }));
    g.appendChild(label(38, n.y, n.label, { anchor: "start", size: 13 }));
    inNodes[n.id] = g; svgRoot.appendChild(g);
  });
  OUT.forEach(function (n) {
    var g = S("g", { class: "jd-node" });
    g.appendChild(box(528, n.y - 23, 108, 46, { rx: 11 }));
    var ic = S("g", { transform: "translate(538 " + (n.y - 8) + ")", fill: "none", stroke: "var(--ink-2)", "stroke-width": 1.5, "stroke-linecap": "round" });
    if (n.id === "summary") { ic.appendChild(S("path", { d: "M0 2h16M0 8h12M0 14h14" })); }
    else if (n.id === "ga") { ic.appendChild(S("rect", { x: 0, y: 0, width: 16, height: 16, rx: 3 })); ic.appendChild(S("path", { d: "M2 13l4-5 3 3 2-2 3 4" })); }
    else { [0, 4.5, 9, 13.5].forEach(function (y, i) { ic.appendChild(S("rect", { x: 0, y: y, width: 16 - i * 2, height: 2.5, rx: 1, fill: "var(--ink-2)", stroke: "none" })); }); }
    g.appendChild(ic);
    g.appendChild(label(562, n.y - 7, n.l1, { anchor: "start", size: 12 }));
    g.appendChild(label(562, n.y + 8, n.l2, { anchor: "start", size: 12, weight: 500, fill: "var(--ink-2)" }));
    outNodes[n.id] = g; svgRoot.appendChild(g);
  });
  svgRoot.appendChild(S("rect", { x: 170, y: 24, width: 308, height: 304, rx: 16, fill: "var(--surface-2)", stroke: "var(--line-2)" }));
  var cardTitle = label(186, 46, "", { anchor: "start", size: 16, serif: true });
  var cardVenue = label(462, 46, "", { anchor: "end", size: 10, mono: true, fill: "var(--accent)" });
  svgRoot.appendChild(cardTitle); svgRoot.appendChild(cardVenue);
  var motifLayer = S("g");
  svgRoot.appendChild(motifLayer);
  diagram.appendChild(svgRoot);

  /* ---------- tabs ---------- */
  var tabs = steps.map(function (s, i) {
    var b = el("button", { type: "button", class: "journey-step", role: "tab", id: "jstep-" + i, "aria-controls": "journeyDetail", "aria-selected": "false", tabindex: "-1" }, [
      el("span", { class: "js-idx", text: "0" + (i + 1) }),
      el("span", { class: "js-name", text: s.name }),
      el("span", { class: "js-venue", text: s.venue })
    ]);
    b.addEventListener("click", function () { show(i, true); });
    stepsEl.appendChild(b);
    return b;
  });
  stepsEl.addEventListener("keydown", function (e) {
    var k = e.key, n = null;
    if (k === "ArrowRight") n = (cur + 1) % steps.length;
    else if (k === "ArrowLeft") n = (cur - 1 + steps.length) % steps.length;
    else if (k === "Home") n = 0;
    else if (k === "End") n = steps.length - 1;
    if (n === null) return;
    e.preventDefault(); show(n, true); tabs[n].focus();
  });

  function openFigure(p) {
    var d = document.getElementById("figDialog");
    if (!d || !p.figure) return;
    var img = document.getElementById("figImg");
    img.src = p.figure.src; img.width = p.figure.w; img.height = p.figure.h;
    img.alt = "Architecture figure: " + p.figure.caption;
    document.getElementById("figTitle").textContent = p.title.split(":")[0];
    document.getElementById("figCap").textContent = p.figure.caption;
    ZT.openDialog(d);
  }
  ZT.openFigure = openFigure;

  function show(i, user) {
    cur = i;
    var s = steps[i], p = pubs[s.paper] || {};
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
    detailEl.setAttribute("aria-labelledby", "jstep-" + i);

    /* diagram */
    IN.forEach(function (n) { inNodes[n.id].classList.toggle("jd-dim", s.inputs.indexOf(n.id) === -1); });
    OUT.forEach(function (n) { outNodes[n.id].classList.toggle("jd-dim", s.outputs.indexOf(n.id) === -1); });
    cardTitle.firstChild.textContent = s.name;
    cardVenue.firstChild.textContent = s.venue.toUpperCase();
    dTitle.textContent = s.name + " architecture sketch: reads " + s.inputs.join(", ") + "; outputs " + s.outputs.map(function (o) { return o === "ga" ? "graphical abstract" : o === "faceted" ? "faceted abstract" : "text summary"; }).join(" and ") + ".";
    while (motifLayer.firstChild) motifLayer.removeChild(motifLayer.firstChild);
    var g = S("g", { class: "jd-motif" });
    MOTIF[s.motif](g);
    motifLayer.appendChild(g);
    if (!ZT.reduced()) g.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });

    /* detail */
    detailEl.textContent = "";
    detailEl.appendChild(el("p", { class: "jd-venue", text: "Step " + (i + 1) + " of " + steps.length + " · " + s.venue }));
    detailEl.appendChild(el("h3", { class: "jd-title", text: s.name }));
    detailEl.appendChild(el("p", { class: "jd-tagline", text: s.tagline }));
    detailEl.appendChild(el("div", { class: "jd-text" }, el("p", { text: s.text[3] })));
    var ul = el("ul", { class: "jd-metrics", "aria-label": "Key facts" });
    (s.metrics || []).forEach(function (m) { ul.appendChild(el("li", null, [el("span", { class: "k", text: m[0] }), el("span", { class: "v", text: m[1] })])); });
    detailEl.appendChild(ul);
    var act = el("div", { class: "jd-actions" });
    if (p.url) act.appendChild(el("a", { class: "btn btn-sm btn-primary", href: p.url, target: "_blank", rel: "noopener", text: "Read the paper" }));
    if (p.code) act.appendChild(el("a", { class: "btn btn-sm", href: p.code, target: "_blank", rel: "noopener", text: "Code" }));
    if (p.figure) act.appendChild(el("button", { type: "button", class: "btn btn-sm", text: "View the real figure", onclick: function () { openFigure(p); } }));
    act.appendChild(el("button", { type: "button", class: "chip-link", "data-goto-pub": s.paper, text: "In publications" }));
    detailEl.appendChild(act);

    var count = document.getElementById("journeyCount");
    if (count) count.textContent = (i + 1) + " / " + steps.length;
  }

  var prev = document.getElementById("journeyPrev"), next = document.getElementById("journeyNext");
  if (prev) prev.addEventListener("click", function () { show((cur - 1 + steps.length) % steps.length, true); });
  if (next) next.addEventListener("click", function () { show((cur + 1) % steps.length, true); });

  show(0, false);
})();
