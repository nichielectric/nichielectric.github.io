const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

window.dataLayer = window.dataLayer || [];
const track = (n, p = {}) => dataLayer.push({ event: n, ...p });

// Smooth momentum scroll (Lenis)
let lenis = null;
if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
}

// Ambient light temperature toggle (2700K Warm Gold / 4000K Architectural Cool)
const setK = k => {
  document.documentElement.dataset.k = k;
  $('#k').textContent = k + 'K';
  try { localStorage.setItem('k', k); } catch (e) {}
};
let savedK;
try { savedK = localStorage.getItem('k'); } catch (e) {}
setK(savedK || '2700');
$('#k').onclick = () => setK(document.documentElement.dataset.k === '2700' ? '4000' : '2700');

// Kinetic headline
const lines = [
  'Lighting designed to create atmosphere and delight.',
  'We shape environments designed to evoke emotion.',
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

// Continuous Scroll Loop: Moves Spotlights + Drifts Floating Scatter Images
const scatterItems = $$('.scatter-item');
function animateScroll(time) {
  if (lenis && time) lenis.raf(time);

  const docH = document.documentElement.scrollHeight - window.innerHeight;
  const scrollP = docH > 0 ? Math.min(Math.max(window.scrollY / docH, 0), 1) : 0;
  document.documentElement.style.setProperty('--scroll-p', scrollP.toFixed(4));

  if (window.innerWidth > 900) {
    scatterItems.forEach(item => {
      const speed = parseFloat(item.dataset.speed || '0');
      const rect = item.getBoundingClientRect();
      const offsetFromCenter = rect.top + rect.height / 2 - window.innerHeight / 2;
      item.style.setProperty('--drift', (offsetFromCenter * speed).toFixed(1) + 'px');
    });
  }

  requestAnimationFrame(animateScroll);
}
requestAnimationFrame(animateScroll);

// Smooth anchor scrolling
$$('a[href^="#"]').forEach(a => {
  a.onclick = e => {
    const id = a.getAttribute('href');
    const target = $(id);
    if (!target) return;
    e.preventDefault();
    if (id === '#spaces') track('space_entered', { method: 'anchor_click' });
    if (lenis) lenis.scrollTo(target);
    else target.scrollIntoView({ behavior: 'smooth' });
  };
});

// Project & Product Lightbox Drawer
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

// Analytics & Form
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
