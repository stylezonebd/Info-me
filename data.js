// ============ PUBLIC LISTENERS ============
function attachPublicListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  $('stickyLogo').src = DEFAULT_LOGO;

  onValue(ref(db, 'settings'), s => {
    const d = s.val() || {};
    const type = d.supportType || 'whatsapp';
    const val = (d.supportValue || '').trim();
    const isTg = type === 'telegram';
    let href = '#';
    if (val) href = isTg ? ('https://t.me/' + val.replace(/^@/, '')) : ('https://wa.me/' + val.replace(/\D/g, ''));
    const iconHtml = isTg ? '<i class="fa-brands fa-telegram"></i>' : '<i class="fa-brands fa-whatsapp"></i>';
    $('supportLink').href = href;
    $('supportIcon').innerHTML = iconHtml;
    $('supportLabel').innerText = isTg ? 'Telegram সাপোর্ট' : 'WhatsApp সাপোর্ট';
    $('whatsappBtn').href = href;
    $('whatsappBtn').innerHTML = isTg ? '<i class="fa-brands fa-telegram"></i>' : '<i class="fa-brands fa-whatsapp"></i>';
    $('whatsappBtn').style.background = isTg ? '#0088cc' : '#25D366';

    const appName = (d.appName || '').trim() || 'INFO-UDDOKTA';
    $('stickyName').innerText = appName;
    $('loginBrandName').innerText = appName;
    $('logoutBrandName').innerText = appName;
    const logo = (d.logo || '').trim();
    $('stickyLogo').src = logo || DEFAULT_LOGO;
    $('loginLogoWrap').innerHTML = `<img src="${esc(logo || DEFAULT_AUTH_LOGO)}" alt="App Logo" onerror="this.onerror=null;this.src=DEFAULT_LOGO">`;
    try { localStorage.setItem('iu_brand', JSON.stringify({ appName, logo })); } catch (e) {}
    splashMark('s');
  }, () => splashMark('s'));

  onValue(ref(db, 'settings/notice'), s => {
    const v = s.val();
    $('noticeText').innerText = (v && String(v).trim()) ? v : 'স্বাগতম! আমাদের সব সার্ভিস ২৪ ঘণ্টা চালু আছে।';
  });

  onValue(ref(db, 'settings/registration'), s => {
    const d = s.val() || {};
    regCfg = { open: d.open !== false, fee: Number(d.fee) || 0, note: d.note || '', closedMessage: d.closedMessage || '' };
    if (!$('loginPage').classList.contains('hidden') && !$('regForm').classList.contains('hidden')) renderRegister();
  });
  onValue(ref(db, 'settings/regPayments'), s => {
    regPayMethods = s.val() || {};
    if (!$('loginPage').classList.contains('hidden') && !$('regForm').classList.contains('hidden')) renderRegister();
  });

  onValue(ref(db, 'settings/serviceHours'), s => {
    const v = s.val();
    HOURS = v ? { enabled: false, start: '10:00', end: '22:00', message: '', ...v } : { enabled: false, start: '10:00', end: '22:00', message: '' };
    updateHours();
  });
  onValue(ref(db, '.info/serverTimeOffset'), s => { SRV_OFF = Number(s.val()) || 0; updateHours(); });

  onValue(ref(db, 'settings/texts'), s => {
    TEXTS = s.val() || {};
    try { localStorage.setItem('iu_texts', JSON.stringify(TEXTS)); } catch (e) {}
    applyTexts();
  });

  onValue(ref(db, 'banners'), s => { bannersData = s.val() || {}; rebuildSlider(); });
  onValue(ref(db, 'settings/banner'), s => { singleBanner = s.val() || ''; rebuildSlider(); });

  onValue(ref(db, 'settings/payments'), s => {
    payMethods = s.val() || {};
    if (!payMethods || Object.keys(payMethods).length === 0) payMethods = DEFAULT_PAY;
    if (!payMethods[selMethod]) selMethod = Object.keys(payMethods)[0];
    renderPay();
    if (!$('loginPage').classList.contains('hidden') && !$('regForm').classList.contains('hidden')) renderRegister();
  });

  onValue(ref(db, 'services'), s => {
    servicesMap = s.val() || {};
    try { localStorage.setItem('iu_services', JSON.stringify(servicesMap)); } catch (e) {}
    renderServices(); splashMark('v');
  }, () => splashMark('v'));
  const menuSrc = {};
  const rebuildMenu = () => {
    customMenu = Object.entries(menuSrc).flatMap(([n, o]) => Object.entries(o || {}).map(([id, v]) => (v && typeof v === 'object') ? { ...v, id: n + '/' + id, title: v.title || v.name || v.label || '', text: v.text || v.content || v.description || '', url: v.url || v.link || '', image: v.image || v.img || v.photo || v.icon_url || '' } : null).filter(Boolean)).filter(m => m.title).sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  };
  ['menu', 'menus', 'menuButtons', 'menu_buttons', 'customMenu'].forEach(n => onValue(ref(db, n), s => { menuSrc[n] = s.val() || {}; rebuildMenu(); }));
}

let searchQ = '';
function renderServices() {
  const box = $('servicesContainer');
  const keys = Object.keys(servicesMap).filter(k => !searchQ || String(servicesMap[k].title || '').toLowerCase().includes(searchQ));
  if (!keys.length) { box.innerHTML = '<p class="text-gray-400 text-sm py-4 col-span-2">কোনো সার্ভিস পাওয়া যায়নি।</p>'; return; }
  box.innerHTML = keys.map(k => `
    <div class="svc cursor-pointer${isClosed(servicesMap[k]) ? ' closed' : ''}" data-key="${esc(k)}">
      <img src="${esc(servicesMap[k].image || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==')}" alt="">
      <span class="tag disp">${TK}${(Number(servicesMap[k].price) || 0).toFixed(0)}</span>
      <div class="p-3 pr-12 min-h-[64px]"><h4 class="font-semibold text-sm leading-snug line-clamp-2">${esc(servicesMap[k].title || 'সার্ভিস')}</h4></div>
      ${isClosed(servicesMap[k]) ? '<div class="svc-off"><i class="fa-solid fa-lock"></i><b>এই মুহূর্তে বন্ধ আছে</b></div>' : '<span class="go"><i class="fa-solid fa-arrow-right"></i></span>'}
    </div>`).join('');
}

// ============ USER LISTENER ============
function attachUserListener() {
  if (userUnsub) userUnsub();
  if (!CURRENT_USER_KEY) return;
  userUnsub = onValue(ref(db, 'users/' + CURRENT_USER_KEY), s => {
    const d = s.val();
    if (!d) return;
    user = d;
    if (isBanned(d)) { showBanned(); return; }
    if (d.activeDevice && d.activeDevice !== DEVICE_ID) {
      localStorage.removeItem('info_uddokta_user');
      CURRENT_USER_KEY = '';
      if (userUnsub) { userUnsub(); userUnsub = null; }
      user = {}; ME = {};
      refreshAuthUI();
      renderOrders();
      switchBottomTab('home');
      showToast('অন্য ডিভাইসে লগইন হয়েছে! এখান থেকে লগআউট।');
      return;
    }
    ME = d;
    const bal = Number(d.balance || 0).toFixed(2);
    ['mainBalance','profileBalance','depBal'].forEach(i => $(i).innerText = bal);
    $('profileName').innerText = d.name || 'ইউজার';
    $('profilePhone').innerText = d.phone || 'ফোন নেই';
    $('profileId').innerText = CURRENT_USER_KEY.toUpperCase();
    setAvatar(d);
    refreshAuthUI();
  });
}

function attachUserDependentListeners() {
  if (userDepAttached) return;
  userDepAttached = true;
  onValue(ref(db, 'orders'), s => {
    const data = s.val();
    if (!CURRENT_USER_KEY) { myOrders = []; renderOrders(); return; }
    myOrders = data ? Object.entries(data).map(([id, v]) => ({ id, ...v })).filter(o => o.userKey === CURRENT_USER_KEY).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)) : [];
    renderOrders();
  });
  onValue(ref(db, 'money_requests'), s => {
    const d = s.val();
    if (!CURRENT_USER_KEY) { $('depositHistory').innerHTML = '<p class="text-gray-400 text-sm text-center py-4">কোনো ডিপোজিট নেই</p>'; return; }
    const list = d ? Object.values(d).filter(r => r.userKey === CURRENT_USER_KEY).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 8) : [];
    $('depositHistory').innerHTML = list.length ? list.map(r => {
      const ok = r.status === 'approved' || r.status === 'completed', bad = r.status === 'rejected';
      return `<div class="card p-3 flex items-center justify-between"><div><p class="font-bold">${TK}${esc(r.amount)} <span class="text-xs font-medium text-gray-500">${esc(r.method || '')}</span></p><p class="text-[11px] text-gray-400">${esc(r.trxId || '')} · ${r.timestamp ? new Date(r.timestamp).toLocaleDateString('bn-BD') : ''}</p></div><span class="stamp ${ok ? 'st-done' : bad ? 'st-bad' : 'st-wait'}">${ok ? 'সফল' : bad ? 'বাতিল' : 'পেন্ডিং'}</span></div>`;
    }).join('') : '<p class="text-gray-400 text-sm text-center py-4">কোনো ডিপোজিট নেই</p>';
  });
}

function renderOrders() {
  const done = myOrders.filter(o => o.status === 'completed').length;
  $('totalOrders').innerText = myOrders.length; $('stOrders').innerText = myOrders.length; $('stDone').innerText = done;
  $('processingOrders').innerText = myOrders.filter(o => o.status === 'processing' || o.status === 'pending').length;
  $('stSpent').innerHTML = TK + myOrders.filter(o => o.status !== 'cancelled').reduce((a, o) => a + (Number(o.price) || 0), 0);
  const box = $('userOrdersList');
  if (!myOrders.length) {
    box.innerHTML = CURRENT_USER_KEY
      ? '<p class="text-gray-400 text-sm text-center py-8">এখনো কোনো অর্ডার নেই</p>'
      : '<p class="text-gray-400 text-sm text-center py-8">অর্ডার দেখতে Login..!</p>';
    return;
  }
  box.innerHTML = myOrders.map(o => {
    const dn = o.status === 'completed';
    const files = Object.values(o.deliveries || {}).filter(f => f && (f.url || f.data || f.note));
    let fieldsHtml = '';
    if (o.fieldsData && typeof o.fieldsData === 'object') {
      fieldsHtml = Object.entries(o.fieldsData).map(([k, v]) => `<p class="text-xs text-gray-600">${esc(k)}: <b>${esc(v)}</b></p>`).join('');
    } else if (o.inputData) {
      fieldsHtml = `<p class="text-xs text-gray-500 truncate">তথ্য: ${esc(o.inputData)}</p>`;
    }
    return `<div class="card p-4">
      <div class="flex justify-between gap-3">
        <div class="min-w-0"><p class="font-semibold text-sm">${esc(o.serviceTitle || 'সার্ভিস')}</p>
          ${fieldsHtml}
          <p class="text-[11px] text-gray-400">${o.timestamp ? new Date(o.timestamp).toLocaleString('bn-BD') : ''}</p>
          <p class="disp font-bold mt-1">${TK}${esc(o.price || 0)}</p></div>
        <span class="stamp self-start ${dn ? 'st-done' : (o.status === 'cancelled' ? 'st-bad' : 'st-wait')}">${dn ? 'সম্পন্ন' : o.status === 'cancelled' ? 'বাতিল · টাকা ফেরত' : (o.status === 'processing' ? 'প্রসেসিং' : 'পেন্ডিং')}</span>
      </div>
      ${files.length ? `<div class="mt-3 pt-3 border-t space-y-2" style="border-color:var(--line)"><p class="lbl">Delivered files (ছবিতে ট্যাপ করে বড় দেখুন)</p>` + files.map((f, i) => {
        const src = f.url || f.data;
        if (!src) return `<div class="note-box"><div class="nb-top"><span><i class="fa-solid fa-file-lines mr-1"></i>অ্যাডমিনের বার্তা</span><button class="btn-sm" data-cpnote="${esc(f.note)}"><i class="fa-regular fa-copy mr-1"></i>সব কপি করুন</button></div><p>${esc(f.note)}</p></div>`;
        const isImg = String(src).startsWith('data:image') || /\.(jpe?g|png|gif|webp)(\?|$)/i.test(String(src)) || /\.(jpe?g|png|gif|webp)$/i.test(f.name || '') || String(src).includes('image');
        return `
        <div class="flex items-center gap-3 deliver-item" data-url="${esc(src)}" data-name="${esc(engName(f.name, o, i))}">
          ${isImg ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<div class="doc"><i class="fa-solid ${String(src).startsWith('data:application/pdf') || /\.pdf/i.test(f.name || '') ? 'fa-file-pdf' : 'fa-file'}" style="${String(src).startsWith('data:application/pdf') || /\.pdf/i.test(f.name || '') ? 'color:#dc2626' : ''}"></i></div>`}
          <div class="flex-1 min-w-0"><p class="text-sm font-semibold truncate">${esc(f.name || 'File ' + (i + 1))}</p><p class="text-xs text-gray-500 line-clamp-2">${esc(f.note || '')}</p></div>
          <div class="flex flex-col gap-1.5 items-stretch">
            <button class="btn-sm" data-dl="${esc(src)}" data-name="${esc(engName(f.name, o, i))}"><i class="fa-solid fa-download mr-1"></i>${isImg ? 'HD' : 'ডাউনলোড'}</button>
            ${isImg ? `<button class="btn-sm pdfb" data-pdf="${esc(src)}" data-name="${esc(engName(f.name, o, i))}"><i class="fa-solid fa-file-pdf mr-1"></i>PDF</button>` : ''}
            ${f.note ? `<button class="btn-sm" data-cpnote="${esc(f.note)}"><i class="fa-regular fa-copy"></i></button>` : ''}
          </div>
        </div>`;
      }).join('') + `</div>` : ''}
    </div>`;
  }).join('');
}

// Slider
let bannersData = {}, singleBanner = '';
function renderSlider(imgs) {
  const box = $('bannerBox'), track = $('sliderTrack'), dots = $('sliderDots');
  if (track.children.length && sliderImages.length === imgs.length && sliderImages.every((u, i) => u === imgs[i])) return;
  sliderImages = imgs;
  if (sliderTimer) { clearInterval(sliderTimer); sliderTimer = null; }
  if (!imgs.length) { box.classList.add('hidden'); track.innerHTML = ''; dots.innerHTML = ''; return; }
  box.classList.remove('hidden');
  track.innerHTML = imgs.map(u => `<img src="${esc(u)}" alt="" onerror="this.remove()">`).join('');
  dots.innerHTML = imgs.map((_, i) => `<span class="${i === 0 ? 'on' : ''}"></span>`).join('');
  sliderIdx = 0; track.style.transform = 'translateX(0%)';
  if (imgs.length > 1) {
    sliderTimer = setInterval(() => {
      const n = track.children.length || imgs.length;
      sliderIdx = (sliderIdx + 1) % n;
      track.style.transform = `translateX(-${sliderIdx * 100}%)`;
      dots.querySelectorAll('span').forEach((d, i) => d.classList.toggle('on', i === sliderIdx));
    }, 3500);
  }
}
function rebuildSlider() {
  const adminList = Object.entries(bannersData).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.order || 0) - (b.order || 0)).map(b => b.url).filter(Boolean);
  const list = [FIXED_DEFAULT_BANNER, ...adminList.filter(x => x !== FIXED_DEFAULT_BANNER)];
  if (singleBanner && !adminList.length) list.push(singleBanner);
  renderSlider(list);
}
