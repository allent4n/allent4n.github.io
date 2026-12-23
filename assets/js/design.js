/* Cover art: four streams, eight queries, one beam. */
(function () {
  "use strict";
  var cv = document.querySelector("[data-art=streams] .art"); if (!cv) return;
  var box = cv.parentElement, low = false, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = cv.getContext("2d"), base = document.createElement("canvas"), W, H, D, tall, threads = [], toks = [], raf = 0, on = false;
  var COL = ["#ffffff", "#ffd21a", "#ff6a4d", "#4deaff"];
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  /* (u,v): u runs along the flow 0..1, v across it 0..1 */
  function P(u, v) { return tall ? [v * W, u * H] : [u * W, v * H]; }
  function slotV(k) { var a = low ? LO : tall ? .1 : .485, b = low ? 1 - (1 - LO) * .16 : tall ? .9 : .815; return a + (b - a) * (k + .5) / 8; }
  var US, UB, VB, U0, LO, HB; /* LO..1: the strip under a page title */
  function bez(a, b, d, e, t) { var s = 1 - t; return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * d + t * t * t * e; }
  function at(th, t) { /* 0..1 stream → slot, 1..2 slot → beam end */
    if (t <= 1) { var wob = Math.sin(t * th.f + th.p) * th.w * (1 - t) * t * 4; return P(bez(U0, U0 + Math.min(.2, (US - U0) * .45), US - Math.min(.2, (US - U0) * .45), US, t), bez(th.v0, th.v0 + th.b, th.vs, th.vs, t) + wob); }
    t -= 1; return P(bez(US, US + (UB - US) * .55, UB - (UB - US) * .4, 1.04, t), bez(th.vs, th.vs, VB, VB, Math.min(1, t * 1.25)) + th.o * Math.min(1, t * 1.6));
  }
  function build() {
    D = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; tall = W < 901;
    cv.width = base.width = W * D; cv.height = base.height = H * D;
    HB = W < 760 ? 140 : 190; LO = 1 - HB / H; US = tall ? .43 : low ? .7 : .6; UB = tall ? .53 : low ? .84 : .76; VB = tall ? .5 : low ? (LO + 1) / 2 - .01 : .62; U0 = tall ? .245 : -.03;
    seed = 7; threads = []; toks = [];
    var n = tall ? 30 : 54;
    for (var m = 0; m < 4; m++) for (var i = 0; i < n; i++) {
      var q = rnd() < .8 ? m * 2 + (i % 2) : (rnd() * 8) | 0, lo = (tall ? .02 : low ? LO - .01 : .47) + m * (tall ? .25 : low ? (1 - LO) * .225 : .082), sp = tall ? .2 : low ? (1 - LO) * .22 : .085;
      threads.push({ m: m, v0: lo + rnd() * sp, b: (rnd() - .5) * .12 + (m - 1.5) * -.02, vs: slotV(q) + (rnd() - .5) * (tall ? .06 : low ? .02 : .024), f: 5 + rnd() * 5, p: rnd() * 6, w: (tall ? .05 : low ? .01 : .016) + rnd() * (low ? .02 : .025), o: (rnd() - .5) * (tall ? .13 : .035), q: q });
    }
    var g = base.getContext("2d"); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    threads.forEach(function (th) {
      g.beginPath(); for (var s = 0; s <= 100; s++) { var p = at(th, s / 100); s ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      g.strokeStyle = COL[th.m]; g.globalAlpha = th.m === 3 && COL[3].charAt(1) !== "4" ? .5 : .34 + rnd() * .4; g.lineWidth = .7 + rnd() * 1.1; g.stroke();
      g.beginPath(); for (s = 0; s <= 60; s++) { p = at(th, 1 + s / 60); s ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      g.strokeStyle = "#fff"; g.globalAlpha = .55; g.lineWidth = 1.6; g.stroke();
    });
    /* the beam */
    var bw = (tall ? W * .13 : low ? 30 : H * .05), a = P(UB + .02, VB), z = P(1.1, VB), gr = g.createLinearGradient(a[0], a[1], z[0], z[1]); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.45, "#fff");
    g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = bw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(z[0], z[1]); g.stroke();
    /* eight queries */
    for (var k = 0; k < 8; k++) { var s0 = P(US, slotV(k)), sw = tall ? W * .072 : low ? 24 : Math.max(18, H * .034), sh = tall ? 40 : low ? HB * .084 : H * .036, ww = tall ? sw : sw * 1.5, hh = tall ? 34 : sh; g.fillStyle = COL[k >> 1]; g.fillRect(s0[0] - ww / 2, s0[1] - hh / 2, ww, hh); g.lineWidth = 3; g.strokeStyle = getComputedStyle(box).backgroundColor; g.strokeRect(s0[0] - ww / 2, s0[1] - hh / 2, ww, hh); }
    var nt = tall ? 70 : 150; for (i = 0; i < nt; i++) { var th2 = threads[(rnd() * threads.length) | 0]; toks.push({ th: th2, t: rnd() * 2, s: .05 + rnd() * .06, ch: "abcdeghkmnoprstuwyz".charAt((rnd() * 19) | 0), r: rnd() }); }
  }
  function token(k) {
    var p = at(k.th, k.t), z = tall ? .8 : 1; c.fillStyle = c.strokeStyle = COL[k.th.m];
    if (k.t > 1) { c.fillStyle = "#fff"; c.beginPath(); c.arc(p[0], p[1], 2.6, 0, 7); c.fill(); return; }
    if (k.t > .97) return;
    c.save(); c.translate(p[0], p[1]); c.scale(z, z);
    if (k.th.m === 0) { c.font = "700 " + (17 + k.r * 12) + "px 'Source Serif 4', serif"; c.fillText(k.ch, -5, 6); }
    else if (k.th.m === 1) { var s = 11 + k.r * 8; c.fillRect(-s / 2, -s / 2, s, s); c.fillStyle = "rgba(20,20,120,.75)"; c.beginPath(); c.moveTo(-s / 2 + 2, s / 2 - 2); c.lineTo(-1, -s / 5); c.lineTo(s / 2 - 2, s / 2 - 2); c.fill(); }
    else if (k.th.m === 2) { c.lineWidth = 2; c.strokeRect(-9, -6, 18, 12); c.beginPath(); c.moveTo(-3, -3.5); c.lineTo(4, 0); c.lineTo(-3, 3.5); c.fill(); }
    else { for (var i = -2; i < 3; i++) { var h = 5 + 9 * Math.abs(Math.sin(i * 1.3 + k.r * 9 + k.t * 14)); c.fillRect(i * 4.5 - 1.2, -h / 2, 2.6, h); } }
    c.restore();
  }
  var last = 0;
  function frame(t) {
    var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(base, 0, 0); c.setTransform(D, 0, 0, D, 0, 0);
    toks.forEach(function (k) { k.t += k.s * dt * (k.t > 1 ? 2.4 : 1.5); if (k.t > 2) { k.t = 0; k.th = threads[(Math.random() * threads.length) | 0]; } token(k); });
    if (on) raf = requestAnimationFrame(frame);
  }
  function start() { build(); frame(last); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    start();
    if (!still) new IntersectionObserver(function (e) { var was = on; on = e[0].isIntersecting; if (on && !was) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(cv);
    var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (box.clientWidth !== W) { cancelAnimationFrame(raf); start(); } }, 160); });
  });
})();

/* Cover maps: the optimization map (Projects) and the federated learning map (Publications & Lab).
   Both use one sea and one height function, so the three covers read as one set. */
(function () {
  "use strict";
  var box = document.querySelector("[data-art=map], [data-art=fl]"); if (!box) return;
  var FL = box.dataset.art === "fl", art = box.querySelector(".art"), top = box.querySelector(".agents"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nodes = [].slice.call(box.querySelectorAll(".peak, .site")), INK = "#11122b", SANS = "'Barlow Condensed', sans-serif";
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  var SEA = ["#161cc0", "#181fca", "#1b22d6", "#1e2bdf", "#2438e7", "#2c4bee", "#3a6bf4", "#58a2fa"].map(rgb);
  var LAND = FL ? [["#ffe685", "#ffdb4d", "#ffd21a", "#ffb82c", "#ff983c", "#ff7a46", "#f0475a"], ["#ffc4b3", "#ff9f87", "#ff8166", "#ff6a4d", "#f0475a", "#d9306a", "#b8226f"], ["#b8f6ff", "#83f0ff", "#4deaff", "#2ad0f5", "#17aee6", "#0f8ad0", "#0a66b0"], ["#f3f4ff", "#dde0ff", "#c2c8ff", "#a5adff", "#8791ff", "#6a74f5", "#4f58e2"], ["#ffc6de", "#ff9cc8", "#fb74b0", "#ec4f97", "#d9306a", "#b8226f", "#961a70"]].map(function (r) { return r.map(rgb); })
    : [["#ffe58c", "#ffdb57", "#ffd21a", "#ffbd28", "#ffa336", "#ff8740", "#ff6a4d", "#f65354", "#e83c60", "#cf2b6b", "#b0206f", "#8f1a6b", "#74145f"].map(rgb)];

  /* ---- height function ---- */
  function hash(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
  function fbm(x, y) { return vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1 + 3) * .28 + vn(x * 4.3 + 1, y * 4.3 + 9) * .17 - .5; }
  function warp(x, y, u, k) { return fbm(x / u * 4.2 + k * 31, y / u * 4.2 + k * 17) * u * .11; }
  function field(P, u, spread) {
    var s = u * .062, b = u * spread;
    return function (x, y) {
      var wx = x + warp(x, y, u, 0), wy = y + warp(x, y, u, 1), v = -.62 + fbm(x / u * 2.6 + 5, y / u * 2.6) * .62, m = 0;
      for (var i = 0; i < P.length; i++) { var dx = wx - P[i].x, dy = wy - P[i].y, d = dx * dx + dy * dy, k = P[i].s || 1; m += Math.exp(-d / (2 * b * b * k * k)) * .62; v += Math.exp(-d / (2 * s * s * k * k)) * P[i].a * (FL ? .72 : 1.02); }
      return v + 1.05 * (1 - Math.exp(-m * 1.15));
    };
  }
  function summit(q, u) { var x = q.x, y = q.y; for (var i = 0; i < 12; i++) { var a = q.x - warp(x, y, u, 0), b = q.y - warp(x, y, u, 1); x = (x + a) / 2; y = (y + b) / 2; } return [x, y]; }

  /* ---- stepped tints with contour lines; `off` greys an island that has left the federation ---- */
  var W, H, D, Z, tall, U, P, Q, F, STEP = .1;
  function paint() {
    var d = Math.min(devicePixelRatio || 1, 1.6), w = Math.round(W * d), h = Math.round(H * d), q = 3, gw = Math.ceil(W / q) + 3, gh = Math.ceil(H / q) + 3, g = new Float32Array(gw * gh), own = new Uint8Array(gw * gh), i, j;
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) { var X = (i - 1) * q, Y = (j - 1) * q; g[j * gw + i] = F(X, Y); if (FL) { var bd = 1e12, bi = 0; for (var n = 0; n < Q.length; n++) { var dd = (Q[n].x - X) * (Q[n].x - X) + (Q[n].y - Y) * (Q[n].y - Y); if (dd < bd) { bd = dd; bi = Q[n].o; } } own[j * gw + i] = bi; } }
    art.width = w; art.height = h; var c = art.getContext("2d"), im = c.createImageData(w, h), px = im.data, k = 0;
    function tint(v, o) { var n = Math.floor(v / STEP); if (n < 0) return SEA[Math.max(0, n + 8)]; var R = LAND[FL ? o : 0]; return R[Math.min(R.length - 1, FL ? Math.floor(n * .72) : n)]; }
    for (var y = 0; y < h; y++) { var gy = y / d / q + 1, y0 = gy | 0, fy = gy - y0;
      for (var x = 0; x < w; x++, k += 4) {
        var gx = x / d / q + 1, x0 = gx | 0, fx = gx - x0, o = y0 * gw + x0, a = g[o], b = g[o + 1], cc = g[o + gw], e = g[o + gw + 1];
        var v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + e * fx) * fy, sx = ((b - a) * (1 - fy) + (e - cc) * fy) / q / d, sy = ((cc - a) * (1 - fx) + (e - b) * fx) / q / d, sl = Math.sqrt(sx * sx + sy * sy) + 1e-6;
        var m = Math.round(v / STEP), dist = Math.abs(v - m * STEP) / sl, id = own[o], T = tint(v - sl * .5, id), B = tint(v + sl * .5, id), t = T === B ? 0 : Math.min(1, Math.max(0, .5 + (v - m * STEP) / sl));
        var sh = v < 0 ? 1 : 1 + Math.max(-.08, Math.min(.07, -(sx * .8 + sy) * d * 7)), wd = m === 0 ? 1.1 : m % 5 === 0 ? .7 : .3, ln = Math.max(0, Math.min(1, wd * d + .5 - dist)) * (m === 0 ? .85 : v < 0 ? .26 : m % 5 === 0 ? .5 : .28);
        var lr = v < -.02 ? 150 : 30, lg = v < -.02 ? 190 : 18, lb = v < -.02 ? 255 : 90, r = (T[0] + (B[0] - T[0]) * t) * sh, gr = (T[1] + (B[1] - T[1]) * t) * sh, bl = (T[2] + (B[2] - T[2]) * t) * sh;
        if (FL && v > 0 && P[id].off) { var gy2 = r * .3 + gr * .55 + bl * .15; r = gy2 * .42 + 28; gr = gy2 * .42 + 40; bl = gy2 * .42 + 130; }
        px[k] = r + (lr - r) * ln; px[k + 1] = gr + (lg - gr) * ln; px[k + 2] = bl + (lb - bl) * ln; px[k + 3] = 255;
      } }
    c.putImageData(im, 0, 0);
  }

  function layout() {
    W = box.clientWidth; H = box.clientHeight; tall = W < 901; D = Math.min(devicePixelRatio || 1, 2);
    var bt = box.getBoundingClientRect().top; Z = { t: box.querySelector(".mast").getBoundingClientRect().bottom - bt, b: box.querySelector(".lines").getBoundingClientRect().top - bt };
    U = tall ? Math.min(W * (FL ? .86 : 1), (Z.b - Z.t) * (FL ? .86 : 1)) : Math.min(H * (FL ? .74 : .98), W * .5);
    P = nodes.map(function (n, i) { var q = (tall ? n.dataset.t : n.dataset.w).split(",").map(Number); return { x: q[0] * W, y: tall ? Z.t + q[1] * (Z.b - Z.t) : q[1] * H, a: FL ? [1.05, .95, 1, 1.1, .55][i] : +n.dataset.a, s: FL ? [1.08, .98, .98, 1.12, .74][i] : 1, off: n.getAttribute("aria-pressed") === "false" }; });
    Q = P;
    /* a few small hills give each site a coastline of its own */
    if (FL) Q = P.concat.apply(P.map(function (p, i) { p.o = i; return p; }), P.map(function (p, i) { return [[-.13, .07], [.12, -.08], [.07, .13], [-.06, -.13]].slice(i === 4 ? 2 : 0).map(function (o, j) { var k = (i * 3 + j * 5) % 4 / 4 * .5 + .75, f = i % 2 ? -1 : 1; return { x: p.x + o[0] * U * k * f * 1.25, y: p.y + o[1] * U * k * (i === 1 ? .55 : 1), a: .18 + .1 * ((i + j) % 3), s: i === 4 ? .5 : .62, o: i }; }); }));
    F = field(Q, U, FL ? .098 : .11); paint();
    nodes.forEach(function (n, i) { var q = summit(P[i], U); P[i].sx = q[0]; P[i].sy = q[1]; n.style.left = q[0].toFixed(1) + "px"; n.style.top = q[1].toFixed(1) + "px"; });
    top.width = W * D; top.height = H * D; g2 = top.getContext("2d"); g2.setTransform(D, 0, 0, D, 0, 0);
  }
  var g2, raf = 0, on = false, sim;
  function dot(x, y, r) { g2.beginPath(); g2.arc(x, y, r, 0, 6.3); g2.fillStyle = "#fff"; g2.fill(); g2.lineWidth = 1.8; g2.strokeStyle = INK; g2.stroke(); }

  /* ================= Projects: differential evolution on the map ================= */
  function evolve() {
    var N = tall ? 34 : 60, pop, gen, t0, GEN = 620, wait = 0;
    var nb = box.querySelector(".oncover"), N0 = nb.offsetWidth ? { l: nb.offsetLeft - 16, r: nb.offsetLeft + nb.offsetWidth, b: nb.offsetTop + nb.offsetHeight + 12 } : null;
    function dead(x, y) { return N0 && x > N0.l && y < N0.b; }
    var Y0 = tall ? Z.t : H * .3, Y1 = Z.b - 10;
    function seed(x, y) { gen = 0; t0 = 0; wait = 0; pop = []; for (var i = 0; i < N; i++) { var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * U * .17, px = x == null ? Math.random() * W : x + Math.cos(a) * r, py = y == null ? Y0 + Math.random() * (Y1 - Y0) : y + Math.sin(a) * r; if (x == null && (dead(px, py) || F(px, py) < -.45)) { i--; continue; } pop.push({ x: px, y: py, ox: px, oy: py, v: F(px, py), tr: [] }); } }
    function step() {
      gen++; pop.forEach(function (p) { p.ox = p.x; p.oy = p.y; });
      for (var i = 0; i < N; i++) { var a = pop[(Math.random() * N) | 0], b = pop[(Math.random() * N) | 0], o = pop[i], K = .05 + Math.random() * .13, j = U * .06 * Math.pow(.955, gen), x = o.x + K * (a.x - b.x) * Math.pow(.93, gen) + (Math.random() - .5) * j, y = o.y + K * (a.y - b.y) * Math.pow(.93, gen) + (Math.random() - .5) * j; if (dead(x, y)) continue; if (x < 12 || y < 12 || x > W - 12 || y > (tall ? Z.b - 10 : H - 12)) continue; var v = F(x, y); if (v > o.v) { o.x = x; o.y = y; o.v = v; } }
      pop.forEach(function (p) { if (p.x !== p.ox || p.y !== p.oy) { p.tr.push([p.ox, p.oy]); if (p.tr.length > 3) p.tr.shift(); } else if (p.tr.length) p.tr.shift(); });
    }
    function draw(k) {
      g2.clearRect(0, 0, W, H); k = k * k * (3 - 2 * k);
      pop.forEach(function (p) { var x = p.ox + (p.x - p.ox) * k, y = p.oy + (p.y - p.oy) * k; if (p.tr.length) { g2.beginPath(); g2.moveTo(p.tr[0][0], p.tr[0][1]); p.tr.forEach(function (q) { g2.lineTo(q[0], q[1]); }); g2.lineTo(x, y); g2.strokeStyle = "rgba(255,255,255,.7)"; g2.lineWidth = 1.5; g2.stroke(); } });
      pop.forEach(function (p) { dot(p.ox + (p.x - p.ox) * k, p.oy + (p.y - p.oy) * k, tall ? 3.4 : 4.4); });
    }
    seed();
    return {
      frame: function (t) { if (still) { while (gen < 24) step(); draw(1); return; } if (!t0) t0 = t; var k = (t - t0) / GEN; if (gen >= 64) { if (!wait) wait = t; draw(1); if (t - wait > 5000) seed(); return; } if (k >= 1) { step(); t0 = t; k = 0; } draw(k); },
      drop: function (x, y) { seed(x, y); }, pause: function () { t0 = 0; }
    };
  }

  /* ================= Publications & Lab: a federated round, over and over ================= */
  function federate() {
    var S = tall ? [.5 * W, Z.t + .43 * (Z.b - Z.t)] : [.505 * W, .625 * H], R = tall ? 34 : Math.min(50, H * .058), T = [2.6, 2.6, 1.3, 2.2], CAP = ["Each site trains on its own data", "Encrypted updates travel to the server", "The server averages what it cannot read", "Everyone gets the better model"], HEX = "0123456789abcdef";
    var seed = 11, base = document.createElement("canvas"), t0 = 0, round = 1, phase = 0, col = LAND.map(function (r, i) { return "rgb(" + (i === 3 ? [255, 255, 255] : r[i === 4 ? 2 : 3]).join() + ")"; });
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    /* bundles of threads, each its own bezier from summit to server */
    var B = P.map(function (p, i) {
      var dx = S[0] - p.sx, dy = S[1] - p.sy, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, bow = (tall ? .12 : .16) * L * (tall ? [1, -1, 1, 1, -1] : [1, -1, 1, -1, -1])[i], th = [], a0 = Math.atan2(-dy, -dx);
      for (var k = 0; k < (tall ? 12 : 22); k++) { var o = (rnd() - .5) * (tall ? 34 : 74), e = a0 + (rnd() - .5) * .8; th.push([p.sx, p.sy, p.sx + dx * .33 + nx * (bow + o), p.sy + dy * .33 + ny * (bow + o), p.sx + dx * .7 + nx * (bow * .8 + o * .7), p.sy + dy * .7 + ny * (bow * .8 + o * .7), S[0] + Math.cos(e) * R * 1.35, S[1] + Math.sin(e) * R * 1.35, .5 + rnd() * .5]); }
      return th;
    });
    var walkers = P.map(function () { return []; });
    function scatter() { walkers = P.map(function (p, i) { var n = i === 4 ? 4 : tall ? 7 : 11, a = []; for (var k = 0; k < n; k++) { var an = rnd() * 6.283, r = U * .095 * p.s * (.55 + rnd() * .5) * Math.max(.35, 1 - round * .06), x = p.sx + Math.cos(an) * r, y = p.sy + Math.sin(an) * r; a.push({ x: x, y: y, hx: x, hy: y }); } return a; }); }
    function bz(b, t) { var s = 1 - t, a = s * s * s, c = 3 * s * s * t, d = 3 * s * t * t, e = t * t * t; return [a * b[0] + c * b[2] + d * b[4] + e * b[6], a * b[1] + c * b[3] + d * b[5] + e * b[7]]; }
    function lines() {
      base.width = W * D; base.height = H * D; var g = base.getContext("2d"); g.setTransform(D, 0, 0, D, 0, 0);
      B.forEach(function (th, i) { th.forEach(function (b) { g.beginPath(); g.moveTo(b[0], b[1]); g.bezierCurveTo(b[2], b[3], b[4], b[5], b[6], b[7]); g.strokeStyle = P[i].off ? "#9aa4ff" : col[i]; g.globalAlpha = P[i].off ? .16 : .3 + b[8] * .4; g.lineWidth = .7 + b[8] * .9; if (P[i].off) g.setLineDash([3, 6]); else g.setLineDash([]); g.stroke(); }); });
    }
    function server(k) {
      var act = P.map(function (p, i) { return i; }).filter(function (i) { return !P[i].off; }), n = act.length || 1, gap = .07, x = S[0], y = S[1], pulse = phase === 2 ? Math.sin(k * Math.PI) : 0;
      if (phase === 3) for (var r = 0; r < 2; r++) { var q = Math.max(0, k * 1.2 - r * .22); if (q > 0 && q < 1) { g2.beginPath(); g2.arc(x, y, R * (1.4 + q * 2.1), 0, 6.3); g2.strokeStyle = "rgba(255,255,255," + .75 * (1 - q) + ")"; g2.lineWidth = 3; g2.stroke(); } }
      g2.beginPath(); g2.arc(x, y, R * 1.42, 0, 6.3); g2.fillStyle = "#1b22d6"; g2.fill();
      act.forEach(function (i, j) { var a = -Math.PI / 2 + j * 6.283 / n, b = a + 6.283 / n - (n > 1 ? gap * 2 : 0), fill = phase === 0 ? 0 : phase === 1 ? Math.max(0, Math.min(1, k * 1.5 - .5)) : phase === 2 ? 1 : Math.max(0, 1 - k * 2); g2.lineWidth = R * .3; g2.beginPath(); g2.arc(x, y, R * 1.17, a + gap, b + gap); g2.strokeStyle = "rgba(255,255,255,.22)"; g2.stroke(); if (fill > 0) { g2.beginPath(); g2.arc(x, y, R * 1.17, a + gap, a + gap + (b - a) * fill); g2.strokeStyle = col[i]; g2.stroke(); } });
      g2.beginPath(); g2.arc(x, y, R * (.86 + pulse * .09), 0, 6.3); g2.fillStyle = "#fff"; g2.fill();
      var z = R * .42; g2.fillStyle = INK; g2.fillRect(x - z, y - z * .2, z * 2, z * 1.45); g2.strokeStyle = INK; g2.lineWidth = z * .32; g2.beginPath(); g2.arc(x, y - z * .2, z * .62, Math.PI, 0); g2.stroke(); g2.fillStyle = "#ffd21a"; g2.beginPath(); g2.arc(x, y + z * .42, z * .24, 0, 6.3); g2.fill();
      g2.textAlign = "center"; g2.textBaseline = "alphabetic"; g2.lineJoin = "round"; g2.strokeStyle = "#1b22d6"; g2.lineWidth = 6;
      var cy = y + R * 1.42 + (tall ? 20 : 26); g2.font = "700 " + (tall ? 18 : 22) + "px " + SANS; g2.strokeText("Round " + round, x, cy); g2.fillStyle = "#ffd21a"; g2.fillText("Round " + round, x, cy); g2.font = "600 " + (tall ? 15 : 18) + "px " + SANS; g2.strokeText(CAP[phase], x, cy + (tall ? 18 : 22)); g2.fillStyle = "#fff"; g2.fillText(CAP[phase], x, cy + (tall ? 18 : 22));
    }
    function draw(k, t) {
      g2.clearRect(0, 0, W, H); g2.drawImage(base, 0, 0, W, H); g2.globalAlpha = 1;
      walkers.forEach(function (a, i) { if (P[i].off) return; a.forEach(function (d) { var e = phase === 0 ? k * k * (3 - 2 * k) : phase === 3 ? 1 - Math.max(0, k * 1.6 - .6) : 1, z = .82 * e; dot(d.hx + (P[i].sx - d.hx) * z, d.hy + (P[i].sy - d.hy) * z, tall ? 3 : 3.8); }); });
      if (phase === 1 || phase === 3) B.forEach(function (th, i) { if (P[i].off) return; th.forEach(function (b, j) {
        if (j % (tall ? 2 : 3)) return; var q = k * 1.9 - (j / th.length) * .85; if (q <= .03 || q >= .97) return; var p = bz(b, phase === 1 ? q : 1 - q);
        if (phase === 3) { g2.beginPath(); g2.arc(p[0], p[1], tall ? 2.4 : 3.2, 0, 6.3); g2.fillStyle = "#fff"; g2.fill(); return; }
        var z = tall ? 5 : 7; g2.fillStyle = col[i]; g2.fillRect(p[0] - z, p[1] - z, z * 2, z * 2); g2.fillStyle = INK; g2.font = "700 " + (tall ? 10 : 14) + "px " + SANS; g2.textAlign = "center"; g2.textBaseline = "middle"; g2.fillText(HEX.charAt((Math.floor(t / 90) + j * 7 + i * 3) % 16), p[0], p[1] + .5);
      }); });
      server(k);
    }
    scatter(); lines();
    return {
      frame: function (t) { if (still) { phase = 1; draw(.62, 0); return; } if (!t0) t0 = t; var k = (t - t0) / 1000 / T[phase]; if (k >= 1) { t0 = t; k = 0; phase = (phase + 1) % 4; if (!phase) { round = round % 20 + 1; scatter(); } } draw(k, t); },
      toggle: function (i, off) { if (off && P.filter(function (p) { return !p.off; }).length <= 1) return false; P[i].off = off; paint(); lines(); return true; }, pause: function () { t0 = 0; }
    };
  }

  function loop(t) { raf = 0; if (!on) return; sim.frame(t); raf = requestAnimationFrame(loop); }
  function start() { layout(); sim = FL ? federate() : evolve(); sim.frame(0); if (on && !raf) raf = requestAnimationFrame(loop); }
  function poke() { if (still) sim.frame(0); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    start(); box.classList.add("is-ready");
    if (!still) new IntersectionObserver(function (e) { on = e[0].isIntersecting; sim.pause(); if (on && !raf) raf = requestAnimationFrame(loop); }).observe(box);
    var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (box.clientWidth !== W || Math.abs(box.clientHeight - H) > 90) start(); }, 180); });
  });
  if (FL) nodes.forEach(function (n, i) { n.addEventListener("click", function () { var off = n.getAttribute("aria-pressed") === "true"; if (!sim || !sim.toggle(i, off)) return; n.setAttribute("aria-pressed", off ? "false" : "true"); poke(); }); });
  else {
    box.addEventListener("click", function (e) { if (e.target.closest("a, button") || !sim) return; var r = box.getBoundingClientRect(); sim.drop(e.clientX - r.left, e.clientY - r.top); poke(); });
    document.getElementById("reseed").addEventListener("click", function () { sim.drop(); poke(); });
  }
})();

/* Class videos: when YouTube doesn't start (some networks get a "sign in" screen), offer a window of its own. */
(function () {
  "use strict";
  var dlg = document.getElementById("videoDialog"), frame = document.getElementById("videoFrame"), help = document.getElementById("videoHelp"), link = document.getElementById("videoLink"); if (!dlg || !help) return;
  var YT = "https://www.youtube.com", timer = 0, ask = 0, playing = false;
  function stop() { clearTimeout(timer); clearInterval(ask); }
  function show() { if (!playing) help.hidden = false; }
  document.addEventListener("zt:lesson", function () {
    stop(); playing = false; help.hidden = true; var f = frame.querySelector("iframe"), n = 0;
    ask = setInterval(function () { if (!f.contentWindow || ++n > 40) return clearInterval(ask); f.contentWindow.postMessage('{"event":"listening","id":"zt","channel":"widget"}', YT); }, 250);
    timer = setTimeout(show, 7000);
  });
  addEventListener("message", function (e) {
    if (e.origin !== YT) return; var f = frame.querySelector("iframe"), d; if (!f || e.source !== f.contentWindow) return;
    try { d = JSON.parse(e.data); } catch (x) { return; }
    if (d.event === "onError") { clearTimeout(timer); show(); }
    var s = d.info && d.info.playerState; if (s === 1) { playing = true; stop(); help.hidden = true; }
  });
  dlg.addEventListener("close", stop);
  link.addEventListener("click", function (e) {
    var w = Math.min(1120, screen.availWidth - 40), h = Math.min(720, screen.availHeight - 60), win = window.open(link.href, "zt-lesson", "popup,width=" + w + ",height=" + h + ",left=" + Math.round((screen.availWidth - w) / 2) + ",top=" + Math.round((screen.availHeight - h) / 2));
    if (!win) return; /* pop-ups blocked: the link opens a tab instead */
    e.preventDefault(); win.focus(); stop(); dlg.close();
  });
})();

/* Research panels: small live drawings, one per field. */
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, mix = function (a, b, t) { return a + (b - a) * t; };
  function fit(cv) {
    var r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
    var x = cv.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0);
    return { x: x, W: r.width, H: r.height };
  }
  /* run draw(t) only while the canvas is on screen */
  function loop(cv, setup, draw) {
    var s = null, vis = false, raf = 0, t0 = performance.now();
    function size() { s = setup(fit(cv)); draw(s, still ? 6 : (performance.now() - t0) / 1000); }
    function tick(n) { raf = 0; if (!vis) return; draw(s, (n - t0) / 1000); raf = requestAnimationFrame(tick); }
    size();
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(cv); else addEventListener("resize", size);
    if (document.fonts) document.fonts.ready.then(size);
    if (still) return size;
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }).observe(cv);
    return size;
  }

  /* ================= panel drawings ================= */
  var rnd = function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  var VIS = {
    /* LENS: paper sections matched to talk segments */
    lens: [function (g) { return g; }, function (g, t) {
      var x = g.x, W = g.W, H = g.H, C = ["#1b22d6", "#e6a400", "#ff6a4d", "#0091a8"], seg = [[0, .2], [.2, .52], [.52, .84], [.84, 1]]; x.clearRect(0, 0, W, H);
      var ph = (t * .07) % 1, act = 0; seg.forEach(function (s, i) { if (ph >= s[0] && ph < s[1]) act = i; });
      var pw = Math.min(W * .26, 170), px = W * .07, py = 26, phh = H - 52; x.fillStyle = "#fff"; x.fillRect(px, py, pw, phh);
      var vx = px + pw + W * .13, vw = W * .94 - vx, vy = H * .2, vh = H * .36, ty = H * .74;
      seg.forEach(function (s, i) {
        var y = py + 14 + i * (phh - 18) / 4, on = i === act; x.fillStyle = C[i]; x.globalAlpha = on ? 1 : .32; x.fillRect(px + 14, y, pw * .42, 7);
        for (var k = 0; k < 4; k++) { x.fillRect(px + 14, y + 15 + k * 9, (pw - 28) * [1, .94, 1, .6][k], 3); }
        var sx = vx + s[0] * vw, sw = (s[1] - s[0]) * vw - 4; x.fillRect(sx, ty, sw, 22);
        x.globalAlpha = on ? .22 : .06; x.beginPath(); x.moveTo(px + pw, y - 4); x.lineTo(sx, ty); x.lineTo(sx + sw, ty); x.lineTo(px + pw, y + 48); x.fill(); x.globalAlpha = 1;
      });
      /* the talk frame: slide and speaker */
      var fw = Math.min(vw, vh * 1.78), fx = vx + (vw - fw); x.fillStyle = "#11122b"; x.fillRect(fx, vy - H * .1, fw, vh + H * .1); var fy = vy - H * .1, fh = vh + H * .1; x.fillStyle = "#fff"; x.fillRect(fx + 12, fy + 12, fw * .64, fh - 24);
      x.fillStyle = C[act]; x.fillRect(fx + 24, fy + 24, fw * .3, 8); for (var b = 0; b < 5; b++) { var bh = (fh - 78) * (.35 + .6 * Math.abs(Math.sin(b * 1.7 + act * 2))); x.fillRect(fx + 26 + b * fw * .11, fy + fh - 24 - bh, fw * .07, bh); }
      x.fillStyle = "#cfd8ee"; x.beginPath(); x.arc(fx + fw * .85, fy + fh * .44 + Math.sin(t * 2) * 1.5, fw * .055, 0, 7); x.fill(); x.beginPath(); x.ellipse(fx + fw * .85, fy + fh, fw * .11, fh * .36, 0, Math.PI, 0); x.fill();
      x.fillStyle = "#11122b"; var hx = vx + ph * vw; x.fillRect(hx - 1.5, ty - 10, 3, 42); x.beginPath(); x.moveTo(hx - 8, ty - 18); x.lineTo(hx + 8, ty - 18); x.lineTo(hx, ty - 6); x.fill();
    }],
    /* differential evolution with niching on Himmelblau's function: it really runs */
    evo: [function (g) {
      var im = document.createElement("canvas"), n = 150, m = Math.round(n * g.H / g.W); im.width = n; im.height = m; var q = im.getContext("2d"), d = q.createImageData(n, m);
      g.f = function (a, b) { return Math.pow(a * a + b - 11, 2) + Math.pow(a + b * b - 7, 2); }; g.sx = 5.6 * g.W / g.H; g.sy = 5.6;
      if (g.sx < 5.4) { g.sy = 5.4 * g.H / g.W; g.sx = 5.4; }
      var pal = [[116, 20, 95], [184, 34, 111], [240, 71, 90], [255, 122, 70], [255, 184, 44], [255, 219, 77], [255, 240, 184]];
      var W2 = Math.round(g.W), H2 = Math.round(g.H); im.width = W2; im.height = H2; d = q.createImageData(W2, H2);
      for (var j = 0; j < H2; j++) for (var i = 0; i < W2; i++) { var v = Math.log(1 + g.f((i / W2 * 2 - 1) * g.sx, (1 - j / H2 * 2) * g.sy)) / 6.9 * 7, c = pal[Math.max(0, Math.min(6, Math.floor(v)))], k = (j * W2 + i) * 4; d.data[k] = c[0]; d.data[k + 1] = c[1]; d.data[k + 2] = c[2]; d.data[k + 3] = 255; }
      q.putImageData(d, 0, 0); g.im = im; g.r = rnd(9); g.gen = -1; return g;
    }, function (g, t) {
      var x = g.x, step = Math.floor(t * 5), r = g.r;
      function init() { g.p = []; for (var i = 0; i < 46; i++) { var a = (r() * 2 - 1) * g.sx, b = (r() * 2 - 1) * g.sy; g.p.push({ a: a, b: b, f: g.f(a, b), x: a, y: b }); } g.n = 0; }
      if (!g.p || g.n > 75) init();
      var runs = still ? 26 : (step !== g.gen ? 1 : 0); g.gen = step;
      while (runs--) { g.n++; for (var i = 0; i < g.p.length; i++) { var p = g.p[i], o = g.p.map(function (q) { return [Math.hypot(q.a - p.a, q.b - p.b), q]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(1, 9), A = o[Math.floor(r() * 8)][1], B = o[Math.floor(r() * 8)][1], D = o[Math.floor(r() * 8)][1]; var a = A.a + .5 * (B.a - D.a), b = A.b + .5 * (B.b - D.b), f = g.f(a, b); if (f < p.f) { p.a = a; p.b = b; p.f = f; } } }
      x.drawImage(g.im, 0, 0, g.W, g.H);
      g.p.forEach(function (p) { p.x += (p.a - p.x) * (still ? 1 : .12); p.y += (p.b - p.y) * (still ? 1 : .12); var X = (p.x / g.sx + 1) / 2 * g.W, Y = (1 - p.y / g.sy) / 2 * g.H; x.beginPath(); x.arc(X, Y, 5.4, 0, 7); x.fillStyle = "#11122b"; x.fill(); x.lineWidth = 2; x.strokeStyle = "#fff"; x.stroke(); });
    }],
    /* five sites, one server, ciphertext on the wires */
    fed: [function (g) { return g; }, function (g, t) {
      var x = g.x, W = g.W, H = g.H, cx = W / 2, cy = H * .32, R = Math.min(W, H); x.clearRect(0, 0, W, H); var hex = "0123456789abcdef", per = 5.2, k = (t % per) / per, up = k < .5;
      for (var i = 0; i < 5; i++) {
        var sx = W * (.12 + i * .19), sy = H * (.8 + (i % 2) * .04), dx = cx - sx, dy = cy - sy, len = Math.hypot(dx, dy); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx, sy); x.lineTo(cx, cy); x.stroke();
        var q = up ? Math.max(0, Math.min(1, k * 2.4 - i * .05)) : 1 - Math.max(0, Math.min(1, (k - .5) * 2.4 - .05));
        x.font = "700 17px 'Barlow Condensed', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        for (var j = 0; j < 7; j++) { var z = Math.max(0, Math.min(1, q - j * .035 * (up ? 1 : -1))); if (z > .1 && z < .84) { x.fillStyle = up ? "#ffd21a" : "#fff"; var ch = up ? hex.charAt(Math.floor(t * 9 + j * 7 + i * 3) % 16) : "●"; x.fillText(ch, sx + dx * z, sy + dy * z); } }
        x.fillStyle = "#fff"; x.fillRect(sx - 25, sy - 23, 50, 46); x.strokeStyle = "#007552"; x.lineWidth = 2; x.beginPath(); for (var u = 0; u <= 36; u += 2) { var yy = sy + Math.sin(u * .42 + t * 2.4 + i * 2) * 6 * (1 + .5 * Math.sin(u * .19 + i)); u ? x.lineTo(sx - 18 + u, yy) : x.moveTo(sx - 18, yy); } x.stroke();
      }
      x.fillStyle = "#ffd21a"; x.beginPath(); var r = R * .14; for (var a = 0; a < 6; a++) { var q2 = a * Math.PI / 3 + Math.PI / 6; x.lineTo(cx + Math.cos(q2) * r, cy + Math.sin(q2) * r); } x.closePath(); x.fill();
      x.fillStyle = "#11122b"; x.fillRect(cx - r * .36, cy - r * .1, r * .72, r * .54); x.strokeStyle = "#11122b"; x.lineWidth = r * .12; x.beginPath(); x.arc(cx, cy - r * .1, r * .24, Math.PI, 0); x.stroke();
    }],
    /* hosts and guests; heavier links win attention in turn */
    graph: [function (g) {
      var r = rnd(41), n = []; for (var i = 0; i < 26; i++) { var c = i % 2, px, py, ok, tries = 0; do { px = .06 + r() * .88; py = .1 + r() * .8; ok = n.every(function (m) { return Math.hypot((m.x - px) * g.W, (m.y - py) * g.H) > Math.min(58, g.W / 9); }); } while (!ok && ++tries < 80); n.push({ x: px, y: py, c: c, s: 7 + r() * 9 }); }
      var e = []; n.forEach(function (a, i) { n.map(function (b, j) { return [Math.hypot((a.x - b.x) * g.W, (a.y - b.y) * g.H), j]; }).sort(function (p, q) { return p[0] - q[0]; }).slice(1, 4).forEach(function (q) { if (i < q[1] || r() > .5) e.push([i, q[1], r()]); }); }); g.n = n; g.e = e; return g;
    }, function (g, t) {
      var x = g.x, W = g.W, H = g.H, f = Math.floor(t / 1.7) * 7 % g.n.length, k = (t % 1.7) / 1.7; x.clearRect(0, 0, W, H);
      var pos = g.n.map(function (a, i) { return [a.x * W + Math.sin(t * .5 + i) * 5, a.y * H + Math.cos(t * .43 + i * 2) * 5]; }), near = {}; near[f] = 1;
      g.e.forEach(function (e) { var hit = e[0] === f || e[1] === f; if (hit) near[e[0]] = near[e[1]] = 1; x.strokeStyle = hit ? "#c98500" : "rgba(120,80,0,.32)"; x.lineWidth = hit ? 2 + 7 * e[2] * Math.sin(Math.PI * k) : 1.3; x.beginPath(); x.moveTo(pos[e[0]][0], pos[e[0]][1]); x.lineTo(pos[e[1]][0], pos[e[1]][1]); x.stroke(); });
      g.n.forEach(function (a, i) { var s = a.s + (i === f ? 5 * Math.sin(Math.PI * k) : 0); x.fillStyle = near[i] ? (a.c ? "#c98500" : "#11122b") : (a.c ? "#e8b23c" : "#8a7a5c"); x.beginPath(); a.c ? x.arc(pos[i][0], pos[i][1], s, 0, 7) : x.rect(pos[i][0] - s * .88, pos[i][1] - s * .88, s * 1.76, s * 1.76); x.fill(); });
    }]
  };
  document.querySelectorAll("[data-vis]").forEach(function (c) { var v = VIS[c.dataset.vis]; loop(c, v[0], v[1]); });
})();
