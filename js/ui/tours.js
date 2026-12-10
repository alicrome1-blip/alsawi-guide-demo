(function () {
  "use strict";
  var A = window.App, esc = A.esc;

  var firstT = true;
  function tickets() {
    document.getElementById("tours-tickets").innerHTML = A.tours().map(Tickets.tourTicket).join("");
    if (!firstT) document.querySelectorAll("#tours-tickets .rv").forEach(function (x) { x.classList.add("is-in"); });
    else A.reveal(document.getElementById("tours-tickets"));
    firstT = false;
  }

  var UP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  var DOWN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function myRoute() {
    var r = A.store.getRoute();
    var ol = document.getElementById("myroute-line");
    var empty = document.getElementById("myroute-empty");
    var bookBtn = document.getElementById("myroute-book");
    empty.hidden = r.length > 0;
    bookBtn.setAttribute("aria-disabled", r.length ? "false" : "true");
    ol.innerHTML = r.map(function (slug, i) {
      var l = A.bySlug[slug];
      return '<li><span class="stop is-lit"><span class="stop__dot"></span><span class="stop__name">' + esc(l.name.ar) + "</span></span>" +
        '<span class="stop__rm" style="display:flex;gap:.35rem">' +
        '<button class="mv" type="button" data-mv="' + i + '" data-dir="-1" aria-label="قدّم ' + esc(l.name.ar) + '"' + (i === 0 ? " disabled" : "") + ">" + UP + "</button>" +
        '<button class="mv" type="button" data-mv="' + i + '" data-dir="1" aria-label="أخّر ' + esc(l.name.ar) + '"' + (i === r.length - 1 ? " disabled" : "") + ">" + DOWN + "</button>" +
        '<button class="mv" type="button" data-rm="' + slug + '" aria-label="شيل ' + esc(l.name.ar) + '">' + X + "</button></span></li>";
    }).join("");
    ol.style.display = r.length ? "" : "none";
  }

  document.getElementById("myroute-line").addEventListener("click", function (e) {
    var mv = e.target.closest("[data-mv]"), rm = e.target.closest("[data-rm]");
    var r = A.store.getRoute();
    if (mv) {
      var i = Number(mv.getAttribute("data-mv")), j = i + Number(mv.getAttribute("data-dir"));
      if (j < 0 || j >= r.length) return;
      var t = r[i]; r[i] = r[j]; r[j] = t;
      A.store.setRoute(r);
    } else if (rm) A.store.toggleStop(rm.getAttribute("data-rm"));
  });
  document.getElementById("myroute-book").addEventListener("click", function (e) {
    if (this.getAttribute("aria-disabled") === "true") { e.preventDefault(); A.toast("اختر معلم واحد على الأقل"); }
  });
  document.getElementById("myroute-clear").addEventListener("click", function () {
    if (!A.store.getRoute().length) return;
    A.store.clearRoute(); A.toast("مسحنا رحلتك");
  });

  tickets();
  myRoute();
  window.addEventListener("store:change", myRoute);
  window.addEventListener("store:remote", function () { tickets(); myRoute(); });
})();
