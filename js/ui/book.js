/* Booking: one continuous ticket that fills step by step. */
(function () {
  "use strict";
  var A = window.App, F = A.F, esc = A.esc, store = A.store;
  var params = new URLSearchParams(location.search);

  var st = Object.assign({ mode: null, tourId: null, slotId: null, people: 2, language: "ar", notes: "" }, store.getDraft() || {});
  if (params.get("tour")) { st.mode = "tour"; st.tourId = params.get("tour"); }
  if (params.get("custom")) { st.mode = "custom"; st.tourId = null; }
  if (params.get("stop")) {
    var s = params.get("stop");
    if (A.bySlug[s] && store.getRoute().indexOf(s) < 0) store.toggleStop(s);
    st.mode = "custom"; st.tourId = null;
  }
  if (params.get("slot")) st.slotId = params.get("slot");
  if (st.slotId && !store.openSlots().some(function (x) { return x.id === st.slotId; })) st.slotId = null;
  if (st.mode === "tour" && !A.tourById(st.tourId)) { st.mode = null; st.tourId = null; }

  function save() { store.saveDraft(st); }
  function stops() { return st.mode === "tour" ? (A.tourById(st.tourId) || { stops: [] }).stops : store.getRoute(); }

  /* ---------- route ---------- */
  function renderRoutes() {
    var r = store.getRoute();
    var openPick = document.querySelector(".bt-pick") ? document.querySelector(".bt-pick").open : false;
    var html = A.tours().map(function (t) {
      var on = st.mode === "tour" && st.tourId === t.id;
      return '<button type="button" data-tour="' + t.id + '" aria-pressed="' + on + '"><span>' + esc(t.nameAr) + "</span><small>" + esc(Tickets.hours(t.hours)) + " تقريبًا</small></button>";
    }).join("");
    html += '<button type="button" data-tour="__custom" aria-pressed="' + (st.mode === "custom") + '"><span>رحلتي</span><small>' + (r.length ? A.plural(r.length, "معلم واحد", "معلمين", "معالم", "معلمًا") : "اختر معالمك") + "</small></button>";
    document.getElementById("bt-routes").innerHTML = html;
    var lineEl = document.getElementById("bt-route-line");
    if (st.mode === "custom") {
      lineEl.innerHTML = (r.length ? A.routeLine(r) : '<p class="muted">رحلتك فاضية. اختر المعالم اللي تبيها:</p>') +
        '<details class="bt-pick"' + (r.length ? "" : " open") + '><summary>' + (r.length ? "أضف أو شيل معالم" : "كل المعالم") + '</summary><div class="chips">' + window.LANDMARKS.map(function (l) {
          var on = r.indexOf(l.slug) >= 0;
          return '<button class="addstop" type="button" data-stop="' + l.slug + '" aria-pressed="' + on + '"><span class="addstop__dot" aria-hidden="true"></span><span class="addstop__t keep">' + esc(l.name.ar) + "</span></button>";
        }).join("") + "</div></details>";
    } else if (st.mode) {
      lineEl.innerHTML = A.routeLine(stops());
    } else lineEl.innerHTML = "";
    if (openPick && document.querySelector(".bt-pick")) document.querySelector(".bt-pick").open = true;
  }
  document.getElementById("bt-routes").addEventListener("click", function (e) {
    var b = e.target.closest("[data-tour]"); if (!b) return;
    var id = b.getAttribute("data-tour");
    if (id === "__custom") { st.mode = "custom"; st.tourId = null; } else { st.mode = "tour"; st.tourId = id; }
    document.getElementById("err-route").textContent = "";
    save(); renderRoutes(); renderSummary();
  });

  /* ---------- slots ---------- */
  function renderSlots() {
    var el = document.getElementById("bt-slots");
    var slots = store.openSlots();
    if (!slots.length) {
      el.innerHTML = '<p>ما فيه مواعيد متاحة الحين. <a href="' + A.waLink("السلام عليكم، أبي أحجز جولة") + '" target="_blank" rel="noopener" style="color:var(--brass-light)">كلّم المرشد واتساب</a> ويرتب معك.</p>';
      return;
    }
    var days = {}, order = [];
    slots.forEach(function (s) { var k = F.dayKey(s.at); if (!days[k]) { days[k] = []; order.push(k); } days[k].push(s); });
    var selDay = st.slotId && store.getSlot(st.slotId) ? F.dayKey(store.getSlot(st.slotId).at) : null;
    var limit = showAll ? order.length : Math.max(4, selDay ? order.indexOf(selDay) + 1 : 0);
    el.innerHTML = order.slice(0, limit).map(function (k) {
      var first = days[k][0];
      return '<div class="day"><div class="day__head"><p class="day-head">' + esc(F.day(first.at)) + '</p><p class="day__hijri">' + esc(F.hijri(first.at)) + "</p></div>" +
        '<div class="slot-grid">' + days[k].map(function (s) {
          return '<button type="button" class="slot-pick" data-slot="' + s.id + '" aria-pressed="' + (st.slotId === s.id) + '"><span class="slot-pick__time num">' + esc(F.clock(s.at)) + "</span><span>" + esc(F.ampm(s.at)) + "</span></button>";
        }).join("") + "</div></div>";
    }).join("") + (limit < order.length ? '<button type="button" class="btn btn--quiet btn--sm bt-more" id="bt-more">اعرض كل المواعيد</button>' : "");
  }
  var showAll = false;
  document.getElementById("bt-slots").addEventListener("click", function (e) {
    if (e.target.closest("#bt-more")) { showAll = true; renderSlots(); }
  });
  document.getElementById("bt-slots").addEventListener("click", function (e) {
    var b = e.target.closest("[data-slot]"); if (!b) return;
    st.slotId = b.getAttribute("data-slot");
    document.getElementById("err-slot").textContent = "";
    document.querySelectorAll("#bt-slots .slot-pick").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    save(); renderSummary();
  });

  /* ---------- people / language / notes ---------- */
  var ppl = document.getElementById("ppl");
  function setPeople(n) { st.people = Math.max(1, Math.min(50, n)); ppl.textContent = st.people; save(); renderSummary(); }
  document.getElementById("ppl-minus").addEventListener("click", function () { setPeople(st.people - 1); });
  document.getElementById("ppl-plus").addEventListener("click", function () { setPeople(st.people + 1); });
  ppl.textContent = st.people;
  var langEl = document.getElementById("bt-lang");
  function renderLang() {
    langEl.innerHTML = A.site.tourLanguages.map(function (l) { return '<button type="button" data-lang="' + l.id + '" aria-pressed="' + (st.language === l.id) + '"' + (l.id === "en" ? ' lang="en"' : "") + ">" + esc(l.label) + "</button>"; }).join("");
  }
  langEl.addEventListener("click", function (e) { var b = e.target.closest("[data-lang]"); if (!b) return; st.language = b.getAttribute("data-lang"); renderLang(); save(); renderSummary(); });
  var notes = document.getElementById("bt-notes");
  notes.value = st.notes || "";
  notes.addEventListener("input", function () { st.notes = notes.value; save(); });

  /* ---------- who ---------- */
  function renderWho() {
    var el = document.getElementById("bt-who-body");
    var u = store.currentUser();
    if (u && u.role === "guide") {
      el.innerHTML = '<p>أنت داخل كمرشد. للتجربة كزائر <button class="linkish" type="button" id="bt-out">اطلع وادخل برقم ثاني</button>.</p>';
      document.getElementById("bt-out").addEventListener("click", function () { store.logout(); renderWho(); renderSummary(); });
      return;
    }
    if (u) {
      el.innerHTML = '<p class="ok-note">باسم ' + esc(u.nameAr) + ' · <bdi class="num">' + esc(Phone.formatLocal(u.phone)) + '</bdi></p><button class="linkish" type="button" id="bt-out">مو أنت؟ ادخل برقم ثاني</button>';
      document.getElementById("bt-out").addEventListener("click", function () { store.logout(); renderWho(); renderSummary(); });
      return;
    }
    el.innerHTML = "";
    AuthFlow.mount(el, { compact: true, onDone: function () { renderWho(); renderSummary(); } });
  }

  /* ---------- summary stub ---------- */
  function renderSummary() {
    var t = st.mode === "tour" ? A.tourById(st.tourId) : null;
    var r = stops();
    var slot = st.slotId ? store.getSlot(st.slotId) : null;
    var u = store.currentUser();
    var row = function (k, v) { return "<div><dt>" + k + "</dt><dd" + (v ? "" : ' class="is-empty"') + ">" + (v || "لم يُحدد") + "</dd></div>"; };
    document.getElementById("bt-sum").innerHTML =
      row("الرحلة", st.mode === "tour" && t ? esc(t.nameAr) : st.mode === "custom" && r.length ? "رحلتي · " + A.plural(r.length, "معلم واحد", "معلمين", "معالم", "معلمًا") : "") +
      row("الموعد", slot ? esc(F.day(slot.at)) + '<br><span class="num">' + esc(F.clock(slot.at)) + "</span> " + esc(F.ampm(slot.at)) : "") +
      row("التفاصيل", esc(A.people(st.people)) + " · " + esc(A.langLabel(st.language))) +
      row("باسم", u && u.role !== "guide" ? esc(u.nameAr) : "");
    document.getElementById("bt-route").classList.toggle("is-done", !!(st.mode && r.length));
    document.getElementById("bt-slot").classList.toggle("is-done", !!slot);
    document.getElementById("bt-people").classList.toggle("is-done", true);
    document.getElementById("bt-who").classList.toggle("is-done", !!(u && u.role !== "guide"));
  }

  /* ---------- submit ---------- */
  document.getElementById("bticket").addEventListener("submit", function (e) {
    e.preventDefault();
    var errS = document.getElementById("err-submit");
    errS.textContent = "";
    var bad = null;
    if (!st.mode || !stops().length) { document.getElementById("err-route").textContent = "اختر جولة أو معلم واحد على الأقل"; bad = bad || "bt-route"; }
    if (!st.slotId) { document.getElementById("err-slot").textContent = "اختر موعد من المواعيد المتاحة"; bad = bad || "bt-slot"; }
    var u = store.currentUser();
    if (!u || u.role === "guide") { errS.textContent = "ادخل برقم جوالك أول"; bad = bad || "bt-who"; }
    if (bad) { document.getElementById(bad).scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    var b;
    try {
      b = store.createBooking({ phone: u.phone, slotId: st.slotId, tourId: st.mode === "tour" ? st.tourId : null, stops: st.mode === "custom" ? store.getRoute() : [], people: st.people, language: st.language, notes: st.notes });
    } catch (er) {
      var msg = { slot_taken: "هالموعد انحجز قبل شوي، اختر موعد ثاني", no_slot: "الموعد ما عاد متاح، اختر موعد ثاني", no_route: "اختر جولة أو معلم", people: "عدد الأشخاص بين 1 و 50", no_user: "ادخل برقم جوالك أول" }[er.message] || "صار خطأ، جرّب مرة ثانية";
      errS.textContent = msg;
      if (er.message === "slot_taken" || er.message === "no_slot") { st.slotId = null; save(); renderSlots(); renderSummary(); }
      return;
    }
    store.clearDraft();
    document.getElementById("bt-stamp").innerHTML = A.stamp("pending", true);
    var sub = document.getElementById("bt-submit");
    sub.disabled = true; sub.textContent = "انرسل الطلب";
    document.querySelectorAll("#bticket button, #bticket textarea, #bticket input").forEach(function (x) { if (x !== sub) x.disabled = true; });
    var slot = store.getSlot(b.slotId);
    var wa = "السلام عليكم أستاذ عبدالله، أرسلت طلب جولة رقم " + b.ref + " يوم " + F.day(slot.at) + " الساعة " + F.time(slot.at) + ".";
    var done = document.getElementById("bt-done");
    done.hidden = false;
    done.innerHTML = '<div class="empty"><h2>وصل طلبك للمرشد</h2><p>رقم الطلب <bdi class="num">' + esc(b.ref) + '</bdi>. أول ما يأكده تتغير حالته في صفحة تذاكري.</p><p class="muted">في النسخة الحقيقية توصلك رسالة على جوالك لما يتأكد.</p><div class="tk__acts"><a class="btn" href="' + A.rel + 'account/">تابع طلبك</a><a class="btn btn--wa" href="' + A.waLink(wa) + '" target="_blank" rel="noopener">بلّغ المرشد واتساب</a></div></div>';
    done.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  function all() { renderRoutes(); renderSlots(); renderLang(); renderWho(); renderSummary(); }
  all();
  window.addEventListener("store:change", function () { renderRoutes(); renderSummary(); });
  window.addEventListener("store:remote", function () { renderSlots(); renderSummary(); });
})();
