// BOSC: Vacancy board (jobs.json, updated daily, Jharkhand + Central) and exam directory (official links only).
(function () {
  "use strict";
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function todayIST() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
  var T = todayIST(), T0 = Date.parse(T);
  function dshow(d) { return new Date(d + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function left(d) { var n = Math.round((Date.parse(d) - T0) / 864e5); return n === 0 ? "आज आखिरी दिन" : n + " दिन बाकी"; }

  // ---- Vacancy board + ticker
  var vb = document.getElementById("vac-list"), tabs = document.querySelectorAll("[data-vac]"), upd = document.getElementById("vac-upd");
  var tick = document.getElementById("x-tick"), run = document.getElementById("x-tick-run"), data = { jharkhand: [], central: [] }, cur = "jharkhand";
  function open(r) { return r && r.link && r.deadline >= T; }
  function draw() {
    if (!vb) return;
    var rows = data[cur] || [];
    vb.innerHTML = rows.length ? rows.map(function (r) {
      var n = Math.round((Date.parse(r.deadline) - T0) / 864e5);
      return "<li><a href=\"" + esc(r.link) + "\" target=\"_blank\" rel=\"noopener\"><b>" + (r.added && (T0 - Date.parse(r.added)) / 864e5 <= 3 ? "<i class=\"x-new\">🆕 नई</i> " : "") + esc(r.title) + " 👉</b><span>" + esc(r.org) + (r.posts ? " · " + esc(r.posts) : "") + "</span><em" + (n <= 3 ? " class=\"is-hot\"" : "") + ">लास्ट डेट " + dshow(r.deadline) + " · " + left(r.deadline) + "</em></a><a class=\"x-sh\" href=\"https://wa.me/?text=" + encodeURIComponent(r.title + " | लास्ट डेट " + dshow(r.deadline) + " | " + r.link + " | फॉर्म भरवाएँ: BOSC 9110977117 https://bosctech.pages.dev") + "\" target=\"_blank\" rel=\"noopener\">📲 WhatsApp पर शेयर करें</a></li>";
    }).join("") : "<li class=\"x-vac__none\">अभी कोई खुली वैकेंसी नहीं मिली। रोज़ सुबह अपडेट होता है।</li>";
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { cur = b.getAttribute("data-vac"); tabs.forEach(function (x) { x.classList.toggle("is-on", x === b); }); draw(); }); });
  fetch("/jobs.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    data.jharkhand = (j.jharkhand || []).filter(open).sort(function (a, b) { return a.deadline.localeCompare(b.deadline); });
    data.central = (j.central || []).filter(open).sort(function (a, b) { return a.deadline.localeCompare(b.deadline); });
    if (upd && j.updated) upd.textContent = "अपडेट: " + dshow(j.updated);
    var c = document.getElementById("vac-cnt-jh"), d = document.getElementById("vac-cnt-c");
    if (c) c.textContent = data.jharkhand.length; if (d) d.textContent = data.central.length;
    draw();
    if (!tick || !run) return;
    var top = data.jharkhand.concat(data.central).sort(function (a, b) { return a.deadline.localeCompare(b.deadline); }).slice(0, 10);
    if (!top.length) return;
    var one = top.map(function (r) {
      var n = Math.round((Date.parse(r.deadline) - T0) / 864e5);
      return "<a href=\"" + esc(r.link) + "\" target=\"_blank\" rel=\"noopener\">" + esc(r.title) + (r.posts ? " · <i>" + esc(r.posts) + "</i>" : "") + " · लास्ट डेट <b>" + new Date(r.deadline + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "short" }) + (n <= 3 ? " (" + (n === 0 ? "आज" : n + " दिन") + ")" : "") + "</b> 👉</a>";
    }).join("");
    run.innerHTML = one + one; run.style.setProperty("--tick-s", Math.max(35, top.length * 8) + "s"); tick.hidden = false;
  }).catch(function () { draw(); });

  // ---- Exam directory (official sites; dates come from each official site)
  var EX = {
    comp: [
      ["JPSC (झारखंड सिविल सेवा)", "झारखंड", "https://jpsc.gov.in"], ["JSSC CGL / अन्य भर्ती", "झारखंड", "https://jssc.jharkhand.gov.in"], ["झारखंड पुलिस भर्ती सूचना", "झारखंड पुलिस", "https://jhpolice.gov.in/recruitments"], ["JTET (झारखंड शिक्षक पात्रता)", "झारखंड", "https://jac.jharkhand.gov.in"],
      ["UPSC सिविल सेवा (IAS/IPS)", "UPSC", "https://upsc.gov.in"], ["UPSC NDA / NA", "UPSC", "https://upsc.gov.in"], ["UPSC CDS", "UPSC", "https://upsc.gov.in"], ["UPSC CAPF (AC)", "UPSC", "https://upsc.gov.in"], ["UPSC इंजीनियरिंग सेवा (ESE)", "UPSC", "https://upsc.gov.in"],
      ["SSC CGL", "SSC", "https://ssc.gov.in"], ["SSC CHSL (10+2)", "SSC", "https://ssc.gov.in"], ["SSC MTS / हवलदार", "SSC", "https://ssc.gov.in"], ["SSC GD कांस्टेबल", "SSC", "https://ssc.gov.in"], ["SSC CPO (दिल्ली पुलिस/CAPF SI)", "SSC", "https://ssc.gov.in"], ["SSC JE", "SSC", "https://ssc.gov.in"], ["SSC स्टेनोग्राफर", "SSC", "https://ssc.gov.in"],
      ["RRB NTPC", "रेलवे", "https://www.rrbcdg.gov.in"], ["RRB ग्रुप D", "रेलवे", "https://www.rrbcdg.gov.in"], ["RRB ALP (लोको पायलट)", "रेलवे", "https://www.rrbcdg.gov.in"], ["RRB JE", "रेलवे", "https://www.rrbcdg.gov.in"],
      ["IBPS PO", "बैंक", "https://www.ibps.in"], ["IBPS क्लर्क", "बैंक", "https://www.ibps.in"], ["IBPS RRB (ग्रामीण बैंक)", "बैंक", "https://www.ibps.in"], ["SBI PO / क्लर्क", "बैंक", "https://sbi.co.in/web/careers"], ["RBI ग्रेड B / असिस्टेंट", "बैंक", "https://opportunities.rbi.org.in"], ["LIC AAO / ADO", "बीमा", "https://licindia.in"],
      ["इंडिया पोस्ट GDS", "डाक विभाग", "https://indiapostgdsonline.gov.in"], ["अग्निवीर थल सेना", "सेना", "https://joinindianarmy.nic.in"], ["अग्निवीर वायु", "वायुसेना", "https://agnipathvayu.cdac.in"], ["अग्निवीर नौसेना", "नौसेना", "https://joinindiannavy.gov.in"], ["इंडियन कोस्ट गार्ड", "कोस्ट गार्ड", "https://joinindiancoastguard.cdac.in"],
      ["CTET (शिक्षक पात्रता)", "CBSE", "https://ctet.nic.in"], ["UGC NET", "NTA", "https://ugcnet.nta.ac.in"], ["CSIR NET", "NTA", "https://csirnet.nta.ac.in"],
      ["BPSC / शिक्षक भर्ती (TRE)", "बिहार", "https://bpsc.bihar.gov.in"], ["BSSC (इंटर/स्नातक स्तर)", "बिहार", "https://bssc.bihar.gov.in"], ["बिहार पुलिस सिपाही (CSBC)", "बिहार", "https://csbc.bihar.gov.in"], ["बिहार पुलिस दारोगा (BPSSC)", "बिहार", "https://bpssc.bih.nic.in"]
    ],
    res: [
      ["JAC झारखंड बोर्ड रिज़ल्ट", "झारखंड", "https://jacresults.com"], ["JPSC एडमिट / रिज़ल्ट", "झारखंड", "https://jpsc.gov.in"], ["JSSC एडमिट / रिज़ल्ट", "झारखंड", "https://jssc.jharkhand.gov.in"], ["JCECEB (पॉलिटेक्निक/नर्सिंग/पारा मेडिकल) एडमिट / रिज़ल्ट", "झारखंड", "https://jceceb.jharkhand.gov.in"], ["झारखंड पुलिस परीक्षा रिज़ल्ट", "झारखंड पुलिस", "https://jhpolice.gov.in/results"],
      ["CBSE 10वीं/12वीं रिज़ल्ट", "CBSE", "https://results.cbse.nic.in"], ["BSEB बिहार बोर्ड रिज़ल्ट", "BSEB", "https://results.biharboardonline.com"], ["NIOS रिज़ल्ट", "NIOS", "https://results.nios.ac.in"], ["DigiLocker मार्कशीट / सर्टिफिकेट", "DigiLocker", "https://www.digilocker.gov.in"],
      ["UPSC एडमिट कार्ड / रिज़ल्ट", "UPSC", "https://upsc.gov.in"], ["SSC एडमिट कार्ड / रिज़ल्ट", "SSC", "https://ssc.gov.in"], ["रेलवे (RRB) एडमिट / रिज़ल्ट", "RRB", "https://www.rrbcdg.gov.in"], ["IBPS एडमिट / रिज़ल्ट", "IBPS", "https://www.ibps.in"], ["SBI भर्ती एडमिट / रिज़ल्ट", "SBI", "https://sbi.co.in/web/careers"],
      ["इंडिया पोस्ट GDS मेरिट लिस्ट", "डाक विभाग", "https://indiapostgdsonline.gov.in"], ["अग्निवीर थल सेना एडमिट / रिज़ल्ट", "सेना", "https://joinindianarmy.nic.in"], ["अग्निवीर वायु एडमिट / रिज़ल्ट", "वायुसेना", "https://agnipathvayu.cdac.in"],
      ["NTA परीक्षाएँ (JEE, NEET, CUET, NET) एडमिट / रिज़ल्ट", "NTA", "https://exams.nta.ac.in"], ["नवोदय (JNV) एडमिट / रिज़ल्ट", "NVS", "https://navodaya.gov.in"], ["CTET एडमिट / रिज़ल्ट", "CBSE", "https://ctet.nic.in"],
      ["BPSC एडमिट / रिज़ल्ट", "बिहार", "https://bpsc.bihar.gov.in"], ["BSSC एडमिट / रिज़ल्ट", "बिहार", "https://bssc.bihar.gov.in"], ["CSBC बिहार पुलिस एडमिट / रिज़ल्ट", "बिहार", "https://csbc.bihar.gov.in"], ["BPSSC दारोगा एडमिट / रिज़ल्ट", "बिहार", "https://bpssc.bih.nic.in"], ["BCECE एडमिट / रिज़ल्ट", "बिहार", "https://bceceboard.bihar.gov.in"]
    ],
    stu: [
      ["JAC बोर्ड (10वीं/12वीं)", "झारखंड", "https://jac.jharkhand.gov.in"], ["नेतरहाट / JAC प्रवेश परीक्षा", "झारखंड", "https://jac.jharkhand.gov.in"], ["झारखंड पॉलिटेक्निक / JCECEB", "झारखंड", "https://jceceb.jharkhand.gov.in"], ["ई-कल्याण छात्रवृत्ति (झारखंड)", "झारखंड", "https://ekalyan.cgg.gov.in"],
      ["नवोदय (JNV) कक्षा 6", "NVS", "https://navodaya.gov.in"], ["नवोदय (JNV) कक्षा 9", "NVS", "https://navodaya.gov.in"], ["नवोदय कक्षा 11 लेटरल", "NVS", "https://navodaya.gov.in"],
      ["सैनिक स्कूल (AISSEE) कक्षा 6", "NTA", "https://aissee.nta.nic.in"], ["सैनिक स्कूल (AISSEE) कक्षा 9", "NTA", "https://aissee.nta.nic.in"], ["RIMC देहरादून", "रक्षा मंत्रालय", "https://www.rimc.gov.in"], ["राष्ट्रीय मिलिट्री स्कूल (RMS)", "सेना", "https://www.rashtriyamilitaryschools.edu.in"],
      ["केंद्रीय विद्यालय (KVS) एडमिशन", "KVS", "https://kvsangathan.nic.in"], ["एकलव्य मॉडल स्कूल (EMRS)", "जनजातीय मंत्रालय", "https://emrs.tribal.gov.in"], ["सिमुलतला आवासीय विद्यालय", "BSEB बिहार", "https://biharboardonline.bihar.gov.in"],
      ["NMMS छात्रवृत्ति (बिहार)", "SCERT बिहार", "https://scert.bihar.gov.in"], ["PM YASASVI छात्रवृत्ति", "NTA", "https://yet.nta.ac.in"], ["राष्ट्रीय छात्रवृत्ति पोर्टल (NSP)", "भारत सरकार", "https://scholarships.gov.in"], ["INSPIRE MANAK", "DST", "https://www.inspireawards-dst.gov.in"], ["साइंस/गणित ओलंपियाड", "HBCSE", "https://olympiads.hbcse.tifr.res.in"],
      ["BSEB बोर्ड (10वीं/12वीं)", "बिहार", "https://biharboardonline.bihar.gov.in"], ["CBSE बोर्ड", "CBSE", "https://www.cbse.gov.in"], ["NIOS (ओपन स्कूल)", "NIOS", "https://www.nios.ac.in"],
      ["JEE Main", "NTA", "https://jeemain.nta.nic.in"], ["JEE Advanced (IIT)", "IIT", "https://jeeadv.ac.in"], ["NEET UG (डॉक्टर)", "NTA", "https://neet.nta.nic.in"], ["CUET UG (केंद्रीय विश्वविद्यालय)", "NTA", "https://cuet.nta.nic.in"], ["NCHM JEE (होटल मैनेजमेंट)", "NTA", "https://nchmjee.nta.nic.in"],
      ["बिहार पॉलिटेक्निक / BCECE", "बिहार", "https://bceceboard.bihar.gov.in"], ["बिहार इंटर/डिग्री एडमिशन (OFSS)", "बिहार", "https://ofssbihar.in"]
    ]
  };
  var eb = document.getElementById("exam-list"), etabs = document.querySelectorAll("[data-exam]"), es = document.getElementById("exam-q"), ecur = "comp";
  function edraw() {
    if (!eb) return; var q = (es && es.value || "").trim().toLowerCase();
    var rows = EX[ecur].filter(function (r) { return !q || (r[0] + " " + r[1]).toLowerCase().indexOf(q) > -1; });
    eb.innerHTML = rows.map(function (r) { return "<li><a href=\"" + r[2] + "\" target=\"_blank\" rel=\"noopener\"><b>" + esc(r[0]) + " 👉</b><span>" + esc(r[1]) + "</span></a></li>"; }).join("") || "<li class=\"x-vac__none\">कुछ नहीं मिला।</li>";
  }
  etabs.forEach(function (b) { var k = b.getAttribute("data-exam"), c = b.querySelector("small"); if (c) c.textContent = EX[k].length; b.addEventListener("click", function () { ecur = k; etabs.forEach(function (x) { x.classList.toggle("is-on", x === b); }); edraw(); }); });
  if (es) es.addEventListener("input", edraw);
  edraw();
})();
