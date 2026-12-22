/* Federated round simulator — an honest toy inspired by FedLSTMA (JNCA 2024).
   Numbers are synthetic and only illustrate the qualitative finding: sharing
   (encrypted) updates helps every site, and a cold-start site the most. */
(function () {
  "use strict";
  var ZT = window.ZT;
  var root = document.getElementById("fedSvg");
  if (!ZT || !root) return;
  var S = ZT.svg, el = ZT.el;
  var $ = function (id) { return document.getElementById(id); };

  var SITES = [
    { name: "Univ · F", data: 0.6, icon: "uni" },
    { name: "Univ · M", data: 0.6, icon: "uni" },
    { name: "Office", data: 0.55, icon: "office" },
    { name: "Mall", data: 1.0, icon: "mall" },
    { name: "New site", data: 0.06, icon: "new", isNew: true }
  ];
  var CX = [72, 196, 320, 444, 568], CARD_Y = 262, CARD_W = 108, CARD_H = 92;
  var MAX_R = 15, E0 = 0.62;
  var mode = "fed", fhe = true, round = 0, busy = false, auto = false;
  var hist = [];

  function err(site, r, m, i) {
    var floor, val;
    if (m === "fed") { floor = 0.07 + 0.05 * (1 - site.data); val = floor + (E0 - floor) * Math.exp(-0.33 * r); }
    else { floor = 0.08 + 0.42 * (1 - site.data); var k = 0.12 + 0.3 * site.data; val = floor + (E0 - floor) * Math.exp(-k * r); }
    return r === 0 ? E0 : Math.max(0.03, val + 0.01 * Math.sin(r * 1.7 + i * 2.1));
  }
  function snapshot(r) {
    var e = SITES.map(function (s, i) { return err(s, r, mode, i); });
    var existing = (e[0] + e[1] + e[2] + e[3]) / 4;
    return { r: r, e: e, existing: existing, fresh: e[4] };
  }

  /* ---------- scene ---------- */
  var defs = S("defs");
  root.appendChild(defs);
  var edgesG = S("g"), serverG = S("g"), clientsG = S("g"), packetsG = S("g");
  [edgesG, serverG, clientsG, packetsG].forEach(function (g) { root.appendChild(g); });

  var paths = CX.map(function (cx) {
    var d = "M" + cx + " " + CARD_Y + " C" + cx + " " + (CARD_Y - 80) + " 320 " + 190 + " 320 108";
    var p = S("path", { d: d, fill: "none", stroke: "var(--line-2)", "stroke-width": 1.5 });
    edgesG.appendChild(p);
    return p;
  });

  /* server: a cloud. Every shape is stroked first, then filled on top, so only the outer outline shows */
  [{ stroke: "var(--line-2)", "stroke-width": 2.8 }, {}].forEach(function (look) {
    function add(tag, a) { a.fill = "var(--surface)"; for (var k in look) a[k] = look[k]; serverG.appendChild(S(tag, a)); }
    [[268, 64, 27], [318, 49, 35], [370, 64, 27]].forEach(function (c) { add("circle", { cx: c[0], cy: c[1], r: c[2] }); });
    add("rect", { x: 222, y: 58, width: 196, height: 50, rx: 25 });
  });
  var aggRing = S("circle", { cx: 254, cy: 82, r: 13, fill: "none", stroke: "var(--t3)", "stroke-width": 2, opacity: 0 });
  serverG.appendChild(aggRing);
  serverG.appendChild(S("circle", { cx: 254, cy: 82, r: 10, fill: "var(--surface-2)", stroke: "var(--ink-2)", "stroke-width": 1.4 }));
  serverG.appendChild(S("path", { d: "M248 82h12M254 76v12", stroke: "var(--ink)", "stroke-width": 1.8, "stroke-linecap": "round" }));
  serverG.appendChild(S("text", { x: 274, y: 78, "font-size": 15, "font-weight": 650, fill: "var(--ink)" }, "Server"));
  var serverSub = S("text", { x: 274, y: 96, "font-size": 11, fill: "var(--muted)" }, "aggregates ciphertexts");
  serverG.appendChild(serverSub);
  var lockG = S("g", { transform: "translate(392 64)" });
  lockG.appendChild(S("rect", { x: 0, y: 6, width: 14, height: 11, rx: 2.5, fill: "var(--ink-2)" }));
  lockG.appendChild(S("path", { d: "M3 6V4a4 4 0 0 1 8 0v2", fill: "none", stroke: "var(--ink-2)", "stroke-width": 1.8 }));
  serverG.appendChild(lockG);

  /* clients */
  function icon(kind, x, y) {
    var g = S("g", { transform: "translate(" + x + " " + y + ")", fill: "none", stroke: "var(--ink-2)", "stroke-width": 1.4, "stroke-linejoin": "round" });
    if (kind === "uni") { g.appendChild(S("path", { d: "M1 6 8 2l7 4M2 6v8M14 6v8M5 7v6M8 7v6M11 7v6M1 15h14" })); }
    else if (kind === "office") { g.appendChild(S("path", { d: "M3 15V2h10v13M6 5h1M9 5h1M6 8h1M9 8h1M6 11h1M9 11h1M1 15h14" })); }
    else if (kind === "mall") { g.appendChild(S("path", { d: "M2 6h12l-1-4H3L2 6Zm1 0v9h10V6M6 15v-4h4v4" })); }
    else { g.appendChild(S("path", { d: "M3 15V9M3 3v2M3 5h11M10 5v4M8 9h4v2H8zM1 15h14" })); }
    return g;
  }
  function seriesPath(seed, len, x0, y0, w, h) {
    var n = 40, k = Math.max(3, Math.round(n * len)), d = "";
    for (var i = 0; i < k; i++) {
      var t = i / (n - 1), v = 0.5 + 0.32 * Math.sin(i * 0.55 + seed) + 0.14 * Math.sin(i * 1.9 + seed * 2.3);
      d += (i ? "L" : "M") + (x0 + t * w).toFixed(1) + " " + (y0 + (1 - v) * h).toFixed(1);
    }
    return d;
  }
  var cards = SITES.map(function (s, i) {
    var x0 = CX[i] - CARD_W / 2, g = S("g");
    g.appendChild(S("rect", { x: x0, y: CARD_Y, width: CARD_W, height: CARD_H, rx: 12, fill: "var(--surface)", stroke: s.isNew ? "var(--t2)" : "var(--line-2)", "stroke-width": s.isNew ? 1.8 : 1.3 }));
    g.appendChild(icon(s.icon, x0 + 10, CARD_Y + 10));
    g.appendChild(S("text", { x: x0 + 32, y: CARD_Y + 22, "font-size": 13, "font-weight": 650, fill: "var(--ink)" }, s.name));
    g.appendChild(S("rect", { x: x0 + 10, y: CARD_Y + 34, width: CARD_W - 20, height: 22, rx: 4, fill: "var(--surface-2)" }));
    g.appendChild(S("path", { d: seriesPath(i * 1.3, s.isNew ? 0.16 : (0.55 + s.data * 0.45), x0 + 12, CARD_Y + 37, CARD_W - 24, 16), fill: "none", stroke: "var(--ink-2)", "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0.75 }));
    g.appendChild(S("text", { x: x0 + 10, y: CARD_Y + 70, "font-size": 10.5, fill: "var(--muted)" }, s.isNew ? "cold start" : (s.data >= 1 ? "high usage" : "sensor data")));
    var errT = S("text", { x: x0 + 10, y: CARD_Y + 85, "font-size": 12, "font-weight": 650, fill: "var(--ink)" }, "error " + E0.toFixed(2));
    g.appendChild(errT);
    var C = 2 * Math.PI * 8;
    var rcx = x0 + CARD_W - 17, rcy = CARD_Y + CARD_H - 17;
    g.appendChild(S("circle", { cx: rcx, cy: rcy, r: 8, fill: "none", stroke: "var(--line-2)", "stroke-width": 2.5 }));
    var ring = S("circle", { cx: rcx, cy: rcy, r: 8, fill: "none", stroke: "var(--t3)", "stroke-width": 2.5, "stroke-dasharray": C, "stroke-dashoffset": C, transform: "rotate(-90 " + rcx + " " + rcy + ")", "stroke-linecap": "round" });
    g.appendChild(ring);
    clientsG.appendChild(g);
    return { errT: errT, ring: ring, C: C };
  });

  /* ---------- tween helpers ---------- */
  function tween(ms, fn) {
    return new Promise(function (res) {
      if (ZT.reduced() || ms <= 0) { fn(1); res(); return; }
      var t0 = performance.now();
      (function f(now) {
        var t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        fn(e);
        if (t < 1) requestAnimationFrame(f); else res();
      })(t0);
    });
  }
  function makePacket(down) {
    var g = S("g", { opacity: 0 });
    g.appendChild(S("rect", { x: -12, y: -9, width: 24, height: 18, rx: 5, fill: down ? "var(--t3)" : "var(--surface)", stroke: down ? "var(--t3)" : "var(--ink-2)", "stroke-width": 1.4 }));
    if (fhe) {
      g.appendChild(S("rect", { x: -4.5, y: -1, width: 9, height: 7, rx: 1.5, fill: down ? "var(--surface)" : "var(--ink-2)" }));
      g.appendChild(S("path", { d: "M-2.5 -1v-2a2.5 2.5 0 0 1 5 0v2", fill: "none", stroke: down ? "var(--surface)" : "var(--ink-2)", "stroke-width": 1.4 }));
    } else {
      g.appendChild(S("text", { x: 0, y: 3.5, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: down ? "var(--surface)" : "var(--ink)" }, "w"));
    }
    packetsG.appendChild(g);
    return g;
  }
  function travel(down, ms) {
    var pk = paths.map(function () { return makePacket(down); });
    var lens = paths.map(function (p) { return p.getTotalLength(); });
    return tween(ms, function (t) {
      pk.forEach(function (g, i) {
        var tt = down ? 1 - t : t, pt = paths[i].getPointAtLength(lens[i] * tt);
        g.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
        g.setAttribute("opacity", t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1);
      });
    }).then(function () { pk.forEach(function (g) { g.parentNode && g.parentNode.removeChild(g); }); });
  }

  /* ---------- phases ---------- */
  var phaseEl = $("fedPhase");
  function phase(t) { if (phaseEl) phaseEl.textContent = t; }
  function setRings(v) { cards.forEach(function (c) { c.ring.setAttribute("stroke-dashoffset", (c.C * (1 - v)).toFixed(2)); }); }
  function applyRound() {
    var snap = snapshot(round);
    hist.push(snap);
    cards.forEach(function (c, i) { c.errT.textContent = "error " + snap.e[i].toFixed(2); });
    drawChart();
  }
  function runRound() {
    if (busy || round >= MAX_R) return Promise.resolve();
    busy = true;
    var roundBtn = $("fedRound");
    if (roundBtn) roundBtn.disabled = true;
    var p = tween(700, function (t) { setRings(t); });
    phase(mode === "fed" ? "Round " + (round + 1) + ": each site trains on its own sensor data…" : "Round " + (round + 1) + ": each site trains alone, with no sharing…");
    if (mode === "fed") {
      p = p.then(function () { phase(fhe ? "Uploading encrypted model updates (raw data never leaves the site)…" : "Uploading plain model updates. The server can read every one…"); return travel(false, 900); })
        .then(function () {
          phase(fhe ? "Server averages the updates without decrypting them (FedAvg on ciphertexts)…" : "Server averages the updates (FedAvg)…");
          return tween(600, function (t) { aggRing.setAttribute("opacity", Math.sin(t * Math.PI).toFixed(2)); aggRing.setAttribute("r", (11 + t * 10).toFixed(1)); });
        })
        .then(function () { phase("Broadcasting the improved global model to every site…"); return travel(true, 900); });
    }
    return p.then(function () {
      round++;
      applyRound();
      setRings(0);
      var s = hist[hist.length - 1];
      phase("Round " + round + " done. New-site error " + s.fresh.toFixed(2) + ", existing sites " + s.existing.toFixed(2) + (round >= MAX_R ? ". Reset to compare modes." : "."));
      busy = false;
      if (roundBtn) roundBtn.disabled = round >= MAX_R;
    });
  }
  function reset(msg) {
    auto = false; setAutoBtn();
    round = 0; hist = [];
    applyRound();
    var roundBtn = $("fedRound");
    if (roundBtn) roundBtn.disabled = false;
    phase(msg || "Ready. Press “Run one round”.");
  }
  function autoLoop() {
    if (!auto) return;
    if (round >= MAX_R) { auto = false; setAutoBtn(); return; }
    runRound().then(function () { setTimeout(autoLoop, ZT.reduced() ? 250 : 350); });
  }
  function setAutoBtn() { var b = $("fedAuto"); if (b) b.setAttribute("aria-pressed", auto ? "true" : "false"); }

  /* ---------- chart ---------- */
  var chart = $("fedChart"), tip = $("fedTip"), legend = $("fedLegend");
  var SERIES = [{ key: "existing", label: "Existing sites (avg)", color: "var(--t1)" }, { key: "fresh", label: "New site (cold start)", color: "var(--t2)" }];
  function ghostLabel() { return mode === "fed" ? "New site, if it trained alone" : "New site, if federated"; }
  function ghostAt(r) { var m = mode === "fed" ? "local" : "fed"; return err(SITES[4], r, m, 4); }
  function drawLegend() {
    if (!legend) return;
    legend.textContent = "";
    SERIES.forEach(function (s) { legend.appendChild(el("span", null, [el("i", { style: "background:" + s.color }), s.label])); });
    legend.appendChild(el("span", null, [el("i", { style: "background:var(--t2);opacity:.35" }), ghostLabel()]));
  }
  var geo = null;
  function drawChart() {
    if (!chart) return;
    drawLegend();
    while (chart.firstChild) chart.removeChild(chart.firstChild);
    /* viewBox tracks the rendered width so text draws at its true size */
    var w = Math.max(260, Math.round(chart.getBoundingClientRect().width) || 320), h = 170, ml = 32, mr = 96, mt = 10, mb = 24, ymax = 0.7;
    chart.setAttribute("viewBox", "0 0 " + w + " " + h);
    var X = function (r) { return ml + r / MAX_R * (w - ml - mr); }, Y = function (v) { return mt + (1 - v / ymax) * (h - mt - mb); };
    [0, 0.2, 0.4, 0.6].forEach(function (v) {
      chart.appendChild(S("line", { x1: ml, x2: w - mr, y1: Y(v), y2: Y(v), class: v === 0 ? "baseline" : "gridline" }));
      chart.appendChild(S("text", { x: ml - 7, y: Y(v) + 3.5, "text-anchor": "end" }, v.toFixed(1)));
    });
    [0, 5, 10, 15].forEach(function (r) { chart.appendChild(S("text", { x: X(r), y: h - 7, "text-anchor": "middle" }, r === 0 ? "round 0" : String(r))); });
    var last = hist[hist.length - 1], labels = [];
    /* ghost: the new site under the other mode, for comparison */
    if (hist.length > 1) {
      var gd = hist.map(function (p, i) { return (i ? "L" : "M") + X(p.r).toFixed(1) + " " + Y(ghostAt(p.r)).toFixed(1); }).join(" ");
      chart.appendChild(S("path", { d: gd, class: "line", stroke: "var(--t2)", "stroke-opacity": 0.35, "stroke-width": 1.5 }));
      labels.push({ y: Y(ghostAt(last.r)), x: X(last.r), text: mode === "fed" ? "alone" : "federated", v: ghostAt(last.r), ghost: true });
    }
    SERIES.forEach(function (s) {
      var d = hist.map(function (p, i) { return (i ? "L" : "M") + X(p.r).toFixed(1) + " " + Y(p[s.key]).toFixed(1); }).join(" ");
      if (hist.length > 1) chart.appendChild(S("path", { d: d, class: "line", stroke: s.color }));
      /* the new site also gets per-round markers, so it stays visible where the lines overlap */
      if (s.key === "fresh") hist.forEach(function (p) {
        chart.appendChild(S("circle", { cx: X(p.r), cy: Y(p.fresh), r: 3.2, fill: s.color, stroke: "var(--surface)", "stroke-width": 1.5 }));
      });
      if (last) {
        chart.appendChild(S("circle", { cx: X(last.r), cy: Y(last[s.key]), r: 4.5, fill: s.color, stroke: "var(--surface)", "stroke-width": 2 }));
        labels.push({ y: Y(last[s.key]), x: X(last.r), text: s.key === "fresh" ? "New site" : "Existing", v: last[s.key] });
      }
    });
    /* direct end labels; spread apart only when they collide */
    labels.sort(function (p, q) { return p.y - q.y; });
    for (var i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 14) labels[i].y = labels[i - 1].y + 14;
    labels.forEach(function (l) {
      chart.appendChild(S("text", { x: l.x + 9, y: l.y + 4, style: "fill: var(--" + (l.ghost ? "muted" : "ink-2") + "); font-weight: " + (l.ghost ? 500 : 650) }, l.text + " " + l.v.toFixed(2)));
    });
    chart.appendChild(S("line", { class: "xhair", id: "fedXhair", x1: 0, x2: 0, y1: mt, y2: h - mb, visibility: "hidden" }));
    geo = { X: X, ml: ml, mr: mr, w: w };
  }
  if (chart) {
    chart.addEventListener("pointermove", function (e) {
      if (!geo || !hist.length) return;
      var r = chart.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * geo.w;
      var rr = Math.round((sx - geo.ml) / (geo.w - geo.ml - geo.mr) * MAX_R);
      rr = Math.max(0, Math.min(hist.length - 1, rr));
      var p = hist[rr];
      var xh = $("fedXhair");
      if (xh) { xh.setAttribute("x1", geo.X(p.r)); xh.setAttribute("x2", geo.X(p.r)); xh.setAttribute("visibility", "visible"); }
      tip.hidden = false; tip.textContent = "";
      tip.appendChild(el("div", { class: "tl", text: "Round " + p.r + " · " + (mode === "fed" ? "federated" : "local only") }));
      SERIES.forEach(function (s) {
        tip.appendChild(el("div", { class: "row" }, [el("i", { class: "key", style: "background:" + s.color }), el("span", { class: "tv", text: p[s.key].toFixed(2) }), el("span", { class: "tl", text: s.label })]));
      });
      tip.appendChild(el("div", { class: "row" }, [el("i", { class: "key", style: "background:var(--t2);opacity:.4" }), el("span", { class: "tv", text: ghostAt(p.r).toFixed(2) }), el("span", { class: "tl", text: ghostLabel() })]));
      var wr = chart.parentNode.getBoundingClientRect();
      tip.style.left = (r.left - wr.left + geo.X(p.r) / geo.w * r.width) + "px";
      tip.style.top = (r.top - wr.top + 4) + "px";
    });
    chart.addEventListener("pointerleave", function () { tip.hidden = true; var xh = $("fedXhair"); if (xh) xh.setAttribute("visibility", "hidden"); });
    if ("ResizeObserver" in window) { var rt = 0; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(drawChart, 80); }).observe(chart); }
  }

  /* ---------- controls ---------- */
  var rb = $("fedRound"); if (rb) rb.addEventListener("click", function () { runRound(); });
  var ab = $("fedAuto"); if (ab) ab.addEventListener("click", function () {
    auto = !auto; setAutoBtn();
    if (auto) { if (round >= MAX_R) reset(); autoLoop(); }
  });
  var xb = $("fedReset"); if (xb) xb.addEventListener("click", function () { if (!busy) reset(); });
  ZT.$$("[data-fedmode]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (busy) return;
      mode = b.getAttribute("data-fedmode");
      ZT.$$("[data-fedmode]").forEach(function (o) { o.setAttribute("aria-checked", o === b ? "true" : "false"); });
      serverG.style.opacity = mode === "fed" ? 1 : 0.35;
      edgesG.style.opacity = mode === "fed" ? 1 : 0.3;
      reset(mode === "fed" ? "Federated mode. Run rounds and watch the new site." : "Local-only mode. Run rounds and compare the new site's error.");
    });
  });
  var fh = $("fedFhe");
  if (fh) fh.addEventListener("change", function () {
    fhe = fh.checked;
    lockG.style.display = fhe ? "" : "none";
    serverSub.textContent = fhe ? "aggregates ciphertexts" : "sees plain updates";
  });

  reset();
  /* on narrow screens the scene scrolls sideways; start centred on the server */
  var stageEl = root.parentElement;
  function centre() { if (stageEl.scrollWidth > stageEl.clientWidth) stageEl.scrollLeft = (stageEl.scrollWidth - stageEl.clientWidth) / 2; }
  centre();
  window.addEventListener("resize", centre);
})();
