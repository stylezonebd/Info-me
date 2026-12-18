// ============ ব্যাক বাটন: অ্যাপ থেকে বের না হয়ে শুধু বর্তমান পেজ/পপআপ বন্ধ হবে ============
(function () {
  let armed = false, lastExit = 0;
  const shown = id => { const e = $(id); return !!e && !e.classList.contains('hidden'); };
  const guard = () => history.pushState({ iu: 1 }, '', location.href);

  function init() {
    if (armed) return;
    armed = true;
    history.replaceState({ iu: 0 }, '', location.href);
    guard();
  }
  // ব্রাউজার ইউজারের প্রথম টাচের পরেই হিস্ট্রি এন্ট্রি বৈধ ধরে
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => document.addEventListener(ev, init, { once: true, passive: true }));

  function closeTop() {
    if (shown('bannedScreen')) return false;
    if ($('logoutModal').classList.contains('show')) { closeLogoutModal(); return true; }
    if ($('viewer').classList.contains('show')) { closeViewer(); return true; }
    if (shown('loginPage')) { hideLoginPage(); return true; }
    if (shown('infoSheet')) { closeSheet('infoSheet'); return true; }
    if (shown('drawer')) { closeSheet('drawer'); return true; }
    if (shown('depositPage')) { closeDeposit(); return true; }
    if (shown('orderModal')) { closeSheet('orderModal'); return true; }
    if (shown('editModal')) { closeSheet('editModal'); return true; }
    if ($('homeTab').classList.contains('hidden')) { switchBottomTab('home'); return true; }
    return false;
  }

  window.addEventListener('popstate', () => {
    if (!armed) return;
    if (closeTop()) { guard(); return; }          // শুধু ওই পেজ বন্ধ হলো, অ্যাপে থাকলো
    const now = Date.now();
    if (now - lastExit < 2000) { armed = false; history.back(); return; } // হোমে ২য় বার ব্যাক = বের হওয়া
    lastExit = now;
    showToast('বের হতে আবার ব্যাক চাপুন');
    guard();
  });
})();
