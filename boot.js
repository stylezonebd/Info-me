// ============ BOOT ============
// অ্যাপ সরাসরি খুলবে — লগইন পেজ শুধু Profile বাটন (বা অর্ডার/ডিপোজিটে) থেকে আসবে
attachPublicListeners();
try {
  const b = JSON.parse(localStorage.getItem('iu_brand') || 'null');
  if (b) { if (b.appName) { $('stickyName').innerText = b.appName; $('loginBrandName').innerText = b.appName; $('logoutBrandName').innerText = b.appName; } if (b.logo) { $('stickyLogo').src = b.logo; $('loginLogoWrap').innerHTML = `<img src="${esc(b.logo)}" alt="App Logo" onerror="this.onerror=null;this.src=DEFAULT_LOGO">`; } }
  const c = JSON.parse(localStorage.getItem('iu_services') || 'null');
  if (c && typeof c === 'object' && Object.keys(c).length) { servicesMap = c; renderServices(); hideSplash(); }
} catch (e) {}
rebuildSlider();
$('searchInput').addEventListener('input', e => {
  const had = searchQ; searchQ = e.target.value.trim().toLowerCase();
  if (searchQ && $('homeTab').classList.contains('hidden')) switchBottomTab('home');
  renderServices();
  if (searchQ && !had) setTimeout(() => $('servicesSection').scrollIntoView({ behavior: 'smooth' }), 80);
});
applyTexts();
updateHours();
refreshAuthUI();
renderOrders();
lockZoom(true);

if (CURRENT_USER_KEY) {
  (async () => {
    try {
      const snap = await get(ref(db, 'users/' + CURRENT_USER_KEY));
      if (!snap.exists()) {
        localStorage.removeItem('info_uddokta_user');
        CURRENT_USER_KEY = '';
        refreshAuthUI();
        return;
      }
      const u = snap.val();
      if (isBanned(u)) { showBanned(); return; }
      if (u.activeDevice && u.activeDevice !== DEVICE_ID) {
        localStorage.removeItem('info_uddokta_user');
        CURRENT_USER_KEY = '';
        refreshAuthUI();
        showToast('অন্য ডিভাইসে লগইন হয়েছে! এখান থেকে লগআউট।');
        return;
      }
      if (!u.activeDevice) await update(ref(db, 'users/' + CURRENT_USER_KEY), { activeDevice: DEVICE_ID });
      attachUserListener();
      attachUserDependentListeners();
    } catch (e) { console.warn(e); }
  })();
}
