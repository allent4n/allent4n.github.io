/* News on the main page, from `news` in data.js. The newest six show first. */
(function () {
  "use strict";
  var ZT = window.ZT, SITE = window.SITE;
  var list = document.getElementById("newsList"), more = document.getElementById("newsMore");
  if (!ZT || !SITE || !list) return;
  var el = ZT.el, items = SITE.news || [], open = false, LIMIT = 6;

  function fmt(d) {
    var parts = d.split("-");
    if (parts.length < 2) return d;
    return new Date(+parts[0], +parts[1] - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  }
  function render() {
    list.textContent = "";
    items.slice(0, open ? items.length : LIMIT).forEach(function (n, i) {
      list.appendChild(el("li", { class: i < 2 ? "is-new" : null }, [
        el("time", { datetime: n.date, text: fmt(n.date) }),
        el("p", null, [n.text, n.pub ? el("a", { class: "nlink", href: ZT.pubHref(n.pub), text: "See paper →" }) : null])
      ]));
    });
    if (!more) return;
    more.hidden = items.length <= LIMIT;
    more.textContent = open ? "Show fewer" : "Show all news (" + items.length + ")";
    more.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (more) more.addEventListener("click", function () { open = !open; render(); });
  render();
})();
