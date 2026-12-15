// BOSC Text Reader: browser speechSynthesis, up to 10 Indian device voices (no paid API, no recording).
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  if (!$("tts-play")) return;
  var sel = $("tts-voice"), note = $("tts-note"), err = $("tts-err"), ta = $("tts-text"), view = $("tts-view");
  var KEY = "bosc-tts";
  var pref = {}; try { pref = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} }

  // counts
  function count() {
    var t = ta.value, w = t.trim() ? t.trim().split(/\s+/).length : 0;
    $("tts-count").textContent = "अक्षर: " + t.length + " · शब्द: " + w;
  }
  ta.addEventListener("input", function () { count(); autoHint(); });
  count();
  $("tts-clear").onclick = function () { stop(); ta.value = ""; count(); ta.focus(); };
  $("tts-paste").onclick = function () {
    err.textContent = "";
    if (!navigator.clipboard || !navigator.clipboard.readText) { err.textContent = "यह ब्राउज़र सीधे पेस्ट नहीं करने देता। टेक्स्ट बॉक्स में लंबा दबाकर Paste करें।"; return; }
    navigator.clipboard.readText().then(function (t) { ta.value = ta.value ? ta.value + "\n" + t : t; count(); autoHint(); })
      .catch(function () { err.textContent = "क्लिपबोर्ड की अनुमति नहीं मिली। टेक्स्ट बॉक्स में लंबा दबाकर Paste करें।"; });
  };

  // sliders
  function bind(id, k) {
    var r = $(id), t = $(id + "v");
    if (pref[k]) r.value = pref[k];
    t.textContent = (+r.value).toFixed(1);
    r.oninput = function () { t.textContent = (+r.value).toFixed(1); pref[k] = r.value; save(); };
  }
  bind("tts-rate", "rate"); bind("tts-pitch", "pitch");

  var S = window.speechSynthesis;
  if (!S || !window.SpeechSynthesisUtterance) {
    note.hidden = false; note.textContent = "⚠️ यह ब्राउज़र बोलकर पढ़ने (Text-to-Speech) का सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।";
    sel.disabled = true; $("tts-play").disabled = true; return;
  }
  var LANGS = { hi: "हिंदी", en: "English (भारत)", bn: "बांग्ला", ta: "तमिल", te: "तेलुगु", mr: "मराठी", gu: "गुजराती", kn: "कन्नड़", ml: "मलयालम", pa: "पंजाबी", ur: "उर्दू" };
  var ORDER = ["hi", "en", "bn", "mr", "gu", "pa", "ur", "ta", "te", "kn", "ml"];
  // Gender shown only when the voice name clearly shows it.
  var FEMALE = ["swara", "kalpana", "heera", "neerja", "lekha", "veena", "aditi", "raveena", "ananya", "kavya", "aarti", "shruti", "pallavi", "vani", "gauri", "aarohi", "dhwani", "shreya", "sobhana", "shweta", "female"];
  var MALE = ["madhur", "hemant", "ravi", "prabhat", "rishi", "kunal", "aarav", "arjun", "rehaan", "valluvar", "mohan", "manohar", "niranjan", "gagan", "bashkar", "prabhu", "salman", "male"];
  var list = [], userPicked = !!pref.voice;
  function code(v) { var m = /^([a-z]{2})[-_]IN$/i.exec((v.lang || "").trim()); return m ? m[1].toLowerCase() : null; }
  function has(name, arr) { var n = name.toLowerCase(); return arr.some(function (w) { return new RegExp("(^|[^a-z])" + w + "([^a-z]|$)").test(n); }); }
  function gender(v) {
    if (has(v.name, ["female"])) return "महिला";
    if (has(v.name, ["male"])) return "पुरुष";
    if (has(v.name, FEMALE)) return "महिला";
    if (has(v.name, MALE)) return "पुरुष";
    return "";
  }
  function short(n) { return n.replace(/^(Microsoft|Google)\s+/i, "").replace(/\s*Online\s*\(Natural\)/i, "").replace(/\s*-\s*.*$/, "").trim() || n; }
  function load() {
    var all = S.getVoices() || [];
    var ind = all.filter(function (v) { var c = code(v); return c && LANGS[c]; });
    ind.sort(function (a, b) {
      var d = ORDER.indexOf(code(a)) - ORDER.indexOf(code(b)); if (d) return d;
      return (b.localService ? 0 : 1) - (a.localService ? 0 : 1) || a.name.localeCompare(b.name);
    });
    list = ind.slice(0, 10);
    sel.innerHTML = "";
    if (!list.length) {
      var o = document.createElement("option"); o.value = ""; o.textContent = all.length ? "डिफ़ॉल्ट आवाज़" : "आवाज़ लोड हो रही है…"; sel.appendChild(o);
      if (all.length) {
        note.hidden = false;
        note.textContent = "⚠️ इस डिवाइस में कोई भारतीय आवाज़ इंस्टॉल नहीं है। Android: Settings → Text-to-speech → Google TTS (Speech Recognition & Synthesis) → Install voice data → हिंदी आवाज़ इंस्टॉल करें। Windows: Settings → Time & Language → Speech → Add voices → Hindi (India)। फिर पेज रिफ्रेश करें।";
      }
      return;
    }
    note.hidden = true;
    list.forEach(function (v, i) {
      var o = document.createElement("option"); o.value = String(i);
      var g = gender(v);
      o.textContent = short(v.name) + " – " + LANGS[code(v)] + (g ? " (" + g + ")" : "");
      sel.appendChild(o);
      if (pref.voice && v.name === pref.voice) sel.value = String(i);
    });
    autoHint();
  }
  load();
  if ("onvoiceschanged" in S) S.addEventListener("voiceschanged", load);
  setTimeout(load, 800); setTimeout(load, 2500);
  sel.onchange = function () { var v = list[+sel.value]; if (v) { pref.voice = v.name; userPicked = true; save(); } };

  // Language hint: Devanagari text -> Hindi voice, Latin text -> en-IN (only until user picks a voice).
  function autoHint() {
    if (userPicked || !list.length) return;
    var t = ta.value, dev = (t.match(/[\u0900-\u097F]/g) || []).length, lat = (t.match(/[A-Za-z]/g) || []).length;
    if (!dev && !lat) return;
    var want = dev >= lat ? "hi" : "en", cur = list[+sel.value];
    if (cur && code(cur) === want) return;
    for (var i = 0; i < list.length; i++) if (code(list[i]) === want) { sel.value = String(i); return; }
  }

  // Playback: sentence chunks + highlight
  var spans = [], run = 0;
  function mark(i) { spans.forEach(function (s, j) { s.classList.toggle("on", j === i); }); if (spans[i]) spans[i].scrollIntoView({ block: "nearest" }); }
  function stop() { run++; S.cancel(); mark(-1); $("tts-pause").textContent = "⏸ रोकें"; }
  function split(txt) {
    var out = [];
    (txt.match(/[^।॥.!?\n]+[।॥.!?]*\s*|\n+/g) || [txt]).forEach(function (p) {
      p = p.trim(); if (!p) return;
      while (p.length > 220) { var k = p.lastIndexOf(" ", 220); if (k < 80) k = 220; out.push(p.slice(0, k)); p = p.slice(k).trim(); }
      if (p) out.push(p);
    });
    return out;
  }
  $("tts-play").onclick = function () {
    err.textContent = "";
    var txt = ta.value.trim();
    if (!txt) { err.textContent = "पहले कुछ टेक्स्ट लिखें।"; return; }
    if (S.paused && S.speaking) { S.resume(); $("tts-pause").textContent = "⏸ रोकें"; return; }
    stop();
    var my = run, parts = split(txt), v = list[+sel.value];
    view.innerHTML = ""; spans = parts.map(function (p) { var s = document.createElement("span"); s.textContent = p + " "; view.appendChild(s); return s; });
    view.hidden = false;
    var rate = +$("tts-rate").value, pitch = +$("tts-pitch").value;
    // Speak one chunk at a time (Chrome cuts long utterances).
    (function next(i) {
      if (my !== run || i >= parts.length) { if (my === run) mark(-1); return; }
      var u = new SpeechSynthesisUtterance(parts[i]);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = /[\u0900-\u097F]/.test(parts[i]) ? "hi-IN" : "en-IN";
      u.rate = rate; u.pitch = pitch;
      u.onstart = function () { if (my === run) mark(i); };
      u.onend = function () { next(i + 1); };
      u.onerror = function (e) { if (e.error !== "interrupted" && e.error !== "canceled") { err.textContent = "आवाज़ चलाने में दिक्कत: " + e.error; } };
      S.speak(u);
    })(0);
  };
  $("tts-pause").onclick = function () {
    if (!S.speaking) return;
    if (S.paused) { S.resume(); this.textContent = "⏸ रोकें"; } else { S.pause(); this.textContent = "▶ फिर से चलाएँ"; }
  };
  $("tts-stop").onclick = stop;
  window.addEventListener("pagehide", function () { S.cancel(); });
})();
