const { db, ref, onValue, push, update, get, set } = window.FB;

// ============ NOTIFY (Telegram টোকেন এখন সার্ভারে, এখানে নেই) ============
function notify(kind, id) {
  try {
    fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id }) }).catch(() => {});
  } catch (e) {}
}

const DEFAULT_LOGO = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><rect width='200' height='200' rx='32' fill='#000'/><circle cx='100' cy='60' r='34' fill='#fff'/><rect x='68' y='58' width='64' height='36' rx='18' fill='#000'/><path d='M40 130 Q100 92 160 130 L150 175 Q100 160 50 175 Z' fill='#fff'/><rect x='62' y='120' width='76' height='50' rx='6' fill='#000'/><rect x='55' y='168' width='90' height='10' rx='4' fill='#fff'/></svg>`)));
const DEFAULT_AUTH_LOGO = 'logo.svg';
const FIXED_DEFAULT_BANNER = 'banner.webp';

// ============ BASIC ============
const $ = id => document.getElementById(id);
let TEXTS = {};
try { TEXTS = JSON.parse(localStorage.getItem('iu_texts') || '{}') || {}; } catch (e) {}
const hk = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'k' + (h >>> 0).toString(36); };
const TXT_ORIG = new WeakMap();
function applyTexts(root) {
  root = root || document.body;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) {
    const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) continue;
    let o = TXT_ORIG.get(n); if (o === undefined) { o = n.nodeValue; TXT_ORIG.set(n, o); }
    const t = o.trim(); if (!t) continue;
    const v = TEXTS[hk(t)];
    const nv = (v !== undefined && v !== '') ? o.replace(t, () => v) : o;
    if (n.nodeValue !== nv) n.nodeValue = nv;
  }
  root.querySelectorAll('[placeholder]').forEach(el => {
    if (el.dataset.po === undefined) el.dataset.po = el.getAttribute('placeholder');
    const v = TEXTS[hk(el.dataset.po)];
    el.setAttribute('placeholder', (v !== undefined && v !== '') ? v : el.dataset.po);
  });
}
let obsT; new MutationObserver(() => { if (!Object.keys(TEXTS).length) return; clearTimeout(obsT); obsT = setTimeout(() => applyTexts(), 80); }).observe(document.body, { childList: true, subtree: true });
let splashFlags = { s: false, v: false }; const splashT0 = Date.now();
function hideSplash() { const e = $('splash'); if (!e || e.dataset.done) return; e.dataset.done = 1; setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 400); }, Math.max(0, 500 - (Date.now() - splashT0))); }
function splashMark(k) { splashFlags[k] = true; if (splashFlags.s && splashFlags.v) hideSplash(); }
setTimeout(hideSplash, 6000);
const TK = '<span class="tk">টাকা</span>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEFAULT_PAY = {
  bkash:{name:'bKash',number:'01700000000',type:'Personal',color:'#e2136e',logo:''},
  nagad:{name:'Nagad',number:'01700000000',type:'Personal',color:'#f6921e',logo:''}
};

function getDeviceId() {
  let d = localStorage.getItem('info_uddokta_device');
  if (!d) { d = 'D' + Math.random().toString(36).slice(2, 10).toUpperCase(); localStorage.setItem('info_uddokta_device', d); }
  return d;
}
const DEVICE_ID = getDeviceId();

let CURRENT_USER_KEY = localStorage.getItem('info_uddokta_user') || '';
let ME = {};
window.CURRENT_USER_KEY = CURRENT_USER_KEY;
let user = {}, myOrders = [], servicesMap = {}, payMethods = {}, selMethod = null, customMenu = [];
let sliderImages = [], sliderIdx = 0, sliderTimer = null;
let listenersAttached = false, userUnsub = null, userDepAttached = false;

// Registration settings (admin app থেকে সেট হবে)
let regCfg = { open: true, fee: 0, note: '', closedMessage: '' };
let regPayMethods = {}, regSelMethod = null;

let tt;
window.showToast = m => { const t = $('toast'); m = TEXTS[hk(String(m))] || m; t.innerText = m; t.classList.remove('hidden'); clearTimeout(tt); tt = setTimeout(() => t.classList.add('hidden'), 2800); };
window.openSheet = id => { const e = $(id); e.classList.remove('hidden'); e.classList.add('flex'); };
window.closeSheet = id => { const e = $(id); e.classList.add('hidden'); e.classList.remove('flex'); };
document.querySelectorAll('.sheet-bg').forEach(e => e.addEventListener('click', ev => { if (ev.target === e) closeSheet(e.id); }));

// ============ COPY ============
window.copyText = async t => {
  const val = String(t ?? '').trim();
  if (!val) return showToast('কপি করার কিছু নেই');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(val);
      showToast(val.length > 24 ? 'কপি হয়েছে ✅' : 'কপি হয়েছে: ' + val);
      return;
    }
    throw new Error('no clipboard');
  } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = val; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.focus(); ta.select();
      document.execCommand('copy'); ta.remove();
      showToast(val.length > 24 ? 'কপি হয়েছে ✅' : 'কপি হয়েছে: ' + val);
    } catch (err) { showToast('কপি ব্যর্থ: ' + val); }
  }
};

window.hardLogout = () => {
  if (CURRENT_USER_KEY) {
    try { update(ref(db, 'users/' + CURRENT_USER_KEY), { activeDevice: '' }); } catch(e){}
  }
  localStorage.removeItem('info_uddokta_user');
  CURRENT_USER_KEY = '';
  location.reload();
};

// ============ সার্ভিস সাময়িক বন্ধ (অ্যাডমিন: services/<key>/closed = true) ============
const isClosed = s => !!s && (s.closed === true || s.closed === 'true' || s.disabled === true);
const closedText = s => ((s && s.closedMessage) || '').trim() || 'এই মুহূর্তে সার্ভিসটি বন্ধ আছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';

// ============ BANNED ============
function isBanned(u) { return u && u.banned === true; }
function showBanned() {
  $('appRoot').classList.add('hidden');
  $('stickyHeader').classList.add('hidden');
  $('loginPage').classList.add('hidden');
  $('bannedScreen').classList.remove('hidden');
}
