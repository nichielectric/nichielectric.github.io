const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

window.dataLayer = window.dataLayer || [];
const track = (n, p = {}) => dataLayer.push({ event: n, ...p });

// Smooth momentum scroll (Vensa One feel)
if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// Hero subtle zoom settle
requestAnimationFrame(() => $('.hero')?.classList.add('is-ready'));

// Ambient light temperature toggle (2700K Warm / 4000K Neutral)
const setK = k => {
  document.documentElement.dataset.k = k;
  $('#k').textContent = k + 'K';
  try { localStorage.setItem('k', k); } catch (e) {}
};
let savedK;
try { savedK = localStorage.getItem('k'); } catch (e) {}
setK(savedK || '2700');
$('#k').onclick = () => setK(document.documentElement.dataset.k === '2700' ? '4000' : '2700');

// Chetwoods-adapted kinetic headline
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

// Pinned Scroll Showcase (01 / 03 Spaces)
const trackEl = $('.spaces-track');
const copies = $$('.space-copy');
const frames = $$('.visual-frame');
const dots = $$('.dot');
let activeStep = 0;

function setStep(idx) {
  if (idx === activeStep) return;
  activeStep = idx;
  $('#sp-idx').textContent = String(idx + 1).padStart(2, '0');
  copies.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  frames.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  dots.forEach((el, i) => el.classList.toggle('is-active', i === idx));
}

function onScrollSpaces() {
  if (!trackEl || window.innerWidth <= 900) return;
  const rect = trackEl.getBoundingClientRect();
  const scrollable = trackEl.offsetHeight - window.innerHeight;
  if (scrollable <= 0) return;
  const progress = Math.min(Math.max(-rect.top / scrollable, 0), 0.999);
  setStep(Math.floor(progress * 3));
}
window.addEventListener('scroll', onScrollSpaces, { passive: true });

dots.forEach(dot => {
  dot.onclick = () => {
    const idx = Number(dot.dataset.jump);
    const scrollable = trackEl.offsetHeight - window.innerHeight;
    const targetY = trackEl.offsetTop + (idx / 3) * scrollable + 10;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };
});

// Enter the Space button
let entered = false;
$('#enter').onclick = () => {
  if (!entered) { entered = true; track('space_entered', { method: 'hero_cta' }); }
  $('#spaces').scrollIntoView({ behavior: 'smooth' });
};

// Project & Product Lightbox Drawer
// TODO: confirm every atmosphere, CCT, CRI and fixture note against real project records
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

// Product specification drawer
$$('.index-row').forEach(row => {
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

// Analytics event tracking
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.matches('.cat')) track('catalogue_request');
  else if (a.id === 'map') track('showroom_directions_click');
  else if (/wa\.me|^tel:/.test(a.getAttribute('href') || '')) {
    track('whatsapp_click', { link: a.href.startsWith('tel') ? 'phone' : 'whatsapp' });
  }
});

// Formspree + WhatsApp submission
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
