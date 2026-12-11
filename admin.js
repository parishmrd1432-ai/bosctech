(function () {
  var T = window.BOSC_T, svc = document.querySelector(".x-svc"), pass = null;
  function lang() { return { en: 0, hi: 1, sat: 2 }[document.documentElement.lang] || 0; }
  function rebuildSelect() {
    var sel = document.getElementById("f-item"); if (!sel) return;
    sel.querySelectorAll("optgroup").forEach(function (g) { g.remove(); });
    var og = document.createElement("optgroup"); og.label = "Services";
    document.querySelectorAll(".x-svc [data-item]").forEach(function (el) { var o = document.createElement("option"); o.value = o.textContent = el.getAttribute("data-item"); og.appendChild(o); });
    sel.insertBefore(og, sel.firstChild.nextSibling);
  }
  fetch("/api/content").then(function (r) { return r.ok ? r.json() : {}; }).then(function (c) {
    if (c.text) Object.keys(c.text).forEach(function (k) { T[k] = c.text[k]; });
    if (c.services && svc) { svc.innerHTML = c.services; rebuildSelect(); }
    window.BOSC_set(lang());
  }).catch(function () {});

  // Admin entry: footer link or #admin in URL
  var foot = document.querySelector(".foot");
  if (foot) { var a = document.createElement("a"); a.href = "#admin"; a.textContent = "Admin"; a.className = "x-admin-link"; foot.appendChild(a); }
  function maybe() { if (location.hash === "#admin" && !pass) login(); }
  window.addEventListener("hashchange", maybe); maybe();

  function login() {
    var p = prompt("Admin password"); if (!p) return;
    fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: p }) })
      .then(function (r) { return r.json().then(function (j) { return [r.ok, j]; }); })
      .then(function (x) { if (!x[0]) return alert("Galat password"); if (!x[1].kv) alert("Cloudflare KV (CONTENT) abhi juda nahi hai, save nahi hoga."); pass = p; on(); })
      .catch(function () { alert("Server se jud nahi paaye"); });
  }
  var bar;
  function on() {
    document.body.classList.add("x-admin");
    bar = document.createElement("div"); bar.className = "x-admin-bar";
    bar.innerHTML = '<b>Admin mode</b><span>Text par click karke badlein · bhasha upar se chunein</span><button id="ad-save">💾 Save</button><button id="ad-exit">Exit</button>';
    document.body.appendChild(bar);
    document.getElementById("ad-save").onclick = save;
    document.getElementById("ad-exit").onclick = function () { location.hash = ""; location.reload(); };
    controls();
  }
  function edits() {
    document.querySelectorAll("[data-i18n]").forEach(function (e) {
      if (e.closest(".x-lang")) return;
      e.contentEditable = "true";
      e.oninput = function () { var k = e.getAttribute("data-i18n"); T[k] = (T[k] || [e.textContent, e.textContent, e.textContent]).slice(); T[k][lang()] = e.textContent; };
      if (e.closest("a,button")) e.addEventListener("click", function (ev) { if (document.body.classList.contains("x-admin")) ev.preventDefault(); });
    });
  }
  function controls() {
    if (!svc) return edits();
    svc.querySelectorAll(".x-del,.x-add").forEach(function (b) { b.remove(); });
    svc.querySelectorAll("li[data-item]").forEach(function (li) {
      var d = document.createElement("button"); d.type = "button"; d.className = "x-del"; d.textContent = "✕"; d.title = "Hatayein";
      d.onclick = function () { if (confirm("Ye service hatayein?")) { li.remove(); } }; li.appendChild(d);
    });
    svc.querySelectorAll(".x-svc__card").forEach(function (card) {
      var b = document.createElement("button"); b.type = "button"; b.className = "x-add"; b.textContent = "+ Service jodein";
      b.onclick = function () {
        var n = prompt("Nayi service ka naam"); if (!n) return;
        var k = "u_" + Date.now(); T[k] = [n, n, n];
        var li = document.createElement("li"); li.setAttribute("data-item", n);
        li.innerHTML = '<span data-i18n="' + k + '"></span>'; li.firstChild.textContent = n;
        card.querySelector("ul").appendChild(li); controls();
      };
      card.appendChild(b);
    });
    edits();
  }
  function save() {
    var clone = svc ? svc.cloneNode(true) : null;
    if (clone) { clone.querySelectorAll(".x-del,.x-add").forEach(function (b) { b.remove(); }); clone.querySelectorAll("[contenteditable]").forEach(function (e) { e.removeAttribute("contenteditable"); }); }
    var body = JSON.stringify({ text: T, services: clone ? clone.innerHTML : null, saved: new Date().toISOString() });
    fetch("/api/content", { method: "PUT", headers: { authorization: "Bearer " + pass }, body: body })
      .then(function (r) { alert(r.ok ? "Save ho gaya ✓" : "Save nahi hua: " + r.status); rebuildSelect(); });
  }
})();
