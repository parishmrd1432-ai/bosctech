// BOSC Text Reader: browser speechSynthesis with up to 10 Indian voices (device voices only, no paid API).
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  if (!$("tts-play")) return;
  var sel = $("tts-voice"), note = $("tts-note"), err = $("tts-err");
  var S = window.speechSynthesis;
  if (!S || !window.SpeechSynthesisUtterance) {
    note.hidden = false; note.textContent = "⚠️ यह ब्राउज़र बोलकर पढ़ने (Text-to-Speech) का सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।";
    sel.disabled = true; return;
  }
  var LANGS = { hi: "हिंदी", en: "English (भारत)", bn: "बांग्ला", ta: "तमिल", te: "तेलुगु", mr: "मराठी", gu: "गुजराती", kn: "कन्नड़", ml: "मलयालम", pa: "पंजाबी", ur: "उर्दू" };
  var ORDER = ["hi", "en", "bn", "mr", "gu", "pa", "ur", "ta", "te", "kn", "ml"];
  // Only names that clearly indicate gender (Microsoft/Google/Apple Indian voices).
  var FEMALE = ["swara", "kalpana", "heera", "neerja", "lekha", "veena", "aditi", "raveena", "ananya", "kavya", "aarti", "isha", "tanishaa", "shruti", "sapna", "pallavi", "vani", "gauri", "aarohi", "tanvi", "dhwani", "shreya", "sobhana", "shweta", "female"];
  var MALE = ["madhur", "hemant", "ravi", "prabhat", "rishi", "kunal", "aarav", "arjun", "rehaan", "valluvar", "mohan", "manohar", "niranjan", "gagan", "bashkar", "prabhu", "salman", "male"];
  var list = [];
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
    });
  }
  load();
  if ("onvoiceschanged" in S) S.addEventListener("voiceschanged", load);
  setTimeout(load, 800); setTimeout(load, 2500);

  function bind(id) { var r = $(id), t = $(id + "v"); r.oninput = function () { t.textContent = (+r.value).toFixed(1); }; }
  bind("tts-rate"); bind("tts-pitch");

  $("tts-play").onclick = function () {
    err.textContent = "";
    var txt = $("tts-text").value.trim();
    if (!txt) { err.textContent = "पहले कुछ टेक्स्ट लिखें।"; return; }
    if (S.paused && S.speaking) { S.resume(); return; }
    S.cancel();
    var v = list[+sel.value];
    // Split long text into sentences (Chrome stops long utterances).
    var parts = txt.match(/[^।.!?\n]+[।.!?\n]*/g) || [txt];
    parts.forEach(function (p) {
      p = p.trim(); if (!p) return;
      var u = new SpeechSynthesisUtterance(p);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = /[\u0900-\u097F]/.test(p) ? "hi-IN" : "en-IN";
      u.rate = +$("tts-rate").value; u.pitch = +$("tts-pitch").value;
      u.onerror = function (e) { if (e.error !== "interrupted" && e.error !== "canceled") err.textContent = "आवाज़ चलाने में दिक्कत: " + e.error; };
      S.speak(u);
    });
  };
  $("tts-pause").onclick = function () { if (S.speaking) { if (S.paused) S.resume(); else S.pause(); } };
  $("tts-stop").onclick = function () { S.cancel(); };
  window.addEventListener("pagehide", function () { S.cancel(); });
})();
