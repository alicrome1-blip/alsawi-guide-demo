/* Phone + OTP sign-in/sign-up flow, reusable inline (booking) and standalone (login page).
   AuthFlow.mount(container, { onDone(user), compact }) */
(function () {
  "use strict";
  var A = window.App;
  var esc = A.esc;

  function mount(root, opts) {
    opts = opts || {};
    var state = { step: "phone", phone: null, timer: null, left: 0 };
    /* Inside the booking ticket (itself a <form>) a nested <form> is dropped by the parser, so use a div there. */
    var TAG = root.closest("form") ? "div" : "form";
    function open() { return "<" + TAG + ' class="form af-form"' + (TAG === "form" ? " novalidate" : "") + ">"; }
    function close() { return "</" + TAG + ">"; }
    function fixButtons() { if (TAG === "div") root.querySelectorAll('button[type="submit"]').forEach(function (b) { b.type = "button"; }); }
    function onSubmit(fn) {
      fixButtons();
      var f = root.querySelector(".af-form");
      if (TAG === "form") { f.addEventListener("submit", function (e) { e.preventDefault(); fn(e); }); return; }
      var btn = f.querySelector("[data-submit]");
      if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); fn(e); });
      f.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); fn(e); } });
    }

    function render() {
      clearInterval(state.timer);
      if (state.step === "phone") renderPhone();
      else if (state.step === "code") renderCode();
      else if (state.step === "names") renderNames();
    }

    function renderPhone() {
      root.innerHTML =
        (opts.compact ? '<p class="muted">عشان نرسل لك تأكيد الحجز، ادخل برقم جوالك.</p>' : '<h2>رقم جوالك</h2>') +
        open() +
        '<div class="fld"><label for="af-phone">رقم الجوال</label>' +
        '<input class="inp inp--ltr num" id="af-phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="05XXXXXXXX" dir="ltr" aria-describedby="af-phone-err af-phone-hint">' +
        '<span class="hint" id="af-phone-hint">رقم جوال سعودي يبدأ بـ 05</span>' +
        '<span class="err" id="af-phone-err" role="alert"></span></div>' +
        '<div class="auth-row"><button class="btn" type="submit" data-submit id="af-send">أرسل الرمز</button></div>' +
        close();
      var inp = root.querySelector("#af-phone"), err = root.querySelector("#af-phone-err");
      if (state.phone) inp.value = Phone.formatLocal(state.phone);
      inp.addEventListener("input", function () { inp.setAttribute("aria-invalid", "false"); err.textContent = ""; });
      inp.addEventListener("blur", function () {
        if (!inp.value.trim()) return;
        var r = Phone.normalizeSaudiMobile(inp.value);
        if (!r.ok) { inp.setAttribute("aria-invalid", "true"); err.textContent = r.error; }
        else inp.value = Phone.formatLocal(r.e164);
      });
      onSubmit(function () {
        var r = Phone.normalizeSaudiMobile(inp.value);
        if (!r.ok) { inp.setAttribute("aria-invalid", "true"); err.textContent = r.error; inp.focus(); return; }
        var btn = root.querySelector("#af-send");
        btn.disabled = true; btn.textContent = "جاري الإرسال…";
        A.otp.send(r.e164).then(function (res) {
          if (!res.ok) {
            btn.disabled = false; btn.textContent = "أرسل الرمز";
            err.textContent = Otp.MESSAGES[res.reason] + (res.retryAfterSec ? " (" + res.retryAfterSec + " ثانية)" : "");
            if (res.reason === "too_soon") { state.phone = r.e164; state.step = "code"; state.left = res.retryAfterSec; render(); }
            return;
          }
          A.setDemoCode(res.demoCode);
          state.phone = r.e164; state.step = "code"; state.left = res.retryAfterSec;
          render();
        });
      });
      if (!opts.compact) inp.focus();
    }

    function renderCode() {
      root.innerHTML =
        (opts.compact ? "" : "<h2>رمز التحقق</h2>") +
        '<p class="auth-sent">أرسلنا رمز من 6 أرقام إلى <bdi class="num">' + esc(Phone.formatLocal(state.phone)) + "</bdi>. " +
        '<button class="linkish" type="button" id="af-change">غيّر الرقم</button></p>' +
        '<p class="muted">في النسخة التجريبية، الرمز يطلع في الشريط الذهبي فوق.</p>' +
        open() +
        '<div class="fld"><label for="af-code">الرمز</label>' +
        '<input class="inp inp--code num" id="af-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" dir="ltr" aria-describedby="af-code-err">' +
        '<span class="err" id="af-code-err" role="alert"></span></div>' +
        '<div class="auth-row"><button class="btn" type="submit" data-submit id="af-verify">تأكيد</button>' +
        '<button class="btn btn--quiet btn--sm" type="button" id="af-resend" disabled></button></div>' +
        close();
      var inp = root.querySelector("#af-code"), err = root.querySelector("#af-code-err"), resend = root.querySelector("#af-resend");
      root.querySelector("#af-change").addEventListener("click", function () { state.step = "phone"; render(); });
      function tick() {
        if (state.left > 0) { resend.disabled = true; resend.textContent = "إعادة الإرسال بعد " + state.left + " ث"; state.left--; }
        else { resend.disabled = false; resend.textContent = "أرسل رمز جديد"; clearInterval(state.timer); }
      }
      tick();
      state.timer = setInterval(tick, 1000);
      resend.addEventListener("click", function () {
        A.otp.send(state.phone).then(function (res) {
          if (!res.ok) { err.textContent = Otp.MESSAGES[res.reason]; return; }
          A.setDemoCode(res.demoCode);
          A.toast("أرسلنا رمز جديد");
          state.left = res.retryAfterSec; tick(); clearInterval(state.timer); state.timer = setInterval(tick, 1000);
          inp.value = ""; inp.focus();
        });
      });
      inp.addEventListener("input", function () {
        inp.value = Phone.toWesternDigits(inp.value).replace(/\D/g, "").slice(0, 6);
        err.textContent = ""; inp.setAttribute("aria-invalid", "false");
        if (inp.value.length === 6) submit();
      });
      onSubmit(function () { submit(); });
      var busy = false;
      function submit() {
        if (busy) return;
        if (inp.value.length !== 6) { err.textContent = "الرمز 6 أرقام"; inp.setAttribute("aria-invalid", "true"); return; }
        busy = true;
        A.otp.verify(state.phone, inp.value).then(function (res) {
          busy = false;
          if (!res.ok) {
            inp.setAttribute("aria-invalid", "true");
            err.textContent = Otp.MESSAGES[res.reason] + (res.reason === "wrong" ? "، باقي لك " + A.plural(res.attemptsLeft, "محاولة وحدة", "محاولتين", "محاولات", "محاولة") : "");
            inp.select();
            return;
          }
          A.setDemoCode(null);
          clearInterval(state.timer);
          var u = A.store.findUser(state.phone);
          if (u || A.store.roleOf(state.phone) === "guide") { A.store.setSession(state.phone); done(); }
          else { state.step = "names"; render(); }
        });
      }
      inp.focus();
    }

    function renderNames() {
      root.innerHTML =
        (opts.compact ? "" : "<h2>حساب جديد</h2>") +
        '<p class="ok-note">تم التحقق من رقمك <bdi class="num">' + esc(Phone.formatLocal(state.phone)) + "</bdi>.</p>" +
        '<p class="muted">بقى اسمك، عشان المرشد يعرف مين يستقبل.</p>' +
        open() +
        '<div class="fld"><label for="af-ar">الاسم بالعربي</label><input class="inp" id="af-ar" autocomplete="name" placeholder="مثلًا: سارة الحربي" aria-describedby="af-ar-err"><span class="err" id="af-ar-err" role="alert"></span></div>' +
        '<div class="fld"><label for="af-en">الاسم بالإنجليزي</label><input class="inp inp--ltr" id="af-en" dir="ltr" lang="en" autocomplete="name" placeholder="Sara Alharbi" aria-describedby="af-en-err"><span class="err" id="af-en-err" role="alert"></span></div>' +
        '<div class="auth-row"><button class="btn" type="submit" data-submit>أنشئ الحساب</button></div>' +
        close();
      var ar = root.querySelector("#af-ar"), en = root.querySelector("#af-en");
      function check(inp, fn, errId) {
        var r = fn(inp.value), err = root.querySelector(errId);
        inp.setAttribute("aria-invalid", r.ok ? "false" : "true");
        err.textContent = r.ok ? "" : r.error;
        return r;
      }
      ar.addEventListener("blur", function () { if (ar.value) check(ar, Names.validateNameAr, "#af-ar-err"); });
      en.addEventListener("blur", function () { if (en.value) check(en, Names.validateNameEn, "#af-en-err"); });
      onSubmit(function () {
        var a = check(ar, Names.validateNameAr, "#af-ar-err"), b = check(en, Names.validateNameEn, "#af-en-err");
        if (!a.ok) { ar.focus(); return; }
        if (!b.ok) { en.focus(); return; }
        A.store.registerUser({ phone: state.phone, nameAr: a.value, nameEn: b.value });
        A.store.setSession(state.phone);
        done();
      });
      ar.focus();
    }

    function done() {
      var u = A.store.currentUser();
      A.toast("أهلًا " + (u ? u.nameAr.split(" ")[0] : ""));
      if (opts.onDone) opts.onDone(u);
    }

    render();
    return { reset: function () { state.step = "phone"; render(); } };
  }

  window.AuthFlow = { mount: mount };
})();
