/* The AI arcade: five small games from the AI for Kids course, rebuilt for the
   browser. Each one shows one idea in AI. A game starts the first time its tab
   opens, and games that animate pause when their tab or the arcade is out of view. */
(function () {
  "use strict";
  var ZT = window.ZT;
  var tabsEl = document.getElementById("arcadeTabs"), arcade = document.getElementById("arcade");
  if (!ZT || !tabsEl || !arcade) return;
  var $$ = ZT.$$, el = ZT.el, S = ZT.svg;

  /* ---------- small helpers ---------- */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* a segmented radio group (.seg) with arrow-key support */
  function seg(label, options, value, onPick) {
    var box = el("div", { class: "seg", role: "radiogroup", "aria-label": label });
    function sync() {
      $$("button", box).forEach(function (b) {
        var on = b.getAttribute("data-v") === value;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
    }
    options.forEach(function (o) {
      box.appendChild(el("button", { type: "button", role: "radio", "data-v": o.v, text: o.label }));
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || b.getAttribute("data-v") === value) return;
      value = b.getAttribute("data-v"); sync(); onPick(value);
    });
    box.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var bs = $$("button", box), i = bs.indexOf(document.activeElement);
      var n = bs[(Math.max(0, i) + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length];
      n.click(); n.focus();
    });
    sync();
    box.set = function (v) { value = v; sync(); };
    return box;
  }
  function toggle(label, checked, onChange) {
    var input = el("input", { type: "checkbox" });
    input.checked = !!checked;
    input.addEventListener("change", function () { onChange(input.checked); });
    return el("label", { class: "switch small" }, [input, el("span", { class: "track", "aria-hidden": "true" }), el("span", { text: label })]);
  }
  function colors(keys) {
    var c = {};
    keys.forEach(function (k) { c[k] = ZT.cssVar("--" + k); });
    return c;
  }
  function fitCanvas(canvas, ratio) {
    var r = canvas.getBoundingClientRect();
    var w = Math.max(240, Math.round(r.width)), h = Math.round(w * ratio);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
    return { w: w, h: h, dpr: dpr };
  }

  /* ---------- tabs ---------- */
  var GAMES = {}, api = {}, current = null, inView = false;
  var tabs = $$("[role='tab']", tabsEl);
  function openGame(id, scroll) {
    var tab = tabsEl.querySelector("[data-game='" + id + "']");
    if (!tab) return;
    if (current && current !== id && api[current] && api[current].hide) api[current].hide();
    current = id;
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var p = document.getElementById(t.getAttribute("aria-controls"));
      if (p) p.hidden = !on;
    });
    if (!api[id] && GAMES[id]) api[id] = GAMES[id](document.getElementById(id + "Stage")) || {};
    if (inView && api[id] && api[id].show) api[id].show();
    if (scroll) arcade.scrollIntoView({ behavior: ZT.reduced() ? "auto" : "smooth", block: "start" });
  }
  tabsEl.addEventListener("click", function (e) {
    var t = e.target.closest("[role='tab']");
    if (t) openGame(t.getAttribute("data-game"));
  });
  tabsEl.addEventListener("keydown", function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var n = null;
    if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
    else if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === "Home") n = tabs[0];
    else if (e.key === "End") n = tabs[tabs.length - 1];
    if (!n) return;
    e.preventDefault();
    openGame(n.getAttribute("data-game"));
    n.focus();
  });
  ZT.openGame = openGame;

  /* =====================================================================
     1 · Guess the number (search)
     ===================================================================== */
  GAMES.guess = function (stage) {
    var mode = "you", secret, lo, hi, count, done, history;
    var big = el("p", { class: "guess-big", "aria-hidden": "true", text: "?" });
    var msg = el("p", { class: "guess-msg", role: "status" });
    var live = el("div", { class: "gl-live" });
    var marks = el("div", { class: "gl-marks" });
    var line = el("div", { class: "guess-line", "aria-hidden": "true" }, [
      el("div", { class: "gl-track" }, [live, marks]),
      el("div", { class: "gl-scale" }, ["1", "25", "50", "75", "100"].map(function (t) { return el("span", { text: t }); }))
    ]);
    var input = el("input", { type: "number", min: "1", max: "100", step: "1", inputmode: "numeric", id: "guessIn", placeholder: "1–100", autocomplete: "off" });
    var form = el("form", { class: "guess-form" }, [
      el("label", { class: "sr-only", for: "guessIn", text: "Your guess, from 1 to 100" }), input,
      el("button", { type: "submit", class: "btn btn-primary btn-sm", text: "Guess" }),
      el("button", { type: "button", class: "btn btn-sm", text: "New number", onclick: function () { start(); input.focus(); } })
    ]);
    var cpu = el("div", { class: "guess-cpu" }, [
      el("button", { type: "button", class: "btn btn-sm", "data-ans": "lower", text: "Lower ↓" }),
      el("button", { type: "button", class: "btn btn-primary btn-sm", "data-ans": "yes", text: "That's it!" }),
      el("button", { type: "button", class: "btn btn-sm", "data-ans": "higher", text: "Higher ↑" }),
      el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Start again", onclick: function () { start(); } })
    ]);
    var hist = el("ol", { class: "guess-history", "aria-label": "Guesses so far" });
    var stat = el("p", { class: "guess-stat" });
    stage.appendChild(el("div", { class: "guess" }, [
      seg("Who guesses", [{ v: "you", label: "You guess" }, { v: "cpu", label: "The computer guesses" }], mode, function (v) { mode = v; start(); }),
      el("div", { class: "guess-board" }, [big, msg]), line, form, cpu, hist, stat
    ]));

    function say(t) { msg.textContent = t; }
    function plural(n) { return n + (n === 1 ? " guess" : " guesses"); }
    function start() {
      secret = 1 + Math.floor(Math.random() * 100);
      lo = 1; hi = 100; count = 0; done = false; history = [];
      form.hidden = mode !== "you"; cpu.hidden = mode !== "cpu";
      if (mode === "you") { big.textContent = "?"; say("I'm thinking of a number from 1 to 100. What's your guess?"); }
      else cpuGuess();
      draw();
    }
    function cpuButtons(on) { $$("[data-ans]", cpu).forEach(function (b) { b.disabled = !on; }); }
    function cpuGuess() {
      if (lo > hi) { done = true; big.textContent = "?!"; say("That doesn't add up. Did you change your number? Press Start again."); cpuButtons(false); return; }
      var g = Math.floor((lo + hi) / 2);
      count++; history.push({ g: g, r: null });
      big.textContent = g;
      say(count === 1 ? "Think of a number from 1 to 100 and keep it secret. Is it " + g + "?" : "Is it " + g + "? " + (hi - lo + 1) + " numbers are still possible.");
      cpuButtons(true);
    }
    cpu.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ans]");
      if (!b || done) return;
      var a = b.getAttribute("data-ans"), cur = history[history.length - 1];
      if (a === "yes") { cur.r = "="; done = true; say("Found it in " + plural(count) + ". Halving what's left means I never need more than 7."); cpuButtons(false); }
      else if (a === "higher") { cur.r = "↑"; lo = cur.g + 1; cpuGuess(); }
      else { cur.r = "↓"; hi = cur.g - 1; cpuGuess(); }
      draw();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (done) { start(); return; }
      var g = Math.round(+input.value);
      if (!input.value || !(g >= 1 && g <= 100)) { say("Pick a whole number from 1 to 100."); return; }
      count++;
      big.textContent = g;
      if (g === secret) {
        history.push({ g: g, r: "=" }); done = true;
        say("Yes, it's " + g + "! You got it in " + plural(count) + (count <= 7 ? ", as good as binary search. Press Guess to play again." : ". Always guessing the middle never takes more than 7. Press Guess to play again."));
      } else if (g < secret) {
        history.push({ g: g, r: "↑" }); lo = Math.max(lo, g + 1);
        say(g + " is too low. Higher! " + tip());
      } else {
        history.push({ g: g, r: "↓" }); hi = Math.min(hi, g - 1);
        say(g + " is too high. Lower! " + tip());
      }
      input.value = "";
      input.focus();
      draw();
    });
    function tip() { return "It's between " + lo + " and " + hi + ", so the middle is " + Math.floor((lo + hi) / 2) + "."; }
    function draw() {
      live.style.left = (lo - 1) + "%";
      live.style.width = Math.max(0, hi - lo + 1) + "%";
      marks.textContent = "";
      history.forEach(function (h) {
        marks.appendChild(el("span", { class: "gl-mark" + (h.r === "=" ? " is-hit" : ""), style: "left:" + (h.g - 0.5) + "%" }, [el("span", { text: String(h.g) })]));
      });
      hist.textContent = "";
      history.forEach(function (h) { if (h.r) hist.appendChild(el("li", { class: h.r === "=" ? "is-hit" : null, text: h.g + " " + h.r })); });
      stat.textContent = "Guesses: " + count + " · still possible: " + Math.max(0, hi - lo + 1) + " · binary search needs at most 7";
    }
    start();
    return {};
  };

  /* =====================================================================
     2 · Noughts & crosses that learns (MENACE-style reinforcement learning)
     ===================================================================== */
  GAMES.ttt = function (stage) {
    var KEY = "zt-menace-v1";
    var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    /* the 8 symmetries of the board: transformed[i] = board[T[i]] */
    var SYM = [[0, 1, 2, 3, 4, 5, 6, 7, 8], [6, 3, 0, 7, 4, 1, 8, 5, 2], [8, 7, 6, 5, 4, 3, 2, 1, 0], [2, 5, 8, 1, 4, 7, 0, 3, 6],
      [2, 1, 0, 5, 4, 3, 8, 7, 6], [6, 7, 8, 3, 4, 5, 0, 1, 2], [0, 3, 6, 1, 4, 7, 2, 5, 8], [8, 5, 2, 7, 4, 1, 6, 3, 0]];
    var NAMES = ["Top left", "Top middle", "Top right", "Middle left", "Centre", "Middle right", "Bottom left", "Bottom middle", "Bottom right"];
    var brain = load();
    var board, turn, over, trail, aiFirst = false, busy = false, timer = 0, focusCell = 4;

    function load() {
      try { var b = JSON.parse(localStorage.getItem(KEY)); if (b && b.boxes && b.hist) return b; } catch (e) {}
      return { boxes: {}, games: 0, w: 0, d: 0, l: 0, hist: [] };
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(brain)); } catch (e) {} }
    function canon(b) {
      var best = null, bt = null;
      for (var i = 0; i < 8; i++) {
        var T = SYM[i], s = "";
        for (var j = 0; j < 9; j++) s += b[T[j]] || "-";
        if (best === null || s < best) { best = s; bt = T; }
      }
      return { key: best, T: bt };
    }
    function box(b) {
      var c = canon(b), bx = brain.boxes[c.key], j;
      if (!bx) {
        var n = b.filter(Boolean).length, init = n <= 1 ? 2 : 1;
        bx = [];
        for (j = 0; j < 9; j++) bx.push(c.key[j] === "-" ? init : 0);
        brain.boxes[c.key] = bx;
      }
      var total = 0;
      for (j = 0; j < 9; j++) if (c.key[j] === "-") total += bx[j];
      if (total <= 0) for (j = 0; j < 9; j++) bx[j] = c.key[j] === "-" ? 1 : 0; /* an empty box gets a fresh bead per move */
      return { c: c, bx: bx };
    }
    function choose(b) {
      var r = box(b), bx = r.bx, key = r.c.key, total = 0, j, c = -1;
      for (j = 0; j < 9; j++) if (key[j] === "-") total += bx[j];
      var x = Math.random() * total;
      for (j = 0; j < 9; j++) { if (key[j] !== "-") continue; x -= bx[j]; if (x < 0) { c = j; break; } }
      if (c < 0) for (j = 8; j >= 0; j--) if (key[j] === "-") { c = j; break; }
      return { key: key, c: c, move: r.c.T[c], T: r.c.T, bx: bx.slice() };
    }
    function winner(b) {
      for (var i = 0; i < 8; i++) {
        var L = LINES[i];
        if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return { p: b[L[0]], line: L };
      }
      return b.every(Boolean) ? { p: "draw" } : null;
    }
    function reinforce(tr, res) {
      var delta = res === "w" ? 3 : res === "d" ? 1 : -2;
      tr.forEach(function (m) { var bx = brain.boxes[m.key]; if (bx) bx[m.c] = Math.max(0, bx[m.c] + delta); });
      brain.games++; brain[res]++;
      brain.hist.push(res);
      if (brain.hist.length > 400) brain.hist.shift();
      /* a compact learning curve: every few games, the share of the last 50 it didn't lose */
      brain.step = brain.step || 10; brain.trend = brain.trend || [];
      if (brain.games % brain.step === 0) {
        var last = brain.hist.slice(-50), ok = 0;
        last.forEach(function (r) { if (r !== "l") ok++; });
        brain.trend.push(Math.round(ok / last.length * 100));
        if (brain.trend.length > 120) { brain.trend = brain.trend.filter(function (v, i) { return i % 2 === 1; }); brain.step *= 2; }
      }
    }
    /* practice partner: takes a win if it sees one, often blocks, otherwise plays anywhere */
    function partner(b) {
      var empty = [], i;
      for (i = 0; i < 9; i++) if (!b[i]) empty.push(i);
      function finds(p) {
        for (var k = 0; k < empty.length; k++) { b[empty[k]] = p; var w = winner(b); b[empty[k]] = ""; if (w && w.p === p) return empty[k]; }
        return -1;
      }
      var m = finds("X");
      if (m < 0 && Math.random() < 0.7) m = finds("O");
      return m >= 0 ? m : pick(empty);
    }
    function practise(n) {
      for (var g = 0; g < n; g++) {
        var b = ["", "", "", "", "", "", "", "", ""], tr = [], ai = g % 2 === 0, res;
        for (;;) {
          var w = winner(b);
          if (w) { res = w.p === "O" ? "w" : w.p === "X" ? "l" : "d"; break; }
          if (ai) { var ch = choose(b); tr.push(ch); b[ch.move] = "O"; }
          else b[partner(b)] = "X";
          ai = !ai;
        }
        reinforce(tr, res);
      }
      save();
    }

    /* ----- DOM ----- */
    var cells = [];
    var boardEl = el("div", { class: "ttt-board", role: "group", "aria-label": "Board. You are X; the computer is O." });
    for (var i = 0; i < 9; i++) (function (k) {
      var c = el("button", { type: "button", class: "ttt-cell", tabindex: k === focusCell ? "0" : "-1" });
      c.addEventListener("click", function () { focusCell = k; humanMove(k); });
      cells.push(c); boardEl.appendChild(c);
    })(i);
    boardEl.addEventListener("keydown", function (e) {
      var k = cells.indexOf(document.activeElement);
      if (k < 0) return;
      var r = Math.floor(k / 3), c = k % 3;
      if (e.key === "ArrowRight") c = (c + 1) % 3; else if (e.key === "ArrowLeft") c = (c + 2) % 3;
      else if (e.key === "ArrowDown") r = (r + 1) % 3; else if (e.key === "ArrowUp") r = (r + 2) % 3;
      else return;
      e.preventDefault();
      focusCell = r * 3 + c;
      cells.forEach(function (x, j) { x.tabIndex = j === focusCell ? 0 : -1; });
      cells[focusCell].focus();
    });
    var msg = el("p", { class: "ttt-msg", role: "status" });
    var firstSw = toggle("Computer starts", false, function (on) { aiFirst = on; newGame(); });
    var miniCells = [];
    var mini = el("div", { class: "ttt-mini", "aria-hidden": "true" });
    for (i = 0; i < 9; i++) { var mc = el("span"); miniCells.push(mc); mini.appendChild(mc); }
    var miniCap = el("p", { class: "ttt-cap", text: "Its move choices will appear here: each square shows its share of the beads." });
    var statsEl = el("dl", { class: "ttt-stats" });
    var curve = S("svg", { class: "ttt-curve", viewBox: "0 0 260 72", role: "img", "aria-label": "Line chart: the share of recent games it did not lose, from its first game to now" });
    var trainBtn = el("button", { type: "button", class: "btn btn-sm", text: "Let it practise 1,000 games" });
    var wipeBtn = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Wipe its memory" });
    stage.appendChild(el("div", { class: "ttt" }, [
      el("div", { class: "ttt-main" }, [
        boardEl, msg,
        el("div", { class: "ttt-actions" }, [el("button", { type: "button", class: "btn btn-primary btn-sm", text: "New game", onclick: function () { newGame(); } }), firstSw])
      ]),
      el("div", { class: "ttt-brain" }, [
        el("p", { class: "ttt-k", text: "Inside its head" }), mini, miniCap, statsEl,
        el("p", { class: "ttt-k", text: "How often it avoids losing" }), curve,
        el("div", { class: "ttt-actions" }, [trainBtn, wipeBtn])
      ])
    ]));
    trainBtn.addEventListener("click", function () {
      if (busy) return;
      practise(1000);
      renderStats();
      ZT.toast("It practised 1,000 games against a partner who blocks and takes wins");
    });
    wipeBtn.addEventListener("click", function () {
      brain = { boxes: {}, games: 0, w: 0, d: 0, l: 0, hist: [] };
      save(); renderStats(); newGame();
      ZT.toast("Memory wiped. It's clueless again");
    });

    function say(t) { msg.textContent = t; }
    function paint() {
      cells.forEach(function (c, k) {
        c.textContent = board[k];
        c.className = "ttt-cell" + (board[k] ? " is-" + board[k].toLowerCase() : "");
        c.setAttribute("aria-label", NAMES[k] + ", " + (board[k] === "X" ? "X (you)" : board[k] === "O" ? "O (computer)" : "empty"));
        c.setAttribute("aria-disabled", board[k] || over || busy || turn !== "X" ? "true" : "false");
      });
    }
    function showThinking(ch) {
      var share = [0, 0, 0, 0, 0, 0, 0, 0, 0], total = 0, j;
      for (j = 0; j < 9; j++) if (ch.key[j] === "-") { share[ch.T[j]] += ch.bx[j]; total += ch.bx[j]; }
      miniCells.forEach(function (m, k) {
        m.className = "";
        if (board[k]) { m.textContent = board[k]; m.className = "is-taken"; m.style.removeProperty("--a"); return; }
        var p = total ? share[k] / total : 0;
        m.textContent = Math.round(p * 100) + "%";
        m.style.setProperty("--a", (6 + p * 44).toFixed(0) + "%");
        if (k === ch.move) m.className = "is-pick";
      });
      miniCap.textContent = "Its last decision: its share of beads for each empty square. It picked the outlined one.";
    }
    function renderStats() {
      var recent = brain.hist.slice(-50), c = { w: 0, d: 0, l: 0 };
      recent.forEach(function (r) { c[r]++; });
      statsEl.textContent = "";
      [["Games played", brain.games], ["Positions it remembers", Object.keys(brain.boxes).length],
        ["Its last " + recent.length + " games", recent.length ? c.w + " won · " + c.d + " drawn · " + c.l + " lost" : "none yet"]].forEach(function (r) {
        statsEl.appendChild(el("div", null, [el("dt", { text: r[0] }), el("dd", { text: String(r[1]) })]));
      });
      curve.textContent = "";
      [0, 50, 100].forEach(function (v) {
        var y = 58 - v / 100 * 50;
        curve.appendChild(S("line", { x1: 26, x2: 256, y1: y, y2: y, class: "gridline" }));
        curve.appendChild(S("text", { x: 22, y: y + 3.5, "text-anchor": "end" }, v + "%"));
      });
      var vals = [], h = brain.hist;
      if (brain.trend && brain.trend.length >= 2) vals = brain.trend.map(function (v) { return v / 100; });
      else for (var k = 0; k < h.length; k++) {
        var from = Math.max(0, k - 19), ok = 0;
        for (var q = from; q <= k; q++) if (h[q] !== "l") ok++;
        vals.push(ok / (k - from + 1));
      }
      if (vals.length < 2) { curve.appendChild(S("text", { x: 141, y: 37, "text-anchor": "middle", class: "empty-t" }, "Play or practise to see it learn")); return; }
      curve.appendChild(S("path", { d: vals.map(function (v, i) { return (i ? "L" : "M") + (26 + i / (vals.length - 1) * 230).toFixed(1) + " " + (58 - v * 50).toFixed(1); }).join(""), class: "line" }));
      curve.appendChild(S("text", { x: 26, y: 69 }, "first game"));
      curve.appendChild(S("text", { x: 256, y: 69, "text-anchor": "end" }, brain.games + " games"));
    }
    function newGame() {
      clearTimeout(timer); busy = false;
      board = ["", "", "", "", "", "", "", "", ""]; over = false; trail = [];
      cells.forEach(function (c) { c.classList.remove("is-win"); });
      if (aiFirst) { turn = "O"; paint(); aiMove(); }
      else { turn = "X"; say("You're X. Your move."); paint(); }
    }
    function humanMove(k) {
      if (over || busy || board[k] || turn !== "X") return;
      board[k] = "X"; paint();
      if (!check()) { turn = "O"; aiMove(); }
    }
    function aiMove() {
      busy = true; say("Thinking…"); paint();
      var ch = choose(board);
      showThinking(ch);
      timer = setTimeout(function () {
        busy = false;
        trail.push(ch);
        board[ch.move] = "O";
        if (!check()) { turn = "X"; say("Your move."); }
        paint();
      }, ZT.reduced() ? 0 : 450);
    }
    function check() {
      var w = winner(board);
      if (!w) return false;
      over = true;
      var res = w.p === "O" ? "w" : w.p === "X" ? "l" : "d";
      reinforce(trail, res); save();
      if (w.line) w.line.forEach(function (k) { cells[k].classList.add("is-win"); });
      say(res === "l" ? "You win! It's taking beads away from the moves that lost." : res === "w" ? "It wins, and adds beads to the moves that worked." : "A draw. It gets a small reward for not losing.");
      renderStats(); paint();
      return true;
    }
    renderStats();
    newGame();
    return { hide: function () { clearTimeout(timer); if (busy) { busy = false; newGame(); } } };
  };

  /* =====================================================================
     3 · Maze chase (pathfinding: breadth-first search vs the arcade rule)
     ===================================================================== */
  GAMES.maze = function (stage) {
    var MAP = [
      "#################",
      "#.......#.......#",
      "#.##.##.#.##.##.#",
      "#...............#",
      "#.##.#.###.#.##.#",
      "#....#.....#....#",
      "####.#.###.#.####",
      "#...............#",
      "#.##.#.###.#.##.#",
      "#...............#",
      "#.##.##.#.##.##.#",
      "#.......#.......#",
      "#################"
    ];
    var W = 17, H = 13, START = { x: 8, y: 9 }, GSTART = [{ x: 7, y: 5 }, { x: 9, y: 5 }];
    var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, ORDER = ["up", "left", "down", "right"];
    function open(x, y) { return x >= 0 && y >= 0 && x < W && y < H && MAP[y][x] !== "#"; }
    var dots, dotsLeft, player, ghosts, lives, score, level = 1, state = "ready", want = null;
    var brainMode = "bfs", showPath = true, showRipple = false, dist = null;
    var visible = false, raf = 0, last = 0, C = {}, size = null, catchTimer = 0, chomp = 0;

    /* ----- DOM ----- */
    var canvas = el("canvas", { class: "maze-canvas", "aria-hidden": "true" });
    var overlay = el("div", { class: "maze-over" });
    var wrap = el("div", { class: "maze-wrap", tabindex: "0", role: "application", "aria-label": "Maze chase. Use the arrow keys or W A S D to move, and Space to pause.", "aria-describedby": "mazeStatus" }, [canvas, overlay]);
    var hudScore = el("span"), hudDots = el("span"), hudLives = el("span", { class: "maze-lives" }), hudLevel = el("span");
    var status = el("p", { class: "sr-only", id: "mazeStatus", role: "status" });
    var pauseBtn = el("button", { type: "button", class: "btn btn-primary btn-sm", text: "Start" });
    var pad = el("div", { class: "maze-pad", role: "group", "aria-label": "Direction buttons" }, ["up", "left", "down", "right"].map(function (d) {
      var b = el("button", { type: "button", class: "icon-btn pad-" + d, "aria-label": d.charAt(0).toUpperCase() + d.slice(1) });
      var s = S("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
      s.appendChild(S("path", { d: { up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6" }[d] }));
      b.appendChild(s);
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); steer(d); });
      b.addEventListener("click", function (e) { if (e.detail === 0) steer(d); });
      return b;
    }));
    stage.appendChild(el("div", { class: "maze" }, [
      el("div", { class: "maze-hud", "aria-hidden": "true" }, [hudScore, hudDots, hudLevel, hudLives]),
      wrap, status,
      el("div", { class: "maze-bar" }, [
        el("div", { class: "maze-btns" }, [pauseBtn, el("button", { type: "button", class: "btn btn-sm", text: "Restart", onclick: function () { level = 1; newGame(); wrap.focus(); } })]),
        seg("How the red ghost chooses", [{ v: "bfs", label: "Shortest path" }, { v: "greedy", label: "Straight line" }], brainMode, function (v) { brainMode = v; draw(); }),
        el("div", { class: "maze-toggles" }, [
          toggle("Show its route", showPath, function (on) { showPath = on; draw(); }),
          toggle("Show the search ripple", showRipple, function (on) { showRipple = on; draw(); })
        ]),
        pad
      ])
    ]));

    function say(t) { status.textContent = t; }
    function setOverlay(title, sub, btnText, onBtn) {
      overlay.textContent = "";
      if (!title) { overlay.hidden = true; return; }
      overlay.hidden = false;
      overlay.appendChild(el("p", { class: "mo-title", text: title }));
      if (sub) overlay.appendChild(el("p", { class: "mo-sub", text: sub }));
      if (btnText) overlay.appendChild(el("button", { type: "button", class: "btn btn-primary btn-sm", text: btnText, onclick: function () { onBtn(); wrap.focus(); } }));
    }
    function hud() {
      hudScore.textContent = "Score " + score;
      hudDots.textContent = "Dots left " + dotsLeft;
      hudLevel.textContent = "Level " + level;
      hudLives.textContent = "Lives " + "●".repeat(Math.max(0, lives)) + "○".repeat(Math.max(0, 3 - lives));
      pauseBtn.textContent = state === "play" ? "Pause" : state === "paused" ? "Resume" : "Start";
    }
    function placeActors() {
      player = { x: START.x, y: START.y, px: START.x, py: START.y, dir: "left", t: 0, step: 0.15 };
      var gs = 0.23 * Math.pow(0.92, level - 1);
      ghosts = [
        { x: GSTART[0].x, y: GSTART[0].y, px: GSTART[0].x, py: GSTART[0].y, dir: "left", t: 0, step: gs, kind: "chaser" },
        { x: GSTART[1].x, y: GSTART[1].y, px: GSTART[1].x, py: GSTART[1].y, dir: "right", t: 0, step: gs * 1.08, kind: "wanderer" }
      ];
      want = null;
    }
    function newGame(keepScore) {
      dots = []; dotsLeft = 0;
      for (var y = 0; y < H; y++) { dots.push([]); for (var x = 0; x < W; x++) { var d = MAP[y][x] === "."; if ((x === START.x && y === START.y) || GSTART.some(function (g) { return g.x === x && g.y === y; })) d = false; dots[y].push(d); if (d) dotsLeft++; } }
      if (!keepScore) { score = 0; lives = 3; }
      placeActors();
      state = "ready";
      setOverlay("Maze chase", "Eat every dot. Avoid the ghosts. Arrow keys, W A S D, the buttons or a swipe.", "Start", begin);
      bfs(); hud(); draw();
    }
    function begin() { if (state === "ready" || state === "paused") { state = "play"; setOverlay(null); say("Playing."); hud(); kick(); } }
    function pause() { if (state === "play") { state = "paused"; setOverlay("Paused", null, "Resume", begin); say("Paused."); hud(); } }
    function steer(d) { want = d; if (state === "ready" || state === "paused") begin(); }
    pauseBtn.addEventListener("click", function () { if (state === "play") pause(); else if (state === "ready" || state === "paused") begin(); wrap.focus(); });
    var KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
    wrap.addEventListener("keydown", function (e) {
      if (KEYS[e.key]) { e.preventDefault(); steer(KEYS[e.key]); }
      else if (e.key === " " || e.key === "p" || e.key === "P") { e.preventDefault(); if (state === "play") pause(); else begin(); }
    });
    var sx = null, sy = null;
    canvas.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; wrap.focus({ preventScroll: true }); });
    canvas.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) { if (state === "ready" || state === "paused") begin(); return; }
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    });
    canvas.style.touchAction = "none";

    /* breadth-first search outward from the player: dist[y][x] = steps to reach you */
    function bfs() {
      dist = [];
      for (var y = 0; y < H; y++) { dist.push([]); for (var x = 0; x < W; x++) dist[y].push(-1); }
      var q = [[player.x, player.y]], head = 0;
      dist[player.y][player.x] = 0;
      while (head < q.length) {
        var c = q[head++];
        ORDER.forEach(function (d) {
          var nx = c[0] + DIR[d][0], ny = c[1] + DIR[d][1];
          if (open(nx, ny) && dist[ny][nx] < 0) { dist[ny][nx] = dist[c[1]][c[0]] + 1; q.push([nx, ny]); }
        });
      }
    }
    function reverse(d) { return { up: "down", down: "up", left: "right", right: "left" }[d]; }
    function choices(g) {
      var cs = ORDER.filter(function (d) { return open(g.x + DIR[d][0], g.y + DIR[d][1]) && d !== reverse(g.dir); });
      return cs.length ? cs : [reverse(g.dir)];
    }
    function ghostDir(g) {
      if (g.kind === "wanderer") return pick(choices(g));
      if (brainMode === "bfs") {
        var best = null, bd = 1e9;
        ORDER.forEach(function (d) {
          var nx = g.x + DIR[d][0], ny = g.y + DIR[d][1];
          if (!open(nx, ny)) return;
          var v = dist[ny][nx];
          if (v >= 0 && v < bd) { bd = v; best = d; }
        });
        return best || pick(choices(g));
      }
      /* the arcade rule: at each junction take the turn that looks closest to the target, never reversing */
      var bestG = null, bdG = 1e9;
      choices(g).forEach(function (d) {
        var nx = g.x + DIR[d][0], ny = g.y + DIR[d][1], dd = (nx - player.x) * (nx - player.x) + (ny - player.y) * (ny - player.y);
        if (dd < bdG) { bdG = dd; bestG = d; }
      });
      return bestG;
    }
    function route() {
      var g = ghosts[0], path = [[g.x, g.y]], x = g.x, y = g.y, guard = 0;
      if (!dist || dist[y][x] < 0) return path;
      while (dist[y][x] > 0 && guard++ < 200) {
        var moved = false;
        for (var i = 0; i < 4; i++) {
          var d = DIR[ORDER[i]], nx = x + d[0], ny = y + d[1];
          if (open(nx, ny) && dist[ny][nx] === dist[y][x] - 1) { x = nx; y = ny; path.push([x, y]); moved = true; break; }
        }
        if (!moved) break;
      }
      return path;
    }
    function caught() {
      return ghosts.some(function (g) {
        return (g.x === player.x && g.y === player.y) || (g.px === player.x && g.py === player.y && g.x === player.px && g.y === player.py);
      });
    }
    function onCaught() {
      lives--;
      state = "caught"; hud();
      if (lives <= 0) {
        state = "over"; hud();
        setOverlay("Caught!", "Final score " + score + ". The red ghost was using " + (brainMode === "bfs" ? "breadth-first search." : "the arcade's straight-line rule."), "Play again", function () { level = 1; newGame(); begin(); });
        say("Game over. Score " + score + ".");
        return;
      }
      setOverlay("Caught!", lives + (lives === 1 ? " life" : " lives") + " left.", null, null);
      say("Caught. " + lives + " lives left.");
      catchTimer = setTimeout(function () { placeActors(); bfs(); state = "play"; setOverlay(null); hud(); kick(); }, ZT.reduced() ? 300 : 1100);
    }
    function stepActor(a, dt, chooseDir) {
      a.t += dt;
      var moved = false;
      while (a.t >= a.step) {
        a.t -= a.step;
        var d = chooseDir(a);
        a.px = a.x; a.py = a.y;
        if (d && open(a.x + DIR[d][0], a.y + DIR[d][1])) { a.dir = d; a.x += DIR[d][0]; a.y += DIR[d][1]; moved = true; }
        if (moved) return true;
      }
      return moved;
    }
    function update(dt) {
      chomp += dt;
      var pm = stepActor(player, dt, function (p) {
        if (want && open(p.x + DIR[want][0], p.y + DIR[want][1])) return want;
        return p.dir;
      });
      if (pm) {
        if (dots[player.y][player.x]) { dots[player.y][player.x] = false; dotsLeft--; score += 10; hud(); }
        bfs();
        if (caught()) return onCaught();
        if (dotsLeft === 0) {
          state = "won"; score += 100 * level; hud();
          setOverlay("Maze cleared!", "Score " + score + ". Next level: the ghosts get faster.", "Next level", function () { level++; newGame(true); begin(); });
          say("Maze cleared. Score " + score + ".");
          return;
        }
      }
      for (var i = 0; i < ghosts.length; i++) {
        if (stepActor(ghosts[i], dt, ghostDir) && caught()) return onCaught();
      }
    }

    /* ----- drawing ----- */
    function readColors() { C = colors(["ink", "ink-2", "muted", "surface", "surface-2", "m-text", "m-image", "accent", "t1", "line"]); }
    function resize() { size = fitCanvas(canvas, H / W); readColors(); draw(); }
    function lerp(a) {
      var f = state === "play" ? clamp(a.t / a.step, 0, 1) : 1;
      return { x: a.px + (a.x - a.px) * f, y: a.py + (a.y - a.py) * f };
    }
    function draw() {
      if (!size) return;
      var ctx = canvas.getContext("2d"), T = size.w / W;
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.fillStyle = C["surface-2"]; ctx.fillRect(0, 0, size.w, size.h);
      var x, y;
      if (showRipple && dist) {
        ctx.fillStyle = C.t1;
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          var dd = dist[y][x];
          if (dd < 0) continue;
          ctx.globalAlpha = Math.max(0.03, 0.42 - dd * 0.022);
          ctx.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
        }
        ctx.globalAlpha = 1;
      }
      /* walls: soft fill plus a crisp outline where a wall meets a corridor */
      ctx.fillStyle = C["m-text"]; ctx.globalAlpha = 0.16;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!open(x, y)) ctx.fillRect(x * T, y * T, T, T);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = C["m-text"]; ctx.lineWidth = Math.max(1.5, T * 0.09); ctx.lineCap = "round";
      ctx.beginPath();
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        if (open(x, y)) continue;
        if (open(x, y - 1)) { ctx.moveTo(x * T, y * T); ctx.lineTo(x * T + T, y * T); }
        if (open(x, y + 1)) { ctx.moveTo(x * T, y * T + T); ctx.lineTo(x * T + T, y * T + T); }
        if (open(x - 1, y)) { ctx.moveTo(x * T, y * T); ctx.lineTo(x * T, y * T + T); }
        if (open(x + 1, y)) { ctx.moveTo(x * T + T, y * T); ctx.lineTo(x * T + T, y * T + T); }
      }
      ctx.stroke();
      /* dots */
      ctx.fillStyle = C["ink-2"];
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (dots[y][x]) { ctx.beginPath(); ctx.arc(x * T + T / 2, y * T + T / 2, Math.max(1.6, T * 0.09), 0, Math.PI * 2); ctx.fill(); }
      /* the red ghost's plan */
      var g0 = lerp(ghosts[0]);
      if (showPath) {
        ctx.save();
        ctx.strokeStyle = C.accent; ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(2, T * 0.12); ctx.setLineDash([T * 0.18, T * 0.22]); ctx.lineJoin = "round";
        ctx.beginPath();
        if (brainMode === "bfs") {
          var r = route();
          ctx.moveTo(g0.x * T + T / 2, g0.y * T + T / 2);
          r.slice(1).forEach(function (p) { ctx.lineTo(p[0] * T + T / 2, p[1] * T + T / 2); });
        } else {
          var pp = lerp(player);
          ctx.moveTo(g0.x * T + T / 2, g0.y * T + T / 2); ctx.lineTo(pp.x * T + T / 2, pp.y * T + T / 2);
        }
        ctx.stroke();
        ctx.restore();
      }
      /* player */
      var p = lerp(player), cx = p.x * T + T / 2, cy = p.y * T + T / 2, R = T * 0.4;
      var mouth = ZT.reduced() || state !== "play" ? 0.32 : 0.06 + 0.34 * Math.abs(Math.sin(chomp * 11));
      var ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[player.dir];
      ctx.fillStyle = C["m-image"];
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, ang + mouth, ang + Math.PI * 2 - mouth); ctx.closePath(); ctx.fill();
      /* ghosts */
      ghosts.forEach(function (g) {
        var q = lerp(g), gx = q.x * T + T / 2, gy = q.y * T + T / 2, r2 = T * 0.4;
        ctx.fillStyle = g.kind === "chaser" ? C.accent : C.t1;
        ctx.beginPath();
        ctx.arc(gx, gy - r2 * 0.1, r2, Math.PI, 0);
        var bot = gy + r2 * 0.85, wv = r2 * 2 / 3;
        ctx.lineTo(gx + r2, bot);
        for (var k = 0; k < 3; k++) { ctx.lineTo(gx + r2 - wv * (k + 0.5), bot - r2 * 0.22); ctx.lineTo(gx + r2 - wv * (k + 1), bot); }
        ctx.closePath(); ctx.fill();
        var ex = DIR[g.dir][0] * r2 * 0.14, ey = DIR[g.dir][1] * r2 * 0.14;
        [-1, 1].forEach(function (s) {
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(gx + s * r2 * 0.36, gy - r2 * 0.2, r2 * 0.26, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#1b1d2a"; ctx.beginPath(); ctx.arc(gx + s * r2 * 0.36 + ex, gy - r2 * 0.2 + ey, r2 * 0.12, 0, Math.PI * 2); ctx.fill();
        });
      });
    }
    function frame(ts) {
      raf = 0;
      if (!visible || document.hidden) return;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      if (state === "play") update(dt);
      draw();
      if (state === "play") raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && state === "play") { last = 0; raf = requestAnimationFrame(frame); } }

    if ("ResizeObserver" in window) { var rt; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(resize, 60); }).observe(wrap); }
    document.addEventListener("zt:theme", function () { readColors(); draw(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
    newGame();
    return {
      show: function () { visible = true; if (!size || !canvas.width) resize(); kick(); },
      hide: function () { visible = false; clearTimeout(catchTimer); if (state === "caught") { placeActors(); bfs(); state = "play"; setOverlay(null); } pause(); }
    };
  };

  /* =====================================================================
     4 · mBot robot car (sensors & a feedback loop)
     ===================================================================== */
  GAMES.robot = function (stage) {
    var MW = 200, MH = 120, LINE = 3.2, SENS_GAP = 1.2, FRONT = 7.5, AXLE = 11, V = 16, STOP_AT = 10, RANGE = 80;
    var MAT = "#f6f2ea", INK = "#1d1c22";
    var MAPS = {
      oval: function (t) { var c = Math.cos(t), s = Math.sin(t); return [100 + 76 * Math.sign(c) * Math.pow(Math.abs(c), 0.5), 60 + 38 * Math.sign(s) * Math.pow(Math.abs(s), 0.5)]; },
      eight: function (t) { return [100 + 78 * Math.cos(t), 60 + 40 * Math.sin(2 * t)]; },
      wavy: function (t) { var r = 1 + 0.1 * Math.sin(5 * t); return [100 + 74 * r * Math.cos(t), 60 + 38 * r * Math.sin(t)]; }
    };
    var mapId = "oval", track = [], obstacles = [], bot, running = false, visible = false, raf = 0, last = 0, size = null, C = {};
    var whenBlocked = "stop", showSensors = true, branch = "both", lostFor = 0;

    function buildTrack() {
      track = [];
      for (var i = 0; i < 360; i++) track.push(MAPS[mapId](i / 360 * Math.PI * 2));
    }
    function nearest(x, y) {
      var best = 1e9, bi = 0, bp = null;
      for (var i = 0; i < track.length; i++) {
        var a = track[i], b = track[(i + 1) % track.length];
        var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
        var t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1), px = a[0] + t * dx, py = a[1] + t * dy;
        var d = (x - px) * (x - px) + (y - py) * (y - py);
        if (d < best) { best = d; bi = i; bp = [px, py]; }
      }
      return { d: Math.sqrt(best), i: bi, p: bp };
    }
    function placeBot() {
      var a = track[0], b = track[3];
      bot = { x: a[0], y: a[1], th: Math.atan2(b[1] - a[1], b[0] - a[0]), vl: 0, vr: 0, lastTurn: "left", uturn: 0 };
      lostFor = 0;
    }
    function fwd() { return [Math.cos(bot.th), Math.sin(bot.th)]; }
    function sensors() {
      var f = fwd(), lft = [Math.sin(bot.th), -Math.cos(bot.th)];
      var fx = bot.x + f[0] * FRONT, fy = bot.y + f[1] * FRONT;
      return {
        L: [fx + lft[0] * SENS_GAP, fy + lft[1] * SENS_GAP],
        R: [fx - lft[0] * SENS_GAP, fy - lft[1] * SENS_GAP],
        eye: [bot.x + f[0] * (FRONT + 1.5), bot.y + f[1] * (FRONT + 1.5)]
      };
    }
    function onLine(p) { return nearest(p[0], p[1]).d <= LINE / 2; }
    function sonar(eye) {
      var f = fwd(), best = Infinity;
      obstacles.forEach(function (o) {
        var ox = o.x - eye[0], oy = o.y - eye[1], along = ox * f[0] + oy * f[1];
        if (along < -4) return;
        var perp = Math.abs(ox * f[1] - oy * f[0]);
        var hw = 5 + 2.5; /* obstacle half-size plus the beam's half-width */
        if (perp > hw) return;
        best = Math.min(best, Math.max(0, along - Math.sqrt(Math.max(0, 25 - perp * perp * 0.4))));
      });
      return best <= RANGE ? best : Infinity;
    }
    function control(dt) {
      var s = sensors(), l = onLine(s.L), r = onLine(s.R), d = sonar(s.eye);
      bot.readL = l; bot.readR = r; bot.dist = d;
      if (bot.uturn > 0) {
        branch = "obst";
        bot.vl = -0.6 * V; bot.vr = 0.6 * V;
        bot.uturn -= Math.abs(bot.vr - bot.vl) / AXLE * dt;
        return;
      }
      if (d < STOP_AT) {
        branch = "obst";
        if (whenBlocked === "turn") { bot.uturn = Math.PI * 0.98; bot.vl = bot.vr = 0; }
        else { bot.vl = bot.vr = 0; }
        lostFor = 0;
        return;
      }
      if (l && r) { branch = "both"; bot.vl = bot.vr = V; lostFor = 0; }
      else if (l) { branch = "left"; bot.vl = 0.12 * V; bot.vr = V; bot.lastTurn = "left"; lostFor = 0; }
      else if (r) { branch = "right"; bot.vl = V; bot.vr = 0.12 * V; bot.lastTurn = "right"; lostFor = 0; }
      else {
        branch = "else";
        if (bot.lastTurn === "left") { bot.vl = -0.25 * V; bot.vr = 0.7 * V; } else { bot.vl = 0.7 * V; bot.vr = -0.25 * V; }
        lostFor += dt;
        if (lostFor > 5) { placeBot(); ZT.toast("It lost the line, so it went back to the start"); }
      }
    }
    function physics(dt) {
      var v = (bot.vl + bot.vr) / 2;
      bot.th += (bot.vl - bot.vr) / AXLE * dt;
      bot.x += Math.cos(bot.th) * v * dt;
      bot.y += Math.sin(bot.th) * v * dt;
      bot.x = clamp(bot.x, 4, MW - 4); bot.y = clamp(bot.y, 4, MH - 4);
    }

    /* ----- DOM ----- */
    var canvas = el("canvas", { class: "robot-canvas", role: "img", "aria-label": "Top-down view of an mBot robot car following a black line on a mat, with any obstacles you placed." });
    var runBtn = el("button", { type: "button", class: "btn btn-primary btn-sm", "aria-pressed": "false" }, [el("span", { class: "when-paused", text: "▶ Run" }), el("span", { class: "when-playing", text: "❚❚ Pause" })]);
    var readL = el("dd"), readR = el("dd"), readD = el("dd"), readM = el("dd");
    stage.appendChild(el("div", { class: "robot" }, [
      el("div", { class: "robot-top" }, [
        seg("Map", [{ v: "oval", label: "Oval" }, { v: "eight", label: "Figure 8" }, { v: "wavy", label: "Wavy" }], mapId, function (v) { mapId = v; buildTrack(); obstacles = []; placeBot(); draw(); }),
        seg("When something is in the way", [{ v: "stop", label: "Stop and wait" }, { v: "turn", label: "Turn around" }], whenBlocked, function (v) { whenBlocked = v; renderCode(); })
      ]),
      el("div", { class: "robot-mat" }, [canvas, el("p", { class: "stage-hint", text: "Click the mat to add or remove an obstacle" })]),
      el("div", { class: "robot-bar" }, [
        runBtn,
        el("button", { type: "button", class: "btn btn-sm", text: "Reset", onclick: function () { placeBot(); draw(); } }),
        el("button", { type: "button", class: "btn btn-sm", text: "+ Obstacle ahead", onclick: function () { addAhead(); } }),
        el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Clear", onclick: function () { obstacles = []; draw(); } }),
        toggle("Show sensors", showSensors, function (on) { showSensors = on; draw(); })
      ]),
      el("dl", { class: "robot-read" }, [
        el("div", null, [el("dt", { text: "Left sensor" }), readL]),
        el("div", null, [el("dt", { text: "Right sensor" }), readR]),
        el("div", null, [el("dt", { text: "Distance ahead" }), readD]),
        el("div", null, [el("dt", { text: "Motors L · R" }), readM])
      ])
    ]));
    runBtn.addEventListener("click", function () { setRunning(!running); });

    /* mBlock-style program, highlighted as it runs */
    var codeEl = document.getElementById("robotCode"), blockEls = {};
    function renderCode() {
      if (!codeEl) return;
      codeEl.textContent = "";
      blockEls = {};
      var rows = [
        ["hat", "event", 0, ["when ", { flag: true }, " clicked"]],
        ["loop", "control", 0, ["forever"]],
        ["c-obst", "control", 1, ["if ", { r: "distance < " + STOP_AT + " cm" }, " then"]],
        ["a-obst", "motion", 2, [whenBlocked === "turn" ? "turn around" : "stop and wait"]],
        ["c-both", "control", 1, ["else if ", { r: "both sensors see black" }]],
        ["a-both", "motion", 2, ["go forward"]],
        ["c-left", "control", 1, ["else if ", { r: "left sensor sees black" }]],
        ["a-left", "motion", 2, ["turn left"]],
        ["c-right", "control", 1, ["else if ", { r: "right sensor sees black" }]],
        ["a-right", "motion", 2, ["turn right"]],
        ["c-else", "control", 1, ["else"]],
        ["a-else", "motion", 2, ["keep turning to find the line"]]
      ];
      var list = el("ol", { class: "rb-list" });
      rows.forEach(function (r) {
        var li = el("li", { class: "rb rb-" + r[1], style: "--d:" + r[2] });
        r[3].forEach(function (p) {
          if (typeof p === "string") li.appendChild(document.createTextNode(p));
          else if (p.flag) li.appendChild(el("span", { class: "rb-flag", "aria-label": "green flag", text: "⚑" }));
          else li.appendChild(el("span", { class: "rb-r", text: p.r }));
        });
        blockEls[r[0]] = li;
        list.appendChild(li);
      });
      codeEl.appendChild(el("p", { class: "game-k rb-k", text: "Its program, as blocks" }));
      codeEl.appendChild(list);
      highlight();
    }
    function highlight() {
      Object.keys(blockEls).forEach(function (k) { blockEls[k].classList.toggle("is-on", k === "c-" + branch || k === "a-" + branch); });
    }

    function addAhead() {
      var n = nearest(bot.x, bot.y), i = (n.i + 34) % track.length, p = track[i];
      obstacles.push({ x: p[0], y: p[1], a: Math.atan2(track[(i + 2) % track.length][1] - p[1], track[(i + 2) % track.length][0] - p[0]) });
      if (obstacles.length > 4) obstacles.shift();
      draw();
    }
    canvas.addEventListener("click", function (e) {
      if (!size) return;
      var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MW, y = (e.clientY - r.top) / r.height * MH;
      for (var k = 0; k < obstacles.length; k++) if (Math.hypot(obstacles[k].x - x, obstacles[k].y - y) < 8) { obstacles.splice(k, 1); draw(); return; }
      if (Math.hypot(bot.x - x, bot.y - y) < 12) return;
      var n = nearest(x, y), p = n.d < 14 ? n.p : [x, y], i = n.i;
      obstacles.push({ x: p[0], y: p[1], a: Math.atan2(track[(i + 2) % track.length][1] - track[i][1], track[(i + 2) % track.length][0] - track[i][0]) });
      if (obstacles.length > 4) obstacles.shift();
      draw();
    });

    /* ----- drawing ----- */
    function readColors() { C = colors(["ink", "ink-2", "muted", "surface", "surface-2", "line-2", "t1", "t3", "t4", "accent"]); }
    function resize() { size = fitCanvas(canvas, MH / MW); readColors(); draw(); }
    function draw() {
      if (!size) return;
      var ctx = canvas.getContext("2d"), k = size.w / MW;
      ctx.setTransform(size.dpr * k, 0, 0, size.dpr * k, 0, 0);
      ctx.clearRect(0, 0, MW, MH);
      /* like the real thing, the mat is white and the line is black in both themes */
      ctx.fillStyle = MAT; ctx.fillRect(0, 0, MW, MH);
      ctx.strokeStyle = "#d3c9b5"; ctx.lineWidth = 0.6; ctx.strokeRect(1.5, 1.5, MW - 3, MH - 3);
      ctx.strokeStyle = INK; ctx.lineWidth = LINE; ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.beginPath();
      track.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.stroke();
      /* obstacles: little boxes */
      obstacles.forEach(function (o) {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a);
        ctx.fillStyle = C.t4; ctx.strokeStyle = INK; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.rect(-4.5, -4.5, 9, 9); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.restore();
      });
      var s = sensors();
      /* ultrasonic beam */
      if (showSensors) {
        var dd = Math.min(isFinite(bot.dist) ? bot.dist : 36, 36);
        ctx.save(); ctx.translate(s.eye[0], s.eye[1]); ctx.rotate(bot.th);
        ctx.fillStyle = bot.dist < STOP_AT ? C.accent : C.t1; ctx.globalAlpha = isFinite(bot.dist) ? 0.2 : 0.09;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dd, -dd * 0.16); ctx.lineTo(dd, dd * 0.16); ctx.closePath(); ctx.fill();
        ctx.restore(); ctx.globalAlpha = 1;
      }
      /* the car */
      ctx.save(); ctx.translate(bot.x, bot.y); ctx.rotate(bot.th);
      ctx.fillStyle = INK;
      ctx.fillRect(-4, -7.6, 7, 2.6); ctx.fillRect(-4, 5, 7, 2.6);
      ctx.fillStyle = C.t1;
      roundRect(ctx, -7, -5.6, 15, 11.2, 2.4); ctx.fill();
      ctx.fillStyle = MAT; ctx.globalAlpha = 0.85;
      roundRect(ctx, -4.5, -3.2, 6, 6.4, 1); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = bot.dist < STOP_AT ? C.accent : C.t3;
      ctx.beginPath(); ctx.arc(-1.5, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#44434e"; ctx.fillRect(7.6, -3.8, 1.6, 7.6);
      ctx.fillStyle = MAT; ctx.strokeStyle = "#44434e"; ctx.lineWidth = 0.5;
      [-2, 2].forEach(function (yy) { ctx.beginPath(); ctx.arc(9.4, yy, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      ctx.restore();
      /* line sensors */
      if (showSensors) {
        [[s.L, bot.readL], [s.R, bot.readR]].forEach(function (q) {
          ctx.fillStyle = q[1] ? C.t3 : MAT; ctx.strokeStyle = INK; ctx.lineWidth = 0.35;
          ctx.beginPath(); ctx.arc(q[0][0], q[0][1], 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
      }
      readouts();
    }
    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function readouts() {
      function rd(n, on) { n.textContent = on ? "● black" : "○ white"; n.className = on ? "is-on" : ""; }
      rd(readL, bot.readL); rd(readR, bot.readR);
      readD.textContent = isFinite(bot.dist) ? Math.round(bot.dist) + " cm" : "over " + RANGE + " cm";
      readD.className = bot.dist < STOP_AT ? "is-warn" : "";
      readM.textContent = Math.round(bot.vl / V * 100) + "% · " + Math.round(bot.vr / V * 100) + "%";
      highlight();
    }
    function frame(ts) {
      raf = 0;
      if (!running || !visible || document.hidden) return;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      var n = Math.max(1, Math.ceil(dt / 0.008));
      for (var i = 0; i < n; i++) { control(dt / n); physics(dt / n); }
      draw();
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && running && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    function setRunning(on) { running = on; runBtn.setAttribute("aria-pressed", on ? "true" : "false"); kick(); }

    buildTrack(); placeBot();
    var s0 = sensors(); bot.readL = onLine(s0.L); bot.readR = onLine(s0.R); bot.dist = sonar(s0.eye);
    renderCode();
    if ("ResizeObserver" in window) { var rt; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(resize, 60); }).observe(canvas); }
    document.addEventListener("zt:theme", function () { readColors(); draw(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
    var autoStarted = false;
    return {
      show: function () {
        visible = true;
        if (!size || !canvas.width) resize();
        if (!autoStarted && !ZT.reduced()) { autoStarted = true; setRunning(true); }
        kick();
      },
      hide: function () { visible = false; }
    };
  };

  /* =====================================================================
     5 · Trash sorter (k-nearest neighbours, and how biased examples mislead)
     ===================================================================== */
  GAMES.sort = function (stage) {
    var CLASSES = [
      { id: "paper", label: "Paper", color: "var(--t1)", shape: "circle" },
      { id: "bottle", label: "Bottle", color: "var(--t3)", shape: "square" },
      { id: "other", label: "Other", color: "var(--t4)", shape: "triangle" }
    ];
    var clsById = {};
    CLASSES.forEach(function (c) { clsById[c.id] = c; });
    /* shine: matte (0) to glossy (1) · tall: flat (0) to tall (1) */
    var TYPES = [
      { id: "news", name: "Newspaper", cls: "paper", shine: [0.05, 0.22], tall: [0.04, 0.2] },
      { id: "bag", name: "Paper bag", cls: "paper", shine: [0.08, 0.28], tall: [0.36, 0.56] },
      { id: "box", name: "Cardboard box", cls: "paper", shine: [0.12, 0.3], tall: [0.46, 0.66] },
      { id: "mag", name: "Glossy magazine", cls: "paper", shine: [0.5, 0.7], tall: [0.04, 0.18], tricky: true },
      { id: "clear", name: "Clear plastic bottle", cls: "bottle", shine: [0.74, 0.95], tall: [0.74, 0.95] },
      { id: "green", name: "Green bottle", cls: "bottle", shine: [0.62, 0.84], tall: [0.7, 0.92] },
      { id: "squash", name: "Squashed bottle", cls: "bottle", shine: [0.6, 0.82], tall: [0.14, 0.34], tricky: true },
      { id: "small", name: "Small bottle", cls: "bottle", shine: [0.7, 0.9], tall: [0.5, 0.66] },
      { id: "can", name: "Drink can", cls: "other", shine: [0.8, 0.98], tall: [0.52, 0.68], tricky: true },
      { id: "banana", name: "Banana peel", cls: "other", shine: [0.2, 0.4], tall: [0.24, 0.44] },
      { id: "crisps", name: "Crisp packet", cls: "other", shine: [0.76, 0.96], tall: [0.06, 0.24], tricky: true },
      { id: "apple", name: "Apple core", cls: "other", shine: [0.3, 0.5], tall: [0.46, 0.62] },
      { id: "battery", name: "Battery", cls: "other", shine: [0.45, 0.65], tall: [0.64, 0.82] }
    ];
    var typeById = {};
    TYPES.forEach(function (t) { typeById[t.id] = t; });
    function make(t, r) { r = r || Math.random; return { type: t.id, cls: t.cls, x: t.shine[0] + r() * (t.shine[1] - t.shine[0]), y: t.tall[0] + r() * (t.tall[1] - t.tall[0]) }; }
    function randomItem(r) {
      r = r || Math.random;
      var c = CLASSES[Math.floor(r() * 3)].id, pool = TYPES.filter(function (t) { return t.cls === c; });
      return make(pool[Math.floor(r() * pool.length)], r);
    }
    /* a fixed, fair test set: 10 items per bin, every kind represented */
    var TEST = (function () {
      var r = mulberry(20230612), out = [];
      CLASSES.forEach(function (c) {
        var pool = TYPES.filter(function (t) { return t.cls === c.id; });
        for (var i = 0; i < 10; i++) out.push(make(pool[i % pool.length], r));
      });
      return out;
    })();
    var data = [], item = randomItem(), guess = null;

    function knn(x, y) {
      if (!data.length) return null;
      var ds = data.map(function (d) { return { d: Math.hypot(d.x - x, d.y - y), label: d.label }; }).sort(function (a, b) { return a.d - b.d; });
      var k = Math.min(3, ds.length), votes = {}, total = 0;
      for (var i = 0; i < k; i++) { var w = 1 / (ds[i].d + 0.03); votes[ds[i].label] = (votes[ds[i].label] || 0) + w; total += w; }
      var best = null;
      Object.keys(votes).forEach(function (l) { if (!best || votes[l] > votes[best]) best = l; });
      return { label: best, conf: votes[best] / total };
    }
    function ready() { var seen = {}; data.forEach(function (d) { seen[d.label] = 1; }); return Object.keys(seen).length >= 2; }

    /* ----- DOM ----- */
    var art = el("div", { class: "si-art" });
    var nameEl = el("p", { class: "si-name" });
    var guessEl = el("p", { class: "si-guess", role: "status" });
    var lastEl = el("p", { class: "si-last", "aria-live": "polite" });
    var bins = el("div", { class: "sort-bins", role: "group", "aria-label": "Put it in a bin" }, CLASSES.map(function (c) {
      var b = el("button", { type: "button", class: "bin", "data-cls": c.id, style: "--tc:" + c.color }, [binIcon(c), el("span", { text: c.label })]);
      b.addEventListener("click", function () { teach(c.id); });
      return b;
    }));
    var map = S("svg", { class: "sort-map", viewBox: "0 0 320 250", role: "img", "aria-label": "Feature map: shine across, height up. Coloured regions show which bin the model would choose; marks are the examples it has seen." });
    var accEl = el("p", { class: "sort-acc", "aria-live": "polite" });
    var missEl = el("p", { class: "sort-miss" });
    var countEl = el("p", { class: "sort-count" });
    stage.appendChild(el("div", { class: "sort" }, [
      el("div", { class: "sort-top" }, [
        el("div", { class: "sort-item" }, [art, el("div", { class: "si-text" }, [el("p", { class: "game-k", text: "Next on the belt" }), nameEl, guessEl, lastEl])]),
        bins
      ]),
      el("div", { class: "sort-body" }, [
        el("div", { class: "sort-map-wrap" }, [map]),
        el("div", { class: "sort-side" }, [
          countEl, accEl, missEl,
          el("div", { class: "sort-btns" }, [
            el("button", { type: "button", class: "btn btn-sm", text: "Auto-teach 10", onclick: function () { for (var i = 0; i < 10; i++) { var it = randomItem(); data.push({ x: it.x, y: it.y, label: it.cls, type: it.type }); } refresh(); } }),
            el("button", { type: "button", class: "btn btn-sm", text: "Biased examples", onclick: biased }),
            el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Reset", onclick: function () { data = []; lastEl.textContent = ""; refresh(); } })
          ])
        ])
      ])
    ]));

    function binIcon(c) {
      var s = S("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "bin-ico" });
      s.appendChild(S("path", { d: "M5 8h14l-1.2 12H6.2z" }));
      s.appendChild(S("path", { d: "M4 5h16v3H4z" }));
      if (c.id === "paper") s.appendChild(S("path", { d: "M9 12h6M9 15h4" }));
      else if (c.id === "bottle") s.appendChild(S("path", { d: "M12 11v1.5M10.5 13h3v4h-3z" }));
      else s.appendChild(S("path", { d: "M10 12l4 4M14 12l-4 4" }));
      return s;
    }
    function teach(label) {
      var right = item.cls === label, t = typeById[item.type];
      data.push({ x: item.x, y: item.y, label: label, type: item.type });
      var g = guess;
      lastEl.textContent = (g ? (g.label === label ? "✓ It guessed " + clsById[g.label].label + " too. " : "✗ It guessed " + clsById[g.label].label + ". ") : "") +
        (right ? "" : "Careful: a " + t.name.toLowerCase() + " usually goes in " + clsById[item.cls].label + ". The model learns whatever you teach it.");
      item = randomItem();
      refresh();
    }
    function biased() {
      data = [];
      var r = mulberry(7);
      for (var i = 0; i < 5; i++) {
        [typeById.news, typeById.clear, typeById.banana].forEach(function (t) { var it = make(t, r); data.push({ x: it.x, y: it.y, label: it.cls, type: it.type }); });
      }
      lastEl.textContent = "Trained only on newspapers, clear bottles and banana peels. Watch the test results.";
      refresh();
    }
    function refresh() {
      guess = ready() ? knn(item.x, item.y) : null;
      art.textContent = "";
      art.appendChild(itemArt(item.type));
      nameEl.textContent = typeById[item.type].name;
      guessEl.textContent = guess ? "The model thinks: " + clsById[guess.label].label + " (" + Math.round(guess.conf * 100) + "% sure)" : data.length ? "Teach it at least two different bins first." : "It hasn't seen any examples yet. Which bin?";
      var n = { paper: 0, bottle: 0, other: 0 };
      data.forEach(function (d) { n[d.label]++; });
      countEl.textContent = "Examples: " + data.length + " (" + CLASSES.map(function (c) { return n[c.id] + " " + c.label.toLowerCase(); }).join(", ") + ")";
      if (ready()) {
        var ok = 0, miss = {};
        TEST.forEach(function (t) { var p = knn(t.x, t.y); if (p && p.label === t.cls) ok++; else miss[t.type] = (miss[t.type] || 0) + 1; });
        accEl.innerHTML = "On 30 new items it gets <strong>" + Math.round(ok / TEST.length * 100) + "%</strong> right.";
        var worst = Object.keys(miss).sort(function (a, b) { return miss[b] - miss[a]; }).slice(0, 3);
        missEl.textContent = worst.length ? "Misfiles most: " + worst.map(function (k) { return typeById[k].name.toLowerCase() + " (" + miss[k] + ")"; }).join(", ") : "No mistakes on the test items.";
      } else {
        accEl.textContent = "Accuracy appears once it has examples for two bins.";
        missEl.textContent = "";
      }
      drawMap();
    }
    function drawMap() {
      map.textContent = "";
      var X0 = 40, X1 = 310, Y0 = 12, Y1 = 212, i, j;
      function px(v) { return X0 + v * (X1 - X0); }
      function py(v) { return Y1 - v * (Y1 - Y0); }
      if (ready()) {
        var NX = 36, NY = 26, cw = (X1 - X0) / NX, ch = (Y1 - Y0) / NY;
        for (i = 0; i < NX; i++) for (j = 0; j < NY; j++) {
          var p = knn((i + 0.5) / NX, 1 - (j + 0.5) / NY);
          map.appendChild(S("rect", { x: (X0 + i * cw).toFixed(2), y: (Y0 + j * ch).toFixed(2), width: (cw + 0.4).toFixed(2), height: (ch + 0.4).toFixed(2), fill: clsById[p.label].color, opacity: (0.08 + 0.16 * p.conf).toFixed(3) }));
        }
      } else {
        map.appendChild(S("text", { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2, "text-anchor": "middle", class: "empty-t" }, "Teach it a few items to see its map"));
      }
      map.appendChild(S("rect", { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, class: "frame" }));
      map.appendChild(S("text", { x: (X0 + X1) / 2, y: 240, "text-anchor": "middle", class: "axis-t" }, "Shine: matte → glossy"));
      var yl = S("text", { x: 14, y: (Y0 + Y1) / 2, "text-anchor": "middle", class: "axis-t", transform: "rotate(-90 14 " + (Y0 + Y1) / 2 + ")" }, "Shape: flat → tall");
      map.appendChild(yl);
      data.forEach(function (d) { map.appendChild(mark(px(d.x), py(d.y), clsById[d.label], 4.2)); });
      /* the item on the belt */
      var cx = px(item.x), cy = py(item.y);
      map.appendChild(S("line", { x1: cx, x2: cx, y1: cy + 9, y2: Y1, class: "cross" }));
      map.appendChild(S("line", { x1: X0, x2: cx - 9, y1: cy, y2: cy, class: "cross" }));
      map.appendChild(S("circle", { cx: cx, cy: cy, r: 8, class: "cur" }));
      map.appendChild(S("text", { x: cx + (cx > X1 - 70 ? -12 : 12), y: cy - 10, "text-anchor": cx > X1 - 70 ? "end" : "start", class: "cur-t" }, "this one"));
    }
    function mark(x, y, c, r) {
      var attrs = { fill: c.color, class: "pt" };
      if (c.shape === "circle") return S("circle", Object.assign({ cx: x, cy: y, r: r }, attrs));
      if (c.shape === "square") return S("rect", Object.assign({ x: x - r * 0.9, y: y - r * 0.9, width: r * 1.8, height: r * 1.8 }, attrs));
      return S("path", Object.assign({ d: "M" + x + " " + (y - r * 1.1) + "L" + (x + r * 1.05) + " " + (y + r * 0.8) + "L" + (x - r * 1.05) + " " + (y + r * 0.8) + "Z" }, attrs));
    }
    /* simple drawings of each kind of rubbish (64 × 64) */
    function itemArt(id) {
      var s = S("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" });
      function P(d, cls) { s.appendChild(S("path", { d: d, class: cls })); }
      function R(x, y, w, h, rx, cls) { s.appendChild(S("rect", { x: x, y: y, width: w, height: h, rx: rx, class: cls })); }
      switch (id) {
        case "news": R(12, 18, 40, 30, 2, "ia-paper"); P("M17 25h14M17 30h30M17 35h30M17 40h22", "ia-ink"); R(35, 22, 12, 8, 1, "ia-ink-f"); break;
        case "bag": P("M18 22h28l3 30H15z", "ia-kraft"); P("M24 22v-4a8 8 0 0 1 16 0v4", "ia-ink"); P("M15 52h34", "ia-ink"); break;
        case "box": P("M12 26l20-8 20 8v22l-20 8-20-8z", "ia-kraft"); P("M12 26l20 8 20-8M32 34v22", "ia-ink"); P("M22 22l20 8", "ia-tape"); break;
        case "mag": R(16, 12, 32, 42, 2, "ia-gloss"); R(20, 16, 24, 16, 1, "ia-cover"); P("M20 38h24M20 43h16", "ia-ink"); P("M40 14l6 6", "ia-shine"); break;
        case "clear": P("M28 10h8v6l4 6v28a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V22l4-6z", "ia-clear"); R(27, 6, 10, 5, 1.5, "ia-cap"); P("M28 30h8", "ia-ink"); P("M30 24v20", "ia-shine"); break;
        case "green": P("M28 10h8v6l4 6v28a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V22l4-6z", "ia-green"); R(27, 6, 10, 5, 1.5, "ia-cap"); P("M30 24v20", "ia-shine"); break;
        case "squash": P("M14 34l10-6 14 2 10-4 4 6-6 6-14 2-12-1z", "ia-clear"); R(48, 26, 7, 6, 1.5, "ia-cap"); P("M22 32l6 3M34 31l2 4", "ia-ink"); break;
        case "small": P("M29 20h6v4l3 4v20a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V28l3-4z", "ia-clear"); R(28, 16, 8, 5, 1.5, "ia-cap"); P("M30 30v14", "ia-shine"); break;
        case "can": R(22, 16, 20, 36, 4, "ia-can"); P("M22 22h20M22 46h20", "ia-ink"); P("M27 30h10", "ia-shine"); break;
        case "banana": P("M14 42c10 6 26 4 34-12 1-2 3-2 3 0-4 18-24 26-38 16z", "ia-banana"); P("M48 30l3-6", "ia-ink"); break;
        case "crisps": P("M14 20l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3v26l-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z", "ia-crisps"); P("M22 30h20M22 35h14", "ia-ink-l"); break;
        case "apple": P("M26 16c-6 0-8 6-4 10-3 6-3 14 0 20-4 4-2 10 4 10h12c6 0 8-6 4-10 3-6 3-14 0-20 4-4 2-10-4-10z", "ia-apple"); P("M32 16v-6", "ia-ink"); break;
        case "battery": R(20, 18, 24, 34, 3, "ia-battery"); R(28, 13, 8, 5, 1, "ia-ink-f"); P("M28 30h8M32 26v8M28 44h8", "ia-ink-l"); break;
      }
      return s;
    }
    refresh();
    return {};
  };

  /* ---------- start ---------- */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      inView = en[0].isIntersecting;
      if (!current) return;
      var a = api[current];
      if (a) { if (inView && a.show) a.show(); else if (!inView && a.hide) a.hide(); }
    }, { threshold: 0.15 }).observe(arcade);
  } else inView = true;
  function fromHash() { var m = /^#game-(guess|ttt|maze|robot|sort)$/.exec(location.hash); return m && m[1]; }
  openGame(fromHash() || "guess", false);
  /* a shared #game-… link: after the browser's own jump to the panel, show the whole arcade with its tabs */
  if (fromHash()) window.addEventListener("load", function () { setTimeout(function () { arcade.scrollIntoView({ block: "start" }); }, 60); });
  window.addEventListener("hashchange", function () { var g = fromHash(); if (g) openGame(g, true); });
})();
