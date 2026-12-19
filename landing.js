/* LOGIN বাটন: অ্যাপ পেজে (app.html) নিয়ে যায়। অ্যাপের হোমে ব্যাক চাপলে এই পেজে ফিরে আসবে */
document.querySelectorAll('[data-login]').forEach(function (b) {
  b.addEventListener('click', function () { location.href = 'app.html'; });
});

/* হাত দিয়ে টানার স্লাইডার */
const strip = document.getElementById('scrollStrip');
let isDown = false, startX = 0, scrollLeft = 0, moved = false;
strip.addEventListener('mousedown', (e) => { isDown = true; moved = false; strip.classList.add('active'); startX = e.pageX - strip.offsetLeft; scrollLeft = strip.scrollLeft; });
window.addEventListener('mouseup', () => { isDown = false; strip.classList.remove('active'); });
strip.addEventListener('mousemove', (e) => {
  if (!isDown) return;
  e.preventDefault();
  const walk = (e.pageX - strip.offsetLeft - startX) * 1.5;
  if (Math.abs(walk) > 3) moved = true;
  strip.scrollLeft = scrollLeft - walk;
});
let touchStartX = 0, touchScrollLeft = 0;
strip.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].pageX; touchScrollLeft = strip.scrollLeft; }, { passive: true });
strip.addEventListener('touchmove', (e) => { strip.scrollLeft = touchScrollLeft + (touchStartX - e.touches[0].pageX); }, { passive: true });
strip.addEventListener('click', (e) => { if (moved) e.preventDefault(); }, true);
