(function () {
  "use strict";
  var A = window.App, F = A.F, esc = A.esc;

  /* ---------- next departure in hero ---------- */
  function hero() {
    var s = A.store.openSlots()[0];
    if (!s) return;
    document.getElementById("next-time").textContent = F.clock(s.at);
    document.getElementById("next-date").textContent = F.day(s.at) + " · " + F.ampm(s.at);
    document.getElementById("next-hijri").textContent = F.hijri(s.at);
    document.querySelector(".hero__next").href = A.rel + "book/?slot=" + encodeURIComponent(s.id);
  }

  /* ---------- tour cards ---------- */
  var first = true;
  function tickets() {
    var el = document.getElementById("home-tickets");
    el.innerHTML = A.tours().map(Tickets.tourTicket).join("");
    if (!first) el.querySelectorAll(".rv").forEach(function (x) { x.classList.add("is-in"); });
    else A.reveal(el);
    first = false;
  }

  /* ---------- next slots ---------- */
  function board() {
    var el = document.getElementById("home-board");
    var slots = A.store.openSlots().slice(0, 6);
    if (!slots.length) {
      el.innerHTML = '<div class="board__empty"><p>ما فيه مواعيد متاحة الحين. كلّم المرشد ويرتب معك موعد.</p><a class="btn btn--wa" href="' + A.waLink("السلام عليكم، أبي أحجز جولة في المدينة") + '" target="_blank" rel="noopener">كلّمه واتساب</a></div>';
      return;
    }
    el.innerHTML = slots.map(function (s) {
      return '<div class="board__row">' +
        '<p class="board__date">' + esc(F.day(s.at)) + "</p>" +
        '<p class="board__time num">' + esc(F.clock(s.at)) + ' <small style="font-size:1rem;font-family:var(--text);font-weight:500;color:var(--on-night-2)">' + esc(F.ampm(s.at)) + "</small></p>" +
        '<p class="board__hijri">' + esc(F.hijri(s.at)) + "</p>" +
        '<a class="btn btn--sm btn--gold" href="' + A.rel + "book/?slot=" + encodeURIComponent(s.id) + '">احجز هالموعد</a>' +
        "</div>";
    }).join("");
  }

  function all() { hero(); tickets(); board(); }
  all();
  window.addEventListener("store:change", tickets);
  window.addEventListener("store:remote", all);
})();
