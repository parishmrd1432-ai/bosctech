// BOSC: vacancy news ticker. Top 10 nearest open job last dates from /deadlines.json (updated daily); past dates hidden (IST).
(function () {
  "use strict";
  var box = document.getElementById("x-tick"), run = document.getElementById("x-tick-run");
  if (!box || !run) return;
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function todayIST() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
  fetch("/deadlines.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    var t = todayIST(), t0 = Date.parse(t);
    var jobs = (j.items || []).filter(function (r) { return r.category === "job" && r.link && r.deadline >= t; })
      .sort(function (a, b) { return a.deadline.localeCompare(b.deadline); }).slice(0, 10);
    if (!jobs.length) return;
    var one = jobs.map(function (r) {
      var days = Math.round((Date.parse(r.deadline) - t0) / 864e5), d = new Date(r.deadline + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "short" });
      var posts = (r.detail.match(/(\d+)\s*पद/) || [])[0] || "";
      return "<a href=\"" + esc(r.link) + "\" target=\"_blank\" rel=\"noopener\">" + esc(r.title) + (posts ? " · <i>" + esc(posts) + "</i>" : "") + " · लास्ट डेट <b>" + d + (days <= 3 ? " (" + (days === 0 ? "आज" : days + " दिन") + ")" : "") + "</b> 👉</a>";
    }).join("");
    run.innerHTML = one + one;
    run.style.setProperty("--tick-s", Math.max(35, jobs.length * 8) + "s");
    box.hidden = false;
    box.addEventListener("touchstart", function () { box.classList.toggle("is-paused"); }, { passive: true });
  }).catch(function () {});
})();
