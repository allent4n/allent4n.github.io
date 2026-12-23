/* Hero: a live, toy BridgeNet. Tokens from four modalities are absorbed by
   eight learnable query slots (each slot specialises in one modality, as in
   Uni-SciSum), and the fixed-length embedding flows on to an LLM. */
(function () {
  "use strict";
  var ZT = window.ZT;
  var canvas = document.getElementById("fusionCanvas");
  if (!ZT || !canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var stage = canvas.parentElement;

  var MODS = ["text", "image", "video", "audio"];
  var LABEL = { text: "Text", image: "Figures", video: "Video", audio: "Audio" };
  var active = { text: true, image: true, video: true, audio: true };
  var SLOT_PREF = ["text", "text", "image", "image", "video", "video", "audio", "audio"];
  var LETTERS = "abcdefghijklmnopqrstuvwxyz";

  var W = 0, H = 0, DPR = 1, G = null, C = {}, RGB = {};
  var tokens = [], fused = [], slots = [], acc = { text: 0, image: 0, video: 0, audio: 0 };
  var llmGlow = 0, last = 0, raf = 0, running = false, visible = false;
  var pointer = null, hoverLane = null;
  var staticLayer = document.createElement("canvas");

  /* ---------- colours ---------- */
  function hexToRgb(h) {
    h = (h || "#888").replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function readColors() {
    ["m-text", "m-image", "m-video", "m-audio", "ink", "ink-2", "muted", "line", "line-2", "surface", "surface-2", "accent"].forEach(function (k) {
      C[k] = ZT.cssVar("--" + k);
    });
    MODS.forEach(function (m) { RGB[m] = hexToRgb(C["m-" + m]); });
    RGB.line = hexToRgb(C["line-2"]);
  }
  function rgba(rgb, a) { return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a + ")"; }

  /* ---------- geometry ---------- */
  function layout() {
    var r = stage.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width));
    H = Math.max(220, Math.round(r.height));
    DPR = Math.min(2, window.devicePixelRatio || 1);
    [canvas, staticLayer].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    var pad = 14;
    var encW = Math.max(62, Math.min(104, W * 0.2)), encH = Math.max(22, Math.min(30, H * 0.1));
    var lanes = MODS.map(function (m, i) {
      var y = H * (0.2 + i * 0.2);
      return { m: m, x: pad, y: y - encH / 2, w: encW, h: encH, ex: pad + encW + 4, ey: y };
    });
    var bx0 = W * 0.42, bx1 = W * 0.55, by0 = H * 0.12, by1 = H * 0.9;
    var s = Math.max(9, Math.min((bx1 - bx0) * 0.42, (by1 - by0) / 12, 16));
    var sx = (bx0 + bx1) / 2;
    var slotGeo = SLOT_PREF.map(function (m, k) { return { x: sx, y: by0 + 16 + (k + 0.5) * (by1 - by0 - 20) / 8, s: s }; });
    var llm = { x0: W * 0.67, x1: W - pad, y0: H * 0.3, y1: H * 0.7 };
    G = { pad: pad, lanes: lanes, bridge: { x0: bx0, x1: bx1, y0: by0, y1: by1 }, slots: slotGeo, llm: llm };
    if (!slots.length) slots = SLOT_PREF.map(function (m) {
      var e = { text: 0, image: 0, video: 0, audio: 0 }; e[m] = 2; return { e: e, flash: 0 };
    });
    tokens = []; fused = [];
    drawStatic();
  }

  function laneOf(m) { return G.lanes[MODS.indexOf(m)]; }
  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
    };
  }
  function tokenPath(m, k) {
    var L = laneOf(m), S = G.slots[k];
    var p0 = { x: L.ex, y: L.ey }, p3 = { x: S.x - S.s / 2 - 3, y: S.y };
    var dx = p3.x - p0.x;
    return [p0, { x: p0.x + dx * 0.5, y: p0.y }, { x: p0.x + dx * 0.5, y: p3.y }, p3];
  }
  function fusedPath(k) {
    var S = G.slots[k], L = G.llm;
    var p0 = { x: S.x + S.s / 2 + 3, y: S.y };
    var p3 = { x: L.x0 - 3, y: L.y0 + 10 + (k + 0.5) * (L.y1 - L.y0 - 20) / 8 };
    var dx = p3.x - p0.x;
    return [p0, { x: p0.x + dx * 0.5, y: p0.y }, { x: p0.x + dx * 0.5, y: p3.y }, p3];
  }

  /* ---------- drawing helpers ---------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function mono(px, weight) { return (weight || 600) + " " + px + "px 'Barlow Condensed', ui-monospace, monospace"; }
  function title(px) { return "600 " + px + "px Source Serif 4, system-ui, sans-serif"; }

  function drawStatic() {
    var c = staticLayer.getContext("2d");
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    var inkRgb = hexToRgb(C.ink);

    /* section labels */
    c.fillStyle = C.muted; c.font = mono(9.5); c.textBaseline = "alphabetic";
    c.fillText("ENCODERS (FROZEN)", G.pad, H * 0.075);

    /* guide mesh: every lane can reach every query (cross-attention) */
    c.lineWidth = 1;
    MODS.forEach(function (m) {
      if (!active[m]) return;
      for (var k = 0; k < 8; k++) {
        var p = tokenPath(m, k);
        c.strokeStyle = rgba(RGB[m], SLOT_PREF[k] === m ? 0.16 : 0.05);
        c.beginPath(); c.moveTo(p[0].x, p[0].y); c.bezierCurveTo(p[1].x, p[1].y, p[2].x, p[2].y, p[3].x, p[3].y); c.stroke();
      }
    });
    for (var k = 0; k < 8; k++) {
      var f = fusedPath(k);
      c.strokeStyle = rgba(inkRgb, 0.08);
      c.beginPath(); c.moveTo(f[0].x, f[0].y); c.bezierCurveTo(f[1].x, f[1].y, f[2].x, f[2].y, f[3].x, f[3].y); c.stroke();
    }

    /* encoders */
    G.lanes.forEach(function (L) {
      var on = active[L.m], hot = hoverLane === L.m;
      rr(c, L.x, L.y, L.w, L.h, 7);
      c.fillStyle = rgba(RGB[L.m], on ? (hot ? 0.26 : 0.16) : 0.04);
      c.fill();
      c.lineWidth = hot ? 2 : 1.4;
      c.strokeStyle = rgba(RGB[L.m], on ? 0.95 : 0.35);
      c.stroke();
      c.fillStyle = on ? C.ink : C.muted;
      c.font = "600 " + Math.min(12.5, L.h * 0.45) + "px Source Serif 4, system-ui, sans-serif";
      c.textBaseline = "middle";
      c.fillText(LABEL[L.m] + (on ? "" : " · off"), L.x + 9, L.y + L.h / 2 + 0.5);
    });

    /* BridgeNet */
    var B = G.bridge;
    rr(c, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0, 12);
    c.fillStyle = C["surface-2"]; c.fill();
    c.lineWidth = 1; c.strokeStyle = C["line-2"]; c.stroke();
    c.fillStyle = C.muted; c.font = mono(9); c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.fillText("BRIDGENET", (B.x0 + B.x1) / 2, B.y0 + 13);
    c.fillText("8 queries", (B.x0 + B.x1) / 2, B.y1 + 13);
    c.textAlign = "left";

    /* LLM */
    var L = G.llm;
    rr(c, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 14);
    c.fillStyle = C.surface; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = rgba(inkRgb, 0.45); c.stroke();
    c.fillStyle = C.ink; c.font = title(Math.min(22, (L.x1 - L.x0) * 0.2)); c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("LLM", (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2 - 7);
    c.fillStyle = C.muted; c.font = mono(9);
    c.fillText("+ LoRA adapter", (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2 + 13);
    c.textAlign = "left";

    /* arrow to the output strip */
    var ax = (L.x0 + L.x1) / 2;
    c.strokeStyle = rgba(inkRgb, 0.35); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(ax, L.y1 + 6); c.lineTo(ax, H - 10); c.stroke();
    c.beginPath(); c.moveTo(ax - 4, H - 15); c.lineTo(ax, H - 9); c.lineTo(ax + 4, H - 15); c.stroke();
  }

  function slotColor(k) {
    var e = slots[k].e, tot = 0, r = 0, g = 0, b = 0;
    MODS.forEach(function (m) { var v = e[m]; tot += v; r += RGB[m][0] * v; g += RGB[m][1] * v; b += RGB[m][2] * v; });
    if (tot < 0.05) return { rgb: RGB.line, a: 1 };
    var mix = Math.min(1, tot / 2.2);
    var base = RGB.line;
    return { rgb: [Math.round(base[0] + (r / tot - base[0]) * mix), Math.round(base[1] + (g / tot - base[1]) * mix), Math.round(base[2] + (b / tot - base[2]) * mix)], a: 1 };
  }

  function drawToken(t, x, y, alpha) {
    var col = rgba(RGB[t.m], alpha);
    ctx.fillStyle = col; ctx.strokeStyle = col;
    if (t.m === "text") {
      ctx.font = mono(10.5, 700); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(t.ch, x, y);
      ctx.textAlign = "left";
    } else if (t.m === "image") {
      rr(ctx, x - 4.5, y - 4.5, 9, 9, 2); ctx.fill();
      ctx.fillStyle = rgba([255, 255, 255], 0.55 * alpha);
      ctx.beginPath(); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x - 0.5, y); ctx.lineTo(x + 3, y + 3); ctx.closePath(); ctx.fill();
    } else if (t.m === "video") {
      ctx.lineWidth = 1.5; rr(ctx, x - 6, y - 4, 12, 8, 1.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 1.6, y - 2.2); ctx.lineTo(x + 2.4, y); ctx.lineTo(x - 1.6, y + 2.2); ctx.closePath(); ctx.fill();
    } else {
      for (var i = -1; i <= 1; i++) {
        var h = 3 + Math.abs(Math.sin(t.ph + i * 1.3 + t.t * 9)) * 7;
        ctx.fillRect(x + i * 3.2 - 1, y - h / 2, 2, h);
      }
    }
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(staticLayer, 0, 0, W, H);

    /* query slots */
    G.slots.forEach(function (S, k) {
      var sc = slotColor(k), sl = slots[k];
      rr(ctx, S.x - S.s / 2, S.y - S.s / 2, S.s, S.s, 3);
      ctx.fillStyle = rgba(sc.rgb, 1); ctx.fill();
      if (sl.flash > 0.02) {
        ctx.lineWidth = 2; ctx.strokeStyle = rgba(hexToRgb(C.accent), sl.flash);
        rr(ctx, S.x - S.s / 2 - 3, S.y - S.s / 2 - 3, S.s + 6, S.s + 6, 5); ctx.stroke();
      }
    });

    /* tokens */
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i], p = bez(t.p[0], t.p[1], t.p[2], t.p[3], t.t);
      var x = p.x, y = p.y;
      if (pointer) {
        var dx = x - pointer.x, dy = y - pointer.y, d = Math.sqrt(dx * dx + dy * dy), R = 58;
        if (d < R && d > 0.01) { var push = (R - d) / R * 18; x += dx / d * push; y += dy / d * push; }
      }
      var a = Math.min(1, t.t * 6) * (hoverLane && hoverLane !== t.m ? 0.25 : 1);
      drawToken(t, x, y, a);
    }

    /* fused embeddings heading to the LLM */
    var acRgb = hexToRgb(C.accent);
    for (var j = 0; j < fused.length; j++) {
      var f = fused[j], q = bez(f.p[0], f.p[1], f.p[2], f.p[3], f.t);
      ctx.fillStyle = rgba(f.rgb, 0.95);
      ctx.beginPath(); ctx.arc(q.x, q.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }

    /* LLM glow */
    if (llmGlow > 0.02) {
      var L = G.llm;
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(acRgb, Math.min(0.9, llmGlow));
      rr(ctx, L.x0 - 3, L.y0 - 3, L.x1 - L.x0 + 6, L.y1 - L.y0 + 6, 16); ctx.stroke();
    }
  }

  /* ---------- simulation ---------- */
  function spawn(m) {
    var k;
    if (Math.random() < 0.72) { var own = []; SLOT_PREF.forEach(function (pm, i) { if (pm === m) own.push(i); }); k = own[(Math.random() * own.length) | 0]; }
    else k = (Math.random() * 8) | 0;
    tokens.push({ m: m, k: k, t: 0, v: 1 / (1.5 + Math.random() * 1.1), p: tokenPath(m, k), ch: LETTERS[(Math.random() * 26) | 0], ph: Math.random() * 6 });
  }
  function step(dt) {
    var small = W < 480;
    var rate = small ? 1.6 : 2.4;
    MODS.forEach(function (m) {
      if (!active[m]) return;
      acc[m] += dt * rate;
      while (acc[m] >= 1) { acc[m] -= 1; if (tokens.length < (small ? 40 : 72)) spawn(m); }
    });
    for (var i = tokens.length - 1; i >= 0; i--) {
      var t = tokens[i];
      t.t += t.v * dt;
      if (t.t >= 1) {
        var sl = slots[t.k];
        sl.e[t.m] = Math.min(4, sl.e[t.m] + 0.55);
        sl.flash = 1;
        if (fused.length < 40 && Math.random() < 0.6) fused.push({ t: 0, v: 1 / (0.9 + Math.random() * 0.5), p: fusedPath(t.k), rgb: slotColor(t.k).rgb });
        tokens.splice(i, 1);
      }
    }
    var decay = Math.pow(0.5, dt / 2.6);
    slots.forEach(function (s) { MODS.forEach(function (m) { s.e[m] *= decay; }); s.flash *= Math.pow(0.5, dt / 0.18); });
    for (var j = fused.length - 1; j >= 0; j--) {
      var f = fused[j];
      f.t += f.v * dt;
      if (f.t >= 1) { fused.splice(j, 1); llmGlow = Math.min(1, llmGlow + 0.12); }
    }
    llmGlow *= Math.pow(0.5, dt / 0.35);
  }
  function frame(ts) {
    if (!running) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (running || ZT.reduced() || !visible || document.hidden) return;
    tokens = tokens.filter(function (t) { return t.v > 0; });
    fused = fused.filter(function (f) { return f.v > 0; });
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  /* still frame for reduced motion */
  function drawStill() {
    tokens = []; fused = [];
    MODS.forEach(function (m, i) {
      if (!active[m]) return;
      [0.28, 0.55, 0.8].forEach(function (tt, j) {
        var k = (i * 2 + j) % 8;
        tokens.push({ m: m, k: k, t: tt, v: 0, p: tokenPath(m, k), ch: "abc"[j], ph: j });
      });
    });
    slots.forEach(function (s, k) { MODS.forEach(function (m) { s.e[m] = active[m] ? (SLOT_PREF[k] === m ? 2 : 0.3) : 0; }); s.flash = 0; });
    for (var k = 0; k < 8; k += 2) fused.push({ t: 0.5, v: 0, p: fusedPath(k), rgb: slotColor(k).rgb });
    draw();
  }

  /* ---------- output strip ---------- */
  var qEmbed = document.getElementById("qEmbed");
  var qCells = [];
  if (qEmbed) for (var i = 0; i < 8; i++) { var sp = document.createElement("span"); qEmbed.appendChild(sp); qCells.push(sp); }
  function paintQ() {
    qCells.forEach(function (cell, k) { var sc = slotColor(k); cell.style.background = "rgb(" + sc.rgb.join(",") + ")"; });
  }
  setInterval(function () { if (running) paintQ(); }, 280);

  var out = document.getElementById("fusionSummary");
  var ga = document.getElementById("gaThumb");
  var srLive = ZT.el("p", { class: "sr-only", "aria-live": "polite" });
  if (out) { out.setAttribute("aria-live", "off"); out.parentNode.appendChild(srLive); }
  var typeTimer = 0;
  function joinList(a) {
    if (a.length <= 1) return a.join("");
    return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  }
  function summarize() {
    var on = MODS.filter(function (m) { return active[m]; });
    if (!on.length) return "No input, no summary. Switch a modality back on.";
    if (!active.text) {
      var nouns = { image: "figures", video: "video frames", audio: "sound" };
      return "Without the text, the model only sees " + joinList(on.map(function (m) { return nouns[m]; })) +
        ". The summary gets vague: “something about fused embeddings?”";
    }
    var verbs = { text: "read the paper", image: "study its figures", video: "watch the talk", audio: "listen to the narration" };
    var outp = active.image ? "a summary plus the figure that says it best" : (on.length === 1 ? "a plain text summary" : "a richer text summary");
    return "Zusheng Tan builds LLMs that " + joinList(on.map(function (m) { return verbs[m]; })) + (on.length > 1 ? ", and then" : " and then") + " answer with " + outp + ".";
  }
  function writeSummary() {
    if (!out) return;
    var text = summarize();
    srLive.textContent = text;
    clearInterval(typeTimer);
    if (ga) ga.classList.toggle("is-off", !active.image);
    if (ZT.reduced()) { out.textContent = text; return; }
    var i = 0;
    out.textContent = "";
    var caret = ZT.el("span", { class: "caret", "aria-hidden": "true" });
    var txt = document.createTextNode("");
    /* the untyped rest is laid out but invisible, so the sections below never move */
    var rest = ZT.el("span", { class: "untyped", "aria-hidden": "true", text: text });
    out.appendChild(txt); out.appendChild(caret); out.appendChild(rest);
    typeTimer = setInterval(function () {
      i += 2;
      txt.data = text.slice(0, i);
      rest.textContent = text.slice(i);
      if (i >= text.length) { clearInterval(typeTimer); setTimeout(function () { if (caret.parentNode) caret.parentNode.removeChild(caret); }, 900); }
    }, 16);
  }

  /* ---------- interaction ---------- */
  var chips = ZT.$$(".mod-chip");
  function setActive(m, on) {
    active[m] = on;
    chips.forEach(function (c) { if (c.getAttribute("data-mod") === m) c.setAttribute("aria-pressed", on ? "true" : "false"); });
    if (!on) tokens = tokens.filter(function (t) { return t.m !== m; });
    drawStatic();
    writeSummary();
    if (!running) { drawStill(); paintQ(); }
  }
  chips.forEach(function (c) {
    c.addEventListener("click", function () { var m = c.getAttribute("data-mod"); setActive(m, !active[m]); });
  });
  function laneAt(x, y) {
    if (!G) return null;
    for (var i = 0; i < G.lanes.length; i++) { var L = G.lanes[i]; if (x >= L.x - 4 && x <= L.x + L.w + 4 && y >= L.y - 4 && y <= L.y + L.h + 4) return L.m; }
    return null;
  }
  function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener("pointermove", function (e) {
    pointer = local(e);
    var l = laneAt(pointer.x, pointer.y);
    canvas.style.cursor = l ? "pointer" : "crosshair";
    if (l !== hoverLane) { hoverLane = l; drawStatic(); if (!running) draw(); }
  });
  canvas.addEventListener("pointerleave", function () {
    pointer = null;
    if (hoverLane) { hoverLane = null; drawStatic(); if (!running) draw(); }
  });
  canvas.addEventListener("click", function (e) {
    var p = local(e), l = laneAt(p.x, p.y);
    if (l) setActive(l, !active[l]);
  });

  /* ---------- lifecycle ---------- */
  function refresh() {
    readColors();
    layout();
    if (ZT.reduced()) { drawStill(); } else draw();
    paintQ();
  }
  if ("ResizeObserver" in window) {
    var rt = 0;
    new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(refresh, 60); }).observe(stage);
  } else window.addEventListener("resize", refresh);
  document.addEventListener("zt:theme", function () { readColors(); drawStatic(); if (!running) draw(); paintQ(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(canvas);
  } else { visible = true; }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawStatic(); if (!running) draw(); });

  refresh();
  writeSummary();
  start();
})();
