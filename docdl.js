/* Real downloads for the certificate and the award letter: a proper A4 PDF, or a JPG picture.
   Drawn from the page itself (no print dialog, which breaks on phones). The two helper libraries load only when tapped. */
(function () {
  const load = (src) => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = no; document.head.appendChild(t); });

  /* html2canvas draws inline SVGs poorly when they borrow shapes (<use href="#…">) and gradients from elsewhere.
     In the copy it captures, every SVG becomes a self-contained picture (<img>) carrying all definitions,
     with any mirroring done inside the picture. The page you see is never touched. */
  function svgToImages(doc) {
    const win = doc.defaultView;
    const defs = [...doc.querySelectorAll('svg defs')].map((d) => d.innerHTML).join('');
    const FLIP = { c2: [-1, 1], c3: [1, -1], c4: [-1, -1] };
    [...doc.querySelectorAll('.page svg')].forEach((svg) => {
      const cs = win.getComputedStyle(svg), w = parseFloat(cs.width), h = parseFloat(cs.height);
      if (!w || !h || cs.display === 'none') return;
      let vb = svg.getAttribute('viewBox');
      const use = svg.querySelector(':scope > use'), id = use && (use.getAttribute('href') || use.getAttribute('xlink:href') || '').slice(1);
      const sym = id && doc.getElementById(id);
      if (!vb && sym && sym.getAttribute('viewBox')) vb = sym.getAttribute('viewBox');
      if (!vb) vb = `0 0 ${w} ${h}`;
      const v = vb.split(/[\s,]+/).map(Number);
      let a = 1, d = 1; const k = Object.keys(FLIP).find((c) => svg.classList.contains(c)); if (k) [a, d] = FLIP[k];
      let body = svg.innerHTML;
      if (a < 0 || d < 0) body = `<g transform="translate(${a < 0 ? 2 * v[0] + v[2] : 0} ${d < 0 ? 2 * v[1] + v[3] : 0}) scale(${a} ${d})">${body}</g>`;
      const par = svg.getAttribute('preserveAspectRatio') || 'xMidYMid meet';
      const xml = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb}" width="${w}" height="${h}" preserveAspectRatio="${par}"><defs>${defs}</defs>${body}</svg>`;
      const img = doc.createElement('img');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      img.className = svg.getAttribute('class') || '';
      img.setAttribute('style', (svg.getAttribute('style') || '') + `;width:${w}px;height:${h}px;${k ? 'transform:none;' : ''}display:${cs.display === 'inline' ? 'inline-block' : cs.display}`);
      svg.replaceWith(img);
    });
  }

  /* gradient lettering (background-clip:text) becomes solid gold */
  function fixClone(doc) {
    const win = doc.defaultView;
    doc.querySelectorAll('.page *').forEach((el) => {
      const cs = win.getComputedStyle(el);
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === 'text') { el.style.background = 'none'; el.style.webkitTextFillColor = '#a8772a'; el.style.color = '#a8772a'; }
      if (/conic-gradient/.test(cs.backgroundImage)) el.style.backgroundImage = 'linear-gradient(135deg,#f6e3a6 0%,#c9993f 35%,#7d5418 62%,#e9c97a 85%,#f6e3a6 100%)';
    });
  }

  async function render() {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    if (!window.html2canvas) await load('vendor/html2canvas.1.4.1.min.js');
    const stage = document.getElementById('stage'), page = stage.querySelector('.page'), prev = stage.style.transform;
    stage.style.transform = 'none';
    try {
      return await window.html2canvas(page, { scale: 2.4, backgroundColor: '#ffffff', useCORS: true, logging: false,
        windowWidth: page.offsetWidth, onclone: (doc) => { fixClone(doc); svgToImages(doc); } });
    } finally { stage.style.transform = prev; }
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000);
  }

  window.BVA_DL = async function (kind, name, orientation, btn) {
    const label = btn && btn.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'Preparing…'; }
    try {
      const canvas = await render();
      if (kind === 'jpg') {
        const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
        save(blob, name + '.jpg');
      } else {
        if (!window.jspdf) await load('vendor/jspdf.2.5.2.umd.min.js');
        const land = orientation === 'landscape', W = land ? 297 : 210, H = land ? 210 : 297;
        const pdf = new window.jspdf.jsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true });
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, W, H);
        save(pdf.output('blob'), name + '.pdf');
      }
      if (btn) { btn.textContent = 'Downloaded ✓'; setTimeout(() => { btn.textContent = label; btn.disabled = false; }, 2500); }
    } catch (e) {
      if (btn) { btn.textContent = label; btn.disabled = false; }
      alert('The download could not be prepared on this device. Please try "Save as image", or open this page on a computer.');
    }
  };
})();
