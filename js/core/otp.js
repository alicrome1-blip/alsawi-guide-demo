/* OTP providers. The site only talks to the OtpProvider interface:
     send(phoneE164)          -> Promise<{ ok, retryAfterSec, reason?, demoCode? }>
     verify(phoneE164, code)  -> Promise<{ ok, reason?, attemptsLeft? }>
   DemoOtpProvider keeps codes in storage and returns the code so the demo bar can show it.
   A real provider (WhatsApp / SMS via Supabase Send SMS Hook) replaces it in production.
   UMD -> window.Otp */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Otp = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var RULES = { length: 6, ttlMs: 5 * 60000, maxAttempts: 5, resendMs: 60000, perHour: 5 };

  function randomCode() {
    var n;
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      var a = new Uint32Array(1);
      crypto.getRandomValues(a);
      n = a[0] % 1000000;
    } else n = Math.floor(Math.random() * 1000000);
    return String(n).padStart(6, "0");
  }

  function DemoOtpProvider(opts) {
    opts = opts || {};
    this.storage = opts.storage;
    this.clock = opts.clock || { now: function () { return Date.now(); } };
    this.codeFn = opts.codeFn || randomCode;
    this.key = opts.key || "alsawi.otp";
  }
  DemoOtpProvider.prototype._load = function () {
    try { return JSON.parse(this.storage.getItem(this.key)) || {}; } catch (e) { return {}; }
  };
  DemoOtpProvider.prototype._save = function (db) {
    this.storage.setItem(this.key, JSON.stringify(db));
  };
  DemoOtpProvider.prototype.send = function (phone) {
    var now = this.clock.now();
    var db = this._load();
    var rec = db[phone] || { sends: [] };
    rec.sends = (rec.sends || []).filter(function (t) { return now - t < 3600000; });
    if (rec.lastSent && now - rec.lastSent < RULES.resendMs) {
      return Promise.resolve({ ok: false, reason: "too_soon", retryAfterSec: Math.ceil((RULES.resendMs - (now - rec.lastSent)) / 1000) });
    }
    if (rec.sends.length >= RULES.perHour) {
      var wait = 3600000 - (now - rec.sends[0]);
      return Promise.resolve({ ok: false, reason: "hourly_limit", retryAfterSec: Math.ceil(wait / 1000) });
    }
    var code = this.codeFn();
    rec.code = code;
    rec.expires = now + RULES.ttlMs;
    rec.attempts = 0;
    rec.lastSent = now;
    rec.sends.push(now);
    db[phone] = rec;
    this._save(db);
    return Promise.resolve({ ok: true, retryAfterSec: RULES.resendMs / 1000, demoCode: code });
  };
  DemoOtpProvider.prototype.verify = function (phone, code) {
    var now = this.clock.now();
    var db = this._load();
    var rec = db[phone];
    if (!rec || !rec.code) return Promise.resolve({ ok: false, reason: "no_code" });
    if (now > rec.expires) {
      rec.code = null; db[phone] = rec; this._save(db);
      return Promise.resolve({ ok: false, reason: "expired" });
    }
    if (String(code).trim() === rec.code) {
      rec.code = null; db[phone] = rec; this._save(db);
      return Promise.resolve({ ok: true });
    }
    rec.attempts += 1;
    var left = RULES.maxAttempts - rec.attempts;
    if (left <= 0) {
      rec.code = null; db[phone] = rec; this._save(db);
      return Promise.resolve({ ok: false, reason: "too_many", attemptsLeft: 0 });
    }
    db[phone] = rec; this._save(db);
    return Promise.resolve({ ok: false, reason: "wrong", attemptsLeft: left });
  };

  var MESSAGES = {
    too_soon: "انتظر شوي قبل ما تطلب رمز جديد",
    hourly_limit: "طلبت رموز كثيرة هالساعة، جرّب بعد شوي",
    no_code: "اطلب رمز جديد",
    expired: "انتهت صلاحية الرمز، اطلب رمز جديد",
    wrong: "الرمز غير صحيح",
    too_many: "تجاوزت عدد المحاولات، اطلب رمز جديد"
  };

  return { DemoOtpProvider: DemoOtpProvider, RULES: RULES, MESSAGES: MESSAGES };
});
