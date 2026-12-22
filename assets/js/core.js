/* Core: shared helpers, theme, navigation, palette, shortcuts. */
(function () {
  "use strict";
  var root = document.documentElement;
  var SITE = window.SITE || { publications: [], themes: [], news: [], profile: {} };

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v; /* trusted, static strings only */
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  var svgNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, kids) {
    var n = document.createElementNS(svgNS, tag);
    if (attrs) for (var k in attrs) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqDark = window.matchMedia("(prefers-color-scheme: dark)");
  function reduced() { return mqReduce.matches; }
  function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function isTyping(e) {
    var t = e && e.target;
    if (!t) return false;
    var tag = (t.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
  }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail })); }
  function onIdle(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 300); })(fn); }

  /* ---------- toast + clipboard ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 1900);
  }
  function copy(text, label) {
    function done() { toast((label || "Text") + " copied"); }
    function fallback() {
      var ta = el("textarea", { readonly: true, style: "position:fixed;top:-1000px;opacity:0" });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("Press Ctrl/⌘+C to copy"); }
      document.body.removeChild(ta);
    }
    /* navigator.clipboard needs a secure context (https/localhost); LAN http falls back. */
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  /* ---------- theme ---------- */
  /* every [data-theme-toggle] button (sidebar and phone bar) flips light / dark */
  var themeBtns = $$("[data-theme-toggle]");
  function effectiveTheme() { return root.getAttribute("data-theme") || (mqDark.matches ? "dark" : "light"); }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", t === "dark" ? "#202025" : "#f8f4e6"); });
    themeBtns.forEach(function (b) { b.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme"); });
    emit("zt:theme", t);
  }
  function toggleTheme(origin) {
    var next = effectiveTheme() === "dark" ? "light" : "dark";
    store.set("zt-theme", next);
    var from = origin && origin.getBoundingClientRect ? origin : null;
    if (from && document.startViewTransition && !reduced()) {
      var r = from.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var vt = document.startViewTransition(function () { applyTheme(next); });
      vt.ready.then(function () {
        root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + end + "px at " + x + "px " + y + "px)"] },
          { duration: 560, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::view-transition-new(root)" });
      }).catch(function () {});
    } else applyTheme(next);
  }
  if (!store.get("zt-theme")) root.setAttribute("data-theme", mqDark.matches ? "dark" : "light");
  applyTheme(effectiveTheme());
  (mqDark.addEventListener ? mqDark.addEventListener.bind(mqDark, "change") : mqDark.addListener.bind(mqDark))(function () {
    if (!store.get("zt-theme")) applyTheme(mqDark.matches ? "dark" : "light");
  });
  themeBtns.forEach(function (b) { b.addEventListener("click", function () { toggleTheme(b); }); });

  /* ---------- detail ----------
     The site shows the full text only. data-l="3" marks text that belongs to it;
     anything left over from the old TL;DR / Summary levels stays hidden. */
  var detail = "3";
  root.setAttribute("data-detail", detail);

  /* ---------- navigation, built from SITE.nav ----------
     The sidebar lists the pages (About me · Projects · Publications & Lab) and, under "On this page",
     the sections of the page you're on. On phones the ☰ menu shows the whole
     tree. */
  var NAV = SITE.nav || [];
  var header = $("#siteHeader");
  /* pages outside the site root (projects/, publications/) set data-home="../" so links lead back to the main page */
  var home = document.body.getAttribute("data-home") || "";
  var pageKey = document.body.getAttribute("data-page") || "home";
  var thisPage = NAV.filter(function (p) { return p.page === pageKey; })[0];
  /* page icons are pixel art in assets/img/icons/ (drawn by tools/pixel_icons.py) */
  function icon(name, cls) {
    return el("img", { src: home + "assets/img/icons/" + name + ".svg", class: cls || "nav-icon", alt: "", width: "24", height: "24", "aria-hidden": "true" });
  }
  function pageHref(p) { return p.page === pageKey ? "#top" : (home + p.href) || "./"; }
  function sectionHref(p, s) { return (p.page === pageKey ? "" : home + p.href) + "#" + s.id; }

  /* sidebar: one link per page */
  var pageNav = $("#pageNav");
  if (pageNav) pageNav.appendChild(el("ul", null, NAV.map(function (p) {
    var cur = p.page === pageKey;
    return el("li", null, el("a", { href: pageHref(p), class: cur ? "active" : null, "aria-current": cur ? "page" : null }, [icon(p.icon), p.label]));
  })));

  /* "On this page": the current page's sections */
  var secNav = $("#sectionNav"), snLinks = [], snTargets = [];
  if (secNav && thisPage) {
    var list = el("ul", { class: "sn-list" }), parentId = null;
    (thisPage.sections || []).forEach(function (s) {
      var target = document.getElementById(s.id);
      if (!target) return;
      if (!s.sub) parentId = s.id;
      var a = el("a", { href: "#" + s.id, class: s.sub ? "is-sub" : null, "data-parent": s.sub ? parentId : null }, s.label);
      snLinks.push(a);
      snTargets.push(target);
      list.appendChild(el("li", null, a));
    });
    secNav.appendChild(list);
  }
  if (secNav && !snLinks.length) { var toc = secNav.closest(".sidebar-toc"); if (toc) toc.hidden = true; }

  /* phone menu: every page with its sections */
  function tree(cls, withIcons) {
    return el("ul", { class: cls }, NAV.map(function (p) {
      var cur = p.page === pageKey;
      return el("li", { class: cur ? "is-current" : null }, [
        el("a", { class: "tree-page", href: pageHref(p), "aria-current": cur ? "page" : null }, [
          withIcons ? icon(p.icon) : null,
          el("span", { text: p.label }),
          cur ? el("span", { class: "tree-here", text: "You're here" }) : null
        ]),
        el("ul", { class: "tree-sections" }, (p.sections || []).map(function (s) {
          return el("li", { class: s.sub ? "is-sub" : null }, el("a", { href: sectionHref(p, s) }, s.label));
        }))
      ]);
    }));
  }
  var L0 = (SITE.profile && SITE.profile.links) || {};
  var mobileNav = $("#mobileNav"), navToggle = $("#navToggle");
  if (mobileNav) {
    mobileNav.appendChild(tree("mn-tree", true));
    if (L0.cv) mobileNav.appendChild(el("a", { class: "btn btn-sm mn-cv", href: home + L0.cv, target: "_blank", rel: "noopener" }, [
      svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, [svg("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8" })]), "CV (PDF)"
    ]));
  }

  var profiles = $(".sidebar-links");
  if (mobileNav && profiles) mobileNav.appendChild(profiles.cloneNode(true));

  function setMobileNav(open) {
    if (!navToggle || !mobileNav) return;
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileNav.hidden = !open;
    if (header) header.classList.toggle("menu-open", open);
  }
  if (navToggle) navToggle.addEventListener("click", function () { setMobileNav(mobileNav.hidden); });
  if (mobileNav) mobileNav.addEventListener("click", function (e) { if (e.target.closest("a")) setMobileNav(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mobileNav && !mobileNav.hidden) { setMobileNav(false); if (navToggle) navToggle.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (mobileNav && !mobileNav.hidden && header && !header.contains(e.target)) setMobileNav(false);
  });

  /* ---------- scrollspy: mark the section you're reading ---------- */
  var active = -2, ticking = false;
  function spy() {
    var hb = header && header.offsetHeight ? header.getBoundingClientRect().bottom : 0;
    var line = hb + (innerHeight - hb) * 0.3, idx = -1;
    for (var i = 0; i < snTargets.length; i++) if (snTargets[i].getBoundingClientRect().top <= line) idx = i;
    /* a part (e.g. the simulator) only counts while you're inside it; afterwards its section takes over */
    while (idx > 0 && snLinks[idx].getAttribute("data-parent") && snTargets[idx].getBoundingClientRect().bottom < line) {
      var pid = snLinks[idx].getAttribute("data-parent"), j = idx - 1;
      while (j >= 0 && snTargets[j].id !== pid) j--;
      idx = j;
    }
    if (snTargets.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) idx = snTargets.length - 1;
    if (idx === active) return;
    active = idx;
    var on = snLinks[idx], parent = on && on.getAttribute("data-parent");
    snLinks.forEach(function (a, k) {
      a.classList.toggle("is-active", k === idx);
      a.classList.toggle("is-within", !!parent && a.getAttribute("href") === "#" + parent);
      if (k === idx) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (header) header.classList.toggle("is-scrolled", scrollY > 8);
      spy();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    onScroll();
    if (mobileNav && !mobileNav.hidden && navToggle && getComputedStyle(navToggle).display === "none") setMobileNav(false);
  });
  onScroll();

  /* ---------- "#" links beside section headings ---------- */
  $$(".page-section[id] > h2").forEach(function (h) {
    var id = h.parentNode.id;
    h.insertBefore(el("a", { class: "anchor", href: "#" + id, "aria-label": h.textContent.trim() + " permalink", text: "#" }), h.firstChild);
  });

  /* ---------- dialogs ---------- */
  function openDialog(d) {
    if (!d) return;
    if (typeof d.showModal === "function") { if (!d.open) d.showModal(); }
    else d.setAttribute("open", "");
  }
  function closeDialog(d) {
    if (!d) return;
    if (typeof d.close === "function") d.close(); else d.removeAttribute("open");
  }
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest("[data-close]")) closeDialog(d);
    });
  });

  /* ---------- figure lightbox (journey, publications) ---------- */
  function openFigure(p) {
    var d = document.getElementById("figDialog");
    if (!d || !p.figure) return;
    var img = document.getElementById("figImg");
    img.src = home + p.figure.src; img.width = p.figure.w; img.height = p.figure.h;
    img.alt = "Architecture figure: " + p.figure.caption;
    document.getElementById("figTitle").textContent = p.title.split(":")[0];
    document.getElementById("figCap").textContent = p.figure.caption;
    openDialog(d);
  }

  /* ---------- delegated actions ---------- */
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (c) { copy(c.getAttribute("data-copy"), c.getAttribute("data-copy-label")); return; }
    var p = e.target.closest("[data-print]");
    if (p) { window.print(); return; }
    var g = e.target.closest("[data-goto-pub]");
    if (g && ZT.gotoPub) { e.preventDefault(); ZT.gotoPub(g.getAttribute("data-goto-pub")); return; }
  });

  /* ---------- local time in Hong Kong ---------- */
  var tz = (SITE.profile && SITE.profile.timezone) || "Asia/Hong_Kong";
  function tick() {
    var s;
    try {
      s = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date());
    } catch (e) { s = ""; }
    ["#hkTime", "#hkTime2"].forEach(function (id) { var n = $(id); if (n && s) n.textContent = s + " HKT"; });
  }
  tick();
  setInterval(tick, 30000);
  /* "Last updated" in the footer comes from profile.updated in data.js */
  if (SITE.profile && SITE.profile.updated) $$("#updated, [data-updated]").forEach(function (n) { n.textContent = SITE.profile.updated; });

  /* ---------- stats + theme counts (derived from data) ---------- */
  (function stats() {
    var me = SITE.profile.me || "Zusheng Tan";
    var pubs = SITE.publications || [];
    var peer = pubs.filter(function (p) { return p.type !== "thesis"; });
    var lead = peer.filter(function (p) {
      var a0 = (p.authors[0] || "").replace(/[†*]/g, "");
      var mine = p.authors.filter(function (a) { return a.replace(/[†*]/g, "") === me; })[0] || "";
      return a0 === me || mine.indexOf("†") > -1;
    });
    var vals = { papers: peer.length, journals: peer.filter(function (p) { return p.type === "journal"; }).length, lead: lead.length };
    $$("[data-stat]").forEach(function (n) { var v = vals[n.getAttribute("data-stat")]; if (v != null) n.textContent = v; });
    $$("[data-theme-count]").forEach(function (n) {
      var id = n.getAttribute("data-theme-count");
      var k = peer.filter(function (p) { return p.themes.indexOf(id) > -1; }).length;
      n.textContent = k + (k === 1 ? " paper" : " papers");
    });
  })();

  /* ---------- command palette ---------- */
  var palette = $("#palette"), pInput = $("#paletteInput"), pList = $("#paletteList");
  var items = [], shown = [], sel = 0;
  function buildItems() {
    var L = SITE.profile.links || {};
    function toPage(key, path) { return pageKey === key ? go("#top") : function () { location.href = home + path || "./"; }; }
    items = [
      { g: "Pages", icon: "⌂", label: "About me", sub: "Bio, news, research & experience", run: toPage("home", "") },
      { g: "Pages", icon: "◎", label: "Projects", sub: "Smart Toilet & AI for Kids", run: toPage("projects", "projects/") },
      { g: "Pages", icon: "¶", label: "Publications & Lab", sub: "Papers, BibTeX & simulations", run: toPage("publications", "publications/") },
      { g: "About me", icon: "§", label: "About", sub: "Bio", run: at("home", "about") },
      { g: "About me", icon: "§", label: "News", sub: "Recent updates", run: at("home", "news") },
      { g: "About me", icon: "§", label: "Research", sub: "Four threads", run: at("home", "research") },
      { g: "About me", icon: "§", label: "The summarization journey", sub: "CMT-Sum → LENS", run: at("home", "journey") },
      { g: "About me", icon: "§", label: "Awards & service", sub: "Prizes, teaching, reviewing", run: at("home", "awards") },
      { g: "About me", icon: "§", label: "Experience", sub: "Work history", run: at("home", "experience") },
      { g: "Publications & Lab", icon: "§", label: "BridgeNet, live", sub: "Interactive multimodal demo", run: at("publications", "fusion") },
      { g: "Publications & Lab", icon: "§", label: "Evolution Lab", sub: "Interactive DE demo", run: at("publications", "evolab") },
      { g: "Publications & Lab", icon: "§", label: "Federated round simulator", sub: "Interactive FL demo", run: at("publications", "fedsim") },
      { g: "Publications & Lab", icon: "§", label: "Publications", sub: "Filter, search, BibTeX", run: at("publications", "publications") },
      { g: "Actions", icon: "◐", label: "Toggle light / dark theme", sub: "T", run: function () { toggleTheme(); } },
      { g: "Actions", icon: "@", label: "Copy email address", sub: SITE.profile.email, run: function () { copy(SITE.profile.email, "Email address"); } },
      L.cv ? { g: "Actions", icon: "↓", label: "Download CV (PDF)", sub: "PDF", run: open(home + L.cv) } : null,
      { g: "Actions", icon: "{}", label: "Download all BibTeX", sub: ".bib", run: function () { if (ZT.downloadBib) ZT.downloadBib(true); else location.href = home + "publications/#publications"; } },
      $("[data-print]") ? { g: "Actions", icon: "⎙", label: "Print this page as a CV", sub: "", run: function () { setTimeout(function () { window.print(); }, 150); } } : null,
      { g: "Links", icon: "↗", label: "Google Scholar", sub: "scholar.google.com", run: open(L.scholar) },
      { g: "Links", icon: "↗", label: "GitHub", sub: "github.com/allent4n", run: open(L.github) },
      { g: "Links", icon: "↗", label: "ORCID", sub: "0009-0003-0720-8576", run: open(L.orcid) }
    ].filter(Boolean);
    ZT.paletteExtra.forEach(function (it) { items.push(it); });
    (SITE.publications || []).forEach(function (p) {
      items.push({
        g: "Papers", icon: "¶", label: (p.alias ? p.alias + " · " : "") + p.title, sub: p.venueShort + " " + p.year,
        extra: p.authors.join(" ") + " " + p.venue + " " + (p.tldr || ""),
        run: function () { if (ZT.gotoPub) ZT.gotoPub(p.id); else location.href = ZT.pubHref(p.id); }
      });
    });
  }
  function go(sel) {
    return function () {
      var t = $(sel);
      if (t) t.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    };
  }
  /* a section on any page: scroll there, or open its page first */
  function at(key, id) {
    var page = NAV.filter(function (p) { return p.page === key; })[0];
    return key === pageKey ? go("#" + id) : function () { location.href = home + page.href + "#" + id; };
  }
  function open(url) { return function () { if (url) window.open(url, "_blank", "noopener"); }; }
  function score(q, it) {
    if (!q) return 1;
    var hay = (it.label + " " + (it.sub || "") + " " + (it.extra || "")).toLowerCase();
    var words = q.toLowerCase().split(/\s+/).filter(Boolean), s = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], idx = hay.indexOf(w);
      if (idx === -1) {
        /* forgiving subsequence match, but only on short labels (sections/actions) */
        var lab = it.label.toLowerCase(), j = 0;
        if (lab.length > 36 || w.length < 2) return 0;
        for (var k = 0; k < lab.length && j < w.length; k++) if (lab[k] === w[j]) j++;
        if (j < w.length) return 0;
        s += 0.2;
      } else {
        var li = it.label.toLowerCase().indexOf(w);
        s += li === 0 ? 3 : li > -1 ? 2 : 1;
      }
    }
    return s;
  }
  function renderPalette() {
    var q = pInput.value.trim();
    shown = items.map(function (it) { return { it: it, s: score(q, it) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return q ? b.s - a.s : 0; })
      .slice(0, q ? 14 : 40)
      .map(function (x) { return x.it; });
    sel = 0;
    pList.textContent = "";
    if (!shown.length) { pList.appendChild(el("li", { class: "palette-empty", text: "No matches. Try “LENS”, “federated” or “bibtex”." })); return; }
    var lastG = null;
    shown.forEach(function (it, i) {
      if (it.g !== lastG && !q) { pList.appendChild(el("li", { class: "palette-group", role: "presentation", text: it.g })); lastG = it.g; }
      var li = el("li", { class: "palette-item", role: "option", id: "pi-" + i, "aria-selected": i === 0 ? "true" : "false" }, [
        el("span", { class: "pi-icon", "aria-hidden": "true", text: it.icon }),
        el("span", { class: "pi-text", text: it.label }),
        it.sub ? el("span", { class: "pi-sub", text: it.sub }) : null
      ]);
      li.addEventListener("mousemove", function () { if (sel !== i) setSel(i); });
      li.addEventListener("click", function () { choose(i); });
      pList.appendChild(li);
    });
    pInput.setAttribute("aria-activedescendant", "pi-0");
  }
  function setSel(i) {
    var opts = $$(".palette-item", pList);
    if (!opts.length) return;
    sel = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.setAttribute("aria-selected", k === sel ? "true" : "false"); });
    opts[sel].scrollIntoView({ block: "nearest" });
    pInput.setAttribute("aria-activedescendant", "pi-" + sel);
  }
  function choose(i) {
    var it = shown[i];
    if (!it) return;
    closeDialog(palette);
    setTimeout(it.run, 30);
  }
  function openPalette() {
    if (!palette) return;
    if (!items.length) buildItems();
    pInput.value = "";
    renderPalette();
    openDialog(palette);
    setTimeout(function () { pInput.focus(); }, 10);
  }
  if (pInput) {
    pInput.addEventListener("input", renderPalette);
    pInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setSel(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSel(sel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); choose(sel); }
    });
  }
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$("[data-palette]").forEach(function (b) {
    b.addEventListener("click", openPalette);
    b.setAttribute("aria-label", "Search " + (isMac ? "⌘K" : "Ctrl K"));
  });
  $$(".kbd-hint").forEach(function (k) { k.textContent = isMac ? "⌘K" : "Ctrl K"; });

  /* ---------- global shortcuts ---------- */
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (palette && palette.open) closeDialog(palette); else openPalette();
      return;
    }
    if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "t" || e.key === "T") toggleTheme();
    else if (e.key === "?") openDialog($("#keysDialog"));
    else if (e.key === "/") {
      var s = $("#pubSearch");
      if (s) { e.preventDefault(); s.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }); setTimeout(function () { s.focus({ preventScroll: true }); }, reduced() ? 0 : 350); }
    }
  });

  /* ---------- public API ---------- */
  var ZT = window.ZT = {
    $: $, $$: $$, el: el, svg: svg, store: store, reduced: reduced, cssVar: cssVar, emit: emit, onIdle: onIdle,
    toast: toast, copy: copy, openDialog: openDialog, closeDialog: closeDialog,
    theme: effectiveTheme, detail: function () { return detail; },
    home: home, openFigure: openFigure,
    pubHref: function (id) { return home + "publications/#pub-" + id; },
    gotoPub: null, downloadBib: null,
    paletteExtra: [] /* other page scripts add their own ⌘K entries here */
  };
})();
