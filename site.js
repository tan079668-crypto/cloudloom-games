const tabs = [...document.querySelectorAll('.controls button')];
const shot = document.getElementById('shot');
const caption = document.getElementById('caption');
const lightbox = document.getElementById('lightbox');
const full = document.getElementById('full');
const label = document.getElementById('label');
const expand = document.getElementById('expand');
let current = 0;

function select(index) {
  current = (index + tabs.length) % tabs.length;
  const tab = tabs[current];
  tabs.forEach(button => button.setAttribute('aria-pressed', String(button === tab)));
  const source = 'assets/' + tab.dataset.image + '.webp';
  shot.src = source;
  shot.alt = tab.dataset.alt;
  caption.textContent = tab.dataset.detail;
  expand.setAttribute('aria-label', '放大实机截图，' + tab.textContent);
  if (lightbox.open) {
    full.src = source;
    full.alt = shot.alt;
    label.textContent = tab.textContent;
  }
}

tabs.forEach((tab, index) => tab.addEventListener('click', () => select(index)));
expand.addEventListener('click', () => {
  if (!lightbox.showModal) {
    window.open(shot.src, '_blank', 'noopener');
    return;
  }
  lightbox.showModal();
  select(current);
});
document.getElementById('close').onclick = () => lightbox.close();
document.getElementById('prev').onclick = () => select(current - 1);
document.getElementById('next').onclick = () => select(current + 1);
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') select(current - 1);
  if (event.key === 'ArrowRight') select(current + 1);
});

let start;
full.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
full.addEventListener('touchend', event => {
  if (!start) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) select(current + (dx < 0 ? 1 : -1));
  start = null;
}, {passive:true});
select(0);
