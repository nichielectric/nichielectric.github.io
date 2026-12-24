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
const headline = 'Lighting designed to create an atmosphere of quiet luxury';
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

// Click a bubble to open its photo full size in a lightbox
(function () {
  const orbs = document.querySelectorAll('.seq-orb');
  if (!orbs.length) return;
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Full size photo');
  box.innerHTML = '<button class="lb-x" type="button" aria-label="Close">&times;</button><img alt="">';
  document.body.appendChild(box);
  const big = box.querySelector('img');
  const closeBox = () => { box.classList.remove('open'); document.body.style.overflow = ''; };
  const openBox = (img) => {
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    box.querySelector('.lb-x').focus();
  };
  orbs.forEach(orb => {
    const img = orb.querySelector('img');
    if (!img) return;
    orb.tabIndex = 0;
    orb.setAttribute('role', 'button');
    orb.setAttribute('aria-label', 'Open full size: ' + img.alt);
    orb.addEventListener('click', () => openBox(img));
    orb.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBox(img); }
    });
  });
  box.addEventListener('click', e => {
    if (e.target === box || e.target.classList.contains('lb-x')) closeBox();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBox(); });
})();
