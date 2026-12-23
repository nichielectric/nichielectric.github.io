const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null; // set by initMotion when smooth scrolling starts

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

// Typewriter headline: types letter by letter once, then stops (does not need GSAP)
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

// Product specification modal (does not need GSAP)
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

// ---- Motion: Lenis smooth scroll + GSAP ScrollTrigger ----
// Scripts are loaded here, in order, from a backup CDN if the first one is blocked.
const loadScript = src => new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = resolve;
  s.onerror = reject;
  document.head.appendChild(s);
});
const tryLoad = async (...srcs) => {
  for (const src of srcs) {
    try { await loadScript(src); return true; } catch (e) {}
  }
  return false;
};

async function boot() {
  if (typeof gsap === 'undefined') {
    await tryLoad(
      'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js'
    );
  }
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger === 'undefined') {
    await tryLoad(
      'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js'
    );
  }
  if (typeof Lenis === 'undefined' && !reduce) {
    await tryLoad(
      'https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js',
      'https://unpkg.com/lenis@1.1.18/dist/lenis.min.js'
    );
  }
  initMotion();
}

function initMotion() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scrolling: Lenis driven by GSAP's ticker so both stay in sync
  if (typeof Lenis !== 'undefined') {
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

  // Warm spotlight drifts as you scroll the page
  gsap.to('.ambient-spot', {
    x: '16vw',
    y: '40vh',
    ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  // Bubbles start hidden and pop in one after another as you scroll, left then right
  $$('.seq-item').forEach(item => {
    gsap.fromTo(item.querySelector('.seq-orb'),
      { scale: 0.3, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        ease: 'back.out(1.6)',
        scrollTrigger: { trigger: item, start: 'top 92%', end: 'top 60%', scrub: 0.6 }
      }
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

boot();
