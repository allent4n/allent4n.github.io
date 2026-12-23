/* Small shared behaviours: "show all news" and scroll reveal. */
(function () {
  "use strict";
  function moreLabel() { return "Show all news (" + document.querySelectorAll(".news-item").length + ")"; }
  function setCount() { var b = document.querySelector("[data-news-more]"); if (b) b.textContent = moreLabel(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setCount); else setCount();
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-news-more]");
    if (!b) return;
    var open = b.getAttribute("aria-expanded") !== "true", all = document.querySelectorAll(".news-item.is-extra");
    all.forEach(function (n) { n.hidden = !open; });
    b.setAttribute("aria-expanded", open ? "true" : "false");
    b.textContent = open ? "Show fewer" : moreLabel();
  });
  /* [data-reveal] elements get .is-in when they enter the view */
  var r = document.querySelectorAll("[data-reveal]");
  if (!r.length) return;
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { r.forEach(function (n) { n.classList.add("is-in"); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("is-in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  r.forEach(function (n) { io.observe(n); });
})();
