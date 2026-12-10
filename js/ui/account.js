(function () {
  "use strict";
  var A = window.App, F = A.F, esc = A.esc, store = A.store;
  var list = document.getElementById("acc-list");

  function emptyLine() {
    return '<ol class="line line--h" aria-hidden="true"><li><span class="stop"><span class="stop__dot"></span></span></li><li><span class="stop"><span class="stop__dot"></span></span></li><li><span class="stop"><span class="stop__dot"></span></span></li></ol>';
  }

  function ticket(b) {
    var stops = A.routeStops(b);
    var canCancel = b.status === "pending";
    var wa = "السلام عليكم أستاذ عبدالله، بخصوص طلب الجولة رقم " + b.ref + " يوم " + F.day(b.at) + ".";
    return '<article class="ticket tk tk--status">' +
      '<div class="ticket__main">' +
      '<h2 class="ticket__title">' + esc(A.routeName(b)) + "</h2>" +
      '<p class="tk__when"><span class="num">' + esc(F.clock(b.at)) + "</span> " + esc(F.ampm(b.at)) + " · " + esc(F.day(b.at)) + "</p>" +
      '<p class="tk__meta"><span>طلب رقم <bdi class="num">' + esc(b.ref) + "</bdi></span><span>" + esc(F.hijri(b.at)) + "</span><span><strong>" + esc(A.people(b.people)) + "</strong></span><span>" + esc(A.langLabel(b.language)) + "</span></p>" +
      '<div class="tk__line">' + A.routeLine(stops) + "</div>" +
      (b.reason && (b.status === "rejected" || b.status === "cancelled") ? '<p class="tk__reason">' + esc(b.reason) + "</p>" : "") +
      '<div class="tk__acts">' +
      (canCancel ? '<button class="btn btn--danger btn--sm" type="button" data-cancel="' + b.id + '">ألغِ الطلب</button>' : "") +
      '<a class="btn btn--wa btn--sm" href="' + A.waLink(wa) + '" target="_blank" rel="noopener">كلّم المرشد</a>' +
      "</div></div>" +
      '<div class="ticket__stub">' + A.stamp(b.status) +
      (b.status === "confirmed" ? '<p class="muted">لو تبي تلغي بعد التأكيد، كلّم المرشد.</p>' : "") +
      (b.status === "pending" ? '<p class="muted">المرشد يراجع طلبك.</p>' : "") +
      "</div></article>";
  }

  function render() {
    var u = store.currentUser();
    var h = document.getElementById("acc-who");
    if (!u) {
      h.textContent = "ادخل برقم جوالك تشوف تذاكرك.";
      document.getElementById("logout").hidden = true;
      list.innerHTML = '<div class="empty">' + emptyLine() + '<h2>ما دخلت للحين</h2><p>تذاكرك مربوطة برقم جوالك.</p><a class="btn" href="' + A.rel + 'login/?next=account/">ادخل بالجوال</a></div>';
      return;
    }
    document.getElementById("logout").hidden = false;
    if (u.role === "guide") {
      h.textContent = "أنت داخل كمرشد.";
      list.innerHTML = '<div class="empty"><h2>تذاكر الزوار في لوحتك</h2><a class="btn" href="' + A.rel + 'guide/">افتح لوحة المرشد</a></div>';
      return;
    }
    h.innerHTML = "أهلًا " + esc(u.nameAr) + ' · <bdi class="num">' + esc(Phone.formatLocal(u.phone)) + "</bdi>";
    var bs = store.bookingsFor(u.phone);
    if (!bs.length) {
      list.innerHTML = '<div class="empty">' + emptyLine() + '<h2>ما عندك تذاكر للحين</h2><p>اختر جولة جاهزة أو ركّب رحلتك من المعالم.</p><a class="btn btn--ticket" href="' + A.rel + 'book/">احجز جولتك</a></div>';
      return;
    }
    list.innerHTML = bs.map(ticket).join("");
  }

  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cancel]"); if (!b) return;
    if (!confirm("أكيد تبي تلغي الطلب؟")) return;
    try { store.cancelByVisitor(b.getAttribute("data-cancel"), store.getSession()); A.toast("ألغينا الطلب"); }
    catch (er) { A.toast("ما نقدر نلغيه، يمكن المرشد أكده. كلّمه واتساب"); }
    render();
  });
  document.getElementById("logout").addEventListener("click", function () { store.logout(); A.toast("طلعت من حسابك"); render(); });

  render();
  window.addEventListener("store:remote", render);
  window.addEventListener("store:change", render);
})();
