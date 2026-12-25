const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null; // set by initMotion when smooth scrolling starts

// Analytics
window.dataLayer = window.dataLayer || [];
const track = (n, p = {}) => dataLayer.push({ event: n, ...p });

// ---- Colour temperature guide (values from the light temperature chart) ----
const TEMPS = ['2700', '3000', '3500', '4000', '5000', '6500'];
const pill = $('#k');
const panel = $('#temp-panel');
const guide = $('#temp-guide');

const setK = k => {
  document.documentElement.dataset.k = k;
  pill.textContent = k + 'K';
  $$('.temp-opt').forEach(o => o.classList.toggle('on', o.dataset.k === k));
  // Swap the tavern photo to the matching light colour
  $$('.tv-stack img').forEach(i => i.classList.toggle('on', i.dataset.k === k));
  try { localStorage.setItem('k', k); } catch (e) {}
};
let savedK;
try { savedK = localStorage.getItem('k'); } catch (e) {}
setK(TEMPS.includes(savedK) ? savedK : '2700');

// First-visit arrow hides once the guide has been opened
let guideSeen = false;
try { guideSeen = localStorage.getItem('tempGuideSeen') === '1'; } catch (e) {}
if (guideSeen) guide.classList.add('hide');
const markGuideSeen = () => {
  guide.classList.add('hide');
  try { localStorage.setItem('tempGuideSeen', '1'); } catch (e) {}
};

pill.onclick = e => {
  e.stopPropagation();
  const open = panel.classList.toggle('open');
  pill.setAttribute('aria-expanded', String(open));
  markGuideSeen();
};
$$('.temp-opt').forEach(o => o.onclick = () => {
  setK(o.dataset.k);
  panel.classList.remove('open');
  pill.setAttribute('aria-expanded', 'false');
  markGuideSeen();
});
document.addEventListener('click', e => {
  if (!panel.contains(e.target) && e.target !== pill) panel.classList.remove('open');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { panel.classList.remove('open'); pill.setAttribute('aria-expanded', 'false'); }
});

// ---- Typewriter headline: types once, with a short pause at each space ----
const HEADLINE_EN = 'Lighting designed to create an atmosphere of quiet luxury';
let headline = HEADLINE_EN;
const heroTitle = $('.hero-title');
const typeEl = $('#type');
if (reduce) {
  typeEl.textContent = headline;
  heroTitle.classList.add('typed-done');
} else {
  typeEl.textContent = '';
  let n = 0;
  const typeOnce = () => {
    n++;
    typeEl.textContent = headline.slice(0, n);
    // A short pause after each finished word, then quick letters
    if (n < headline.length) setTimeout(typeOnce, headline[n - 1] === ' ' ? 260 : 60);
    else heroTitle.classList.add('typed-done');
  };
  let started = false;
  // Typing starts when the headline scrolls into view (see initTavern)
  window.startType = () => { if (!started) { started = true; typeOnce(); } };
  // Start on the first real scroll down the page
  const kick = () => {
    if (window.scrollY > 40) {
      window.startType();
      removeEventListener('scroll', kick);
    }
  };
  addEventListener('scroll', kick, { passive: true });
}

// ---- Randomised bubble placement: scattered across the page, not strictly left/right ----
// Bubbles cycle through left, middle and right bands so the page never has one empty side
$$('.seq-item').forEach((item, i) => {
  const band = [0, 30, 58][i % 3];
  item.style.marginLeft = (band + Math.random() * 12).toFixed(1) + '%';
  item.style.marginTop = (1 + Math.random() * 4).toFixed(1) + 'vh';
  item.style.marginBottom = (2 + Math.random() * 5).toFixed(1) + 'vh';
});

// ---- Smooth glide to a section (Lenis if it loaded, otherwise a built-in glide) ----
const easeOutQuart = t => 1 - Math.pow(1 - t, 4);

function glideTo(target) {
  const start = window.scrollY;
  const end = target.getBoundingClientRect().top + window.scrollY - 56;
  const dur = 1800;
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    window.scrollTo(0, start + (end - start) * easeOutQuart(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  const target = id.length > 1 ? document.querySelector(id) : null;
  if (!target) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { offset: -56, duration: 2.2, easing: easeOutQuart });
  else glideTo(target);
}));

// ---- Highlight the top-bar link for the section on screen (desktop and mobile) ----
{
  const links = $$('.side a[href^="#"]');
  const sectionFor = href => document.querySelector(href === '#top' ? '#tavern' : href);
  const pairs = links.map(l => ({ link: l, el: sectionFor(l.getAttribute('href')) })).filter(p => p.el);
  const setOn = link => links.forEach(l => l.classList.toggle('on', l === link));
  if ('IntersectionObserver' in window && pairs.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const hit = pairs.find(p => p.el === e.target);
          if (hit) setOn(hit.link);
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    pairs.forEach(p => io.observe(p.el));
  }
}

// ---- Product specification modal ----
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

// ---- Analytics for links ----
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.matches('.cat')) track('catalogue_request');
  else if (a.id === 'map') track('showroom_directions_click');
  else if (/wa\.me|^tel:/.test(a.getAttribute('href') || '')) {
    track('whatsapp_click', { link: a.href.startsWith('tel') ? 'phone' : 'whatsapp' });
  }
});

// ---- Enquiry forms: Formspree, with WhatsApp as a fallback on the contact form ----
const wireForm = form => {
  form.onsubmit = async e => {
    e.preventDefault();
    const s = form.querySelector('[role="status"]');
    s.textContent = 'Sending…';
    try {
      const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      track('inquiry_form_submit', { form: form.id });
      form.reset();
      s.textContent = 'Enquiry sent. We will be in touch shortly.';
    } catch (err) {
      s.textContent = 'Could not send via email. Please use WhatsApp instead.';
    }
  };
};
wireForm($('#f'));
wireForm($('#custom-form'));

const openWA = m => window.open('https://wa.me/60162069971?text=' + encodeURIComponent(m), '_blank', 'noopener');
$('#via').onclick = () => {
  const f = $('#f');
  if (!f.reportValidity()) return;
  const d = Object.fromEntries(new FormData(f));
  track('whatsapp_click', { link: 'form', inquiry_role: d.role });
  openWA(`Hi Nichi Electric, I'm ${d.name} (${d.role}).\n${d.message}\nEmail: ${d.email}\nPhone: ${d.phone || '-'}`);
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
  initTavern();
}

function initMotion() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduce) {
    $('#tavern').classList.add('static');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Heavier, draggy scroll (low lerp = the page catches up slowly, like Kim Gordon's site)
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.06, wheelMultiplier: 0.8, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Warm spotlight drifts as you scroll the page
  gsap.to('.ambient-spot', {
    x: '16vw',
    y: '40vh',
    ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  // Bubbles pop in one after another as you scroll, with an elastic scrub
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

  // Background light turns and drifts as you scroll the spaces
  gsap.to('.bg-orbit', {
    rotation: 140,
    y: '45vh',
    scale: 1.25,
    ease: 'none',
    scrollTrigger: { trigger: '#spaces', start: 'top bottom', end: 'bottom top', scrub: 1 }
  });

  // Story box wipes open from the bottom, like a card lifting into place
  gsap.utils.toArray('.story-box').forEach(el => {
    gsap.fromTo(el,
      { clipPath: 'inset(100% 0% 0% 0%)', y: 60, scale: 0.97 },
      {
        clipPath: 'inset(0% 0% 0% 0%)', y: 0, scale: 1,
        duration: 1.4, ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      }
    );
  });

  // Story text and pull quotes rise into view as you scroll
  gsap.utils.toArray('.story-block:not(.story-box), .roman-item, .prod-row, .custom-layout > div').forEach(el => {
    gsap.from(el, {
      opacity: 0,
      y: 50,
      duration: 1.2,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  // Map starts zoomed in and pulls back to street level as it comes into view
  gsap.fromTo('.map',
    { scale: 1.4 },
    { scale: 1, duration: 2.4, ease: 'power3.out', scrollTrigger: { trigger: '.map-wrap', start: 'top 85%', once: true } }
  );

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
}

// Tavern opening: the photo opens up as you scroll, then the headline types in
function initTavern() {
  if (reduce || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    if (reduce && window.startType) window.startType();
    return;
  }
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '#tavern', start: 'top top', end: 'bottom bottom', scrub: 1 }
  });
  const vid = $('.tv-photo');
  if (vid && vid.tagName === 'VIDEO') {
    vid.pause();
    // The scroll sets a target frame; each animation frame eases the video toward it.
    // Seeking only when the browser is free keeps the motion smooth instead of stuttering.
    let target = 0, shown = 0;
    ScrollTrigger.create({
      trigger: '#tavern',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: self => { target = self.progress; }
    });
    gsap.ticker.add(() => {
      if (!vid.duration) return;
      shown += (target - shown) * 0.1;
      const t = shown * vid.duration;
      if (!vid.seeking && Math.abs(vid.currentTime - t) > 0.02) vid.currentTime = t;
    });
  }
  // Camera moves forward into the room toward the bar as the lights come on
  tl.fromTo('.tv-photo', { scale: 1 }, { scale: 1.25, ease: 'none', duration: 3 }, 0)
    .to('.tv-dark', { opacity: 0, ease: 'none', duration: 2.4 }, 0.2)
    .to('.tv-cue', { opacity: 0, duration: 0.6 }, 0.4)
    .to('.tv-photo', { yPercent: -10, ease: 'none', duration: 2 }, 3);

  // Headline fades in as the room opens, and out as the room ends
  gsap.to('.tv-title', {
    opacity: 0, y: -40, ease: 'none',
    scrollTrigger: { trigger: '#tavern', start: 'bottom 60%', end: 'bottom 30%', scrub: true }
  });
}

// Embers: a few dozen warm specks drifting upward, colour read from the temperature theme
function startEmbers() {
  const cv = $('#embers');
  if (!cv || reduce) return;
  const ctx = cv.getContext('2d');
  let w, h, dpr;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener('resize', size);
  const count = Math.min(60, Math.round(w * h / 26000));
  const make = (y) => ({
    x: Math.random() * w,
    y: y ?? h + Math.random() * 40,
    r: 0.6 + Math.random() * 1.8,
    vy: 0.12 + Math.random() * 0.35,
    vx: (Math.random() - 0.5) * 0.15,
    p: Math.random() * Math.PI * 2,
    a: 0.25 + Math.random() * 0.5
  });
  const dots = Array.from({ length: count }, () => make(Math.random() * h));
  const frame = () => {
    const col = getComputedStyle(document.documentElement).getPropertyValue('--a').trim() || '#d4a359';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = col;
    for (const d of dots) {
      d.p += 0.01;
      d.y -= d.vy;
      d.x += d.vx + Math.sin(d.p) * 0.12;
      if (d.y < -10) Object.assign(d, make());
      ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(d.p * 2));
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

startEmbers();
boot();

// Click a bubble to open its photo full size, or a map when there is no photo yet
(function () {
  const orbs = document.querySelectorAll('.seq-orb');
  if (!orbs.length) return;
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Full size view');
  box.innerHTML = '<button class="lb-x" type="button" aria-label="Close">&times;</button><img alt=""><iframe class="lb-map" hidden loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>';
  document.body.appendChild(box);
  const big = box.querySelector('img');
  const map = box.querySelector('.lb-map');
  const show = () => { box.classList.add('open'); document.body.style.overflow = 'hidden'; box.querySelector('.lb-x').focus(); };
  const closeBox = () => { box.classList.remove('open'); map.removeAttribute('src'); document.body.style.overflow = ''; };
  const openPhoto = (img) => {
    map.hidden = true; big.hidden = false;
    big.src = img.currentSrc || img.src; big.alt = img.alt;
    show();
  };
  const openMap = (orb) => {
    const [lat, lng] = orb.dataset.map.split(',');
    big.hidden = true; map.hidden = false;
    map.title = orb.getAttribute('aria-label') || 'Map';
    map.src = 'https://www.google.com/maps?q=' + lat + ',' + lng + '&z=17&output=embed';
    show();
  };
  orbs.forEach(orb => {
    const img = orb.querySelector('img');
    if (!img && !orb.dataset.map) return;
    orb.tabIndex = 0;
    orb.setAttribute('role', 'button');
    if (img) orb.setAttribute('aria-label', 'Open full size: ' + img.alt);
    const open = () => (img ? openPhoto(img) : openMap(orb));
    orb.addEventListener('click', open);
    orb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lb-x')) closeBox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBox(); });
})();

// ---- Language: English, Bahasa Malaysia and Chinese ----
const I18N = {
 "ms": {
  "Our sites": "Laman sesama",
  "Choose light colour temperature": "Pilih suhu warna cahaya",
  "Sections": "Bahagian",
  "Home": "Laman Utama",
  "About": "Tentang Kami",
  "Contact": "Hubungi",
  "Choose your light colour temperature": "Pilih suhu warna cahaya anda",
  "Light colour temperature": "Suhu warna cahaya",
  "Lower numbers feel warmer and cosier. Higher numbers feel cooler and crisper.": "Nombor yang rendah terasa lebih hangat dan selesa. Nombor yang tinggi terasa lebih sejuk dan tajam.",
  "2700K Warm White": "2700K Putih Hangat",
  "Bedroom": "Bilik tidur",
  "3000K Soft White": "3000K Putih Lembut",
  "Living room": "Ruang tamu",
  "3500K Warm Neutral": "3500K Neutral Hangat",
  "Dining room": "Ruang makan",
  "4000K Neutral White": "4000K Putih Neutral",
  "Kitchen": "Dapur",
  "5000K Daylight": "5000K Cahaya Siang",
  "Home office": "Pejabat rumah",
  "6500K Cool Daylight": "6500K Cahaya Siang Sejuk",
  "Garage": "Garaj",
  "A dark restaurant, opening as you scroll": "Sebuah restoran gelap, dibuka semasa anda skrol",
  "Scroll to open the room": "Skrol untuk membuka ruang",
  "Nichi Electric · Kuala Lumpur · Since 2012": "Nichi Electric · Kuala Lumpur · Sejak 2012",
  "ABOUT NICHI ELECTRIC · EST. 2012": "TENTANG NICHI ELECTRIC · DITUBUHKAN 2012",
  "After 20 years in the market, our approach is still simple: we want your renovation to run smoothly and your space to feel right once the lights come on. If a fixture isn’t the best fit for your ceiling height or the mood you want, we’ll tell you straight and help you find a better option.": "Selepas 20 tahun dalam pasaran, pendekatan kami kekal mudah: kami mahu pengubahsuaian anda berjalan lancar dan ruang anda terasa sesuai apabila lampu dihidupkan. Jika sesebuah lampu tidak sesuai dengan ketinggian siling atau suasana yang anda mahukan, kami akan memberitahu anda dengan jujur dan membantu anda mencari pilihan yang lebih baik.",
  "Lighting designed to create an atmosphere of quiet luxury": "Pencahayaan direka untuk mencipta suasana kemewahan yang tenang",
  "Scroll down to pop open each illuminated space ↓": "Skrol ke bawah untuk membuka setiap ruang yang bercahaya ↓",
  "Our clients": "Pelanggan kami",
  "These are some of the businesses we have lit. Tap any photo to see it larger.": "Inilah antara perniagaan yang telah kami terangi. Ketik mana-mana foto untuk melihatnya lebih besar.",
  "Yo-Chi, The Exchange TRX: show on map": "Yo-Chi, The Exchange TRX: tunjuk di peta",
  "Photo coming soon": "Foto akan datang",
  "Tap to see on map": "Ketik untuk lihat di peta",
  "The Exchange TRX, Kuala Lumpur": "The Exchange TRX, Kuala Lumpur",
  "Bukit Bintang, Kuala Lumpur": "Bukit Bintang, Kuala Lumpur",
  "Merdeka 118, Kuala Lumpur": "Merdeka 118, Kuala Lumpur",
  "Mont Kiara, Kuala Lumpur": "Mont Kiara, Kuala Lumpur",
  "Our Story": "Cerita Kami",
  "Even the best interior looks flat if the lighting is wrong.": "Walaupun ruang yang terbaik akan kelihatan hambar jika pencahayaannya salah.",
  "Lighting we genuinely stand behind.": "Pencahayaan yang benar-benar kami yakini.",
  "Alongside our sister company, EBS Home Concept, we deliver lighting schemes and switches that we genuinely stand behind.": "Bersama syarikat adik kami, EBS Home Concept, kami menyediakan skim pencahayaan dan suis yang benar-benar kami yakini.",
  "For designers and contractors: IES photometric files, lux planning, DALI/Triac testing, on-site mockups, and trade pricing.": "Untuk pereka dan kontraktor: fail fotometrik IES, perancangan lux, ujian DALI/Triac, model contoh di tapak, dan harga perdagangan.",
  "Request Trade Spec Pack →": "Minta Pek Spesifikasi Perdagangan →",
  "Consultancy — Illumination — Atmosphere — Craft — Consultancy — Illumination — Atmosphere — Craft —": "Perundingan — Pencahayaan — Suasana — Kraf — Perundingan — Pencahayaan — Suasana — Kraf —",
  "Services": "Perkhidmatan",
  "Design beyond aesthetics": "Reka bentuk melangkaui estetika",
  "Lighting Design": "Reka Bentuk Pencahayaan",
  "Beam angles, lux calculations, and warm-to-neutral layering tailored to ceiling heights and textures.": "Sudut alur cahaya, pengiraan lux, dan lapisan pencahayaan hangat hingga neutral yang disesuaikan dengan ketinggian siling dan tekstur.",
  "Architectural Supply": "Bekalan Seni Bina",
  "Curated high-CRI luminaires verified for DALI, 0-10V, and Triac dimming before site delivery.": "Lampu berindeks warna tinggi yang dipilih dan disahkan untuk pelarasan DALI, 0-10V dan Triac sebelum penghantaran ke tapak.",
  "Switches & Controls": "Suis & Kawalan",
  "Architectural switches and electrical accessories via our sister company, EBS Home Concept.": "Suis seni bina dan aksesori elektrik melalui syarikat adik kami, EBS Home Concept.",
  "Architectural Range": "Julat Seni Bina",
  "Fixtures & Controls": "Lampu & Kawalan",
  "Request Full Catalogue (PDF)": "Minta Katalog Penuh (PDF)",
  "Downlights": "Lampu Downlight",
  "Best seller · Recessed, gimbal & trimless, 15°–60°": "Paling laris · Terbenam, gimbal & tanpa bingkai, 15°–60°",
  "Pendant Lights": "Lampu Gantung",
  "Sculptural globes and linear drops": "Glob berbentuk arca dan jatuhan linear",
  "Wall Lights": "Lampu Dinding",
  "Up-down sconces and wall washers, IP54/IP65": "Sconce atas-bawah dan lampu basuh dinding, IP54/IP65",
  "Ceiling & Surface": "Siling & Permukaan",
  "Flush and semi-flush minimal profiles": "Profil minimalis terbenam dan separa terbenam",
  "Linear & Bar Lights": "Lampu Linear & Bar",
  "Architectural extrusions and grazing bars": "Ekstrusi seni bina dan bar cahaya sisi",
  "Track & Magnetic Systems": "Sistem Landasan & Magnet",
  "Modular low-voltage architectural tracks": "Landasan seni bina voltan rendah modular",
  "Spotlights": "Lampu Sorot",
  "High-CRI accent and gallery fixtures": "Lampu aksen dan galeri berindeks warna tinggi",
  "Bollard & Pathway": "Bolad & Laluan",
  "Outdoor landscape, IP65": "Landskap luar, IP65",
  "Outdoor & Landscape": "Luar & Landskap",
  "In-ground uplights and facade floodlights, IP65": "Lampu tanam dan lampu sorot fasad, IP65",
  "Switches & Accessories": "Suis & Aksesori",
  "Architectural switches via sister company EBS Home Concept": "Suis seni bina melalui syarikat adik EBS Home Concept",
  "Custom Made": "Dibuat Mengikut Pesanan",
  "Tell us about your space": "Ceritakan tentang ruang anda",
  "Discuss on WhatsApp": "Bincang di WhatsApp",
  "Name": "Nama",
  "Your name": "Nama anda",
  "Email": "E-mel",
  "Phone": "Telefon",
  "What do you need?": "Apa yang anda perlukan?",
  "Custom fixture": "Lampu tersuai",
  "Custom luminaire or shade": "Lampu atau lampu shed tersuai",
  "Backlit panel or feature": "Panel atau elemen berlampu belakang",
  "Something else": "Lain-lain",
  "Colour temperature": "Suhu warna",
  "Describe your idea": "Huraikan idea anda",
  "Size, where it goes, the look you want...": "Saiz, lokasi pemasangan, rupa yang diingini...",
  "Send Custom Enquiry": "Hantar Pertanyaan Tersuai",
  "Let's Get Started": "Mari Mulakan",
  "Visit our showroom": "Lawati bilik pameran kami",
  "Share your floor plan, architectural drawings, or project timeline with our Sri Hartamas consultancy team.": "Kongsikan pelan lantai, lukisan seni bina, atau jadual projek anda dengan pasukan perunding Sri Hartamas kami.",
  "Nichi Electric showroom location map": "Peta lokasi bilik pameran Nichi Electric",
  "Book a Lighting Demo": "Tempah Demonstrasi Pencahayaan",
  "Get Directions": "Dapatkan Arah",
  "Inquiry Role": "Peranan",
  "Homeowner": "Pemilik rumah",
  "Interior Designer / Architect": "Pereka Dalaman / Arkitek",
  "M&E Contractor": "Kontraktor M&E",
  "Commercial / F&B Owner": "Pemilik Komersial / F&B",
  "Message": "Mesej",
  "Tell us about your space...": "Ceritakan tentang ruang anda...",
  "Send Enquiry": "Hantar Pertanyaan",
  "Send via WhatsApp Instead": "Hantar melalui WhatsApp",
  "Sitemap": "Peta laman",
  "Spaces": "Ruang",
  "Products": "Produk",
  "Follow": "Ikuti",
  "EBS Home Concept Instagram (": "Instagram EBS Home Concept (",
  "Coming soon": "Akan datang",
  "Showroom": "Bilik pameran",
  "WhatsApp us": "WhatsApp kami",
  "Close ×": "Tutup ×",
  "Nichi Electric started with our founder, Yap Mang Ling. Born into a working-class family in Rawang, Selangor, she began working from a young age as the eldest child to help care for and support her younger siblings.": "Nichi Electric bermula bersama pengasas kami, Yap Mang Ling. Dilahirkan dalam keluarga kelas pekerja di Rawang, Selangor, dia mula bekerja sejak usia muda sebagai anak sulung untuk membantu menyara dan menyokong adik-adiknya.",
  "Through sheer perseverance, she earned the opportunity to study abroad alongside her younger brother, experiencing different architectural environments that sharpened her eye for detail. In 2007, she founded EBS Home Concept, supplying T&J Electric architectural switches to projects across Kuala Lumpur. When the market slowed down a few years later, rather than pulling back, she seized the opportunity to step into something new.": "Dengan ketekunan yang luar biasa, dia berpeluang belajar di luar negara bersama adik lelakinya, dan menempuh pelbagai persekitaran seni bina yang mempertajam penglihatannya terhadap perincian. Pada 2007, dia mengasaskan EBS Home Concept, membekalkan suis seni bina T&J Electric kepada projek-projek di seluruh Kuala Lumpur. Apabila pasaran perlahan beberapa tahun kemudian, dia tidak berundur, sebaliknya merebut peluang untuk memasuki bidang baharu.",
  "Already deeply immersed in the world of architecture, she turned her focus to lighting, realizing that the true atmosphere of a room is shaped by lighting design and visual effects. With that insight, she founded Nichi Electric (M) Sdn. Bhd. in 2012 to bring the visions of interior designers and homeowners to reality, giving our sister studios nearly two decades in Kuala Lumpur’s architectural market.": "Sudah lama terlibat dalam dunia seni bina, dia mengalihkan tumpuannya kepada pencahayaan kerana menyedari bahawa suasana sebenar sesebuah bilik dibentuk oleh reka bentuk pencahayaan dan kesan visual. Dengan kefahaman itu, dia mengasaskan Nichi Electric (M) Sdn. Bhd. pada 2012 untuk merealisasikan visi pereka dalaman dan pemilik rumah, sekali gus memberikan studio-studio rakan kongsi kami hampir dua dekad pengalaman dalam pasaran seni bina Kuala Lumpur.",
  "Have a fixture in mind that doesn’t exist off the shelf? Describe it below, and our Sri Hartamas team will come back to you with options.": "Ada lampu dalam fikiran yang tiada di pasaran? Terangkan di bawah, dan pasukan kami di Sri Hartamas akan menghubungi anda dengan pilihan.",
  "Language": "Bahasa"
 },
 "zh": {
  "Our sites": "旗下网站",
  "Choose light colour temperature": "选择灯光色温",
  "Sections": "页面导航",
  "Home": "首页",
  "About": "关于我们",
  "Contact": "联系我们",
  "Choose your light colour temperature": "选择您的灯光色温",
  "Light colour temperature": "灯光色温",
  "Lower numbers feel warmer and cosier. Higher numbers feel cooler and crisper.": "数字越低，光线越暖、越温馨；数字越高，光线越冷、越清晰。",
  "2700K Warm White": "2700K 暖白",
  "Bedroom": "卧室",
  "3000K Soft White": "3000K 柔白",
  "Living room": "客厅",
  "3500K Warm Neutral": "3500K 暖中性",
  "Dining room": "餐厅",
  "4000K Neutral White": "4000K 中性白",
  "Kitchen": "厨房",
  "5000K Daylight": "5000K 日光",
  "Home office": "家庭办公室",
  "6500K Cool Daylight": "6500K 冷日光",
  "Garage": "车库",
  "A dark restaurant, opening as you scroll": "一家昏暗的餐厅，随滚动逐渐打开",
  "Scroll to open the room": "向下滚动，打开房间",
  "Nichi Electric · Kuala Lumpur · Since 2012": "Nichi Electric · 吉隆坡 · 2012年创立",
  "ABOUT NICHI ELECTRIC · EST. 2012": "关于 NICHI ELECTRIC · 2012年创立",
  "After 20 years in the market, our approach is still simple: we want your renovation to run smoothly and your space to feel right once the lights come on. If a fixture isn’t the best fit for your ceiling height or the mood you want, we’ll tell you straight and help you find a better option.": "从业20年来，我们的做法始终简单：让您的装修过程顺利，并确保灯光亮起后，您的空间感觉恰到好处。如果某款灯具不适合您的层高或想要的氛围，我们会坦白告诉您，并协助您找到更合适的选择。",
  "Lighting designed to create an atmosphere of quiet luxury": "以光营造静谧奢华氛围的灯光设计",
  "Scroll down to pop open each illuminated space ↓": "向下滚动，逐一展开每个灯光空间 ↓",
  "Our clients": "我们的客户",
  "These are some of the businesses we have lit. Tap any photo to see it larger.": "以下是我们曾为其打造灯光的部分客户。点击任意照片可放大查看。",
  "Yo-Chi, The Exchange TRX: show on map": "Yo-Chi，The Exchange TRX：在地图上查看",
  "Photo coming soon": "照片即将上线",
  "Tap to see on map": "点击在地图上查看",
  "The Exchange TRX, Kuala Lumpur": "The Exchange TRX，吉隆坡",
  "Bukit Bintang, Kuala Lumpur": "Bukit Bintang，吉隆坡",
  "Merdeka 118, Kuala Lumpur": "Merdeka 118，吉隆坡",
  "Mont Kiara, Kuala Lumpur": "Mont Kiara，吉隆坡",
  "Our Story": "我们的故事",
  "Even the best interior looks flat if the lighting is wrong.": "若灯光不对，再好的室内设计也会显得平淡。",
  "Lighting we genuinely stand behind.": "我们真正力挺的灯光。",
  "Alongside our sister company, EBS Home Concept, we deliver lighting schemes and switches that we genuinely stand behind.": "我们与姊妹公司 EBS Home Concept 携手，提供我们真正认可的灯光方案与开关产品。",
  "For designers and contractors: IES photometric files, lux planning, DALI/Triac testing, on-site mockups, and trade pricing.": "面向设计师与承包商：提供 IES 光度文件、照度规划、DALI/Triac 测试、现场样板及批发价格。",
  "Request Trade Spec Pack →": "索取行业规格资料包 →",
  "Consultancy — Illumination — Atmosphere — Craft — Consultancy — Illumination — Atmosphere — Craft —": "咨询 — 照明 — 氛围 — 工艺 — 咨询 — 照明 — 氛围 — 工艺 —",
  "Services": "服务",
  "Design beyond aesthetics": "超越美学的设计",
  "Lighting Design": "灯光设计",
  "Beam angles, lux calculations, and warm-to-neutral layering tailored to ceiling heights and textures.": "根据层高与材质量身定制的光束角、照度计算及暖到中性的分层布光。",
  "Architectural Supply": "建筑照明供应",
  "Curated high-CRI luminaires verified for DALI, 0-10V, and Triac dimming before site delivery.": "精选高显色指数灯具，在送达现场前已验证 DALI、0-10V 与 Triac 调光兼容性。",
  "Switches & Controls": "开关与控制",
  "Architectural switches and electrical accessories via our sister company, EBS Home Concept.": "建筑风格开关与电气配件，由我们的姊妹公司 EBS Home Concept 提供。",
  "Architectural Range": "建筑产品系列",
  "Fixtures & Controls": "灯具与控制",
  "Request Full Catalogue (PDF)": "索取完整产品目录（PDF）",
  "Downlights": "筒灯",
  "Best seller · Recessed, gimbal & trimless, 15°–60°": "热销 · 嵌入式、万向式与无边框，15°–60°",
  "Pendant Lights": "吊灯",
  "Sculptural globes and linear drops": "雕塑感球形与线性吊灯",
  "Wall Lights": "壁灯",
  "Up-down sconces and wall washers, IP54/IP65": "上下投射壁灯与洗墙灯，IP54/IP65",
  "Ceiling & Surface": "吸顶与明装",
  "Flush and semi-flush minimal profiles": "简约的嵌入式与半嵌入式款式",
  "Linear & Bar Lights": "线形与灯条",
  "Architectural extrusions and grazing bars": "建筑型材与掠射灯条",
  "Track & Magnetic Systems": "轨道与磁吸系统",
  "Modular low-voltage architectural tracks": "模块化低压建筑轨道",
  "Spotlights": "射灯",
  "High-CRI accent and gallery fixtures": "高显色指数的重点照明与展陈灯具",
  "Bollard & Pathway": "庭院柱灯与步道灯",
  "Outdoor landscape, IP65": "户外景观，IP65",
  "Outdoor & Landscape": "户外与景观",
  "In-ground uplights and facade floodlights, IP65": "地埋上照灯与立面泛光灯，IP65",
  "Switches & Accessories": "开关与配件",
  "Architectural switches via sister company EBS Home Concept": "建筑开关，由姊妹公司 EBS Home Concept 提供",
  "Custom Made": "定制设计",
  "Tell us about your space": "告诉我们您的空间",
  "Discuss on WhatsApp": "通过 WhatsApp 洽谈",
  "Name": "姓名",
  "Your name": "您的姓名",
  "Email": "电邮",
  "Phone": "电话",
  "What do you need?": "您需要什么？",
  "Custom fixture": "定制灯具",
  "Custom luminaire or shade": "定制灯具或灯罩",
  "Backlit panel or feature": "背光面板或装饰灯带",
  "Something else": "其他",
  "Colour temperature": "色温",
  "Describe your idea": "描述您的想法",
  "Size, where it goes, the look you want...": "尺寸、安装位置、期望的效果……",
  "Send Custom Enquiry": "提交定制咨询",
  "Let's Get Started": "开始咨询",
  "Visit our showroom": "欢迎莅临展厅",
  "Share your floor plan, architectural drawings, or project timeline with our Sri Hartamas consultancy team.": "请与我们位于 Sri Hartamas 的顾问团队分享您的平面图、建筑图纸或项目时间表。",
  "Nichi Electric showroom location map": "Nichi Electric 展厅位置地图",
  "Book a Lighting Demo": "预约灯光演示",
  "Get Directions": "查看路线",
  "Inquiry Role": "您的身份",
  "Homeowner": "住宅业主",
  "Interior Designer / Architect": "室内设计师 / 建筑师",
  "M&E Contractor": "机电承包商",
  "Commercial / F&B Owner": "商业 / 餐饮业主",
  "Message": "留言",
  "Tell us about your space...": "请告诉我们您的空间……",
  "Send Enquiry": "提交咨询",
  "Send via WhatsApp Instead": "改用 WhatsApp 发送",
  "Sitemap": "网站导航",
  "Spaces": "案例",
  "Products": "产品",
  "Follow": "关注我们",
  "EBS Home Concept Instagram (": "EBS Home Concept Instagram（",
  "Coming soon": "即将推出",
  "Showroom": "展厅",
  "WhatsApp us": "WhatsApp 咨询",
  "Close ×": "关闭 ×",
  "Nichi Electric started with our founder, Yap Mang Ling. Born into a working-class family in Rawang, Selangor, she began working from a young age as the eldest child to help care for and support her younger siblings.": "Nichi Electric 始于我们的创办人 Yap Mang Ling。她出生于雪兰莪州冷岸（Rawang）的一个工薪家庭，作为家中长女，她从小就开始工作，帮忙照顾并支持年幼的弟妹。",
  "Through sheer perseverance, she earned the opportunity to study abroad alongside her younger brother, experiencing different architectural environments that sharpened her eye for detail. In 2007, she founded EBS Home Concept, supplying T&J Electric architectural switches to projects across Kuala Lumpur. When the market slowed down a few years later, rather than pulling back, she seized the opportunity to step into something new.": "凭借坚韧不拔的毅力，她得以与弟弟一同出国深造，并接触到各种不同的建筑环境，磨练出对细节的敏锐眼光。2007年，她创办了 EBS Home Concept，为吉隆坡各地的项目供应 T&J Electric 建筑开关。几年后市场放缓，她没有退缩，而是抓住机会，踏入全新的领域。",
  "Already deeply immersed in the world of architecture, she turned her focus to lighting, realizing that the true atmosphere of a room is shaped by lighting design and visual effects. With that insight, she founded Nichi Electric (M) Sdn. Bhd. in 2012 to bring the visions of interior designers and homeowners to reality, giving our sister studios nearly two decades in Kuala Lumpur’s architectural market.": "她早已深耕建筑领域，之后将重心转向灯光，因为她深知，一个空间真正的氛围是由照明设计与视觉效果塑造的。凭借这份认识，她于2012年创立了 Nichi Electric (M) Sdn. Bhd.，将室内设计师与屋主的构想化为现实，也让我们的姊妹工作室在吉隆坡建筑市场累积了近二十年的经验。",
  "Have a fixture in mind that doesn’t exist off the shelf? Describe it below, and our Sri Hartamas team will come back to you with options.": "心中有一款市面上找不到的灯具？请在下方描述，我们位于 Sri Hartamas 的团队会为您提供方案。",
  "Language": "语言"
 }
};
let currentLang = 'en';
const ORIG_TEXT = new WeakMap();
const ORIG_ATTR = new WeakMap();
const translate = (text, lang) => (I18N[lang] && I18N[lang][text] !== undefined ? I18N[lang][text] : text);

// Typed headline: change the text now if it has finished typing, otherwise the typewriter uses the new text
function setHeadline(text) {
  headline = text;
  if (heroTitle.classList.contains('typed-done')) typeEl.textContent = text;
}

function applyLang(lang) {
  currentLang = lang;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node => {
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, noscript, #type')) return;
    if (!ORIG_TEXT.has(node)) ORIG_TEXT.set(node, node.nodeValue);
    const orig = ORIG_TEXT.get(node);
    const key = orig.trim();
    if (!key) return;
    const i = orig.indexOf(key);
    node.nodeValue = orig.slice(0, i) + translate(key, lang) + orig.slice(i + key.length);
  });
  ['placeholder', 'aria-label'].forEach(attr => {
    document.querySelectorAll('[' + attr + ']').forEach(el => {
      if (!ORIG_ATTR.has(el)) ORIG_ATTR.set(el, {});
      const store = ORIG_ATTR.get(el);
      if (store[attr] === undefined) store[attr] = el.getAttribute(attr);
      el.setAttribute(attr, translate(store[attr], lang));
    });
  });
  setHeadline(translate(HEADLINE_EN, lang));
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  try { localStorage.setItem('lang', lang); } catch (e) {}
}

$$('.lang button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
let savedLang = 'en';
try { savedLang = localStorage.getItem('lang') || 'en'; } catch (e) {}
applyLang(['en', 'ms', 'zh'].includes(savedLang) ? savedLang : 'en');
