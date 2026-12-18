/* Publications explorer: search, filters, year chart, co-author graph,
   BibTeX + formatted citations, and live citation counts from OpenAlex. */
(function () {
  "use strict";
  var ZT = window.ZT, SITE = window.SITE;
  var listEl = document.getElementById("pubList");
  if (!ZT || !SITE || !listEl) return;
  var el = ZT.el, S = ZT.svg, $ = function (id) { return document.getElementById(id); };
  var ME = SITE.profile.me || "Zusheng Tan";
  var THEMES = SITE.themes;
  var TCOL = {};
  THEMES.forEach(function (t, i) { TCOL[t.id] = "var(--t" + (i + 1) + ")"; });
  var TLAB = {};
  THEMES.forEach(function (t) { TLAB[t.id] = t.short; });

  function clean(a) { return a.replace(/[†*]/g, "").trim(); }
  var pubs = SITE.publications.map(function (p) {
    var authorsClean = p.authors.map(clean);
    var mi = authorsClean.indexOf(ME), mine = p.authors[mi] || "";
    var role = null;
    if (p.authors.length === 1 && mi === 0) role = "Sole author";
    else if (mi === 0 && mine.indexOf("†") === -1) role = "First author";
    else if (mine.indexOf("†") > -1) role = "Co-first author";
    else if (mine.indexOf("*") > -1) role = "Corresponding author";
    var o = {};
    for (var k in p) o[k] = p[k];
    o.authorsClean = authorsClean;
    o.role = role;
    o.lead = role === "First author" || role === "Co-first author" || role === "Sole author";
    o.primary = p.themes[0];
    o.search = ((p.alias || "") + " " + p.title + " " + authorsClean.join(" ") + " " + p.venue + " " + p.venueShort + " " + p.year + " " + p.tldr + " " + p.themes.map(function (t) { return TLAB[t]; }).join(" ")).toLowerCase();
    return o;
  });
  var byId = {};
  pubs.forEach(function (p) { byId[p.id] = p; });
  var YEARS = [];
  (function () {
    var ys = pubs.map(function (p) { return p.year; });
    for (var y = Math.min.apply(null, ys); y <= Math.max.apply(null, ys); y++) YEARS.push(y);
  })();

  var state = { q: "", themes: [], type: "all", lead: false, sort: "year", year: null, author: null, view: "list" };

  function tokens() { return state.q.toLowerCase().split(/\s+/).filter(Boolean); }
  function matches(p, ignore) {
    ignore = ignore || {};
    if (state.type !== "all" && p.type !== state.type) return false;
    if (!ignore.themes && state.themes.length && !p.themes.some(function (t) { return state.themes.indexOf(t) > -1; })) return false;
    if (state.lead && !p.lead) return false;
    if (state.author && p.authorsClean.indexOf(state.author) === -1) return false;
    if (!ignore.year && state.year && p.year !== state.year) return false;
    var tk = tokens();
    for (var i = 0; i < tk.length; i++) if (p.search.indexOf(tk[i]) === -1) return false;
    return true;
  }
  function anyFilter() { return !!(state.q || state.themes.length || state.type !== "all" || state.lead || state.year || state.author); }

  /* ---------- highlight helper (text nodes only, no innerHTML) ---------- */
  function hl(text) {
    var tk = tokens().filter(function (t) { return t.length > 1; });
    var frag = document.createDocumentFragment();
    if (!tk.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    var re = new RegExp("(" + tk.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "gi");
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      frag.appendChild(el("mark", { class: "hl", text: m[0] }));
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    return frag;
  }

  /* ---------- icons ---------- */
  var ICON = {
    paper: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5 M9 13h6 M9 17h6",
    pdf: "M12 4v11 M7 10l5 5 5-5 M5 20h14",
    code: "M9 8l-4 4 4 4 M15 8l4 4-4 4",
    bib: "M4 6h16 M4 12h10 M4 18h13",
    fig: "M4 5h16v14H4z M4 15l4-4 4 4 3-3 5 5",
    arxiv: "M7 4l10 16 M17 4L7 20",
    data: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"
  };
  function ic(name) {
    var s = S("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
    s.appendChild(S("path", { d: ICON[name] }));
    return s;
  }

  /* ---------- filters UI ---------- */
  var themeBox = $("themeFilters"), activeBox = $("activeFilters"), countEl = $("pubCount");
  function renderThemeChips() {
    themeBox.textContent = "";
    THEMES.forEach(function (t) {
      var n = pubs.filter(function (p) { return p.themes.indexOf(t.id) > -1 && matches(p, { themes: true }); }).length;
      var on = state.themes.indexOf(t.id) > -1;
      var b = el("button", { type: "button", class: "tf-chip" + (state.themes.length && !on ? " is-dim" : ""), "aria-pressed": on ? "true" : "false", style: "--tc:" + TCOL[t.id] }, [
        el("i", { "aria-hidden": "true" }), t.label, el("span", { class: "n", text: String(n) })
      ]);
      b.addEventListener("click", function () {
        var i = state.themes.indexOf(t.id);
        if (i > -1) state.themes.splice(i, 1); else state.themes.push(t.id);
        render();
      });
      themeBox.appendChild(b);
    });
  }
  function renderActive() {
    activeBox.textContent = "";
    function chip(label, clear) {
      var b = el("button", { type: "button", class: "af-chip", "aria-label": "Remove filter: " + label }, [label]);
      var x = S("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }); x.appendChild(S("path", { d: "M7 7l10 10M17 7 7 17" }));
      b.appendChild(x);
      b.addEventListener("click", function () { clear(); render(); });
      activeBox.appendChild(b);
    }
    if (state.year) chip("Year " + state.year, function () { state.year = null; });
    if (state.author) chip("With " + state.author, function () { state.author = null; });
    if (anyFilter()) {
      var r = el("button", { type: "button", class: "chip-link", text: "Clear all" });
      r.addEventListener("click", function () { resetFilters(); render(); });
      activeBox.appendChild(r);
    }
  }
  function resetFilters() {
    state.q = ""; state.themes = []; state.type = "all"; state.lead = false; state.year = null; state.author = null;
    var s = $("pubSearch"); if (s) s.value = "";
    var l = $("pubLead"); if (l) l.checked = false;
    ZT.$$("#pubType [data-type]").forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-type") === "all" ? "true" : "false"); });
  }

  /* ---------- mix summary ---------- */
  function renderMix(list) {
    var box = $("pubMix");
    if (!box) return;
    box.textContent = "";
    [["journal", "journal articles"], ["conference", "conference papers"], ["thesis", "PhD thesis"]].forEach(function (t) {
      var n = list.filter(function (p) { return p.type === t[0]; }).length;
      box.appendChild(el("div", null, [el("dt", { text: t[1] }), el("dd", { text: String(n) })]));
    });
  }

  /* ---------- year chart (stacked columns, fixed theme order) ---------- */
  var chart = $("yearChart"), ytip = $("yearTip"), ytable = $("yearTable");
  function renderChart() {
    if (!chart) return;
    while (chart.firstChild) chart.removeChild(chart.firstChild);
    var base = pubs.filter(function (p) { return matches(p, { year: true }); });
    var data = YEARS.map(function (y) {
      var row = { year: y, total: 0 };
      THEMES.forEach(function (t) { row[t.id] = 0; });
      base.forEach(function (p) { if (p.year === y) { row[p.primary]++; row.total++; } });
      return row;
    });
    /* viewBox tracks the rendered width so labels draw at their true size */
    var w = Math.max(280, Math.round(chart.getBoundingClientRect().width) || 420), h = 172, ml = 28, mr = 8, mt = 20, mb = 26;
    chart.setAttribute("viewBox", "0 0 " + w + " " + h);
    var maxV = Math.max(4, Math.max.apply(null, data.map(function (d) { return d.total; })));
    var step = maxV > 8 ? 4 : 2, top = Math.ceil(maxV / step) * step;
    var Y = function (v) { return mt + (1 - v / top) * (h - mt - mb); };
    for (var v = 0; v <= top; v += step) {
      chart.appendChild(S("line", { x1: ml, x2: w - mr, y1: Y(v), y2: Y(v), class: v === 0 ? "baseline" : "gridline", stroke: v === 0 ? "var(--axis)" : "var(--grid)" }));
      chart.appendChild(S("text", { x: ml - 7, y: Y(v) + 4, "text-anchor": "end" }, String(v)));
    }
    var band = (w - ml - mr) / data.length, bw = Math.min(24, band * 0.5);
    var labelLayer = S("g", { "aria-hidden": "true", "pointer-events": "none" });
    data.forEach(function (d, i) {
      var cx = ml + band * (i + 0.5);
      var g = S("g", { class: "yc-col" + (state.year && state.year !== d.year ? " is-off" : "") + (state.year === d.year ? " is-selected" : ""), tabindex: "0", role: "button",
        "aria-label": d.year + " " + d.total + " publication" + (d.total === 1 ? "" : "s") + ". " + (state.year === d.year ? "Press Enter to clear the year filter." : "Press Enter to filter by this year."), "aria-pressed": state.year === d.year ? "true" : "false" });
      g.appendChild(S("rect", { class: "yc-hit", x: cx - band / 2 + 2, y: mt - 14, width: band - 4, height: h - mt + 12, rx: 8, fill: "transparent" }));
      var y0 = Y(0), segs = THEMES.filter(function (t) { return d[t.id] > 0; });
      /* stack bottom-up; a 2px surface gap separates segments; only the top one is rounded */
      segs.forEach(function (t, k) {
        var segH = Y(0) - Y(d[t.id]), yTop = y0 - segH, isTop = k === segs.length - 1;
        var drawH = isTop ? segH : segH - 2;
        y0 = yTop;
        if (drawH <= 0) return;
        if (isTop) {
          var r = Math.min(4, drawH, bw / 2), x = cx - bw / 2, yb = yTop + drawH;
          g.appendChild(S("path", { class: "yc-seg", fill: TCOL[t.id], d: "M" + x + " " + yb + " V" + (yTop + r) + " Q" + x + " " + yTop + " " + (x + r) + " " + yTop + " H" + (x + bw - r) + " Q" + (x + bw) + " " + yTop + " " + (x + bw) + " " + (yTop + r) + " V" + yb + " Z" }));
        } else {
          g.appendChild(S("rect", { class: "yc-seg", fill: TCOL[t.id], x: cx - bw / 2, y: yTop + 2, width: bw, height: drawH }));
        }
      });
      /* labels live outside the button so its accessible name stays the aria-label */
      labelLayer.appendChild(S("text", { class: "yc-year-label" + (state.year === d.year ? " is-selected" : ""), x: cx, y: h - 6, "text-anchor": "middle" }, String(d.year)));
      if (d.total) labelLayer.appendChild(S("text", { class: "yc-total", x: cx, y: Y(d.total) - 6, "text-anchor": "middle" }, String(d.total)));
      function toggle() { state.year = state.year === d.year ? null : d.year; render(); var again = chart.querySelectorAll(".yc-col")[i]; if (again) again.focus(); }
      g.addEventListener("click", toggle);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      function showTip() {
        ytip.hidden = false; ytip.textContent = "";
        ytip.appendChild(el("div", { class: "tl", text: d.year }));
        ytip.appendChild(el("div", { class: "row" }, [el("span", { class: "tv", text: d.total + " total" })]));
        THEMES.forEach(function (t) {
          if (!d[t.id]) return;
          ytip.appendChild(el("div", { class: "row" }, [el("i", { class: "sw", style: "background:" + TCOL[t.id] }), el("span", { class: "tv", text: String(d[t.id]) }), el("span", { class: "tl", text: t.short })]));
        });
        var cr = chart.getBoundingClientRect(), wr = chart.parentNode.getBoundingClientRect();
        ytip.style.left = (cr.left - wr.left + cx / w * cr.width) + "px";
        ytip.style.top = (cr.top - wr.top + Y(d.total) / h * cr.height - 4) + "px";
      }
      g.addEventListener("pointerenter", showTip);
      g.addEventListener("focus", showTip);
      g.addEventListener("pointerleave", function () { ytip.hidden = true; });
      g.addEventListener("blur", function () { ytip.hidden = true; });
      chart.appendChild(g);
    });
    chart.appendChild(labelLayer);
    /* accessible table twin */
    if (ytable) {
      ytable.textContent = "";
      ytable.appendChild(el("caption", { text: "Publications per year by theme (current filters)" }));
      var head = el("tr", null, [el("th", { text: "Year" })].concat(THEMES.map(function (t) { return el("th", { text: t.label }); })).concat([el("th", { text: "Total" })]));
      ytable.appendChild(head);
      data.forEach(function (d) {
        ytable.appendChild(el("tr", null, [el("td", { text: String(d.year) })].concat(THEMES.map(function (t) { return el("td", { text: String(d[t.id]) }); })).concat([el("td", { text: String(d.total) })])));
      });
    }
  }

  /* ---------- list ---------- */
  function authorsNode(p) {
    var frag = el("p", { class: "pub-authors" });
    p.authors.forEach(function (a, i) {
      var name = clean(a), marks = a.replace(name, "").replace(/\s/g, "");
      if (i) frag.appendChild(document.createTextNode(", "));
      if (name === ME) { var s = el("span", { class: "me" }); s.appendChild(hl(name)); frag.appendChild(s); }
      else frag.appendChild(hl(name));
      if (marks) frag.appendChild(el("span", { class: "mark", title: marks.indexOf("†") > -1 ? "Equal contribution" : "Corresponding author", text: marks }));
    });
    return frag;
  }
  function pubNode(p) {
    var art = el("article", { class: "pub", id: "pub-" + p.id, style: "--tc:" + TCOL[p.primary] });
    var meta = el("div", { class: "pub-meta" }, [
      el("span", { class: "venue-badge", title: p.venue }, [el("i", { "aria-hidden": "true" }), p.venueShort]),
      p.alias ? el("span", { class: "alias-badge", text: p.alias }) : null,
      p.role ? el("span", { class: "role-badge", text: p.role }) : null,
      p.selected ? el("span", { class: "sel-badge", text: "★ Selected" }) : null,
      state.sort !== "year" ? el("span", { class: "sel-badge", text: String(p.year) }) : null
    ]);
    art.appendChild(meta);
    var h = el("h4", { class: "pub-title" });
    var a = el("a", { href: p.url, target: "_blank", rel: "noopener" });
    a.appendChild(hl(p.title));
    h.appendChild(a);
    art.appendChild(h);
    art.appendChild(authorsNode(p));
    var venue = el("p", { class: "pub-venue" });
    venue.appendChild(el("em", { text: p.venue }));
    venue.appendChild(document.createTextNode((p.details ? ", " + p.details : "") + " · " + p.year));
    art.appendChild(venue);
    /* abstract folded by default; readers click "Abstract" to unfold */
    var blurb = el("details", { class: "pub-blurb" }, [
      el("summary", null, [el("span", { class: "tag", text: p.abstract ? "Abstract" : "Overview" })]),
      el("p", { text: p.abstract || p.overview || p.summary })
    ]);
    art.appendChild(blurb);
    var act = el("div", { class: "pub-actions" });
    function link(icon, label, href) { var x = el("a", { class: "pa", href: href, target: "_blank", rel: "noopener" }); x.appendChild(ic(icon)); x.appendChild(document.createTextNode(label)); act.appendChild(x); }
    link("paper", "Paper", p.url);
    if (p.pdf) link("pdf", "PDF", p.pdf);
    if (p.arxiv) link("arxiv", "arXiv", p.arxiv);
    if (p.code) link("code", "Code", p.code);
    if (p.data) link("data", "Dataset", p.data);
    if (p.figure && ZT.openFigure) {
      var fb = el("button", { type: "button", class: "pa" }); fb.appendChild(ic("fig")); fb.appendChild(document.createTextNode("Figure"));
      fb.addEventListener("click", function () { ZT.openFigure(p); });
      act.appendChild(fb);
    }
    var bb = el("button", { type: "button", class: "pa", "aria-haspopup": "dialog" }); bb.appendChild(ic("bib")); bb.appendChild(document.createTextNode("BibTeX"));
    bb.addEventListener("click", function () { openBib(p); });
    act.appendChild(bb);
    if (p.cites) act.appendChild(el("span", { class: "pa-cites", "data-cites": p.id }, ["Cited by ", el("b", { text: String(p.cites) })]));
    art.appendChild(act);
    return art;
  }
  function renderList(list) {
    listEl.textContent = "";
    if (!list.length) {
      var empty = el("div", { class: "pub-empty" }, ["No papers match these filters. "]);
      var b = el("button", { type: "button", class: "linklike", text: "Clear all filters" });
      b.addEventListener("click", function () { resetFilters(); render(); });
      empty.appendChild(b);
      listEl.appendChild(empty);
      return;
    }
    if (state.sort === "cites") {
      var sorted = list.slice().sort(function (a, b) { return (b.cites == null ? -1 : b.cites) - (a.cites == null ? -1 : a.cites); });
      var grp = el("div", { class: "pub-year" }, [el("h3", { text: "By citations" })]);
      var items = el("div", { class: "pub-items" });
      sorted.forEach(function (p) { items.appendChild(pubNode(p)); });
      grp.appendChild(items);
      listEl.appendChild(grp);
      return;
    }
    YEARS.slice().reverse().forEach(function (y) {
      var inYear = list.filter(function (p) { return p.year === y; }).sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
      if (!inYear.length) return;
      var g = el("div", { class: "pub-year" }, [el("h3", { text: String(y) })]);
      var items = el("div", { class: "pub-items" });
      inYear.forEach(function (p) { items.appendChild(pubNode(p)); });
      g.appendChild(items);
      listEl.appendChild(g);
    });
  }

  function render() {
    var list = pubs.filter(function (p) { return matches(p); });
    renderThemeChips();
    renderActive();
    renderChart();
    renderMix(list);
    if (state.view === "list") renderList(list);
    else renderGraph();
    var n = list.length, total = pubs.length;
    if (countEl) countEl.textContent = anyFilter() ? "Showing " + n + " of " + total + " entries" : total + " entries · newest first";
  }

  /* ---------- BibTeX & citations ---------- */
  var bibDialog = $("bibDialog"), bibPre = $("bibPre"), bibTitle = $("bibTitle"), curBib = null;
  function initials(given) {
    return given.split(/\s+/).map(function (part) {
      return part.split("-").map(function (s) { return s ? s[0].toUpperCase() + "." : ""; }).join("-");
    }).join(" ");
  }
  function apaName(full) {
    var parts = full.split(/\s+/), last = parts.pop();
    return last + ", " + initials(parts.join(" "));
  }
  function formatted(p) {
    var names = p.authorsClean.map(apaName);
    var au = names.length > 1 ? names.slice(0, -1).join(", ") + ", & " + names[names.length - 1] : names[0];
    var where = p.type === "thesis" ? "[Doctoral dissertation, Lingnan University]" : p.venue + (p.details ? ", " + p.details : "");
    var link = p.doi ? "https://doi.org/" + p.doi : p.url;
    return au + " (" + p.year + "). " + p.title + ". " + where + ". " + link;
  }
  function openBib(p) {
    curBib = p;
    if (bibTitle) bibTitle.textContent = "Cite · " + p.venueShort + " " + p.year;
    if (bibPre) bibPre.textContent = p.bibtex;
    ZT.openDialog(bibDialog);
  }
  var bc = $("bibCopy"); if (bc) bc.addEventListener("click", function () { if (curBib) ZT.copy(curBib.bibtex, "BibTeX"); });
  var fc = $("bibCiteCopy"); if (fc) fc.addEventListener("click", function () { if (curBib) ZT.copy(formatted(curBib), "Citation"); });
  function downloadBib(all) {
    var list = all ? pubs : pubs.filter(function (p) { return matches(p); });
    var text = "% Zusheng (Allen) Tan · publications · exported " + new Date().toISOString().slice(0, 10) + "\n\n" + list.map(function (p) { return p.bibtex; }).join("\n\n") + "\n";
    var url = URL.createObjectURL(new Blob([text], { type: "application/x-bibtex" }));
    var a = el("a", { href: url, download: "zusheng-tan-publications.bib" });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    ZT.toast("Downloaded " + list.length + " BibTeX entr" + (list.length === 1 ? "y" : "ies"));
  }
  var db = $("downloadBib"); if (db) db.addEventListener("click", function () { downloadBib(false); });

  /* ---------- live citations (OpenAlex), cached for a day ---------- */
  function applyCites(m, live) {
    var changed = false;
    pubs.forEach(function (p) {
      if (!p.doi) return;
      var v = m[p.doi.toLowerCase()];
      if (typeof v === "number" && v !== p.cites) { p.cites = v; changed = true; }
    });
    var src = $("citeSource");
    if (src && live) src.textContent = "Citation counts live from OpenAlex";
    if (changed) render();
  }
  function refreshCites() {
    if (!window.fetch) return;
    var cached = null;
    try { cached = JSON.parse(ZT.store.get("zt-cites") || "null"); } catch (e) {}
    if (cached && cached.m && Date.now() - cached.t < 864e5) { applyCites(cached.m, true); return; }
    var dois = pubs.filter(function (p) { return p.doi; }).map(function (p) { return p.doi.toLowerCase(); });
    var url = "https://api.openalex.org/works?filter=" + encodeURIComponent("doi:" + dois.join("|")) + "&select=doi,cited_by_count&per-page=50";
    fetch(url).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (d) {
      var m = {};
      (d.results || []).forEach(function (w) { if (w.doi) m[w.doi.replace(/^https?:\/\/doi\.org\//, "").toLowerCase()] = w.cited_by_count; });
      ZT.store.set("zt-cites", JSON.stringify({ t: Date.now(), m: m }));
      applyCites(m, true);
    }).catch(function () { /* keep the snapshot counts */ });
  }

  /* ---------- co-author graph: a radial constellation grouped by theme ---------- */
  var graphBox = $("pubGraph"), gsvg = $("graphSvg"), gtip = $("graphTip"), graph = null;
  function buildGraph() {
    var nodes = {}, edges = {};
    pubs.forEach(function (p) {
      var co = p.authorsClean.filter(function (a) { return a !== ME; });
      co.forEach(function (a) {
        if (!nodes[a]) nodes[a] = { id: a, n: 0, themes: {}, papers: [] };
        nodes[a].n++; nodes[a].papers.push(p);
        nodes[a].themes[p.primary] = (nodes[a].themes[p.primary] || 0) + 1;
      });
      for (var i = 0; i < co.length; i++) for (var j = i + 1; j < co.length; j++) {
        var k = co[i] < co[j] ? co[i] + "|" + co[j] : co[j] + "|" + co[i];
        edges[k] = (edges[k] || 0) + 1;
      }
    });
    var list = Object.keys(nodes).map(function (k) {
      var nd = nodes[k], best = null;
      THEMES.forEach(function (t) { if (nd.themes[t.id] && (!best || nd.themes[t.id] > nd.themes[best])) best = t.id; });
      nd.theme = best;
      return nd;
    });
    var W = 960, H = 600, cx = W / 2, cy = H / 2;
    var nmax = Math.max.apply(null, list.map(function (n) { return n.n; }));
    var groups = THEMES.map(function (t) { return list.filter(function (n) { return n.theme === t.id; }); }).filter(function (g) { return g.length; });
    var gap = 0.16, avail = Math.PI * 2 - gap * groups.length, ang = -Math.PI / 2 + gap / 2;
    groups.forEach(function (g) {
      var span = avail * g.length / list.length;
      g.sort(function (p, q) { return q.n - p.n || p.id.localeCompare(q.id); });
      /* strongest collaborators sit mid-sector; the rest fan out to both sides */
      var order = [];
      g.forEach(function (nd, i) { if (i % 2) order.push(nd); else order.unshift(nd); });
      order.forEach(function (nd, k) {
        var a = ang + span * (k + 0.5) / order.length;
        var norm = nmax > 1 ? (nd.n - 1) / (nmax - 1) : 0;
        var r = 128 + 132 * (1 - Math.pow(norm, 0.6)) + (nd.n === 1 ? (k % 2) * 24 : 0);
        nd.a = a; nd.x = cx + Math.cos(a) * r * 1.26; nd.y = cy + Math.sin(a) * r * 0.86;
        nd.r = 6 + Math.sqrt(nd.n) * 4.2;
      });
      ang += span + gap;
    });
    var idx = {};
    list.forEach(function (nd, i) { idx[nd.id] = i; });
    var E = Object.keys(edges).map(function (k) { var ab = k.split("|"); return { a: list[idx[ab[0]]], b: list[idx[ab[1]]], w: edges[k] }; });
    return { nodes: list, edges: E, W: W, H: H, cx: cx, cy: cy };
  }
  function placeLabel(nd) {
    var c = Math.cos(nd.a), s = Math.sin(nd.a);
    if (c > 0.25) return { x: nd.x + nd.r + 6, y: nd.y + 4, anchor: "start" };
    if (c < -0.25) return { x: nd.x - nd.r - 6, y: nd.y + 4, anchor: "end" };
    return { x: nd.x, y: s < 0 ? nd.y - nd.r - 7 : nd.y + nd.r + 15, anchor: "middle" };
  }
  function renderGraph() {
    if (!gsvg) return;
    if (!graph) graph = buildGraph();
    while (gsvg.firstChild) gsvg.removeChild(gsvg.firstChild);
    var G = graph, defs = S("defs");
    gsvg.setAttribute("viewBox", "0 0 " + G.W + " " + G.H);
    var clip = S("clipPath", { id: "meClip" }); clip.appendChild(S("circle", { cx: G.cx, cy: G.cy, r: 31 })); defs.appendChild(clip);
    gsvg.appendChild(defs);
    var spokes = S("g"), edgesG = S("g"), nodesG = S("g"), labelsG = S("g");
    gsvg.appendChild(spokes); gsvg.appendChild(edgesG); gsvg.appendChild(nodesG); gsvg.appendChild(labelsG);
    var visible = function (nd) { return nd.papers.some(function (p) { return matches(p); }); };
    /* label boxes (estimated), nudged apart vertically so names never overprint */
    var boxes = G.nodes.map(function (nd) {
      var lp = placeLabel(nd), wpx = nd.id.length * (nd.n >= 2 ? 7.1 : 6.3);
      var x0 = lp.anchor === "start" ? lp.x : lp.anchor === "end" ? lp.x - wpx : lp.x - wpx / 2;
      return { nd: nd, lp: lp, x0: x0, x1: x0 + wpx, y: lp.y };
    }).sort(function (p, q) { return p.y - q.y; });
    for (var pass = 0; pass < 4; pass++) for (var i = 0; i < boxes.length; i++) for (var j = i + 1; j < boxes.length; j++) {
      var A = boxes[i], B = boxes[j];
      if (A.x1 < B.x0 - 4 || B.x1 < A.x0 - 4) continue;
      var dy = B.y - A.y;
      if (Math.abs(dy) < 14) { B.y = A.y + 14; }
    }
    boxes.forEach(function (b) { b.nd.labelPos = { x: b.lp.x, y: b.y, anchor: b.lp.anchor }; });
    G.nodes.forEach(function (nd) {
      nd.spoke = S("line", { x1: G.cx, y1: G.cy, x2: nd.x, y2: nd.y, class: "g-edge g-spoke", "stroke-width": 0.7 + nd.n * 0.45 });
      spokes.appendChild(nd.spoke);
    });
    G.edges.forEach(function (e) {
      e.el = S("line", { x1: e.a.x, y1: e.a.y, x2: e.b.x, y2: e.b.y, class: "g-edge g-co", "stroke-width": 0.6 + e.w * 0.6 });
      edgesG.appendChild(e.el);
    });
    var meG = S("g", { class: "g-node is-near" });
    meG.appendChild(S("circle", { cx: G.cx, cy: G.cy, r: 34, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2.5 }));
    meG.appendChild(S("image", { href: "assets/img/avatar.jpg", x: G.cx - 31, y: G.cy - 31, width: 62, height: 62, "clip-path": "url(#meClip)", preserveAspectRatio: "xMidYMid slice" }));
    meG.appendChild(S("text", { x: G.cx, y: G.cy + 52, "text-anchor": "middle", class: "g-me" }, ME));
    nodesG.appendChild(meG);
    G.nodes.forEach(function (nd) {
      var on = visible(nd);
      var g = S("g", { class: "g-node" + (on ? "" : " is-off"), tabindex: "0", role: "button", "aria-label": nd.id + ", " + nd.n + " joint paper" + (nd.n === 1 ? "" : "s") + ". Press Enter to filter publications." });
      var c = S("circle", { cx: nd.x, cy: nd.y, r: nd.r, fill: TCOL[nd.theme], stroke: "var(--surface)", "stroke-width": 2 });
      var lp = nd.labelPos || placeLabel(nd);
      var t = S("text", { x: lp.x, y: lp.y, "text-anchor": lp.anchor, class: "g-label " + (nd.n >= 2 ? "g-strong" : "g-weak") + (on ? "" : " is-off") }, nd.id);
      g.appendChild(c); labelsG.appendChild(t);
      nd.g = g; nd.c = c; nd.t = t;
      nodesG.appendChild(g);
      function focusOn() {
        gsvg.classList.add("has-focus");
        var near = {}; near[nd.id] = true;
        G.edges.forEach(function (e) {
          var hit = e.a === nd || e.b === nd;
          e.el.classList.toggle("is-near", hit);
          if (hit) { near[e.a.id] = true; near[e.b.id] = true; }
        });
        G.nodes.forEach(function (o) { o.g.classList.toggle("is-near", !!near[o.id]); o.t.classList.toggle("is-near", !!near[o.id]); o.spoke.classList.toggle("is-near", o === nd); });
        gtip.hidden = false; gtip.textContent = "";
        gtip.appendChild(el("div", { class: "tv", text: nd.id }));
        gtip.appendChild(el("div", { class: "tl", text: nd.n + " joint paper" + (nd.n === 1 ? "" : "s") + " · mostly " + TLAB[nd.theme] }));
        nd.papers.slice(0, 3).forEach(function (p) { gtip.appendChild(el("div", { class: "tl", text: "· " + (p.alias || p.venueShort) + " (" + p.venueShort + " " + p.year + ")" })); });
        if (nd.papers.length > 3) gtip.appendChild(el("div", { class: "tl", text: "· +" + (nd.papers.length - 3) + " more" }));
        var r = gsvg.getBoundingClientRect(), wr = graphBox.getBoundingClientRect();
        gtip.style.left = (r.left - wr.left + nd.x / G.W * r.width) + "px";
        gtip.style.top = (r.top - wr.top + (nd.y - nd.r) / G.H * r.height - 4) + "px";
      }
      function blur() {
        gsvg.classList.remove("has-focus"); gtip.hidden = true;
        G.edges.forEach(function (e) { e.el.classList.remove("is-near"); });
        G.nodes.forEach(function (o) { o.g.classList.remove("is-near"); o.t.classList.remove("is-near"); o.spoke.classList.remove("is-near"); });
      }
      function pick() { state.author = nd.id; setView("list"); render(); var t0 = $("publications"); if (t0) t0.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth" }); }
      g.addEventListener("pointerenter", focusOn);
      g.addEventListener("focus", focusOn);
      g.addEventListener("pointerleave", blur);
      g.addEventListener("blur", blur);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      /* drag to rearrange; a click without movement filters the list */
      var drag = null;
      g.addEventListener("pointerdown", function (e) {
        var r = gsvg.getBoundingClientRect();
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, k: G.W / r.width };
        g.setPointerCapture(e.pointerId);
      });
      g.addEventListener("pointermove", function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var dx = (e.clientX - drag.sx) * drag.k, dy = (e.clientY - drag.sy) * drag.k;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        drag.moved = true; gsvg.classList.add("is-dragging");
        drag.sx = e.clientX; drag.sy = e.clientY;
        nd.x = Math.max(nd.r, Math.min(G.W - nd.r, nd.x + dx)); nd.y = Math.max(nd.r, Math.min(G.H - nd.r, nd.y + dy));
        nd.a = Math.atan2((nd.y - G.cy) / 0.86, (nd.x - G.cx) / 1.26);
        c.setAttribute("cx", nd.x); c.setAttribute("cy", nd.y);
        var l = placeLabel(nd);
        t.setAttribute("x", l.x); t.setAttribute("y", l.y); t.setAttribute("text-anchor", l.anchor);
        nd.spoke.setAttribute("x2", nd.x); nd.spoke.setAttribute("y2", nd.y);
        G.edges.forEach(function (ed) {
          if (ed.a === nd) { ed.el.setAttribute("x1", nd.x); ed.el.setAttribute("y1", nd.y); }
          if (ed.b === nd) { ed.el.setAttribute("x2", nd.x); ed.el.setAttribute("y2", nd.y); }
        });
      });
      g.addEventListener("pointerup", function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var moved = drag.moved; drag = null;
        gsvg.classList.remove("is-dragging");
        if (!moved) pick();
      });
    });
  }
  function setView(v) {
    state.view = v;
    ZT.$$("#pubView [data-view]").forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-view") === v ? "true" : "false"); });
    listEl.hidden = v !== "list";
    if (graphBox) graphBox.hidden = v !== "graph";
  }

  /* ---------- toolbar wiring ---------- */
  var search = $("pubSearch"), st = 0;
  if (search) search.addEventListener("input", function () {
    clearTimeout(st);
    st = setTimeout(function () { state.q = search.value.trim(); render(); }, 90);
  });
  if (search) search.addEventListener("keydown", function (e) { if (e.key === "Escape" && search.value) { e.stopPropagation(); search.value = ""; state.q = ""; render(); } });
  ZT.$$("#pubType [data-type]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.type = b.getAttribute("data-type");
      ZT.$$("#pubType [data-type]").forEach(function (o) { o.setAttribute("aria-checked", o === b ? "true" : "false"); });
      render();
    });
  });
  ZT.$$("#pubView [data-view]").forEach(function (b) {
    b.addEventListener("click", function () { setView(b.getAttribute("data-view")); render(); });
  });
  var lead = $("pubLead"); if (lead) lead.addEventListener("change", function () { state.lead = lead.checked; render(); });
  var sort = $("pubSort"); if (sort) sort.addEventListener("change", function () { state.sort = sort.value; render(); });
  /* roving arrow keys inside segmented radio groups */
  ZT.$$(".seg").forEach(function (seg) {
    seg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var bs = ZT.$$("button", seg), i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length];
      n.focus(); n.click();
    });
  });

  /* ---------- news ---------- */
  var newsList = $("newsList"), newsMore = $("newsMore"), newsOpen = false;
  function renderNews() {
    if (!newsList) return;
    newsList.textContent = "";
    var items = SITE.news || [], limit = newsOpen ? items.length : 6;
    var fmt = function (d) {
      var parts = d.split("-");
      if (parts.length < 2) return d;
      return new Date(+parts[0], +parts[1] - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
    };
    items.slice(0, limit).forEach(function (n, i) {
      var li = el("li", { class: i < 2 ? "is-new" : null }, [el("time", { datetime: n.date, text: fmt(n.date) })]);
      var p = el("p", null, [n.text]);
      if (n.pub && byId[n.pub]) p.appendChild(el("button", { type: "button", class: "linklike nlink", "data-goto-pub": n.pub, text: "See paper →" }));
      li.appendChild(p);
      newsList.appendChild(li);
    });
    if (newsMore) {
      newsMore.hidden = items.length <= 6;
      newsMore.textContent = newsOpen ? "Show fewer" : "Show all news (" + items.length + ")";
      newsMore.setAttribute("aria-expanded", newsOpen ? "true" : "false");
    }
  }
  if (newsMore) newsMore.addEventListener("click", function () { newsOpen = !newsOpen; renderNews(); });

  /* ---------- public API ---------- */
  ZT.gotoPub = function (id) {
    var p = byId[id];
    if (!p) return;
    if (state.view !== "list") setView("list");
    if (!matches(p)) resetFilters();
    render();
    var node = $("pub-" + id);
    if (!node) return;
    node.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "center" });
    node.classList.remove("is-flash"); void node.offsetWidth; node.classList.add("is-flash");
  };
  ZT.filterTheme = function (id) {
    resetFilters();
    state.themes = [id];
    setView("list");
    render();
    var t = $("publications");
    if (t) t.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "start" });
  };
  ZT.downloadBib = downloadBib;

  render();
  renderNews();
  ZT.onIdle(refreshCites);
  /* deep link from other pages and the palette: index.html#pub-<id> */
  if (/^#pub-/.test(location.hash)) {
    var linked = location.hash.slice(5);
    setTimeout(function () { ZT.gotoPub(linked); }, 80);
  }
  if (chart && "ResizeObserver" in window) {
    var lastW = 0, rt = 0;
    new ResizeObserver(function () {
      var cw = Math.round(chart.getBoundingClientRect().width);
      if (Math.abs(cw - lastW) < 2) return;
      lastW = cw; clearTimeout(rt); rt = setTimeout(renderChart, 60);
    }).observe(chart);
  }
})();
