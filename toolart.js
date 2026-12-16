/* BOSC tool thumbnails: original SVG art per tool (no third-party images) */
(function () {
  var C = { pdf: ["#fde8e8", "#fbd0d0", "#d92d20"], photo: ["#e6f0ff", "#cfe0ff", "#1e5bb8"], doc: ["#f1e9ff", "#e2d4ff", "#6d3fc8"], calc: ["#e3f6ee", "#c9eedd", "#0f8a5f"], util: ["#fff3dc", "#ffe4b0", "#c26a00"] };
  var S = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  var B = {
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" ' + S + '/><path d="M14 3v5h5" ' + S + '/><path d="M8.5 13h7M8.5 16.5h5" ' + S + '/>',
    files: '<path d="M9 7V5a2 2 0 0 1 2-2h6l4 4v10a2 2 0 0 1-2 2h-2" ' + S + '/><path d="M13 7H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9z" ' + S + '/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5" ' + S + '/><circle cx="8.5" cy="9.5" r="1.8" ' + S + '/><path d="M21 16l-5-5-9 9" ' + S + '/>',
    images: '<rect x="6" y="3" width="15" height="13" rx="2" ' + S + '/><path d="M3 8v10a2 2 0 0 0 2 2h12" ' + S + '/><path d="M21 13l-4-4-7 7" ' + S + '/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5" ' + S + '/><circle cx="8" cy="11" r="2.2" ' + S + '/><path d="M5 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 10h4.5M14 13.5h3" ' + S + '/>',
    person: '<rect x="4" y="2.5" width="16" height="19" rx="2.5" ' + S + '/><circle cx="12" cy="10" r="3" ' + S + '/><path d="M7.5 18c.9-2.2 2.5-3.3 4.5-3.3s3.6 1.1 4.5 3.3" ' + S + '/>',
    calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5" ' + S + '/><rect x="8" y="5.5" width="8" height="4" rx="1" ' + S + '/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" ' + S + ' stroke-width="3"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1" ' + S + '/><rect x="14" y="3" width="7" height="7" rx="1" ' + S + '/><rect x="3" y="14" width="7" height="7" rx="1" ' + S + '/><path d="M14 14h3v3M21 14v.01M17 21h4v-4M14 18v3" ' + S + '/>',
    keys: '<rect x="2" y="6" width="20" height="12" rx="2.5" ' + S + '/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" ' + S + '/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5z" ' + S + '/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8c-1-.5-1.8-1.3-2.3-2.3l.8-1-1-2z" ' + S + ' stroke-width="1.6"/>',
    stamp: '<path d="M9 3h6l-1 7h-4z" ' + S + '/><path d="M4 14h16v3H4zM6 20h12" ' + S + '/><path d="M8 10h8l1 4H7z" ' + S + '/>',
    scan: '<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" ' + S + '/><path d="M3 12h18" ' + S + '/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" ' + S + '/>',
    pen: '<path d="M3 21l3.5-1 11-11-2.5-2.5-11 11z" ' + S + '/><path d="M14 6.5l2.5 2.5M3 21h18" ' + S + '/>',
    coin: '<ellipse cx="12" cy="7" rx="8" ry="3.5" ' + S + '/><path d="M4 7v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V7M4 12v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5v-5" ' + S + '/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5" ' + S + '/><path d="M3 9.5h18M8 2.5v4M16 2.5v4" ' + S + '/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" ' + S + '/>',
    bank: '<path d="M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 21h18" ' + S + '/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" ' + S + '/><circle cx="8" cy="8" r="1.6" ' + S + '/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" ' + S + '/><circle cx="16" cy="6" r="2" ' + S + '/><circle cx="10" cy="12" r="2" ' + S + '/><circle cx="18" cy="18" r="2" ' + S + '/>'
  };
  // tool id: [base icon, badge text, short title]
  var T = {
    pdfkb: ["file", "KB", "PDF Compress"], pdfmerge: ["files", "+", "PDF Merge"], imgmerge: ["images", "+", "Image Merge"], idcard: ["card", "A4", "ID Card Print"],
    jpg2pdf: ["image", "→PDF", "JPG to PDF"], pdf2jpg: ["file", "→JPG", "PDF to JPG"], pdfsplit: ["files", "÷", "PDF Split"], pdfwm: ["file", "WM", "PDF Watermark"],
    scan: ["scan", "", "Cam Scanner"], multiid: ["card", "×4", "Multi ID A4"], editor: ["sliders", "", "Photo Editor"], joint: ["images", "2", "Joint Photo"],
    qr: ["qr", "", "QR Code"], gold: ["coin", "₹", "Gold & Silver"], salary: ["file", "₹", "Salary Slip"], cover: ["file", "", "Cover Letter"],
    agree: ["file", "§", "Agreement"], vcard: ["card", "", "Visiting Card"], stamp: ["stamp", "", "Stamp Maker"], typing: ["keys", "WPM", "Typing Test"],
    stuid: ["person", "", "Student ID"], sticker: ["tag", "", "Name Sticker"], qpaper: ["file", "?", "Question Paper"], waprint: ["chat", "", "WhatsApp Print"],
    album: ["images", "", "Doc Album"], admit: ["cal", "", "Admit Card"], resize: ["image", "KB", "Resize to KB"], passport: ["person", "", "Passport Photo"],
    joiner: ["pen", "+", "Photo + Sign"], compress: ["image", "↓", "Compress"], convert: ["image", "⇄", "Convert"], crop: ["crop", "", "Crop"],
    namedate: ["image", "Aa", "Name & Date"], sign: ["pen", "KB", "Sign / Thumb"], resume: ["person", "CV", "Resume / CV"], biodata: ["heart", "", "Biodata"],
    invoice: ["file", "GST", "GST Invoice"], bank: ["bank", "", "Bank Application"], affidavit: ["file", "✓", "Affidavit"], rates: ["tag", "₹", "Rate List"],
    age: ["cal", "", "Age Calculator"], emi: ["calc", "₹", "EMI Calculator"], gst: ["calc", "%", "GST Calculator"], percent: ["calc", "%", "Percentage"],
    datediff: ["cal", "↔", "Date Difference"], panps: ["person", "PAN", "PAN Photo & Sign"], pvc: ["card", "PVC", "PVC Card Print"], w2p: ["file", "→PDF", "Word to PDF"], bgrm: ["image", "BG", "Background Remover"], pdforg: ["file", "↻", "PDF Organizer"], land: ["cal", "m²", "Land Converter"], jointai: ["person", "2+", "AI Joint Photo"], tts: ["chat", "🔊", "Text Reader"], whatsapp: ["chat", "", "WhatsApp Direct"]
  };
  function art(id, cat) {
    var t = T[id] || ["file", "", ""], c = C[cat] || C.util;
    var badge = t[1] ? '<span class="x-ta__badge" style="background:' + c[2] + '">' + t[1] + '</span>' : "";
    return '<div class="x-ta" aria-hidden="true" style="--ta1:' + c[0] + ';--ta2:' + c[1] + ';--ta3:' + c[2] + '">' +
      '<div class="x-ta__ico"><svg viewBox="0 0 24 24" width="44" height="44">' + (B[t[0]] || B.file) + '</svg>' + badge + '</div>' +
      '<b class="x-ta__t">' + t[2] + '</b></div>';
  }
  document.querySelectorAll("#tool-grid [data-tool]").forEach(function (el) {
    if (el.querySelector(".x-ta")) return;
    el.insertAdjacentHTML("afterbegin", art(el.getAttribute("data-tool"), el.getAttribute("data-cat")));
  });
})();
