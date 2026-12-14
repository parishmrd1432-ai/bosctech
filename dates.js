// BOSC: सरकारी लास्ट डेट list from /deadlines.json; hides dates already passed (IST).
(function () {
  "use strict";
  var list = document.getElementById("dl-list");
  if (!list) return;
  var all = [], cat = "all";
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function todayIST() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
  function show() {
    var t = todayIST(), t0 = Date.parse(t);
    var rows = all.filter(function (r) { return r.deadline >= t && (cat === "all" || r.category === cat); }).sort(function (a, b) { return a.deadline.localeCompare(b.deadline); });
    if (!rows.length) { list.innerHTML = "<li>अभी इस श्रेणी में कोई खुली तारीख नहीं।</li>"; return; }
    list.innerHTML = rows.map(function (r) {
      var days = Math.round((Date.parse(r.deadline) - t0) / 864e5), d = new Date(r.deadline + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" });
      var left = days === 0 ? "आज आखिरी दिन" : days === 1 ? "कल तक" : days + " दिन बाकी";
      return "<li><div><a href=\"" + esc(r.link) + "\" target=\"_blank\" rel=\"noopener\">" + esc(r.title) + " 👉</a><small>" + esc(r.detail) + "</small></div><div class=\"d" + (days <= 3 ? " soon" : "") + "\"><b>" + left + "</b>" + d + "</div></li>";
    }).join("");
  }
  document.getElementById("dl-chips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    cat = b.getAttribute("data-c");
    [].forEach.call(this.querySelectorAll("button"), function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
    show();
  });
  fetch("/deadlines.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    all = j.items || [];
    var u = document.getElementById("dl-upd"); if (u && j.updated) u.textContent = "आखिरी जाँच: " + new Date(j.updated + "T00:00:00").toLocaleDateString("hi-IN") + " · तारीख बदल सकती है, फॉर्म भरने से पहले ऑफिशियल साइट देखें।";
    show();
  }).catch(function () { list.innerHTML = "<li>लिस्ट अभी नहीं खुल पाई। इंटरनेट जाँचें।</li>"; });
})();
