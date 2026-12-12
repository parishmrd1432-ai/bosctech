// BOSC tools batch 3: JPG→PDF, PDF→JPG, PDF split, PDF watermark, QR, photo editor, cam scanner,
// multiple ID cards on A4, gold/silver calculator, joint photo. Runs fully in the browser.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var B = window.BT;
  if (!B || !$("j2-go")) return;
  var say = B.say, fail = B.fail, kb = B.kb, dl = B.dl, wc = B.whiteCanvas;
  var MM = 72 / 25.4; // PDF points per mm

  function parseRanges(str, n) {
    str = (str || "").replace(/\s/g, "");
    if (!str) { var all = []; for (var i = 1; i <= n; i++) all.push(i); return [all]; }
    return str.split(",").filter(Boolean).map(function (part) {
      var m = part.split("-"), a = parseInt(m[0], 10), b = m.length > 1 ? parseInt(m[1], 10) || n : a, g = [];
      if (!a || a < 1) throw new Error("पेज नंबर सही लिखें, जैसे 1-3,5");
      for (var k = a; k <= Math.min(b, n); k++) g.push(k);
      return g;
    }).filter(function (g) { return g.length; });
  }
  function levels(c, strength) {
    // auto levels: stretch each channel between its 0.5% and 99.5% points
    var x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height), p = d.data, n = p.length / 4;
    var luts = [0, 1, 2].map(function (ch) {
      var h = new Uint32Array(256), i;
      for (i = ch; i < p.length; i += 4) h[p[i]]++;
      var lo = 0, hi = 255, acc = 0;
      while (lo < 255 && (acc += h[lo]) < n * 0.005) lo++;
      acc = 0; while (hi > 0 && (acc += h[hi]) < n * 0.005) hi--;
      if (hi - lo < 10) { lo = 0; hi = 255; }
      var lut = new Uint8ClampedArray(256);
      for (i = 0; i < 256; i++) { var v = (i - lo) * 255 / (hi - lo); lut[i] = i + (v - i) * (strength == null ? 1 : strength); }
      return lut;
    });
    for (var i = 0; i < p.length; i += 4) { p[i] = luts[0][p[i]]; p[i + 1] = luts[1][p[i + 1]]; p[i + 2] = luts[2][p[i + 2]]; }
    x.putImageData(d, 0, 0);
  }
  B.levels = levels;
  function sharpen(c, amt) {
    if (!amt) return;
    var x = c.getContext("2d"), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), s = new Uint8ClampedArray(d.data), p = d.data, k = amt;
    for (var y = 1; y < h - 1; y++) for (var X = 1; X < w - 1; X++) {
      var i = (y * w + X) * 4;
      for (var ch = 0; ch < 3; ch++) {
        var v = s[i + ch];
        p[i + ch] = v + k * (4 * v - s[i + ch - 4] - s[i + ch + 4] - s[i + ch - w * 4] - s[i + ch + w * 4]);
      }
    }
    x.putImageData(d, 0, 0);
  }
  function adaptiveBW(c) {
    var x = c.getContext("2d"), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), p = d.data;
    var g = new Float32Array(w * h), I = new Float64Array((w + 1) * (h + 1)), i, X, y;
    for (i = 0; i < w * h; i++) g[i] = p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114;
    for (y = 0; y < h; y++) { var row = 0; for (X = 0; X < w; X++) { row += g[y * w + X]; I[(y + 1) * (w + 1) + X + 1] = I[y * (w + 1) + X + 1] + row; } }
    var r = Math.max(8, Math.round(Math.max(w, h) / 40));
    for (y = 0; y < h; y++) for (X = 0; X < w; X++) {
      var x1 = Math.max(0, X - r), y1 = Math.max(0, y - r), x2 = Math.min(w, X + r + 1), y2 = Math.min(h, y + r + 1);
      var sum = I[y2 * (w + 1) + x2] - I[y1 * (w + 1) + x2] - I[y2 * (w + 1) + x1] + I[y1 * (w + 1) + x1];
      var mean = sum / ((x2 - x1) * (y2 - y1)), v = g[y * w + X] < mean * 0.9 ? Math.max(0, g[y * w + X] - 60) : 255;
      i = (y * w + X) * 4; p[i] = p[i + 1] = p[i + 2] = v;
    }
    x.putImageData(d, 0, 0);
  }
  function toBlob(c, type, q) { return new Promise(function (ok) { c.toBlob(ok, type, q); }); }
  function showImg(out, blob, alt) { var im = new Image(); im.src = URL.createObjectURL(blob); im.alt = alt || ""; out.appendChild(im); }
  function note(out, t) { var p = document.createElement("p"); p.className = "x-count"; p.textContent = t; out.appendChild(p); }

  // Build a PDF with card images placed at exact mm sizes, with vector cut lines
  B.cardPdf = function (pageMM, pages, cut) {
    return B.pdflib().then(function (L) {
      return L.PDFDocument.create().then(function (pd) {
        var pi = 0;
        function nextPage() {
          if (pi >= pages.length) return pd.save();
          var items = pages[pi++], page = pd.addPage([pageMM[0] * MM, pageMM[1] * MM]), k = 0;
          function nextItem() {
            if (k >= items.length) return nextPage();
            var it = items[k++];
            return B.jpeg(it.canvas, 0.95).then(function (b) { return pd.embedJpg(b); }).then(function (img) {
              var w = it.w * MM, h = it.h * MM, x = it.x * MM, y = (pageMM[1] - it.y - it.h) * MM;
              if (it.rot) page.drawImage(img, { x: x + w, y: y + h, width: w, height: h, rotate: L.degrees(180) });
              else page.drawImage(img, { x: x, y: y, width: w, height: h });
              if (cut) page.drawRectangle({ x: x, y: y, width: w, height: h, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.4, borderDashArray: [3, 2] });
              return nextItem();
            });
          }
          return nextItem();
        }
        return nextPage();
      });
    });
  };

  // ---------- JPG → PDF ----------
  var j2 = B.fileList($("j2-file"), $("j2-list"));
  $("j2-go").addEventListener("click", function () {
    var out = $("j2-out"), btn = this;
    if (!j2.length) return say(out, "पहले फोटो चुनें।");
    btn.disabled = true;
    var size = $("j2-size").value, m = +$("j2-margin").value, q = +$("j2-q").value, L, pd, i = 0;
    var sizes = { a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] };
    B.pdflib().then(function (lib) { L = lib; return L.PDFDocument.create(); }).then(function (d) {
      pd = d;
      function next() {
        if (i >= j2.length) return pd.save();
        var f = j2[i++]; say(out, "⏳ " + i + "/" + j2.length);
        return B.loadImg(f).then(function (img) {
          return B.jpeg(B.imgCanvas(img), q).then(function (b) { return pd.embedJpg(b); }).then(function (im) {
            var W, H;
            if (size === "fit") { W = im.width * 0.75 + 2 * m; H = im.height * 0.75 + 2 * m; }
            else { var s = sizes[size], land = im.width > im.height; W = land ? s[1] : s[0]; H = land ? s[0] : s[1]; }
            var sc = Math.min((W - 2 * m) / im.width, (H - 2 * m) / im.height);
            pd.addPage([W, H]).drawImage(im, { x: (W - im.width * sc) / 2, y: (H - im.height * sc) / 2, width: im.width * sc, height: im.height * sc });
            return next();
          });
        });
      }
      return next();
    }).then(function (bytes) {
      say(out, "✅ " + j2.length + " पेज की PDF · " + kb(bytes.length));
      dl(out, bytes, "application/pdf", "photos.pdf");
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- PDF → JPG ----------
  $("p2-go").addEventListener("click", function () {
    var out = $("p2-out"), f = $("p2-file").files[0], btn = this;
    if (!f) return say(out, "पहले PDF चुनें।");
    btn.disabled = true;
    var dpi = +$("p2-dpi").value, links = [];
    B.readBuf(f).then(function (b) { return B.openPdf(b, $("p2-pw").value.trim()); }).then(function (doc) {
      var list = [].concat.apply([], parseRanges($("p2-pages").value, doc.numPages)), k = 0;
      out.innerHTML = "";
      var base = f.name.replace(/\.pdf$/i, "");
      function next() {
        if (k >= list.length) return;
        var n = list[k++];
        note(out, "⏳ पेज " + n);
        return B.renderPage(doc, n, dpi / 72).then(function (r) { return toBlob(r.canvas, "image/jpeg", 0.92); }).then(function (blob) {
          out.lastChild.remove();
          var a = dl(out, blob, "image/jpeg", base + "-page" + n + ".jpg", "पेज " + n + " (" + kb(blob.size) + ")");
          links.push(a); return B.wait().then(next);
        });
      }
      return next();
    }).then(function () {
      if (links.length > 1) {
        var all = document.createElement("button"); all.type = "button"; all.className = "btn"; all.textContent = "⬇️ सभी डाउनलोड करें";
        all.addEventListener("click", function () { links.forEach(function (a, i) { setTimeout(function () { a.click(); }, i * 400); }); });
        out.insertBefore(all, out.firstChild);
      }
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- PDF Splitter ----------
  $("ps-go").addEventListener("click", function () {
    var out = $("ps-out"), f = $("ps-file").files[0], btn = this, mode = $("ps-mode").value;
    if (!f) return say(out, "पहले PDF चुनें।");
    btn.disabled = true;
    var L, src;
    Promise.all([B.pdflib(), B.readBuf(f)]).then(function (r) {
      L = r[0];
      return L.PDFDocument.load(r[1]).catch(function () { throw new Error("यह PDF लॉक है। पहले PDF Merger में पासवर्ड डालकर खुली PDF बनाएं, फिर यहाँ डालें।"); });
    }).then(function (s) {
      src = s;
      var n = src.getPageCount(), groups = parseRanges($("ps-pages").value, n);
      if (mode === "range") groups = [[].concat.apply([], groups)];
      if (mode === "each") groups = [].concat.apply([], groups).map(function (p) { return [p]; });
      out.innerHTML = ""; note(out, "कुल " + n + " पेज।");
      var base = f.name.replace(/\.pdf$/i, ""), gi = 0;
      function next() {
        if (gi >= groups.length) return;
        var g = groups[gi++];
        return L.PDFDocument.create().then(function (pd) {
          return pd.copyPages(src, g.map(function (p) { return p - 1; })).then(function (ps) { ps.forEach(function (p) { pd.addPage(p); }); return pd.save(); });
        }).then(function (bytes) {
          var label = g.length === 1 ? "पेज " + g[0] : "पेज " + g[0] + "-" + g[g.length - 1];
          dl(out, bytes, "application/pdf", base + "-" + label.replace(/\s/g, "") + ".pdf", label + " (" + kb(bytes.length) + ")");
          return next();
        });
      }
      return next();
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- PDF Watermark ----------
  $("wm-op").addEventListener("input", function () { $("wm-opv").textContent = this.value; });
  function textStamp(text, color) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), fs = 120;
    x.font = "bold " + fs + "px 'Noto Sans Devanagari', 'Mangal', sans-serif";
    c.width = Math.ceil(x.measureText(text).width) + 40; c.height = Math.round(fs * 1.5);
    x.font = "bold " + fs + "px 'Noto Sans Devanagari', 'Mangal', sans-serif";
    x.fillStyle = color; x.textBaseline = "middle"; x.fillText(text, 20, c.height / 2);
    return c;
  }
  $("wm-go").addEventListener("click", function () {
    var out = $("wm-out"), f = $("wm-file").files[0], logo = $("wm-logo").files[0], text = $("wm-text").value.trim(), btn = this;
    if (!f) return say(out, "पहले PDF चुनें।");
    if (!logo && !text) return say(out, "टेक्स्ट लिखें या लोगो चुनें।");
    btn.disabled = true;
    var L, pd, op = +$("wm-op").value / 100, pos = $("wm-pos").value;
    Promise.all([B.pdflib(), B.readBuf(f), logo ? B.loadImg(logo) : Promise.resolve(null)]).then(function (r) {
      L = r[0];
      var stamp = r[2] ? B.imgCanvas(r[2]) : textStamp(text, $("wm-color").value);
      if (r[2]) { var c = document.createElement("canvas"); c.width = stamp.width; c.height = stamp.height; c.getContext("2d").drawImage(r[2], 0, 0); stamp = c; }
      return L.PDFDocument.load(r[1]).catch(function () { throw new Error("यह PDF लॉक है। पहले PDF Merger में पासवर्ड डालकर खुली PDF बनाएं।"); })
        .then(function (d) { pd = d; return toBlob(stamp, "image/png"); }).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return pd.embedPng(ab); });
    }).then(function (img) {
      pd.getPages().forEach(function (pg) {
        var W = pg.getWidth(), H = pg.getHeight(), ratio = img.height / img.width;
        if (pos === "center") {
          var w = Math.min(W, H) * 0.8, h = w * ratio, a = Math.atan2(H, W), deg = a * 180 / Math.PI;
          var cx = W / 2 - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a), cy = H / 2 - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a);
          pg.drawImage(img, { x: cx, y: cy, width: w, height: h, rotate: L.degrees(deg), opacity: op });
        } else if (pos === "tile") {
          var tw = W / 3, th = tw * ratio;
          for (var y = 20; y < H; y += th * 3) for (var x = 10; x < W; x += tw * 1.4) pg.drawImage(img, { x: x, y: y, width: tw, height: th, rotate: L.degrees(30), opacity: op });
        } else {
          var bw = W * 0.3, bh = bw * ratio; pg.drawImage(img, { x: W - bw - 20, y: 20, width: bw, height: bh, opacity: op });
        }
      });
      return pd.save();
    }).then(function (bytes) {
      say(out, "✅ वॉटरमार्क लगा · " + pd.getPageCount() + " पेज · " + kb(bytes.length));
      dl(out, bytes, "application/pdf", f.name.replace(/\.pdf$/i, "") + "-watermark.pdf");
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- QR Code ----------
  $("qr-type").addEventListener("change", function () {
    var t = this.value;
    document.querySelector("[data-qr=text]").hidden = t !== "text";
    document.querySelector("[data-qr=upi]").hidden = t !== "upi";
    document.querySelector("[data-qr=num]").hidden = !(t === "wa" || t === "tel");
  });
  $("qr-go").addEventListener("click", function () {
    var out = $("qr-out"), t = $("qr-type").value, data = "";
    if (t === "text") data = $("qr-text").value.trim();
    if (t === "upi") {
      var id = $("qr-upi").value.trim();
      if (!/^[\w.\-]+@[\w]+$/.test(id)) return say(out, "सही UPI ID लिखें, जैसे name@bank");
      data = "upi://pay?pa=" + encodeURIComponent(id) + "&pn=" + encodeURIComponent($("qr-name").value.trim() || id) + "&cu=INR";
      if (+$("qr-amt").value > 0) data += "&am=" + (+$("qr-amt").value).toFixed(2);
    }
    if (t === "wa" || t === "tel") {
      var n = $("qr-num").value.replace(/\D/g, "");
      if (n.length !== 10) return say(out, "10 अंक का मोबाइल नंबर लिखें।");
      data = t === "wa" ? "https://wa.me/91" + n : "tel:+91" + n;
    }
    if (!data) return say(out, "पहले जानकारी भरें।");
    B.loadScript("/lib/qrcode.js").then(function () {
      var Q = window.qrcode; Q.stringToBytes = Q.stringToBytesFuncs["UTF-8"];
      var q = Q(0, "M"); q.addData(data); q.make();
      var size = +$("qr-size").value, cap = $("qr-cap").value.trim(), cnt = q.getModuleCount(), cell = Math.floor(size / (cnt + 8)), m = Math.round((size - cell * cnt) / 2);
      var c = wc(size, size + (cap ? Math.round(size * 0.12) : 0)), x = c.getContext("2d");
      x.fillStyle = "#000";
      for (var r = 0; r < cnt; r++) for (var k = 0; k < cnt; k++) if (q.isDark(r, k)) x.fillRect(m + k * cell, m + r * cell, cell, cell);
      if (cap) { x.font = "bold " + Math.round(size * 0.055) + "px sans-serif"; x.textAlign = "center"; x.fillText(cap, size / 2, size + Math.round(size * 0.05)); }
      return toBlob(c, "image/png");
    }).then(function (blob) {
      out.innerHTML = ""; showImg(out, blob, "QR code"); note(out, "स्कैन करके जांच लें।");
      dl(out, blob, "image/png", "qr-code.png");
    }).catch(function (e) { fail(out, e); });
  });

  // ---------- Photo Editor ----------
  var ED = { orig: null, st: null, hist: [] };
  var edDefault = function () { return { r90: 0, rot: 0, b: 100, c: 100, s: 100, sh: 0, mode: "", auto: false }; };
  function edSync() { ["b", "c", "s", "sh", "rot"].forEach(function (k) { $("ed-" + k).value = ED.st[k]; }); $("ed-mode").value = ED.st.mode; }
  function edRender(maxSide) {
    var o = ED.orig, st = ED.st, sc = Math.min(1, maxSide / Math.max(o.width, o.height));
    var w = o.width * sc, h = o.height * sc, q = st.r90 % 2 ? [h, w] : [w, h];
    var c = wc(q[0], q[1]), x = c.getContext("2d");
    x.translate(c.width / 2, c.height / 2); x.rotate((st.r90 * 90 + st.rot) * Math.PI / 180);
    var f = st.rot ? 1 + Math.abs(Math.sin(st.rot * Math.PI / 180)) * 0.9 : 1; // zoom a little so tilted corners stay filled
    x.drawImage(o, -w / 2 * f, -h / 2 * f, w * f, h * f); x.setTransform(1, 0, 0, 1, 0, 0);
    if (st.auto) levels(c, 1);
    var d = x.getImageData(0, 0, c.width, c.height), p = d.data, bb = st.b / 100, cc = st.c / 100, ss = st.s / 100;
    if (bb !== 1 || cc !== 1 || ss !== 1 || st.mode === "gray") {
      for (var i = 0; i < p.length; i += 4) {
        var r = (p[i] * bb - 128) * cc + 128, g = (p[i + 1] * bb - 128) * cc + 128, b = (p[i + 2] * bb - 128) * cc + 128;
        var l = r * 0.299 + g * 0.587 + b * 0.114;
        if (st.mode === "gray") r = g = b = l; else { r = l + (r - l) * ss; g = l + (g - l) * ss; b = l + (b - l) * ss; }
        p[i] = r; p[i + 1] = g; p[i + 2] = b;
      }
      x.putImageData(d, 0, 0);
    }
    sharpen(c, st.sh / 100 * 0.6);
    if (st.mode === "bw") adaptiveBW(c);
    return c;
  }
  function edPreview() {
    var cv = $("ed-canvas"), c = edRender(1000);
    cv.width = c.width; cv.height = c.height; cv.getContext("2d").drawImage(c, 0, 0);
  }
  function edPush() { ED.hist.push(JSON.stringify(ED.st)); if (ED.hist.length > 30) ED.hist.shift(); }
  $("ed-file").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    B.loadImg(f).then(function (img) {
      var sc = Math.min(1, 4000 / Math.max(img.naturalWidth, img.naturalHeight)), c = wc(img.naturalWidth * sc, img.naturalHeight * sc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      ED.orig = c; ED.st = edDefault(); ED.hist = []; edSync(); $("ed-work").hidden = false; $("ed-out").innerHTML = ""; edPreview();
    }).catch(function (e) { fail($("ed-out"), e); });
  });
  ["b", "c", "s", "sh", "rot"].forEach(function (k) {
    $("ed-" + k).addEventListener("pointerdown", edPush);
    $("ed-" + k).addEventListener("input", function () { ED.st[k] = +this.value; edPreview(); });
  });
  $("ed-mode").addEventListener("change", function () { edPush(); ED.st.mode = this.value; edPreview(); });
  $("ed-auto").addEventListener("click", function () { edPush(); ED.st.auto = !ED.st.auto; if (ED.st.auto && ED.st.sh < 25) ED.st.sh = 25; edSync(); edPreview(); });
  $("ed-rl").addEventListener("click", function () { edPush(); ED.st.r90 = (ED.st.r90 + 3) % 4; edPreview(); });
  $("ed-rr").addEventListener("click", function () { edPush(); ED.st.r90 = (ED.st.r90 + 1) % 4; edPreview(); });
  $("ed-undo").addEventListener("click", function () { if (ED.hist.length) { ED.st = JSON.parse(ED.hist.pop()); edSync(); edPreview(); } });
  $("ed-reset").addEventListener("click", function () { edPush(); ED.st = edDefault(); edSync(); edPreview(); });
  function edSave(type, ext) {
    var out = $("ed-out"); say(out, "⏳ पूरी क्वालिटी में बना रहे हैं…");
    setTimeout(function () {
      var c = edRender(4000);
      toBlob(c, type, 0.95).then(function (blob) { out.innerHTML = ""; note(out, c.width + " × " + c.height + " px · " + kb(blob.size)); dl(out, blob, type, "edited." + ext); });
    }, 30);
  }
  $("ed-jpg").addEventListener("click", function () { edSave("image/jpeg", "jpg"); });
  $("ed-png").addEventListener("click", function () { edSave("image/png", "png"); });

  // ---------- Cam Scanner ----------
  var SC = { img: null, pts: null, ds: 1, drag: -1 };
  function scDraw() {
    var cv = $("sc-canvas"), c = SC.img, stage = cv.parentNode.clientWidth || 600;
    SC.ds = Math.min(1, stage / c.width); cv.width = c.width * SC.ds; cv.height = c.height * SC.ds;
    var x = cv.getContext("2d"); x.drawImage(c, 0, 0, cv.width, cv.height);
    x.strokeStyle = "#16a34a"; x.lineWidth = 3; x.fillStyle = "rgba(22,163,74,.15)"; x.beginPath();
    SC.pts.forEach(function (p, i) { i ? x.lineTo(p.x * SC.ds, p.y * SC.ds) : x.moveTo(p.x * SC.ds, p.y * SC.ds); }); x.closePath(); x.fill(); x.stroke();
    SC.pts.forEach(function (p) { x.beginPath(); x.arc(p.x * SC.ds, p.y * SC.ds, 14, 0, 7); x.fillStyle = "rgba(255,255,255,.85)"; x.fill(); x.stroke(); });
  }
  $("sc-file").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    B.loadImg(f).then(function (img) {
      var sc = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight)), c = wc(img.naturalWidth * sc, img.naturalHeight * sc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      var w = c.width, h = c.height, m = 0.06;
      SC.img = c; SC.pts = [{ x: w * m, y: h * m }, { x: w * (1 - m), y: h * m }, { x: w * (1 - m), y: h * (1 - m) }, { x: w * m, y: h * (1 - m) }];
      $("sc-work").hidden = false; $("sc-out").innerHTML = ""; scDraw();
    }).catch(function (e) { fail($("sc-out"), e); });
  });
  (function () {
    var cv = $("sc-canvas");
    function pt(e) { var b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * (cv.width / b.width) / SC.ds, y: (e.clientY - b.top) * (cv.height / b.height) / SC.ds }; }
    cv.addEventListener("pointerdown", function (e) {
      var p = pt(e), best = -1, bd = 1e9;
      SC.pts.forEach(function (q, i) { var d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = i; } });
      if (bd * SC.ds < 60) { SC.drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.addEventListener("pointermove", function (e) {
      if (SC.drag < 0) return; var p = pt(e);
      SC.pts[SC.drag] = { x: Math.max(0, Math.min(SC.img.width, p.x)), y: Math.max(0, Math.min(SC.img.height, p.y)) }; scDraw(); e.preventDefault();
    });
    function up() { SC.drag = -1; }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  })();
  function homography(src, dst) {
    // solve for H mapping dst(u,v) -> src(x,y)
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var u = dst[i].x, v = dst[i].y, x = src[i].x, y = src[i].y;
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
      A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
    }
    for (var c = 0; c < 8; c++) { // gaussian elimination
      var mx = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[mx][c])) mx = r;
      var t = A[c]; A[c] = A[mx]; A[mx] = t; t = b[c]; b[c] = b[mx]; b[mx] = t;
      for (r = c + 1; r < 8; r++) { var f = A[r][c] / A[c][c]; for (var k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
    }
    var h = new Array(8);
    for (var i2 = 7; i2 >= 0; i2--) { var s = b[i2]; for (var j = i2 + 1; j < 8; j++) s -= A[i2][j] * h[j]; h[i2] = s / A[i2][i2]; }
    return h;
  }
  $("sc-go").addEventListener("click", function () {
    var out = $("sc-out"), P = SC.pts, shape = $("sc-shape").value, filt = $("sc-filter").value;
    var d = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
    var w = (d(P[0], P[1]) + d(P[3], P[2])) / 2, h = (d(P[0], P[3]) + d(P[1], P[2])) / 2;
    if (shape === "a4") h = w * 297 / 210; if (shape === "card") h = w * 54 / 85.6; if (shape === "cardp") h = w * 85.6 / 54;
    var sc = Math.min(2480 / Math.max(w, h), 2.5); w = Math.round(w * sc); h = Math.round(h * sc);
    say(out, "⏳ स्कैन हो रहा है…");
    setTimeout(function () {
      var H = homography(P, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]);
      var sctx = SC.img.getContext("2d"), S = sctx.getImageData(0, 0, SC.img.width, SC.img.height), sp = S.data, SW = SC.img.width, SH = SC.img.height;
      var c = wc(w, h), x = c.getContext("2d"), D = x.createImageData(w, h), dp = D.data;
      for (var v = 0; v < h; v++) for (var u = 0; u < w; u++) {
        var z = H[6] * u + H[7] * v + 1, X = (H[0] * u + H[1] * v + H[2]) / z, Y = (H[3] * u + H[4] * v + H[5]) / z;
        var x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, o = (v * w + u) * 4;
        if (x0 < 0 || y0 < 0 || x0 >= SW - 1 || y0 >= SH - 1) { dp[o] = dp[o + 1] = dp[o + 2] = 255; dp[o + 3] = 255; continue; }
        var i00 = (y0 * SW + x0) * 4, i10 = i00 + 4, i01 = i00 + SW * 4, i11 = i01 + 4;
        for (var ch = 0; ch < 3; ch++) dp[o + ch] = (sp[i00 + ch] * (1 - fx) + sp[i10 + ch] * fx) * (1 - fy) + (sp[i01 + ch] * (1 - fx) + sp[i11 + ch] * fx) * fy;
        dp[o + 3] = 255;
      }
      x.putImageData(D, 0, 0);
      if (filt === "color") { levels(c, 1); sharpen(c, 0.15); }
      if (filt === "gray") { B.gray(c); levels(c, 1); }
      if (filt === "bw") adaptiveBW(c);
      toBlob(c, "image/jpeg", 0.92).then(function (blob) {
        out.innerHTML = ""; showImg(out, blob, "स्कैन"); note(out, w + " × " + h + " px · " + kb(blob.size));
        dl(out, blob, "image/jpeg", "scan.jpg", "JPG डाउनलोड");
        return B.jpeg(c, 0.92).then(function (jb) {
          return B.pdflib().then(function (L) {
            return L.PDFDocument.create().then(function (pd) {
              return pd.embedJpg(jb).then(function (im) {
                var W = 595.28, Hh = 841.89, land = w > h; if (land) { W = 841.89; Hh = 595.28; }
                if (shape === "card" || shape === "cardp") { W = (shape === "card" ? 85.6 : 54) * MM; Hh = (shape === "card" ? 54 : 85.6) * MM; }
                var s = Math.min(W / w, Hh / h); pd.addPage([W, Hh]).drawImage(im, { x: (W - w * s) / 2, y: (Hh - h * s) / 2, width: w * s, height: h * s });
                return pd.save();
              });
            });
          });
        }).then(function (pb) { dl(out, pb, "application/pdf", "scan.pdf", "PDF डाउनलोड"); });
      }).catch(function (e) { fail(out, e); });
    }, 30);
  });
  window.addEventListener("resize", function () { if (SC.img && !$("sc-work").hidden) scDraw(); });

  // ---------- Multiple ID cards on A4 ----------
  var mi = B.fileList($("mi-file"), $("mi-list"));
  function cardFrom(img, fit, round, dpi) {
    var land = img.naturalWidth >= img.naturalHeight, wmm = land ? 85.6 : 54, hmm = land ? 54 : 85.6;
    var c = wc(wmm / 25.4 * dpi, hmm / 25.4 * dpi), x = c.getContext("2d");
    if (round) { var r = 3.2 / 25.4 * dpi, W = c.width, H = c.height; x.beginPath(); x.moveTo(r, 0); x.arcTo(W, 0, W, H, r); x.arcTo(W, H, 0, H, r); x.arcTo(0, H, 0, 0, r); x.arcTo(0, 0, W, 0, r); x.closePath(); x.clip(); }
    x.imageSmoothingQuality = "high";
    if (fit === "cover") { var s = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s; x.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh); }
    else x.drawImage(img, 0, 0, c.width, c.height);
    return { canvas: c, w: wmm, h: hmm };
  }
  $("mi-go").addEventListener("click", function () {
    var out = $("mi-out"), btn = this;
    if (!mi.length) return say(out, "कार्ड की फोटो चुनें।");
    btn.disabled = true;
    var files = mi.slice(0, 10), fit = $("mi-fit").value, round = $("mi-round").checked, cut = $("mi-cut").checked;
    Promise.all(files.map(B.loadImg)).then(function (imgs) {
      var cards = imgs.map(function (im) { return cardFrom(im, fit, round, 600); });
      var rowH = 54, gap = 3, rows = Math.ceil(cards.length / 2), top = (297 - (rows * rowH + (rows - 1) * gap)) / 2, left = (210 - (85.6 * 2 + 6)) / 2;
      var items = cards.map(function (c, i) {
        var col = i % 2, row = Math.floor(i / 2);
        return { canvas: c.canvas, w: c.w === 85.6 ? 85.6 : 54, h: c.h === 54 ? 54 : 85.6, x: left + col * (85.6 + 6) + (c.w < 85.6 ? (85.6 - 54) / 2 : 0), y: top + row * (rowH + gap) };
      });
      if (cards.some(function (c) { return c.h > 54; })) throw new Error("खड़ी (Portrait) कार्ड फोटो के लिए अभी ID Card Print Maker इस्तेमाल करें।");
      var dpi = 300, S = wc(210 / 25.4 * dpi, 297 / 25.4 * dpi), x = S.getContext("2d"), px = function (m) { return m / 25.4 * dpi; };
      items.forEach(function (it) {
        x.drawImage(it.canvas, px(it.x), px(it.y), px(it.w), px(it.h));
        if (cut) { x.save(); x.setLineDash([px(1.5), px(1)]); x.strokeStyle = "#9ca3af"; x.lineWidth = 2; x.strokeRect(px(it.x), px(it.y), px(it.w), px(it.h)); x.restore(); }
      });
      return Promise.all([toBlob(S, "image/jpeg", 0.95), B.cardPdf([210, 297], [items], cut)]);
    }).then(function (r) {
      out.innerHTML = ""; showImg(out, r[0], "A4 शीट");
      note(out, files.length + " कार्ड · असली साइज़ 85.6 × 54 mm · प्रिंट स्केल 100% रखें");
      dl(out, r[1], "application/pdf", "id-cards-a4.pdf", "PDF डाउनलोड (600 DPI)");
      dl(out, r[0], "image/jpeg", "id-cards-a4.jpg", "JPG डाउनलोड");
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- Gold & Silver ----------
  $("gd-metal").addEventListener("change", function () {
    var g = this.value === "gold";
    $("gd-rl").textContent = g ? "24K भाव ₹ प्रति 10 ग्राम" : "चांदी भाव ₹ प्रति किलो";
    $("gd-kf").hidden = !g;
  });
  $("gd-go").addEventListener("click", function () {
    var out = $("gd-out"), g = $("gd-metal").value === "gold", rate = +$("gd-rate").value, wt = +$("gd-wt").value;
    if (!rate || !wt) return say(out, "भाव और वज़न दोनों लिखें।");
    var perG = g ? rate / 10 * (+$("gd-k").value / 24) : rate / 1000;
    var metal = perG * wt, mk = metal * (+$("gd-mk").value || 0) / 100, gst = (metal + mk) * (+$("gd-gst").value || 0) / 100;
    var f = function (n) { return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 2 }); };
    out.innerHTML = "<p class=\"x-count\">धातु की कीमत: " + f(metal) + " (" + f(perG) + " प्रति ग्राम)<br>मेकिंग: " + f(mk) + "<br>GST: " + f(gst) + "<br><b>कुल: " + f(metal + mk + gst) + "</b></p>";
  });

  // ---------- Joint Photo ----------
  $("jt-go").addEventListener("click", function () {
    var out = $("jt-out"), a = $("jt-a").files[0], b = $("jt-b").files[0];
    if (!a || !b) return say(out, "दोनों फोटो चुनें।");
    var sz = $("jt-size").value.split(","), wmm = +sz[0], hmm = +sz[1], dpi = 300, px = function (m) { return Math.round(m / 25.4 * dpi); };
    Promise.all([B.loadImg(a), B.loadImg(b)]).then(function (imgs) {
      var J = wc(px(wmm), px(hmm)), x = J.getContext("2d"), half = J.width / 2;
      imgs.forEach(function (im, i) {
        var s = Math.max(half / im.naturalWidth, J.height / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
        x.save(); x.beginPath(); x.rect(i * half, 0, half, J.height); x.clip();
        x.drawImage(im, i * half + (half - dw) / 2, (J.height - dh) / 2, dw, dh); x.restore();
      });
      var pap = $("jt-paper").value;
      if (pap === "0") return Promise.all([toBlob(J, "image/jpeg", 0.95), null, J]);
      var pp = pap.split(","), S = wc(px(+pp[0]), px(+pp[1])), sx = S.getContext("2d"), g = px(4), m = px(6);
      var cols = Math.floor((S.width - 2 * m + g) / (J.width + g)), rows = Math.floor((S.height - 2 * m + g) / (J.height + g));
      for (var r = 0; r < rows; r++) for (var k = 0; k < cols; k++) {
        var X = m + k * (J.width + g), Y = m + r * (J.height + g); sx.drawImage(J, X, Y);
        sx.strokeStyle = "#bbb"; sx.lineWidth = 1; sx.strokeRect(X, Y, J.width, J.height);
      }
      return Promise.all([toBlob(J, "image/jpeg", 0.95), toBlob(S, "image/jpeg", 0.95), J, cols * rows]);
    }).then(function (r) {
      out.innerHTML = ""; showImg(out, r[1] || r[0], "जॉइंट फोटो");
      note(out, wmm + " × " + hmm + " mm" + (r[3] ? " · शीट पर " + r[3] + " फोटो" : ""));
      dl(out, r[0], "image/jpeg", "joint-photo.jpg", "एक फोटो");
      if (r[1]) dl(out, r[1], "image/jpeg", "joint-photo-sheet.jpg", "प्रिंट शीट");
    }).catch(function (e) { fail(out, e); });
  });
})();
