import albums from './albums.json';
import { mountNetworks } from './network.js';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>';
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motionQuery.matches;
const listeners = new Set();
export const motion = { get paused() { return paused; }, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); } };
function setMotion(value) {
  paused = value; document.body.classList.toggle('motion-paused', paused);
  $('.motion-toggle').setAttribute('aria-pressed', String(paused));
  $('.motion-label').textContent = paused ? 'Activar movimiento' : 'Pausar movimiento';
  $('.motion-icon').textContent = paused ? '▷' : 'Ⅱ';
  listeners.forEach(fn => fn(paused));
}
setMotion(paused);
$('.motion-toggle').addEventListener('click', () => setMotion(!paused));
motionQuery.addEventListener('change', event => setMotion(event.matches));
$('#year').textContent = String(new Date().getFullYear());
const menuButton = $('.menu-toggle'), nav = $('#main-nav');
function closeMenu() { menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Abrir menú'); nav.classList.remove('is-open'); }
menuButton.addEventListener('click', () => { const open = menuButton.getAttribute('aria-expanded') !== 'true'; menuButton.setAttribute('aria-expanded', String(open)); menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); nav.classList.toggle('is-open', open); });
$$('a', nav).forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuButton.focus(); } });
matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);

const grid = $('#album-grid');
grid.innerHTML = albums.map(album => `<button class="album-card" data-album="${album.id}" data-group="${album.group}" aria-label="Escuchar ${escape(album.name)}"><div class="album-art"><img src="${album.cover}" alt="Portada de ${escape(album.name)}" width="640" height="640" loading="lazy" decoding="async" /><span class="album-play">${playIcon}</span></div><div class="album-info"><h3>${escape(album.name)}</h3><span aria-hidden="true">+</span></div><p>${album.group === 'band' ? '9th Revelation' : 'NeonBoy · Instrumental'}</p></button>`).join('');
$$('[data-filter]').forEach(button => button.addEventListener('click', () => {
  $$('[data-filter]').forEach(b => { const active = b === button; b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
  let count = 0;
  $$('.album-card').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.group !== button.dataset.filter; if (!card.hidden) count++; });
  $('.album-count').textContent = count + ' producciones';
}));

function configureDialog(dialog) {
  let opener = null;
  $('.dialog-close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const b = dialog.getBoundingClientRect(); if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { $$('iframe', dialog).forEach(frame => frame.remove()); opener?.focus({ preventScroll: true }); });
  return () => { opener = document.activeElement; closeMenu(); dialog.showModal(); };
}
const albumDialog = $('.album-dialog'), openAlbumDialog = configureDialog(albumDialog);
function openAlbum(album) {
  const body = $('.album-dialog-body');
  body.innerHTML = `<div><img class="dialog-art" src="${album.cover}" alt="Portada de ${escape(album.name)}" width="640" height="640" /><p class="dialog-album-meta">${album.group === 'band' ? '9th Revelation · El proyecto de banda' : 'NeonBoy · Instrumental'}<br />Una selección de su universo sonoro.</p></div><div><p class="eyebrow">LA MÚSICA DE NEONBOY</p><h2 id="album-title">${escape(album.name)}</h2><ol class="track-list">${album.tracks.map((track, i) => `<li><button class="track-button" data-track="${i}" aria-pressed="false" aria-label="Reproducir ${escape(track.name)}">${playIcon}<span>${escape(track.name)}</span><small>ESCUCHAR</small></button></li>`).join('')}</ol><div class="player-shell"><p class="player-hint">Elegí un tema para reproducirlo acá.<br />La música se carga desde YouTube al darle play.</p></div></div>`;
  $$('[data-track]', body).forEach(button => button.addEventListener('click', () => {
    const track = album.tracks[Number(button.dataset.track)];
    if (!/^[\w-]{11}$/.test(track.videoId)) return;
    $$('[data-track]', body).forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const player = $('.player-shell', body); player.replaceChildren();
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${track.videoId}?autoplay=1&rel=0&playsinline=1`;
    iframe.title = `${track.name} — ${album.name}`; iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; iframe.allowFullscreen = true; iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    const link = document.createElement('a'); link.href = track.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.className = 'youtube-link'; link.textContent = 'Abrir este tema en YouTube';
    player.append(iframe, link);
  }));
  openAlbumDialog();
}
$$('.album-card').forEach(card => card.addEventListener('click', () => openAlbum(albums.find(album => album.id === card.dataset.album))));
const projectInfo = {
  neonkart: { title: 'NEONKART', kicker: 'UN PROYECTO DE NEONBOY', image: '/media/neonkart.webp', description: 'NeonBoy se sube al kart: circuitos, rivales y un universo de personajes que llevan su identidad a las carreras. Música, tecnología y humor absurdo se encuentran en la pista.' },
  zombie: { title: 'ZOMBIE NEON', kicker: 'UN PROYECTO DE NEONBOY', image: '/media/zombie-neon.webp', description: 'Sobreviví a las oleadas de zombies entre NeonBurger, Recoleta y Buenos Aires. Otra cara del universo NeonBoy: acción, personajes y escenarios que comparten su música y su imaginación.' },
};
const projectDialog = $('.project-dialog'), openProject = configureDialog(projectDialog);
$$('[data-project]').forEach(button => button.addEventListener('click', () => {
  const project = projectInfo[button.dataset.project];
  $('.project-dialog-body').innerHTML = `<img src="${project.image}" alt="Captura del juego ${project.title}" width="1280" height="720" /><div class="project-dialog-copy"><p class="eyebrow">${project.kicker}</p><h2 id="project-title">${project.title}</h2><p>${project.description}</p></div>`;
  openProject();
}));

// Pointer tilt is limited to hover devices; touch keeps native scrolling intact.
if (matchMedia('(hover: hover)').matches) {
  $$('.album-card, .tilt-surface').forEach(surface => {
    surface.addEventListener('pointermove', event => {
      if (paused) return;
      const b = surface.getBoundingClientRect();
      surface.style.setProperty('--ry', ((event.clientX - b.left) / b.width - .5) * 9 + 'deg');
      surface.style.setProperty('--rx', (.5 - (event.clientY - b.top) / b.height) * 8 + 'deg');
    });
    surface.addEventListener('pointerleave', () => { surface.style.setProperty('--rx', '0deg'); surface.style.setProperty('--ry', '0deg'); });
  });
}
mountNetworks(motion);
const modelObserver = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) {
    modelObserver.unobserve(entry.target);
    import('./character.js').then(({ mountCharacter }) => mountCharacter(entry.target, motion)).catch(() => {
      $('.model-status', entry.target).textContent = 'NeonBoy, desde otro ángulo.';
      $('.character-canvas', entry.target).removeAttribute('tabindex');
    });
  }
}, { rootMargin: '180px' });
$$('.character-stage[data-model]').forEach(stage => modelObserver.observe(stage));
