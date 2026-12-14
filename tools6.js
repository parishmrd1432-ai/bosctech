// BOSC tools batch 6: PAN photo/sign, PVC card print, Word to PDF, plain background remover.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var B = window.BT;
  if (!B || !$("pan-go")) return;
  var say = B.say, dl = B.dl, MM = 72 / 25.4;
  function toBlob(c, t, q) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); }
  function file(id) { var f = $(id).files; return f && f[0]; }
  function cover(x, img, W, H) { var s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); }
  function underKB(c, kb) {
    var lo = 0.2, hi = 0.95, best = null;
    function step(n) {
      if (n > 7) return best ? Promise.resolve(best) : toBlob(c, "image/jpeg", 0.2);
      var q = (lo + hi) / 2;
      return toBlob(c, "image/jpeg", q).then(function (b) { if (b.size <= kb * 1024) { best = b; lo = q; } else hi = q; return step(n + 1); });
    }
    return toBlob(c, "image/jpeg", 0.95).then(function (b) { return b.size <= kb * 1024 ? b : step(0); });
  }

  // ---------- PAN photo + signature (Protean: photo 3.5x2.5 cm 200 DPI <=20 KB; sign 2x4.5 cm 200 DPI <=10 KB) ----------
  $("pan-go").onclick = function () {
    var out = $("pan-out"); out.innerHTML = "";
    var jobs = [["pan-photo", 197, 276, +$("pan-pkb").value || 20, "PAN-photo.jpg", "फोटो"], ["pan-sign", 354, 157, +$("pan-skb").value || 10, "PAN-signature.jpg", "सिग्नेचर"]];
    var any = false;
    jobs.reduce(function (p, j) {
      var f = file(j[0]); if (!f) return p; any = true;
      return p.then(function () { return B.loadImg(f); }).then(function (img) {
        var c = B.whiteCanvas(j[1], j[2]); cover(c.getContext("2d"), img, j[1], j[2]);
        return underKB(c, j[3]).then(function (b) {
          var d = document.createElement("div"); d.className = "x-count";
          d.textContent = j[5] + ": " + j[1] + "×" + j[2] + " px, " + (b.size / 1024).toFixed(1) + " KB";
          out.appendChild(d); dl(out, b, "image/jpeg", j[4], j[5] + " डाउनलोड");
        });
      });
    }, Promise.resolve()).then(function () { if (!any) say(out, "पहले फोटो या सिग्नेचर चुनें।"); }).catch(function (e) { say(out, e.message); });
  };

  // ---------- PVC card print (CR80 85.6 x 54 mm, front + back) ----------
  $("pvc-go").onclick = function () {
    var out = $("pvc-out"), fr = file("pvc-front"), bk = file("pvc-back"), mode = $("pvc-mode").value;
    if (!fr) return say(out, "आगे वाली फोटो/स्कैन चुनें।");
    say(out, "बन रहा है…");
    var dpi = 300, W = Math.round(85.6 / 25.4 * dpi), H = Math.round(54 / 25.4 * dpi);
    Promise.all([B.loadImg(fr), bk ? B.loadImg(bk) : null]).then(function (im) {
      function side(img) { var c = B.whiteCanvas(W, H), x = c.getContext("2d"); cover(x, img, W, H); return c; }
      var sides = [side(im[0])]; if (im[1]) sides.push(side(im[1]));
      return B.pdflib().then(function (L) {
        return L.PDFDocument.create().then(function (pd) {
          var pw = mode === "a4" ? 210 : 85.6, ph = mode === "a4" ? 297 : 54;
          function put(c, page, xmm, ymm) {
            return B.jpeg(c, 0.95).then(function (b) { return pd.embedJpg(b); }).then(function (e) {
              page.drawImage(e, { x: xmm * MM, y: (ph - ymm - 54) * MM, width: 85.6 * MM, height: 54 * MM });
              if (mode === "a4") page.drawRectangle({ x: xmm * MM, y: (ph - ymm - 54) * MM, width: 85.6 * MM, height: 54 * MM, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.4 });
            });
          }
          var chain = Promise.resolve();
          if (mode === "a4") { var pg = pd.addPage([pw * MM, ph * MM]); sides.forEach(function (c, i) { chain = chain.then(function () { return put(c, pg, 19, 20 + i * 64); }); }); }
          else sides.forEach(function (c) { chain = chain.then(function () { return put(c, pd.addPage([pw * MM, ph * MM]), 0, 0); }); });
          return chain.then(function () { return pd.save(); });
        });
      });
    }).then(function (bytes) { out.innerHTML = ""; say(out, "PVC कार्ड PDF तैयार (85.6 × 54 mm, 100% स्केल पर प्रिंट करें)।"); dl(out, bytes, "application/pdf", "PVC-card.pdf", "PDF डाउनलोड"); })
      .catch(function (e) { say(out, e.message || "नहीं बन पाया।"); });
  };

  // ---------- Word (.docx) to PDF ----------
  $("w2p-go").onclick = function () {
    var out = $("w2p-out"), f = file("w2p-file");
    if (!f) return say(out, "पहले .docx फाइल चुनें।");
    if (!/\.docx$/i.test(f.name)) return say(out, "सिर्फ .docx फाइल चलेगी। पुरानी .doc को Word में .docx में Save As करें।");
    say(out, "खुल रहा है…");
    B.loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js").then(function () { return B.readBuf(f); })
      .then(function (buf) { return window.mammoth.convertToHtml({ arrayBuffer: buf }); })
      .then(function (r) {
        var html = "<div style='font-family:Calibri,Arial,\"Noto Sans Devanagari\",sans-serif;font-size:12pt;line-height:1.45'>" + r.value + "</div>";
        out.innerHTML = "<p class='x-count'>तैयार। प्रिंट विंडो में \"Save as PDF\" चुनें।</p>";
        var b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = "PDF सेव / प्रिंट";
        b.onclick = function () { var pb = $("x-print"); pb.innerHTML = html; window.print(); };
        out.appendChild(b);
      }).catch(function () { say(out, "फाइल नहीं खुली। इंटरनेट चालू रखें और दोबारा कोशिश करें।"); });
  };

  // ---------- Background remover (plain single-colour background) ----------
  var BG = { img: null };
  $("bg-file").onchange = function () { var f = file("bg-file"); if (f) B.loadImg(f).then(function (i) { BG.img = i; }); };
  $("bg-go").onclick = function () {
    var out = $("bg-out"); if (!BG.img) return say(out, "पहले फोटो चुनें।");
    var img = BG.img, s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    var W = Math.round(img.naturalWidth * s), H = Math.round(img.naturalHeight * s);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H), p = d.data, tol = +$("bg-tol").value, seen = new Uint8Array(W * H), st = [];
    function px(i) { return [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]; }
    var k = [px(0), px(W - 1), px((H - 1) * W), px(H * W - 1)], r0 = 0, g0 = 0, b0 = 0;
    k.forEach(function (q) { r0 += q[0] / 4; g0 += q[1] / 4; b0 += q[2] / 4; });
    function near(i) { var dr = p[i * 4] - r0, dg = p[i * 4 + 1] - g0, db = p[i * 4 + 2] - b0; return Math.sqrt(dr * dr + dg * dg + db * db) <= tol; }
    for (var xx = 0; xx < W; xx++) { st.push(xx, (H - 1) * W + xx); }
    for (var yy = 0; yy < H; yy++) { st.push(yy * W, yy * W + W - 1); }
    while (st.length) { var i = st.pop(); if (seen[i] || !near(i)) continue; seen[i] = 1; p[i * 4 + 3] = 0; var cx = i % W;
      if (cx > 0) st.push(i - 1); if (cx < W - 1) st.push(i + 1); if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W); }
    x.putImageData(d, 0, 0);
    var bgc = $("bg-color").value, o = c;
    if (bgc !== "none") { o = document.createElement("canvas"); o.width = W; o.height = H; var y = o.getContext("2d"); y.fillStyle = bgc; y.fillRect(0, 0, W, H); y.drawImage(c, 0, 0); }
    out.innerHTML = ""; var pv = new Image(); pv.src = o.toDataURL("image/png"); pv.style.cssText = "max-width:100%;max-height:320px;border-radius:10px;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/16px 16px";
    out.appendChild(pv);
    toBlob(o, "image/png").then(function (b) { dl(out, b, "image/png", "no-background.png", "PNG डाउनलोड"); });
  };
})();
