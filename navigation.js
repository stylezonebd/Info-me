// ============ ZOOM LOCK ============
function lockZoom(on) { document.body.style.touchAction = on ? 'pan-y' : ''; }
let lastTouchEnd = 0;
document.addEventListener('touchend', e => {
  if ($('homeTab') && !$('homeTab').classList.contains('hidden') && $('loginPage').classList.contains('hidden')) {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) e.preventDefault();
    lastTouchEnd = now;
  }
}, { passive: false });
document.addEventListener('gesturestart', e => {
  if ($('homeTab') && !$('homeTab').classList.contains('hidden')) e.preventDefault();
});

// ============ TABS ============
window.switchBottomTab = tab => {
  closeSheet('drawer'); closeDeposit();
  $('homeTab').classList.toggle('hidden', tab !== 'home');
  $('ordersTabContent').classList.toggle('hidden', tab !== 'orders');
  $('profileTabContent').classList.toggle('hidden', tab !== 'profile');
  document.querySelectorAll('.dock button').forEach(b => b.classList.remove('on'));
  const a = $('nav-' + tab); if (a) a.classList.add('on');
  window.scrollTo({ top: 0 });
  lockZoom(tab === 'home');
};
window.scrollToServices = () => { switchBottomTab('home'); setTimeout(() => $('servicesSection').scrollIntoView({ behavior: 'smooth' }), 50); };
