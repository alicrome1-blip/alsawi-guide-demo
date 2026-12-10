(function () {
  "use strict";
  /* filter by kind */
  var chips = document.querySelectorAll("#lm-filter .chip");
  var items = document.querySelectorAll(".lm-stop");
  var empty = document.getElementById("lm-empty");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var k = c.getAttribute("data-kind");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
      var n = 0;
      items.forEach(function (s) {
        var show = k === "all" || s.getAttribute("data-kind") === k;
        s.hidden = !show;
        if (show) { n++; s.classList.add("is-in"); }
      });
      empty.hidden = n > 0;
    });
  });
  /* deep link: #st-slug */
  if (location.hash) { var t = document.querySelector(location.hash); if (t) setTimeout(function () { t.scrollIntoView({ block: "start" }); }, 50); }
})();
