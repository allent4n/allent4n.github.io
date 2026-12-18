/* Evolution Lab: DE/rand/1/bin on 2-D landscapes, with optional crowding
   (niching), ε-level constraint handling and gradient-based repair. */
(function () {
  "use strict";
  var ZT = window.ZT;
  var canvas = document.getElementById("evoCanvas");
  if (!ZT || !canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var $ = function (id) { return document.getElementById(id); };

  var FNS = {
    himmelblau: {
      lo: -5, hi: 5, fmin: 0,
      f: function (x, y) { var a = x * x + y - 11, b = x + y * y - 7; return a * a + b * b; },
      optima: [[3, 2], [-2.805118, 3.131312], [-3.77931, -3.283186], [3.584428, -1.848126]], label: "Optima found"
    },
    camel: {
      lo: -2.2, hi: 2.2, fmin: -1.0316285,
      f: function (x, y) { var x2 = x * x, y2 = y * y; return (4 - 2.1 * x2 + x2 * x2 / 3) * x2 + x * y + (-4 + 4 * y2) * y2; },
      optima: [[0.0898, -0.7126], [-0.0898, 0.7126]], label: "Global optima"
    },
    rastrigin: {
      lo: -5.12, hi: 5.12, fmin: 0,
      f: function (x, y) { return 20 + x * x - 10 * Math.cos(2 * Math.PI * x) + y * y - 10 * Math.cos(2 * Math.PI * y); },
      optima: [[0, 0]], label: "Global optimum"
    }
  };

  var S = { key: "himmelblau", F: 0.5, CR: 0.9, NP: 60, speed: 8, niche: true, eps: true, repair: true };
  var fn = FNS[S.key], span = fn.hi - fn.lo;
  var pop = [], zones = [], gen = 0, eps0 = 0, epsNow = 0, history = [], playing = false, autoStarted = false;
  var W = 0, DPR = 1, bg = document.createElement("canvas"), C = {}, raf = 0, acc = 0, last = 0, visible = false;
  var hatch = null;

  /* ---------- colours ---------- */
  function hex(h) { h = (h || "#888").replace("#", ""); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function readColors() {
    ["ink", "muted", "surface", "surface-2", "line-2", "t2", "accent"].forEach(function (k) { C[k] = ZT.cssVar("--" + k); });
    C.dark = ZT.theme() === "dark";
    /* sequential single-hue ramp (blue): shallow → deep */
    C.ramp = C.dark
      ? [[0, "#161b25"], [0.35, "#18263a"], [0.62, "#1c4f8f"], [0.84, "#3987e5"], [1, "#9ec5f4"]]
      : [[0, "#f7f9fd"], [0.35, "#cde2fb"], [0.62, "#86b6ef"], [0.84, "#2a78d6"], [1, "#104281"]];
    C.rampRgb = C.ramp.map(function (s) { return [s[0], hex(s[1])]; });
  }
  function rampAt(t) {
    var r = C.rampRgb;
    for (var i = 1; i < r.length; i++) {
      if (t <= r[i][0]) {
        var a = r[i - 1], b = r[i], u = (t - a[0]) / (b[0] - a[0]);
        return [a[1][0] + (b[1][0] - a[1][0]) * u, a[1][1] + (b[1][1] - a[1][1]) * u, a[1][2] + (b[1][2] - a[1][2]) * u];
      }
    }
    return r[r.length - 1][1];
  }

  /* ---------- coordinates ---------- */
  function toPx(x, y) { return [(x - fn.lo) / span * W, (fn.hi - y) / span * W]; }
  function toDom(px, py) { return [fn.lo + px / W * span, fn.hi - py / W * span]; }

  /* ---------- landscape ---------- */
  function renderLandscape() {
    var N = 160, vals = new Float32Array((N + 1) * (N + 1)), mn = Infinity, mx = -Infinity;
    for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++) {
      var x = fn.lo + i / N * span, y = fn.hi - j / N * span;
      var v = Math.log(1 + Math.max(0, fn.f(x, y) - fn.fmin));
      vals[j * (N + 1) + i] = v;
      if (v < mn) mn = v; if (v > mx) mx = v;
    }
    var size = Math.round(W * DPR);
    bg.width = size; bg.height = size;
    var b = bg.getContext("2d");
    var img = b.createImageData(N, N);
    for (var jj = 0; jj < N; jj++) for (var ii = 0; ii < N; ii++) {
      var t = 1 - (vals[jj * (N + 1) + ii] - mn) / (mx - mn || 1);
      var c = rampAt(Math.pow(t, 1.6)), o = (jj * N + ii) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    var tmp = document.createElement("canvas"); tmp.width = N; tmp.height = N;
    tmp.getContext("2d").putImageData(img, 0, 0);
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = "high";
    b.drawImage(tmp, 0, 0, size, size);

    /* isolines via marching squares */
    b.setTransform(DPR, 0, 0, DPR, 0, 0);
    b.lineWidth = 1;
    var ink = hex(C.ink);
    b.strokeStyle = "rgba(" + ink.join(",") + "," + (C.dark ? 0.16 : 0.13) + ")";
    var cell = W / N, levels = 13;
    b.beginPath();
    for (var L = 1; L < levels; L++) {
      var th = mn + (mx - mn) * Math.pow(L / levels, 1.4);
      for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) {
        var a = vals[y2 * (N + 1) + x2], bb = vals[y2 * (N + 1) + x2 + 1], cc = vals[(y2 + 1) * (N + 1) + x2 + 1], d = vals[(y2 + 1) * (N + 1) + x2];
        var idx = (a > th ? 8 : 0) | (bb > th ? 4 : 0) | (cc > th ? 2 : 0) | (d > th ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var X = x2 * cell, Y = y2 * cell;
        var top = [X + cell * (th - a) / (bb - a), Y], right = [X + cell, Y + cell * (th - bb) / (cc - bb)];
        var bottom = [X + cell * (th - d) / (cc - d), Y + cell], left = [X, Y + cell * (th - a) / (d - a)];
        var segs = {
          1: [left, bottom], 2: [bottom, right], 3: [left, right], 4: [top, right], 5: [left, top, bottom, right], 6: [top, bottom], 7: [left, top],
          8: [left, top], 9: [top, bottom], 10: [left, bottom, top, right], 11: [top, right], 12: [left, right], 13: [bottom, right], 14: [left, bottom]
        }[idx];
        for (var s = 0; s < segs.length; s += 2) { b.moveTo(segs[s][0], segs[s][1]); b.lineTo(segs[s + 1][0], segs[s + 1][1]); }
      }
    }
    b.stroke();

    /* hatch pattern for infeasible zones (45°) */
    var pc = document.createElement("canvas"); pc.width = pc.height = 8;
    var p = pc.getContext("2d");
    p.strokeStyle = "rgba(" + ink.join(",") + ",0.45)"; p.lineWidth = 1.2;
    p.beginPath(); p.moveTo(0, 8); p.lineTo(8, 0); p.moveTo(-2, 2); p.lineTo(2, -2); p.moveTo(6, 10); p.lineTo(10, 6); p.stroke();
    hatch = ctx.createPattern(pc, "repeat");
  }

  /* ---------- problem ---------- */
  function phi(x, y) {
    var v = 0;
    for (var i = 0; i < zones.length; i++) { var z = zones[i], d = Math.hypot(x - z.x, y - z.y); if (d < z.r) v += z.r - d; }
    return v;
  }
  function evaluate(ind) { ind.f = fn.f(ind.x, ind.y); ind.phi = phi(ind.x, ind.y); return ind; }
  function better(a, b, eps) {
    if ((a.phi <= eps && b.phi <= eps) || a.phi === b.phi) return a.f <= b.f;
    return a.phi < b.phi;
  }
  function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

  function init() {
    pop = [];
    for (var i = 0; i < S.NP; i++) {
      var x = rand(fn.lo, fn.hi), y = rand(fn.lo, fn.hi);
      pop.push(evaluate({ x: x, y: y, dx: x, dy: y }));
    }
    var phis = pop.map(function (p) { return p.phi; }).sort(function (a, b) { return a - b; });
    eps0 = phis[Math.floor(phis.length * 0.2)] || 0;
    gen = 0; history = []; epsNow = S.eps ? eps0 : 0;
    record();
    updateStats();
    drawSpark();
  }
  function repairInd(u) {
    for (var it = 0; it < 3; it++) {
      var v = phi(u.x, u.y);
      if (v <= 0) break;
      var gx = 0, gy = 0;
      zones.forEach(function (z) {
        var dx = u.x - z.x, dy = u.y - z.y, d = Math.hypot(dx, dy) || 1e-9;
        if (d < z.r) { gx -= dx / d; gy -= dy / d; }
      });
      var gn = Math.hypot(gx, gy) || 1e-9, stepLen = v + 0.01 * span;
      u.x = clamp(u.x - gx / gn * stepLen); u.y = clamp(u.y - gy / gn * stepLen);
    }
  }
  function clamp(v) { return Math.min(fn.hi, Math.max(fn.lo, v)); }
  function generation() {
    var Tc = 80;
    epsNow = S.eps ? (gen < Tc ? eps0 * Math.pow(1 - gen / Tc, 4) : 0) : 0;
    var n = pop.length, trials = [];
    /* with niching, parents come from the target's neighbourhood (as in NCDE),
       so differences stay local and each niche refines its own optimum */
    var m = Math.max(6, Math.round(n / 8));
    for (var i = 0; i < n; i++) {
      var pool = null;
      if (S.niche) {
        var xi0 = pop[i];
        pool = pop.map(function (p, k) { return { k: k, d: (p.x - xi0.x) * (p.x - xi0.x) + (p.y - xi0.y) * (p.y - xi0.y) }; })
          .filter(function (o) { return o.k !== i; })
          .sort(function (a, b) { return a.d - b.d; })
          .slice(0, m).map(function (o) { return o.k; });
      }
      var pick = function () { return pool ? pool[(Math.random() * pool.length) | 0] : (Math.random() * n) | 0; };
      var r1, r2, r3;
      do { r1 = pick(); } while (r1 === i);
      do { r2 = pick(); } while (r2 === i || r2 === r1);
      do { r3 = pick(); } while (r3 === i || r3 === r1 || r3 === r2);
      var a = pop[r1], b = pop[r2], c = pop[r3], xi = pop[i];
      var vx = a.x + S.F * (b.x - c.x), vy = a.y + S.F * (b.y - c.y);
      var jr = Math.random() < 0.5 ? 0 : 1;
      var ux = (Math.random() < S.CR || jr === 0) ? vx : xi.x;
      var uy = (Math.random() < S.CR || jr === 1) ? vy : xi.y;
      if (ux < fn.lo) ux = fn.lo + Math.random() * (xi.x - fn.lo); else if (ux > fn.hi) ux = fn.hi - Math.random() * (fn.hi - xi.x);
      if (uy < fn.lo) uy = fn.lo + Math.random() * (xi.y - fn.lo); else if (uy > fn.hi) uy = fn.hi - Math.random() * (fn.hi - xi.y);
      var u = { x: ux, y: uy, from: i };
      if (S.repair && zones.length && phi(u.x, u.y) > 0 && Math.random() < 0.8) repairInd(u);
      trials.push(evaluate(u));
    }
    for (var k = 0; k < n; k++) {
      var t = trials[k], target = k;
      if (S.niche) {
        var best = Infinity;
        for (var q = 0; q < n; q++) { var d = (pop[q].x - t.x) * (pop[q].x - t.x) + (pop[q].y - t.y) * (pop[q].y - t.y); if (d < best) { best = d; target = q; } }
      }
      if (better(t, pop[target], epsNow)) {
        var old = pop[target];
        t.dx = old.dx; t.dy = old.dy;
        pop[target] = t;
      }
    }
    gen++;
    record();
  }
  function bestInd() {
    var b = null;
    pop.forEach(function (p) { if (!b || better(p, b, 0)) b = p; });
    return b;
  }
  function record() {
    var b = bestInd();
    history.push(b && b.phi === 0 ? b.f - fn.fmin : null);
    if (history.length > 400) history.shift();
  }
  function optimaStatus() {
    var r = 0.03 * span, found = 0, blocked = 0;
    fn.optima.forEach(function (o) {
      if (phi(o[0], o[1]) > 0) { blocked++; return; }
      for (var i = 0; i < pop.length; i++) {
        var p = pop[i];
        if (p.phi === 0 && Math.hypot(p.x - o[0], p.y - o[1]) < r) { found++; return; }
      }
    });
    return { found: found, blocked: blocked, total: fn.optima.length };
  }

  /* ---------- drawing ---------- */
  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, W);
    ctx.drawImage(bg, 0, 0, W, W);
    var ink = hex(C.ink);

    /* zones */
    zones.forEach(function (z) {
      var c = toPx(z.x, z.y), r = z.r / span * W;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      ctx.fillStyle = C.dark ? "rgba(15,17,23,.55)" : "rgba(255,252,246,.6)"; ctx.fill();
      if (hatch) { ctx.fillStyle = hatch; ctx.fill(); }
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(" + ink.join(",") + ",.55)"; ctx.stroke();
    });

    /* known optima */
    var st = optimaStatus();
    fn.optima.forEach(function (o) {
      var c = toPx(o[0], o[1]);
      var isFound = pop.some(function (p) { return p.phi === 0 && Math.hypot(p.x - o[0], p.y - o[1]) < 0.03 * span; });
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isFound ? C.surface : "rgba(" + ink.join(",") + ",.55)";
      ctx.beginPath(); ctx.moveTo(c[0] - 6, c[1]); ctx.lineTo(c[0] + 6, c[1]); ctx.moveTo(c[0], c[1] - 6); ctx.lineTo(c[0], c[1] + 6); ctx.stroke();
      if (isFound) { ctx.beginPath(); ctx.arc(c[0], c[1], 11, 0, Math.PI * 2); ctx.strokeStyle = C.surface; ctx.lineWidth = 2; ctx.stroke(); }
    });

    /* population */
    var b = bestInd();
    pop.forEach(function (p) {
      p.dx += (p.x - p.dx) * 0.28; p.dy += (p.y - p.dy) * 0.28;
      var c = toPx(p.dx, p.dy);
      ctx.beginPath(); ctx.arc(c[0], c[1], 4, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = C.surface; ctx.stroke();
      if (p.phi > 0) { ctx.fillStyle = C.surface; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = C.t2; ctx.stroke(); }
      else { ctx.fillStyle = C.t2; ctx.fill(); }
    });
    if (b) {
      var bc = toPx(b.dx, b.dy);
      ctx.beginPath(); ctx.arc(bc[0], bc[1], 6.5, 0, Math.PI * 2);
      ctx.fillStyle = C.t2; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
    }
    return st;
  }

  /* ---------- stats & spark ---------- */
  var elGen = $("evoGen"), elBest = $("evoBest"), elFeas = $("evoFeas"), elOpt = $("evoOpt"), elOptL = $("evoOptLabel");
  var sr = ZT.el("p", { class: "sr-only", "aria-live": "polite" });
  canvas.parentNode.appendChild(sr);
  var statsBox = $("evoStats");
  if (statsBox) statsBox.setAttribute("aria-live", "off");
  function fmt(v) {
    if (v == null) return "–";
    if (v === 0) return "0";
    var a = Math.abs(v);
    return a >= 0.01 && a < 1000 ? v.toFixed(a < 1 ? 4 : 2) : v.toExponential(1);
  }
  function updateStats() {
    var b = bestInd(), st = optimaStatus();
    var feas = pop.filter(function (p) { return p.phi === 0; }).length;
    if (elGen) elGen.textContent = gen;
    if (elBest) elBest.textContent = b && b.phi === 0 ? fmt(b.f) : "infeasible";
    if (elFeas) elFeas.textContent = Math.round(feas / pop.length * 100) + "%";
    if (elOptL) elOptL.textContent = fn.label;
    if (elOpt) {
      elOpt.textContent = st.found + " / " + (st.total - st.blocked);
      if (st.blocked) elOpt.appendChild(ZT.el("small", { text: st.blocked + " blocked by zones" }));
    }
  }
  var spark = $("evoSpark"), tip = $("evoSparkTip"), sparkGeo = null;
  function drawSpark() {
    if (!spark) return;
    /* viewBox tracks the rendered width so labels draw at their true size */
    var Sv = ZT.svg, w = Math.max(240, Math.round(spark.getBoundingClientRect().width) || 320), h = 104, ml = 38, mr = 10, mt = 8, mb = 20;
    spark.setAttribute("viewBox", "0 0 " + w + " " + h);
    while (spark.firstChild) spark.removeChild(spark.firstChild);
    var pts = history.map(function (v, i) { return v == null ? null : [i, Math.log10(Math.max(v, 1e-12))]; }).filter(Boolean);
    var ys = pts.map(function (p) { return p[1]; });
    var y0 = ys.length ? Math.floor(Math.min.apply(null, ys)) : -4, y1 = ys.length ? Math.ceil(Math.max.apply(null, ys)) : 2;
    if (y1 - y0 < 2) y0 = y1 - 2;
    var n = Math.max(20, history.length - 1);
    var X = function (i) { return ml + i / n * (w - ml - mr); }, Y = function (v) { return mt + (y1 - v) / (y1 - y0) * (h - mt - mb); };
    var stepT = Math.max(1, Math.ceil((y1 - y0) / 4));
    for (var t = y0; t <= y1; t += stepT) {
      spark.appendChild(Sv("line", { x1: ml, x2: w - mr, y1: Y(t), y2: Y(t), class: "gridline" }));
      spark.appendChild(Sv("text", { x: ml - 6, y: Y(t) + 3.5, "text-anchor": "end" }, "1e" + t));
    }
    spark.appendChild(Sv("line", { x1: ml, x2: w - mr, y1: h - mb, y2: h - mb, class: "baseline" }));
    spark.appendChild(Sv("text", { x: ml, y: h - 4 }, "gen " + Math.max(0, gen - history.length + 1)));
    spark.appendChild(Sv("text", { x: w - mr, y: h - 4, "text-anchor": "end" }, "gen " + gen));
    if (pts.length > 1) {
      var d = pts.map(function (p, k) { return (k ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join(" ");
      spark.appendChild(Sv("path", { d: d + " L" + X(pts[pts.length - 1][0]).toFixed(1) + " " + (h - mb) + " L" + X(pts[0][0]).toFixed(1) + " " + (h - mb) + " Z", class: "area", fill: C.t2 }));
      spark.appendChild(Sv("path", { d: d, class: "line", stroke: C.t2 }));
      var lp = pts[pts.length - 1];
      spark.appendChild(Sv("circle", { cx: X(lp[0]), cy: Y(lp[1]), r: 4, fill: C.t2, stroke: C.surface, "stroke-width": 2 }));
    }
    spark.appendChild(Sv("line", { class: "xhair", x1: 0, x2: 0, y1: mt, y2: h - mb, visibility: "hidden", id: "evoXhair" }));
    sparkGeo = { X: X, n: n, ml: ml, mr: mr, w: w, startGen: gen - history.length + 1 };
  }
  if (spark) {
    spark.addEventListener("pointermove", function (e) {
      if (!sparkGeo || !history.length) return;
      var r = spark.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * sparkGeo.w;
      var i = Math.round((sx - sparkGeo.ml) / (sparkGeo.w - sparkGeo.ml - sparkGeo.mr) * sparkGeo.n);
      i = Math.max(0, Math.min(history.length - 1, i));
      var xh = document.getElementById("evoXhair");
      if (xh) { xh.setAttribute("x1", sparkGeo.X(i)); xh.setAttribute("x2", sparkGeo.X(i)); xh.setAttribute("visibility", "visible"); }
      tip.hidden = false;
      tip.textContent = "";
      tip.appendChild(ZT.el("div", { class: "tv", text: history[i] == null ? "no feasible point yet" : "best f − f* = " + fmt(history[i]) }));
      tip.appendChild(ZT.el("div", { class: "tl", text: "generation " + (sparkGeo.startGen + i) }));
      var wr = spark.parentNode.getBoundingClientRect();
      tip.style.left = (r.left - wr.left + sparkGeo.X(i) / sparkGeo.w * r.width) + "px";
      tip.style.top = (r.top - wr.top + 6) + "px";
    });
    spark.addEventListener("pointerleave", function () { tip.hidden = true; var xh = document.getElementById("evoXhair"); if (xh) xh.setAttribute("visibility", "hidden"); });
  }

  /* ---------- loop ---------- */
  var playBtn = $("evoPlay");
  function setPlaying(p) {
    playing = p;
    if (playBtn) playBtn.setAttribute("aria-pressed", p ? "true" : "false");
    if (!p) {
      var st = optimaStatus(), b = bestInd();
      sr.textContent = "Paused at generation " + gen + ". " + fn.label + ": " + st.found + " of " + (st.total - st.blocked) + ". Best value " + (b && b.phi === 0 ? fmt(b.f) : "infeasible") + ".";
    }
    kick();
  }
  function frame(ts) {
    raf = 0;
    var dt = last ? ts - last : 16; last = ts;
    if (playing) {
      acc += dt;
      var interval = 1000 / S.speed, k = 0;
      while (acc >= interval && k < 4) { acc -= interval; generation(); k++; }
      if (k) { updateStats(); drawSpark(); }
      if (gen >= 400) setPlaying(false);
    }
    draw();
    var moving = pop.some(function (p) { return Math.abs(p.x - p.dx) + Math.abs(p.y - p.dy) > 1e-4 * span; });
    if ((playing || moving) && visible) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- sizing ---------- */
  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(200, Math.round(r.width));
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(W * DPR);
    readColors();
    renderLandscape();
    if (history.length) drawSpark();
    kick();
  }

  /* ---------- controls ---------- */
  function bindRange(id, key, outId, parse) {
    var inp = $(id), out = $(outId);
    if (!inp) return;
    inp.addEventListener("input", function () {
      S[key] = parse(inp.value);
      if (out) out.textContent = inp.value;
      if (key === "NP") { init(); kick(); }
    });
  }
  bindRange("evoF", "F", "evoFOut", parseFloat);
  bindRange("evoCR", "CR", "evoCROut", parseFloat);
  bindRange("evoNP", "NP", "evoNPOut", function (v) { return parseInt(v, 10); });
  bindRange("evoSpeed", "speed", "evoSpeedOut", function (v) { return parseInt(v, 10); });
  [["evoNiche", "niche"], ["evoEps", "eps"], ["evoRepair", "repair"]].forEach(function (p) {
    var c = $(p[0]);
    if (c) c.addEventListener("change", function () { S[p[1]] = c.checked; });
  });
  var fnSel = $("evoFn");
  if (fnSel) fnSel.addEventListener("change", function () {
    S.key = fnSel.value; fn = FNS[S.key]; span = fn.hi - fn.lo; zones = [];
    renderLandscape(); init(); kick();
  });
  if (playBtn) playBtn.addEventListener("click", function () { if (gen >= 400) init(); setPlaying(!playing); });
  var stepBtn = $("evoStep");
  if (stepBtn) stepBtn.addEventListener("click", function () { setPlaying(false); generation(); updateStats(); drawSpark(); kick(); });
  var resetBtn = $("evoReset");
  if (resetBtn) resetBtn.addEventListener("click", function () { init(); kick(); });
  function addZone(x, y) {
    if (zones.length >= 6) zones.shift();
    zones.push({ x: x, y: y, r: 0.13 * span });
    pop.forEach(evaluate);
    updateStats(); kick();
  }
  var addBtn = $("evoAddZone");
  if (addBtn) addBtn.addEventListener("click", function () {
    var o = fn.optima[(Math.random() * fn.optima.length) | 0];
    addZone(o[0] + rand(-0.05, 0.05) * span, o[1] + rand(-0.05, 0.05) * span);
  });
  var clearBtn = $("evoClearZones");
  if (clearBtn) clearBtn.addEventListener("click", function () { zones = []; pop.forEach(evaluate); updateStats(); kick(); });
  canvas.addEventListener("click", function (e) {
    var r = canvas.getBoundingClientRect(), d = toDom(e.clientX - r.left, e.clientY - r.top);
    for (var i = zones.length - 1; i >= 0; i--) {
      if (Math.hypot(d[0] - zones[i].x, d[1] - zones[i].y) < zones[i].r) { zones.splice(i, 1); pop.forEach(evaluate); updateStats(); kick(); return; }
    }
    addZone(d[0], d[1]);
  });

  /* ---------- lifecycle ---------- */
  document.addEventListener("zt:theme", function () { readColors(); renderLandscape(); drawSpark(); kick(); });
  if ("ResizeObserver" in window) {
    var t = 0;
    new ResizeObserver(function () { clearTimeout(t); t = setTimeout(resize, 80); }).observe(canvas);
  } else window.addEventListener("resize", resize);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) {
        if (!autoStarted && !ZT.reduced()) { autoStarted = true; setPlaying(true); }
        kick();
      }
    }, { threshold: 0.35 }).observe(canvas);
  } else visible = true;

  readColors();
  resize();
  init();
  kick();
})();
