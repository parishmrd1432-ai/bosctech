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
    if (c.services && svc) { svc.innerHTML = c.services; rebuildSelect(); window.BOSC_links && window.BOSC_links(); }
    window.BOSC_set(lang());
  }).catch(function () {});

  var tok = sessionStorage.getItem("bosc-tok");
  function maybe() { if (location.hash === "#admin" && !pass) { if (tok) { pass = tok; on(); } else box(); } }
  document.addEventListener("click", function (e) { var a = e.target.closest('a[href="#admin"]'); if (!a) return; e.preventDefault(); if (document.body.classList.contains("x-admin")) return; history.replaceState(null, "", "#admin"); pass = null; maybe(); });
  window.addEventListener("hashchange", maybe); setTimeout(maybe, 0);
  function api(u, o) { return fetch(u, { method: "POST", headers: Object.assign({ "content-type": "application/json" }, pass ? { authorization: "Bearer " + pass } : {}), body: JSON.stringify(o) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }); }
  var m;
  function box() {
    if (!m) {
      m = document.createElement("div"); m.className = "x-modal x-adm"; m.hidden = true;
      m.innerHTML = '<div class="x-modal__card x-adm-card" role="dialog" aria-modal="true"><div class="x-adm-head"><div><b>🔐 Admin लॉगिन</b><small>BOSC कंटेंट मैनेजर</small></div><button type="button" class="x-enq-x" data-x aria-label="बंद करें">✕</button></div>' +
        '<div class="x-adm-tabs"><button type="button" class="on" data-t="pw">🔑 पासवर्ड</button><button type="button" data-t="otp">📧 Email OTP</button></div>' +
        '<form class="x-adm-body" data-p="pw"><label>पासवर्ड<input class="x-input" type="password" id="ad-pw" autocomplete="current-password" required></label><button class="btn x-adm-go" type="submit">लॉगिन करें</button><p class="x-adm-link"><a href="#" data-goto="otp">पासवर्ड भूल गए? Email OTP से रीसेट करें</a></p></form>' +
        '<form class="x-adm-body" data-p="otp" hidden><p class="x-adm-note">OTP आपकी Admin email पर जाएगा।</p><button class="btn x-adm-go" type="button" id="ad-send">📨 OTP भेजें</button><label>6 अंकों का OTP<input class="x-input x-otp" id="ad-code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••"></label><button class="btn x-adm-go" type="submit">OTP जांचें</button></form>' +
        '<form class="x-adm-body" data-p="new" hidden><p class="x-adm-note">✅ OTP सही। नया पासवर्ड बनाएं (कम से कम 8 अक्षर) या सीधे आगे बढ़ें।</p><label>नया पासवर्ड<input class="x-input" type="password" id="ad-new" minlength="8" autocomplete="new-password"></label><button class="btn x-adm-go" type="submit">पासवर्ड सेव करें</button><button class="btn x-adm-skip" type="button" id="ad-skip">अभी नहीं, Admin खोलें</button></form>' +
        '<p class="x-adm-msg" aria-live="polite"></p></div>';
      document.body.appendChild(m);
      var msg = m.querySelector(".x-adm-msg");
      function say(t, bad) { msg.textContent = t || ""; msg.className = "x-adm-msg" + (bad ? " bad" : ""); }
      function tab(t) { m.querySelectorAll("[data-p]").forEach(function (f) { f.hidden = f.getAttribute("data-p") !== t; }); m.querySelectorAll("[data-t]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); }); m.querySelector(".x-adm-tabs").hidden = t === "new"; say(""); }
      m.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { tab(b.getAttribute("data-t")); }; });
      m.querySelector("[data-goto]").onclick = function (e) { e.preventDefault(); tab("otp"); };
      function close() { m.hidden = true; document.body.style.overflow = ""; if (!pass && location.hash === "#admin") history.replaceState(null, "", location.pathname); }
      m.querySelector("[data-x]").onclick = close; m.addEventListener("click", function (e) { if (e.target === m) close(); });
      function enter(t) { pass = t; sessionStorage.setItem("bosc-tok", t); }
      function done() { close(); on(); }
      m.querySelector('[data-p="pw"]').onsubmit = function (e) { e.preventDefault(); say("जांच हो रही है…"); api("/api/login", { password: m.querySelector("#ad-pw").value }).then(function (j) { if (!j.ok) return say(j.kv === false ? "Cloudflare KV (CONTENT) अभी जुड़ा नहीं है।" : "गलत पासवर्ड", true); enter(j.token); done(); }).catch(function () { say("सर्वर से जुड़ नहीं पाए", true); }); };
      m.querySelector("#ad-send").onclick = function () { var b = this; b.disabled = true; say("OTP भेजा जा रहा है…"); api("/api/otp", { action: "send" }).then(function (j) { say(j.ok ? "OTP भेज दिया: " + j.to : (j.msg || "OTP नहीं गया"), !j.ok); setTimeout(function () { b.disabled = false; }, 60000); if (j.ok) m.querySelector("#ad-code").focus(); }).catch(function () { b.disabled = false; say("सर्वर से जुड़ नहीं पाए", true); }); };
      m.querySelector('[data-p="otp"]').onsubmit = function (e) { e.preventDefault(); api("/api/otp", { action: "verify", code: m.querySelector("#ad-code").value }).then(function (j) { if (!j.ok) return say(j.msg || "गलत OTP", true); enter(j.token); tab("new"); }); };
      m.querySelector('[data-p="new"]').onsubmit = function (e) { e.preventDefault(); api("/api/password", { password: m.querySelector("#ad-new").value }).then(function (j) { if (!j.ok) return say(j.msg || "सेव नहीं हुआ", true); alert("नया पासवर्ड सेव हो गया ✓"); done(); }); };
      m.querySelector("#ad-skip").onclick = done;
      m.tab = tab;
    }
    m.tab("pw"); m.hidden = false; document.body.style.overflow = "hidden"; setTimeout(function () { m.querySelector("#ad-pw").focus(); }, 50);
  }
  var bar;
  function on() {
    if (document.body.classList.contains("x-admin")) return;
    document.body.classList.add("x-admin");
    bar = document.createElement("div"); bar.className = "x-admin-bar";
    bar.innerHTML = '<b>✏️ Admin mode</b><span>किसी भी टेक्स्ट पर क्लिक करके बदलें · ✕ से हटाएं · + से जोड़ें</span><button id="ad-save">💾 Save</button><button id="ad-pass">🔑 पासवर्ड</button><button id="ad-exit">Exit</button>';
    document.body.appendChild(bar);
    document.getElementById("ad-save").onclick = save;
    document.getElementById("ad-exit").onclick = function () { sessionStorage.removeItem("bosc-tok"); location.hash = ""; location.reload(); };
    document.getElementById("ad-pass").onclick = function () { var p = prompt("नया पासवर्ड (कम से कम 8 अक्षर)"); if (!p) return; api("/api/password", { password: p }).then(function (j) { alert(j.ok ? "पासवर्ड बदल गया ✓" : (j.msg || "नहीं बदला")); }); };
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
      var d = document.createElement("button"); d.type = "button"; d.className = "x-del"; d.textContent = "✕"; d.title = "हटाएं";
      d.onclick = function () { if (confirm("यह सेवा हटाएं?")) { li.remove(); } }; li.appendChild(d);
    });
    svc.querySelectorAll(".x-svc__card").forEach(function (card) {
      var b = document.createElement("button"); b.type = "button"; b.className = "x-add"; b.textContent = "+ सेवा जोड़ें";
      b.onclick = function () {
        var n = prompt("नई सेवा का नाम"); if (!n) return;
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
    if (clone) { clone.querySelectorAll(".x-del,.x-add,.x-off").forEach(function (b) { b.remove(); }); clone.querySelectorAll("[contenteditable]").forEach(function (e) { e.removeAttribute("contenteditable"); }); }
    var body = JSON.stringify({ text: T, services: clone ? clone.innerHTML : null, saved: new Date().toISOString() });
    fetch("/api/content", { method: "PUT", headers: { authorization: "Bearer " + pass }, body: body })
      .then(function (r) { if (r.status === 401) { sessionStorage.removeItem("bosc-tok"); alert("सेशन खत्म, दोबारा लॉगिन करें"); pass = null; return box(); } alert(r.ok ? "सेव हो गया ✓" : "सेव नहीं हुआ: " + r.status); rebuildSelect(); });
  }
})();
