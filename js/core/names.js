/* Name validation for sign-up. UMD -> window.Names */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Names = factory();
})(typeof self !== "undefined" ? self : this, function () {
  function clean(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }
  function check(value, re, emptyMsg, scriptMsg) {
    var v = clean(value);
    if (!v) return { ok: false, value: v, error: emptyMsg };
    if (!re.test(v)) return { ok: false, value: v, error: scriptMsg };
    var letters = v.replace(/[\s'\-]/g, "").length;
    if (letters < 2) return { ok: false, value: v, error: "الاسم قصير، اكتبه كامل" };
    if (v.length > 40) return { ok: false, value: v, error: "الاسم طويل، الحد 40 حرفًا" };
    return { ok: true, value: v };
  }
  function validateNameAr(s) {
    return check(s, /^[\u0621-\u064A\u0671-\u06D3\u064B-\u0652 ]+$/, "اكتب اسمك بالعربي", "الاسم العربي يُكتب بحروف عربية فقط");
  }
  function validateNameEn(s) {
    return check(s, /^[A-Za-z][A-Za-z '\-]*$/, "اكتب اسمك بالإنجليزي", "الاسم الإنجليزي يُكتب بحروف إنجليزية فقط");
  }
  return { validateNameAr: validateNameAr, validateNameEn: validateNameEn };
});
