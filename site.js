/* Two independent screenshot galleries share one lightbox. */
const galleries = [...document.querySelectorAll('.showcase')].map(root => ({
  root,
  tabs: [...root.querySelectorAll('.controls button')],
  shot: root.querySelector('.shot'),
  caption: root.querySelector('.caption'),
  expand: root.querySelector('.expand'),
  current: 0,
})).filter(gallery => gallery.tabs.length && gallery.shot && gallery.caption && gallery.expand);

const lightbox = document.getElementById('lightbox');
const full = document.getElementById('full');
const label = document.getElementById('label');
let active = 0;

function select(gallery, index) {
  if (!gallery || !gallery.tabs.length) return;
  gallery.current = (index + gallery.tabs.length) % gallery.tabs.length;
  const tab = gallery.tabs[gallery.current];
  gallery.tabs.forEach(button => button.setAttribute('aria-pressed', String(button === tab)));
  gallery.shot.src = 'assets/' + tab.dataset.image + '.webp';
  gallery.shot.alt = tab.dataset.alt || '';
  gallery.caption.textContent = tab.dataset.detail || '';
  gallery.expand.setAttribute('aria-label', '放大实机截图，' + tab.textContent);
  if (gallery.shot.classList.contains('tall') !== (tab.dataset.ratio === 'tall')) {
    gallery.shot.classList.toggle('tall', tab.dataset.ratio === 'tall');
  }
  if (lightbox.open) {
    full.src = gallery.shot.src;
    full.alt = gallery.shot.alt;
    full.classList.toggle('tall', tab.dataset.ratio === 'tall');
    label.textContent = tab.textContent;
  }
}

galleries.forEach((gallery, index) => {
  gallery.tabs.forEach((tab, tabIndex) => tab.addEventListener('click', () => {
    active = index;
    select(gallery, tabIndex);
  }));
  gallery.expand.addEventListener('click', () => {
    active = index;
    if (!lightbox.showModal) {
      window.open(gallery.shot.src, '_blank', 'noopener');
      return;
    }
    lightbox.showModal();
    select(gallery, gallery.current);
  });
  const initial = gallery.tabs.findIndex(tab => tab.getAttribute('aria-pressed') === 'true');
  select(gallery, initial < 0 ? 0 : initial);
});

document.getElementById('close').onclick = () => lightbox.close();
document.getElementById('prev').onclick = () => select(galleries[active], galleries[active].current - 1);
document.getElementById('next').onclick = () => select(galleries[active], galleries[active].current + 1);
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') select(galleries[active], galleries[active].current - 1);
  if (event.key === 'ArrowRight') select(galleries[active], galleries[active].current + 1);
});

let start;
full.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
full.addEventListener('touchend', event => {
  if (!start) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    select(galleries[active], galleries[active].current + (dx < 0 ? 1 : -1));
  }
  start = null;
}, {passive: true});
