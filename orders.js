// ============ MENU ============
window.openDrawer = () => { if (!$('drawer').classList.contains('hidden')) { closeSheet('drawer'); return; } renderMenu(); openSheet('drawer'); };
function menuUserHtml() {
  if (!CURRENT_USER_KEY) return `<img class="gx-av" src="${esc($('stickyLogo').src || '')}" alt=""><div><b>${esc($('stickyName').innerText || 'INFO-UDDOKTA')}</b><span>স্বাগতম ✦</span></div>`;
  return `<div class="gx-av">${ME.avatar ? `<img src="${esc(ME.avatar)}" alt="">` : esc((ME.name || 'U').trim()[0].toUpperCase())}</div><div><b>${esc(ME.name || 'ইউজার')}</b><span>${TK}${Number(ME.balance || 0).toFixed(2)}</span></div>`;
}
function renderMenu() {
  try { $('gxUser').innerHTML = menuUserHtml(); } catch (e) {}
  const base = [['fa-house','হোম','home'],['fa-receipt','আমার অর্ডার','orders'],['fa-wallet','টাকা অ্যাড','deposit'],['fa-user','প্রোফাইল','profile']];
  $('menuList').innerHTML =
    base.map(b => `<button class="row" data-act="${b[2]}"><i class="l fa-solid ${b[0]}"></i><span>${b[1]}</span></button>`).join('') +
    customMenu.map(m => `<button class="row" data-key="${esc(m.id)}">
      <i class="l">${m.image ? `<img src="${esc(m.image)}" alt="">` : `<i class="fa-solid ${esc(m.icon || 'fa-star')}"></i>`}</i>
      <span class="flex-1">${esc(m.title)}</span>
      <i class="fa-solid fa-chevron-right text-gray-300 text-xs"></i>
    </button>`).join('') +
    (CURRENT_USER_KEY ? '' : `<button class="row" onclick="showLoginPage('login')"><i class="l fa-solid fa-right-to-bracket"></i><span class="flex-1">লগইন / নতুন একাউন্ট</span><i class="fa-solid fa-chevron-right text-gray-300 text-xs"></i></button>`);
}
(function () {
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
    if (dy > 60 || Math.abs(dx) < 70) return;
    const open = !$('drawer').classList.contains('hidden');
    if (!open && sx < 24 && dx > 0) openDrawer(); else if (open && dx < 0) closeSheet('drawer');
  }, { passive: true });
})();
$('gxUser').addEventListener('click', () => { closeSheet('drawer'); if (CURRENT_USER_KEY) switchBottomTab('profile'); else showLoginPage('login'); });
$('menuList').addEventListener('click', e => {
  const b = e.target.closest('.row'); if (!b) return;
  if (b.dataset.act) { b.dataset.act === 'deposit' ? openDeposit() : switchBottomTab(b.dataset.act); return; }
  const m = customMenu.find(x => x.id === b.dataset.key); if (!m) return;
  if (m.url) { window.open(m.url, '_blank'); return; }
  $('infoTitle').innerText = m.title || '';
  $('infoText').innerText = m.text || '';
  $('infoImg').src = m.image || ''; $('infoImg').classList.toggle('hidden', !m.image);
  closeSheet('drawer'); openSheet('infoSheet');
});

// ============ SERVICES ============
$('servicesContainer').addEventListener('click', e => {
  const c = e.target.closest('.svc[data-key]'); if (!c) return;
  const s = servicesMap[c.dataset.key]; if (!s) return;
  if (isClosed(s)) { showToast(closedText(s)); return; }
  openOrderModal(c.dataset.key, s);
});

// ============ ORDER FLOW ============
let selService = null;
let HOURS = { enabled: false, start: '10:00', end: '22:00', message: '' }, SRV_OFF = 0;
const bnDigits = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
function fmtT(t) {
  const [h, m] = String(t).split(':').map(Number);
  const per = h >= 4 && h < 6 ? 'ভোর' : h >= 6 && h < 12 ? 'সকাল' : h >= 12 && h < 15 ? 'দুপুর' : h >= 15 && h < 18 ? 'বিকাল' : h >= 18 && h < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${per} ${bnDigits(h % 12 || 12)}${m ? ':' + bnDigits(String(m).padStart(2, '0')) : 'টা'}`;
}
function isOpenNow() {
  if (!HOURS.enabled) return true;
  const [sh, sm] = HOURS.start.split(':').map(Number), [eh, em] = HOURS.end.split(':').map(Number);
  const d = new Date(Date.now() + SRV_OFF + 6 * 3600e3), n = d.getUTCHours() * 60 + d.getUTCMinutes();
  const a = sh * 60 + sm, b = eh * 60 + em;
  if (a === b) return true;
  return a < b ? (n >= a && n < b) : (n >= a || n < b);
}
function closedMsg() {
  return (HOURS.message || '').trim() || `এখন সার্ভিস বন্ধ আছে। অনুগ্রহ করে ${fmtT(HOURS.start)}-এর পর অর্ডার করুন, ${fmtT(HOURS.start)}-এ সার্ভিস খোলা হবে। (সার্ভিস সময়: ${fmtT(HOURS.start)} থেকে ${fmtT(HOURS.end)})`;
}
function refreshOrderBtn() {
  const logged = !!CURRENT_USER_KEY, open = isOpenNow();
  $('loginWarnBox').classList.toggle('hidden', logged);
  const cb = $('closedBox'); cb.classList.toggle('hidden', open);
  if (!open) cb.innerHTML = `<i class="fa-solid fa-moon"></i><div>${esc(closedMsg())}</div>`;
  const ok = logged && open, b = $('confirmOrderBtn');
  b.disabled = !ok; b.style.opacity = ok ? '1' : '.5';
  $('modalBalRow').classList.toggle('hidden', !logged);
  $('modalBal').innerHTML = TK + Number(ME.balance || 0).toFixed(2);
  $('modalBalRow').classList.toggle('low', logged && selService && Number(ME.balance || 0) < Number(selService.price || 0));
}
function updateHours() {
  const bar = $('hoursBar'), open = isOpenNow();
  bar.classList.toggle('hidden', open);
  if (!open) bar.innerHTML = `<i class="fa-solid fa-moon"></i><div>${esc(closedMsg())}</div>`;
  if (!$('orderModal').classList.contains('hidden')) refreshOrderBtn();
}
setInterval(updateHours, 30000);
function fIcon(l) {
  l = String(l || '').toLowerCase();
  if (/nid|এনআইডি|আইডি/.test(l)) return 'fa-id-card';
  if (/জন্ম|dob|date|তারিখ/.test(l)) return 'fa-cake-candles';
  if (/নাম|name/.test(l) && !/নাম্বার/.test(l)) return 'fa-user';
  if (/ফোন|মোবাইল|নাম্বার|নম্বর|number|phone/.test(l)) return 'fa-phone';
  return 'fa-pen-to-square';
}
window.openOrderModal = (key, s) => {
  selService = { key, ...s };
  $('modalServiceTitle').innerText = s.title || 'সার্ভিস';
  $('modalServicePrice').innerHTML = TK + Number(s.price || 0).toFixed(2);
  $('omLogo').src = $('stickyLogo').src;
  const im = $('modalServiceImg'); im.src = s.image || ''; im.style.display = s.image ? '' : 'none';
  const fields = Array.isArray(s.fields) && s.fields.length ? s.fields : [{ label: 'আপনার তথ্য / এনআইডি নম্বর', placeholder: 'এখানে লিখুন...' }];
  $('orderFieldsBox').innerHTML = fields.map(f => `
    <div class="om-fld"><label>${esc(f.label || 'তথ্য')}</label>
      <div class="om-wrap"><i class="fa-solid ${fIcon(f.label)}"></i><input class="om-inp order-field" data-label="${esc(f.label || 'তথ্য')}" placeholder="${esc(f.placeholder || '')}" autocomplete="off"></div>
    </div>`).join('');
  refreshOrderBtn();
  openSheet('orderModal');
};
window.confirmOrder = async () => {
  if (!isOpenNow()) { showToast(closedMsg()); return; }
  if (!CURRENT_USER_KEY) { showToast('আগে Login..!!'); closeSheet('orderModal'); showLoginPage('login'); return; }
  const inputs = document.querySelectorAll('.order-field');
  const fieldsData = {};
  for (const inp of inputs) {
    const val = inp.value.trim();
    if (!val) return showToast(`"${inp.dataset.label}" পূরণ করুন`);
    fieldsData[inp.dataset.label] = val;
  }
  try {
    const sv = (await get(ref(db, 'services/' + selService.key))).val();
    if (isClosed(sv)) { closeSheet('orderModal'); showToast(closedText(sv)); return; }
  } catch (e) {}
  const price = Number(selService.price || 0);
  const u = (await get(ref(db, 'users/' + CURRENT_USER_KEY))).val();
  if (!u || (u.balance || 0) < price) return showToast('পর্যাপ্ত ব্যালেন্স নেই! টাকা অ্যাড করুন।');
  await update(ref(db, 'users/' + CURRENT_USER_KEY), { balance: (u.balance || 0) - price });

  const orderRef = push(ref(db, 'orders'));
  const orderId = orderRef.key;
  await set(orderRef, {
    userKey: CURRENT_USER_KEY, userName: u.name || 'ইউজার',
    serviceKey: selService.key, serviceTitle: selService.title, price,
    fieldsData, inputData: Object.values(fieldsData).join(' | '),
    status: 'processing', timestamp: Date.now()
  });

  notify('order', orderId);

  closeSheet('orderModal');
  showToast('অর্ডার সফলভাবে সম্পন্ন হয়েছে! 🎉');
};
