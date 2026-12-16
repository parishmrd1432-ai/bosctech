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

// ---------- AI background remover (person photos, MediaPipe selfie segmenter; loads only on click) ----------
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var V = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14", seg = null;
  function load() {
    if (seg) return Promise.resolve(seg);
    return import(V + "/vision_bundle.mjs").then(function (m) {
      return m.FilesetResolver.forVisionTasks(V + "/wasm").then(function (fs) {
        return m.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite", delegate: "CPU" }, runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false });
      });
    }).then(function (s) { seg = s; return s; });
  }
  // cut(img) -> Promise<{c: canvas with transparent bg, box:{x0,y0,x1,y1}|null}>
  function cut(img) {
    var s = Math.min(1, 1600 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    var W = Math.round((img.naturalWidth || img.width) * s), H = Math.round((img.naturalHeight || img.height) * s);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H);
    return load().then(function (sg) {
      var r = sg.segment(c), ms = r.confidenceMasks || [], mk = ms.length > 1 ? ms[ms.length - 1] : ms[0];
      if (!mk) throw new Error("no mask");
      var mw = mk.width, mh = mk.height, a = mk.getAsFloat32Array().slice();
      ms.forEach(function (q) { q.close && q.close(); });
      var cn = (a[0] + a[mw - 1] + a[(mh - 1) * mw] + a[mh * mw - 1]) / 4, ct = a[Math.floor(mh / 2) * mw + Math.floor(mw / 2)];
      if (cn > 0.5 && ct < 0.5) for (var j = 0; j < a.length; j++) a[j] = 1 - a[j];
      var d = x.getImageData(0, 0, W, H), p = d.data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
        var v = a[Math.min(mh - 1, Math.floor(yy * mh / H)) * mw + Math.min(mw - 1, Math.floor(xx * mw / W))];
        if (v > 0.5) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        v = Math.max(0, Math.min(1, (v - 0.3) / 0.4)); p[(yy * W + xx) * 4 + 3] = Math.round(p[(yy * W + xx) * 4 + 3] * v);
      }
      x.putImageData(d, 0, 0);
      return { c: c, box: x1 > x0 ? { x0: x0, y0: y0, x1: x1, y1: y1 } : null };
    });
  }
  window.boscAICut = cut;
  function readImg(f) { return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(f); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }
  function flat(c, bgc) { if (bgc === "none") return c; var o = document.createElement("canvas"); o.width = c.width; o.height = c.height; var y = o.getContext("2d"); y.fillStyle = bgc; y.fillRect(0, 0, o.width, o.height); y.drawImage(c, 0, 0); return o; }
  function dlBtn(out, c, name, type) { c.toBlob(function (b) { var l = document.createElement("a"); l.className = "btn"; l.href = URL.createObjectURL(b); l.download = name; l.textContent = "⬇️ डाउनलोड"; l.style.cssText = "margin-top:8px;display:inline-block"; out.appendChild(document.createElement("br")); out.appendChild(l); }, type, 0.95); }
  function prev(out, c) { out.innerHTML = ""; var pv = new Image(); pv.src = c.toDataURL("image/png"); pv.style.cssText = "max-width:100%;max-height:320px;border-radius:10px;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/16px 16px"; out.appendChild(pv); }
  function err(out, e) { out.textContent = "AI नहीं चल पाया (" + (e && e.message || e) + "). इंटरनेट जांचें और दोबारा आज़माएं।"; }

  // Background Remover panel
  var b1 = $("bg-ai");
  if (b1) b1.onclick = function () {
    var out = $("bg-out"), f = $("bg-file").files[0]; if (!f) { out.textContent = "पहले फोटो चुनें।"; return; }
    b1.disabled = true; out.textContent = "⏳ AI लोड हो रहा है (पहली बार ~2.5 MB)…";
    readImg(f).then(cut).then(function (r) { var o = flat(r.c, $("bg-color").value); prev(out, o); dlBtn(out, o, "ai-no-background.png", "image/png"); })
      .catch(function (e) { err(out, e); }).then(function () { b1.disabled = false; });
  };

  // Passport panel: AI background + auto crop, then feed back into the sheet maker
  var b2 = $("pp-ai");
  if (b2) b2.onclick = function () {
    var out = $("pp-out"), inp = $("pp-file"), f = inp.files[0]; if (!f) { out.textContent = "पहले फोटो चुनें।"; return; }
    var mm = $("pp-size").value.split(","), ratio = +mm[1] / +mm[0], bgc = $("pp-bg").value;
    b2.disabled = true; out.textContent = "⏳ AI लोड हो रहा है (पहली बार ~2.5 MB)…";
    readImg(f).then(cut).then(function (r) {
      var src = r.c, b = r.box || { x0: 0, y0: 0, x1: src.width - 1, y1: src.height - 1 };
      var pw = (b.x1 - b.x0) * 1.05, cw = Math.max(pw, (b.y1 - b.y0) * 0.75 / ratio); // shoulders width, keep head+shoulders
      var ch = cw * ratio, cx = (b.x0 + b.x1) / 2, top = b.y0 - ch * 0.1;
      var OW = 700, OH = Math.round(OW * ratio), o = document.createElement("canvas"); o.width = OW; o.height = OH;
      var g = o.getContext("2d"); g.fillStyle = bgc; g.fillRect(0, 0, OW, OH);
      g.drawImage(src, cx - cw / 2, top, cw, ch, 0, 0, OW, OH);
      prev(out, o);
      o.toBlob(function (bl) {
        try { var dt = new DataTransfer(); dt.items.add(new File([bl], "ai-passport.jpg", { type: "image/jpeg" })); inp.files = dt.files; } catch (e) {}
        var n = document.createElement("p"); n.className = "fineprint"; n.textContent = "✅ AI फोटो तैयार। अब \"शीट बनाएं\" दबाएं, यही फोटो शीट में लगेगी। चेहरा ठीक न दिखे तो फोटो बदलकर फिर आज़माएं।"; out.appendChild(n);
        dlBtn(out, o, "ai-passport.jpg", "image/jpeg");
      }, "image/jpeg", 0.95);
    }).catch(function (e) { err(out, e); }).then(function () { b2.disabled = false; });
  };
  // Joint / family photo: 2-4 people, AI cut each, same background, side by side
  var b3 = $("jt-go");
  if (b3) b3.onclick = function () {
    var out = $("jt-out"), fs = Array.prototype.slice.call($("jt-file").files || []);
    if (fs.length < 2 || fs.length > 4) { out.textContent = "2 से 4 फोटो एक साथ चुनें।"; return; }
    var size = $("jt-size").value, bgc = $("jt-bg").value, DPI = 300, cm = DPI / 2.54, n = fs.length;
    var cellW = Math.round(3.5 * cm), cellH = Math.round(4.5 * cm), W, H;
    if (size === "pp") { W = cellW * n; H = cellH; }
    else { var dim = size === "5x7" ? [7, 5] : [6, 4]; W = dim[0] * DPI; H = dim[1] * DPI; }
    b3.disabled = true; out.textContent = "⏳ AI लोड हो रहा है, फिर एक-एक फोटो बनेगी…";
    var cuts = [], chain = Promise.resolve();
    fs.forEach(function (f, i) { chain = chain.then(function () { out.textContent = "⏳ फोटो " + (i + 1) + "/" + n + " प्रोसेस हो रही है…"; return readImg(f).then(cut).then(function (r) { cuts.push(r); }); }); });
    chain.then(function () {
      var o = document.createElement("canvas"); o.width = W; o.height = H; var g = o.getContext("2d"); g.fillStyle = bgc; g.fillRect(0, 0, W, H);
      var cw = size === "pp" ? cellW : Math.floor(W * 0.94 / n), chh = size === "pp" ? cellH : Math.min(Math.round(cw * 4.5 / 3.5), Math.round(H * 0.94));
      cw = size === "pp" ? cw : Math.round(chh * 3.5 / 4.5 * 1.0) > cw ? cw : Math.round(chh * 3.5 / 4.5);
      var ratio = chh / cw, startX = Math.round((W - cw * n) / 2), y = H - chh;
      cuts.forEach(function (r, i) {
        var src = r.c, b = r.box || { x0: 0, y0: 0, x1: src.width - 1, y1: src.height - 1 };
        var sw = Math.max((b.x1 - b.x0) * 1.05, (b.y1 - b.y0) * 0.75 / ratio), sh = sw * ratio, cx = (b.x0 + b.x1) / 2, top = b.y0 - sh * 0.1;
        g.drawImage(src, cx - sw / 2, top, sw, sh, startX + i * cw, y, cw, chh);
      });
      prev(out, o);
      var n2 = document.createElement("p"); n2.className = "fineprint"; n2.textContent = "✅ तैयार (" + (size === "pp" ? (3.5 * n) + "×4.5 cm" : size.replace("x", "×") + " इंच") + ", 300 DPI)। प्रिंट करते समय \"Actual size / 100%\" चुनें।"; out.appendChild(n2);
      dlBtn(out, o, "joint-photo.jpg", "image/jpeg");
    }).catch(function (e) { err(out, e); }).then(function () { b3.disabled = false; });
  };
})();

// ---------- PDF page organizer + land area converter ----------
(function () {
  var $ = function (i) { return document.getElementById(i); }, B = window.BT;
  if (!B || !$("po-go")) return;
  var N = 0;
  function pages(str, n) { var out = []; (str || "").split(",").forEach(function (p) { p = p.trim(); if (!p) return; var m = p.split("-"); var a = parseInt(m[0], 10), b = m[1] ? parseInt(m[1], 10) : a; if (!a || !b) return; for (var i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= n && out.indexOf(i) < 0) out.push(i); }); return out; }
  $("po-file").onchange = function () {
    var f = $("po-file").files[0]; $("po-info").textContent = ""; if (!f) return;
    B.readBuf(f).then(function (buf) { return B.pdflib().then(function (L) { return L.PDFDocument.load(buf, { ignoreEncryption: true }); }); })
      .then(function (d) { N = d.getPageCount(); $("po-info").textContent = "इस PDF में " + N + " पेज हैं।"; }).catch(function () { $("po-info").textContent = "PDF नहीं खुली। पासवर्ड वाली हो तो पहले PDF Password Remover चलाएं।"; });
  };
  $("po-go").onclick = function () {
    var out = $("po-out"), f = $("po-file").files[0]; if (!f) return B.say(out, "पहले PDF चुनें।");
    B.say(out, "बन रही है…");
    B.readBuf(f).then(function (buf) {
      return B.pdflib().then(function (L) {
        return L.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (src) {
          var n = src.getPageCount(), del = pages($("po-del").value, n), ord = pages($("po-order").value, n), list = [];
          ord.forEach(function (p) { if (del.indexOf(p) < 0) list.push(p); });
          for (var i = 1; i <= n; i++) if (list.indexOf(i) < 0 && del.indexOf(i) < 0) list.push(i);
          if (!list.length) throw new Error("सारे पेज हटा दिए गए, कम से कम एक पेज रखें।");
          var deg = +$("po-rot").value, rp = $("po-rpages").value.trim() ? pages($("po-rpages").value, n) : null;
          return L.PDFDocument.create().then(function (dst) {
            return dst.copyPages(src, list.map(function (p) { return p - 1; })).then(function (cp) {
              cp.forEach(function (pg, k) { if (deg && (!rp || rp.indexOf(list[k]) >= 0)) pg.setRotation(L.degrees((pg.getRotation().angle + deg) % 360)); dst.addPage(pg); });
              return dst.save().then(function (bytes) { return [bytes, list.length]; });
            });
          });
        });
      });
    }).then(function (r) { out.innerHTML = ""; B.say(out, "तैयार: " + r[1] + " पेज।"); B.dl(out, r[0], "application/pdf", "organized.pdf", "PDF डाउनलोड"); })
      .catch(function (e) { B.say(out, e.message || "नहीं बन पाया।"); });
  };
  // land converter (Jharkhand kattha/dhur/bigha by chosen local standard)
  var U = [["डिसमिल", 435.6], ["एकड़", 43560], ["हेक्टेयर", 107639.104], ["वर्ग फुट", 1], ["वर्ग मीटर", 10.7639104], ["गज", 9]];
  function kat() { var v = $("ld-std").value; if (v !== "c") return +v; var d = parseFloat($("ld-kd").value); return d > 0 ? d * 435.6 : 0; }
  function land() {
    var v = parseFloat($("ld-v").value), uv = $("ld-u").value, o = $("ld-out"), k = kat();
    $("ld-kd").parentNode.style.display = $("ld-std").value === "c" ? "" : "none";
    if (!(v >= 0)) { o.textContent = ""; return; }
    var u = uv === "k" ? k : uv === "d" ? k / 20 : uv === "b" ? k * 20 : +uv;
    if (!u) { o.textContent = "अपना स्थानीय कट्ठा मान डिसमिल में डालें।"; return; }
    var sq = v * u, list = U.slice(); if (k) list = list.concat([["कट्ठा", k], ["धुर", k / 20], ["बीघा", k * 20]]);
    o.innerHTML = list.map(function (x) { var r = sq / x[1]; return "<div><b>" + x[0] + ":</b> " + r.toLocaleString("en-IN", { maximumFractionDigits: r < 1 ? 4 : 2 }) + "</div>"; }).join("");
  }
  if ($("ld-v")) { $("ld-v").oninput = land; $("ld-u").onchange = land; $("ld-std").onchange = land; $("ld-kd").oninput = land; land(); }
})();
