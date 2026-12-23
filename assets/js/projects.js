/* Projects page: lesson library, lesson video player, ⌘K entries.
   The Smart Toilet simulator lives in toilet.js and the games in arcade.js. */
(function () {
  "use strict";
  var ZT = window.ZT;
  if (!ZT) return;
  var $ = ZT.$, $$ = ZT.$$, el = ZT.el;
  var SITE = window.SITE || {};
  var lessons = (SITE.lessons || []).slice();
  var byId = {};
  lessons.forEach(function (l) { byId[l.id] = l; });

  var TOPICS = [
    { id: "robots", label: "Robots", color: "var(--m-text)" },
    { id: "games", label: "Games", color: "var(--m-image)" },
    { id: "ml", label: "Machine learning", color: "var(--t3)" },
    { id: "recognition", label: "Recognition", color: "var(--m-video)" },
    { id: "setup", label: "Setting up", color: "var(--m-audio)" },
    { id: "showcase", label: "Showcase", color: "var(--accent)" }
  ];
  var topicById = {};
  TOPICS.forEach(function (t) { topicById[t.id] = t; });

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(d) {
    var p = String(d || "").split("-");
    return (p[2] ? +p[2] + " " : "") + (p[1] ? MONTHS[+p[1] - 1] + " " : "") + p[0];
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  /* ---------- stats ---------- */
  $$("[data-pstat='lessons']").forEach(function (n) { if (lessons.length) n.textContent = lessons.length; });

  /* ---------- video player ---------- */
  var dlg = $("#videoDialog"), frame = $("#videoFrame");
  function openLesson(id) {
    var l = byId[id] || { id: id, title: "Lesson" };
    if (!dlg || !frame || !/^[\w-]{11}$/.test(id)) return;
    frame.textContent = "";
    frame.appendChild(el("iframe", {
      src: "https://www.youtube.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1" + (/^http/.test(location.origin) ? "&origin=" + encodeURIComponent(location.origin) : ""),
      title: l.title + " (YouTube)",
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
      allowfullscreen: true,
      referrerpolicy: "strict-origin-when-cross-origin"
    }));
    $("#videoTitle").textContent = l.title;
    var t = topicById[l.topic];
    $("#videoMeta").textContent = [t ? t.label : "", l.date ? fmtDate(l.date) : "", l.dur || ""].filter(Boolean).join(" · ");
    $("#videoLink").href = "https://www.youtube.com/watch?v=" + id;
    ZT.openDialog(dlg);
    document.dispatchEvent(new CustomEvent("zt:lesson", { detail: id }));
  }
  if (dlg) dlg.addEventListener("close", function () { frame.textContent = ""; });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-lesson]");
    if (b && !(b.href && (e.ctrlKey || e.metaKey || e.shiftKey))) { e.preventDefault(); openLesson(b.getAttribute("data-lesson")); }
  });

  /* ---------- lesson library ---------- */
  var seg = $("#lessonSeg"), grid = $("#lessonGrid"), countEl = $("#lessonCount");
  var filter = "all";
  /* the videos shown large in projects/index.html are left out of the list under the button */
  var large = $$(".feature-vid[data-lesson]").map(function (n) { return n.getAttribute("data-lesson"); });
  var rest = lessons.filter(function (l) { return large.indexOf(l.id) < 0; });
  function inTopic() { return rest.filter(function (l) { return filter === "all" || l.topic === filter; }); }
  function counts() {
    var c = {};
    rest.forEach(function (l) { c[l.topic] = (c[l.topic] || 0) + 1; });
    return c;
  }
  function renderSeg() {
    if (!seg) return;
    var c = counts();
    seg.textContent = "";
    [{ id: "all", label: "All" }].concat(TOPICS.filter(function (t) { return c[t.id]; })).forEach(function (t) {
      var b = el("button", { type: "button", role: "radio", "aria-checked": t.id === filter ? "true" : "false", tabindex: t.id === filter ? "0" : "-1", "data-topic": t.id, style: t.color ? "--tc: " + t.color : null }, [
        t.color ? el("i", { "aria-hidden": "true" }) : null,
        t.label
      ]);
      seg.appendChild(b);
    });
  }
  function playIcon() {
    var s = ZT.svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
    s.appendChild(ZT.svg("path", { d: "M8 5.5v13l11-6.5z" }));
    return s;
  }
  function renderGrid() {
    if (!grid) return;
    var list = inTopic();
    grid.textContent = "";
    list.forEach(function (l) {
      var t = topicById[l.topic] || TOPICS[0];
      grid.appendChild(el("li", null, [
        el("button", { type: "button", class: "lesson", "data-lesson": l.id, style: "--tc: " + t.color, "aria-label": "Play " + l.title + ", " + t.label + ", " + l.dur }, [
          el("span", { class: "lesson-top" }, [
            el("span", { class: "lesson-topic", text: t.label }),
            el("span", { class: "lesson-dur", text: l.dur })
          ]),
          el("span", { class: "lesson-title", text: l.title }),
          l.text ? el("span", { class: "lesson-text", text: l.text }) : null,
          el("span", { class: "lesson-foot" }, [
            el("span", { text: fmtDate(l.date) }),
            el("span", { class: "lesson-play" }, [playIcon(), "Play"])
          ])
        ])
      ]));
    });
    if (!list.length) grid.appendChild(el("li", { class: "lesson-empty", text: "No lessons in this topic." }));
    updateCount();
  }
  function summary(list) {
    var total = 0;
    list.forEach(function (l) { var p = (l.dur || "0:0").split(":"); total += (+p[0]) * 60 + (+p[1] || 0); });
    var mins = Math.round(total / 60);
    return plural(list.length, "video") + " · " + (mins >= 60 ? Math.floor(mins / 60) + " h " + (mins % 60) + " min" : mins + " min");
  }
  function updateCount() { if (countEl) countEl.textContent = summary(inTopic()); }
  if (seg) {
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-topic]");
      if (!b) return;
      filter = b.getAttribute("data-topic");
      renderSeg(); renderGrid();
      var on = seg.querySelector('[aria-checked="true"]');
      if (on) on.focus();
    });
    seg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var bs = $$("[data-topic]", seg), i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length];
      n.click();
    });
  }
  /* one button shows the lessons, and hides them again */
  var toggle = $("#lessonToggle"), panel = $("#lessonPanel"), hideBtn = $("#lessonHide");
  function setOpen(open) {
    if (!toggle || !panel) return;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    $("#lessonToggleText").textContent = (open ? "Hide" : "Show") + " the " + rest.length + " course lessons";
  }
  if (toggle && panel) {
    toggle.hidden = !rest.length;
    $("#lessonToggleSub").textContent = "Robots, games, machine learning and recognition · " + summary(rest).split(" · ")[1];
    setOpen(false);
    toggle.addEventListener("click", function () { setOpen(panel.hidden); });
    if (hideBtn) hideBtn.addEventListener("click", function () {
      setOpen(false);
      toggle.focus({ preventScroll: true });
      toggle.scrollIntoView({ behavior: "instant", block: "center" });
    });
    /* "Watch its lessons" goes straight to the open list */
    $$("[data-open-lessons]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        setOpen(true);
        toggle.focus({ preventScroll: true });
        toggle.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "start" });
      });
    });
  }
  renderSeg();
  renderGrid();

  /* ---------- ⌘K entries ---------- */
  function go(id) {
    return function () {
      var t = document.getElementById(id);
      if (t) t.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "start" });
    };
  }
  function game(id) { return function () { if (ZT.openGame) ZT.openGame(id, true); }; }
  [
    { g: "Projects", icon: "◎", label: "Smart Toilet", sub: "Predictive maintenance · ITF", extra: "toilet fan sensor humidity ammonia temperature ventilation iot deep learning maintenance hksar innovation technology fund", run: go("smart-toilet") },
    { g: "Projects", icon: "◎", label: "Smart Toilet simulator", sub: "Break a fan or sensor, watch the forecast", extra: "simulation predictive maintenance alert work order humidity ammonia temperature ventilation airflow leak", run: go("wcSim") },
    { g: "Projects", icon: "◎", label: "AI for Kids", sub: "Gifted Education Fund · EDB", extra: "primary school pupils children education bureau classes", run: go("ai-for-kids") },
    { g: "Projects", icon: "◎", label: "Three cohorts", sub: "2021–24 curricula", extra: "programme curriculum gamification cultural innovation", run: go("cohorts") },
    { g: "Projects", icon: "▶", label: "Class videos", sub: "Student feedback, closing ceremony, lessons", extra: "youtube lingnan ai classes", run: go("lessons") },
    { g: "Games", icon: "?", label: "Play: Guess the number", sub: "Search", extra: "binary search", run: game("guess") },
    { g: "Games", icon: "#", label: "Play: Noughts & crosses", sub: "Learning from experience", extra: "tic tac toe menace reinforcement learning", run: game("ttt") },
    { g: "Games", icon: "◔", label: "Play: Maze chase", sub: "Pathfinding", extra: "pac-man pacman ghost breadth-first search bfs", run: game("maze") },
    { g: "Games", icon: "▣", label: "Play: Robot car", sub: "Sensors & control", extra: "mbot line follower obstacle avoidance ultrasonic", run: game("robot") },
    { g: "Games", icon: "♻", label: "Play: Trash sorter", sub: "Learning from examples", extra: "recycling classification k-nearest neighbours bias teachable machine", run: game("sort") }
  ].forEach(function (it) { ZT.paletteExtra.push(it); });
  lessons.forEach(function (l) {
    var t = topicById[l.topic];
    ZT.paletteExtra.push({ g: "Lessons", icon: "▶", label: l.title, sub: (t ? t.label + " · " : "") + l.dur, extra: (l.text || "") + " lesson video ai for kids", run: function () { openLesson(l.id); } });
  });

  ZT.openLesson = openLesson;
})();
