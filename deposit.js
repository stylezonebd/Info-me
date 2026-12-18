// ============ PAYMENT / DEPOSIT ============
function renderPay() {
  const m = (payMethods && Object.keys(payMethods).length) ? payMethods : DEFAULT_PAY;
  if (!m[selMethod]) selMethod = Object.keys(m)[0];
  $('methodGrid').innerHTML = Object.entries(m).map(([k, v]) => `
    <button class="mtile ${k === selMethod ? 'on' : ''}" data-m="${esc(k)}">
      <span class="mlogo" style="background:${esc(v.color || '#0a3a2b')}">
        ${v.logo ? `<img src="${esc(v.logo)}" alt="">` : esc((v.name || '?')[0])}
      </span>
      <span class="font-bold text-sm">${esc(v.name || k)}</span>
    </button>`).join('');
  const v = m[selMethod] || {};
  $('payInfo').innerHTML = `<p class="lbl mb-2">এই নাম্বারে ${esc(v.type || 'Send Money')} করুন</p>
    <div class="rounded-2xl p-4 flex items-center justify-between gap-3 text-white" style="background:${esc(v.color || '#0a3a2b')}">
      <div><p class="text-xs opacity-80">${esc(v.name)} · ${esc(v.type || 'Personal')}</p><p class="disp text-2xl font-bold tracking-wide">${esc(v.number)}</p></div>
      <button class="btn-sm" style="background:#fff;color:#04261c" data-copy="${esc(v.number)}"><i class="fa-solid fa-copy mr-1"></i>Copy</button>
    </div>${v.note ? `<p class="text-xs text-gray-600 mt-2">${esc(v.note)}</p>` : ''}`;
}
$('methodGrid').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { selMethod = b.dataset.m; renderPay(); } });
$('payInfo').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); });
document.querySelectorAll('[data-amt]').forEach(b => b.addEventListener('click', () => $('addMoneyAmount').value = b.dataset.amt));
window.openDeposit = () => {
  if (!CURRENT_USER_KEY) { showToast('আগে Login..!'); showLoginPage('login'); return; }
  closeSheet('drawer'); renderPay(); $('depositPage').classList.remove('hidden'); $('depositPage').scrollTop = 0;
};
window.closeDeposit = () => $('depositPage').classList.add('hidden');
window.requestAddMoney = async () => {
  if (!CURRENT_USER_KEY) { closeDeposit(); showLoginPage('login'); showToast('আগে Login..!'); return; }
  if (isBanned(user)) return showToast('আপনার একাউন্ট ব্যান করা হয়েছে');
  const amount = parseFloat($('addMoneyAmount').value), sender = $('senderNum').value.trim(), trx = $('trxId').value.trim().toUpperCase();
  if (!amount || amount < 200) return showToast('সর্বনিম্ন ২০০টাকা ডিপোজিট করতে হবে');
  if (!sender) return showToast('যে নাম্বার থেকে পাঠিয়েছেন তা লিখুন');
  if (!trx) return showToast('Transaction ID দিন');
  const m = (payMethods && Object.keys(payMethods).length ? payMethods : DEFAULT_PAY)[selMethod] || {};

  const reqRef = push(ref(db, 'money_requests'));
  const reqId = reqRef.key;
  await set(reqRef, { userKey: CURRENT_USER_KEY, userName: user.name || '', amount, method: m.name || selMethod, senderNumber: sender, trxId: trx, status: 'pending', timestamp: Date.now() });

  notify('deposit', reqId);

  ['addMoneyAmount', 'senderNum', 'trxId'].forEach(i => $(i).value = '');
  closeDeposit();
  showToast('রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে ব্যালেন্স যোগ হবে।');
};

// ============ PROFILE ============
window.openEditProfile = () => {
  if (!CURRENT_USER_KEY) { showLoginPage('login'); return; }
  $('editName').value = user.name || ''; $('editPhone').value = user.phone || ''; openSheet('editModal');
};
window.saveProfile = async () => {
  const name = $('editName').value.trim(); if (!name) return showToast('নাম দিন');
  await update(ref(db, 'users/' + CURRENT_USER_KEY), { name, phone: $('editPhone').value.trim() });
  closeSheet('editModal'); showToast('প্রোফাইল আপডেট হয়েছে');
};
window.shareApp = () => navigator.share ? navigator.share({ title: 'Info-Uddokta', text: 'Info-Uddokta স্মার্ট সার্ভিস অ্যাপ', url: location.href }).catch(() => {}) : copyText(location.href);
