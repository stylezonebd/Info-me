// ============ AUTH PAGE CONTROL ============
window.setAuthTab = tab => {
  const reg = tab === 'register';
  $('regDone').classList.add('hidden'); $('authTabs').classList.remove('hidden');
  $('authTabs').classList.toggle('reg', reg);
  $('tabLoginBtn').classList.toggle('on', !reg);
  $('tabRegBtn').classList.toggle('on', reg);
  $('loginForm').classList.toggle('hidden', reg);
  $('regForm').classList.toggle('hidden', !reg);
  $('loginWelcomeTitle').innerText = reg ? 'Create Account' : 'Welcome Back';
  $('authSub').innerText = reg ? 'নতুন অ্যাকাউন্ট খুলতে নিচের তথ্য পূরণ করুন' : 'আপনার অ্যাকাউন্টে প্রবেশ করতে Login..!';
  if (reg) renderRegister();
};
function showRegDone(i) {
  $('loginForm').classList.add('hidden'); $('regForm').classList.add('hidden'); $('authTabs').classList.add('hidden');
  $('regDone').classList.remove('hidden');
  $('loginWelcomeTitle').innerText = 'অ্যাকাউন্ট যাচাই চলছে';
  $('authSub').innerText = 'অ্যাডমিন চালু করার পর লগইন করতে পারবেন';
  $('rdSum').innerHTML = [['নাম', i.name], ['মোবাইল', i.phone], ['TrxID', i.trx]].filter(r => r[1]).map(r => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('');
}
window.showLoginPage = (tab) => {
  closeSheet('drawer'); closeDeposit();
  $('loginPage').classList.remove('hidden');
  document.body.classList.add('locked');
  setAuthTab(tab === 'register' ? 'register' : 'login');
};
window.hideLoginPage = () => {
  $('loginPage').classList.add('hidden');
  document.body.classList.remove('locked');
};
window.togglePass = (id, el) => {
  const i = $(id); const show = i.type === 'password';
  i.type = show ? 'text' : 'password';
  el.classList.toggle('fa-eye', !show); el.classList.toggle('fa-eye-slash', show);
};

// ============ AUTH UI ============
function refreshAuthUI() {
  const logged = !!CURRENT_USER_KEY && !!user.name;
  $('logoutBtn').classList.toggle('hidden', !logged);
  $('profileCta').classList.toggle('hidden', logged);
  $('profileLoggedIn').classList.toggle('hidden', !logged);
  $('walletLabel').innerText = logged ? 'Current Balance' : 'ব্যালেন্স (Login..!)';
  if (!logged) ['mainBalance','profileBalance','depBal'].forEach(i => $(i).innerText = '0.00');
}

function enterApp() {
  hideLoginPage();
  attachUserListener();
  attachUserDependentListeners();
  switchBottomTab('home');
}

// ============ LOGIN (Phone + Password) ============
async function loginWithPhonePass(phone, pass) {
  phone = String(phone || '').replace(/\D/g, '').trim();
  pass = String(pass || '').trim();
  if (!phone) { showToast('মোবাইল নাম্বার লিখুন'); return false; }
  if (phone.length < 11) { showToast('সঠিক ১১ ডিজিটের নাম্বার লিখুন'); return false; }
  if (!pass) { showToast('পাসওয়ার্ড লিখুন'); return false; }

  const snap = await get(ref(db, 'users'));
  if (!snap.exists()) { showToast('কোনো ইউজার নেই'); return false; }
  const all = snap.val();
  let foundKey = null, foundUser = null;
  for (const [k, u] of Object.entries(all)) {
    const uPhone = String(u.phone || '').replace(/\D/g, '');
    if (uPhone === phone) { foundKey = k; foundUser = u; break; }
  }
  if (!foundKey) { showToast('এই নাম্বারে কোনো একাউন্ট নেই'); return false; }
  if (isBanned(foundUser)) { showBanned(); return false; }
  if (foundUser.registrationStatus === 'pending') { showRegDone({ name: foundUser.name, phone: foundUser.phone, trx: foundUser.regTrxId }); return false; }
  if (foundUser.registrationStatus === 'rejected') { showToast('আপনার রেজিস্ট্রেশন বাতিল হয়েছে। সাপোর্টে যোগাযোগ করুন।'); return false; }
  const dbPass = String(foundUser.password || '').trim();
  if (!dbPass) { showToast('এই একাউন্টে পাসওয়ার্ড সেট করা নেই। অ্যাডমিনে যোগাযোগ করুন।'); return false; }
  if (dbPass !== pass) { showToast('ভুল পাসওয়ার্ড!'); return false; }

  await update(ref(db, 'users/' + foundKey), { activeDevice: DEVICE_ID });
  localStorage.setItem('info_uddokta_user', foundKey);
  CURRENT_USER_KEY = foundKey;
  window.CURRENT_USER_KEY = foundKey;
  return true;
}

window.doLogin = async () => {
  const btn = $('loginBtn'); btn.disabled = true;
  try {
    const ok = await loginWithPhonePass($('loginPhoneInput').value, $('loginPassInput').value);
    if (ok) {
      $('loginPhoneInput').value = ''; $('loginPassInput').value = '';
      enterApp();
      showToast('লগইন সফল ✅');
    }
  } catch (e) { showToast('ইন্টারনেট সমস্যা! আবার চেষ্টা করুন।'); }
  btn.disabled = false;
};

// ============ REGISTER ============
function getRegMethods() {
  let m = regPayMethods;
  if (!m || !Object.keys(m).length) m = (payMethods && Object.keys(payMethods).length) ? payMethods : DEFAULT_PAY;
  return m;
}
function renderRegister() {
  const open = regCfg.open !== false;
  $('regClosedBox').classList.toggle('hidden', open);
  $('regOpenBox').classList.toggle('hidden', !open);
  if (!open) {
    $('regClosedText').innerText = regCfg.closedMessage || 'এই মুহূর্তে নতুন একাউন্ট তৈরি বন্ধ আছে। আপনার আগের একাউন্ট থাকলে Login..!, অথবা সাপোর্টে যোগাযোগ করুন।';
    return;
  }
  const fee = Number(regCfg.fee) || 0;
  $('regPayBox').classList.toggle('hidden', fee <= 0);
  if (fee <= 0) return;
  $('regFee').innerText = fee;
  const m = getRegMethods();
  if (!m[regSelMethod]) regSelMethod = Object.keys(m)[0];
  $('regMethods').innerHTML = Object.entries(m).map(([k, v]) => `
    <button type="button" class="reg-m ${k === regSelMethod ? 'on' : ''}" data-rm="${esc(k)}">
      <span class="mlogo" style="background:${esc(v.color || '#0a3a2b')}">${v.logo ? `<img src="${esc(v.logo)}" alt="">` : esc((v.name || '?')[0])}</span>
      <span>${esc(v.name || k)}</span>
    </button>`).join('');
  const v = m[regSelMethod] || {};
  $('regNum').innerHTML = `
    <div class="reg-num" style="background:linear-gradient(135deg,${esc(v.color || '#0a3a2b')},${esc(v.color || '#0a3a2b')}cc)">
      <div class="big-logo" style="color:${esc(v.color || '#0a3a2b')}">${v.logo ? `<img src="${esc(v.logo)}" alt="">` : esc((v.name || '?')[0])}</div>
      <div class="min-w-0"><p class="nm">${esc(v.name || '')} · ${esc(v.type || 'Send Money')}</p><p class="no">${esc(v.number || '')}</p></div>
      <button type="button" class="cp" data-copy="${esc(v.number || '')}"><i class="fa-solid fa-copy mr-1"></i>Copy</button>
    </div>`;
  $('regNote').innerText = regCfg.note || v.note || '';
}
$('regMethods').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { regSelMethod = b.dataset.rm; renderRegister(); } });
$('regNum').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); });

window.doRegister = async () => {
  const btn = $('regBtn');
  const name = $('regName').value.trim();
  const phone = $('regPhone').value.replace(/\D/g, '');
  const pass = $('regPass').value.trim();
  const sender = $('regSender').value.trim();
  const trx = $('regTrx').value.trim().toUpperCase();
  const paidAmount = Number($('regAmount')?.value || 0);

  if (!name) return showToast('আপনার নাম লিখুন');
  if (!/^01\d{9}$/.test(phone)) return showToast('সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (01XXXXXXXXX)');
  if (pass.length < 6) return showToast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন');

  btn.disabled = true;
  try {
    // সর্বশেষ সেটিং আবার চেক (অ্যাডমিন বন্ধ করে দিলে সাথে সাথে কাজ করবে)
    const cfgSnap = await get(ref(db, 'settings/registration'));
    const cfg = cfgSnap.val() || {};
    const open = cfg.open !== false;
    const fee = Number(cfg.fee) || 0;
    if (!open) { regCfg = { ...regCfg, ...cfg }; renderRegister(); showToast('নতুন একাউন্ট তৈরি এখন বন্ধ আছে'); btn.disabled = false; return; }
    if (fee > 0) {
      if (!regSelMethod || !getRegMethods()[regSelMethod]) { showToast('একটি পেমেন্ট মাধ্যম নির্বাচন করুন'); btn.disabled = false; return; }
      const senderDigits = sender.replace(/\D/g, '');
      if (!/^01\d{9}$/.test(senderDigits)) { showToast('পেমেন্ট পাঠানোর সঠিক ১১ ডিজিটের নাম্বার দিন'); btn.disabled = false; return; }
      if (!/^[A-Z0-9-]{5,30}$/.test(trx)) { showToast('সঠিক Transaction ID নম্বর লিখুন (৫-৩০ অক্ষর)'); btn.disabled = false; return; }
      if (!paidAmount || paidAmount !== fee) { showToast('সঠিক পরিমাণ লিখুন: টাকা' + fee); btn.disabled = false; return; }
    }

    // ফোন নাম্বার আগে থেকে আছে কিনা
    const usersSnap = await get(ref(db, 'users'));
    const all = usersSnap.exists() ? usersSnap.val() : {};
    for (const u of Object.values(all)) {
      if (String(u.phone || '').replace(/\D/g, '') === phone) { showToast('এই নাম্বারে আগেই একাউন্ট আছে! Login..!।'); btn.disabled = false; return; }
    }
    // একই TrxID দ্বিতীয়বার ব্যবহার করা যাবে না
    if (fee > 0) {
      const regSnap = await get(ref(db, 'registrations'));
      const regs = regSnap.exists() ? Object.values(regSnap.val()) : [];
      if (regs.some(r => String(r.trxId || '').toUpperCase() === trx)) { showToast('এই Transaction ID আগেই ব্যবহার হয়েছে!'); btn.disabled = false; return; }
    }

    const m = getRegMethods()[regSelMethod] || {};
    const userRef = push(ref(db, 'users'));
    const newKey = userRef.key;
    await set(userRef, {
      name, phone, password: pass, balance: 0,
      activeDevice: fee > 0 ? '' : DEVICE_ID, createdAt: Date.now(),
      registrationStatus: fee > 0 ? 'pending' : 'approved',
      regFee: fee, regMethod: fee > 0 ? (m.name || regSelMethod || '') : '', regTrxId: fee > 0 ? trx : ''
    });
    const regRef = push(ref(db, 'registrations'));
    await set(regRef, {
      userKey: newKey, name, phone, amount: fee,
      method: fee > 0 ? (m.name || regSelMethod || '') : '',
      senderNumber: sender.replace(/\D/g, ''), trxId: trx, paidAmount: fee > 0 ? paidAmount : 0,
      status: fee > 0 ? 'pending' : 'approved', timestamp: Date.now()
    });

    notify('register', regRef.key);

    ['regName','regPhone','regPass','regSender','regTrx','regAmount','regProof'].forEach(i => { if ($(i)) $(i).value = ''; });
    if (fee > 0) {
      showRegDone({ name, phone, trx });
      showToast('রেজিস্ট্রেশন জমা হয়েছে ✅');
    } else {
      localStorage.setItem('info_uddokta_user', newKey);
      CURRENT_USER_KEY = newKey; window.CURRENT_USER_KEY = newKey;
      enterApp();
      showToast('🎉 একাউন্ট তৈরি হয়েছে! স্বাগতম।');
    }
  } catch (e) {
    console.warn(e);
    showToast('সমস্যা হয়েছে! ইন্টারনেট চেক করে আবার চেষ্টা করুন।');
  }
  btn.disabled = false;
};

// ============ LOGOUT ============
window.askLogout = () => {
  $('logoutLogo').src = $('stickyLogo').src || DEFAULT_LOGO;
  $('logoutBrandName').innerText = $('stickyName').innerText || 'INFO-UDDOKTA';
  $('logoutModal').classList.add('show');
};
window.closeLogoutModal = () => $('logoutModal').classList.remove('show');
window.confirmLogout = async () => {
  $('logoutModal').classList.remove('show');
  if (CURRENT_USER_KEY) {
    try {
      const snap = await get(ref(db, 'users/' + CURRENT_USER_KEY));
      if (snap.exists() && snap.val().activeDevice === DEVICE_ID) {
        await update(ref(db, 'users/' + CURRENT_USER_KEY), { activeDevice: '' });
      }
    } catch (e) {}
  }
  if (userUnsub) { userUnsub(); userUnsub = null; }
  localStorage.removeItem('info_uddokta_user');
  CURRENT_USER_KEY = '';
  user = {}; myOrders = [];
  refreshAuthUI();
  renderOrders();
  switchBottomTab('home');
  showToast('লগআউট হয়েছে');
};
$('logoutModal').addEventListener('click', e => { if (e.target.id === 'logoutModal') closeLogoutModal(); });
