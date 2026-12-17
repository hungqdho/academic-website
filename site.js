const one = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
one('#copyright-year').textContent = Math.max(2026, new Date().getFullYear());
const viewer = one('dialog');
const links = all('nav a');
const photos = all('figure');
const home = one('#about');
const research = one('#research');
const header = one('header');
function markCurrent(hash) {
  for (const link of links) {
    if (link.hash === hash) link.setAttribute('aria-current', hash === '#research' ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  }
}
function trackSection() {
  if (!home.hidden) {
    const inResearch = research.getBoundingClientRect().top <= header.offsetHeight + 16;
    markCurrent(inResearch ? '#research' : '#about');
  }
}
function showPage() {
  const selected = links.find(a => a.hash === location.hash) || links[0];
  const hash = selected.hash;
  const page = hash === '#research' ? '#about' : hash;
  if (viewer.open) viewer.close();
  for (const section of all('.view')) section.hidden = '#' + section.id !== page;
  document.title = page === '#about' ? 'Hung Ho · Nanyang Business School' : selected.textContent + ' · Hung Ho';
  markCurrent(hash);
  if (hash === '#research') research.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
}
window.addEventListener('scroll',trackSection,{passive:true});
window.addEventListener('resize',trackSection);
for(const group of all('#research .group[data-cv]')) {
  const copy = group.cloneNode(true);
  copy.querySelectorAll('details,.award,.extra').forEach(el => el.remove());
  one('#cv-papers').append(copy);
}
one('#print').onclick = () => window.print();
window.addEventListener('hashchange', showPage);
showPage();
const gallery = one('#wildlife');
const wildlife = all('#wildlife figure');
const filters = one('.filters');
const animals = new Set(wildlife.map(f => f.dataset.animal).filter(Boolean));

// Share the width of each row in proportion to the photos' aspect ratios.
const desktop = window.matchMedia('(min-width: 961px)');
function arrangeGallery() {
  const shown = wildlife.filter(f => !f.hidden);
  const ratio = f => Number(f.style.getPropertyValue('--ratio')) || 1;
  for (let i = 0; i < shown.length;) {
    const remaining = shown.length - i;
    let count = desktop.matches ? 3 : 2;
    if (desktop.matches) {
      // Keep featured pairs and triptychs together without stranding a final photo.
      const preferred = Number(shown[i].dataset.rowSize);
      if (remaining <= 3) count = remaining;
      else if (preferred && remaining - preferred > 1) count = preferred;
      else if (remaining === 4) count = 2;
    } else if (remaining === 3) {
      count = 3;
    }
    const row = shown.slice(i, i + count);
    const sum = row.reduce((n, f) => n + ratio(f), 0);
    for (const f of row) {
      f.style.setProperty('--portion', ratio(f) / sum);
      f.style.setProperty('--gaps', row.length - 1);
      f.classList.toggle('single', row.length === 1);
    }
    i += row.length;
  }
}
desktop.addEventListener('change', arrangeGallery);
for (const label of ['All', ...Array.from(animals).sort()]) {
  const filter = document.createElement('button');
  filter.type = 'button';
  filter.textContent = label;
  filter.setAttribute('aria-controls', 'wildlife');
  filter.setAttribute('aria-pressed', String(label === 'All'));
  filters.append(filter);
  filter.onclick = () => {
    for (const f of wildlife) f.hidden = label !== 'All' && f.dataset.animal !== label;
    for (const b of filters.children) b.setAttribute('aria-pressed', String(b === filter));
    arrangeGallery();
  };
}
arrangeGallery();
gallery.classList.add('arranged');
let active;
function openPhoto(f) {
  active = f;
  const img = f.querySelector('img');
  const fullImage = viewer.querySelector('img');
  fullImage.alt = img.alt;
  fullImage.style.filter = img.style.filter;
  fullImage.src = img.dataset.full || img.src;
  const caption = f.querySelector('figcaption').cloneNode(true);
  caption.querySelectorAll('br').forEach(br => br.replaceWith(' · '));
  one('dialog span').textContent = caption.textContent.trim();
  if (!viewer.open) {
    viewer.showModal();
    document.documentElement.classList.add('viewing');
  }
}
function step(delta) {
  const group = photos.filter(f => f.parentElement === active.parentElement && !f.hidden);
  if(group.length) openPhoto(group[(group.indexOf(active) + delta + group.length) % group.length]);
}
for(const f of photos) {
  const img = f.querySelector('img');
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Enlarge ' + img.alt);
  img.replaceWith(button);
  button.append(img);
  button.onclick = () => openPhoto(f);
}
const [previous,next,closePhoto] = all('dialog button');
previous.onclick = () => step(-1);
next.onclick = () => step(1);
closePhoto.onclick = () => viewer.close();
viewer.onkeydown = e => {
  if(e.key === 'ArrowRight') step(1);
  if(e.key === 'ArrowLeft') step(-1);
};

viewer.onclose = () => document.documentElement.classList.remove('viewing');
viewer.onclick = event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) viewer.close();
};
let startTouch;
viewer.addEventListener('touchstart', e => {
  startTouch = e.touches.length === 1 ? e.touches[0] : null;
}, {passive:true});
viewer.addEventListener('touchend', e => {
  if (!startTouch || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - startTouch.clientX;
  const dy = e.changedTouches[0].clientY - startTouch.clientY;
  if (Math.abs(dx) > 52 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  startTouch = null;
}, {passive:true});
