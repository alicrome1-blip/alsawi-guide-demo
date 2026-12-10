/* Guide dashboard: requests, slots, tours. Demo gate: only the guide's number gets in. */
(function () {
  "use strict";
  var A = window.App, F = A.F, esc = A.esc, store = A.store;
  var filter = "pending";

  function isGuide() { var u = store.currentUser(); return u && u.role === "guide"; }

  function gate() {
    var g = document.getElementById("g-gate");
    var panels = document.querySelectorAll(".g-panel, .g-tabs");
    if (isGuide()) { g.hidden = true; panels.forEach(function (p) { p.style.display = ""; }); return true; }
    panels.forEach(function (p) { p.style.display = "none"; });
    g.hidden = false;
    g.innerHTML = '<div class="empty"><h2>اللوحة للمرشد بس</h2><p>المرشد يدخل برقم جواله المسجل. في النسخة التجريبية تقدر تدخل كمرشد بضغطة.</p><div class="tk__acts"><button class="btn" type="button" id="g-enter">ادخل كمرشد</button><a class="btn btn--quiet" href="' + A.rel + 'login/?next=guide/">ادخل برقم الجوال</a></div></div>';
    document.getElementById("g-enter").addEventListener("click", function () { store.setSession(A.site.guide.phone); render(); });
    document.getElementById("g-counts").innerHTML = "";
    return false;
  }

  /* ---------- tabs ---------- */
  var tabs = document.querySelectorAll('[role="tab"]');
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var i = Array.prototype.indexOf.call(tabs, t);
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        var dir = e.key === "ArrowLeft" ? 1 : -1; /* RTL */
        var n = tabs[(i + dir + tabs.length) % tabs.length]; n.focus(); select(n);
      }
    });
  });
  function select(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false");
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
  }

  /* ---------- counts ---------- */
  function counts() {
    var bs = store.bookings();
    var n = function (s) { return bs.filter(function (b) { return b.status === s; }).length; };
    document.getElementById("g-counts").innerHTML =
      '<div><b>' + n("pending") + "</b><span>طلب جديد</span></div>" +
      '<div><b>' + n("confirmed") + "</b><span>جولة مؤكدة</span></div>" +
      '<div><b>' + store.openSlots().length + "</b><span>موعد متاح</span></div>";
  }

  /* ---------- requests ---------- */
  var FILTERS = [["pending", "الجديدة"], ["confirmed", "المؤكدة"], ["done", "المنتهية والملغاة"], ["all", "الكل"]];
  function renderFilter() {
    document.getElementById("g-filter").innerHTML = FILTERS.map(function (f) {
      return '<button class="chip" type="button" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + "</button>";
    }).join("");
  }
  document.getElementById("g-filter").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b) return; filter = b.getAttribute("data-f"); renderFilter(); renderList();
  });

  function req(b) {
    var u = store.findUser(b.phone) || { nameAr: "زائر", nameEn: "", phone: b.phone };
    var sameSlot = store.bookings().filter(function (o) { return o.slotId === b.slotId && o.status === "pending" && o.id !== b.id; }).length;
    var wa = "https://wa.me/" + b.phone.replace("+", "") + "?text=" + encodeURIComponent("السلام عليكم " + u.nameAr.split(" ")[0] + "، معك عبدالله الصاوي بخصوص طلب الجولة رقم " + b.ref + ".");
    var acts = "";
    if (b.status === "pending") acts = '<button class="btn btn--sm" type="button" data-act="confirm" data-id="' + b.id + '">أكّد الطلب</button><button class="btn btn--danger btn--sm" type="button" data-act="reject" data-id="' + b.id + '">اعتذر</button>';
    if (b.status === "confirmed") acts = '<button class="btn btn--sm" type="button" data-act="complete" data-id="' + b.id + '">انتهت الجولة</button><button class="btn btn--danger btn--sm" type="button" data-act="cancel" data-id="' + b.id + '">ألغِ</button>';
    return '<article class="ticket tk tk--status" id="r-' + b.id + '">' +
      '<div class="ticket__main">' +
      '<h2 class="ticket__title">' + esc(u.nameAr) + (u.demo ? ' <span class="tag">زائر تجريبي</span>' : "") + (u.nameEn ? ' <span class="muted" lang="en" dir="ltr" style="font-family:var(--text);font-size:1.1rem">' + esc(u.nameEn) + "</span>" : "") + "</h2>" +
      '<p class="tk__when"><span class="num">' + esc(F.clock(b.at)) + "</span> " + esc(F.ampm(b.at)) + " · " + esc(F.day(b.at)) + "</p>" +
      '<p class="tk__meta"><span>طلب <bdi class="num">' + esc(b.ref) + "</bdi> · " + esc(A.routeName(b)) + "</span><span><strong>" + esc(A.people(b.people)) + "</strong></span><span>" + esc(A.langLabel(b.language)) + '</span><span><bdi class="num">' + esc(Phone.formatLocal(b.phone)) + "</bdi></span></p>" +
      '<div class="tk__line">' + A.routeLine(A.routeStops(b)) + "</div>" +
      (b.notes ? '<p><span class="tag">ملاحظة</span> ' + esc(b.notes) + "</p>" : "") +
      (sameSlot && b.status === "pending" ? '<p class="tk__reason">فيه ' + A.plural(sameSlot, "طلب ثاني", "طلبين ثانيين", "طلبات ثانية", "طلبًا ثانيًا") + " على نفس الموعد. لو أكدت هذا، ينرفض الباقي تلقائيًا.</p>" : "") +
      (b.reason && b.status !== "pending" && b.status !== "confirmed" ? '<p class="tk__reason">' + esc(b.reason) + "</p>" : "") +
      '<div class="tk__acts">' + acts + '<a class="btn btn--wa btn--sm" href="' + wa + '" target="_blank" rel="noopener">واتساب الزائر</a></div>' +
      "</div>" +
      '<div class="ticket__stub">' + A.stamp(b.status) + "</div></article>";
  }

  function renderList() {
    var bs = store.bookings().slice().sort(function (a, b) { return Store.slotTime(a.at) - Store.slotTime(b.at); });
    bs = bs.filter(function (b) {
      if (filter === "all") return true;
      if (filter === "done") return b.status === "completed" || b.status === "cancelled" || b.status === "rejected";
      return b.status === filter;
    });
    var el = document.getElementById("g-list");
    el.innerHTML = bs.length ? bs.map(req).join("") : '<div class="empty"><h2>ما فيه طلبات هنا</h2><p class="muted">الطلبات الجديدة تطلع هنا أول ما يرسلها الزائر.</p></div>';
  }

  document.getElementById("g-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var id = b.getAttribute("data-id"), act = b.getAttribute("data-act");
    try {
      if (act === "confirm") {
        var before = store.bookings().filter(function (o) { return o.status === "rejected"; }).length;
        store.confirm(id);
        var after = store.bookings().filter(function (o) { return o.status === "rejected"; }).length;
        A.toast("أكدت الطلب" + (after > before ? "، واعتذرنا عن " + A.plural(after - before, "طلب ثاني", "طلبين", "طلبات", "طلبًا") + " على نفس الموعد" : ""));
      } else if (act === "reject") {
        if (!confirm("تعتذر عن هالطلب؟")) return;
        store.reject(id, "المرشد اعتذر عن هالموعد"); A.toast("اعتذرت عن الطلب");
      } else if (act === "complete") { store.complete(id); A.toast("سجلنا إن الجولة انتهت"); }
      else if (act === "cancel") {
        if (!confirm("تلغي جولة مؤكدة؟ الزائر بيشوف إنها انلغت.")) return;
        store.cancelByGuide(id, "ألغاها المرشد"); A.toast("انلغت الجولة، والموعد رجع متاح");
      }
    } catch (er) { A.toast("ما تغيرت الحالة، حدّث الصفحة"); }
    renderAll();
    if (act === "confirm") {
      var card = document.getElementById("r-" + id);
      if (card) { var s = card.querySelector(".stamp"); if (s) s.classList.add("is-new"); }
    }
  });

  /* ---------- slots ---------- */
  function renderSlots() {
    var el = document.getElementById("g-slots");
    var now = Date.now();
    var slots = store.slots().filter(function (s) { return Store.slotTime(s.at) > now; });
    if (!slots.length) { el.innerHTML = '<div class="board__empty"><p>ما فيه مواعيد. أضف أول موعد من فوق.</p></div>'; return; }
    var bs = store.bookings();
    el.innerHTML = slots.map(function (s) {
      var conf = bs.filter(function (b) { return b.slotId === s.id && b.status === "confirmed"; })[0];
      var pend = bs.filter(function (b) { return b.slotId === s.id && b.status === "pending"; }).length;
      var state = conf ? "محجوز · " + esc((store.findUser(conf.phone) || {}).nameAr || "") : pend ? A.plural(pend, "طلب ينتظر", "طلبين ينتظرون", "طلبات تنتظر", "طلبًا ينتظر") : "متاح";
      return '<div class="board__row"><p class="board__time num">' + esc(F.clock(s.at)) + "</p>" +
        '<div><p class="board__date">' + esc(F.day(s.at)) + " · " + esc(F.ampm(s.at)) + '</p><p class="board__hijri">' + state + "</p></div>" +
        (conf || pend ? "<span></span>" : '<button class="btn btn--quiet btn--sm" type="button" data-rm="' + s.id + '">احذف</button>') + "</div>";
    }).join("");
  }
  document.getElementById("g-slots").addEventListener("click", function (e) {
    var b = e.target.closest("[data-rm]"); if (!b) return;
    try { store.removeSlot(b.getAttribute("data-rm")); A.toast("حذفنا الموعد"); } catch (er) { A.toast("الموعد محجوز، ما ينحذف"); }
    renderAll();
  });
  (function () {
    var d = document.getElementById("g-date"), t = document.getElementById("g-time");
    var tm = new Date(Date.now() + 3 * 3600000 + 86400000);
    d.min = tm.toISOString().slice(0, 10);
    d.value = d.min; t.value = "08:00";
    document.getElementById("g-addslot").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = document.getElementById("g-slot-err"); err.textContent = "";
      if (!d.value || !t.value) { err.textContent = "اختر اليوم والوقت"; return; }
      var at = d.value + "T" + t.value.slice(0, 5);
      if (Store.slotTime(at) <= Date.now()) { err.textContent = "الموعد لازم يكون في المستقبل"; return; }
      try { store.addSlot(at); A.toast("أضفنا الموعد"); renderAll(); }
      catch (er) { err.textContent = er.message === "duplicate" ? "هالموعد موجود من قبل" : "ما انضاف، جرّب مرة ثانية"; }
    });
  })();

  /* ---------- tours ---------- */
  function renderTours() {
    document.getElementById("g-tours").innerHTML = A.tours().map(function (t) {
      return '<form class="g-tour" data-id="' + t.id + '">' +
        '<div class="fld"><label for="tn-' + t.id + '">اسم الباقة</label><input class="inp" id="tn-' + t.id + '" name="nameAr" value="' + esc(t.nameAr) + '" maxlength="40" required></div>' +
        '<div class="fld"><label for="tl-' + t.id + '">وصف قصير</label><input class="inp" id="tl-' + t.id + '" name="lineAr" value="' + esc(t.lineAr) + '" maxlength="90"></div>' +
        '<div class="fld"><label for="th-' + t.id + '">المدة بالساعات</label><input class="inp inp--ltr num" id="th-' + t.id + '" name="hours" type="number" min="1" max="12" value="' + t.hours + '"></div>' +
        '<button class="btn btn--sm" type="submit">احفظ</button></form>';
    }).join("");
  }
  document.getElementById("g-tours").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, name = f.nameAr.value.trim(), hours = Number(f.hours.value);
    if (!name) { A.toast("اسم الباقة مطلوب"); return; }
    if (!(hours >= 1 && hours <= 12)) { A.toast("المدة بين ساعة و 12 ساعة"); return; }
    A.saveTourEdit(f.getAttribute("data-id"), { nameAr: name, lineAr: f.lineAr.value.trim(), hours: hours });
    A.toast("حفظنا الباقة");
  });

  function renderAll() {
    if (!gate()) return;
    var u = store.currentUser();
    document.getElementById("g-who").textContent = "أهلًا " + u.nameAr + ". الطلبات والمواعيد والباقات.";
    counts(); renderFilter(); renderList(); renderSlots(); renderTours();
  }
  function render() { renderAll(); }
  render();
  window.addEventListener("store:remote", render);
})();
