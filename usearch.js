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

  // ---- Smart search: Hinglish/Hindi/English synonyms, multi-word, typo-tolerant, voice ----
  var SYN = [
    "aadhaar aadhar adhar adhaar aadhr uidai आधार", "pan pancard पैन", "ration rashan राशन aahar आहार", "voter vote matdata वोटर मतदाता epic",
    "jati caste जाति", "aay income आय", "niwas awasiya residence domicile निवास आवासीय", "praman certificate pramanpatra प्रमाण",
    "janam birth जन्म", "mrityu death मृत्यु", "naukri job jobs vacancy bharti recruitment वैकेंसी भर्ती नौकरी", "exam pariksha परीक्षा",
    "result rizalt रिज़ल्ट परिणाम", "admit admitcard एडमिट", "photo foto फोटो फ़ोटो", "passport पासपोर्ट", "sign signature hastakshar साइन हस्ताक्षर",
    "resize size साइज़ साइज", "compress chhota kam छोटा कम", "pdf पीडीएफ", "typing टाइपिंग", "resume biodata बायोडाटा रिज्यूमे",
    "kisan farmer किसान", "pension पेंशन", "bijli light electricity jbvnl बिजली", "scholarship chhatravriti छात्रवृत्ति", "yojana scheme योजना",
    "bank बैंक khata account खाता", "mobile recharge रिचार्ज", "form फॉर्म फार्म", "bhumi zameen jamin land jharbhoomi भूमि जमीन ज़मीन",
    "beti ladki mahila women maiyan मइयां महिला", "helpline number नंबर हेल्पलाइन", "police पुलिस 112", "ambulance एम्बुलेंस 108",
    "fraud cyber 1930 फ्रॉड ठगी", "background bg बैकग्राउंड", "qr क्यूआर", "ifsc आईएफएससी", "santali santhali olchiki संताली ओल",
    "kruti krutidev कृति", "ocr text टेक्स्ट", "id card आईडी", "gst जीएसटी", "emi लोन loan ऋण", "age umar उम्र आयु", "ayushman आयुष्मान",
    "driving licence dl ड्राइविंग", "shram eshram labour श्रम", "gas lpg ujjwala गैस उज्ज्वला", "abua awas आवास ghar घर", "update sudhar correction change अपडेट सुधार बदलाव", "naya new नया नई", "apply aavedan avedan आवेदन", "card कार्ड", "print प्रिंट", "download डाउनलोड", "online ऑनलाइन", "status स्टेटस स्थिति", "list सूची लिस्ट"
  ].map(function (l) { return l.toLowerCase().split(" "); });
  var expand = function (tok) {
    var out = [tok];
    SYN.forEach(function (g) { if (g.some(function (w) { return w === tok || (tok.length >= 3 && w.indexOf(tok) === 0); })) out = out.concat(g); });
    return out.filter(function (v, i, a) { return a.indexOf(v) === i; });
  };
  var lev1 = function (a, b) { // edit distance <= 1
    if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  };
  var plan = function (t) {
    return t.toLowerCase().split(/[\s,]+/).filter(function (w) { return w.length >= 2; }).map(expand);
  };
  var hits = function (text, groups) { // returns matched variants or null
    var low = text.toLowerCase(), words = null, found = [];
    for (var g = 0; g < groups.length; g++) {
      var ok = null;
      for (var k = 0; k < groups[g].length && !ok; k++) if (low.indexOf(groups[g][k]) >= 0) ok = groups[g][k];
      if (!ok && groups[g][0].length >= 4) {
        words = words || low.split(/[^a-z0-9\u0900-\u097f]+/);
        for (var w = 0; w < words.length && !ok; w++) if (words[w].length >= 3 && lev1(words[w], groups[g][0])) ok = words[w];
      }
      if (!ok) return null; found.push(ok);
    }
    return found;
  };
  var rxAny = function (arr) { return new RegExp("(" + arr.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "gi"); };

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

  var items = [], lastRx = null;
  var go = function (i) {
    var it = items[i]; if (!it) return;
    var el = it.el;
    if (el.hasAttribute("data-tool")) { var b = el.querySelector("button") || el; b.click(); return; }
    if (el.tagName === "DETAILS") el.open = true;
    var tgt = el.offsetParent ? el : (el.closest("section") || el);
    tgt.scrollIntoView({ behavior: "smooth", block: "center" });
    tgt.classList.add("x-flash"); setTimeout(function () { tgt.classList.remove("x-flash"); }, 2200);
    mark(tgt, lastRx || rx(q.value.trim()));
  };
  box.addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) go(+b.getAttribute("data-i")); });

  var tm = null;
  var run = function () {
    unmark();
    var t = q.value.trim(); items = [];
    if (t.length < 2) { box.innerHTML = ""; return; }
    var groups = plan(t), allFound = {}, seen = {};
    if (!groups.length) { box.innerHTML = ""; return; }
    SRC.forEach(function (s) {
      document.querySelectorAll(s[0]).forEach(function (el) {
        var all = el.textContent.replace(/\s+/g, " ").trim(); if (!all) return;
        var f = hits(all, groups); if (!f) return;
        var tEl = s[2] && el.querySelector(s[2]), title = (tEl ? tEl.textContent : all).replace(/\s+/g, " ").replace(" 👉", "").trim();
        var sub = s[3] && el.querySelector(s[3]) ? el.querySelector(s[3]).textContent.replace(/\s+/g, " ").trim() : "";
        var key = s[1] + title; if (seen[key]) return; seen[key] = 1;
        var sc = hits(title, groups) ? 2 : 1; f.forEach(function (x) { allFound[x] = 1; });
        items.push({ el: el, cat: s[1], title: title.slice(0, 90), sub: sub.slice(0, 110), sc: sc });
      });
    });
    items.sort(function (a, b) { return b.sc - a.sc; });
    var fk = Object.keys(allFound), r = fk.length ? rxAny(fk) : rx(t);
    document.querySelectorAll("#services [data-item]:not([hidden])").forEach(function (el) { mark(el, r); });
    lastRx = r;
    var n = items.length;
    box.innerHTML = n ? '<li class="x-us__h">🔎 पूरी साइट में ' + n + " नतीजे" + (n > 25 ? " (पहले 25)" : "") + "</li>" + items.slice(0, 25).map(function (it, i) {
      return '<li><button type="button" data-i="' + i + '"><small>' + it.cat + "</small><span><b>" + hlStr(it.title, r) + "</b>" + (it.sub ? "<br>" + hlStr(it.sub, r) : "") + "</span></button></li>";
    }).join("") : '<li class="x-us__h">कुछ नहीं मिला। <a href="https://wa.me/919110977117?text=' + encodeURIComponent("नमस्ते BOSC, मुझे यह चाहिए: " + t) + '" target="_blank" rel="noopener">📲 WhatsApp पर पूछें</a></li>';
  };
  q.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(run, 180); });
  q.addEventListener("keydown", function (e) { if (e.key === "Enter" && items.length) { e.preventDefault(); go(0); } });
  var lb = wrap.querySelector('label[for="q"]'); if (lb) lb.textContent = "🔎 स्मार्ट सर्च: हिंदी, English या Hinglish में लिखें या 🎤 बोलें (गलत स्पेलिंग भी चलेगी)";
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    var mic = document.createElement("button"); mic.type = "button"; mic.textContent = "🎤 बोलकर खोजें"; mic.className = "btn"; mic.style.cssText = "margin-top:6px;padding:6px 12px;font-size:14px";
    q.insertAdjacentElement("afterend", mic);
    mic.onclick = function () {
      var rec = new SR(); rec.lang = "hi-IN"; rec.interimResults = false; mic.textContent = "🎙️ सुन रहा हूँ…";
      rec.onresult = function (e) { q.value = e.results[0][0].transcript.replace(/[।.?]/g, ""); run(); };
      rec.onend = function () { mic.textContent = "🎤 बोलकर खोजें"; };
      rec.onerror = function () { mic.textContent = "🎤 बोलकर खोजें"; };
      try { rec.start(); } catch (x) {}
    };
  }
})();
