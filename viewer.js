// ============ FULL-PAGE VIEWER ============
let vState = { scale: 1, tx: 0, ty: 0, min: 1, max: 5, url: '', name: '' };
const vImg = $('vImg'), vStage = $('vStage');
function applyTransform() { vImg.style.transform = `translate(${vState.tx}px, ${vState.ty}px) scale(${vState.scale})`; }
function resetViewer() { vState.scale = 1; vState.tx = 0; vState.ty = 0; applyTransform(); }
window.openViewer = (url, name) => {
  if (!url) return;
  vState.url = url; vState.name = name || '';
  $('vTitle').innerText = name || '';
  vImg.src = url; resetViewer(); $('viewer').classList.add('show');
};
window.closeViewer = () => $('viewer').classList.remove('show');
window.zoomBy = delta => {
  vState.scale = Math.min(vState.max, Math.max(vState.min, vState.scale + delta));
  if (vState.scale === 1) { vState.tx = 0; vState.ty = 0; }
  applyTransform();
};
window.downloadCurrentViewer = () => downloadFile(vState.url, vState.name);
window.downloadViewerPdf = () => downloadPdf(vState.url, vState.name);

let pointers = new Map();
let pinchStartDist = 0, pinchStartScale = 1, panStart = null;
vStage.addEventListener('pointerdown', e => {
  vStage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    pinchStartScale = vState.scale;
  } else if (pointers.size === 1 && vState.scale > 1) {
    panStart = { x: e.clientX, y: e.clientY, tx: vState.tx, ty: vState.ty };
  }
});
vStage.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchStartDist > 0) {
      vState.scale = Math.min(vState.max, Math.max(vState.min, pinchStartScale * (dist / pinchStartDist)));
      applyTransform();
    }
  } else if (pointers.size === 1 && panStart && vState.scale > 1) {
    vState.tx = panStart.tx + (e.clientX - panStart.x);
    vState.ty = panStart.ty + (e.clientY - panStart.y);
    applyTransform();
  }
});
function endPointer(e) { pointers.delete(e.pointerId); if (pointers.size < 2) pinchStartDist = 0; if (pointers.size === 0) panStart = null; }
vStage.addEventListener('pointerup', endPointer);
vStage.addEventListener('pointercancel', endPointer);
vStage.addEventListener('pointerleave', endPointer);

let lastTap = 0;
vStage.addEventListener('click', () => {
  const now = Date.now();
  if (now - lastTap < 300) {
    if (vState.scale > 1) resetViewer();
    else { vState.scale = 2.5; applyTransform(); }
  }
  lastTap = now;
});

async function saveBlob(blob, filename) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = u; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 8000);
}
function asciiName(n) {
  const b = String(n || '').replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-');
  return /[A-Za-z]{2}/.test(b) ? b : '';
}
function engName(fname, o, i) {
  const own = asciiName(fname);
  if (own) return own;
  const base = asciiName((servicesMap[o.serviceKey] || {}).fileName) || asciiName(o.serviceFile) || 'Info-Uddokta-Document';
  return i > 0 ? base + '-' + (i + 1) : base;
}
function fileNameWith(raw, ext) {
  let n = (raw || 'info-uddokta-' + Date.now()).trim().replace(/[\\/:*?"<>|]+/g, '_');
  if (ext) { n = n.replace(/\.[A-Za-z0-9]{2,5}$/, '') + '.' + ext; }
  return n;
}
async function downloadFile(url, rawName) {
  if (!url) return;
  try {
    showToast('ডাউনলোড শুরু হচ্ছে...');
    const res = await fetch(url); if (!res.ok) throw new Error('fetch');
    const blob = await res.blob();
    const mime = blob.type || (url.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream';
    const ext = (mime.split('/')[1] || '').replace('jpeg', 'jpg').replace('svg+xml', 'svg').replace(/[^a-z0-9]/gi, '');
    await saveBlob(blob, fileNameWith(rawName, ext));
    showToast('ডাউনলোড সম্পন্ন হয়েছে ✅');
  } catch (err) {
    window.open(url, '_blank');
    showToast('নতুন ট্যাবে খোলা হয়েছে');
  }
}
async function imageToPdfBlob(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('fetch');
  const ou = URL.createObjectURL(await res.blob());
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = ou; });
  const sc0 = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
  const cw = Math.round(img.naturalWidth * sc0), ch = Math.round(img.naturalHeight * sc0);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(img, 0, 0, cw, ch);
  URL.revokeObjectURL(ou);
  const bin = atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]);
  const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const W = 595, H = 842, sc = Math.min(W / cw, H / ch), w = cw * sc, h = ch * sc, x = (W - w) / 2, y = (H - h) / 2;
  const enc = t => new TextEncoder().encode(t), parts = [], offs = []; let len = 0;
  const put = b => { parts.push(b); len += b.length; };
  const obj = (id, body) => { offs[id] = len; put(enc(id + ' 0 obj\n' + body + '\nendobj\n')); };
  put(enc('%PDF-1.4\n'));
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offs[4] = len;
  put(enc(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${cw} /Height ${ch} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`));
  put(bytes); put(enc('\nendstream\nendobj\n'));
  const cs = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
  obj(5, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  const xref = len; let t = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) t += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  put(enc(t + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
  return new Blob(parts, { type: 'application/pdf' });
}
async function downloadPdf(url, rawName) {
  if (!url) return;
  try {
    showToast('PDF তৈরি হচ্ছে...');
    await saveBlob(await imageToPdfBlob(url), fileNameWith(rawName || 'info-uddokta-' + Date.now(), 'pdf'));
    showToast('PDF ডাউনলোড সম্পন্ন ✅');
  } catch (e) { showToast('PDF বানানো যায়নি'); }
}
function setAvatar(d) {
  const el = $('profileAvatar');
  if ($('gxUser')) $('gxUser').innerHTML = menuUserHtml();
  if (d.avatar) el.innerHTML = `<img src="${esc(d.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  else el.textContent = (d.name || 'U').trim()[0].toUpperCase();
}
$('avatarFile').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f || !CURRENT_USER_KEY) return;
  if (!f.type.startsWith('image/')) return showToast('ছবি নির্বাচন করুন');
  try {
    const ou = URL.createObjectURL(f);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = ou; });
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
    URL.revokeObjectURL(ou);
    await update(ref(db, 'users/' + CURRENT_USER_KEY), { avatar: c.toDataURL('image/jpeg', 0.85) });
    showToast('প্রোফাইল ছবি আপডেট হয়েছে ✅');
  } catch (err) { showToast('ছবি আপলোড হয়নি'); }
});

$('userOrdersList').addEventListener('click', e => {
  const cp = e.target.closest('[data-cpnote]'); if (cp) { e.stopPropagation(); copyText(cp.dataset.cpnote); return; }
  const pd = e.target.closest('[data-pdf]'); if (pd) { e.stopPropagation(); downloadPdf(pd.dataset.pdf, pd.dataset.name || ''); return; }
  const dl = e.target.closest('[data-dl]');
  if (dl) { e.stopPropagation(); downloadFile(dl.dataset.dl, dl.dataset.name || ''); return; }
  const item = e.target.closest('.deliver-item');
  if (item) { const u = item.dataset.url || ''; if (/^data:image|\.(jpe?g|png|gif|webp)(\?|$)/i.test(u)) openViewer(u, item.dataset.name || ''); else downloadFile(u, item.dataset.name || ''); }
});
