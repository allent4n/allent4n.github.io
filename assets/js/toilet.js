/* Smart Toilet simulator: a toy predictive-maintenance loop with synthetic data.
   Each sensor follows a daily usage pattern plus noise. A fault adds a slow
   drift towards the safe limit. With the AI on, a trend forecast of the last
   12 hours (standing in for the project's deep learning model) predicts when a
   reading will cross the limit and sends a work order in time. With the AI
   off, the fault is found only when the part fails and someone complains. */
(function () {
  "use strict";
  var ZT = window.ZT;
  var plan = document.getElementById("wcPlan"), chart = document.getElementById("wcChart");
  if (!ZT || !plan || !chart) return;
  var S = ZT.svg, el = ZT.el;
  var $ = function (id) { return document.getElementById(id); };
  var root = $("wcSim");

  /* ---------- model of the restroom ---------- */
  var STEP = 0.25;          /* hours per sample */
  var KEEP = 48;            /* hours of history kept */
  var VIEW = 36, AHEAD = 24; /* chart window: past and forecast hours */
  var LOOK = 12;            /* hours the forecast looks back */
  var RESPONSE = 6;         /* hours for a technician to arrive */
  var REPAIR = 1;           /* hours on site */
  /* The four kinds of sensor in the restroom: ventilation (airflow from the
     exhaust fans), temperature, ammonia and humidity. dir: -1 means trouble
     shows up as a reading falling towards a safe minimum. */
  var STUFFY = "Complaint: <em>“It's stuffy and it smells in here.”</em>";
  var MODS = [
    { id: "vent", name: "Fan A", label: "Fan A · ventilation", title: "Ventilation · fan A airflow", site: "Fan A", kind: "fan", badge: "wind", x: 78, y: 150,
      unit: "m³/h", base: 560, amp: 80, noise: 10, limit: 380, dir: -1, dec: 0,
      stop: function () { return 6 * Math.abs(gauss()); }, /* a stopped fan moves almost no air */
      fault: { start: "Fan A's bearing has started to wear", hours: 44, k: 1.5, sign: "airflow falling", fail: "has stopped turning", fix: "new bearing fitted", down: "Ventilation down", complaint: STUFFY } },
    { id: "temp", name: "Fan B", label: "Fan B · temperature", title: "Temperature · fan B motor", site: "Fan B", kind: "fan", badge: "temp", x: 214, y: 150,
      unit: "°C", base: 38, amp: 7, noise: 0.5, limit: 75, dec: 0,
      stop: function (m, t) { return Math.max(26, 26 + (m.failV - 26) * Math.exp(-(t - m.failAt) / 2)) + 0.3 * gauss(); }, /* motor cools to room temperature */
      fault: { start: "Fan B's filter has started to clog", hours: 20, k: 1.3, sign: "motor running hot", fail: "overheated and cut out", fix: "filter cleaned", down: "Ventilation down", complaint: STUFFY } },
    { id: "nh3", name: "Ammonia sensor", label: "Ammonia (NH₃)", title: "Ammonia · NH₃ in the air", site: "the ammonia sensor", kind: "nh3", x: 146, y: 112,
      unit: "ppm", base: 3, amp: 5, noise: 0.35, limit: 25, dec: 1, lag: 1,
      fault: { start: "The ammonia sensor has started to drift out of calibration", hours: 30, k: 1.2, sign: "readings drifting", fail: "is raising false alarms", fix: "sensor recalibrated", down: "False alarms", complaint: "Cleaning team: <em>“Another false alarm. Nothing smells.”</em>" } },
    { id: "hum", name: "Humidity sensor", label: "Humidity", title: "Humidity · relative humidity", site: "the sinks", kind: "hum", x: 250, y: 240, labelUp: true,
      unit: "%", base: 58, amp: 16, noise: 0.8, limit: 85, dec: 0, lag: 0.5, max: 100,
      fault: { start: "A pipe under the sinks has started to leak", hours: 36, k: 1.4, sign: "humidity creeping up, a slow leak under the sinks", fail: "is over the limit: water is pooling under the sinks", fix: "leak repaired and floor dried", down: "Wet floor", complaint: "Complaint: <em>“The floor by the sinks is wet.”</em>" } }
  ];
  function dir(m) { return m.dir || 1; }
  function crosses(m, v) { return dir(m) > 0 ? v >= m.limit : v <= m.limit; }
  function drift(m) { return Math.abs(m.limit - (m.base + m.amp * 0.5)); } /* how far a fault moves the reading at full strength */
  function withUnit(v, m) { return fmt(v, m.dec) + (m.unit === "%" ? "" : " ") + m.unit; }
  var byId = {};
  MODS.forEach(function (m) { byId[m.id] = m; });

  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  /* visitors through the day: morning, lunch and evening peaks, quiet at night */
  function usage(t) {
    var h = ((t % 24) + 24) % 24;
    function g(c, s, w) { var d = Math.min(Math.abs(h - c), 24 - Math.abs(h - c)); return w * Math.exp(-d * d / (2 * s * s)); }
    var day = h >= 6 && h <= 23 ? 0.16 : 0.02;
    return Math.min(1, day + g(8.5, 1.1, 0.75) + g(13, 1.3, 0.85) + g(18.5, 1.5, 0.8));
  }
  function expected(m, t) { return m.base + m.amp * usage(t - (m.lag || 0)); }

  /* ---------- state ---------- */
  var st;
  function freshState() {
    var s = { now: 0, mode: "ai", sel: "vent", wo: 1040, score: { saved: 0, broke: 0, down: 0, complaints: 0 }, nextComplaint: {}, autoFault: true, feed: [] };
    MODS.forEach(function (m) {
      m.data = []; m.events = [];
      m.state = "ok"; m.f0 = null; m.failAt = null; m.alertAt = null; m.predict = null; m.arrive = null; m.done = null; m.hitH = null;
    });
    return s;
  }
  function reading(m, t) {
    var v = expected(m, t) + m.noise * gauss();
    if (m.f0 != null && m.state !== "ok") {
      var f = m.fault;
      var p = Math.min(1.3, Math.max(0, (t - m.f0) / f.hours));
      var stopped = m.state === "fail" || (m.state === "fix" && m.wasFailed);
      if (stopped && m.stop) return m.stop(m, t);
      v += dir(m) * drift(m) * Math.pow(p, f.k);
    }
    return Math.min(m.max || Infinity, Math.max(0, v));
  }
  function sample() {
    MODS.forEach(function (m) {
      var v = reading(m, st.now);
      m.lastV = v;
      m.data.push({ t: st.now, v: v });
      while (m.data.length && m.data[0].t < st.now - KEEP) m.data.shift();
    });
  }

  /* trend forecast: fit a line to the last LOOK hours of (reading − usual
     pattern) and add it back onto the usual pattern for the next AHEAD hours */
  function forecast(m) {
    if (m.limit == null) return null;
    var pts = m.data.filter(function (d) { return d.t > st.now - LOOK; });
    if (pts.length < 8) return null;
    var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (d) { var x = d.t - st.now, y = d.v - expected(m, d.t); sx += x; sy += y; sxx += x * x; sxy += x * y; });
    var b = (n * sxy - sx * sy) / Math.max(1e-9, n * sxx - sx * sx), a = (sy - b * sx) / n;
    var ss = 0;
    pts.forEach(function (d) { var r = d.v - expected(m, d.t) - (a + b * (d.t - st.now)); ss += r * r; });
    var sd = Math.sqrt(ss / Math.max(1, n - 2)) + m.noise * 0.5;
    var out = [], hit = null;
    for (var h = 0; h <= AHEAD + 1e-9; h += 0.5) {
      var mu = expected(m, st.now + h) + a + b * h, w = 2 * sd * Math.sqrt(1 + h / LOOK);
      out.push({ h: h, mu: mu, lo: Math.max(0, mu - w), hi: mu + w });
      if (hit == null && h > 0 && crosses(m, mu)) hit = h;
    }
    return { pts: out, hit: hit, slope: b, sd: sd };
  }

  /* ---------- feed + score ---------- */
  var feedEl = $("wcFeed");
  function clock(t) {
    var day = Math.floor(t / 24) + 1, h = Math.floor(t % 24), mm = Math.round((t % 1) * 60);
    if (mm === 60) { mm = 0; h++; }
    return "Day " + day + " · " + (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm;
  }
  var ICON = { warn: "!", fix: "↻", ok: "✓", bad: "✕", info: "i" };
  function post(type, html) {
    if (!feedEl) return;
    var empty = feedEl.querySelector(".feed-empty");
    if (empty) empty.remove();
    var li = el("li", { class: "is-" + type }, [
      el("span", { class: "fi", "aria-hidden": "true", text: ICON[type] || "i" }),
      el("span", { class: "ft", text: clock(st.now) }),
      el("span", { html: html })
    ]);
    feedEl.appendChild(li);
    while (feedEl.children.length > 40) feedEl.removeChild(feedEl.firstChild);
    feedEl.scrollTop = feedEl.scrollHeight;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bump(id, key, by) {
    st.score[key] += by;
    var n = $(id);
    if (!n) return;
    n.textContent = key === "down" ? Math.round(st.score.down) : st.score[key];
    if (by >= 1 && !ZT.reduced()) { n.classList.remove("bump"); void n.offsetWidth; n.classList.add("bump"); }
  }
  function renderScore() {
    $("wcSaved").textContent = st.score.saved;
    $("wcBroke").textContent = st.score.broke;
    $("wcDown").textContent = Math.round(st.score.down);
    $("wcComplaints").textContent = st.score.complaints;
  }

  /* ---------- maintenance logic ---------- */
  function workOrder(m, early) {
    st.wo += 1;
    m.arrive = st.now + RESPONSE;
    m.order = st.wo;
    if (early) {
      m.events.push({ t: st.now, type: "warn" });
      m.state = m.state === "fail" ? "fail" : "warn";
      post("warn", "<strong>" + esc(m.name) + "</strong>: " + esc(m.fault.sign) + ". The forecast crosses the safe limit in about <strong>" + Math.round(m.hitH) + " h</strong>. Work order #" + st.wo + " sent to the maintenance team.");
    } else {
      post("info", "Work order #" + st.wo + " for <strong>" + esc(m.site) + "</strong>. A technician will be there in about " + RESPONSE + " h.");
    }
  }
  function tick() {
    st.now = Math.round((st.now + STEP) * 1000) / 1000;
    sample();
    var onHour = Math.abs(st.now - Math.round(st.now)) < 1e-6;

    /* a demo fault, so the story plays even if nobody touches anything */
    if (st.autoFault && st.now >= st.start + 3) { st.autoFault = false; inject("vent", true); }

    MODS.forEach(function (m) {
      if (m.limit == null) return;
      /* failure: the reading crosses the limit before anyone fixed it */
      if ((m.state === "drift" || m.state === "warn") && crosses(m, m.lastV)) {
        m.state = "fail"; m.failAt = st.now; m.failV = m.lastV;
        m.events.push({ t: st.now, type: "fail" });
        bump("wcBroke", "broke", 1);
        post("bad", "<strong>" + esc(m.name) + "</strong> " + esc(m.fault.fail) + ".");
        st.nextComplaint[m.id] = st.now + 1.5;
      }
      if (m.state === "fail") {
        bump("wcDown", "down", STEP);
        if (st.now >= st.nextComplaint[m.id] && usage(st.now) > 0.12) {
          st.nextComplaint[m.id] = st.now + 3;
          bump("wcComplaints", "complaints", 1);
          post("bad", m.fault.complaint);
          if (m.arrive == null) workOrder(m, false);
        }
      }
      /* the AI checks every hour */
      if (st.mode === "ai" && onHour && (m.state === "drift") && m.arrive == null) {
        var fc = forecast(m);
        if (fc && fc.hit != null && fc.slope * dir(m) > 0) { m.hitH = fc.hit; m.predict = st.now + fc.hit; workOrder(m, true); }
      }
      /* technician arrives, then finishes */
      if (m.arrive != null && st.now >= m.arrive && m.done == null) {
        m.done = st.now + REPAIR;
        m.wasFailed = m.state === "fail";
        m.state = "fix";
        m.events.push({ t: st.now, type: "fix" });
        post("fix", "Technician on site at <strong>" + esc(m.site) + "</strong>.");
      }
      if (m.state === "fix") {
        if (m.wasFailed) bump("wcDown", "down", STEP);
        if (st.now >= m.done) {
          var early = !m.wasFailed, wasAuto = m.auto;
          var failEta = timeToFail(m);
          m.state = "ok"; m.f0 = null; m.arrive = null; m.done = null; m.predict = null; m.failAt = null; m.auto = false;
          if (early) {
            bump("wcSaved", "saved", 1);
            post("ok", "Fixed at <strong>" + esc(m.site) + "</strong>: " + esc(m.fault.fix) + (failEta != null && failEta > 0.5 ? ", about <strong>" + Math.round(failEta) + " h</strong> before it would have failed" : "") + ". No downtime.");
          } else {
            post("ok", "Fixed at <strong>" + esc(m.site) + "</strong>: " + esc(m.fault.fix) + ". Back in service after " + Math.round(st.now - m.lastFailAt) + " h broken.");
          }
          if (wasAuto) post("info", "Your turn: pick a part under <strong>Break something</strong>, or switch the AI off and compare.");
        }
      }
      if (m.state === "fail" && m.failAt != null) m.lastFailAt = m.failAt;
    });
  }
  /* how long the fault had left before the reading would have crossed the limit */
  function timeToFail(m) {
    if (m.f0 == null) return null;
    var f = m.fault;
    for (var h = 0; h < 72; h += 0.25) {
      var t = st.now + h, p = Math.max(0, (t - m.f0) / f.hours);
      if (crosses(m, expected(m, t) + dir(m) * drift(m) * Math.pow(p, f.k))) return h;
    }
    return null;
  }
  function inject(id, auto) {
    var pool = MODS.filter(function (m) { return m.fault && m.state === "ok"; });
    var m = id === "any" ? pool[Math.floor(Math.random() * pool.length)] : byId[id];
    if (!m || m.state !== "ok") { ZT.toast(m ? m.name + " already has a fault" : "Everything is already broken"); return; }
    m.state = "drift"; m.f0 = st.now; m.hitH = null; m.order = null; m.auto = !!auto;
    post("info", auto
      ? "Something is starting to wear out. (You can break parts yourself with <strong>Break it</strong>.)"
      : esc(m.fault.start) + ". Nobody knows yet.");
    select(m.id);
    syncPlan(); syncInject();
  }

  /* ---------- floor plan ---------- */
  var modG = {};
  var people = [];
  function drawPlan() {
    plan.textContent = "";
    var defs = S("defs");
    var pat = S("pattern", { id: "wcTiles", width: 20, height: 20, patternUnits: "userSpaceOnUse" });
    pat.appendChild(S("path", { d: "M20 0H0V20", class: "wcp-tiles", fill: "none" }));
    defs.appendChild(pat);
    plan.appendChild(defs);
    plan.appendChild(S("rect", { x: 12, y: 12, width: 336, height: 262, class: "wcp-floor" }));
    plan.appendChild(S("rect", { x: 12, y: 12, width: 336, height: 262, fill: "url(#wcTiles)" }));
    /* three cubicles with toilets */
    for (var i = 0; i < 3; i++) {
      var x = 20 + i * 62;
      plan.appendChild(S("rect", { x: x, y: 20, width: 58, height: 70, rx: 3, class: "wcp-part" }));
      plan.appendChild(S("rect", { x: x + 19, y: 24, width: 20, height: 9, rx: 2, class: "wcp-fix" }));
      plan.appendChild(S("ellipse", { cx: x + 29, cy: 46, rx: 11, ry: 14, class: "wcp-fix" }));
      plan.appendChild(S("path", { d: "M" + (x + 6) + " 90 A 22 22 0 0 1 " + (x + 28) + " 112", class: "wcp-door" }));
    }
    /* sinks on the right wall */
    [132, 182].forEach(function (y) {
      plan.appendChild(S("rect", { x: 304, y: y, width: 34, height: 40, rx: 6, class: "wcp-fix" }));
      plan.appendChild(S("ellipse", { cx: 318, cy: y + 20, rx: 9, ry: 12, class: "wcp-part" }));
    });
    plan.appendChild(S("text", { x: 300, y: 126, class: "wcp-label", "text-anchor": "end" }, "sinks"));
    /* walls with a doorway, bottom right */
    plan.appendChild(S("path", { d: "M262 274H12V12H348V274H318", class: "wcp-wall" }));
    plan.appendChild(S("text", { x: 290, y: 284, class: "wcp-label", "text-anchor": "middle" }, "entrance"));
    /* visitors (top-down heads) */
    people = [[49, 52], [111, 52], [173, 52], [282, 152], [282, 202], [120, 214], [190, 236], [60, 232]].map(function (p) {
      var c = S("circle", { cx: p[0], cy: p[1], r: 6, class: "wcp-person", opacity: 0 });
      plan.appendChild(c);
      return c;
    });
    MODS.forEach(function (m) {
      var g = S("g", { class: "wc-mod", role: "button", tabindex: "0", "aria-pressed": "false", "data-mod": m.id, transform: "translate(" + m.x + " " + m.y + ")" });
      g.appendChild(S("circle", { r: 24, class: "m-sel" }));
      g.appendChild(S("circle", { r: 18, class: "m-ring" }));
      if (m.kind === "fan") {
        var bl = S("g", { class: "m-blades" });
        bl.appendChild(S("path", { d: "M0 0C-2.5-5-1.2-11.5 2.4-13C5.4-10.8 3.4-4.2 0 0Z M0 0C5-2.5 11.5-1.2 13 2.4C10.8 5.4 4.2 3.4 0 0Z M0 0C2.5 5 1.2 11.5-2.4 13C-5.4 10.8-3.4 4.2 0 0Z M0 0C-5 2.5-11.5 1.2-13-2.4C-10.8-5.4-4.2-3.4 0 0Z" }));
        g.appendChild(bl);
        g.appendChild(S("circle", { r: 2.6, fill: "var(--surface)" }));
        /* a badge for the sensor that watches this fan: airflow or motor temperature */
        var b = S("g", { class: "m-badge", transform: "translate(13 13)" });
        b.appendChild(S("circle", { r: 7.5 }));
        b.appendChild(S("path", { class: "m-glyph", d: m.badge === "temp"
          ? "M-1.3 1.6V-3.6a1.3 1.3 0 0 1 2.6 0V1.6M0 1.6v0"
          : "M-4.2-1.6h5.2a1.7 1.7 0 1 0-1.7-1.7M-4.2 1.4h6.6a1.7 1.7 0 1 1-1.7 1.7" }));
        if (m.badge === "temp") b.appendChild(S("circle", { class: "m-glyph", cy: 3.4, r: 1.9 }));
        g.appendChild(b);
      } else if (m.kind === "nh3") {
        g.appendChild(S("text", { class: "m-chem", y: 4, "text-anchor": "middle" }, "NH₃"));
      } else if (m.kind === "hum") {
        g.appendChild(S("path", { class: "m-glyph", d: "M0-10C3.4-5.4 7-1.8 7 2.6a7 7 0 0 1-14 0C-7-1.8-3.4-5.4 0-10Z M-3.2 3.2a3.4 3.4 0 0 0 3 3" }));
      }
      var label = S("text", { y: m.labelUp ? -28 : 34, "text-anchor": "middle", class: "m-name" }, m.label);
      g.appendChild(label);
      g.addEventListener("click", function () { select(m.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(m.id); } });
      plan.appendChild(g);
      modG[m.id] = g;
    });
  }
  var STATE_TEXT = { ok: "healthy", drift: "healthy", warn: "warning", fix: "under repair", fail: "broken" };
  function syncPlan() {
    MODS.forEach(function (m) {
      var g = modG[m.id];
      if (!g) return;
      var vis = m.state === "drift" ? "ok" : m.state;
      g.classList.toggle("is-warn", vis === "warn");
      g.classList.toggle("is-fix", vis === "fix");
      g.classList.toggle("is-fail", vis === "fail");
      g.setAttribute("aria-pressed", st.sel === m.id ? "true" : "false");
      g.setAttribute("aria-label", m.label + " sensor, " + STATE_TEXT[m.state] + (st.sel === m.id ? ", selected" : ""));
    });
    var n = Math.round(usage(st.now) * people.length);
    people.forEach(function (c, i) { c.setAttribute("opacity", i < n ? 1 : 0); });
    var svc = $("wcSvc"), bad = null;
    MODS.forEach(function (m) {
      if (m.state === "fail") bad = m.fault.down;
      else if (m.state === "fix" && !bad) bad = "Maintenance";
    });
    if (svc) { svc.textContent = bad || "In service"; svc.classList.toggle("is-out", !!bad && bad !== "Maintenance"); }
    $("wcClock").textContent = clock(st.now);
  }
  /* the button stays enabled; picking a part that is already faulty explains itself with a toast */
  function syncInject() {}
  function select(id) {
    st.sel = id;
    syncPlan();
    drawChart();
  }

  /* ---------- chart ---------- */
  var X0 = 46, X1 = 548, Y0 = 14, Y1 = 196;
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }
  function drawChart() {
    var m = byId[st.sel];
    chart.textContent = "";
    var t0 = st.now - VIEW, span = VIEW + AHEAD;
    var xs = function (t) { return X0 + (t - t0) / span * (X1 - X0); };
    var fc = st.mode === "ai" && m.limit != null && m.state !== "fail" && m.state !== "fix" ? forecast(m) : null;
    var vmax = 0;
    m.data.forEach(function (d) { if (d.t >= t0) vmax = Math.max(vmax, d.v); });
    if (m.limit != null) vmax = Math.max(vmax, m.limit * 1.18);
    if (fc) fc.pts.forEach(function (p) { vmax = Math.max(vmax, Math.min(p.hi, (m.limit || p.hi) * 1.6)); });
    if (m.max) vmax = Math.min(vmax, m.max); /* percentages stop at 100 */
    var step = niceStep(Math.max(vmax, 1) / 4), ymax = step * Math.ceil(Math.max(vmax, 1) / step);
    var tickDec = step % 1 ? 1 : 0;
    var ys = function (v) { return Y1 - Math.min(1.04, v / ymax) * (Y1 - Y0); };
    /* future zone + grid */
    chart.appendChild(S("rect", { x: xs(st.now), y: Y0, width: X1 - xs(st.now), height: Y1 - Y0, class: "future" }));
    for (var v = 0; v <= ymax + 1e-9; v += step) {
      var y = ys(v);
      chart.appendChild(S("line", { x1: X0, x2: X1, y1: y, y2: y, class: "gridline" }));
      chart.appendChild(S("text", { x: X0 - 8, y: y + 4, "text-anchor": "end" }, fmt(v, tickDec)));
    }
    [-36, -24, -12, 0, 12, 24].forEach(function (h) {
      chart.appendChild(S("text", { x: xs(st.now + h), y: Y1 + 18, "text-anchor": "middle" }, h === 0 ? "now" : (h > 0 ? "+" : "−") + Math.abs(h) + " h"));
    });
    chart.appendChild(S("line", { x1: xs(st.now), x2: xs(st.now), y1: Y0, y2: Y1, class: "now" }));
    /* event ticks */
    m.events.forEach(function (e) {
      if (e.t < t0) return;
      chart.appendChild(S("line", { x1: xs(e.t), x2: xs(e.t), y1: Y0 + 2, y2: Y1, class: "event ev-" + e.type }));
      chart.appendChild(S("text", { x: xs(e.t), y: Y0 - 2, "text-anchor": "middle", class: "event-t ev-" + e.type }, { warn: "alert", fail: "broke", fix: "repair" }[e.type]));
    });
    /* safe limit */
    if (m.limit != null) {
      chart.appendChild(S("line", { x1: X0, x2: X1, y1: ys(m.limit), y2: ys(m.limit), class: "limit" }));
      chart.appendChild(S("text", { x: X0 + 6, y: ys(m.limit) + (dir(m) < 0 ? 16 : -6), class: "limit-t" }, (dir(m) < 0 ? "Safe minimum " : "Safe limit ") + withUnit(m.limit, m)));
    }
    /* forecast band + line */
    if (fc) {
      var up = "", dn = "";
      fc.pts.forEach(function (p, k) { up += (k ? "L" : "M") + xs(st.now + p.h).toFixed(1) + " " + ys(p.hi).toFixed(1); });
      fc.pts.slice().reverse().forEach(function (p) { dn += "L" + xs(st.now + p.h).toFixed(1) + " " + ys(p.lo).toFixed(1); });
      chart.appendChild(S("path", { d: up + dn + "Z", class: "band" }));
      chart.appendChild(S("path", { d: fc.pts.map(function (p, k) { return (k ? "L" : "M") + xs(st.now + p.h).toFixed(1) + " " + ys(p.mu).toFixed(1); }).join(""), class: "fc" }));
      var hit = m.predict != null && m.state === "warn" ? m.predict - st.now : fc.hit;
      if (hit != null && hit > 0 && hit <= AHEAD) {
        var hx = xs(st.now + hit), hy = ys(m.limit);
        chart.appendChild(S("circle", { cx: hx, cy: hy, r: 5, class: "hit" }));
        chart.appendChild(S("text", { x: Math.min(hx, X1 - 4), y: hy - 12, "text-anchor": hx > X1 - 70 ? "end" : "middle", class: "hit-t" }, "fails in ~" + Math.round(hit) + " h"));
      }
    } else if (st.mode === "off" && m.limit != null) {
      chart.appendChild(S("text", { x: (xs(st.now) + X1) / 2, y: (Y0 + Y1) / 2, "text-anchor": "middle", class: "off-t" }, "AI off: no forecast"));
    }
    /* readings */
    var d = "";
    m.data.forEach(function (p) { if (p.t >= t0) d += (d ? "L" : "M") + xs(p.t).toFixed(1) + " " + ys(p.v).toFixed(1); });
    chart.appendChild(S("path", { d: d, class: "actual" }));
    /* titles + status */
    $("wcChartTitle").textContent = m.title + " (" + m.unit + ")";
    var s = $("wcStatus"), cls = "ok", txt;
    var last = m.data.length ? m.data[m.data.length - 1].v : 0;
    if (m.state === "warn") { cls = "warn"; txt = "Warning: technician arrives in " + Math.max(0, Math.ceil(m.arrive - st.now)) + " h"; }
    else if (m.state === "fix") { cls = "fix"; txt = "Being repaired"; }
    else if (m.state === "fail") { cls = "fail"; txt = "Broken: " + m.fault.fail + (m.arrive != null ? " · help in " + Math.max(0, Math.ceil(m.arrive - st.now)) + " h" : ""); }
    else txt = "Healthy · " + withUnit(last, m);
    s.className = "wc-status is-" + cls;
    s.textContent = "";
    s.appendChild(el("span", { class: "dot", "aria-hidden": "true" }));
    s.appendChild(document.createTextNode(txt));
  }
  function fmt(v, dec) { return (+v).toFixed(dec); }

  /* ---------- loop ---------- */
  var playing = false, visible = false, raf = 0, last = 0, acc = 0, fast = false, userPaused = false;
  function speed() { return fast ? 10 : 3; } /* simulated hours per second */
  function frame(ts) {
    raf = 0;
    if (!playing || !visible || document.hidden) return;
    var dt = last ? Math.min(0.25, (ts - last) / 1000) : 0;
    last = ts;
    acc += dt * speed();
    var steps = 0;
    while (acc >= STEP && steps < 40) { acc -= STEP; tick(); steps++; }
    if (steps) { syncPlan(); drawChart(); syncInject(); }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && playing && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function setPlaying(on) {
    playing = on;
    var b = $("wcPlay");
    if (b) b.setAttribute("aria-pressed", on ? "true" : "false");
    root.classList.toggle("is-paused", !on);
    if (on) kick();
  }

  function reset() {
    st = freshState();
    /* 36 hours of quiet history so the chart starts full */
    for (st.now = 0; st.now < VIEW; st.now = Math.round((st.now + STEP) * 1000) / 1000) sample();
    st.start = st.now;
    st.autoFault = true;
    if (feedEl) {
      feedEl.textContent = "";
      feedEl.appendChild(el("li", { class: "feed-empty", text: "All quiet. Every reading is checked as it arrives." }));
    }
    renderScore();
    syncPlan(); drawChart(); syncInject();
  }

  /* ---------- controls ---------- */
  drawPlan();
  reset();
  $("wcPlay").addEventListener("click", function () { userPaused = playing; setPlaying(!playing); });
  $("wcReset").addEventListener("click", function () { reset(); });
  var fastBtn = $("wcFast");
  if (fastBtn) fastBtn.addEventListener("click", function () { fast = !fast; fastBtn.setAttribute("aria-pressed", fast ? "true" : "false"); });
  $("wcInject").addEventListener("click", function () {
    st.autoFault = false;
    inject($("wcFault").value, false);
    if (!playing) { userPaused = false; setPlaying(true); }
  });
  $("wcFault").addEventListener("change", syncInject);
  ZT.$$("[data-wcmode]").forEach(function (b) {
    b.addEventListener("click", function () {
      st.mode = b.getAttribute("data-wcmode");
      ZT.$$("[data-wcmode]").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; });
      post("info", st.mode === "ai" ? "AI switched <strong>on</strong>: forecasts every hour." : "AI switched <strong>off</strong>: faults will be found when parts fail.");
      drawChart();
    });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var all = ZT.$$("[data-wcmode]"), n = all[(all.indexOf(b) + 1) % all.length];
      n.click(); n.focus();
    });
  });
  ZT.$$("[data-wcmode]").forEach(function (x) { x.tabIndex = x.getAttribute("aria-checked") === "true" ? 0 : -1; });

  document.addEventListener("zt:theme", drawChart);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      /* starts by itself the first time it scrolls into view, unless motion is reduced or you paused it */
      if (visible && !playing && !userPaused && !ZT.reduced() && !st.started) { st.started = true; setPlaying(true); }
      kick();
    }, { threshold: 0.25 }).observe(root);
  } else { visible = true; }
  root.classList.add("is-paused");
})();
