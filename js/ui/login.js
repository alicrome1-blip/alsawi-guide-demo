(function () {
  "use strict";
  var A = window.App;
  var root = document.getElementById("auth-root");
  var params = new URLSearchParams(location.search);
  var next = params.get("next");
  function go(u) {
    if (next && /^[a-z\/\-?=&0-9]+$/i.test(next)) location.href = A.rel + next;
    else location.href = A.rel + (u && u.role === "guide" ? "guide/" : "account/");
  }
  var cur = A.store.currentUser();
  if (cur) {
    root.innerHTML = '<h2>أنت داخل</h2><p>باسم ' + A.esc(cur.nameAr) + ' · <bdi class="num">' + A.esc(Phone.formatLocal(cur.phone)) + '</bdi></p><div class="auth-row" style="margin-top:1rem"><a class="btn" href="' + A.rel + (cur.role === "guide" ? "guide/" : "account/") + '">' + (cur.role === "guide" ? "لوحة المرشد" : "تذاكري") + '</a><button class="btn btn--quiet" type="button" id="out">خروج</button></div>';
    document.getElementById("out").addEventListener("click", function () { A.store.logout(); location.reload(); });
    return;
  }
  AuthFlow.mount(root, { onDone: go });
})();
