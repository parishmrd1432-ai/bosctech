// BOSC Text Reader (Santal Aarsi style): 10 voice models, Hindi+English auto-switch,
// full-page read, tap-to-read, mini bar. Browser speechSynthesis only (no paid API, no recording).
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var S = window.speechSynthesis, OK = !!(S && window.SpeechSynthesisUtterance);
  var KEY = "bosc-tts";
  var pref = {}; try { pref = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} }

  var P = [
    { id: "swara", l: "१. स्वरा (शुद्ध द्वि-भाषी महिला स्वर)", g: "f", p: 1, r: .92, k: ["swara", "google हिन्दी", "hi-in-x-hia", "hi-in-x-hic", "neerja", "lekha", "heera", "kalpana", "zira"] },
    { id: "aditi", l: "२. अदिति (स्पष्ट शिक्षिका महिला स्वर)", g: "f", p: 1, r: .82, k: ["swara", "google हिन्दी", "aditi", "lekha", "veena", "isha", "neerja", "heera", "kalpana"] },
    { id: "kavya", l: "३. काव्या (सौम्य कथा वाचिका)", g: "f", p: 1.04, r: .87, k: ["swara", "kavya", "google हिन्दी", "shruti", "neerja", "samantha", "victoria", "heera"] },
    { id: "neerja", l: "४. नीरजा (समाचार वाचक महिला स्वर)", g: "f", p: .99, r: .96, k: ["neerja", "aria", "swara", "google uk english female", "google हिन्दी", "zira", "heera"] },
    { id: "fulo", l: "५. फूलो (जीवंत संवाद महिला स्वर)", g: "f", p: 1.06, r: .94, k: ["aria", "jenny", "swara", "google हिन्दी", "samantha", "zira", "heera"] },
    { id: "madhur", l: "६. मधुर (संतुलित पुरुष स्वर)", g: "m", p: .86, r: .9, k: ["madhur", "hemant", "prabhat", "ravi", "male", "david"] },
    { id: "sidhu", l: "७. सिद्धू (गंभीर समाचार व मंच स्वर)", g: "m", p: .74, r: .88, k: ["ravi", "george", "daniel", "mark", "male"] },
    { id: "prabhat", l: "८. प्रभात (गुरुजी स्पष्ट वाचन)", g: "m", p: .82, r: .78, k: ["prabhat", "hemant", "rishabh", "male", "david"] },
    { id: "marang", l: "९. मरांग हाड़ाम (बुज़ुर्ग लोक-वाचक)", g: "m", p: .68, r: .82, k: ["daniel", "ravi", "george", "male"] },
    { id: "kisku", l: "१०. किस्कू (तेज़ व ऊर्जावान पुरुष स्वर)", g: "m", p: .94, r: .98, k: ["alex", "mark", "guy", "madhur", "male"] }
  ];
  var QUICK = [
    "नमस्ते! BOSC में आपका स्वागत है। Welcome to Baski Online Service Center. हम आपकी हर ऑनलाइन सेवा में मदद करते हैं।",
    "जोहार! बास्की ऑनलाइन सर्विस सेंटर में आपका स्वागत है। आधार, पैन, प्रमाण पत्र और सरकारी फॉर्म की ऑनलाइन मदद यहाँ मिलती है।",
    "सूचना: सभी सेवाएँ अभी ऑनलाइन उपलब्ध हैं। अपने दस्तावेज़ WhatsApp या ईमेल से भेजें। फीस के लिए enquiry करें।",
    "Welcome to BOSC. We help you with online government services, forms, certificates and job applications, all from your phone.",
    "सावधान! कोई भी व्यक्ति OTP, PIN या पासवर्ड माँगे तो न दें। साइबर फ्रॉड होने पर तुरंत 1930 पर कॉल करें।",
    "जोहार! आपे जोतो को सागुनदाराम! आबो रोड़, आबो उपरुम, आबो गोरोब।",
    "सागुन सेताक! बेस गे मेनाञा।"
  ];
  function persona() { for (var i = 0; i < P.length; i++) if (P[i].id === pref.persona) return P[i]; return P[0]; }
  function mode() { return pref.mode === "hi" || pref.mode === "en" || pref.mode === "sat" ? pref.mode : "all"; }

  // ---------- Santali: Ol Chiki -> Devanagari (same map as Santal Aarsi), read with Hindi voice ----------
  var OV = { "ᱚ": ["अ", ""], "ᱟ": ["आ", "ा"], "ᱤ": ["इ", "ि"], "ᱩ": ["उ", "ु"], "ᱮ": ["ए", "े"], "ᱳ": ["ओ", "ो"] };
  var OC = { "ᱛ": "त", "ᱜ": "ग", "ᱝ": "ंग", "ᱞ": "ल", "ᱠ": "क", "ᱡ": "ज", "ᱢ": "म", "ᱣ": "व", "ᱥ": "स", "ᱦ": "ह", "ᱧ": "ंय", "ᱨ": "र", "ᱪ": "च", "ᱫ": "द", "ᱬ": "ण", "ᱭ": "य", "ᱯ": "प", "ᱰ": "ड", "ᱱ": "न", "ᱲ": "ड़", "ᱴ": "ट", "ᱵ": "ब", "ᱶ": "ँ", "ᱷ": "ह" };
  var OX = { "᱐": "0", "᱑": "1", "᱒": "2", "᱓": "3", "᱔": "4", "᱕": "5", "᱖": "6", "᱗": "7", "᱘": "8", "᱙": "9", "ᱸ": "ं", "ᱹ": "", "ᱺ": "ं", "ᱻ": "", "ᱼ": "", "ᱽ": "्", "᱾": "।", "᱿": "।" };
  function olToDev(t) {
    if (!/[\u1C50-\u1C7F]/.test(t)) return t;
    var a = Array.from(t), o = "", c = false;
    a.forEach(function (ch) {
      if (OV[ch]) { o += c ? OV[ch][1] : OV[ch][0]; c = false; }
      else if (OC[ch]) { o += OC[ch]; c = ch !== "ᱝ" && ch !== "ᱧ" && ch !== "ᱶ"; }
      else if (OX[ch] !== undefined) { o += OX[ch]; if (ch === "᱾" || ch === "᱿" || ch === "ᱽ") c = false; }
      else { o += ch; c = false; }
    });
    return o;
  }
  window.boscOlToDev = olToDev;
  // Santali Devanagari: drop nukta on vowels (आ़ -> आ) so the Hindi voice reads it cleanly.
  function normSat(t) { return olToDev(t).replace(/([\u0904-\u0914\u093E-\u094C])\u093C/g, "$1"); }

  // ---------- voices ----------
  var hiV = [], enV = [];
  function lang(v) { return (v.lang || "").replace("_", "-").toLowerCase(); }
  function loadVoices() {
    var all = OK ? (S.getVoices() || []) : [];
    hiV = all.filter(function (v) { return /^hi/.test(lang(v)); });
    enV = all.filter(function (v) { return /^en/.test(lang(v)); });
    var rank = function (v) { var l = lang(v); return l === "en-in" ? 0 : l === "en-gb" ? 1 : l === "en-us" ? 2 : 3; };
    enV.sort(function (a, b) { return rank(a) - rank(b) || a.name.localeCompare(b.name); });
    fillSel($("tts-hv"), hiV, "hv"); fillSel($("tts-ev"), enV.slice(0, 12), "ev");
    var note = $("tts-note");
    if (note) {
      if (all.length && !hiV.length) {
        note.hidden = false;
        note.textContent = "⚠️ इस डिवाइस में हिन्दी आवाज़ इंस्टॉल नहीं है। Android: Settings → Text-to-speech → Google TTS → Install voice data → हिंदी। Windows: Settings → Time & Language → Speech → Add voices → Hindi (India)। फिर पेज रिफ्रेश करें।";
      } else note.hidden = true;
    }
  }
  function short(n) { return n.replace(/^(Microsoft|Google)\s+/i, "").replace(/\s*Online\s*\(Natural\)/i, " Natural").replace(/\s+-\s+.*$/, "").trim() || n; }
  function fillSel(sel, arr, k) {
    if (!sel) return;
    sel.innerHTML = "";
    var o = document.createElement("option"); o.value = ""; o.textContent = arr.length ? "ऑटो सर्वश्रेष्ठ" : "डिफ़ॉल्ट आवाज़"; sel.appendChild(o);
    arr.forEach(function (v) { var x = document.createElement("option"); x.value = v.name; x.textContent = short(v.name) + " (" + v.lang + ")"; sel.appendChild(x); });
    sel.value = pref[k] && arr.some(function (v) { return v.name === pref[k]; }) ? pref[k] : "";
  }
  function pick(arr, k, per) {
    if (!arr.length) return null;
    if (pref[k]) for (var i = 0; i < arr.length; i++) if (arr[i].name === pref[k]) return arr[i];
    var best = null, bs = -1;
    arr.forEach(function (v, idx) {
      var n = (v.name + " " + (v.voiceURI || "")).toLowerCase(), sc = 0;
      per.k.forEach(function (w, j) { if (n.indexOf(w) >= 0) sc = Math.max(sc, 100 - j * 5); });
      if (/natural|online/.test(n)) sc += 8;
      if (per.g === "m" && /female/.test(n)) sc -= 40;
      if (per.g === "f" && /(^|[^e])male/.test(n)) sc -= 40;
      sc -= idx * 0.01;
      if (sc > bs) { bs = sc; best = v; }
    });
    return best;
  }

  // ---------- engine ----------
  var run = 0, curEl = null, onMark = null;
  function isDev(t) { return /[\u0900-\u097F]/.test(t); }
  function runs(t) {
    // split text into Devanagari / Latin runs (digits & punctuation stay with the current run)
    var out = [], cur = "", cs = null;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i], s = /[\u0900-\u097F]/.test(ch) ? "h" : /[A-Za-z]/.test(ch) ? "e" : null;
      if (s && cs && s !== cs && cur.trim()) { out.push({ t: cur, s: cs }); cur = ""; }
      if (s) cs = s; cur += ch;
    }
    if (cur.trim()) out.push({ t: cur, s: cs || "h" });
    return out;
  }
  function split(txt) {
    var out = [];
    (txt.match(/[^।॥.!?\n]+[।॥.!?]*\s*|\n+/g) || [txt]).forEach(function (p) {
      p = p.trim(); if (!p) return;
      while (p.length > 220) { var k = p.lastIndexOf(" ", 220); if (k < 80) k = 220; out.push(p.slice(0, k)); p = p.slice(k).trim(); }
      if (p) out.push(p);
    });
    return out;
  }
  function utter(text, scriptHint) {
    var per = persona(), m = mode(), s;
    if (m === "hi" || m === "sat") s = "h"; else if (m === "en") s = "e"; else s = scriptHint || (isDev(text) ? "h" : "e");
    if (s === "h") text = normSat(text);
    var u = new SpeechSynthesisUtterance(text);
    var v = s === "h" ? pick(hiV, "hv", per) : pick(enV, "ev", per);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = s === "h" ? "hi-IN" : "en-IN";
    var r = $("tts-rate"), pt = $("tts-pitch");
    u.rate = (r ? +r.value : per.r) * (m === "sat" ? 0.94 : 1); u.pitch = pt ? +pt.value : per.p;
    return u;
  }
  // items: [{t: text, el: element|null, i: index}]
  function speakItems(items, done) {
    if (!OK) return;
    stop();
    var my = ++run, q = [];
    items.forEach(function (it) {
      split(olToDev(it.t)).forEach(function (c) {
        if (mode() === "all") runs(c).forEach(function (r) { q.push({ t: r.t.trim(), s: r.s, it: it }); });
        else q.push({ t: c, s: null, it: it });
      });
    });
    q = q.filter(function (x) { return x.t; });
    (function next(i) {
      if (my !== run) return;
      if (i >= q.length) { mark(null); if (done) done(); setFab(false); return; }
      var u = utter(q[i].t, q[i].s);
      u.onstart = function () { if (my === run) mark(q[i].it); };
      u.onend = function () { next(i + 1); };
      u.onerror = function (e) { if (e.error !== "interrupted" && e.error !== "canceled") { var er = $("tts-err"); if (er) er.textContent = "आवाज़ चलाने में दिक्कत: " + e.error; next(i + 1); } };
      S.speak(u);
    })(0);
    setFab(true);
  }
  function mark(it) {
    if (curEl && (!it || it.el !== curEl)) { curEl.classList.remove("x-tts-reading"); curEl = null; }
    if (it && it.el && it.el !== curEl) {
      curEl = it.el; curEl.classList.add("x-tts-reading");
      try { curEl.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { curEl.scrollIntoView(); }
    }
    if (onMark) onMark(it);
  }
  function stop(keep) {
    run++; if (OK) S.cancel(); mark(null); onMark = null;
    var pb = $("tts-pause"); if (pb) pb.textContent = "⏸ रोकें";
    setFab(false);
  }
  function setFab(on) { var f = $("x-tts-fab"); if (f) f.classList.toggle("on", !!on || !$("x-tts-mini").hidden); }

  // ---------- page reading ----------
  var SKIP = "#panel, .x-tts-mini, .x-rdbar, script, style, noscript, nav, header, .x-ticker, [aria-hidden='true'], .x-jump, [hidden]";
  var BLOCK = "h1,h2,h3,h4,p,li,td,th,blockquote,figcaption,dt,dd,label";
  function visible(el) { return !!(el.offsetParent || el.getClientRects().length) && !el.closest(SKIP); }
  function clean(t) { return (t || "").replace(/\s+/g, " ").trim(); }
  function pageItems() {
    var root = document.querySelector("main") || document.body, seen = [], items = [];
    root.querySelectorAll(BLOCK).forEach(function (el) {
      if (!visible(el)) return;
      if (el.querySelector(BLOCK)) { // container: read only its own direct text
        var own = ""; el.childNodes.forEach(function (n) { if (n.nodeType === 3) own += n.textContent; });
        own = clean(own); if (own.length > 2) items.push({ t: own, el: el });
        return;
      }
      var t = clean(el.innerText || el.textContent);
      if (t.length < 2 || seen.indexOf(t) >= 0) return;
      seen.push(t); items.push({ t: t, el: el });
    });
    return items;
  }
  function readPage(fromEl) {
    var items = pageItems();
    if (fromEl) { var k = items.findIndex(function (x) { return x.el === fromEl || fromEl.contains(x.el); }); if (k > 0) items = items.slice(k); }
    if (!items.length) return;
    speakItems(items);
  }

  // ---------- tap to read ----------
  var tapOn = false;
  function setTap(on) {
    tapOn = on; document.body.classList.toggle("x-tts-tapmode", on);
    var b = $("tm-tap"); if (b) { b.classList.toggle("on", on); b.textContent = on ? "👆 टैप-पढ़ें चालू (Esc)" : "👆 टैप-पढ़ें"; }
    var h = $("tm-hint"); if (h) h.textContent = on ? "अब पेज की किसी भी लाइन या कार्ड पर टैप करें। बंद करने के लिए फिर से दबाएँ या Esc।" : "टैप-पढ़ें चालू करके पेज की किसी भी लाइन या कार्ड पर टैप करें, वह पढ़ा जाएगा।";
  }
  document.addEventListener("click", function (e) {
    if (!tapOn) return;
    var t = e.target;
    if (t.closest("#x-tts-mini, #x-tts-fab, #x-rdbar, .x-jump, #panel, header, nav")) return;
    var el = t.closest(BLOCK + ",.card,[data-tool],a,button") || t;
    if (!el.closest("main")) return;
    var txt = clean(el.innerText || el.textContent);
    if (!txt) return;
    e.preventDefault(); e.stopPropagation();
    speakItems([{ t: txt, el: el }]);
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && (tapOn || run)) { setTap(false); stop(); } });

  // ---------- mini bar ----------
  var mini = $("x-tts-mini"), fab = $("x-tts-fab");
  function fillPersona(sel) {
    if (!sel) return;
    sel.innerHTML = "";
    P.forEach(function (p) { var o = document.createElement("option"); o.value = p.id; o.textContent = p.l; sel.appendChild(o); });
    sel.value = persona().id;
  }
  function setPersona(id) {
    pref.persona = id; var per = persona(); pref.rate = per.r; pref.pitch = per.p; save();
    [$("tts-persona"), $("tm-persona")].forEach(function (s) { if (s) s.value = id; });
    syncSliders();
  }
  function setMode(m) {
    pref.mode = m; save();
    ["tts-mode", "tm-mode"].forEach(function (id) { var w = $(id); if (w) w.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-m") === m); }); });
  }
  if (mini && fab) {
    fillPersona($("tm-persona")); syncSliders();
    $("tm-persona").onchange = function () { setPersona(this.value); };
    $("tm-mode").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setMode(b.getAttribute("data-m")); });
    fab.addEventListener("click", function () {
      mini.hidden = !mini.hidden; fab.setAttribute("aria-expanded", String(!mini.hidden)); setFab(false);
      if (mini.hidden) setTap(false);
    });
    $("tm-close").onclick = function () { mini.hidden = true; fab.setAttribute("aria-expanded", "false"); setTap(false); stop(); };
    $("tm-page").onclick = function () { if (!OK) return alert("यह ब्राउज़र बोलकर पढ़ने का सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।"); setTap(false); readPage(); };
    $("tm-tap").onclick = function () { if (!OK) return; setTap(!tapOn); };
    $("tm-stop").onclick = function () { stop(); };
    ["rate", "pitch"].forEach(function (k) {
      var m = $("tm-" + k); if (!m) return;
      m.oninput = function () {
        var v = +this.value; pref[k] = v; save(); $("tm-" + k + "v").textContent = v.toFixed(2);
        var f = $("tts-" + k); if (f) { f.value = v; var fv = $("tts-" + k + "v"); if (fv) fv.textContent = v.toFixed(2); }
      };
    });
    $("tm-full").addEventListener("click", function () { mini.hidden = true; setTap(false); fab.setAttribute("aria-expanded", "false"); setFab(false); });
  }


  // ---------- Reader pill bar (bottom-left) ----------
  var rb = $("x-rdbar");
  if (rb && mini && fab) {
    var go = rb.querySelector('[data-rd="go"]'), tp = rb.querySelector('[data-rd="tap"]'), SPK = go.innerHTML,
      STP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>', tm = null;
    var sync = function () {
      var sp = window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending);
      go.innerHTML = sp ? STP : SPK; go.title = sp ? "रोकें" : "यह पेज पढ़कर सुनें"; go.classList.toggle("on", !!sp);
      tp.classList.toggle("on", tapOn); tp.setAttribute("aria-pressed", String(tapOn));
      if (!sp && !tapOn && tm) { clearInterval(tm); tm = null; }
    };
    var watch = function () { sync(); if (!tm) tm = setInterval(sync, 500); };
    rb.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rd]"); if (!b) return; var a = b.getAttribute("data-rd");
      if (a === "go") { if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) $("tm-stop").click(); else $("tm-page").click(); }
      else if (a === "tap") $("tm-tap").click();
      else if (a === "set") { mini.hidden = !mini.hidden; fab.setAttribute("aria-expanded", String(!mini.hidden)); }
      watch();
    });
  }

  // ---------- full panel ----------
  function syncSliders() {
    var per = persona();
    [["tts-rate", "rate", per.r], ["tts-pitch", "pitch", per.p], ["tm-rate", "rate", per.r], ["tm-pitch", "pitch", per.p]].forEach(function (a) {
      var r = $(a[0]); if (!r) return;
      r.value = pref[a[1]] != null ? pref[a[1]] : a[2];
      $(a[0] + "v").textContent = (+r.value).toFixed(2);
    });
  }
  var ta = $("tts-text");
  if (ta) {
    var view = $("tts-view"), err = $("tts-err");
    var count = function () { var t = ta.value, w = t.trim() ? t.trim().split(/\s+/).length : 0; $("tts-count").textContent = "अक्षर: " + t.length + " · शब्द: " + w; };
    ta.addEventListener("input", count); count();
    $("tts-clear").onclick = function () { stop(); ta.value = ""; count(); view.hidden = true; ta.focus(); };
    $("tts-paste").onclick = function () {
      err.textContent = "";
      if (!navigator.clipboard || !navigator.clipboard.readText) { err.textContent = "यह ब्राउज़र सीधे पेस्ट नहीं करने देता। टेक्स्ट बॉक्स में लंबा दबाकर Paste करें।"; return; }
      navigator.clipboard.readText().then(function (t) { ta.value = ta.value ? ta.value + "\n" + t : t; count(); })
        .catch(function () { err.textContent = "क्लिपबोर्ड की अनुमति नहीं मिली। टेक्स्ट बॉक्स में लंबा दबाकर Paste करें।"; });
    };
    fillPersona($("tts-persona"));
    $("tts-persona").onchange = function () { setPersona(this.value); };
    $("tts-mode").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setMode(b.getAttribute("data-m")); });
    $("tts-hv").onchange = function () { pref.hv = this.value; save(); };
    $("tts-ev").onchange = function () { pref.ev = this.value; save(); };
    ["tts-rate", "tts-pitch"].forEach(function (id) {
      $(id).oninput = function () { $(id + "v").textContent = (+this.value).toFixed(2); pref[id === "tts-rate" ? "rate" : "pitch"] = this.value; save(); var mm = $(id.replace("tts-", "tm-")); if (mm) { mm.value = this.value; $(mm.id + "v").textContent = (+this.value).toFixed(2); } };
    });
    syncSliders();
    var playText = function (txt) {
      err.textContent = "";
      if (!OK) { err.textContent = "यह ब्राउज़र बोलकर पढ़ने का सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।"; return; }
      var parts = split(txt);
      view.innerHTML = "";
      var items = parts.map(function (p, i) { var s = document.createElement("span"); s.textContent = p + " "; view.appendChild(s); return { t: p, el: null, i: i, sp: s }; });
      view.hidden = false;
      speakItems(items);
      onMark = function (it) { items.forEach(function (x) { x.sp.classList.toggle("on", !!it && x === it); }); if (it && it.sp) it.sp.scrollIntoView({ block: "nearest" }); };
    };
    $("tts-play").onclick = function () {
      if (OK && S.paused && S.speaking) { S.resume(); $("tts-pause").textContent = "⏸ रोकें"; return; }
      var txt = ta.value.trim(); if (!txt) { err.textContent = "पहले कुछ टेक्स्ट लिखें।"; return; }
      playText(txt);
    };
    $("tts-quick").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; ta.value = QUICK[+b.getAttribute("data-q")]; count(); playText(ta.value); });
    $("tts-test").onclick = function () { var m = mode(); playText(m === "en" ? "Hello! This is a voice test from BOSC." : m === "hi" ? "नमस्ते! यह BOSC की आवाज़ जांच है।" : m === "sat" ? "जोहार! आबो रोड़, आबो उपरुम, आबो गोरोब।" : "नमस्ते! Hello! जोहार! यह BOSC की आवाज़ जांच है।"); };
    $("tts-page").onclick = function () {
      var c = document.getElementById("panel-back");
      if (c) c.click();
      setTimeout(function () { readPage(); }, 250);
    };
    $("tts-pause").onclick = function () {
      if (!OK || !S.speaking) return;
      if (S.paused) { S.resume(); this.textContent = "⏸ रोकें"; } else { S.pause(); this.textContent = "▶ फिर से चलाएँ"; }
    };
    $("tts-stop").onclick = function () { stop(); };
  }

  setMode(mode());
  if (OK) {
    loadVoices();
    if ("onvoiceschanged" in S) S.addEventListener("voiceschanged", loadVoices);
    setTimeout(loadVoices, 800); setTimeout(loadVoices, 2500);
  } else { var n = $("tts-note"); if (n) { n.hidden = false; n.textContent = "⚠️ यह ब्राउज़र बोलकर पढ़ने (Text-to-Speech) का सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।"; } }
  window.addEventListener("pagehide", function () { if (OK) S.cancel(); });
})();
/* BOSC Reader extras: voice typing + PDF text (pdf.js loads only on click) */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var ta = $("tts-text"), err = $("tts-err"), note = $("tts-xnote");
  if (!ta) return;
  var bump = function () { ta.dispatchEvent(new Event("input")); };
  var add = function (t) { t = (t || "").trim(); if (!t) return; ta.value = ta.value && !/\s$/.test(ta.value) ? ta.value + " " + t : ta.value + t; bump(); };
  var say = function (m) { if (note) note.textContent = m; };
  var satMode = function () { var b = document.querySelector('#tts-mode [data-m="sat"]'); if (b) b.click(); };
  var conv = window.boscOlToDev || function (t) { return t; };
  // Ol Chiki -> Devanagari; switch to Santali mode when the text looks Santali
  var putText = function (t) {
    var ol = /[\u1C50-\u1C7F]/.test(t); t = conv(t); ta.value = t; bump();
    var hits = (t.match(/[\u0904-\u0914\u093E-\u094C]\u093C|ञ(?!\u094D)|\u0921\u093C\u0947\u0928/g) || []).length;
    if (ol || hits >= 3) satMode();
  };

  var mic = $("tts-mic"), SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, on = false;
  if (mic) mic.onclick = function () {
    err.textContent = "";
    if (!SR) { err.textContent = "यह ब्राउज़र बोलकर लिखने का सपोर्ट नहीं करता। Android पर Chrome इस्तेमाल करें।"; return; }
    if (on && rec) { rec.stop(); return; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    var ml = $("tts-miclang").value; rec = new SR(); rec.lang = ml === "sat" ? "hi-IN" : ml; if (ml === "sat") satMode(); rec.interimResults = false; rec.continuous = true;
    rec.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) add(e.results[i][0].transcript); };
    rec.onerror = function (e) { err.textContent = e.error === "not-allowed" ? "माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करें।" : (e.error === "no-speech" ? "कोई आवाज़ नहीं सुनाई दी, फिर से बोलें।" : "बोलकर लिखना रुक गया (" + e.error + ")।"); };
    rec.onend = function () { on = false; mic.textContent = "🎤 बोलकर लिखें"; };
    try { rec.start(); on = true; mic.textContent = "⏹ सुनना बंद करें"; say("🎤 सुन रहा है… साफ़ बोलें। रुकने के लिए फिर से दबाएँ।"); } catch (x) { err.textContent = "माइक शुरू नहीं हो सका।"; }
  };

  var V = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/", libP = null;
  var lib = function () {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (libP) return libP;
    libP = new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = V + "pdf.min.js";
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = V + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      s.onerror = function () { libP = null; no(); }; document.head.appendChild(s);
    });
    return libP;
  };
  var T = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", tP = null;
  var tess = function () {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tP) return tP;
    tP = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = T; s.onload = function () { ok(window.Tesseract); }; s.onerror = function () { tP = null; no(); }; document.head.appendChild(s); });
    return tP;
  };
  var ocr = function (imgs) {
    say("🔍 स्कैन पढ़ा जा रहा है (OCR)… पहली बार लगभग 10 MB डेटा डाउनलोड होगा, थोड़ा रुकें।");
    return tess().then(function (Ts) { return Ts.createWorker("hin+eng"); }).then(function (w) {
      var out = [], k = 0;
      var next = function () {
        if (k >= imgs.length) return w.terminate().then(function () { return out.join("\n\n").trim(); });
        say("🔍 OCR: पेज " + (k + 1) + " / " + imgs.length + " …");
        return w.recognize(imgs[k++]).then(function (r) { out.push((r.data.text || "").trim()); return next(); });
      };
      return next();
    });
  };
  var render = function (doc, n) {
    var imgs = [], i = 1;
    var next = function () {
      if (i > n) return Promise.resolve(imgs);
      return doc.getPage(i++).then(function (pg) {
        var vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas");
        c.width = vp.width; c.height = vp.height;
        return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () { imgs.push(c); return next(); });
      });
    };
    return next();
  };
  var pb = $("tts-pdf"), pf = $("tts-pdffile");
  if (pb && pf) {
    pb.onclick = function () { err.textContent = ""; pf.click(); };
    pf.onchange = function () {
      var f = pf.files && pf.files[0]; pf.value = ""; if (!f) return;
      if (f.size > 15 * 1024 * 1024) { err.textContent = "फ़ाइल 15 MB से छोटी चुनें।"; return; }
      pb.disabled = true; err.textContent = "";
      var done = function (t, msg) {
        if (!t) { err.textContent = "इस फ़ाइल में पढ़ने लायक अक्षर नहीं मिले। साफ़ और सीधी फोटो/स्कैन लें।"; say(""); return; }
        putText(t); say(msg);
      };
      var job;
      if (/^image\//.test(f.type)) {
        job = ocr([f]).then(function (t) { done(t, "✅ फोटो का पाठ आ गया। अब ▶ दबाकर सुनें। OCR में कुछ शब्द गलत हो सकते हैं, एक बार जांच लें।"); });
      } else {
        say("📄 PDF पढ़ी जा रही है…");
        job = Promise.all([lib(), f.arrayBuffer()]).then(function (r) { return r[0].getDocument({ data: r[1] }).promise; }).then(function (doc) {
          var n = Math.min(doc.numPages, 30), out = [], i = 1;
          var next = function () {
            if (i > n) return Promise.resolve(out);
            return doc.getPage(i++).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
              out.push(tc.items.map(function (it) { return it.str + (it.hasEOL ? "\n" : " "); }).join("").replace(/[ \t]+/g, " ").trim()); return next();
            });
          };
          return next().then(function (o) {
            var t = o.join("\n\n").trim();
            if (t.replace(/\s/g, "").length > 20 * n) return done(t, "✅ " + n + " पेज का पाठ आ गया" + (doc.numPages > n ? " (पहले 30 पेज)" : "") + "। अब ▶ दबाकर सुनें। अक्षर अजीब दिखें तो PDF पुराने फ़ॉन्ट (Kruti Dev) में है।");
            var m = Math.min(doc.numPages, 5);
            return render(doc, m).then(ocr).then(function (t2) { done(t2, "✅ स्कैन PDF के " + m + " पेज पढ़े गए" + (doc.numPages > m ? " (स्कैन में पहले 5 पेज)" : "") + "। अब ▶ दबाकर सुनें। OCR में कुछ शब्द गलत हो सकते हैं।"); });
          });
        });
      }
      job.catch(function () { err.textContent = "फ़ाइल नहीं पढ़ी जा सकी। इंटरनेट जांचें या दूसरी फ़ाइल चुनें।"; say(""); }).then(function () { pb.disabled = false; });
    };
  }

  // Voice search on site search boxes
  if (SR) ["q", "exam-q", "tq"].forEach(function (id) {
    var inp = $(id); if (!inp || inp.dataset.vmic) return; inp.dataset.vmic = "1";
    var w = document.createElement("span"); w.style.cssText = "position:relative;display:block";
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp); inp.style.paddingRight = "52px";
    var MIC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', STOP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
    var b = document.createElement("button"); b.type = "button"; b.className = "x-vmic"; b.innerHTML = MIC; b.setAttribute("aria-label", "बोलकर खोजें"); b.title = "बोलकर खोजें";
    w.appendChild(b);
    var r = null;
    b.onclick = function () {
      if (r) { r.stop(); return; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      r = new SR(); r.lang = "hi-IN"; r.interimResults = true;
      b.innerHTML = STOP; b.classList.add("rec"); var ph = inp.placeholder; inp.placeholder = "बोलिए… जैसे: आधार, पैन कार्ड";
      r.onresult = function (e) { var t = ""; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; inp.value = t.replace(/[।.?]$/, ""); inp.dispatchEvent(new Event("input", { bubbles: true })); };
      r.onerror = function (e) { if (e.error === "not-allowed") alert("माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करें।"); };
      r.onend = function () { r = null; b.innerHTML = MIC; b.classList.remove("rec"); inp.placeholder = ph; };
      try { r.start(); } catch (x) { r = null; }
    };
  });
})();
