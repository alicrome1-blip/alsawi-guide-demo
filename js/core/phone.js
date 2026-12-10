/* Saudi mobile number normalisation. UMD: works in the browser (window.Phone) and in node tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Phone = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var EASTERN = "٠١٢٣٤٥٦٧٨٩";
  var PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

  function toWesternDigits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, function (d) {
      var i = EASTERN.indexOf(d);
      return String(i >= 0 ? i : PERSIAN.indexOf(d));
    });
  }

  function normalizeSaudiMobile(input) {
    var raw = toWesternDigits(input == null ? "" : input).trim();
    if (!raw) return { ok: false, error: "اكتب رقم جوالك" };
    var s = raw.replace(/[\s\-().\u200f\u200e]/g, "");
    if (/[^\d+]/.test(s)) return { ok: false, error: "الرقم فيه حروف أو رموز غير مقبولة" };
    if (s.indexOf("+") > 0) return { ok: false, error: "صيغة الرقم غير صحيحة" };
    s = s.replace(/^\+/, "00");
    if (s.indexOf("00966") === 0) s = s.slice(5);
    else if (s.indexOf("966") === 0 && s.length === 12) s = s.slice(3);
    else if (s.indexOf("00") === 0) return { ok: false, error: "نقبل حاليًا أرقام الجوال السعودية فقط" };
    if (s.charAt(0) === "0") s = s.slice(1);
    if (!/^5\d{8}$/.test(s)) {
      if (/^\d+$/.test(s) && s.charAt(0) !== "5") return { ok: false, error: "رقم الجوال السعودي يبدأ بـ 05" };
      return { ok: false, error: "رقم الجوال لازم يكون 10 أرقام ويبدأ بـ 05" };
    }
    return { ok: true, e164: "+966" + s };
  }

  function formatLocal(e164) {
    var d = String(e164).replace(/^\+966/, "0");
    return d.slice(0, 3) + " " + d.slice(3, 6) + " " + d.slice(6);
  }

  return { normalizeSaudiMobile: normalizeSaudiMobile, formatLocal: formatLocal, toWesternDigits: toWesternDigits };
});
