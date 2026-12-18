/* Travels: postcards, a dotted world map with routes from home, albums and a
   photo/video viewer. Content comes from travel/trips.js (window.TRAVEL),
   which tools/travel.py writes from your trip folders. */
(function () {
  "use strict";
  var ZT = window.ZT;
  if (!ZT) return;
  var $ = ZT.$, $$ = ZT.$$, el = ZT.el, svg = ZT.svg;
  var DATA = window.TRAVEL || {};
  var HOME = DATA.home || { name: "Hong Kong", lat: 22.3, lng: 114.2 };
  var PH = DATA.placeholder === true;
  var trips = (DATA.trips || []).filter(function (t) { return t && t.id && t.media && t.media.length; });
  if (PH) document.body.classList.add("ph-mode");
  trips.sort(function (a, b) { return (b.date || "0").localeCompare(a.date || "0"); });
  var byId = {};
  trips.forEach(function (t, i) { t._n = i; t._year = (t.date || "").slice(0, 4); byId[t.id] = t; });
  function hasPin(t) { return typeof t.lat === "number" && typeof t.lng === "number"; }

  /* ---------- small helpers ---------- */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function fmtDate(d, short) {
    if (!d) return "";
    var p = String(d).split("-"), m = +p[1], day = +p[2];
    if (!m) return p[0];
    var mn = short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1];
    return (day && !short ? day + " " : "") + mn + " " + p[0];
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function counts(t) {
    var p = 0, v = 0;
    t.media.forEach(function (m) { if (m.type === "photo") p++; else v++; });
    return { photos: p, videos: v };
  }
  function countText(t) {
    var c = counts(t), out = [];
    if (c.photos) out.push(plural(c.photos, "photo"));
    if (c.videos) out.push(plural(c.videos, "video"));
    return out.join(" · ");
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ratio(m) {
    var w = +m.w, h = +m.h;
    if (w > 0 && h > 0) return w / h;
    return m.type === "photo" ? 1.5 : 16 / 9;
  }
  function kmBetween(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function platform(src) {
    if (/youtube/.test(src)) return "YouTube";
    if (/bilibili/.test(src)) return "Bilibili";
    if (/vimeo/.test(src)) return "Vimeo";
    return "Video";
  }
  function ic(paths, cls) {
    var s = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: cls || null });
    paths.split("|").forEach(function (d) { s.appendChild(svg("path", { d: d })); });
    return s;
  }
  var ICON = {
    camera: "M4 8h3l2-3h6l2 3h3v11H4z|M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
    play: "M8 5.5v13l11-6.5z",
    pin: "M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z|M12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z",
    left: "M15 6l-6 6 6 6",
    right: "M9 6l6 6-6 6",
    close: "M6 6l12 12M18 6 6 18"
  };

  /* ---------- placeholder illustrations ----------
     Simple ink-and-paper scenes shown until real photos arrive. They are
     generic on purpose: no real places. */
  function add(parent, tag, attrs) { var n = svg(tag, attrs); parent.appendChild(n); return n; }
  function ridge(base, lo, hi, minW, maxW, r) {
    var pts = [[-40, base - r() * 10]], x = -40;
    while (x < 340) {
      var w = minW + r() * (maxW - minW);
      pts.push([x + w * (0.35 + r() * 0.3), base - (lo + r() * (hi - lo))]);
      x += w;
      pts.push([x, base - r() * 14]);
    }
    return pts;
  }
  function poly(pts) { return pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  var MOTIF = {
    mountains: { a: "var(--m-text)", b: "var(--m-image)", draw: function (g, r) {
      add(g, "circle", { class: "sun", cx: 100 + r() * 100, cy: 40 + r() * 22, r: 14 + r() * 8 });
      var far = ridge(132, 48, 88, 55, 90, r);
      add(g, "polygon", { class: "far", points: poly(far.concat([[340, 200], [-40, 200]])) });
      for (var i = 1; i < far.length - 1; i += 2) {
        var p = far[i], L = far[i - 1], R = far[i + 1], t = 0.24;
        var l = [p[0] + (L[0] - p[0]) * t, p[1] + (L[1] - p[1]) * t], q = [p[0] + (R[0] - p[0]) * t, p[1] + (R[1] - p[1]) * t];
        add(g, "polygon", { class: "snow", points: poly([p, q, [(p[0] + q[0]) / 2 + 2, q[1] - 3], [p[0], (l[1] + q[1]) / 2 + 3], [(p[0] + l[0]) / 2 - 2, l[1] - 3], l]) });
      }
      add(g, "polygon", { class: "mid", points: poly(ridge(164, 22, 50, 40, 70, r).concat([[340, 200], [-40, 200]])) });
      add(g, "path", { class: "near", d: "M-40 200 L-40 " + (176 + r() * 6) + " Q 90 " + (166 + r() * 8) + " 180 " + (180 + r() * 5) + " T 340 " + (174 + r() * 6) + " L 340 200 Z" });
    } },
    sea: { a: "var(--t1)", b: "var(--m-video)", draw: function (g, r) {
      var hz = 116 + r() * 12, sx = 110 + r() * 80;
      add(g, "circle", { class: "sun", cx: sx, cy: hz - 4 - r() * 16, r: 18 + r() * 8 });
      var ix = r() * 200 - 20;
      add(g, "path", { class: "far", d: "M" + ix + " " + hz + " q 30 -" + (14 + r() * 10) + " 70 -4 q 20 -8 40 4 z" });
      add(g, "rect", { class: "mid", x: -40, y: hz, width: 380, height: 200 - hz + 40 });
      for (var i = 0; i < 6; i++) add(g, "rect", { class: "glint", x: sx - 26 + i * 3.5, y: hz + 7 + i * 9, width: 52 - i * 7, height: 2.4, rx: 1.2 });
      for (var k = 0; k < 9; k++) {
        var wx = r() * 300, wy = hz + 12 + r() * (200 - hz - 16);
        add(g, "path", { class: "wave", d: "M" + wx.toFixed(1) + " " + wy.toFixed(1) + " q 6 -4 12 0 q 6 4 12 0" });
      }
      var bx = 118 + r() * 64, by = hz + 34 + r() * 22;
      add(g, "path", { class: "near", d: "M" + (bx - 18) + " " + by + " h36 l-7 8 h-22 z" });
      add(g, "path", { class: "sail", d: "M" + (bx + 1) + " " + (by - 2) + " V" + (by - 34) + " L" + (bx + 19) + " " + (by - 4) + " Z" });
      add(g, "path", { class: "sail2", d: "M" + (bx - 2) + " " + (by - 4) + " V" + (by - 26) + " L" + (bx - 14) + " " + (by - 5) + " Z" });
    } },
    city: { a: "var(--m-audio)", b: "var(--m-image)", draw: function (g, r) {
      add(g, "circle", { class: "sun", cx: 100 + r() * 100, cy: 36 + r() * 20, r: 10 + r() * 5 });
      var x = -30;
      while (x < 330) {
        var w = 14 + r() * 18, h = 40 + r() * 70;
        add(g, "rect", { class: "far", x: x, y: 168 - h, width: w, height: h + 40 });
        if (r() > 0.75) add(g, "rect", { class: "far", x: x + w / 2 - 1, y: 168 - h - 12, width: 2, height: 12 });
        x += w + 1 + r() * 4;
      }
      x = -30;
      while (x < 330) {
        var w2 = 18 + r() * 22, h2 = 24 + r() * 52;
        add(g, "rect", { class: "mid", x: x, y: 182 - h2, width: w2, height: h2 + 30 });
        for (var wy = 182 - h2 + 6; wy < 176; wy += 8) for (var wx = x + 4; wx < x + w2 - 5; wx += 6) if (r() > 0.45) add(g, "rect", { class: "win", x: wx, y: wy, width: 2.6, height: 3.4 });
        x += w2 + 2 + r() * 5;
      }
      add(g, "rect", { class: "near", x: -40, y: 182, width: 380, height: 40 });
    } },
    street: { a: "var(--m-video)", b: "var(--m-image)", draw: function (g, r) {
      add(g, "rect", { class: "far", x: -40, y: 166, width: 380, height: 50 });
      var x = -36, n = 0;
      while (x < 330) {
        var w = 40 + r() * 24, h = 58 + r() * 40, top = 166 - h, cls = n % 2 ? "mid" : "house";
        add(g, "rect", { class: cls, x: x, y: top, width: w, height: h });
        add(g, "polygon", { class: "roof", points: poly([[x - 3, top], [x + w / 2, top - 14 - r() * 10], [x + w + 3, top]]) });
        for (var fy = top + 9; fy < 140; fy += 18) {
          add(g, "rect", { class: "win", x: x + w * 0.2, y: fy, width: w * 0.18, height: 10, rx: 1.5 });
          add(g, "rect", { class: "win", x: x + w * 0.62, y: fy, width: w * 0.18, height: 10, rx: 1.5 });
        }
        add(g, "path", { class: "door", d: "M" + (x + w * 0.4) + " 166 v-17 a" + (w * 0.1) + " " + (w * 0.1) + " 0 0 1 " + (w * 0.2) + " 0 v17 z" });
        x += w + 2;
        n++;
      }
      var lx = 112 + r() * 76;
      add(g, "rect", { class: "post", x: lx - 1.3, y: 120, width: 2.6, height: 46 });
      add(g, "circle", { class: "sun", cx: lx, cy: 117, r: 5 });
      for (var k = 0; k < 4; k++) add(g, "path", { class: "cobble", d: "M" + (-40 + k * 12) + " " + (176 + k * 7) + " H 340" });
    } },
    trees: { a: "var(--t3)", b: "var(--m-image)", draw: function (g, r) {
      add(g, "path", { class: "mid", d: "M-40 146 Q 80 " + (124 + r() * 10) + " 160 140 T 340 " + (134 + r() * 10) + " V 200 H -40 Z" });
      add(g, "rect", { class: "far", x: -40, y: 146, width: 380, height: 60 });
      add(g, "polygon", { class: "path", points: "146,146 154,146 220,204 80,204" });
      for (var k = 5; k >= 0; k--) {
        [-1, 1].forEach(function (side) {
          var t = k / 6, sz = 34 * (1 - t * 0.72);
          var x = 150 + side * (78 - t * 62) + (r() - 0.5) * 6, y = 206 - (1 - t) * 52 - t * 4;
          add(g, "rect", { class: "near", x: x - sz * 0.07, y: y - sz * 1.2, width: sz * 0.14, height: sz * 1.2 });
          add(g, "ellipse", { class: r() > 0.3 ? "sun" : "leaf2", cx: x, cy: y - sz * 1.45, rx: sz * 0.62, ry: sz * 0.72 });
        });
      }
      for (var i = 0; i < 10; i++) {
        var lx = 40 + r() * 220, ly = 150 + r() * 46;
        add(g, "ellipse", { class: "sun", cx: lx.toFixed(1), cy: ly.toFixed(1), rx: 2.2, ry: 1.3, transform: "rotate(" + Math.round(r() * 180) + " " + lx.toFixed(1) + " " + ly.toFixed(1) + ")" });
      }
    } },
    bridge: { a: "var(--m-audio)", b: "var(--accent)", draw: function (g, r) {
      add(g, "circle", { class: "sun", cx: 100 + r() * 100, cy: 46 + r() * 20, r: 16 + r() * 6 });
      add(g, "path", { class: "far", d: "M-40 150 Q 40 " + (104 + r() * 16) + " 120 140 T 270 " + (118 + r() * 14) + " T 340 140 V 200 H -40 Z" });
      add(g, "rect", { class: "mid", x: -40, y: 150, width: 380, height: 60 });
      var span = 66, x0 = -20 - r() * 30;
      add(g, "rect", { class: "near", x: -40, y: 112, width: 380, height: 9 });
      for (var x = x0; x < 340; x += span) {
        add(g, "path", { class: "arch", d: "M" + x + " 150 V 121 H " + (x + span) + " V 150 Q " + (x + span / 2) + " 104 " + x + " 150 Z" });
        add(g, "path", { class: "reflect", d: "M" + x + " 152 Q " + (x + span / 2) + " 196 " + (x + span) + " 152" });
      }
    } }
  };
  function phArt(motif, seed) {
    var m = MOTIF[motif] || MOTIF.mountains;
    var s = svg("svg", { viewBox: "0 0 300 200", preserveAspectRatio: "xMidYMid slice", class: "ph-art", "aria-hidden": "true", focusable: "false", style: "--a:" + m.a + ";--b:" + m.b });
    add(s, "rect", { class: "sky", x: -40, y: -20, width: 380, height: 240 });
    m.draw(s, rng(seed));
    return s;
  }
  function phBadge(type) {
    return el("span", { class: "ph-badge" }, [ic(type === "photo" ? ICON.camera : ICON.play), el("span", { text: type === "photo" ? "Photo coming soon" : "Video coming soon" })]);
  }
  function seedFor(t, i) { return hash(t.id) + i * 7919; }

  /* media preview used by tiles, postcards and stamps */
  function previewNode(t, m, i, big) {
    if (m.placeholder) return phArt(m.placeholder, seedFor(t, i));
    if (m.type === "photo") return el("img", { src: big ? m.src : (m.thumb || m.src), alt: "", loading: "lazy", decoding: "async" });
    if (m.type === "video" && m.poster) return el("img", { src: m.poster, alt: "", loading: "lazy", decoding: "async" });
    if (m.type === "video") return el("video", { src: m.src + "#t=0.1", muted: true, playsinline: true, preload: "metadata", tabindex: "-1", "aria-hidden": "true" });
    return el("span", { class: "embed-art" }, [el("span", { text: platform(m.src) })]);
  }

  /* ---------- hero: stats + postcards ---------- */
  (function hero() {
    var notice = $("#phNotice");
    if (notice) notice.hidden = !PH;
    var nPhotos = 0, nVideos = 0, km = 0;
    trips.forEach(function (t) {
      var c = counts(t); nPhotos += c.photos; nVideos += c.videos;
      if (hasPin(t)) km += 2 * kmBetween(HOME, t);
    });
    var vals = { trips: trips.length, photos: nPhotos, videos: nVideos, km: Math.round(km / 100) * 100 };
    $$("[data-tstat]").forEach(function (n) {
      var k = n.getAttribute("data-tstat"), v = vals[k];
      n.textContent = k === "km" ? "≈ " + v.toLocaleString("en-US") : String(v);
    });
    var stack = $("#postcards");
    if (!stack) return;
    var latest = trips.slice(0, 3);
    if (!latest.length) { stack.hidden = true; return; }
    latest.slice().reverse().forEach(function (t, k) {
      var cover = t.media[0];
      var b = el("button", { type: "button", class: "postcard pc-" + (latest.length - 1 - k), "data-trip": t.id, "aria-label": "Open " + t.title + (t.date ? ", " + fmtDate(t.date) : "") });
      var photo = el("span", { class: "pc-photo" }, [previewNode(t, cover, 0, false)]);
      var stamp = el("span", { class: "pc-stamp", "aria-hidden": "true" }, [el("span", { class: "pc-stamp-in" }, [previewNode(t, t.media[Math.min(1, t.media.length - 1)], Math.min(1, t.media.length - 1), false)])]);
      b.appendChild(photo);
      b.appendChild(stamp);
      b.appendChild(postmark(t));
      b.appendChild(el("span", { class: "pc-cap" }, [el("span", { class: "pc-title", text: t.title }), el("span", { class: "pc-date", text: fmtDate(t.date, true) })]));
      b.addEventListener("click", function () { openViewer(t, 0, b); });
      stack.appendChild(b);
    });
  })();
  function postmark(t) {
    var s = svg("svg", { class: "pc-postmark", viewBox: "0 0 120 64", "aria-hidden": "true" });
    var id = "pm-" + t.id;
    add(s, "circle", { cx: 32, cy: 32, r: 27, class: "pm-ring" });
    add(s, "circle", { cx: 32, cy: 32, r: 19, class: "pm-ring thin" });
    var defs = add(s, "defs", {});
    add(defs, "path", { id: id, d: "M 9 32 a 23 23 0 1 1 46 0 a 23 23 0 1 1 -46 0" });
    var tx = add(s, "text", { class: "pm-text" });
    var tp = add(tx, "textPath", { href: "#" + id, startOffset: "2%" });
    tp.textContent = (HOME.name + " · " + (t.place || t.title)).toUpperCase().slice(0, 34);
    var d = add(s, "text", { x: 32, y: 35.5, class: "pm-date", "text-anchor": "middle" });
    d.textContent = t.date ? fmtDate(t.date, true).toUpperCase() : "—";
    for (var i = 0; i < 4; i++) add(s, "path", { class: "pm-wave", d: "M 62 " + (18 + i * 9) + " q 7 -4 14 0 t 14 0 t 14 0 t 14 0" });
    return s;
  }

  /* ---------- world map ---------- */
  /* Land dots on an Equal Earth hex grid, from Natural Earth 1:50m land (public
     domain). bits: row-major bitmask, base64. */
  var WORLD = { cols: 220, rows: 111, s: 0.024606, rs: 0.021309, x0: -2.700479, y0: 1.306713, xmax: 2.70663, top: 1.306713, bottom: -1.037297, bits: "AAAAAAAAAAAAAf8X/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAABP/////AD8BiAB8AAAAAAAAAAAAAAAAAAAAAB//4f//4ACAAHgD/gDgAAAAAAAAAAAAAAAAAA83/gH//AAAABgD//3CAAAAAAAAAAAAAABAcAH/d/wf/8AAHAHD//////AAAAAAAAAAAAAg///////B//AAD/wj////////gAAAAAAAAAAHj/////9/H/gAAP/3/////////wAAAAAAAAAA9//////P4fwfAD/7//////////AAAAAAAAAAAn/////+PB+AcAP////////////AAAAAAAAAAD/////4u4HgAAD9///////////8AAAAAAAAAAf////+A+gOAAAP7//////////PgAAAAAAAAAA+B///wH+AAAAY/P////////8swAAAAAAAAAAB4D///wP4AAABw8/////////wDwAAAAAAAAABwAf///n/gAAAOHj/////////APAAAAAAAAAAAABf/////gAAB8P//////////gOAAAAAAAAAEAAL///9/+AAAH7///////////gwAAAAAAAAAAAAP/////4AAATv///////////AgCAAAAAAAAAAB//////AAAAT///////////+AAAAAAAAAAAAAD/////uAAAA////////////4AAAAAAAAAAAAAP////x4AAAH////////////wAAAAAAAAAAAAA/////4gAAAH//+/P//////8gAAAAAAAAAAAAP/////AAAAAf//f7///////yQAAAAAAAAAAAA/////QAAAAf//8H3///////HAAAAAAAAAAAAH////wAAAAB/PfgPP//////w4AAAAAAAAAAAAf////AAAAAH8X//+f//////BgAAAAAAAAAAAD////wAAAAAfSPv/7//////4GAAAAAAAAAAAAH////AAAAgB8AX//n/////64MAAAAAAAAAAAA////4AAAAAHwMf/+f/////7gwAAAAAAAAAAAB////gAAAAAG/IO////////jHAAAAAAAAAAAAP///8AAAAAA/8Bj///////+N8AAAAAAAAAAAAf///gAAAAAD/wAD///////8HgAAAAAAAAAAAB///4AAAAAA//xgf///////w4AAAAAAAAAAAAD///gAAAAAD//n2////////ggAAAAAAAAAAAAf//8AAAAAAP///////////+AAAAAAAAAAAAAA//4wAAAAAA/////9//////8AAAAAAAAAAAAAD/4DAAAAABv/////3//////wAAAAAAAAAAAAAP/AMAAAAAA////9/n//////AAAAAAAAAAAAAAv8AgAAAAAH////3/P/////8AAAAAAAAAAAAABfwBwAAAAAf////v+if////0AAAAAAAAAAAAAF+ADAAAAAD////+//B////+gAAAAAAAAAAAAAD4ByAAAAAP////9//B////5AAAAAAAAAgAAAAfhLgAAAAB///////4P/7/+AAAAAAAAABAAAAB+ODAAAAAD///////gP/H/QAAAAAAAAAEAAAAH5wDgAAAAP////8/8Af4f7AAAAAAAAAAAAAAAP/BvgAAAA/////5/wB/g/0CAAAAAAAAAAAAAAf4AAgAAAD/////n+AH8D/AYAAAAAAAAAAAAAAfoABAAAAP/////PwAPwP+AwAAAAAAAAAAAAAAPwAAAAAR/////9+AA8AP4CAAAAAAAAAAAAAAAfAAQAAAD//////wAB4AfwGAAAAAAAAAAAAAAA8ABAAAAf/////4AAHgR/AoAAAAAAAAAAAAAAAwMAAAAA//////gAAeAm+AwAAAAAAAAAAAAAAGD/gAAAD//////4ABwETwPAAAAAAAAAAAAAAAMP/AAAAD//////gADgAiAuAAAAAAAAAAAAAAAf/4AAAAf/////+AAOAGQA4AAAAAAAAAAAAAAA//4AAAA//////4AAMAMADwAAAAAAAAAAAAAAA//gAAAB//////AAAwAwDGAAAAAAAAAAAAAAAB//wAAAD+f///8AAAANgGIAAAAAAAAAAAAAAAP//gAAAMB////gAAAA2BwAAAAAAAAAAAAAAAAf/+AAAAAA///+AAAABsHAAAAAAAAAAAAAAAAH//4AAAAAH///wAAAAHx8CAAAAAAAAAAAAAAAP//wAAAAAP///AAAAAfH6oAAAAAAAAAAAAAAB///AAAAAB///wAAAAA4/dgAAAAAAAAAAAAAIH///AAAAAH///AAAAABx9y0AAAAAAAAAAAAAA///+AAAAAf//4AAAAAHnvHYQAAAAAAAAAAAAB////AAAAA///gAAAAAP/Z34IAAAAAAAAAAAAP///+AAAAD//8AAAAAA4bgfwAAAAAAAAAAAAA////+AAAAH//4AAAAABgFAfjAAAAAAAAAAAAD////4AAAAf//AAAAAAHAQM/yAAAAAAAAAAAAH////gAAAA//+AAAAAAPwAD8EAAAAAAAAAAAAf///+AAAAH//wAAAAAAfSgfwYAAAAAAAAAAAA////4AAAAP//gAAAAAAD2AJwYAAAAAAAAAAAD////AAAAA//8AAAAAAACgAHBAAAAAAAAAAAAH///8AAAAD//4AAAAAAAAGCAAAAAAAAAAAAAAf///gAAAAP//hAAAAAAAA+YAAAAAAAAAAAAAA///+AAAAB//+GAAAAAAAD5gAAAAAAAAAAAAAD///4AAAAH//4wAAAAAAB/GAAAAAAAAAAAAAAH///gAAAAf//jgAAAAAAH+cADAAAAAAAAAAAAP//+AAAAB//88AAAAAAB//gAIMAAAAAAAAAAAf//4AAAAH//jwAAAAAAH//AAAwAAAAAAAAAAA///AAAAAf/8OAAAAAAA//4AAAAAAAAAAAAAAD//+AAAAA//g8AAAAAAH//wAAAAAAAAAAAAAAP//wAAAAH/+HiAAAAAD///AGAAAAAAAAAAAAAf//AAAAAP/4eAAAAAAf//+AIAAAAAAAAAAAAD//4AAAAA//hwAAAAAD///4AAAAAAAAAAAAAAH/+AAAAAD/+HAAAAAAP///wAAAAAAAAAAAAAA//wAAAAAP/wYAAAAAB///+AAAAAAAAAAAAAAB//AAAAAAf/AAAAAAAD///4AAAAAAAAAAAAAAP/8AAAAAD/4AAAAAAAf///gAAAAAAAAAAAAAAf/wAAAAAH/gAAAAAAA///+AAAAAAAAAAAAAAB/+AAAAAAf8AAAAAAAH///wAAAAAAAAAAAAAAH/8AAAAAA/wAAAAAAAP///AAAAAAAAAAAAAAAf/gAAAAAD8AAAAAAAB/v/wAAAAAAAAAAAAAAA/+AAAAAAPwAAAAAAAHwP/AAAAAAAAAAAAAAAH/wAAAAAA4AAAAAAAA4B/4AAAAAAAAAAAAAAAP+AAAAAAAAAAAAAAAAAD/AAwAAAAAAAAAAAAB/4AAAAAAAAAAAAAAAAAH4ACAAAAAAAAAAAAAD/gAAAAAAAAAAAAAAAAAfgAMAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAAAQADgAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAACAAEAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAcAHAAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAABgA4AAAAAAAAAAAAAA/AAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAB8AAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAPwAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAfgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8AAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=" };
  var mapStage = $("#mapStage"), mapCanvas = $("#mapCanvas"), arcSvg = $("#mapArcs"), pinBox = $("#mapPins"), tip = $("#mapTip");
  var A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, MM = Math.sqrt(3) / 2;
  function project(lat, lng) {
    var lam = lng * Math.PI / 180, th = Math.asin(MM * Math.sin(lat * Math.PI / 180)), t2 = th * th, t6 = t2 * t2 * t2;
    return [lam * Math.cos(th) / (MM * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
  }
  var B = { x0: -WORLD.xmax - WORLD.s, x1: WORLD.xmax + WORLD.s, top: WORLD.top + 3 * WORLD.rs, bottom: WORLD.bottom - 2 * WORLD.rs };
  function pct(p) { return [(p[0] - B.x0) / (B.x1 - B.x0) * 100, (B.top - p[1]) / (B.top - B.bottom) * 100]; }
  var DOTS = (function () {
    var bin = atob(WORLD.bits), out = [];
    for (var r = 0; r < WORLD.rows; r++) for (var c = 0; c < WORLD.cols; c++) {
      var i = r * WORLD.cols + c;
      if (bin.charCodeAt(i >> 3) & (128 >> (i & 7))) out.push([WORLD.x0 + c * WORLD.s + (r & 1 ? WORLD.s / 2 : 0), WORLD.y0 - r * WORLD.rs]);
    }
    return out;
  })();
  var state = { year: "all", hot: null };
  function visible(t) { return state.year === "all" || t._year === state.year; }

  function drawDots() {
    if (!mapCanvas || !mapStage) return;
    var rect = mapStage.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.round(rect.width * dpr), H = Math.round(rect.height * dpr);
    mapCanvas.width = W; mapCanvas.height = H;
    var ctx = mapCanvas.getContext("2d");
    var sx = W / (B.x1 - B.x0), sy = H / (B.top - B.bottom);
    var rad = Math.max(0.55 * dpr, WORLD.s * sx * 0.3);
    var hot = trips.filter(function (t) { return hasPin(t) && visible(t); }).map(function (t) { return project(t.lat, t.lng); });
    var glowR = WORLD.s * 5.5;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ZT.cssVar("--map-dot") || "#bbb";
    ctx.beginPath();
    var warm = [];
    DOTS.forEach(function (d) {
      var x = (d[0] - B.x0) * sx, y = (B.top - d[1]) * sy;
      var best = Infinity;
      for (var k = 0; k < hot.length; k++) { var dx = d[0] - hot[k][0], dy = d[1] - hot[k][1], dd = dx * dx + dy * dy; if (dd < best) best = dd; }
      best = Math.sqrt(best);
      if (best < glowR) { warm.push([x, y, 1 - best / glowR]); return; }
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, Math.PI * 2);
    });
    ctx.fill();
    var accent = ZT.cssVar("--map-warm") || ZT.cssVar("--accent");
    warm.forEach(function (w) {
      ctx.globalAlpha = 0.28 + 0.72 * w[2];
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(w[0], w[1], rad * (1 + 0.25 * w[2]), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    var home = $(".pin-home", pinBox);
    if (home) home.classList.toggle("flip", (100 - parseFloat(home.style.left)) / 100 * rect.width < 96);
    var u = (B.x1 - B.x0) * 1000 / rect.width;
    $$(".arc", arcSvg).forEach(function (p) {
      p.setAttribute("stroke-width", (p.classList.contains("is-hot") ? 2.4 : 1.5) * u);
      if (PH) p.setAttribute("stroke-dasharray", (5 * u) + " " + (5 * u));
    });
  }

  var pinEls = {}, arcEls = {}, chipEls = {};
  function buildMap() {
    if (!mapStage) return;
    mapStage.style.aspectRatio = ((B.x1 - B.x0) / (B.top - B.bottom)).toFixed(4);
    var K = 1000;
    arcSvg.setAttribute("viewBox", [B.x0 * K, -B.top * K, (B.x1 - B.x0) * K, (B.top - B.bottom) * K].map(function (v) { return v.toFixed(1); }).join(" "));
    var hp = project(HOME.lat, HOME.lng), hpc = pct(hp);
    var used = {};
    trips.forEach(function (t) {
      if (!hasPin(t)) return;
      var p = project(t.lat, t.lng);
      var key = t.lat.toFixed(1) + "," + t.lng.toFixed(1), dup = used[key] || 0;
      used[key] = dup + 1;
      var hx = hp[0] * K, hy = -hp[1] * K, tx = p[0] * K, ty = -p[1] * K;
      var dx = tx - hx, dy = ty - hy, dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / dist, ny = dx / dist;
      if (ny > 0) { nx = -nx; ny = -ny; }
      var bend = 0.22 + dup * 0.08;
      var cx = (hx + tx) / 2 + nx * dist * bend, cy = (hy + ty) / 2 + ny * dist * bend;
      var path = svg("path", { class: "arc", d: "M" + hx.toFixed(1) + " " + hy.toFixed(1) + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + tx.toFixed(1) + " " + ty.toFixed(1), pathLength: PH ? null : "1", "data-trip": t.id });
      arcSvg.appendChild(path);
      arcEls[t.id] = path;
      var pc = pct(p), ang = dup * 2.1;
      var pin = el("button", {
        type: "button", class: "pin", "data-trip": t.id,
        style: "left:calc(" + pc[0].toFixed(3) + "% + " + (dup ? Math.round(Math.cos(ang) * 9) : 0) + "px);top:calc(" + pc[1].toFixed(3) + "% + " + (dup ? Math.round(Math.sin(ang) * 9) : 0) + "px)",
        "aria-label": t.title + (t.place && t.place !== t.title ? ", " + t.place : "") + (t.date ? ", " + fmtDate(t.date) : "") + ". Go to the album"
      }, [el("span", { class: "pin-dot", "aria-hidden": "true" })]);
      pin.addEventListener("mouseenter", function () { hotTrip(t.id, pin); });
      pin.addEventListener("mouseleave", function () { hotTrip(null); });
      pin.addEventListener("focus", function () { hotTrip(t.id, pin); });
      pin.addEventListener("blur", function () { hotTrip(null); });
      pin.addEventListener("click", function () { gotoTrip(t.id); });
      pinBox.appendChild(pin);
      pinEls[t.id] = pin;
    });
    var homeEl = el("span", { class: "pin-home", style: "left:" + hpc[0].toFixed(3) + "%;top:" + hpc[1].toFixed(3) + "%" }, [
      el("span", { class: "pin-dot", "aria-hidden": "true" }),
      el("span", { class: "pin-label" }, [el("span", { class: "sr-only", text: "Home: " }), HOME.name])
    ]);
    pinBox.appendChild(homeEl);
    var noPins = trips.filter(function (t) { return !hasPin(t); }).length;
    var mapNote = $("#mapNote");
    if (mapNote) {
      var withPins = trips.length - noPins;
      mapNote.textContent = PH
        ? "Sample pins until real trips are added."
        : withPins + (withPins === 1 ? " trip" : " trips") + " on the map" + (noPins ? " · " + noPins + " without a location yet" : "");
    }
    if ("IntersectionObserver" in window && !ZT.reduced()) {
      mapStage.classList.add("is-waiting");
      new IntersectionObserver(function (es, io) {
        if (!es[0].isIntersecting) return;
        mapStage.classList.remove("is-waiting");
        mapStage.classList.add("is-drawn");
        io.disconnect();
      }, { threshold: 0.35 }).observe(mapStage);
    } else mapStage.classList.add("is-drawn");
  }
  function hotTrip(id, anchor) {
    state.hot = id;
    mapStage && mapStage.classList.toggle("has-hot", !!id);
    Object.keys(pinEls).forEach(function (k) { pinEls[k].classList.toggle("is-hot", k === id); });
    Object.keys(arcEls).forEach(function (k) { arcEls[k].classList.toggle("is-hot", k === id); });
    Object.keys(chipEls).forEach(function (k) { chipEls[k].classList.toggle("is-hot", k === id); });
    var u = mapStage ? (B.x1 - B.x0) * 1000 / (mapStage.getBoundingClientRect().width || 1) : 1;
    Object.keys(arcEls).forEach(function (k) { arcEls[k].setAttribute("stroke-width", (k === id ? 2.4 : 1.5) * u); });
    if (!tip) return;
    var t = id && byId[id];
    if (!t || !anchor) { tip.hidden = true; return; }
    tip.textContent = "";
    tip.appendChild(el("strong", { text: t.title }));
    tip.appendChild(el("span", { text: [t.place !== t.title ? t.place : "", fmtDate(t.date)].filter(Boolean).join(" · ") }));
    tip.appendChild(el("span", { class: "tip-sub", text: countText(t) + (PH ? " · sample" : "") }));
    tip.hidden = false;
    var sr = mapStage.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    var x = ar.left + ar.width / 2 - sr.left, y = ar.top - sr.top;
    var tw = tip.offsetWidth;
    x = Math.max(tw / 2 + 6, Math.min(sr.width - tw / 2 - 6, x));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
    tip.classList.toggle("is-below", y < tip.offsetHeight + 16);
  }

  /* trip strip under the map (also the accessible list of places) */
  function buildStrip() {
    var strip = $("#tripStrip");
    if (!strip) return;
    trips.forEach(function (t) {
      var b = el("button", { type: "button", class: "strip-chip", "data-trip": t.id }, [
        el("span", { class: "sc-date", text: fmtDate(t.date, true) || "Undated" }),
        el("span", { class: "sc-title", text: t.title })
      ]);
      b.addEventListener("mouseenter", function () { hotTrip(t.id, pinEls[t.id]); });
      b.addEventListener("mouseleave", function () { hotTrip(null); });
      b.addEventListener("focus", function () { hotTrip(t.id, pinEls[t.id]); });
      b.addEventListener("blur", function () { hotTrip(null); });
      b.addEventListener("click", function () { gotoTrip(t.id); });
      strip.appendChild(el("li", null, [b]));
      chipEls[t.id] = b;
    });
  }

  /* ---------- albums ---------- */
  var listEl = $("#tripList");
  function tileNode(t, m, i) {
    var r = ratio(m), n = t.media.length;
    var what = m.type === "photo" ? "photo" : "video";
    var b = el("button", {
      type: "button", class: "tile tile-" + m.type + (m.placeholder ? " is-ph" : ""), style: "--r:" + r.toFixed(4) + ";flex-grow:" + (r * 100).toFixed(1), "data-i": i,
      "aria-label": "Open " + what + " " + (i + 1) + " of " + n + (m.caption ? ": " + m.caption : "")
    });
    b.appendChild(previewNode(t, m, i, false));
    if (m.placeholder) b.appendChild(phBadge(m.type));
    if (m.type !== "photo") b.appendChild(el("span", { class: "tile-play", "aria-hidden": "true" }, [ic(ICON.play)]));
    if (m.caption) b.appendChild(el("span", { class: "tile-cap", "aria-hidden": "true", text: m.caption }));
    b.addEventListener("click", function () { openViewer(t, i, b); });
    return b;
  }
  function tripNode(t) {
    var art = el("article", { class: "trip", id: "trip-" + t.id, "aria-labelledby": "tt-" + t.id });
    var side = el("div", { class: "trip-side" });
    side.appendChild(el("p", { class: "trip-stamp" }, [
      el("span", { class: "ts-num", text: String(t._n + 1).padStart(2, "0") }),
      t.date ? el("time", { datetime: t.date, text: fmtDate(t.date) }) : el("span", { text: "Undated" }),
      PH ? el("span", { class: "ts-sample", text: "Sample" }) : null
    ]));
    side.appendChild(el("h3", { class: "trip-title", id: "tt-" + t.id, text: t.title }));
    if (t.place && t.place !== t.title) side.appendChild(el("p", { class: "trip-place" }, [ic(ICON.pin), t.place]));
    if (t.story && t.story.length) {
      var st = el("div", { class: "trip-story lvl" });
      t.story.forEach(function (p, k) { st.appendChild(el("p", { "data-l": k === 0 ? "2 3" : "3", text: p })); });
      side.appendChild(st);
    }
    side.appendChild(el("p", { class: "trip-count", text: countText(t) }));
    var acts = el("div", { class: "trip-actions" });
    var open = el("button", { type: "button", class: "chip-link", text: "Open album" });
    open.addEventListener("click", function () { openViewer(t, 0, open); });
    acts.appendChild(open);
    if (hasPin(t)) {
      var onMap = el("button", { type: "button", class: "chip-link", text: "Show on map" });
      onMap.addEventListener("click", function () { showOnMap(t.id); });
      acts.appendChild(onMap);
    }
    side.appendChild(acts);
    art.appendChild(side);
    var grid = el("div", { class: "trip-grid" });
    t.media.forEach(function (m, i) { grid.appendChild(tileNode(t, m, i)); });
    art.appendChild(grid);
    return art;
  }
  function markMore() {
    var lvl = +ZT.detail();
    $$(".trip").forEach(function (art) {
      var tiles = $$(".tile", art), n = tiles.length;
      var shown = lvl === 2 ? Math.min(6, n) : n;
      tiles.forEach(function (b, i) {
        if (lvl === 2 && i === shown - 1 && n > shown) b.setAttribute("data-more", "+" + (n - shown));
        else b.removeAttribute("data-more");
      });
    });
  }
  function buildAlbums() {
    if (!listEl) return;
    listEl.textContent = "";
    if (!trips.length) {
      listEl.appendChild(el("p", { class: "trip-empty", text: "Photos are on their way. Check back soon." }));
      return;
    }
    trips.forEach(function (t) { listEl.appendChild(tripNode(t)); });
    markMore();
  }
  function buildYears() {
    var seg = $("#yearSeg");
    if (!seg) return;
    var years = [];
    trips.forEach(function (t) { if (t._year && years.indexOf(t._year) < 0) years.push(t._year); });
    if (years.length < 2) { seg.hidden = true; return; }
    ["all"].concat(years).forEach(function (y) {
      var b = el("button", { type: "button", role: "radio", "aria-checked": y === "all" ? "true" : "false", tabindex: y === "all" ? "0" : "-1", "data-year": y, text: y === "all" ? "All years" : y });
      seg.appendChild(b);
    });
    function pick(y, focus) {
      state.year = y;
      $$("button", seg).forEach(function (b) {
        var on = b.getAttribute("data-year") === y;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      applyFilter();
    }
    seg.addEventListener("click", function (e) { var b = e.target.closest("[data-year]"); if (b) pick(b.getAttribute("data-year")); });
    seg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var bs = $$("button", seg), i = bs.findIndex(function (b) { return b.getAttribute("aria-checked") === "true"; });
      i = (i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length;
      pick(bs[i].getAttribute("data-year"), true);
    });
  }
  function applyFilter() {
    var shown = 0;
    trips.forEach(function (t) {
      var on = visible(t);
      if (on) shown++;
      var art = $("#trip-" + t.id);
      if (art) art.hidden = !on;
      if (pinEls[t.id]) pinEls[t.id].classList.toggle("is-off", !on);
      if (arcEls[t.id]) arcEls[t.id].classList.toggle("is-off", !on);
      if (chipEls[t.id]) chipEls[t.id].classList.toggle("is-off", !on);
    });
    var c = $("#albumCount");
    if (c) c.textContent = state.year === "all" ? plural(trips.length, "trip") : plural(shown, "trip") + " in " + state.year;
    drawDots();
  }
  function flash(node) { node.classList.remove("is-flash"); void node.offsetWidth; node.classList.add("is-flash"); }
  function gotoTrip(id) {
    var t = byId[id];
    if (!t) return;
    if (!visible(t)) { var all = $('#yearSeg [data-year="all"]'); if (all) all.click(); }
    var art = $("#trip-" + id);
    if (!art) return;
    art.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "start" });
    flash(art);
  }
  function showOnMap(id) {
    if (!mapStage) return;
    mapStage.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "center" });
    setTimeout(function () {
      var pin = pinEls[id];
      if (!pin) return;
      hotTrip(id, pin);
      flash(pin);
      setTimeout(function () { if (state.hot === id && document.activeElement !== pin) hotTrip(null); }, 2600);
    }, ZT.reduced() ? 0 : 450);
  }

  /* ---------- viewer (lightbox) ---------- */
  var dlg = $("#viewer"), stage = $("#vStage"), vCount = $("#vCount"), vTrip = $("#vTrip"), vCap = $("#vCap"), vMeta = $("#vMeta");
  var vPrev = $("#vPrev"), vNext = $("#vNext"), vPlay = $("#vPlay");
  var cur = { t: null, i: 0, from: null }, showTimer = 0;
  function render() {
    var t = cur.t, m = t.media[cur.i], n = t.media.length;
    stage.textContent = "";
    var box = el("div", { class: "v-media v-" + m.type + (m.placeholder ? " is-ph" : ""), style: "--r:" + ratio(m).toFixed(4) });
    var alt = m.caption || (m.type === "photo" ? "Photo" : "Video") + " from " + (t.place || t.title);
    if (m.placeholder) {
      box.appendChild(phArt(m.placeholder, seedFor(t, cur.i)));
      box.appendChild(el("span", { class: "ph-badge big" }, [ic(m.type === "photo" ? ICON.camera : ICON.play), el("span", { text: m.type === "photo" ? "Photo coming soon" : "Video coming soon" })]));
    } else if (m.type === "photo") {
      var img = el("img", { alt: alt, src: m.thumb || m.src, decoding: "async" });
      box.appendChild(img);
      if (m.thumb && m.thumb !== m.src) {
        var full = new Image();
        full.onload = function () { if (cur.t === t && t.media[cur.i] === m) img.src = m.src; };
        full.src = m.src;
      }
    } else if (m.type === "video") {
      box.appendChild(el("video", { src: m.src, controls: true, playsinline: true, preload: "metadata", poster: m.poster || null, "aria-label": alt }));
    } else {
      box.appendChild(el("iframe", { src: m.src, title: alt + " (" + platform(m.src) + ")", allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" }));
    }
    stage.appendChild(box);
    vCount.textContent = (cur.i + 1) + " / " + n;
    vTrip.textContent = t.title;
    vCap.textContent = m.caption || "";
    vCap.hidden = !vCap.textContent;
    vMeta.textContent = [t.place && t.place !== t.title ? t.place : "", fmtDate(m.taken || t.date)].filter(Boolean).join(" · ");
    vPrev.disabled = n < 2; vNext.disabled = n < 2;
    var nx = t.media[(cur.i + 1) % n];
    if (nx && nx.type === "photo" && !nx.placeholder) { var pre = new Image(); pre.src = nx.thumb || nx.src; }
  }
  function openViewer(t, i, from) {
    if (!dlg) return;
    cur = { t: t, i: i || 0, from: from || null };
    render();
    ZT.openDialog(dlg);
    setTimeout(function () { (t.media.length > 1 ? vNext : $("[data-close]", dlg)).focus(); }, 20);
  }
  function step(d) {
    if (!cur.t) return;
    var n = cur.t.media.length;
    cur.i = (cur.i + d + n) % n;
    render();
  }
  function stopShow() {
    clearInterval(showTimer); showTimer = 0;
    if (vPlay) vPlay.setAttribute("aria-pressed", "false");
  }
  if (dlg) {
    vPrev.addEventListener("click", function () { stopShow(); step(-1); });
    vNext.addEventListener("click", function () { stopShow(); step(1); });
    if (vPlay) vPlay.addEventListener("click", function () {
      if (showTimer) { stopShow(); return; }
      vPlay.setAttribute("aria-pressed", "true");
      showTimer = setInterval(function () {
        var m = cur.t && cur.t.media[cur.i];
        if (m && m.type !== "photo" && !m.placeholder) return;
        step(1);
      }, 3800);
    });
    dlg.addEventListener("keydown", function (e) {
      if (e.target && /^(VIDEO|IFRAME)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); stopShow(); step(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stopShow(); step(-1); }
    });
    stage.addEventListener("click", function (e) { if (e.target === stage) ZT.closeDialog(dlg); });
    var sx0 = null, sy0 = 0;
    stage.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" || e.target.closest("video, iframe")) return; sx0 = e.clientX; sy0 = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
      if (sx0 === null) return;
      var dx = e.clientX - sx0, dy = e.clientY - sy0;
      sx0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { stopShow(); step(dx < 0 ? 1 : -1); }
    });
    stage.addEventListener("pointercancel", function () { sx0 = null; });
    dlg.addEventListener("close", function () {
      stopShow();
      stage.textContent = "";
      if (cur.from && document.contains(cur.from)) cur.from.focus();
    });
  }

  /* "Surprise me": a random photo from the trips on show */
  var surprise = $("#surpriseBtn");
  if (surprise) surprise.addEventListener("click", function () {
    var pool = [];
    trips.forEach(function (t) { if (visible(t)) t.media.forEach(function (m, i) { pool.push([t, i]); }); });
    if (!pool.length) return;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    openViewer(pick[0], pick[1], surprise);
  });

  /* ---------- wire up ---------- */
  buildMap();
  buildStrip();
  buildAlbums();
  buildYears();
  applyFilter();
  document.addEventListener("zt:detail", markMore);
  document.addEventListener("zt:theme", function () { requestAnimationFrame(drawDots); });
  if (mapStage && "ResizeObserver" in window) {
    var lastW = 0, rt = 0;
    new ResizeObserver(function () {
      var w = Math.round(mapStage.getBoundingClientRect().width);
      if (Math.abs(w - lastW) < 2) return;
      lastW = w; clearTimeout(rt); rt = setTimeout(drawDots, 60);
    }).observe(mapStage);
  } else window.addEventListener("resize", drawDots);

  /* trips in the ⌘K palette */
  if (ZT.paletteExtra) trips.forEach(function (t) {
    ZT.paletteExtra.push({ g: "Trips", icon: "✈", label: t.title, sub: [t.place !== t.title ? t.place : "", fmtDate(t.date, true)].filter(Boolean).join(" · "), extra: (t.story || []).join(" "), run: function () { gotoTrip(t.id); } });
  });

  /* deep link: travel/#trip-<id> */
  var h = decodeURIComponent(location.hash || "");
  if (h.indexOf("#trip-") === 0 && byId[h.slice(6)]) setTimeout(function () { gotoTrip(h.slice(6)); }, 60);
})();
