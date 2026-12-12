// BOSC tools batch 5: student ID card, notebook sticker, WhatsApp image print, document album, question paper, admit card manager.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var B = window.BT;
  if (!B || !$("si-go")) return;
  var say = B.say, dl = B.dl, wc = B.whiteCanvas, MM = 72 / 25.4;
  function v(id) { return ($(id).value || "").trim(); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function toBlob(c, t, q) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); }
  function font(px, w) { return (w || "") + " " + Math.round(px) + "px 'Noto Sans Devanagari', 'Mangal', sans-serif"; }
  function cover(x, img, X, Y, W, H) { var s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.drawImage(img, X + (W - w) / 2, Y + (H - h) / 2, w, h); x.restore(); }
  function contain(x, img, X, Y, W, H) { var s = Math.min(W / (img.naturalWidth || img.width), H / (img.naturalHeight || img.height)), w = (img.naturalWidth || img.width) * s, h = (img.naturalHeight || img.height) * s; x.drawImage(img, X + (W - w) / 2, Y + (H - h) / 2, w, h); }
  function sheetPdf(canvases, wmm, hmm) {
    return B.pdflib().then(function (L) {
      return L.PDFDocument.create().then(function (pd) {
        var i = 0;
        function next() {
          if (i >= canvases.length) return pd.save();
          return B.jpeg(canvases[i++], 0.93).then(function (b) { return pd.embedJpg(b); }).then(function (im) { pd.addPage([wmm * MM, hmm * MM]).drawImage(im, { x: 0, y: 0, width: wmm * MM, height: hmm * MM }); return next(); });
        }
        return next();
      });
    });
  }

  // ---------- Student ID Card ----------
  var SI = [];
  function siCard(s, logo, dpi) {
    var p = function (m) { return m / 25.4 * dpi; }, W = p(85.6), H = p(54), c = wc(W, H), x = c.getContext("2d"), col = s.color;
    x.fillStyle = col; x.fillRect(0, 0, W, p(13)); x.fillRect(0, H - p(4), W, p(4));
    if (logo) contain(x, logo, p(2), p(1.5), p(10), p(10));
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = font(p(4), "bold"); x.fillText(s.sch, W / 2 + (logo ? p(5) : 0), p(5), W - p(26));
    x.font = font(p(2.3)); x.fillText(s.saddr, W / 2 + (logo ? p(5) : 0), p(9.8), W - p(26));
    x.fillStyle = "#fff"; x.fillRect(p(3), p(16), p(21), p(26)); x.strokeStyle = col; x.lineWidth = p(0.4); x.strokeRect(p(3), p(16), p(21), p(26));
    if (s.photo) cover(x, s.photo, p(3.3), p(16.3), p(20.4), p(25.4));
    x.textAlign = "left"; x.fillStyle = "#111"; var L = p(27), y = p(18.5);
    x.font = font(p(3.4), "bold"); x.fillText(s.name, L, y, W - L - p(2)); y += p(5);
    x.font = font(p(2.6));
    [["कक्षा", s.cls], ["रोल नं.", s.roll], ["पिता", s.father], ["जन्म तिथि", s.dob], ["मोबाइल", s.mob], ["पता", s.addr]].forEach(function (r) {
      if (!r[1]) return; x.fillStyle = "#555"; x.fillText(r[0] + ":", L, y); x.fillStyle = "#111"; x.fillText(r[1], L + p(13), y, W - L - p(15)); y += p(3.9);
    });
    x.fillStyle = "#fff"; x.font = font(p(2.2), "bold"); x.textAlign = "center"; x.fillText("STUDENT IDENTITY CARD", W / 2, H - p(2));
    return c;
  }
  function siRead() {
    var pf = $("si-photo").files[0];
    return (pf ? B.loadImg(pf) : Promise.resolve(null)).then(function (ph) {
      return { sch: v("si-sch"), saddr: v("si-saddr"), name: v("si-name"), cls: v("si-cls"), roll: v("si-roll"), father: v("si-father"), dob: v("si-dob") ? new Date(v("si-dob")).toLocaleDateString("en-IN") : "", mob: v("si-mob"), addr: v("si-addr"), color: $("si-color").value, photo: ph };
    });
  }
  function siList() {
    var out = $("si-out"); out.innerHTML = "<p class=\"x-count\">शीट में " + SI.length + " / 10 छात्र: " + SI.map(function (s) { return esc(s.name); }).join(", ") + "</p>";
  }
  $("si-add").addEventListener("click", function () {
    if (!v("si-name")) return say($("si-out"), "छात्र का नाम लिखें।");
    if (SI.length >= 10) return say($("si-out"), "एक शीट में 10 तक। पहले शीट बनाएं।");
    siRead().then(function (s) { SI.push(s); ["si-name", "si-cls", "si-roll", "si-father", "si-dob", "si-mob", "si-addr", "si-photo"].forEach(function (id) { $(id).value = ""; }); siList(); });
  });
  $("si-go").addEventListener("click", function () {
    var out = $("si-out"), lf = $("si-logo").files[0];
    var ready = SI.length ? Promise.resolve(SI.slice()) : (v("si-name") ? siRead().then(function (s) { return [s]; }) : Promise.reject(new Error("पहले छात्र की जानकारी भरें।")));
    Promise.all([ready, lf ? B.loadImg(lf) : null]).then(function (r) {
      var list = r[0], logo = r[1], cards = list.map(function (s) { s.sch = v("si-sch") || s.sch; s.saddr = v("si-saddr") || s.saddr; return siCard(s, logo, 600); });
      var items = cards.map(function (c, i) { return { canvas: c, w: 85.6, h: 54, x: (210 - 177.2) / 2 + (i % 2) * 91.6, y: 7.5 + Math.floor(i / 2) * 57 }; });
      var S = wc(2480, 3508), x = S.getContext("2d"), px = function (m) { return m / 25.4 * 300; };
      items.forEach(function (it) { x.drawImage(it.canvas, px(it.x), px(it.y), px(it.w), px(it.h)); x.strokeStyle = "#bbb"; x.strokeRect(px(it.x), px(it.y), px(it.w), px(it.h)); });
      return Promise.all([toBlob(cards[0], "image/png"), toBlob(S, "image/jpeg", 0.95), B.cardPdf([210, 297], [items], true)]);
    }).then(function (r) {
      out.innerHTML = ""; var im = new Image(); im.src = URL.createObjectURL(r[0]); im.alt = "ID कार्ड"; out.appendChild(im);
      dl(out, r[2], "application/pdf", "student-id-cards.pdf", "PDF (A4, असली साइज़)"); dl(out, r[1], "image/jpeg", "student-id-cards.jpg", "JPG A4");
      SI = [];
    }).catch(function (e) { B.fail(out, e); });
  });

  // ---------- Notebook Sticker ----------
  var NK = [["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"], ["#1d4ed8"], ["#db2777"], ["#15803d"]];
  $("nk-go").addEventListener("click", function () {
    var out = $("nk-out"), pf = $("nk-photo").files[0];
    if (!v("nk-name")) return say(out, "नाम लिखें।");
    (pf ? B.loadImg(pf) : Promise.resolve(null)).then(function (ph) {
      var dpi = 300, p = function (m) { return m / 25.4 * dpi; }, S = wc(p(210), p(297)), x = S.getContext("2d");
      var count = +$("nk-n").value, cols = count === 12 ? 2 : 3, rows = count / cols, g = p(5), m = p(8);
      var cw = (S.width - 2 * m - (cols - 1) * g) / cols, ch = (S.height - 2 * m - (rows - 1) * g) / rows;
      var subs = v("nk-sub") ? v("nk-sub").split(/[,،]/).map(function (s) { return s.trim(); }).filter(Boolean) : [], pal = NK[+$("nk-theme").value];
      for (var i = 0; i < count; i++) {
        var X = m + (i % cols) * (cw + g), Y = m + Math.floor(i / cols) * (ch + g), col = pal[i % pal.length], r = p(4);
        x.save(); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + cw, Y, X + cw, Y + ch, r); x.arcTo(X + cw, Y + ch, X, Y + ch, r); x.arcTo(X, Y + ch, X, Y, r); x.arcTo(X, Y, X + cw, Y, r); x.closePath();
        x.fillStyle = "#fff"; x.fill(); x.lineWidth = p(1.2); x.strokeStyle = col; x.stroke(); x.clip();
        x.fillStyle = col; x.globalAlpha = 0.12; x.fillRect(X, Y, cw, ch); x.globalAlpha = 1; x.fillRect(X, Y, cw, ch * 0.2);
        x.fillStyle = "#fff"; x.textBaseline = "middle"; x.textAlign = "center"; x.font = font(ch * 0.09, "bold"); x.fillText(v("nk-sch") || "NAME SLIP", X + cw / 2, Y + ch * 0.1, cw - p(6));
        var tx = X + p(4), tw = cw - p(8);
        if (ph) { var pw = ch * 0.5; cover(x, ph, X + p(3), Y + ch * 0.28, pw * 0.8, pw); tx += pw * 0.8 + p(2); tw -= pw * 0.8 + p(2); }
        x.textAlign = "left"; x.fillStyle = "#111";
        var lines = [["नाम", v("nk-name")], ["कक्षा", v("nk-cls")], ["रोल", v("nk-roll")], ["विषय", subs.length ? subs[i % subs.length] : "________"]], lh = ch * 0.17, yy = Y + ch * 0.33;
        lines.forEach(function (l) { if (!l[1]) return; x.font = font(ch * 0.08); x.fillStyle = "#555"; x.fillText(l[0] + ":", tx, yy); x.font = font(ch * 0.1, "bold"); x.fillStyle = "#111"; x.fillText(l[1], tx + ch * 0.38, yy, tw - ch * 0.38); yy += lh; });
        x.restore();
      }
      return Promise.all([toBlob(S, "image/jpeg", 0.95), sheetPdf([S], 210, 297)]);
    }).then(function (r) {
      out.innerHTML = ""; var im = new Image(); im.src = URL.createObjectURL(r[0]); im.alt = "नाम पर्ची"; out.appendChild(im);
      dl(out, r[1], "application/pdf", "name-slips.pdf", "PDF"); dl(out, r[0], "image/jpeg", "name-slips.jpg", "JPG");
    }).catch(function (e) { B.fail(out, e); });
  });

  // ---------- WhatsApp Image Print ----------
  var wp = B.fileList($("wp-file"), $("wp-list"));
  $("wp-go").addEventListener("click", function () {
    var out = $("wp-out"), btn = this;
    if (!wp.length) return say(out, "फोटो चुनें।");
    btn.disabled = true; say(out, "⏳ साफ़ कर रहे हैं…");
    var per = +$("wp-per").value, fx = $("wp-fx").value;
    Promise.all(wp.map(B.loadImg)).then(function (imgs) {
      var dpi = 250, p = function (m) { return m / 25.4 * dpi; }, pages = [], m = p(8), g = p(5);
      imgs.forEach(function (img, i) {
        var c = B.imgCanvas(img);
        if (Math.max(c.width, c.height) < 1600) { var up = wc(c.width * 2, c.height * 2), ux = up.getContext("2d"); ux.imageSmoothingQuality = "high"; ux.drawImage(c, 0, 0, up.width, up.height); c = up; }
        if (fx === "color") { B.levels(c, 1); }
        if (fx === "gray") { B.gray(c); B.levels(c, 1); }
        if (fx === "bw") { B.gray(c); B.levels(c, 1); var d = c.getContext("2d").getImageData(0, 0, c.width, c.height), q = d.data; for (var k = 0; k < q.length; k += 4) { var vv = q[k] < 150 ? Math.max(0, q[k] - 50) : 255; q[k] = q[k + 1] = q[k + 2] = vv; } c.getContext("2d").putImageData(d, 0, 0); }
        if (i % per === 0) pages.push(wc(p(210), p(297)));
        var S = pages[pages.length - 1], x = S.getContext("2d"), slot = i % per, W = S.width - 2 * m, H = S.height - 2 * m;
        var cell = per === 1 ? [m, m, W, H] : per === 2 ? [m, m + slot * (H + g) / 2, W, (H - g) / 2] : [m + (slot % 2) * (W + g) / 2, m + Math.floor(slot / 2) * (H + g) / 2, (W - g) / 2, (H - g) / 2];
        contain(x, c, cell[0], cell[1], cell[2], cell[3]);
      });
      return sheetPdf(pages, 210, 297).then(function (pdf) { return [pdf, pages]; });
    }).then(function (r) {
      out.innerHTML = ""; var im = new Image(); im.src = r[1][0].toDataURL("image/jpeg", 0.6); im.alt = "पहला पेज"; out.appendChild(im);
      dl(out, r[0], "application/pdf", "print.pdf", "PDF (" + r[1].length + " पेज) डाउनलोड");
    }).catch(function (e) { B.fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- Mini Document Album ----------
  var al = B.fileList($("al-file"), $("al-list"));
  $("al-go").addEventListener("click", function () {
    var out = $("al-out");
    if (!al.length) return say(out, "कार्ड की फोटो चुनें।");
    Promise.all(al.slice(0, 8).map(B.loadImg)).then(function (imgs) {
      // A4 portrait, 2 columns x 4 rows of card slots (fold along the centre line)
      var cw = 85.6, ch = 54, gx = 12, gy = 12, left = (210 - 2 * cw - gx) / 2, top = (297 - 4 * ch - 3 * gy) / 2, items = [];
      imgs.forEach(function (img, i) {
        var c = wc(cw / 25.4 * 600, ch / 25.4 * 600); if (img.naturalHeight > img.naturalWidth) { var x0 = c.getContext("2d"); x0.translate(c.width, 0); x0.rotate(Math.PI / 2); x0.drawImage(img, 0, 0, c.height, c.width); } else c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        items.push({ canvas: c, w: cw, h: ch, x: left + (i % 2) * (cw + gx), y: top + Math.floor(i / 2) * (ch + gy) });
      });
      return B.cardPdf([210, 297], [items], true).then(function (pdf) {
        var S = wc(2480, 3508), x = S.getContext("2d"), px = function (m) { return m / 25.4 * 300; };
        items.forEach(function (it) { x.drawImage(it.canvas, px(it.x), px(it.y), px(it.w), px(it.h)); x.strokeStyle = "#999"; x.strokeRect(px(it.x), px(it.y), px(it.w), px(it.h)); });
        x.setLineDash([20, 14]); x.strokeStyle = "#999"; x.beginPath(); x.moveTo(S.width / 2, px(top - 4)); x.lineTo(S.width / 2, px(297 - top + 4)); x.stroke();
        if (v("al-title")) { x.fillStyle = "#333"; x.textAlign = "center"; x.font = font(px(5), "bold"); x.fillText(v("al-title"), S.width / 2, px(top / 2 + 2)); }
        return Promise.all([pdf, toBlob(S, "image/jpeg", 0.95)]);
      });
    }).then(function (r) {
      out.innerHTML = ""; var im = new Image(); im.src = URL.createObjectURL(r[1]); im.alt = "एल्बम शीट"; out.appendChild(im);
      var p = document.createElement("p"); p.className = "x-count"; p.textContent = "खानों के बाहर से काटें, बीच की लाइन से मोड़ें। प्रिंट स्केल 100%।"; out.appendChild(p);
      dl(out, r[0], "application/pdf", "document-album.pdf", "PDF (असली साइज़)"); dl(out, r[1], "image/jpeg", "document-album.jpg", "JPG");
    }).catch(function (e) { B.fail(out, e); });
  });

  // ---------- Question Paper ----------
  $("qp-go").addEventListener("click", function () {
    var lines = $("qp-q").value.split("\n"), html = "", q = 0, open = false;
    lines.forEach(function (raw) {
      var l = raw.trim(); if (!l) return;
      if (l[0] === "#") { if (open) { html += "</ol>"; open = false; } html += "<h2>" + esc(l.replace(/^#+\s*/, "")) + "</h2>"; return; }
      if (l[0] === "-") { html += "<span style=\"display:inline-block;width:45%;margin:2pt 0 0 18pt\">(" + "abcdefgh"[(html.match(/\(\w\)/g) || []).length % 4] + ") " + esc(l.replace(/^-\s*/, "")) + "</span>"; return; }
      var mk = l.match(/\[(\d+(?:\.\d+)?)\]\s*$/); q++;
      html += "<p style=\"margin:8pt 0 0\"><b>" + q + ".</b> " + esc(l.replace(/\[(\d+(?:\.\d+)?)\]\s*$/, "")) + (mk ? "<span style=\"float:right\">[" + mk[1] + "]</span>" : "") + "</p>";
    });
    html = html.replace(/<p style="margin:8pt 0 0">/g, function () { return "<p style=\"margin:8pt 0 0\">"; });
    // reset option letters per question
    var n = 0; html = html.replace(/<p style="margin:8pt 0 0">|\((\w)\) /g, function (m0) { if (m0[0] === "<") { n = 0; return m0; } return "(" + "abcdefgh"[n++] + ") "; });
    var ins = $("qp-ins").value.split("\n").filter(function (s) { return s.trim(); }).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var head = "<h1 class=\"c\">" + esc(v("qp-sch")) + "</h1><p class=\"c\"><b>" + esc(v("qp-exam")) + "</b></p>" +
      "<div class=\"top\"><span>विषय: " + esc(v("qp-sub")) + "</span><span>कक्षा: " + esc(v("qp-cls")) + "</span></div><div class=\"top\"><span>समय: " + esc(v("qp-time")) + "</span><span>पूर्णांक: " + esc(v("qp-marks")) + "</span></div>" +
      "<p>नाम: ______________________ &nbsp; रोल नं.: ________</p>" + (ins ? "<p><b>निर्देश:</b></p><ol>" + ins + "</ol>" : "");
    var p = $("x-print"); p.innerHTML = "<div class=\"sheet\">" + head + html + "</div>"; window.print();
  });

  // ---------- Admit Card Manager ----------
  var KEY = "bosc-admit";
  function adLoad() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function adSave(a) { localStorage.setItem(KEY, JSON.stringify(a)); }
  function adShow() {
    var a = adLoad(), out = $("ad-out"), today = new Date().toISOString().slice(0, 10);
    a.sort(function (x, y) { return (x.adate || x.edate || "9").localeCompare(y.adate || y.edate || "9"); });
    if (!a.length) { out.innerHTML = "<p class=\"x-count\">अभी कोई एंट्री नहीं। (पासवर्ड यहाँ न लिखें)</p>"; return; }
    var d = function (s) { return s ? new Date(s).toLocaleDateString("en-IN") : "—"; };
    out.innerHTML = "<table class=\"x-table\"><tr><th>उम्मीदवार</th><th>परीक्षा</th><th>एडमिट कार्ड</th><th>परीक्षा</th><th></th></tr>" + a.map(function (r, i) {
      var due = r.adate && r.adate <= today && (!r.edate || r.edate >= today);
      return "<tr" + (due ? " style=\"background:#fef3c7\"" : "") + "><td>" + esc(r.name) + (r.mob ? "<br><a href=\"https://wa.me/91" + esc(r.mob.replace(/\D/g, "").slice(-10)) + "\" target=\"_blank\" rel=\"noopener\">WhatsApp</a>" : "") + "</td><td>" + esc(r.exam) + (r.reg ? "<br>" + esc(r.reg) : "") + (r.link ? "<br><a href=\"" + esc(r.link) + "\" target=\"_blank\" rel=\"noopener\">वेबसाइट</a>" : "") + "</td><td>" + d(r.adate) + (due ? " ✅" : "") + "</td><td>" + d(r.edate) + "</td><td><button class=\"btn\" type=\"button\" data-del=\"" + r.id + "\">हटाएं</button></td></tr>";
    }).join("") + "</table><p class=\"x-count\">पीली लाइन = एडमिट कार्ड आ चुका होगा, डाउनलोड करें।</p>";
  }
  $("ad-add").addEventListener("click", function () {
    if (!v("ad-name") || !v("ad-exam")) return say($("ad-out"), "नाम और परीक्षा लिखें।");
    var link = v("ad-link"); if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    var a = adLoad(); a.push({ id: Date.now(), name: v("ad-name"), mob: v("ad-mob"), exam: v("ad-exam"), reg: v("ad-reg"), adate: v("ad-adate"), edate: v("ad-edate"), link: link }); adSave(a);
    ["ad-name", "ad-mob", "ad-exam", "ad-reg", "ad-adate", "ad-edate", "ad-link"].forEach(function (id) { $(id).value = ""; }); adShow();
  });
  $("ad-out").addEventListener("click", function (e) {
    var id = e.target.getAttribute && e.target.getAttribute("data-del"); if (!id || !confirm("यह एंट्री हटाएं?")) return;
    adSave(adLoad().filter(function (r) { return String(r.id) !== id; })); adShow();
  });
  adShow();
})();
