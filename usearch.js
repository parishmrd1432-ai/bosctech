/* BOSC universal search: #q searches whole site + highlights matches */
(function () {
  var q = document.getElementById("q"); if (!q) return;
  var wrap = q.closest(".x-search") || q.parentNode;
  var st = document.createElement("style");
  st.textContent = "mark.x-hl{background:#ffe58a;color:inherit;border-radius:3px;padding:0 1px}" +
    ".x-us{display:grid;gap:6px;margin:4px 0 0;padding:0;list-style:none;max-height:360px;overflow:auto}" +
    ".x-us:empty{display:none}.x-us__h{font-size:13px;font-weight:700;color:#3b2a8a;margin:6px 0 0}" +
    ".x-us button{width:100%;text-align:left;border:1px solid rgba(59,42,138,.18);background:#fff;border-radius:10px;padding:8px 10px;cursor:pointer;font:inherit;display:flex;gap:8px;align-items:flex-start}" +
    ".x-us button small{flex:none;font-size:11px;background:#efeaff;color:#3b2a8a;border-radius:999px;padding:2px 8px;margin-top:2px}" +
    ".x-us button span{flex:1;line-height:1.45}.x-flash{outline:3px solid #ffb703;outline-offset:3px;border-radius:8px;transition:outline-color .6s}";
  document.head.appendChild(st);
  var box = document.createElement("ul"); box.className = "x-us"; box.setAttribute("aria-live", "polite"); wrap.appendChild(box);

  var SRC = [
    ["#top-svc .x-slide", "टॉप सेवा", "b"],
    ["#tool-grid [data-tool]", "टूल", "h3", "p"],
    ["#vac-list li:not(.x-vac__none)", "वैकेंसी", "b", "span"],
    ["#exam-list li:not(.x-vac__none)", "परीक्षा", "b", "span"],
    ["#yojana li", "योजना", "b", "span"],
    ["#helpline li", "हेल्पलाइन", "b", "span"],
    ["#faq details", "FAQ", "summary", "p"],
    ["#how li, #how .x-step, #how h3", "कैसे", null]
  ];
  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var rx = function (t) { return new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"); };
  var hlStr = function (s, r) { return esc(s).replace(r, '<mark class="x-hl">$1</mark>'); };

  // highlight inside elements (text nodes only)
  var marked = [];
  var unmark = function () {
    marked.forEach(function (m) { var p = m.parentNode; if (!p) return; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
    marked = [];
  };
  var mark = function (root, r) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !(n.parentNode.closest && n.parentNode.closest("script,style,textarea,option,mark"))) nodes.push(n);
    nodes.forEach(function (tn) {
      var v = tn.nodeValue; r.lastIndex = 0; if (!r.test(v)) return; r.lastIndex = 0;
      var f = document.createDocumentFragment(), last = 0, m;
      while ((m = r.exec(v))) {
        if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index)));
        var mk = document.createElement("mark"); mk.className = "x-hl"; mk.textContent = m[0]; f.appendChild(mk); marked.push(mk);
        last = m.index + m[0].length; if (!m[0].length) r.lastIndex++;
      }
      if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
      tn.parentNode.replaceChild(f, tn);
    });
  };

  var items = [];
  var go = function (i) {
    var it = items[i]; if (!it) return;
    var el = it.el;
    if (el.hasAttribute("data-tool")) { var b = el.querySelector("button") || el; b.click(); return; }
    if (el.tagName === "DETAILS") el.open = true;
    var tgt = el.offsetParent ? el : (el.closest("section") || el);
    tgt.scrollIntoView({ behavior: "smooth", block: "center" });
    tgt.classList.add("x-flash"); setTimeout(function () { tgt.classList.remove("x-flash"); }, 2200);
    mark(tgt, rx(q.value.trim()));
  };
  box.addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) go(+b.getAttribute("data-i")); });

  var tm = null;
  var run = function () {
    unmark();
    var t = q.value.trim(); items = [];
    if (t.length < 2) { box.innerHTML = ""; return; }
    var r = rx(t), low = t.toLowerCase(), seen = {};
    // highlight visible service matches
    document.querySelectorAll("#services [data-item]:not([hidden])").forEach(function (el) { mark(el, r); });
    SRC.forEach(function (s) {
      document.querySelectorAll(s[0]).forEach(function (el) {
        var all = el.textContent.replace(/\s+/g, " ").trim(); if (!all || all.toLowerCase().indexOf(low) < 0) return;
        var tEl = s[2] && el.querySelector(s[2]), title = (tEl ? tEl.textContent : all).replace(/\s+/g, " ").replace(" 👉", "").trim();
        var sub = s[3] && el.querySelector(s[3]) ? el.querySelector(s[3]).textContent.replace(/\s+/g, " ").trim() : "";
        var key = s[1] + title; if (seen[key]) return; seen[key] = 1;
        items.push({ el: el, cat: s[1], title: title.slice(0, 90), sub: sub.slice(0, 110) });
      });
    });
    var n = items.length;
    box.innerHTML = n ? '<li class="x-us__h">🔎 पूरी साइट में ' + n + " नतीजे" + (n > 25 ? " (पहले 25)" : "") + "</li>" + items.slice(0, 25).map(function (it, i) {
      return '<li><button type="button" data-i="' + i + '"><small>' + it.cat + "</small><span><b>" + hlStr(it.title, r) + "</b>" + (it.sub ? "<br>" + hlStr(it.sub, r) : "") + "</span></button></li>";
    }).join("") : "";
  };
  q.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(run, 180); });
  q.addEventListener("keydown", function (e) { if (e.key === "Enter" && items.length) { e.preventDefault(); go(0); } });
  var lb = wrap.querySelector('label[for="q"]'); if (lb) lb.textContent = "🔎 पूरी साइट में खोजें (सेवा, टूल, वैकेंसी, परीक्षा, योजना, हेल्पलाइन)";
})();
