const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

window.dataLayer = window.dataLayer || [];
const track = (n, p = {}) => dataLayer.push({ event: n, ...p });

let lenis = null;
if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new Lenis({ duration: 1.2, smoothWheel: true });
}

const setK = k => {
  document.documentElement.dataset.k = k;
  $('#k').textContent = k + 'K';
  const beamK = $('#beam-k');
  if (beamK) beamK.textContent = k + 'K';
  try { localStorage.setItem('k', k); } catch (e) {}
};
let savedK;
try { savedK = localStorage.getItem('k'); } catch (e) {}
setK(savedK || '2700');
$('#k').onclick = () => setK(document.documentElement.dataset.k === '2700' ? '4000' : '2700');

const lines = [
  'Lighting designed to create atmosphere and delight.',
  'Light that shapes architecture and emotion.',
  'Architectural lighting consultancy · Kuala Lumpur · Since 2007.'
];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let i = 0, n = 0, d = 1;
  (function typeLoop() {
    n += d;
    $('#type').textContent = lines[i].slice(0, n);
    let wait = d > 0 ? 48 : 22;
    if (n === lines[i].length) { d = -1; wait = 2600; }
    else if (n === 0) { d = 1; i = (i + 1) % lines.length; }
    setTimeout(typeLoop, wait);
  })();
}

const stickyCol = $('.sticky-col');
if (stickyCol) {
  const stage = document.createElement('div');
  stage.className = 'beam-stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = `
    <div class="beam-cone"></div>
    <span class="beam-meta">Fixture: <strong id="beam-name">Downlights</strong></span>
    <span class="beam-meta">Optics: <strong id="beam-opt">15°–60°</strong> · <strong id="beam-k">${document.documentElement.dataset.k || '2700'}K</strong></span>
  `;
  const lead = stickyCol.querySelector('.lead');
  stickyCol.insertBefore(stage, lead);
}

const heroEl = $('.hero');
const trackEl = $('.spaces-track');
const copies = $$('.space-copy');
const frames = $$('.visual-frame');
const dots = $$('.dot');
const rows = $$('.index-row');
const beamSpreads = [0.55, 1.0, 0.85, 1.15, 0.95, 0.6, 0.35, 0.9, 0.7, 0.5];
let activeStep = -1;
let activeRow = -1;

function setStep(idx) {
  if (idx === activeStep) return;
  activeStep = idx;
  $('#sp-idx').textContent = String(idx + 1).padStart(2, '0');
  copies.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  dots.forEach((el, i) => el.classList.toggle('is-active', i === idx));
}

function setActiveRow(idx) {
  if (idx === activeRow || !rows[idx]) return;
  activeRow = idx;
  rows.forEach((r, i) => r.classList.toggle('is-focused', i === idx));
  const r = rows[idx];
  const nameEl = $('#beam-name');
  const optEl = $('#beam-opt');
  if (nameEl) nameEl.textContent = r.dataset.name;
  if (optEl) optEl.textContent = r.dataset.beam || 'Architectural Switchgear';
  document.documentElement.style.setProperty('--beam-spread', beamSpreads[idx] || 0.7);
}

function updateScrollAnimations(time) {
  if (lenis && time) lenis.raf(time);

  const docH = document.documentElement.scrollHeight - window.innerHeight;
  if (docH > 0) {
    document.documentElement.style.setProperty('--scroll-total', Math.min(Math.max(window.scrollY / docH, 0), 1).toFixed(4));
  }

  if (heroEl) {
    const hRect = heroEl.getBoundingClientRect();
    const heroP = Math.min(Math.max(-hRect.top / Math.max(heroEl.offsetHeight * 0.85, 1), 0), 1);
    heroEl.style.setProperty('--hero-p', heroP.toFixed(4));
  }

  if (trackEl && window.innerWidth > 900) {
    const rect = trackEl.getBoundingClientRect();
    const scrollable = trackEl.offsetHeight - window.innerHeight;
    if (scrollable > 0) {
      const p = Math.min(Math.max(-rect.top / scrollable, 0), 1);
      trackEl.style.setProperty('--sp-progress', p.toFixed(4));

      const wipe1 = Math.min(Math.max((p - 0.18) / 0.34, 0), 1);
      const wipe2 = Math.min(Math.max((p - 0.55) / 0.33, 0), 1);
      trackEl.style.setProperty('--wipe-1', wipe1.toFixed(4));
      trackEl.style.setProperty('--wipe-2', wipe2.toFixed(4));

      if (frames[0]) frames[0].style.setProperty('--zoom', Math.min(p / 0.45, 1).toFixed(4));
      if (frames[1]) frames[1].style.setProperty('--zoom', wipe1.toFixed(4));
      if (frames[2]) frames[2].style.setProperty('--zoom', wipe2.toFixed(4));

      const step = wipe2 > 0.45 ? 2 : wipe1 > 0.45 ? 1 : 0;
      setStep(step);
    }
  } else {
    setStep(0);
  }

  const midY = window.innerHeight * 0.52;
  let closestIdx = 0;
  let closestDist = Infinity;
  rows.forEach((row, idx) => {
    const r = row.getBoundingClientRect();
    const dist = Math.abs(r.top + r.height / 2 - midY);
    if (dist < closestDist) {
      closestDist = dist;
      closestIdx = idx;
    }
  });
  if (closestDist < window.innerHeight * 0.5) setActiveRow(closestIdx);

  requestAnimationFrame(updateScrollAnimations);
}
requestAnimationFrame(updateScrollAnimations);

dots.forEach(dot => {
  dot.onclick = () => {
    const idx = Number(dot.dataset.jump);
    const scrollable = trackEl.offsetHeight - window.innerHeight;
    const offsets = [0, 0.48, 0.86];
    const targetY = trackEl.offsetTop + offsets[idx] * scrollable;
    if (lenis) lenis.scrollTo(targetY);
    else window.scrollTo({ top: targetY, behavior: 'smooth' });
  };
});

let entered = false;
$('#enter').onclick = () => {
  if (!entered) { entered = true; track('space_entered', { method: 'hero_cta' }); }
  if (lenis) lenis.scrollTo('#spaces');
  else $('#spaces').scrollIntoView({ behavior: 'smooth' });
};

const P = {
  asiam: [
    'As I Am, Bukit Bintang',
    'Intimate dining, with light drawn to the table and textured surfaces.',
    '2700K–3000K',
    '95+',
    'Sculptural pendants, LED strips, backlit stone counter',
    ['red-dining-room', 'glow-shelf-detail', 'black-marble-room-1', 'black-marble-room-2', 'open-kitchen-counter']
  ],
  kapten: [
    'Kapten Batik, Merdeka 118',
    'Retail display where the backlit shelving and batik pattern lead the eye.',
    '3000K',
    '95+',
    'Backlit panels and shelving, linear LED ceiling strips',
    ['kapten-batik-reception', 'kapten-batik-shelving-1', 'kapten-batik-shelving-2', 'kapten-batik-ceiling', 'kapten-batik-display-cabinet']
  ],
  steka: [
    'Steka Grill House, Mont Kiara',
    'Warm dining atmosphere around timber and wine display.',
    '2700K',
    '95+',
    'Backlit wine wall, wall sconces',
    ['wine-wall', 'booth-seating']
  ]
};

const showDrawer = html => {
  $('#body').innerHTML = html;
  $('#d').showModal();
  $('#d').scrollTop = 0;
};

$$('[data-p]').forEach(el => {
  el.onclick = () => {
    const [t, a, k, r, f, imgs] = P[el.dataset.p];
    showDrawer(
      `<h2>${t}</h2>
       <p><strong>Atmosphere:</strong> ${a}<br>
       <strong>Colour temperature:</strong> ${k}<br>
       <strong>CRI:</strong> ${r}<br>
       <strong>Fixtures:</strong> ${f}</p>` +
      imgs.map(i => `<img src="images/${i}.jpg" alt="${t}: ${i.replace(/-/g, ' ')}" loading="lazy">`).join('')
    );
    track('space_entered', { project: el.dataset.p });
  };
});

rows.forEach((row, idx) => {
  row.onmouseenter = () => setActiveRow(idx);
  row.onclick = () => {
    const n = row.dataset.name;
    const isSwitch = !row.dataset.beam;
    const specs = isSwitch
      ? '<p>Architectural switches and electrical accessories from our sister company, EBS Home Concept. Message us for plate finishes and gang configurations.</p>'
      : `<dl>
          <dt>Beam angle</dt><dd>${row.dataset.beam}</dd>
          <dt>CCT</dt><dd>2700K / 3000K / 4000K</dd>
          <dt>CRI</dt><dd>90+ / 95+</dd>
          <dt>Dimming</dt><dd>DALI, 0-10V, Triac</dd>
        </dl>
        <p><small>Typical architectural options; exact specs vary by luminaire series.</small></p>`;
    showDrawer(
      `<h2>${n}</h2>${specs}
       <a class="btn solid" target="_blank" rel="noopener" href="https://wa.me/60162069971?text=${encodeURIComponent("Hi Nichi Electric, I'd like to enquire about " + n + '.')}">Enquire on WhatsApp</a>`
    );
  };
});

$('#x').onclick = () => $('#d').close();
$('#d').onclick = e => { if (e.target.id === 'd') e.target.close(); };

document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.matches('.cat')) track('catalogue_request');
  else if (a.id === 'map') track('showroom_directions_click');
  else if (/wa\.me|^tel:/.test(a.getAttribute('href') || '')) {
    track('whatsapp_click', { link: a.href.startsWith('tel') ? 'phone' : 'whatsapp' });
  }
});

const f = $('#f');
const openWA = m => window.open('https://wa.me/60162069971?text=' + encodeURIComponent(m), '_blank', 'noopener');

$('#via').onclick = () => {
  if (!f.reportValidity()) return;
  const d = Object.fromEntries(new FormData(f));
  track('whatsapp_click', { link: 'form', inquiry_role: d.role });
  openWA(`Hi Nichi Electric, I'm ${d.name} (${d.role}).\n${d.message}\nEmail: ${d.email}\nPhone: ${d.phone || '-'}`);
};

f.onsubmit = async e => {
  e.preventDefault();
  const s = $('#status');
  s.textContent = 'Sending…';
  try {
    const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
    if (!r.ok) throw 0;
    track('inquiry_form_submit', { inquiry_role: new FormData(f).get('role') });
    f.reset();
    s.textContent = 'Enquiry sent. We will be in touch shortly.';
  } catch (err) {
    s.textContent = 'Could not send via email. Please click "Send via WhatsApp Instead".';
  }
};
