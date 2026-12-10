/* Ticket markup shared by home and tours pages. */
(function () {
  "use strict";
  var A = window.App;
  var esc = A.esc;
  function hours(h) { return A.plural(h, "ساعة", "ساعتين", "ساعات", "ساعة"); }
  function tourTicket(t) {
    var ph = t.photo && A.bySlug[t.photo] ? A.bySlug[t.photo] : null;
    return '<article class="ticket tk tk--photo rv">' +
      (t.sample ? '<span class="stamp stamp--sample">مثال للعرض</span>' : "") +
      (ph ? '<figure class="ticket__photo"><img src="' + A.rel + "assets/img/" + ph.photo + '-800.webp" alt="' + esc(ph.photoAlt) + '" loading="lazy" decoding="async" width="800" height="600"></figure>' : "") +
      '<div class="ticket__main">' +
      '<h3 class="ticket__title">' + esc(t.nameAr) + "</h3>" +
      "<p>" + esc(t.lineAr) + "</p>" +
      '<div class="tk__line">' + A.routeLine(t.stops, { label: "معالم " + t.nameAr }) + "</div>" +
      "</div>" +
      '<div class="ticket__stub">' +
      '<p class="tk__dur num">' + (t.hours === 1 ? "ساعة" : t.hours === 2 ? "ساعتين" : '<span>' + t.hours + "</span> " + "ساعات") + "<small>مدة تقريبية · السعر يحدده المرشد</small></p>" +
      '<a class="btn btn--ticket btn--sm" href="' + A.rel + "book/?tour=" + encodeURIComponent(t.id) + '">احجز هذي الجولة</a>' +
      "</div></article>";
  }
  function customTicket() {
    var r = A.store.getRoute();
    var line = r.length
      ? A.routeLine(r, { label: "معالم رحلتي" })
      : '<ol class="line line--h" aria-label="خط فاضي"><li><span class="stop"><span class="stop__dot"></span></span></li><li><span class="stop"><span class="stop__dot"></span></span></li><li><span class="stop"><span class="stop__dot"></span></span></li></ol>';
    return '<article class="ticket tk tk--custom rv">' +
      '<div class="ticket__main">' +
      '<h3 class="ticket__title">رحلتك أنت</h3>' +
      "<p>" + (r.length ? "اخترت " + A.plural(r.length, "معلم واحد", "معلمين", "معالم", "معلمًا") + ". تقدر تحجزها الحين أو تضيف عليها." : "اختر المعالم اللي تبيها، والمرشد يرتب لك الجولة.") + "</p>" +
      '<div class="tk__line">' + line + "</div>" +
      "</div>" +
      '<div class="ticket__stub">' +
      '<p class="tk__dur">على كيفك<small>المدة حسب المعالم</small></p>' +
      (r.length
        ? '<a class="btn btn--gold btn--sm" href="' + A.rel + 'book/?custom=1">احجز رحلتي</a>'
        : '<a class="btn btn--sm btn--gold" href="' + A.rel + 'tours/#myroute">ركّب رحلتك</a>') +
      "</div></article>";
  }
  window.Tickets = { tourTicket: tourTicket, customTicket: customTicket, hours: hours };
})();
