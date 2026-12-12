// BOSC tools batch 4: salary slip, typing test, visiting card, stamp maker, agreement format, cover letter.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var B = window.BT;
  if (!B || !$("sl-go")) return;
  var say = B.say, dl = B.dl, wc = B.whiteCanvas;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function doPrint(html) { var p = $("x-print"); p.innerHTML = html; window.print(); }
  function v(id) { return ($(id).value || "").trim(); }
  function n(id) { return Math.max(0, parseFloat($(id).value) || 0); }
  function rs(x) { return "₹" + x.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function toBlob(c, t, q) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); }
  function words(num) {
    num = Math.round(num);
    if (!num) return "Zero";
    var a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    var t = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    function two(x) { return x < 20 ? a[x] : t[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : ""); }
    function three(x) { return (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") + (x % 100 ? two(x % 100) : ""); }
    var out = [], cr = Math.floor(num / 1e7); num %= 1e7;
    if (cr) out.push(words(cr) + " Crore");
    var l = Math.floor(num / 1e5); num %= 1e5; if (l) out.push(two(l) + " Lakh");
    var th = Math.floor(num / 1000); num %= 1000; if (th) out.push(two(th) + " Thousand");
    if (num) out.push(three(num));
    return out.join(" ");
  }
  B.words = words;

  // ---------- Salary Slip ----------
  function slipHtml() {
    var e = [["Basic", n("sl-basic")], ["DA", n("sl-da")], ["HRA", n("sl-hra")], ["Conveyance", n("sl-conv")], ["Other Allowance", n("sl-oth")]];
    var pf = $("sl-autopf").checked ? Math.round((n("sl-basic") + n("sl-da")) * 0.12) : n("sl-pf");
    if ($("sl-autopf").checked) $("sl-pf").value = pf;
    var d = [["Provident Fund", pf], ["ESI", n("sl-esi")], ["Professional Tax", n("sl-pt")], ["TDS", n("sl-tds")], ["Other / Advance", n("sl-od")]];
    var te = e.reduce(function (s, x) { return s + x[1]; }, 0), td = d.reduce(function (s, x) { return s + x[1]; }, 0), net = te - td;
    var m = v("sl-month"), month = m ? new Date(m + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "";
    var rows = "", E = e.filter(function (x) { return x[1]; }), D = d.filter(function (x) { return x[1]; });
    for (var i = 0; i < Math.max(E.length, D.length, 1); i++) {
      rows += "<tr><td>" + (E[i] ? E[i][0] : "") + "</td><td class=\"r\">" + (E[i] ? rs(E[i][1]) : "") + "</td><td>" + (D[i] ? D[i][0] : "") + "</td><td class=\"r\">" + (D[i] ? rs(D[i][1]) : "") + "</td></tr>";
    }
    return { net: net, html: "<div class=\"sheet\"><h1 class=\"c\">" + esc(v("sl-co") || "Company Name") + "</h1><p class=\"c\">" + esc(v("sl-addr")) + "</p>" +
      "<h2 class=\"c\">Salary Slip" + (month ? " — " + month : "") + "</h2>" +
      "<table><tr><td>Employee Name</td><td>" + esc(v("sl-name")) + "</td><td>Employee ID</td><td>" + esc(v("sl-id")) + "</td></tr>" +
      "<tr><td>Designation</td><td>" + esc(v("sl-des")) + "</td><td>Days Paid</td><td>" + esc(v("sl-days")) + "</td></tr>" +
      "<tr><td>Bank A/c</td><td>" + (v("sl-bank") ? "XXXX" + esc(v("sl-bank")) : "") + "</td><td>PAN / UAN</td><td>" + esc(v("sl-pan")) + "</td></tr></table>" +
      "<table><tr><th>Earnings</th><th class=\"r\">Amount</th><th>Deductions</th><th class=\"r\">Amount</th></tr>" + rows +
      "<tr><th>Total Earnings</th><th class=\"r\">" + rs(te) + "</th><th>Total Deductions</th><th class=\"r\">" + rs(td) + "</th></tr>" +
      "<tr><th colspan=\"3\">Net Pay</th><th class=\"r\">" + rs(net) + "</th></tr></table>" +
      "<p><b>Net Pay in words:</b> Rupees " + words(net) + " Only</p>" +
      "<div class=\"top\" style=\"margin-top:40pt\"><span>Employee Signature</span><span>Authorised Signatory</span></div></div>" };
  }
  $("sl-go").addEventListener("click", function () {
    var out = $("sl-out");
    if (!v("sl-name") || !n("sl-basic")) return say(out, "कर्मचारी का नाम और Basic लिखें।");
    var s = slipHtml();
    out.innerHTML = "<p class=\"x-count\">कुल वेतन (Net): <b>" + rs(s.net) + "</b><br>Rupees " + words(s.net) + " Only</p>";
    var b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = "🖨️ प्रिंट / PDF सेव";
    b.addEventListener("click", function () { doPrint(slipHtml().html); }); out.appendChild(b);
  });

  // ---------- Typing Test ----------
  var PASS = {
    en: [
      "Every morning the small shop near the bus stand opens before the tea stalls. People come with forms, photos and questions, and the operator helps each one with patience. Some need a certificate, some want to pay a bill, and some only want to know the right office to visit. Clear work and honest advice bring them back again and again.",
      "Typing well is not about speed alone. A good typist keeps the eyes on the text, the fingers on the home row and the mind calm. Mistakes slow you down more than a steady pace does, so begin slowly, type every word correctly, and let the speed grow with daily practice of fifteen minutes.",
      "Digital services have reached the villages faster than anyone expected. Farmers check their land records, students fill exam forms and families receive pension money in their bank accounts. Still, many people need a trusted helper who can read the screen, explain the rules and finish the work without errors."
    ],
    hi: [
      "हर सुबह बस स्टैंड के पास की छोटी दुकान चाय की दुकानों से पहले खुल जाती है। लोग फॉर्म, फोटो और सवाल लेकर आते हैं और संचालक सबकी बात धैर्य से सुनता है। किसी को प्रमाण पत्र चाहिए, किसी को बिल भरना है और कोई बस यह जानना चाहता है कि किस दफ़्तर में जाना है।",
      "अच्छी टाइपिंग सिर्फ तेज़ी का नाम नहीं है। अच्छा टाइपिस्ट नज़र लिखे हुए पाठ पर रखता है, उंगलियाँ अपनी जगह पर और मन शांत रखता है। गलतियाँ रफ़्तार को ज़्यादा धीमा करती हैं, इसलिए शुरुआत आराम से करें और रोज़ पंद्रह मिनट अभ्यास करें।",
      "डिजिटल सेवाएँ गाँवों तक उम्मीद से जल्दी पहुँच गई हैं। किसान ज़मीन का रिकॉर्ड देखते हैं, छात्र परीक्षा फॉर्म भरते हैं और परिवारों को पेंशन सीधे बैंक खाते में मिलती है। फिर भी बहुत लोगों को ऐसे भरोसेमंद साथी की ज़रूरत है जो नियम समझा सके।"
    ]
  };
  var TY = { t0: 0, timer: 0, done: false };
  function tySrc() {
    var p = PASS[$("ty-lang").value][+$("ty-p").value], typed = $("ty-in").value, h = "";
    for (var i = 0; i < p.length; i++) {
      var ch = esc(p[i]);
      h += i < typed.length ? (typed[i] === p[i] ? "<span class=\"ok\">" + ch + "</span>" : "<span class=\"bad\">" + ch + "</span>") : (i === typed.length ? "<span class=\"cur\">" + ch + "</span>" : ch);
    }
    $("ty-src").innerHTML = h;
  }
  function tyStats(final) {
    var p = PASS[$("ty-lang").value][+$("ty-p").value], typed = $("ty-in").value, ok = 0;
    for (var i = 0; i < typed.length; i++) if (typed[i] === p[i]) ok++;
    var mins = Math.max(1 / 60, (Date.now() - TY.t0) / 60000), total = +$("ty-time").value;
    var gross = Math.round(typed.length / 5 / mins), net = Math.round(ok / 5 / mins), acc = typed.length ? Math.round(ok * 100 / typed.length) : 0;
    var left = Math.max(0, total - Math.floor((Date.now() - TY.t0) / 1000));
    $("ty-live").textContent = "बचा समय: " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " · स्पीड: " + net + " WPM · सटीकता: " + acc + "%";
    if (final) $("ty-out").innerHTML = "<p class=\"x-count\"><b>नतीजा</b><br>Net स्पीड: " + net + " WPM (Gross " + gross + ")<br>सटीकता: " + acc + "%<br>सही अक्षर: " + ok + " / " + typed.length + "</p>";
  }
  function tyEnd() { clearInterval(TY.timer); TY.done = true; $("ty-in").readOnly = true; tyStats(true); }
  function tyReset() { clearInterval(TY.timer); TY.t0 = 0; TY.done = false; $("ty-in").value = ""; $("ty-in").readOnly = false; $("ty-out").innerHTML = ""; $("ty-live").textContent = "समय: —"; tySrc(); }
  $("ty-in").addEventListener("input", function () {
    if (TY.done) return;
    if (!TY.t0) { TY.t0 = Date.now(); TY.timer = setInterval(function () { tyStats(); if (Date.now() - TY.t0 >= +$("ty-time").value * 1000) tyEnd(); }, 500); }
    tySrc();
    if (this.value.length >= PASS[$("ty-lang").value][+$("ty-p").value].length) tyEnd();
  });
  $("ty-in").addEventListener("paste", function (e) { e.preventDefault(); });
  ["ty-lang", "ty-p", "ty-time"].forEach(function (id) { $(id).addEventListener("change", tyReset); });
  $("ty-reset").addEventListener("click", tyReset);
  tySrc();

  // ---------- Visiting Card ----------
  function vcDraw(logo, dpi) {
    var px = function (m) { return m / 25.4 * dpi; }, W = px(88.9), H = px(50.8), c = wc(W, H), x = c.getContext("2d");
    var col = $("vc-color").value, th = +$("vc-theme").value, dark = th === 2, fg = dark ? "#fff" : "#111827", sub = dark ? "#d1d5db" : "#4b5563";
    if (dark) { x.fillStyle = "#111827"; x.fillRect(0, 0, W, H); }
    if (th === 0) { x.fillStyle = col; x.fillRect(0, 0, px(6), H); x.fillRect(0, H - px(3), W, px(3)); }
    if (th === 1) { x.fillStyle = col; x.beginPath(); x.moveTo(W, 0); x.lineTo(W - px(26), 0); x.lineTo(W, px(20)); x.fill(); x.globalAlpha = 0.25; x.beginPath(); x.moveTo(0, H); x.lineTo(px(30), H); x.lineTo(0, H - px(16)); x.fill(); x.globalAlpha = 1; }
    if (dark) { x.fillStyle = col; x.fillRect(px(8), px(20), px(14), px(0.8)); }
    if (th === 3) { x.strokeStyle = col; x.lineWidth = px(0.4); x.strokeRect(px(3), px(3), W - px(6), H - px(6)); }
    var L = px(9), y = px(9);
    if (logo) { var lh = px(12), lw = Math.min(px(24), logo.naturalWidth * lh / logo.naturalHeight); x.drawImage(logo, W - px(7) - lw, px(th === 1 ? 22 : 6), lw, lh); }
    var f = function (sz, w) { return (w || "") + " " + px(sz) + "px 'Noto Sans Devanagari', 'Mangal', sans-serif"; };
    x.textBaseline = "top"; x.fillStyle = dark ? "#fff" : col; x.font = f(4.2, "bold"); x.fillText(v("vc-biz"), L, y, W - px(40));
    x.fillStyle = sub; x.font = f(2.6); x.fillText(v("vc-tag"), L, y + px(5.6), W - px(40));
    x.fillStyle = fg; x.font = f(3.6, "bold"); x.fillText(v("vc-name"), L, px(dark ? 23 : 21));
    x.fillStyle = sub; x.font = f(2.6); x.fillText(v("vc-role"), L, px(dark ? 27.6 : 25.6));
    x.fillStyle = fg; x.font = f(2.7); var yy = px(33);
    [["☎ ", v("vc-phone")], ["✉ ", v("vc-email")], ["⌂ ", v("vc-addr")]].forEach(function (r) { if (r[1]) { x.fillText(r[0] + r[1], L, yy, W - L - px(5)); yy += px(4.2); } });
    return c;
  }
  $("vc-go").addEventListener("click", function () {
    var out = $("vc-out"), lf = $("vc-logo").files[0];
    if (!v("vc-name") && !v("vc-biz")) return say(out, "नाम या दुकान का नाम लिखें।");
    (lf ? B.loadImg(lf) : Promise.resolve(null)).then(function (logo) {
      var card = vcDraw(logo, 600), dpi = 300, px = function (m) { return m / 25.4 * dpi; }, S = wc(px(210), px(297)), sx = S.getContext("2d");
      var cw = px(88.9), ch = px(50.8), left = (S.width - cw * 2 - px(4)) / 2, top = (S.height - ch * 5 - px(4) * 4) / 2;
      for (var i = 0; i < 10; i++) {
        var X = left + (i % 2) * (cw + px(4)), Y = top + Math.floor(i / 2) * (ch + px(4));
        sx.drawImage(card, X, Y, cw, ch); sx.strokeStyle = "#ccc"; sx.lineWidth = 1; sx.strokeRect(X, Y, cw, ch);
      }
      return Promise.all([toBlob(card, "image/png"), toBlob(S, "image/jpeg", 0.95)]);
    }).then(function (r) {
      out.innerHTML = ""; var im = new Image(); im.src = URL.createObjectURL(r[0]); im.alt = "विज़िटिंग कार्ड"; out.appendChild(im);
      dl(out, r[0], "image/png", "visiting-card.png", "एक कार्ड (PNG, 600 DPI)");
      dl(out, r[1], "image/jpeg", "visiting-cards-a4.jpg", "A4 पर 10 कार्ड");
    }).catch(function (e) { B.fail(out, e); });
  });

  // ---------- Stamp Maker ----------
  function arcText(x, text, r, top, size) {
    x.save(); x.font = "bold " + size + "px 'Noto Sans Devanagari', 'Mangal', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    var chars = Array.from(text), widths = chars.map(function (c) { return x.measureText(c).width; }), total = widths.reduce(function (s, w) { return s + w; }, 0) + size * 0.08 * chars.length;
    var span = Math.min(total / r, Math.PI * 0.95), ang = top ? -Math.PI / 2 - span / 2 : Math.PI / 2 + span / 2, k = span / total;
    chars.forEach(function (c, i) {
      var a = ang + (top ? 1 : -1) * (widths[i] / 2 + size * 0.04) * k;
      x.save(); x.rotate(a); x.translate(r, 0); x.rotate(top ? Math.PI / 2 : -Math.PI / 2); x.fillText(c, 0, 0); x.restore();
      ang += (top ? 1 : -1) * (widths[i] + size * 0.08) * k;
    });
    x.restore();
  }
  $("st-go").addEventListener("click", function () {
    var out = $("st-out"), col = $("st-color").value, top = v("st-top"), mid = v("st-mid"), bot = v("st-bot");
    if (!top) return say(out, "ऊपर का नाम लिखें।");
    var c = document.createElement("canvas"), x = c.getContext("2d"), round = $("st-shape").value === "round";
    c.width = 1000; c.height = round ? 1000 : 560;
    x.strokeStyle = x.fillStyle = col; x.lineCap = "round";
    if (round) {
      x.translate(500, 500);
      x.lineWidth = 16; x.beginPath(); x.arc(0, 0, 480, 0, 7); x.stroke();
      x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 330, 0, 7); x.stroke();
      arcText(x, top, 405, true, 88); if (bot) arcText(x, bot, 405, false, 80);
      x.font = "bold " + (mid.length > 6 ? 90 : 150) + "px 'Noto Sans Devanagari', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(mid, 0, 0, 560);
      x.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      x.lineWidth = 14; x.strokeRect(14, 14, 972, 532); x.lineWidth = 5; x.strokeRect(44, 44, 912, 472);
      x.textAlign = "center"; x.textBaseline = "middle";
      x.font = "bold 92px 'Noto Sans Devanagari', sans-serif"; x.fillText(top, 500, 170, 860);
      x.font = "bold 70px 'Noto Sans Devanagari', sans-serif"; x.fillText(mid, 500, 290, 860);
      x.font = "60px 'Noto Sans Devanagari', sans-serif"; x.fillText(bot, 500, 400, 860);
    }
    if ($("st-ink").checked) { // knock out random specks so it looks stamped
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (var i = 0; i < 9000; i++) { var cx = Math.random() * c.width | 0, cy = Math.random() * c.height | 0, r = 1 + Math.random() * 4; for (var yy = -r; yy <= r; yy++) for (var xx = -r; xx <= r; xx++) { var px = cx + xx, py = cy + yy; if (px >= 0 && py >= 0 && px < c.width && py < c.height) p[(py * c.width + px) * 4 + 3] *= 0.15; } }
      x.putImageData(d, 0, 0);
    }
    toBlob(c, "image/png").then(function (b) {
      out.innerHTML = ""; var im = new Image(); im.src = URL.createObjectURL(b); im.alt = "मुहर"; im.style.maxWidth = "260px"; out.appendChild(im);
      dl(out, b, "image/png", "stamp.png", "PNG डाउनलोड (पारदर्शी)");
    });
  });

  // ---------- Agreement Format ----------
  var AG = {
    rent: { a: "पहला पक्ष (मकान मालिक) नाम, पिता का नाम, पता", b: "दूसरा पक्ष (किरायेदार) नाम, पिता का नाम, पता", w: "मकान / कमरे का विवरण और पता", m: "मासिक किराया ₹", d: "एडवांस / सिक्योरिटी ₹", t: "अवधि (महीने)" },
    shop: { a: "पहला पक्ष (दुकान मालिक) नाम, पिता का नाम, पता", b: "दूसरा पक्ष (किरायेदार) नाम, पिता का नाम, पता", w: "दुकान का विवरण और पता", m: "मासिक किराया ₹", d: "एडवांस / सिक्योरिटी ₹", t: "अवधि (महीने)" },
    vehicle: { a: "विक्रेता नाम, पिता का नाम, पता", b: "खरीदार नाम, पिता का नाम, पता", w: "गाड़ी: कंपनी, मॉडल, रजिस्ट्रेशन नंबर, चेसिस नंबर, इंजन नंबर", m: "बिक्री राशि ₹", d: "आज मिली राशि ₹", t: "बाकी राशि कितने दिन में" },
    loan: { a: "उधार देने वाला नाम, पिता का नाम, पता", b: "उधार लेने वाला नाम, पिता का नाम, पता", w: "उधार का कारण / शर्तें", m: "उधार राशि ₹", d: "ब्याज दर (% सालाना, 0 भी चलेगा)", t: "वापसी की अवधि (महीने)" }
  };
  $("ag-type").addEventListener("change", function () {
    var t = AG[this.value]; $("ag-al").textContent = t.a; $("ag-bl").textContent = t.b; $("ag-wl").textContent = t.w; $("ag-ml").textContent = t.m; $("ag-dl").textContent = t.d; $("ag-tl").textContent = t.t;
  });
  function agText() {
    var t = $("ag-type").value, A = v("ag-a") || "................", Bn = v("ag-b") || "................", W = v("ag-what") || "................";
    var amt = n("ag-amt"), dep = n("ag-dep"), term = v("ag-term") || "....", place = v("ag-place") || "........";
    var dt = v("ag-date") ? new Date(v("ag-date")).toLocaleDateString("en-IN") : "........";
    var R = function (x) { return x ? "₹" + x.toLocaleString("en-IN") + " (" + words(x) + " रुपये)" : "₹........"; };
    var head = { rent: "किरायानामा (मकान)", shop: "किरायानामा (दुकान)", vehicle: "वाहन बिक्री इकरारनामा", loan: "उधार इकरारनामा" }[t];
    var s = head + "\n\nयह इकरारनामा आज दिनांक " + dt + " को " + place + " में निम्न पक्षों के बीच किया गया:\n\nपहला पक्ष: " + A + "\n\nदूसरा पक्ष: " + Bn + "\n\nदोनों पक्ष होश-हवास में, बिना किसी दबाव के, नीचे लिखी शर्तों पर राज़ी हैं:\n\n";
    var c;
    if (t === "rent" || t === "shop") c = [
      "पहला पक्ष अपनी " + (t === "shop" ? "दुकान" : "संपत्ति") + " " + W + " दूसरे पक्ष को किराये पर देता है।",
      "मासिक किराया " + R(amt) + " होगा, जो हर महीने की 10 तारीख तक दिया जाएगा।",
      "दूसरे पक्ष ने " + R(dep) + " एडवांस / सिक्योरिटी के रूप में दिए हैं, जो खाली करते समय बकाया काटकर लौटाए जाएँगे।",
      "यह किरायानामा " + term + " महीने के लिए है; आगे बढ़ाने के लिए नया इकरारनामा होगा।",
      "बिजली, पानी आदि का बिल दूसरा पक्ष अपने उपयोग के अनुसार देगा।",
      "दूसरा पक्ष संपत्ति को " + (t === "shop" ? "सिर्फ वैध व्यापार" : "सिर्फ रहने") + " के लिए इस्तेमाल करेगा और बिना लिखित अनुमति किसी और को नहीं देगा, न तोड़-फोड़ करेगा।",
      "कोई भी पक्ष एक महीने का लिखित नोटिस देकर इकरारनामा खत्म कर सकता है।"
    ];
    if (t === "vehicle") c = [
      "पहला पक्ष अपनी गाड़ी " + W + " दूसरे पक्ष को " + R(amt) + " में बेचता है।",
      "आज " + R(dep) + " मिले हैं; बाकी " + R(Math.max(0, amt - dep)) + " " + term + " दिन में दिए जाएँगे।",
      "आज से गाड़ी का कब्ज़ा दूसरे पक्ष को सौंपा गया। आज के समय से आगे होने वाले किसी चालान, दुर्घटना या कानूनी मामले की ज़िम्मेदारी दूसरे पक्ष की होगी; इससे पहले की ज़िम्मेदारी पहले पक्ष की।",
      "पहला पक्ष परिवहन विभाग में नाम बदलवाने (ट्रांसफर) के कागज़ों पर हस्ताक्षर करके देगा; ट्रांसफर का खर्च दूसरा पक्ष देगा।",
      "पहला पक्ष बताता है कि गाड़ी पर कोई बकाया लोन या विवाद नहीं है।"
    ];
    if (t === "loan") c = [
      "पहले पक्ष ने आज दूसरे पक्ष को " + R(amt) + " उधार दिए। उद्देश्य / शर्तें: " + W + "।",
      "ब्याज दर: " + (dep ? dep + "% सालाना" : "कोई ब्याज नहीं") + "।",
      "दूसरा पक्ष यह राशि " + term + " महीने के अंदर लौटाएगा।",
      "हर भुगतान की रसीद या बैंक रिकॉर्ड रखा जाएगा।",
      "समय पर राशि न लौटाने पर पहला पक्ष कानूनी कार्रवाई कर सकता है।"
    ];
    s += c.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") + "\n\nइसके सबूत में दोनों पक्षों ने गवाहों के सामने हस्ताक्षर किए।\n\nपहला पक्ष: ____________________        दूसरा पक्ष: ____________________\n\nगवाह 1: " + (v("ag-w1") || "____________________") + "\nगवाह 2: " + (v("ag-w2") || "____________________");
    return s;
  }
  $("ag-go").addEventListener("click", function () { $("ag-text").value = agText(); $("ag-text").hidden = false; $("ag-print").hidden = false; });
  $("ag-print").addEventListener("click", function () {
    var gap = +$("ag-top").value, t = esc($("ag-text").value).split("\n");
    doPrint("<div class=\"sheet\" style=\"padding-top:" + gap + "mm\"><h1 class=\"c\">" + t[0] + "</h1>" + t.slice(1).map(function (l) { return l ? "<p>" + l + "</p>" : ""; }).join("") + "</div>");
  });

  // ---------- Cover Letter ----------
  $("cl-go").addEventListener("click", function () {
    var name = v("cl-name") || "Your Name", post = v("cl-post") || "the post", co = v("cl-co") || "your organisation";
    var exp = v("cl-exp"), fresher = !exp || /fresher/i.test(exp), skills = v("cl-skills");
    var s = name + "\n" + [v("cl-phone"), v("cl-email")].filter(Boolean).join(" | ") + "\n" + new Date().toLocaleDateString("en-IN") + "\n\nTo,\n" + (v("cl-to") || "The Hiring Manager") + "\n" + co + "\n\nSubject: Application for the post of " + post + "\n\n" +
      "Dear " + (v("cl-to") || "Sir/Madam") + ",\n\n" +
      "I am writing to apply for the post of " + post + " at " + co + ". " + (v("cl-qual") ? "I have completed " + v("cl-qual") + ", " : "") +
      (fresher ? "and I am eager to begin my career with a team where I can learn and contribute from the first day." : "and I bring " + exp + " of practical experience.") + "\n\n" +
      (skills ? "My key skills include " + skills + ". " : "") + "I am punctual, careful with details and comfortable working with people and computers. I learn new software quickly and take ownership of the work given to me.\n\n" +
      "I would be grateful for an opportunity to discuss how I can be useful to " + co + ". My resume is attached for your reference. Thank you for your time and consideration.\n\nYours faithfully,\n\n" + name;
    $("cl-text").value = s; $("cl-text").hidden = false; $("cl-print").hidden = false;
  });
  $("cl-print").addEventListener("click", function () {
    doPrint("<div class=\"sheet\">" + esc($("cl-text").value).split("\n").map(function (l) { return l ? "<p style=\"margin:0 0 6pt\">" + l + "</p>" : "<br>"; }).join("") + "</div>");
  });
})();
