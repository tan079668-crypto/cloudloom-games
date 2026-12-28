'use strict';

const deck = document.querySelector('.choices');
const picks = [...deck.querySelectorAll('.pick')];
const panels = [...document.querySelectorAll('.showcase')];
const movie = panel => panel.querySelector('video');
const box = document.getElementById('lightbox');
const full = document.getElementById('full');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const behavior = () => reduced.matches ? 'instant' : 'smooth';
let current = panels[0];
let sequence = [];
let slide = 0;
let touch = null;

function select(panel) {
  if (!panels.includes(panel)) return;
  current = panel;
  panels.forEach(item => {
    if (item !== panel) movie(item).pause();
    item.hidden = item !== panel;
  });
  picks.forEach(pick => {
    if (pick.dataset.game === panel.dataset.gallery) pick.setAttribute('aria-current', 'true');
    else pick.removeAttribute('aria-current');
  });
}

function focusFilm(panel) {
  const frame = panel.querySelector('.cinema');
  const bounds = frame.getBoundingClientRect();
  if (bounds.top < -4 || bounds.bottom > window.innerHeight + 8) {
    frame.scrollIntoView({behavior: behavior(), block: 'center'});
  }
}
function startFilm(panel, time) {
  const video = movie(panel);
  const start = panel.querySelector('.start');
  const error = panel.querySelector('.error');
  error.hidden = true;
  if (video.error) video.load();
  // Start synchronously from the user's click, including on mobile Safari.
  if (typeof time === 'number') {
    video.dataset.seek = String(time);
    if (video.readyState >= 1) {
      video.currentTime = time;
      delete video.dataset.seek;
    }
  }
  start.hidden = true;
  panel.querySelector('.transport').hidden = false;
  panel.classList.add('waiting');
  const request = video.play();
  if (request) request.then(() => panel.classList.remove('waiting')).catch(err => {
    if (err.name === 'AbortError') return;
    error.hidden = false;
    panel.querySelector('.transport').hidden = true;
    panel.classList.remove('waiting');
    start.hidden = false;
    video.controls = false;
  });
  focusFilm(panel);
}
function resolvePanel(hash) {
  return panels.find(item => hash === '#' + item.id || hash === '#' + item.dataset.gallery);
}
function restore() {
  const panel = resolvePanel(location.hash);
  if (panel) {
    select(panel);
    deck.scrollIntoView({behavior: 'instant', block: 'start'});
  } else if (!location.hash) {
    select(panels[0]);
  }
}

function showShot(index) {
  slide = (index + sequence.length) % sequence.length;
  const item = sequence[slide];
  document.getElementById('count').textContent = (slide + 1) + ' / ' + sequence.length;
  full.src = item.href;
  full.alt = item.dataset.caption;
  document.getElementById('caption').textContent = item.dataset.caption;
}

// Keep controls outside the recorded UI and the caption line.
function attachControls(panel) {
  const video = movie(panel);
  const bar = panel.querySelector('.transport');
  const toggle = bar.querySelector('.toggle');
  const volume = bar.querySelector('.volume');
  const expand = bar.querySelector('.expand');
  const seek = bar.querySelector('input');
  const elapsed = bar.querySelector('.elapsed');
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

  function update() {
    const paused = video.paused;
    toggle.setAttribute('aria-label', paused ? '播放' : '暂停');
    toggle.classList.toggle('paused', paused);
    volume.setAttribute('aria-label', video.muted ? '取消静音' : '静音');
    volume.classList.toggle('muted', video.muted);
    const t = video.currentTime;
    if (!Number.isFinite(video.duration)) return;
    seek.max = video.duration;
    seek.value = t;
    seek.setAttribute('aria-valuetext', clock(t) + ' / ' + clock(video.duration));
    elapsed.textContent = clock(t);
  }
  function toggleVideo() {
    if (!video.paused) video.pause();
    else startFilm(panel);
  }
  toggle.addEventListener('click', toggleVideo);
  video.addEventListener('click', () => { if (!video.controls) toggleVideo(); });
  video.addEventListener('keydown', event => {
    if (video.controls || event.key !== ' ') return;
    event.preventDefault();
    toggleVideo();
  });
  volume.addEventListener('click', () => { video.muted = !video.muted; });
  seek.addEventListener('input', () => {
    if (Number.isFinite(video.duration)) video.currentTime = Number(seek.value);
    update();
  });
  expand.addEventListener('click', async () => {
    try {
      video.controls = true;
      if (video.requestFullscreen && document.fullscreenEnabled) await video.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else throw new Error('inline');
    } catch {
      video.controls = false;
      window.open(video.currentSrc || video.src, '_blank', 'noopener');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    video.controls = document.fullscreenElement === video;
  });
  video.addEventListener('webkitendfullscreen', () => { video.controls = false; });
  video.addEventListener('waiting', () => panel.classList.add('waiting'));
  for (const event of ['playing', 'seeked', 'pause', 'error', 'ended']) {
    video.addEventListener(event, () => panel.classList.remove('waiting'));
  }
  for (const event of ['loadedmetadata', 'timeupdate', 'pause', 'play', 'volumechange']) {
    video.addEventListener(event, update);
  }
  update();
}


panels.forEach(panel => {
  const video = movie(panel);
  const start = panel.querySelector('.start');
  const chapters = [...panel.querySelectorAll('button[data-at]')];
  const gallery = [...panel.querySelectorAll('.album a')];
  attachControls(panel);
  video.controls = false;
  start.hidden = false;
  start.addEventListener('click', () => startFilm(panel, video.ended ? 0 : undefined));
  video.addEventListener('loadedmetadata', () => {
    if (video.dataset.seek) {
      video.currentTime = Number(video.dataset.seek);
      delete video.dataset.seek;
    }
  });
  video.addEventListener('play', () => {
    if (panel.hidden) { video.pause(); return; }
    panels.filter(item => item !== panel).forEach(item => movie(item).pause());
    start.hidden = true;
    panel.querySelector('.transport').hidden = false;
  });
  video.addEventListener('ended', () => {
    video.controls = false;
    panel.querySelector('.transport').hidden = true;
    start.hidden = false;
    start.setAttribute('aria-label', '重新播放' + panel.querySelector('h2').textContent);
    chapters.forEach(button => button.removeAttribute('aria-current'));
  });
  video.addEventListener('timeupdate', () => {
    if (video.ended) return;
    const live = chapters.filter(button => Number(button.dataset.at) <= video.currentTime).pop();
    chapters.forEach(button => {
      if (button === live) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  });
  video.addEventListener('error', () => {
    panel.querySelector('.error').hidden = false;
    video.controls = false;
    panel.querySelector('.transport').hidden = true;
    start.hidden = false;
  });
  chapters.forEach(button => button.addEventListener('click', () => startFilm(panel, Number(button.dataset.at))));
  gallery.forEach((item, i) => item.addEventListener('click', event => {
    if (!box.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    video.pause();
    sequence = gallery;
    document.getElementById('shot-game').textContent = panel.querySelector('h2').textContent;
    showShot(i);
    box.showModal();
  }));
});

for (const link of [...picks, ...document.querySelectorAll('[data-seek]')]) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const panel = resolvePanel(link.hash);
    if (!panel) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    select(panel);
    if (link.dataset.seek) startFilm(panel, Number(link.dataset.seek));
    else deck.scrollIntoView({block: 'start', behavior: behavior()});
  });
}
deck.addEventListener('keydown', event => {
  const index = picks.indexOf(event.target);
  if (index === -1 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const target = picks[(index + (event.key === 'ArrowRight' ? 1 : -1) + picks.length) % picks.length];
  target.focus({preventScroll: true});
  target.click();
});

document.getElementById('close').onclick = () => box.close();
document.getElementById('prev').onclick = () => showShot(slide - 1);
document.getElementById('next').onclick = () => showShot(slide + 1);
box.addEventListener('click', event => { if (event.target === box) box.close(); });
box.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showShot(slide + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
full.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
full.addEventListener('touchmove', event => {
  if (!touch || event.touches.length !== 1) return;
  const dx = event.touches[0].clientX - touch.clientX;
  const dy = event.touches[0].clientY - touch.clientY;
  if (event.cancelable && Math.abs(dx) > 12 && Math.abs(dx) > 1.5 * Math.abs(dy)) event.preventDefault();
}, {passive: false});
full.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
full.addEventListener('touchend', event => {
  if (!touch || !event.changedTouches[0]) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) showShot(slide + (dx < 0 ? 1 : -1));
  touch = null;
}, {passive: true});
window.addEventListener('hashchange', restore);
window.addEventListener('pagehide', () => movie(current).pause());
select(resolvePanel(location.hash) || panels[0]);
if (resolvePanel(location.hash)) requestAnimationFrame(restore);
document.documentElement.classList.add('enhanced');
