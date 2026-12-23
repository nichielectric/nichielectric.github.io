const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Analytics
window.dataLayer = window.dataLayer || [];
const track = (n, p = {}) => dataLayer.push({ event: n, ...p });

// 2700K / 4000K toggle
const setK = k => {
  document.documentElement.dataset.k = k;
  $('#k').textContent = k + 'K';
  try { localStorage.setItem('k', k); } catch (e) {}
};
let savedK;
try { savedK = localStorage.getItem('k'); } catch (e) {}
setK(savedK || '2700');
$('#k').onclick = () => setK(document.documentElement.dataset.k === '2700' ? '4000' : '2700');

// Typewriter headline: types letter by letter once, then stops
const headline = 'Lighting designed to create atmosphere and delight.';
const heroTitle = $('.hero-title');
const typeEl = $('#type');
if (reduce) {
  typeEl.textContent = headline;
  heroTitle.classList.add('typed-done');
} else {
  typeEl.textContent = '';
  let n = 0;
  (function typeOnce() {
    n++;
    typeEl.textContent = headline.slice(0, n);
    if (n < headline.length) setTimeout(typeOnce, 45);
    else heroTitle.classList.add('typed-done');
  })();
}

// Smooth scrolling (Lenis) + scroll animations (GSAP / ScrollTrigger)
// If the CDN scripts fail to load, the page still works with normal scrolling.
const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
let lenis = null;

if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

if (hasGSAP && typeof Lenis !== 'undefined' && !reduce) {
  lenis = new Lenis({ duration: 1.25, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id.length > 1 ? document.querySelector(id) : null;
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -56 });
  }));
}

const bubbles = $$('.bubble');

if (hasGSAP && !reduce) {
  // Warm spotlight drifts as you scroll the page
  gsap.to('.ambient-spot', {
    x: '16vw',
    y: '40vh',
    ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  // Hero stage: pinned while the bubbles pop in one by one with an elastic scrub
  const stageTl = gsap.timeline({
    scrollTrigger: { trigger: '#top', start: 'top top', end: '+=200%', pin: true, scrub: 0.8 }
  });
  bubbles.forEach((b, i) => {
    stageTl.fromTo(b,
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 1, ease: 'back.out(1.8)' },
      i * 0.9
    );
  });

  // Scrubbed marquee dividers, sliding in opposite directions
  $$('.marquee-track').forEach((m, i) => {
    const from = i % 2 ? { xPercent: -50 } : { xPercent: 0 };
    const to = i % 2 ? { xPercent: 0 } : { xPercent: -50 };
    gsap.fromTo(m, from, {
      ...to,
      ease: 'none',
      scrollTrigger: { trigger: m.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Editorial reveals
  gsap.utils.toArray('.roman-item, .prod-row').forEach(el => {
    gsap.from(el, {
      opacity: 0,
      y: 40,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });
}

// Magnetic hover on each bubble
bubbles.forEach(b => {
  const orb = b.querySelector('.orb');
  if (!hasGSAP || reduce) return;
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    gsap.to(orb, { x: dx * 14, y: dy * 14, duration: 0.4, ease: 'power3.out' });
  });
  b.addEventListener('pointerleave', () => {
    gsap.to(orb, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
  });
});

// Project data for the gallery
const P = {
  asiam: {
    name: 'As I Am',
    loc: 'Bukit Bintang',
    desc: 'Intimate dining, with light drawn to the table and textured surfaces.',
    cct: '2700K–3000K',
    cri: '95+',
    fixtures: 'Sculptural pendants, LED strips, backlit stone counter',
    imgs: ['red-dining-room', 'glow-shelf-detail', 'black-marble-room-1', 'black-marble-room-2', 'open-kitchen-counter']
  },
  kapten: {
    name: 'Kapten Batik',
    loc: 'Merdeka 118',
    desc: 'Retail display where the backlit shelving and batik pattern lead the eye.',
    cct: '3000K',
    cri: '95+',
    fixtures: 'Backlit panels and shelving, linear LED ceiling strips',
    imgs: ['kapten-batik-reception', 'kapten-batik-shelving-1', 'kapten-batik-shelving-2', 'kapten-batik-ceiling', 'kapten-batik-display-cabinet']
  },
  steka: {
    name: 'Steka Grill House',
    loc: 'Mont Kiara',
    desc: 'Warm dining atmosphere around timber and wine display.',
    cct: '2700K',
    cri: '95+',
    fixtures: 'Backlit wine wall, wall sconces',
    imgs: ['wine-wall', 'booth-seating']
  }
};

// Full-screen project gallery: photos pop in as circular bubbles while you scroll
const gal = $('#gallery');
const galTrack = $('#g-track');
let galTriggers = [];

function openGallery(key) {
  const p = P[key];
  $('#g-title').textContent = p.name;
  $('#g-desc').textContent = p.loc + ' · ' + p.desc;
  $('#g-specs').innerHTML =
    `<div><span>Colour Temp</span><strong>${p.cct}</strong></div>` +
    `<div><span>CRI</span><strong>${p.cri}</strong></div>` +
    `<div><span>Fixtures</span><strong>${p.fixtures}</strong></div>`;

  galTrack.innerHTML = p.imgs.map((img, i) =>
    `<figure class="g-item ${i % 2 ? 'right' : 'left'}">
       <div class="g-orb"><img src="images/${img}.jpg" alt="${p.name}: ${img.replace(/-/g, ' ')}" loading="lazy"></div>
     </figure>`
  ).join('');

  gal.showModal();
  gal.scrollTop = 0;
  if (lenis) lenis.stop();

  if (hasGSAP && !reduce) {
    $$('.g-item').forEach(item => {
      const tween = gsap.from(item.querySelector('.g-orb'), {
        scale: 0.4,
        opacity: 0,
        duration: 1,
        ease: 'back.out(1.5)',
        scrollTrigger: { trigger: item, scroller: gal, start: 'top 90%', end: 'top 45%', scrub: 0.6 }
      });
      galTriggers.push(tween.scrollTrigger);
    });
    // Images load lazily, so recalculate positions as each one arrives
    $$('#g-track img').forEach(img => img.addEventListener('load', () => ScrollTrigger.refresh()));
  }
}

function cleanupGallery() {
  galTriggers.forEach(t => t.kill());
  galTriggers = [];
  if (lenis) lenis.start();
}

gal.addEventListener('close', cleanupGallery);
$('#gx').onclick = () => gal.close();

bubbles.forEach(b => b.addEventListener('click', () => openGallery(b.dataset.p)));

// Product specification modal
const specModal = $('#d');
const specBody = $('#body');

$$('.prod-row').forEach(row => {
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
    specBody.innerHTML = `<p class="eyebrow">Architectural Fixture</p><h2>${n}</h2>${specs}
      <a class="btn solid" target="_blank" rel="noopener" href="https://wa.me/60162069971?text=${encodeURIComponent("Hi Nichi Electric, I'd like to enquire about " + n + '.')}">Enquire on WhatsApp</a>`;
    specModal.showModal();
    if (lenis) lenis.stop();
    track('product_viewed', { product: n });
  };
});

specModal.addEventListener('close', () => { if (lenis) lenis.start(); });
$('#x').onclick = () => specModal.close();

// Analytics for links
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.matches('.cat')) track('catalogue_request');
  else if (a.id === 'map') track('showroom_directions_click');
  else if (/wa\.me|^tel:/.test(a.getAttribute('href') || '')) {
    track('whatsapp_click', { link: a.href.startsWith('tel') ? 'phone' : 'whatsapp' });
  }
});

// Enquiry form: Formspree first, WhatsApp as the fallback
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
