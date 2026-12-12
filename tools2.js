// BOSC PDF & card tools: PDF compressor to KB, PDF merger, image merger, ID card print maker.
// Everything runs in the browser; files never leave the device.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  if (!$("pk-go")) return;

  // ---------- helpers ----------
  var loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.onload = ok;
      s.onerror = function () { delete loaded[src]; bad(new Error("लाइब्रेरी लोड नहीं हुई। इंटरनेट चालू करके फिर दबाएं।")); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function pdfjs() {
    return loadScript("/lib/pdf.min.js").then(function () {
      var L = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
      L.GlobalWorkerOptions.workerSrc = "/lib/pdf.worker.min.js";
      return L;
    });
  }
  function pdflib() { return loadScript("/lib/pdf-lib.min.js").then(function () { return window.PDFLib; }); }
  function readBuf(f) {
    return new Promise(function (ok, bad) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { bad(new Error("फाइल पढ़ी नहीं जा सकी।")); };
      r.readAsArrayBuffer(f);
    });
  }
  function isPdf(f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name); }
  function kb(n) { return n < 1024 * 1024 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(2) + " MB"; }
  function say(out, html) { out.innerHTML = "<p class=\"x-count\">" + html + "</p>"; }
  function wait() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function openPdf(buf, pw) {
    return pdfjs().then(function (L) {
      var opts = { data: new Uint8Array(buf.slice(0)) };
      if (pw) opts.password = pw;
      return L.getDocument(opts).promise;
    }).catch(function (e) {
      if (e && e.name === "PasswordException") {
        throw new Error(e.code === 2 ? "पासवर्ड गलत है। सही पासवर्ड डालें।" : "यह PDF पासवर्ड वाली है। ऊपर पासवर्ड डालें।");
      }
      throw e && e.message ? e : new Error("यह PDF खुल नहीं रही।");
    });
  }
  function whiteCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function renderPage(doc, n, scale) {
    return doc.getPage(n).then(function (pg) {
      var vp = pg.getViewport({ scale: scale });
      var c = whiteCanvas(vp.width, vp.height);
      return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () {
        var base = pg.getViewport({ scale: 1 });
        return { canvas: c, w: base.width, h: base.height };
      });
    });
  }
  function jpeg(c, q) {
    return new Promise(function (ok) {
      c.toBlob(function (b) { b.arrayBuffer ? b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }) : readBuf(b).then(function (a) { ok(new Uint8Array(a)); }); }, "image/jpeg", q);
    });
  }
  function gray(c) {
    var x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (var i = 0; i < p.length; i += 4) { var g = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114; p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0);
  }
  function dl(out, data, type, name, label) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type });
    var a = document.createElement("a");
    a.className = "btn"; a.href = URL.createObjectURL(blob); a.download = name; a.textContent = label || "Download";
    out.appendChild(a);
    return a;
  }
  function loadImg(f) {
    return new Promise(function (ok, bad) {
      var u = URL.createObjectURL(f), i = new Image();
      i.onload = function () { ok(i); };
      i.onerror = function () { bad(new Error(f.name + ": यह फोटो खुल नहीं रही।")); };
      i.src = u;
    });
  }
  function imgCanvas(img) { var c = whiteCanvas(img.naturalWidth, img.naturalHeight); c.getContext("2d").drawImage(img, 0, 0); return c; }
  function fail(out, e) { say(out, "⚠️ " + (e && e.message ? e.message : "कुछ गड़बड़ हुई, फिर कोशिश करें।")); }
  window.BT = { loadScript: loadScript, pdfjs: pdfjs, pdflib: pdflib, readBuf: readBuf, isPdf: isPdf, kb: kb, say: say, wait: wait, openPdf: openPdf,
    whiteCanvas: whiteCanvas, renderPage: renderPage, jpeg: jpeg, gray: gray, dl: dl, loadImg: loadImg, imgCanvas: imgCanvas, fail: fail, fileList: fileList };

  // Sortable file list (used by PDF merger and image merger)
  function fileList(input, listEl) {
    var items = [];
    function draw() {
      listEl.innerHTML = "";
      items.forEach(function (f, i) {
        var li = document.createElement("li");
        var s = document.createElement("span"); s.textContent = (i + 1) + ". " + f.name + " (" + kb(f.size) + ")";
        li.appendChild(s);
        [["↑", -1], ["↓", 1], ["✕", 0]].forEach(function (b) {
          var btn = document.createElement("button");
          btn.type = "button"; btn.className = "x-mini"; btn.textContent = b[0];
          btn.setAttribute("aria-label", b[1] === 0 ? "हटाएं" : b[1] < 0 ? "ऊपर" : "नीचे");
          btn.addEventListener("click", function () {
            if (b[1] === 0) items.splice(i, 1);
            else { var j = i + b[1]; if (j < 0 || j >= items.length) return; var t = items[i]; items[i] = items[j]; items[j] = t; }
            draw();
          });
          li.appendChild(btn);
        });
        listEl.appendChild(li);
      });
    }
    input.addEventListener("change", function () {
      [].forEach.call(input.files, function (f) { items.push(f); });
      input.value = ""; draw();
    });
    return items;
  }

  // ---------- 1. PDF Compressor to KB ----------
  $("pk-go").addEventListener("click", function () {
    var out = $("pk-out"), f = $("pk-file").files[0], target = (parseInt($("pk-kb").value, 10) || 0) * 1024;
    var pw = $("pk-pw").value.trim(), useGray = $("pk-gray").checked, btn = this;
    if (!f) return say(out, "पहले PDF चुनें।");
    if (!isPdf(f)) return say(out, "यह PDF फाइल नहीं है।");
    if (target < 10240) return say(out, "कम से कम 10 KB लिखें।");
    btn.disabled = true;
    var buf, PL;
    readBuf(f).then(function (b) {
      buf = b;
      if (f.size <= target && !useGray) {
        say(out, "✅ यह PDF पहले से " + kb(f.size) + " है, " + kb(target) + " से छोटी। बदलने की ज़रूरत नहीं।");
        dl(out, buf, "application/pdf", f.name, "यही PDF डाउनलोड करें"); throw "done";
      }
      say(out, "⏳ बिना क्वालिटी घटाए छोटा करने की कोशिश…");
      return pdflib();
    }).then(function (L) {
      PL = L;
      if (useGray) return null;
      return L.PDFDocument.load(buf).then(function (d) { return d.save({ useObjectStreams: true }); }).catch(function () { return null; });
    }).then(function (lossless) {
      if (lossless && lossless.length <= target) {
        say(out, "✅ बिना क्वालिटी घटाए: " + kb(f.size) + " → " + kb(lossless.length) + "। टेक्स्ट और फोटो पहले जैसे हैं।");
        dl(out, lossless, "application/pdf", f.name.replace(/\.pdf$/i, "") + "-" + Math.round(lossless.length / 1024) + "kb.pdf"); throw "done";
      }
      return openPdf(buf, pw);
    }).then(function (doc) {
      var n = doc.numPages, dpis = [200, 170, 150, 130, 115, 100, 90, 80, 72, 62, 54, 46, 40];
      var overhead = 1500 + n * 900, best = null;
      function encodeAll(pages, q) {
        var arr = [], tot = overhead, i = 0;
        function next() {
          if (i >= pages.length) return Promise.resolve({ imgs: arr, size: tot, q: q });
          return jpeg(pages[i].canvas, q).then(function (u) { arr.push(u); tot += u.length; i++; return next(); });
        }
        return next();
      }
      function renderAll(dpi) {
        var pages = [], i = 1;
        function next() {
          if (i > n) return Promise.resolve(pages);
          say(out, "⏳ " + dpi + " DPI पर पेज " + i + "/" + n + " तैयार…");
          return doc.getPage(i).then(function (pg) {
            var base = pg.getViewport({ scale: 1 }), sc = dpi / 72;
            var maxSide = 4000; sc = Math.min(sc, maxSide / Math.max(base.width, base.height));
            return renderPage(doc, i, sc);
          }).then(function (r) { if (useGray) gray(r.canvas); pages.push(r); i++; return wait().then(next); });
        }
        return next();
      }
      function build(pages, enc) {
        return PL.PDFDocument.create().then(function (pd) {
          var k = 0;
          function next() {
            if (k >= pages.length) return pd.save({ useObjectStreams: true });
            return pd.embedJpg(enc.imgs[k]).then(function (im) {
              var p = pd.addPage([pages[k].w, pages[k].h]);
              p.drawImage(im, { x: 0, y: 0, width: pages[k].w, height: pages[k].h });
              k++; return next();
            });
          }
          return next();
        });
      }
      var di = 0;
      function tryDpi() {
        if (di >= dpis.length) return Promise.resolve(best);
        var dpi = dpis[di++];
        return renderAll(dpi).then(function (pages) {
          return encodeAll(pages, 0.35).then(function (lo) {
            if (lo.size > target) { best = { pages: pages, enc: lo, dpi: dpi }; return tryDpi(); }
            // binary search the best quality that still fits
            var a = 0.35, b = 0.92, good = lo, steps = 0;
            function step() {
              if (steps++ >= 5) return Promise.resolve({ pages: pages, enc: good, dpi: dpi, fits: true });
              var m = (a + b) / 2;
              say(out, "⏳ " + dpi + " DPI पर सबसे अच्छी क्वालिटी ढूंढ रहे हैं…");
              return encodeAll(pages, m).then(function (r) { if (r.size <= target) { good = r; a = m; } else b = m; return step(); });
            }
            return encodeAll(pages, 0.92).then(function (hi) { return hi.size <= target ? { pages: pages, enc: hi, dpi: dpi, fits: true } : step(); });
          });
        });
      }
      return tryDpi().then(function (res) {
        function finish(r) {
          return build(r.pages, r.enc).then(function (bytes) {
            if (bytes.length > target && r.fits && r.enc.q > 0.36) {
              return encodeAll(r.pages, Math.max(0.35, r.enc.q - 0.08)).then(function (e2) { r.enc = e2; return finish(r); });
            }
            var ok = bytes.length <= target;
            say(out, (ok ? "✅ " : "⚠️ इससे छोटा करने पर पढ़ना मुश्किल होगा। सबसे छोटा: ") + kb(f.size) + " → " + kb(bytes.length) +
              " · " + n + " पेज · " + r.dpi + " DPI · क्वालिटी " + Math.round(r.enc.q * 100) + "%");
            dl(out, bytes, "application/pdf", f.name.replace(/\.pdf$/i, "") + "-" + Math.round(bytes.length / 1024) + "kb.pdf");
          });
        }
        return finish(res);
      });
    }).catch(function (e) { if (e !== "done") fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- 2. PDF Merger ----------
  var pmItems = fileList($("pm-file"), $("pm-list"));
  $("pm-go").addEventListener("click", function () {
    var out = $("pm-out"), btn = this, pw = $("pm-pw").value.trim();
    if (pmItems.length < 1) return say(out, "पहले PDF या फोटो चुनें।");
    btn.disabled = true;
    var L, pd, i = 0;
    pdflib().then(function (lib) { L = lib; return L.PDFDocument.create(); }).then(function (d) {
      pd = d;
      function addImage(f) {
        return loadImg(f).then(function (img) {
          var c = imgCanvas(img);
          return jpeg(c, 0.9).then(function (bytes) { return pd.embedJpg(bytes); }).then(function (im) {
            var land = img.naturalWidth > img.naturalHeight, W = land ? 841.89 : 595.28, H = land ? 595.28 : 841.89, m = 18;
            var s = Math.min((W - 2 * m) / im.width, (H - 2 * m) / im.height);
            var p = pd.addPage([W, H]);
            p.drawImage(im, { x: (W - im.width * s) / 2, y: (H - im.height * s) / 2, width: im.width * s, height: im.height * s });
          });
        });
      }
      function addPdf(f) {
        return readBuf(f).then(function (buf) {
          return L.PDFDocument.load(buf).then(function (src) {
            return pd.copyPages(src, src.getPageIndices()).then(function (ps) { ps.forEach(function (p) { pd.addPage(p); }); });
          }, function () {
            // locked PDF: open with password and add pages as images
            return openPdf(buf, pw).then(function (doc) {
              var k = 1;
              function next() {
                if (k > doc.numPages) return;
                return renderPage(doc, k, 150 / 72).then(function (r) {
                  return jpeg(r.canvas, 0.85).then(function (b) { return pd.embedJpg(b); }).then(function (im) {
                    var p = pd.addPage([r.w, r.h]); p.drawImage(im, { x: 0, y: 0, width: r.w, height: r.h }); k++; return next();
                  });
                });
              }
              return next();
            }).catch(function (e) { throw new Error(f.name + ": " + e.message); });
          });
        });
      }
      function next() {
        if (i >= pmItems.length) return pd.save({ useObjectStreams: true });
        var f = pmItems[i++];
        say(out, "⏳ जोड़ रहे हैं " + i + "/" + pmItems.length + ": " + f.name);
        return (isPdf(f) ? addPdf(f) : addImage(f)).then(next);
      }
      return next();
    }).then(function (bytes) {
      say(out, "✅ " + pd.getPageCount() + " पेज की एक PDF बनी · " + kb(bytes.length));
      dl(out, bytes, "application/pdf", "merged.pdf");
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- 3. Image Merger ----------
  var imItems = fileList($("im-file"), $("im-list"));
  $("im-go").addEventListener("click", function () {
    var out = $("im-out"), btn = this;
    if (imItems.length < 2) return say(out, "कम से कम 2 फोटो चुनें।");
    btn.disabled = true;
    Promise.all(imItems.map(loadImg)).then(function (imgs) {
      var lay = $("im-layout").value, gap = Math.max(0, parseInt($("im-gap").value, 10) || 0);
      var cols = lay === "h" ? imgs.length : lay === "g2" ? 2 : lay === "g3" ? 3 : 1, c, x;
      if (lay === "h") {
        var H = Math.min(2000, Math.max.apply(null, imgs.map(function (i) { return i.naturalHeight; })));
        var ws = imgs.map(function (i) { return Math.round(i.naturalWidth * H / i.naturalHeight); });
        c = whiteCanvas(ws.reduce(function (a, b) { return a + b; }, 0) + gap * (imgs.length + 1), H + 2 * gap);
        x = c.getContext("2d");
        var px = gap; imgs.forEach(function (im, k) { x.drawImage(im, px, gap, ws[k], H); px += ws[k] + gap; });
      } else {
        var W = Math.min(cols === 1 ? 2000 : 1400, Math.max.apply(null, imgs.map(function (i) { return i.naturalWidth; })));
        var hs = imgs.map(function (i) { return Math.round(i.naturalHeight * W / i.naturalWidth); });
        var rows = Math.ceil(imgs.length / cols), rh = [];
        for (var r = 0; r < rows; r++) rh.push(Math.max.apply(null, hs.slice(r * cols, r * cols + cols)));
        c = whiteCanvas(cols * W + gap * (cols + 1), rh.reduce(function (a, b) { return a + b; }, 0) + gap * (rows + 1));
        x = c.getContext("2d");
        var py = gap;
        for (r = 0; r < rows; r++) {
          for (var k = 0; k < cols; k++) { var n = r * cols + k; if (n < imgs.length) x.drawImage(imgs[n], gap + k * (W + gap), py, W, hs[n]); }
          py += rh[r] + gap;
        }
      }
      var maxKB = (parseInt($("im-kb").value, 10) || 0) * 1024, q = 0.92;
      function fit(cv) {
        return jpeg(cv, q).then(function (b) {
          if (!maxKB || b.length <= maxKB) return { b: b, c: cv };
          if (q > 0.4) { q -= 0.07; return fit(cv); }
          if (cv.width < 300) return { b: b, c: cv };
          var s = whiteCanvas(cv.width * 0.85, cv.height * 0.85); s.getContext("2d").drawImage(cv, 0, 0, s.width, s.height);
          return fit(s);
        });
      }
      return fit(c);
    }).then(function (r) {
      out.innerHTML = "";
      var blob = new Blob([r.b], { type: "image/jpeg" });
      var im = new Image(); im.src = URL.createObjectURL(blob); im.alt = "जुड़ी हुई फोटो"; out.appendChild(im);
      var p = document.createElement("p"); p.className = "x-count"; p.textContent = r.c.width + " × " + r.c.height + " px · " + kb(r.b.length); out.appendChild(p);
      dl(out, blob, "image/jpeg", "merged.jpg");
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });

  // ---------- 4. ID Card Maker ----------
  var IC = { pages: [], sel: { f: null, b: null }, drag: null, ds: 1 };
  var cv = $("ic-canvas"), cx = cv.getContext("2d");
  var CARD = 85.6 / 54;
  $("ic-type").addEventListener("change", function () { $("ic-pwhint").hidden = this.value !== "aadhaar"; });
  function aspect(o) { return o === "p" ? 1 / CARD : CARD; }
  function drawIC() {
    var pi = +$("ic-page").value || 0, pg = IC.pages[pi];
    if (!pg) return;
    var stageW = cv.parentNode.clientWidth || 600;
    IC.ds = Math.min(1, stageW / pg.canvas.width);
    cv.width = Math.round(pg.canvas.width * IC.ds); cv.height = Math.round(pg.canvas.height * IC.ds);
    cx.drawImage(pg.canvas, 0, 0, cv.width, cv.height);
    [["f", "#16a34a"], ["b", "#2563eb"]].forEach(function (s) {
      var r = IC.sel[s[0]]; if (!r || r.p !== pi) return;
      cx.fillStyle = s[1] + "33"; cx.strokeStyle = s[1]; cx.lineWidth = 3;
      cx.fillRect(r.x * IC.ds, r.y * IC.ds, r.w * IC.ds, r.h * IC.ds);
      cx.strokeRect(r.x * IC.ds, r.y * IC.ds, r.w * IC.ds, r.h * IC.ds);
      cx.fillStyle = s[1]; cx.font = "bold 15px sans-serif";
      cx.fillText(s[0] === "f" ? "आगे" : "पीछे", r.x * IC.ds + 6, r.y * IC.ds + 18);
    });
  }
  function fullRect(p, o) {
    var pg = IC.pages[p].canvas, a = aspect(o), w = pg.width, h = w / a;
    if (h > pg.height) { h = pg.height; w = h * a; }
    return { p: p, x: (pg.width - w) / 2, y: (pg.height - h) / 2, w: w, h: h, o: o };
  }
  $("ic-load").addEventListener("click", function () {
    var out = $("ic-out"), files = [].slice.call($("ic-file").files), pw = $("ic-pw").value.trim(), btn = this;
    if (!files.length) return say(out, "पहले कार्ड की PDF या फोटो चुनें।");
    btn.disabled = true; say(out, "⏳ फाइल खुल रही है…");
    IC.pages = []; IC.sel = { f: null, b: null };
    var i = 0;
    function next() {
      if (i >= files.length) return Promise.resolve();
      var f = files[i++];
      if (isPdf(f)) {
        return readBuf(f).then(function (b) { return openPdf(b, pw); }).then(function (doc) {
          var k = 1, max = Math.min(doc.numPages, 6);
          function pg() {
            if (k > max) return;
            return renderPage(doc, k, 400 / 72).then(function (r) { IC.pages.push({ canvas: r.canvas, label: f.name + " · पेज " + k }); k++; return pg(); });
          }
          return pg();
        }).then(next);
      }
      return loadImg(f).then(function (img) { IC.pages.push({ canvas: imgCanvas(img), label: f.name }); }).then(next);
    }
    next().then(function () {
      var sel = $("ic-page"); sel.innerHTML = "";
      IC.pages.forEach(function (p, k) { var o = document.createElement("option"); o.value = k; o.textContent = (k + 1) + ". " + p.label; sel.appendChild(o); });
      var o = $("ic-orient").value;
      var allImages = files.every(function (f) { return !isPdf(f); });
      if (allImages && IC.pages.length >= 2) { IC.sel.f = fullRect(0, o); IC.sel.b = fullRect(1, o); }
      else if (allImages && IC.pages.length === 1) { IC.sel.f = fullRect(0, o); }
      $("ic-work").hidden = false; out.innerHTML = "";
      say(out, allImages ? "फोटो लग गई। ज़रूरत हो तो बॉक्स ठीक करें, फिर प्रिंट शीट बनाएं।" : "अब फोटो पर खींचकर आगे का हिस्सा चुनें, फिर 'पीछे का हिस्सा' चुनकर पीछे वाला।");
      $("ic-side").value = "f";
      drawIC();
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });
  $("ic-page").addEventListener("change", drawIC);
  $("ic-orient").addEventListener("change", function () {
    var r = IC.sel[$("ic-side").value]; if (r) { r.o = this.value; r.h = r.w / aspect(r.o); }
    drawIC();
  });
  $("ic-side").addEventListener("change", function () {
    var r = IC.sel[this.value]; if (r) { $("ic-orient").value = r.o; $("ic-page").value = r.p; drawIC(); }
  });
  window.addEventListener("resize", function () { if (!$("ic-work").hidden) drawIC(); });
  function pt(e) { var b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * (cv.width / b.width) / IC.ds, y: (e.clientY - b.top) * (cv.height / b.height) / IC.ds }; }
  cv.addEventListener("pointerdown", function (e) {
    var p = pt(e), side = $("ic-side").value, r = IC.sel[side], pi = +$("ic-page").value;
    cv.setPointerCapture(e.pointerId);
    if (r && r.p === pi && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) IC.drag = { mode: "move", dx: p.x - r.x, dy: p.y - r.y };
    else IC.drag = { mode: "new", sx: p.x, sy: p.y };
    e.preventDefault();
  });
  cv.addEventListener("pointermove", function (e) {
    if (!IC.drag) return;
    var p = pt(e), side = $("ic-side").value, pi = +$("ic-page").value, pg = IC.pages[pi].canvas, r;
    if (IC.drag.mode === "move") {
      r = IC.sel[side];
      r.x = Math.max(0, Math.min(pg.width - r.w, p.x - IC.drag.dx));
      r.y = Math.max(0, Math.min(pg.height - r.h, p.y - IC.drag.dy));
    } else {
      var o = $("ic-orient").value, a = aspect(o), dx = p.x - IC.drag.sx, dy = p.y - IC.drag.sy;
      var w = Math.max(Math.abs(dx), Math.abs(dy) * a); if (w < 10) return;
      var h = w / a;
      r = { p: pi, o: o, w: w, h: h, x: dx < 0 ? IC.drag.sx - w : IC.drag.sx, y: dy < 0 ? IC.drag.sy - h : IC.drag.sy };
      IC.sel[side] = r;
    }
    drawIC(); e.preventDefault();
  });
  function endDrag() {
    if (IC.drag && IC.drag.mode === "new" && $("ic-side").value === "f" && IC.sel.f && !IC.sel.b) {
      $("ic-side").value = "b"; say($("ic-out"), "आगे का हिस्सा चुना गया ✅ अब पीछे का हिस्सा खींचें।");
    }
    IC.drag = null;
  }
  cv.addEventListener("pointerup", endDrag);
  cv.addEventListener("pointercancel", endDrag);

  function cardCanvas(r, dpi, round) {
    var land = r.o !== "p", mmW = land ? 85.6 : 54, mmH = land ? 54 : 85.6;
    var W = Math.round(mmW / 25.4 * dpi), H = Math.round(mmH / 25.4 * dpi);
    var c = whiteCanvas(W, H), x = c.getContext("2d");
    if (round) {
      var rad = Math.round(3.2 / 25.4 * dpi);
      x.beginPath(); x.moveTo(rad, 0); x.arcTo(W, 0, W, H, rad); x.arcTo(W, H, 0, H, rad); x.arcTo(0, H, 0, 0, rad); x.arcTo(0, 0, W, 0, rad); x.closePath(); x.clip();
    }
    x.imageSmoothingQuality = "high";
    x.drawImage(IC.pages[r.p].canvas, r.x, r.y, r.w, r.h, 0, 0, W, H);
    return c;
  }
  $("ic-go").addEventListener("click", function () {
    var out = $("ic-out"), btn = this;
    if (!IC.sel.f) return say(out, "पहले आगे का हिस्सा चुनें।");
    if (!IC.sel.b) return say(out, "अब पीछे का हिस्सा चुनें (ऊपर 'पीछे का हिस्सा' चुनकर खींचें)। सिर्फ एक तरफ चाहिए तो वही दोबारा चुन लें।");
    btn.disabled = true;
    var round = $("ic-round").checked, cut = $("ic-cut").checked, copies = +$("ic-copies").value, lay = $("ic-layout").value;
    var ox = +$("ic-ox").value || 0, oy = +$("ic-oy").value || 0;
    var F = cardCanvas(IC.sel.f, 600, round), Bk = cardCanvas(IC.sel.b, 600, round);
    if ($("ic-enh").checked && window.BT.levels) { window.BT.levels(F, 0.8); window.BT.levels(Bk, 0.8); }
    var fw = IC.sel.f.o === "p" ? 54 : 85.6, fh = IC.sel.f.o === "p" ? 85.6 : 54, bw = IC.sel.b.o === "p" ? 54 : 85.6, bh = IC.sel.b.o === "p" ? 85.6 : 54;
    var page = [210, 297], pages = [[]], k;
    function put(pg, c, x, y, w, h, rot) { pg.push({ canvas: c, x: x, y: y, w: w, h: h, rot: rot }); }
    if (lay === "side") {
      for (k = 0; k < copies; k++) { var y = 15 + k * (Math.max(fh, bh) + 6); put(pages[0], F, 15, y, fw, fh); put(pages[0], Bk, 15 + fw + 6 + ox, y + oy, bw, bh); }
    } else if (lay === "fold") {
      for (k = 0; k < copies; k++) { var X = 15 + (k % 2) * (Math.max(fw, bw) + 12), Y = 15 + Math.floor(k / 2) * (fh + bh + 12); put(pages[0], F, X, Y, fw, fh); put(pages[0], Bk, X, Y + fh, bw, bh, true); }
    } else if (lay === "4x6") {
      page = [102, 152]; put(pages[0], F, (102 - fw) / 2, 15, fw, fh); put(pages[0], Bk, (102 - bw) / 2 + ox, 15 + fh + 8 + oy, bw, bh);
    } else if (lay === "duplex") {
      pages = [[], []];
      for (k = 0; k < copies; k++) { var yy = 15 + k * (Math.max(fh, bh) + 8); put(pages[0], F, 15, yy, fw, fh); put(pages[1], Bk, 210 - 15 - bw + ox, yy + oy, bw, bh); }
    } else { // pvc: one card per page, exact CR80 page
      page = [fw, fh]; pages = [[], []]; put(pages[0], F, 0, 0, fw, fh); put(pages[1], Bk, ox, oy, bw, bh);
    }
    var name = $("ic-type").value + "-card";
    // 300 DPI preview/JPG of page 1 (and 2)
    var dpi = 300, px = function (m) { return Math.round(m / 25.4 * dpi); };
    var sheets = pages.map(function (items) {
      var S = whiteCanvas(px(page[0]), px(page[1])), x = S.getContext("2d");
      items.forEach(function (it) {
        x.save();
        if (it.rot) { x.translate(px(it.x + it.w), px(it.y + it.h)); x.rotate(Math.PI); x.drawImage(it.canvas, 0, 0, px(it.w), px(it.h)); }
        else x.drawImage(it.canvas, px(it.x), px(it.y), px(it.w), px(it.h));
        x.restore();
        if (cut && lay !== "pvc") { x.save(); x.setLineDash([px(1.5), px(1)]); x.strokeStyle = "#9ca3af"; x.lineWidth = 2; x.strokeRect(px(it.x), px(it.y), px(it.w), px(it.h)); x.restore(); }
      });
      if (lay === "fold") { x.fillStyle = "#6b7280"; x.font = px(3.2) + "px sans-serif"; x.fillText("कार्ड के बीच की लाइन पर मोड़ें, फिर किनारे से काटें", 15 / 25.4 * dpi, px(287)); }
      return S;
    });
    function png4k(c) { var s = whiteCanvas(3840, Math.round(3840 * c.height / c.width)); s.getContext("2d").imageSmoothingQuality = "high"; s.getContext("2d").drawImage(c, 0, 0, s.width, s.height); return s; }
    function blob(c, t, q) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); }
    Promise.all(sheets.map(function (s) { return blob(s, "image/jpeg", 0.95); })).then(function (jpgs) {
      out.innerHTML = "";
      var prev = whiteCanvas(F.width + Bk.width + 40, Math.max(F.height, Bk.height));
      prev.getContext("2d").drawImage(F, 0, 0); prev.getContext("2d").drawImage(Bk, F.width + 40, 0);
      var im = new Image(); im.src = prev.toDataURL("image/jpeg", 0.8); im.alt = "कार्ड का आगे और पीछे"; out.appendChild(im);
      var p = document.createElement("p"); p.className = "x-count";
      p.textContent = "असली साइज़ 85.6 × 54 mm · कार्ड 600 DPI · प्रिंट करते समय स्केल 100% (Actual size) रखें।" + (lay === "duplex" ? " पेज 2 कागज़ पलटकर छापें; मेल न खाए तो खिसकाव (mm) बदलें।" : "");
      out.appendChild(p);
      return window.BT.cardPdf(page, pages, cut && lay !== "pvc").then(function (pb) {
        dl(out, pb, "application/pdf", name + ".pdf", "PDF डाउनलोड (सबसे अच्छी)");
      }).catch(function () {}).then(function () {
        jpgs.forEach(function (j, i) { dl(out, j, "image/jpeg", name + (jpgs.length > 1 ? "-" + (i + 1) : "") + ".jpg", "JPG" + (jpgs.length > 1 ? " पेज " + (i + 1) : "")); });
        return Promise.all([blob(png4k(F), "image/png"), blob(png4k(Bk), "image/png")]);
      }).then(function (pn) {
        dl(out, pn[0], "image/png", name + "-front-4k.png", "4K PNG आगे"); dl(out, pn[1], "image/png", name + "-back-4k.png", "4K PNG पीछे");
        var pr = document.createElement("button"); pr.type = "button"; pr.className = "btn"; pr.textContent = "🖨️ प्रिंट";
        pr.addEventListener("click", function () {
          var w = window.open("", "_blank");
          if (!w) return say(out, "पॉपअप बंद है; PDF डाउनलोड करके प्रिंट करें।");
          var html = jpgs.map(function (j) { return "<img src=\"" + URL.createObjectURL(j) + "\">"; }).join("");
          w.document.write("<!doctype html><title>Print</title><style>@page{size:" + page[0] + "mm " + page[1] + "mm;margin:0}html,body{margin:0}img{width:" + page[0] + "mm;height:" + page[1] + "mm;display:block;page-break-after:always}</style>" + html + "<script>onload=function(){setTimeout(print,300)}<\/script>");
          w.document.close();
        });
        out.appendChild(pr);
      });
    }).catch(function (e) { fail(out, e); }).then(function () { btn.disabled = false; });
  });
})();
