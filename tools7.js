// BOSC tools batch 7: PDF password remover, OCR, Kruti Dev <-> Unicode, Santali script converter + Hindi->Santali, IFSC, amount in words, Google Translate button.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var B = window.BT;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var copy = function (ta, btn) { ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).catch(function () { document.execCommand("copy"); }); var t = btn.textContent; btn.textContent = "✅ कॉपी हो गया"; setTimeout(function () { btn.textContent = t; }, 1500); };
  var speak = function (text) {
    var t = $("tts-text"); if (!t || !text.trim()) return;
    t.value = text; t.dispatchEvent(new Event("input"));
    var c = document.querySelector('#tool-grid [data-tool="tts"] button'); if (c) c.click();
    setTimeout(function () { var p = $("tts-play"); if (p) p.click(); }, 300);
  };

  // ---------- Google Translate (header button, no extra load) ----------
  var gt = $("x-gt");
  if (gt) gt.onclick = function (e) {
    e.stopPropagation();
    var m = $("x-gt-menu");
    if (m) { m.remove(); return; }
    m = document.createElement("div"); m.id = "x-gt-menu";
    m.style.cssText = "position:fixed;top:64px;right:10px;z-index:9999;background:#fff;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.2);padding:8px;display:grid;gap:4px;min-width:180px";
    var L = [["hi", "हिन्दी"], ["en", "English"], ["sat", "ᱥᱟᱱᱛᱟᱲᱤ (ओल चिकी)"], ["sat-Latn", "Santali (Roman)"], ["bn", "বাংলা"], ["or", "ଓଡ଼ିଆ"], ["ur", "اردو"]];
    var host = location.hostname.replace(/-/g, "--").replace(/\./g, "-");
    m.innerHTML = '<b style="font-size:13px;padding:4px 6px">🌐 Google Translate</b>' + L.map(function (l) {
      return '<a target="_blank" rel="noopener" style="padding:8px 10px;border-radius:8px;text-decoration:none;color:#3b2a8a;background:#f4f1ff" href="https://' + host + '.translate.goog' + location.pathname + '?_x_tr_sl=auto&_x_tr_tl=' + l[0] + '&_x_tr_hl=hi">' + l[1] + "</a>";
    }).join("");
    document.body.appendChild(m);
    setTimeout(function () { document.addEventListener("click", function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("click", h); } }); }, 0);
  };

  // ---------- PDF password remover ----------
  if ($("pu-go") && B) $("pu-go").onclick = function () {
    var out = $("pu-out"), f = $("pu-file").files[0], pw = $("pu-pw").value;
    if (!f) return B.say(out, "पहले PDF चुनें।");
    var btn = this; btn.disabled = true; B.say(out, "PDF खुल रही है…");
    B.readBuf(f).then(function (buf) { return B.openPdf(buf, pw); }).then(function (doc) {
      return B.pdflib().then(function (P) { return P.PDFDocument.create(); }).then(function (nd) {
        var i = 1;
        function next() {
          if (i > doc.numPages) return nd.save();
          B.say(out, "पेज " + i + " / " + doc.numPages + " बन रहा है…");
          return doc.getPage(i).then(function (pg) {
            var vp1 = pg.getViewport({ scale: 1 });
            return B.renderPage(doc, i, 2.2).then(function (c) { return B.jpeg(c, 0.9); }).then(function (jb) {
              return nd.embedJpg(jb).then(function (img) { var p = nd.addPage([vp1.width, vp1.height]); p.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height }); i++; return next(); });
            });
          });
        }
        return next();
      });
    }).then(function (bytes) {
      B.say(out, "✅ बिना पासवर्ड PDF तैयार (" + B.kb(bytes.length) + ")");
      B.dl(out, bytes, "application/pdf", f.name.replace(/\.pdf$/i, "") + "-unlocked.pdf", "⬇️ PDF डाउनलोड करें");
    }).catch(function (e) { B.fail(out, e); }).then(function () { btn.disabled = false; });
  };

  // ---------- OCR (tesseract loads only on click) ----------
  var tP = null;
  function tess() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tP) return tP;
    tP = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload = function () { ok(window.Tesseract); }; s.onerror = function () { tP = null; no(new Error("OCR लोड नहीं हुआ, इंटरनेट जांचें।")); }; document.head.appendChild(s); });
    return tP;
  }
  window.boscTess = tess;
  if ($("ocr-go")) {
    $("ocr-go").onclick = function () {
      var f = $("ocr-file").files[0], msg = $("ocr-msg"), btn = this;
      if (!f) { msg.textContent = "पहले फोटो चुनें।"; return; }
      btn.disabled = true; msg.textContent = "OCR तैयार हो रहा है… (पहली बार थोड़ा समय)";
      tess().then(function (T) { return T.createWorker($("ocr-lang").value, 1, { logger: function (l) { if (l.status === "recognizing text") msg.textContent = "पढ़ा जा रहा है… " + Math.round(l.progress * 100) + "%"; } }); })
        .then(function (w) { return w.recognize(f).then(function (r) { w.terminate(); return r.data.text; }); })
        .then(function (t) { $("ocr-out").value = (t || "").trim(); msg.textContent = t && t.trim() ? "✅ हो गया। एक बार जांच लें।" : "कोई अक्षर नहीं मिला। साफ़ फोटो लें।"; })
        .catch(function (e) { msg.textContent = "⚠️ " + (e.message || "OCR नहीं हो सका।"); })
        .then(function () { btn.disabled = false; });
    };
    $("ocr-copy").onclick = function () { copy($("ocr-out"), this); };
    $("ocr-read").onclick = function () { speak($("ocr-out").value); };
  }

  // ---------- Kruti Dev 010 <-> Unicode ----------
  var KP = [["ñ","॰"],["Q+Z","QZ+"],["sas","sa"],["aa","a"],[")Z","र्द्ध"],["ZZ","Z"],
    ["å","०"],["ƒ","१"],["„","२"],["…","३"],["†","४"],["‡","५"],["ˆ","६"],["‰","७"],["Š","८"],["‹","९"],
    ["¶+","फ़्"],["d+","क़"],["[+k","ख़"],["[+","ख़्"],["x+","ग़"],["T+","ज़्"],["t+","ज़"],["M+","ड़"],["<+","ढ़"],["Q+","फ़"],[";+","य़"],["j+","ऱ"],["u+","ऩ"],
    ["Ùk","त्त"],["Ù","त्त्"],["ä","क्त"],["–","दृ"],["—","कृ"],["é","न्न"],["™","न्न्"],["=kk","=k"],["f=k","f="],
    ["à","ह्न"],["á","ह्य"],["â","हृ"],["ã","ह्म"],["ºz","ह्र"],["º","ह्"],["í","द्द"],["{k","क्ष"],["{","क्ष्"],["=","त्र"],["«","त्र्"],
    ["Nî","छ्य"],["Vî","ट्य"],["Bî","ठ्य"],["Mî","ड्य"],["<î","ढ्य"],["|","द्य"],["K","ज्ञ"],["}","द्व"],["J","श्र"],["Vª","ट्र"],["Mª","ड्र"],["<ª","ढ्र"],["Nª","छ्र"],["Ø","क्र"],["Ý","फ्र"],["nzZ","र्द्र"],["æ","द्र"],["ç","प्र"],["Á","प्र"],["xz","ग्र"],["#","रु"],[":","रू"],
    ["v‚","ऑ"],["vks","ओ"],["vkS","औ"],["vk","आ"],["v","अ"],["b±","ईं"],["bZ","ई"],["Ã","ई"],["b","इ"],["m","उ"],["Å","ऊ"],[",s","ऐ"],[",","ए"],["_","ऋ"],
    ["ô","क्क"],["d","क"],["Dk","क"],["D","क्"],["[k","ख"],["[","ख्"],["x","ग"],["Xk","ग"],["X","ग्"],["?k","घ"],["Ä","घ"],["?","घ्"],["³","ङ"],
    ["p","च"],["Pk","च"],["P","च्"],["N","छ"],["t","ज"],["Tk","ज"],["T","ज्"],[">","झ"],["÷","झ्"],["¥","ञ"],
    ["ê","ट्ट"],["ë","ट्ठ"],["V","ट"],["B","ठ"],["ì","ड्ड"],["ï","ड्ढ"],["M","ड"],["<","ढ"],[".k","ण"],[".","ण्"],
    ["r","त"],["Rk","त"],["R","त्"],["Fk","थ"],["F","थ्"],[")","द्ध"],["n","द"],["/k","ध"],["èk","ध"],["/","ध्"],["è","ध्"],
    ["u","न"],["Uk","न"],["U","न्"],["i","प"],["Ik","प"],["I","प्"],["Q","फ"],["¶","फ्"],["c","ब"],["Ck","ब"],["C","ब्"],["Hk","भ"],["H","भ्"],["e","म"],["Ek","म"],["E","म्"],
    [";","य"],["¸","य्"],["j","र"],["y","ल"],["Yk","ल"],["Y","ल्"],["G","ळ"],["o","व"],["Ok","व"],["O","व्"],
    ["'k","श"],["'","श्"],["\"k","ष"],["\"","ष्"],["l","स"],["Lk","स"],["L","स्"],["g","ह"],
    ["È","ीं"],["z","्र"],["Ó","्य"],["î","्य"],["‚","ॉ"],["ks","ो"],["kS","ौ"],["k","ा"],["h","ी"],["q","ु"],["w","ू"],["`","ृ"],["s","े"],["S","ै"],["a","ं"],["¡","ँ"],["%","ः"],["W","ॅ"],["·","ऽ"],["~","्"],["+","़"],
    ["\\","?"],["^","‘"],["*","’"],["Þ","“"],["ß","”"],["(",";"],["¼","("],["½",")"],["¿","{"],["À","}"],["¾","="],["A","।"],["-","."],["&","-"],["]",","],["@","/"]];
  var CL = "[\\u0915-\\u0939\\u0958-\\u095F]\\u093C?";
  var K2U = KP.slice().sort(function (a, b) { return b[0].length - a[0].length; });
  var U2K = []; var seenU = {};
  KP.forEach(function (p) { if (!seenU[p[1]] && !/^[a-zA-Z=\[\]]+$/.test(p[1]) && !/[fZ]/.test(p[1])) { seenU[p[1]] = 1; U2K.push([p[1], p[0]]); } });
  U2K.sort(function (a, b) { return b[0].length - a[0].length; });
  function rep(t, list) {
    var out = "", i = 0;
    while (i < t.length) {
      var hit = null;
      for (var k = 0; k < list.length; k++) { var key = list[k][0]; if (key && t.substr(i, key.length) === key) { hit = list[k]; break; } }
      if (hit) { out += hit[1]; i += hit[0].length; } else { out += t[i]; i++; }
    }
    return out;
  }
  function k2u(t) {
    var s = rep(t, K2U);
    s = s.replace(new RegExp("f((?:" + CL + "\u094D)*" + CL + ")", "g"), "$1\u093F");
    s = s.replace(new RegExp("((?:" + CL + "\u094D)*" + CL + ")([\u093E-\u094C\u0902\u0901]*)Z", "g"), "र्$1$2");
    return s.replace(/\u093E\u0947/g, "ो").replace(/\u093E\u0948/g, "ौ");
  }
  function u2k(t) {
    var s = t.replace(new RegExp("र्((?:" + CL + "\u094D)*" + CL + ")([\u093E-\u094C\u0902\u0901]*)", "g"), "$1$2Z");
    s = s.replace(new RegExp("((?:" + CL + "\u094D)*" + CL + ")\u093F", "g"), "f$1");
    return rep(s, U2K);
  }
  window.boscKruti = { k2u: k2u, u2k: u2k };
  if ($("kr-k2u")) {
    $("kr-k2u").onclick = function () { $("kr-out").value = k2u($("kr-in").value); };
    $("kr-u2k").onclick = function () { $("kr-out").value = u2k($("kr-in").value); };
    $("kr-copy").onclick = function () { copy($("kr-out"), this); };
  }

  // ---------- Santali: Devanagari -> Roman / Ol Chiki ----------
  var SC = { "क": ["k", "ᱠ"], "ख": ["kh", "ᱠᱷ"], "ग": ["g", "ᱜ"], "घ": ["gh", "ᱜᱷ"], "ङ": ["ṅ", "ᱝ"], "च": ["c", "ᱪ"], "छ": ["ch", "ᱪᱷ"], "ज": ["j", "ᱡ"], "झ": ["jh", "ᱡᱷ"], "ञ": ["ñ", "ᱧ"],
    "ट": ["ṭ", "ᱴ"], "ठ": ["ṭh", "ᱴᱷ"], "ड": ["ḍ", "ᱰ"], "ढ": ["ḍh", "ᱰᱷ"], "ण": ["ṇ", "ᱬ"], "त": ["t", "ᱛ"], "थ": ["th", "ᱛᱷ"], "द": ["d", "ᱫ"], "ध": ["dh", "ᱫᱷ"], "न": ["n", "ᱱ"],
    "प": ["p", "ᱯ"], "फ": ["ph", "ᱯᱷ"], "ब": ["b", "ᱵ"], "भ": ["bh", "ᱵᱷ"], "म": ["m", "ᱢ"], "य": ["y", "ᱭ"], "र": ["r", "ᱨ"], "ल": ["l", "ᱞ"], "व": ["w", "ᱣ"], "श": ["s", "ᱥ"], "ष": ["s", "ᱥ"], "स": ["s", "ᱥ"], "ह": ["h", "ᱦ"],
    "ड़": ["ṛ", "ᱲ"], "ढ़": ["ṛh", "ᱲᱷ"], "क़": ["k", "ᱠ"], "ख़": ["kh", "ᱠᱷ"], "ग़": ["g", "ᱜ"], "ज़": ["j", "ᱡ"], "फ़": ["ph", "ᱯᱷ"], "य़": ["y", "ᱭ"] };
  var SV = { "अ": ["o", "ᱚ"], "आ": ["a", "ᱟ"], "इ": ["i", "ᱤ"], "ई": ["i", "ᱤ"], "उ": ["u", "ᱩ"], "ऊ": ["u", "ᱩ"], "ए": ["e", "ᱮ"], "ऐ": ["ai", "ᱟᱤ"], "ओ": ["o", "ᱳ"], "औ": ["au", "ᱟᱩ"], "ऋ": ["ri", "ᱨᱤ"], "ऑ": ["o", "ᱚ"] };
  var SM = { "ा": "आ", "ि": "इ", "ी": "ई", "ु": "उ", "ू": "ऊ", "े": "ए", "ै": "ऐ", "ो": "ओ", "ौ": "औ", "ृ": "ऋ", "ॉ": "ऑ" };
  var DIG = "०१२३४५६७८९", OLD = "᱐᱑᱒᱓᱔᱕᱖᱗᱘᱙";
  function devTo(t, ix) {
    t = t.normalize("NFC").replace(/[\u0958-\u095F]/g, function (c) { return c.normalize("NFD"); });
    var a = Array.from(t), o = "", i = 0;
    var isL = function (c) { return c && /[\u0900-\u094F]/.test(c); };
    while (i < a.length) {
      var c = a[i], n = a[i + 1];
      var cc = n === "\u093C" && SC[c + "\u093C"] ? c + "\u093C" : (n === "\u093C" && SC[c] ? c : null);
      if (cc || SC[c]) {
        var key = cc || c; if (cc) i++;
        o += SC[key] ? SC[key][ix] : SC[c][ix];
        var nx = a[i + 1];
        if (nx === "\u094D") { i += 2; continue; }
        if (SM[nx]) { var v = SV[SM[nx]][ix]; i += 2; if (a[i] === "\u093C") { v += ix ? "ᱹ" : "\u0323"; i++; } o += v; continue; }
        if (isL(nx) || nx === "\u0902" || nx === "\u0901") o += ix ? "ᱚ" : "o";
        i++; continue;
      }
      if (SV[c]) { var w = SV[c][ix]; i++; if (a[i] === "\u093C") { w += ix ? "ᱹ" : "\u0323"; i++; } o += w; continue; }
      if (c === "\u0902" || c === "\u0901") { o += ix ? "ᱸ" : "ṅ"; i++; continue; }
      if (c === "\u0903") { o += ix ? "ᱷ" : "h"; i++; continue; }
      if (c === "।" || c === "॥") { o += ix ? "᱾" : "."; i++; continue; }
      var d = DIG.indexOf(c); if (d > -1) { o += ix ? OLD[d] : String(d); i++; continue; }
      if (c === "\u093C" || c === "\u094D") { i++; continue; }
      o += c; i++;
    }
    return ix ? o : o.normalize("NFC");
  }
  var o2d = function (t) { return window.boscOlToDev ? window.boscOlToDev(t) : t; };
  window.boscSantali = { devToRoman: function (t) { return devTo(o2d(t), 0); }, devToOl: function (t) { return devTo(t, 1); } };
  if ($("st-dev")) {
    var sin = $("st-in"), sout = $("st-out"), smsg = $("st-msg");
    $("st-dev").onclick = function () { sout.value = o2d(sin.value); smsg.textContent = ""; };
    $("st-ol").onclick = function () { sout.value = devTo(o2d(sin.value), 1); smsg.textContent = "स्वचालित लिपि बदलाव, एक बार जांच लें।"; };
    $("st-rom").onclick = function () { sout.value = devTo(o2d(sin.value), 0); smsg.textContent = "स्वचालित लिपि बदलाव, एक बार जांच लें।"; };
    $("st-copy").onclick = function () { copy(sout, this); };
    $("st-read").onclick = function () {
      var t = o2d(sout.value || sin.value); if (!t.trim()) return;
      var b = document.querySelector('#tts-mode [data-m="sat"]'); if (b) b.click(); speak(t);
    };
    $("st-hi").onclick = function () {
      var t = sin.value.trim(); if (!t) { smsg.textContent = "पहले हिन्दी टेक्स्ट लिखें।"; return; }
      var btn = this; btn.disabled = true; smsg.textContent = "अनुवाद हो रहा है…";
      fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=hi&tl=sat&dt=t&q=" + encodeURIComponent(t.slice(0, 4000)))
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          var ol = (j[0] || []).map(function (x) { return x[0]; }).join("");
          if (!ol) throw 0;
          sout.value = o2d(ol) + "\n\n" + ol; smsg.textContent = "✅ संताली (देवनागरी) और नीचे ओल चिकी में। मशीन अनुवाद है, एक बार जांच लें।";
        })
        .catch(function () {
          smsg.innerHTML = 'सीधा अनुवाद नहीं हो सका। <a class="link" target="_blank" rel="noopener" href="https://translate.google.com/?sl=hi&tl=sat&op=translate&text=' + encodeURIComponent(t.slice(0, 4000)) + '">Google Translate में खोलें</a>, ओल चिकी नतीजा कॉपी करके ऊपर डालें और "→ देवनागरी" दबाएँ।';
        })
        .then(function () { btn.disabled = false; });
    };
  }

  // ---------- IFSC ----------
  if ($("if-go")) {
    var go = function () {
      var c = $("if-code").value.trim().toUpperCase(), out = $("if-out");
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(c)) { out.innerHTML = '<p class="x-error">सही IFSC डालें: 4 अक्षर + 0 + 6 अक्षर/अंक (जैसे SBIN0000001)।</p>'; return; }
      out.innerHTML = '<p class="x-count">खोज रहे हैं…</p>';
      fetch("https://ifsc.razorpay.com/" + c).then(function (r) { if (r.status === 404) throw new Error("404"); if (!r.ok) throw new Error("net"); return r.json(); })
        .then(function (d) {
          var yn = function (v) { return v ? "✅" : "❌"; };
          var rows = [["बैंक", d.BANK], ["ब्रांच", d.BRANCH], ["पता", d.ADDRESS], ["ज़िला / राज्य", (d.DISTRICT || "") + ", " + (d.STATE || "")], ["IFSC", d.IFSC], ["MICR", d.MICR || "—"], ["सुविधा", "UPI " + yn(d.UPI) + " · NEFT " + yn(d.NEFT) + " · RTGS " + yn(d.RTGS) + " · IMPS " + yn(d.IMPS)]];
          out.innerHTML = '<table style="width:100%;border-collapse:collapse;margin-top:8px">' + rows.map(function (r) { return '<tr><th style="text-align:left;padding:6px;border-bottom:1px solid #eee;width:34%">' + r[0] + '</th><td style="padding:6px;border-bottom:1px solid #eee">' + esc(r[1]) + "</td></tr>"; }).join("") + "</table>";
          var cp = document.createElement("button"); cp.className = "btn"; cp.type = "button"; cp.textContent = "📋 जानकारी कॉपी करें";
          cp.onclick = function () { var txt = rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n"); if (navigator.clipboard) navigator.clipboard.writeText(txt); cp.textContent = "✅ कॉपी हो गया"; };
          out.appendChild(cp);
        })
        .catch(function (e) { out.innerHTML = '<p class="x-error">' + (e.message === "404" ? "यह IFSC नहीं मिला। कोड दोबारा जांचें।" : "जानकारी नहीं मिल सकी। इंटरनेट जांचें।") + "</p>"; });
    };
    $("if-go").onclick = go;
    $("if-code").addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
  }

  // ---------- Amount in words (Indian system) ----------
  var HI = "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पंचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे".split(" ");
  var E1 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), ET = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function e99(n) { return n < 20 ? E1[n] : ET[Math.floor(n / 10)] + (n % 10 ? "-" + E1[n % 10] : ""); }
  function words(n, hi) {
    if (n === 0) return hi ? HI[0] : "zero";
    var U = hi ? [["करोड़", 1e7], ["लाख", 1e5], ["हज़ार", 1e3], ["सौ", 100]] : [["crore", 1e7], ["lakh", 1e5], ["thousand", 1e3], ["hundred", 100]];
    var p = [];
    if (n >= 1e9 * 100) return null;
    var cr = Math.floor(n / 1e7); if (cr) { p.push(words(cr, hi) + " " + U[0][0]); n %= 1e7; }
    for (var k = 1; k < 4; k++) { var q = Math.floor(n / U[k][1]); if (q) { p.push((hi ? HI[q] : e99(q)) + " " + U[k][0]); n %= U[k][1]; } }
    if (n) p.push(hi ? HI[n] : (p.length ? "and " : "") + e99(n));
    return p.join(" ");
  }
  if ($("aw-n")) $("aw-n").addEventListener("input", function () {
    var out = $("aw-out"), v = this.value.replace(/[,\s₹]/g, "");
    if (!v) { out.innerHTML = ""; return; }
    if (!/^\d{1,13}(\.\d{0,2})?$/.test(v)) { out.innerHTML = '<p class="x-error">सिर्फ़ अंक लिखें (पैसे के लिए दशमलव के बाद 2 अंक)।</p>'; return; }
    var r = Math.floor(+v), ps = Math.round((+v - r) * 100);
    var hi = "रुपये " + words(r, true) + (ps ? " और " + HI[ps] + " पैसे" : "") + " मात्र";
    var en = "Rupees " + words(r, false) + (ps ? " and " + e99(ps) + " paise" : "") + " only";
    en = en.replace(/(^|\s)([a-z])/g, function (m, s, c) { return s + c.toUpperCase(); });
    var fmt = r.toLocaleString("en-IN") + (ps ? "." + String(ps).padStart(2, "0") : "");
    out.innerHTML = '<p class="x-count">₹ ' + fmt + '</p><div class="x-field"><label>हिन्दी</label><textarea class="x-input" rows="2" id="aw-hi" readonly></textarea></div><div class="x-field"><label>English</label><textarea class="x-input" rows="2" id="aw-en" readonly></textarea></div><div class="links"><button class="btn" type="button" id="aw-ch">📋 हिन्दी कॉपी</button><button class="btn" type="button" id="aw-ce">📋 English कॉपी</button></div>';
    $("aw-hi").value = hi; $("aw-en").value = en;
    $("aw-ch").onclick = function () { copy($("aw-hi"), this); }; $("aw-ce").onclick = function () { copy($("aw-en"), this); };
  });
})();
