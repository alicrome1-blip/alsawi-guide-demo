/* Data layer. The UI talks only to this interface; LocalStore backs it with localStorage for the demo.
   A SupabaseStore with the same method names replaces it in production.
   UMD -> window.Store */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Store = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var TRANSITIONS = {
    pending: ["confirmed", "rejected", "cancelled"],
    confirmed: ["completed", "cancelled"],
    rejected: [],
    cancelled: [],
    completed: []
  };

  function uid(prefix) {
    return prefix + "_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }
  /* "2026-12-12T08:00" is local Madinah time (UTC+3, no DST). */
  function slotTime(at) {
    return Date.parse(at + ":00+03:00");
  }

  function LocalStore(opts) {
    opts = opts || {};
    this.storage = opts.storage;
    this.clock = opts.clock || { now: function () { return Date.now(); } };
    this.guidePhone = opts.guidePhone;
    this.prefix = opts.prefix || "alsawi.";
  }
  var P = LocalStore.prototype;

  P._get = function (k, fallback) {
    try {
      var v = this.storage.getItem(this.prefix + k);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  };
  P._set = function (k, v) { this.storage.setItem(this.prefix + k, JSON.stringify(v)); };
  P._emit = function () {
    if (typeof window !== "undefined" && window.dispatchEvent) {
      try { window.dispatchEvent(new CustomEvent("store:change")); } catch (e) {}
    }
  };

  /* users */
  P.findUser = function (phone) {
    return this._get("users", {})[phone] || null;
  };
  P.registerUser = function (u) {
    var users = this._get("users", {});
    if (users[u.phone]) throw new Error("exists");
    users[u.phone] = { phone: u.phone, nameAr: u.nameAr, nameEn: u.nameEn, role: this.roleOf(u.phone), demo: !!u.demo, createdAt: this.clock.now() };
    this._set("users", users);
    this._emit();
    return users[u.phone];
  };
  P.roleOf = function (phone) {
    return phone === this.guidePhone ? "guide" : "visitor";
  };

  /* session */
  P.setSession = function (phone) { this._set("session", phone); this._emit(); };
  P.getSession = function () { return this._get("session", null); };
  P.logout = function () { this.storage.removeItem(this.prefix + "session"); this._emit(); };
  P.currentUser = function () {
    var p = this.getSession();
    if (!p) return null;
    return this.findUser(p) || (p === this.guidePhone ? { phone: p, nameAr: "عبدالله الصاوي", nameEn: "Abdullah Alsawi", role: "guide" } : null);
  };

  /* slots */
  P.slots = function () { return this._get("slots", []); };
  P.addSlot = function (at) {
    var slots = this.slots();
    if (slots.some(function (s) { return s.at === at; })) throw new Error("duplicate");
    var s = { id: uid("s"), at: at };
    slots.push(s);
    slots.sort(function (a, b) { return slotTime(a.at) - slotTime(b.at); });
    this._set("slots", slots);
    this._emit();
    return s;
  };
  P.removeSlot = function (id) {
    if (this._slotTaken(id)) throw new Error("slot_taken");
    var slots = this.slots().filter(function (s) { return s.id !== id; });
    this._set("slots", slots);
    this._emit();
    return true;
  };
  P._slotTaken = function (id) {
    return this.bookings().some(function (b) { return b.slotId === id && b.status === "confirmed"; });
  };
  P.getSlot = function (id) {
    return this.slots().filter(function (s) { return s.id === id; })[0] || null;
  };
  P.openSlots = function () {
    var now = this.clock.now(), self = this;
    return this.slots().filter(function (s) { return slotTime(s.at) > now && !self._slotTaken(s.id); });
  };

  /* bookings */
  P.bookings = function () { return this._get("bookings", []); };
  P._saveBookings = function (list) { this._set("bookings", list); this._emit(); };
  P.getBooking = function (id) {
    return this.bookings().filter(function (b) { return b.id === id; })[0] || null;
  };
  P.bookingsFor = function (phone) {
    return this.bookings().filter(function (b) { return b.phone === phone; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
  };
  P.createBooking = function (d) {
    if (!this.findUser(d.phone)) throw new Error("no_user");
    if (!d.tourId && !(d.stops && d.stops.length)) throw new Error("no_route");
    var people = Number(d.people);
    if (!(people >= 1 && people <= 50)) throw new Error("people");
    var slot = this.getSlot(d.slotId);
    if (!slot) throw new Error("no_slot");
    if (this._slotTaken(slot.id)) throw new Error("slot_taken");
    var b = {
      id: uid("b"), ref: "AS-" + String(this.bookings().length + 101), phone: d.phone, slotId: slot.id, at: slot.at,
      tourId: d.tourId || null, stops: (d.stops || []).slice(), people: people, language: d.language || "ar",
      notes: (d.notes || "").slice(0, 500), status: "pending", reason: null, createdAt: this.clock.now(), history: [{ status: "pending", t: this.clock.now() }]
    };
    var list = this.bookings();
    list.push(b);
    this._saveBookings(list);
    return b;
  };
  P._move = function (id, to, reason) {
    var list = this.bookings(), b = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) b = list[i];
    if (!b) throw new Error("no_booking");
    if (TRANSITIONS[b.status].indexOf(to) < 0) throw new Error("bad_transition");
    b.status = to;
    b.reason = reason || null;
    b.history.push({ status: to, t: this.clock.now(), reason: reason || null });
    return { list: list, b: b };
  };
  P.confirm = function (id) {
    var r = this._move(id, "confirmed");
    var now = this.clock.now();
    r.list.forEach(function (o) {
      if (o.id !== id && o.slotId === r.b.slotId && o.status === "pending") {
        o.status = "rejected";
        o.reason = "الموعد انحجز";
        o.history.push({ status: "rejected", t: now, reason: o.reason });
      }
    });
    this._saveBookings(r.list);
    return r.b;
  };
  P.reject = function (id, reason) { var r = this._move(id, "rejected", reason || "غير متاح"); this._saveBookings(r.list); return r.b; };
  P.complete = function (id) { var r = this._move(id, "completed"); this._saveBookings(r.list); return r.b; };
  P.cancelByGuide = function (id, reason) { var r = this._move(id, "cancelled", reason || "ألغاه المرشد"); this._saveBookings(r.list); return r.b; };
  P.cancelByVisitor = function (id, phone) {
    var b = this.getBooking(id);
    if (!b) throw new Error("no_booking");
    if (b.phone !== phone) throw new Error("not_owner");
    if (b.status !== "pending") throw new Error("not_pending");
    var r = this._move(id, "cancelled", "ألغاه الزائر");
    this._saveBookings(r.list);
    return r.b;
  };

  /* my route (stops chosen by the visitor) */
  P.getRoute = function () { return this._get("route", []); };
  P.toggleStop = function (slug) {
    var r = this.getRoute(), i = r.indexOf(slug);
    if (i >= 0) r.splice(i, 1); else r.push(slug);
    this._set("route", r);
    this._emit();
    return r;
  };
  P.clearRoute = function () { this._set("route", []); this._emit(); };
  P.setRoute = function (r) { this._set("route", (r || []).slice()); this._emit(); return this.getRoute(); };

  /* booking draft (survives the login detour) */
  P.saveDraft = function (d) { this._set("draft", d); };
  P.getDraft = function () { return this._get("draft", null); };
  P.clearDraft = function () { this.storage.removeItem(this.prefix + "draft"); };

  /* demo seeding */
  P.isSeeded = function () { return !!this._get("seeded", false); };
  P.markSeeded = function () { this._set("seeded", true); };
  P.resetAll = function () {
    var self = this;
    ["users", "session", "slots", "bookings", "route", "draft", "seeded"].forEach(function (k) { self.storage.removeItem(self.prefix + k); });
    this.storage.removeItem("alsawi.otp");
    this._emit();
  };

  return { LocalStore: LocalStore, TRANSITIONS: TRANSITIONS, slotTime: slotTime };
});
