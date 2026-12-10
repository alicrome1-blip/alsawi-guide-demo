/* Shared UI: store/otp singletons, demo seeding, demo bar, header, my-route pill, toasts, reveals. */
(function () {
  "use strict";
  var SITE = window.SITE;
  var REL = window.REL || "";

  /* storage that never throws (private mode, disabled storage) */
  var storage = (function () {
    try {
      var k = "__t";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      var m = {};
      return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
    }
  })();

  var store = new Store.LocalStore({ storage: storage, guidePhone: SITE.guide.phone });
  var otp = new Otp.DemoOtpProvider({ storage: storage });
  var bySlug = {};
  window.LANDMARKS.forEach(function (l) { bySlug[l.slug] = l; });

  /* ---------- dates (Madinah time, Western digits) ---------- */
  var TZ = "Asia/Riyadh";
  function d(at) { return new Date(Store.slotTime(at)); }
  function fmt(at, opts) { return new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", Object.assign({ timeZone: TZ }, opts)).format(d(at)); }
  var F = {
    time: function (at) { return fmt(at, { hour: "numeric", minute: "2-digit", hour12: true }).replace("ص", "ص").replace("م", "م"); },
    clock: function (at) { return fmt(at, { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?[صم]$/, ""); },
    ampm: function (at) { var h = Number(at.slice(11, 13)); return h < 12 ? "صباحًا" : (h < 16 ? "ظهرًا" : "مساءً"); },
    day: function (at) { return fmt(at, { weekday: "long", day: "numeric", month: "long" }); },
    weekday: function (at) { return fmt(at, { weekday: "long" }); },
    dateShort: function (at) { return fmt(at, { day: "numeric", month: "long" }); },
    hijri: function (at) {
      try { return new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-islamic-umalqura", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(d(at)); } catch (e) { return ""; }
    },
    dayKey: function (at) { return at.slice(0, 10); }
  };

  /* ---------- tours with guide edits ---------- */
  function tours() {
    var edits = {};
    try { edits = JSON.parse(storage.getItem("alsawi.tourEdits")) || {}; } catch (e) {}
    return window.TOURS.map(function (t) { return Object.assign({}, t, edits[t.id] || {}); });
  }
  function saveTourEdit(id, patch) {
    var edits = {};
    try { edits = JSON.parse(storage.getItem("alsawi.tourEdits")) || {}; } catch (e) {}
    edits[id] = Object.assign(edits[id] || {}, patch);
    storage.setItem("alsawi.tourEdits", JSON.stringify(edits));
  }
  function tourById(id) { return tours().filter(function (t) { return t.id === id; })[0] || null; }

  var STATUS = {
    pending: { label: "بانتظار التأكيد", cls: "stamp--pending" },
    confirmed: { label: "مؤكدة", cls: "stamp--confirmed" },
    rejected: { label: "معتذر عنها", cls: "stamp--rejected" },
    cancelled: { label: "ملغاة", cls: "stamp--cancelled" },
    completed: { label: "انتهت الجولة", cls: "stamp--completed" }
  };

  /* ---------- demo seed ---------- */
  function pad(n) { return String(n).padStart(2, "0"); }
  function riyadhDate(offsetDays) {
    var t = Date.now() + 3 * 3600000 + offsetDays * 86400000;
    var x = new Date(t);
    return x.getUTCFullYear() + "-" + pad(x.getUTCMonth() + 1) + "-" + pad(x.getUTCDate());
  }
  function seed() {
    if (store.isSeeded()) return;
    for (var i = 1; i <= 14; i++) {
      var day = riyadhDate(i);
      ["08:00", "16:30"].forEach(function (t) { try { store.addSlot(day + "T" + t); } catch (e) {} });
    }
    var demoUsers = [
      { phone: "+966500000101", nameAr: "سارة الحربي", nameEn: "Sara Alharbi", demo: true },
      { phone: "+966500000102", nameAr: "يوسف إبراهيم", nameEn: "Yusuf Ibrahim", demo: true },
      { phone: "+966500000103", nameAr: "مريم أحمد", nameEn: "Maryam Ahmed", demo: true }
    ];
    demoUsers.forEach(function (u) { try { store.registerUser(u); } catch (e) {} });
    var open = store.openSlots();
    if (open.length > 6) {
      try {
        store.createBooking({ phone: demoUsers[0].phone, slotId: open[2].id, tourId: "historic-mosques", stops: [], people: 4, language: "ar", notes: "معنا والدتي، نحتاج مشي خفيف." });
        store.createBooking({ phone: demoUsers[1].phone, slotId: open[2].id, tourId: null, stops: ["uhud", "rumat", "seven"], people: 2, language: "en", notes: "" });
        var c = store.createBooking({ phone: demoUsers[2].phone, slotId: open[5].id, tourId: "old-taybah", stops: [], people: 3, language: "ar", notes: "" });
        store.confirm(c.id);
      } catch (e) {}
    }
    store.markSeeded();
  }
  seed();

  /* ---------- toast ---------- */
  var toastEl = document.getElementById("toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2800);
  }

  /* ---------- demo bar ---------- */
  function showDemoCode() {
    var code = null;
    try { code = sessionStorage.getItem("alsawi.lastcode"); } catch (e) {}
    var wrap = document.getElementById("demo-code");
    if (!wrap) return;
    if (code) { document.getElementById("demo-code-val").textContent = code; wrap.hidden = false; }
    else wrap.hidden = true;
  }
  function setDemoCode(code) {
    try { if (code) sessionStorage.setItem("alsawi.lastcode", code); else sessionStorage.removeItem("alsawi.lastcode"); } catch (e) {}
    showDemoCode();
  }
  function syncDemoButtons() {
    var u = store.currentUser();
    var g = document.querySelector('[data-demo="guide"]');
    if (g) g.setAttribute("aria-pressed", u && u.role === "guide" ? "true" : "false");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-demo]");
    if (!b) return;
    var act = b.getAttribute("data-demo");
    if (act === "guide") { store.setSession(SITE.guide.phone); location.href = REL + "guide/"; }
    else if (act === "visitor") { store.logout(); location.href = REL + "login/?next=" + encodeURIComponent("book/"); }
    else if (act === "reset") {
      if (!confirm("نرجع البيانات التجريبية من البداية؟")) return;
      store.resetAll();
      try { storage.removeItem("alsawi.tourEdits"); sessionStorage.removeItem("alsawi.lastcode"); } catch (er) {}
      seed();
      location.reload();
    }
  });

  /* ---------- header account ---------- */
  function syncHeader() {
    var u = store.currentUser();
    var a = document.getElementById("head-account"), l = document.getElementById("head-account-label");
    if (!a || !l) return;
    if (u && u.role === "guide") { l.textContent = "لوحة المرشد"; a.href = REL + "guide/"; }
    else if (u) { l.textContent = "تذاكري"; a.href = REL + "account/"; }
    else { l.textContent = "دخول"; a.href = REL + "login/"; }
  }

  /* ---------- my route ---------- */
  function syncRoute() {
    var r = store.getRoute();
    var fab = document.getElementById("myroute-fab");
    if (fab) { fab.setAttribute("data-count", String(r.length)); document.getElementById("myroute-n").textContent = r.length; }
    document.querySelectorAll("[data-stop]").forEach(function (b) {
      var on = r.indexOf(b.getAttribute("data-stop")) >= 0;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var t = b.querySelector(".addstop__t");
      if (t && !b.classList.contains("pick") && !t.classList.contains("keep")) t.textContent = on ? "في رحلتي" : "أضف لرحلتي";
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-stop]");
    if (!b) return;
    var slug = b.getAttribute("data-stop");
    var r = store.toggleStop(slug);
    var on = r.indexOf(slug) >= 0;
    toast(on ? "انضافت " + bySlug[slug].name.ar + " لرحلتك" : "شلنا " + bySlug[slug].name.ar + " من رحلتك");
  });

  /* ---------- reveals ---------- */
  function reveals(scope) {
    var els = (scope || document).querySelectorAll(".rv:not(.is-in)");
    if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- lazy map iframes ---------- */
  function lazyMaps() {
    var frames = document.querySelectorAll("[data-map-src]");
    if (!frames.length) return;
    function load(f) {
      if (f.querySelector("iframe")) return;
      var i = document.createElement("iframe");
      i.src = f.getAttribute("data-map-src");
      i.title = f.getAttribute("data-title") || "خريطة";
      i.loading = "lazy";
      i.referrerPolicy = "no-referrer";
      f.innerHTML = "";
      f.appendChild(i);
    }
    if (!("IntersectionObserver" in window)) { frames.forEach(load); return; }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { load(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "600px 0px" });
    frames.forEach(function (f) { io.observe(f); });
  }

  /* ---------- helpers for pages ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function waLink(text) { return SITE.links.whatsapp + "?text=" + encodeURIComponent(text); }
  function routeLine(slugs, opts) {
    opts = opts || {};
    return '<ol class="line line--h" aria-label="' + esc(opts.label || "معالم الرحلة") + '">' + slugs.map(function (s) {
      var l = bySlug[s];
      if (!l) return "";
      return '<li><span class="stop is-lit"><span class="stop__dot"></span><span class="stop__name">' + esc(l.short || l.name.ar) + "</span></span></li>";
    }).join("") + "</ol>";
  }
  function routeName(b) {
    if (b.tourId) { var t = tourById(b.tourId); return t ? t.nameAr : "جولة"; }
    return "رحلة مخصصة";
  }
  function routeStops(b) {
    if (b.tourId) { var t = tourById(b.tourId); return t ? t.stops : []; }
    return b.stops || [];
  }
  function stamp(status, isNew) {
    var s = STATUS[status];
    return '<span class="stamp ' + s.cls + (isNew ? " is-new" : "") + '">' + s.label + "</span>";
  }
  function plural(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + " " + few;
    return n + " " + many;
  }
  function people(n) { return plural(n, "شخص واحد", "شخصين", "أشخاص", "شخصًا"); }
  function langLabel(id) {
    var x = SITE.tourLanguages.filter(function (l) { return l.id === id; })[0];
    return x ? x.label : id;
  }

  window.App = {
    store: store, otp: otp, storage: storage, site: SITE, rel: REL, bySlug: bySlug,
    F: F, tours: tours, tourById: tourById, saveTourEdit: saveTourEdit, STATUS: STATUS,
    toast: toast, setDemoCode: setDemoCode, esc: esc, waLink: waLink, routeLine: routeLine,
    routeName: routeName, routeStops: routeStops, stamp: stamp, people: people, langLabel: langLabel, reveal: reveals,
    plural: plural, sync: function () { syncHeader(); syncRoute(); syncDemoButtons(); }
  };

  window.addEventListener("store:change", function () { syncHeader(); syncRoute(); syncDemoButtons(); });
  window.addEventListener("storage", function (e) {
    if (e.key && e.key.indexOf("alsawi.") === 0) window.dispatchEvent(new CustomEvent("store:remote"));
    syncHeader(); syncRoute();
  });

  /* bottom bar tucks away while reading downwards, returns on the way up */
  (function () {
    var bar = document.querySelector(".tabbar");
    if (!bar) return;
    /* starts tucked so nothing covers the first screen; comes back when the reader scrolls up or reaches the end */
    var last = window.scrollY, ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, dy = y - last;
        var nearEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
        if (dy < -6 && y > 200) bar.classList.remove("is-tucked");
        else if (dy > 6 && !nearEnd) bar.classList.add("is-tucked");
        if (nearEnd) bar.classList.remove("is-tucked");
        last = y; ticking = false;
      });
    }, { passive: true });
  })();

  syncHeader();
  syncRoute();
  syncDemoButtons();
  showDemoCode();
  reveals();
  lazyMaps();
})();
