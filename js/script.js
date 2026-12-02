/* ==========================================================================
   EXANE ENERGY LIMITED — Site Script (Vanilla JavaScript)
   --------------------------------------------------------------------------
   1.  Config & helpers
   2.  Cookie consent (real cookie, consent-aware map)
   3.  Preloader
   4.  Header: scroll state, progress bar, back-to-top
   5.  Mobile navigation
   6.  Smooth scrolling & active section highlighting
   7.  Hero slider
   8.  Image loading & graceful fallbacks
   9.  Scroll reveal (IntersectionObserver)
   10. Counters
   11. Parallax
   12. "Read More" toggle
   13. Partnership CTA pointer glow
   14. Contact form (validation + delivery)
   15. Misc (footer year)
   ========================================================================== */

(function () {
  'use strict';

  /* 1. CONFIG & HELPERS ================================================== */

  /**
   * CONTACT FORM DELIVERY
   * FormSubmit delivers submissions from this static site to the configured
   * company inbox. If delivery fails, the form offers a direct email fallback.
   */
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/info@exaneenergylimited.com';
  const COMPANY_EMAIL = 'info@exaneenergylimited.com';
  const SLIDE_INTERVAL = 6000;

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  document.documentElement.classList.add('js');

  // Keep the home page address clean: /index.html and #home both become /.
  function cleanHomePath() {
    return location.pathname.replace(/index\.html$/, '') + location.search;
  }
  if (/index\.html$/.test(location.pathname) || location.hash === '#home') {
    const keepHash = location.hash && location.hash !== '#home' ? location.hash : '';
    history.replaceState(null, '', cleanHomePath() + keepHash);
  }

  /* 2. COOKIE CONSENT ==================================================== */
  const COOKIE_NAME = 'exane_cookie_consent';
  const COOKIE_DAYS = 365;
  let cookieChoice = null;

  function readCookie(name) {
    const prefix = `${encodeURIComponent(name)}=`;
    const part = document.cookie.split('; ').find((c) => c.startsWith(prefix));
    return part ? decodeURIComponent(part.slice(prefix.length)) : null;
  }

  function writeCookie(name, value) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    const expires = new Date(Date.now() + COOKIE_DAYS * 864e5).toUTCString();
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Expires=${expires}; Path=/; SameSite=Lax${secure}`;
  }

  // Local storage backs up the cookie for browsers or previews that drop it.
  function storeGet(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function storeSet(key, value) { try { localStorage.setItem(key, value); } catch (_) { /* storage blocked */ } }

  // The cookie holds 'accepted', 'rejected', or 'shown' (banner seen, no choice made).
  const savedChoice = readCookie(COOKIE_NAME) || storeGet(COOKIE_NAME);
  if (savedChoice === 'accepted' || savedChoice === 'rejected') cookieChoice = savedChoice;
  const bannerSeen = Boolean(savedChoice);

  const privacyHref = location.pathname.includes('/policies/') ? 'privacy.html' : 'policies/privacy.html';

  const banner = document.createElement('aside');
  banner.id = 'cookieConsent';
  banner.className = 'cookie-consent';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-modal', 'false');
  banner.setAttribute('aria-labelledby', 'cookieTitle');
  banner.setAttribute('aria-describedby', 'cookieDesc');
  banner.hidden = true;
  banner.innerHTML = `
    <span class="cookie-consent__mark" aria-hidden="true">✦</span>
    <div>
      <h2 id="cookieTitle">Your cookie preferences</h2>
      <p id="cookieDesc">We store one essential cookie to remember your choice. The interactive Google Map is only loaded if you allow optional cookies. <a href="${privacyHref}">Privacy Policy</a>.</p>
      <div class="cookie-consent__actions">
        <button type="button" class="cookie-consent__btn cookie-consent__btn--accept" data-cookie-choice="accepted">Accept all</button>
        <button type="button" class="cookie-consent__btn cookie-consent__btn--reject" data-cookie-choice="rejected">Essential only</button>
      </div>
    </div>`;
  document.body.appendChild(banner);

  let bannerCloseTimer;
  function openCookieBanner(focus = false) {
    clearTimeout(bannerCloseTimer);
    banner.hidden = false;
    document.body.classList.add('cookie-open');
    requestAnimationFrame(() => {
      banner.classList.add('is-open');
      if (focus) $('[data-cookie-choice="accepted"]', banner)?.focus();
    });
  }

  function closeCookieBanner() {
    banner.classList.remove('is-open');
    document.body.classList.remove('cookie-open');
    bannerCloseTimer = setTimeout(() => { banner.hidden = true; }, 350);
  }

  function maybeLoadMap() {
    if (!mapFrame || !mapVisible || cookieChoice !== 'accepted') return;
    if (mapFrame.getAttribute('src')) return;
    mapFrame.src = mapFrame.dataset.src;
  }

  function applyMapConsent() {
    if (!mapFrame) return;
    const map = mapFrame.closest('.contact__map');
    let notice = $('.contact__map__notice', map);

    if (cookieChoice === 'accepted') {
      if (notice) notice.remove();
      map.classList.remove('is-blocked');
      mapFrame.hidden = false;
      maybeLoadMap();
      return;
    }

    mapFrame.removeAttribute('src');
    mapFrame.hidden = true;
    map.classList.add('is-blocked');
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'contact__map__notice';
      notice.innerHTML = '<strong>Interactive map hidden</strong><span>The Google Map sets third-party cookies.</span>' +
        '<button type="button" class="contact__map__allow">Allow map cookies</button>';
      $('.contact__map__allow', notice).addEventListener('click', () => setCookieChoice('accepted'));
      map.appendChild(notice);
    }
  }

  function setCookieChoice(choice) {
    cookieChoice = choice;
    writeCookie(COOKIE_NAME, choice);
    storeSet(COOKIE_NAME, choice);
    applyMapConsent();
    closeCookieBanner();
  }

  banner.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cookie-choice]');
    if (btn) setCookieChoice(btn.dataset.cookieChoice);
  });

  $$('.cookie-settings').forEach((btn) => {
    btn.addEventListener('click', () => openCookieBanner(true));
  });

  const mapFrame = $('.contact__map iframe');
  let mapVisible = false;

  // Show the banner once per visitor. If they ignore it, optional content stays
  // off and the map's own "Allow map cookies" button remains available.
  if (!bannerSeen) {
    openCookieBanner();
    writeCookie(COOKIE_NAME, 'shown');
    storeSet(COOKIE_NAME, 'shown');
  }
  applyMapConsent();

  /* 3. PRELOADER ========================================================= */
  const preloader = $('#preloader');
  let preloaderDone = false;

  function hidePreloader() {
    if (preloaderDone) return;
    preloaderDone = true;
    document.body.classList.remove('is-loading');
    if (preloader) preloader.classList.add('is-done');
  }
  window.addEventListener('load', () => setTimeout(hidePreloader, reduceMotion ? 0 : 500));
  setTimeout(hidePreloader, 3500); // safety net if a third-party asset is slow

  /* 3. HEADER, PROGRESS BAR, BACK-TO-TOP ================================= */
  const header   = $('#header');
  const progress = $('#scrollProgress');
  const toTop    = $('#backToTop');
  let ticking = false;

  function onScroll() {
    const y   = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    header.classList.toggle('is-scrolled', y > 40);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (toTop) {
      toTop.classList.toggle('is-visible', y > window.innerHeight * 0.8);
      toTop.style.setProperty('--progress', (max > 0 ? (y / max) * 100 : 0).toFixed(1));
    }

    updateParallax();
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* 4. MOBILE NAVIGATION ================================================= */
  const nav      = $('#primaryNav');
  const toggle   = $('#navToggle');
  const backdrop = $('#navBackdrop');
  const mobileMQ = window.matchMedia('(max-width: 1080px)');

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('nav-open', open);
    if (open) {
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add('is-visible'));
      const first = $('a', nav);
      if (first) setTimeout(() => first.focus(), 300);
    } else {
      backdrop.classList.remove('is-visible');
      setTimeout(() => { if (!nav.classList.contains('is-open')) backdrop.hidden = true; }, 400);
    }
  }

  toggle.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
  backdrop.addEventListener('click', () => setNav(false));

  document.addEventListener('keydown', (e) => {
    if (!nav.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setNav(false); toggle.focus(); }
    // Keep focus inside the open menu
    if (e.key === 'Tab') {
      const items = [toggle, ...$$('a, button', nav)];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  mobileMQ.addEventListener('change', (e) => { if (!e.matches) setNav(false); });

  /* 5. SMOOTH SCROLLING & ACTIVE SECTION ================================= */
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();

      // Pre-fill the contact subject from service / partnership links
      const subject = link.dataset.subject;
      if (subject) {
        const field = $('#subject');
        if (field) field.value = subject;
      }

      if (nav.classList.contains('is-open')) setNav(false);

      const offset = id === '#home' ? 0 : header.offsetHeight - 10;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', id === '#home' ? cleanHomePath() : id);
    });
  });

  // Highlight the nav item for the section in view.
  const navLinks = $$('.nav__link');
  const sectionMap = {
    home: 'home', about: 'about', services: 'services',
    expertise: 'expertise', values: 'expertise', hse: 'expertise',
    leadership: 'leadership', partnership: 'contact', contact: 'contact'
  };
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const key = sectionMap[entry.target.id];
      navLinks.forEach((l) => {
        const active = l.getAttribute('href') === '#' + key;
        l.classList.toggle('is-active', active);
        if (active) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(sectionMap).forEach((id) => { const s = document.getElementById(id); if (s) sectionObserver.observe(s); });

  /* 6. HERO SLIDER ======================================================= */
  const hero = $('.hero');
  if (hero) {
    const slides  = $$('.hero__slide', hero);
    const dots    = $$('.hero__dot', hero);
    const current = $('.hero__current', hero);
    let index = 0;
    let timer = null;
    let hovering = false;

    hero.style.setProperty('--slide-ms', SLIDE_INTERVAL + 'ms');

    function goTo(n) {
      const next = (n + slides.length) % slides.length;
      if (next === index && slides[next].classList.contains('is-active')) return;

      slides.forEach((s, i) => {
        const active = i === next;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        $$('a, button', s).forEach((el) => active ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1'));
      });
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === next);
        d.setAttribute('aria-selected', String(i === next));
        // restart the progress animation
        const bar = $('span', d); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      if (current) current.textContent = String(next + 1).padStart(2, '0');
      index = next;
    }

    function start() {
      stop();
      if (reduceMotion || hovering) return;
      timer = setInterval(() => goTo(index + 1), SLIDE_INTERVAL);
      hero.classList.remove('is-paused');
    }
    function stop() { clearInterval(timer); timer = null; }
    function restart() { stop(); start(); }

    $('.hero__arrow--next', hero).addEventListener('click', () => { goTo(index + 1); restart(); });
    $('.hero__arrow--prev', hero).addEventListener('click', () => { goTo(index - 1); restart(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { goTo(i); restart(); }));

    // Pause on hover, resume when the pointer leaves
    hero.addEventListener('mouseenter', () => { hovering = true; stop(); hero.classList.add('is-paused'); });
    hero.addEventListener('mouseleave', () => { hovering = false; start(); });

    // Pause while keyboard focus is inside the slider
    hero.addEventListener('focusin', () => { stop(); hero.classList.add('is-paused'); });
    hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) start(); });

    // Keyboard arrows when the slider has focus
    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { goTo(index + 1); restart(); }
      if (e.key === 'ArrowLeft')  { goTo(index - 1); restart(); }
    });

    // Touch swipe
    let startX = 0, startY = 0, tracking = false;
    hero.addEventListener('touchstart', (e) => {
      const t = e.touches[0]; startX = t.clientX; startY = t.clientY; tracking = true; stop();
    }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX, dy = t.clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) goTo(dx < 0 ? index + 1 : index - 1);
      start();
    }, { passive: true });

    // Pause when the tab is hidden or the hero is off-screen
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    new IntersectionObserver(([entry]) => entry.isIntersecting ? start() : stop(), { threshold: 0.2 }).observe(hero);

    if (reduceMotion) hero.classList.add('is-paused');
    start();
  }

  /* 7. IMAGE LOADING & FALLBACKS ========================================= */
  // Background images: preload, then apply on top of the gradient fallback.
  function loadBg(el) {
    const url = el.dataset.bg;
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      el.style.backgroundImage = `linear-gradient(rgba(6,26,44,.1), rgba(6,26,44,.1)), url("${url}")`;
    };
    img.src = url;
  }
  // Hero slides load immediately (first slide first); others when near view.
  // The first slide loads now; the others wait until the page has loaded.
  const heroBgs = $$('.hero__bg');
  if (heroBgs[0]) loadBg(heroBgs[0]);
  const loadOtherSlides = () => heroBgs.slice(1).forEach(loadBg);
  if (document.readyState === 'complete') loadOtherSlides();
  else window.addEventListener('load', loadOtherSlides, { once: true });
  const bgObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { loadBg(e.target); obs.unobserve(e.target); } });
  }, { rootMargin: '400px 0px' });
  $$('[data-bg]:not(.hero__bg)').forEach((el) => bgObserver.observe(el));

  // <img> elements: hide gracefully if a file is missing (gradient / monogram shows instead)
  $$('img').forEach((img) => {
    const fail = () => img.classList.add('is-broken');
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
    img.addEventListener('error', fail, { once: true });
  });

  /* 8. SCROLL REVEAL ===================================================== */
  const revealEls = $$('.reveal, .about__media');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* 8b. STAGGERED CONTAINER CHILDREN ===================================== */
  // Lists and content grids animate their items in sequence once in view.
  const staggerSelectors = [
    '.facts-grid', '.about__chain', '.hse__list', '.numbered-list',
    '.profile-columns', '.profile-list', '.contact__list', '.footer__grid'
  ];
  staggerSelectors.forEach((selector) => {
    $$(selector).forEach((container) => {
      container.classList.add('stagger');
      Array.from(container.children).forEach((child, i) => {
        child.style.setProperty('--d', `${Math.min(i * 0.07, 0.63).toFixed(2)}s`);
      });
    });
  });

  const staggerEls = $$('.stagger');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const staggerObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    staggerEls.forEach((el) => staggerObserver.observe(el));
  } else {
    staggerEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* 8c. INTERACTIVE CARD LIGHT + SUBTLE 3D TILT ========================== */
  // Pointer-following highlight and a restrained tilt give containers depth
  // without interfering with keyboard navigation or reduced-motion users.
  if (finePointer && !reduceMotion) {
    const interactiveCards = $$(
      '.service-card, .member, .value, .mv__panel, .pillar, .policy-card, .contact__form'
    );
    interactiveCards.forEach((card) => {
      let frame = null;

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--px', `${px.toFixed(1)}%`);
        card.style.setProperty('--py', `${py.toFixed(1)}%`);

        if (frame) return;
        frame = requestAnimationFrame(() => {
          const rotateX = (0.5 - py / 100) * 5;
          const rotateY = (px / 100 - 0.5) * 5;
          card.style.transform =
            `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-8px)`;
          frame = null;
        });
      });

      card.addEventListener('mouseleave', () => {
        if (frame) { cancelAnimationFrame(frame); frame = null; }
        card.style.transform = '';
        card.style.removeProperty('--px');
        card.style.removeProperty('--py');
      });
    });
  }

  /* 9. COUNTERS (only for factual figures stated on the page) ============ */
  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10);
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = target; return; }
    const startVal = el.dataset.plain ? target : 0;
    const duration = 1600;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(startVal + (target - startVal) * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const counterObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { animateCount(e.target); obs.unobserve(e.target); } });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => counterObserver.observe(el));

  /* 10. PARALLAX ========================================================= */
  const parallaxEls = $$('.parallax');
  function updateParallax() {
    if (reduceMotion || !parallaxEls.length) return;
    const vh = window.innerHeight;
    parallaxEls.forEach((el) => {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const progressInView = (rect.top + rect.height / 2 - vh / 2) / vh; // -1..1
      el.style.transform = `translate3d(0, ${progressInView * -60}px, 0)`;
    });
  }

  /* 11. READ MORE TOGGLE ================================================= */
  const aboutToggle = $('#aboutToggle');
  const aboutMore   = $('#aboutMore');
  if (aboutToggle && aboutMore) {
    aboutToggle.addEventListener('click', () => {
      const open = aboutMore.hidden;
      aboutMore.hidden = !open;
      aboutMore.classList.toggle('is-open', open);
      aboutToggle.setAttribute('aria-expanded', String(open));
      $('.btn__label', aboutToggle).textContent = open ? 'Read Less' : 'Read More';
    });
  }

  /* 12. CTA POINTER GLOW (desktop / fine pointer only) =================== */
  const cta = $('.cta');
  if (cta && finePointer && !reduceMotion) {
    cta.addEventListener('mousemove', (e) => {
      const r = cta.getBoundingClientRect();
      cta.style.setProperty('--mx', `${e.clientX - r.left}px`);
      cta.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  /* 13. CONTACT FORM ===================================================== */
  const form = $('#contactForm');
  if (form) {
    const status = $('#formStatus');
    const submitBtn = $('button[type="submit"]', form);
    const submitLabel = $('.btn__label', submitBtn);

    const rules = {
      fullName: (v) => v.trim().length >= 2 || 'Please enter your full name.',
      email:    (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.',
      phone:    (v) => !v.trim() || /^[+()\d\s-]{7,20}$/.test(v.trim()) || 'Please enter a valid phone number.',
      subject:  (v) => v.trim().length >= 3 || 'Please enter a subject.',
      message:  (v) => v.trim().length >= 10 || 'Please enter a message of at least 10 characters.'
    };

    function validateField(input) {
      const rule = rules[input.name];
      if (!rule) return true;
      const result = rule(input.value);
      const field = input.closest('.field');
      const error = $('.field__error', field);
      const ok = result === true;
      field.classList.toggle('has-error', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      error.textContent = ok ? '' : result;
      return ok;
    }

    Object.keys(rules).forEach((name) => {
      const input = form.elements[name];
      input.addEventListener('blur', () => validateField(input));
      input.addEventListener('input', () => { if (input.closest('.field').classList.contains('has-error')) validateField(input); });
    });

    function showStatus(type, html) {
      status.hidden = false;
      status.className = `form-status is-${type}`;
      status.innerHTML = html;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.hidden = true;

      const inputs = Object.keys(rules).map((n) => form.elements[n]);
      const results = inputs.map(validateField);
      if (results.includes(false)) {
        inputs[results.indexOf(false)].focus();
        showStatus('error', 'Please correct the highlighted fields and try again.');
        return;
      }
      if (form.elements.website.value) return; // honeypot triggered — silently ignore

      const data = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));

      submitBtn.disabled = true;
      submitLabel.textContent = 'Sending…';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: data.fullName,
            email: data.email,
            phone: data.phone,
            subject: data.subject,
            message: data.message,
            _subject: `Website enquiry: ${data.subject}`,
            _replyto: data.email,
            _template: 'table',
            _captcha: 'false'
          }),
          signal: controller.signal
        });
        let result = {};
        try { result = await res.json(); } catch (_) { /* a non-JSON response is still a failure */ }
        if (!res.ok || result.success === false || result.success === 'false') {
          throw new Error(result.message || `Mail service returned ${res.status}`);
        }
        form.reset();
        showStatus('success', 'Thank you. Your message has been sent to Exane Energy Limited. Our team will get back to you shortly.');
      } catch (err) {
        const reason = err && err.name === 'AbortError'
          ? 'The mail service did not respond in time.'
          : (err && err.message ? err.message : 'An unknown error occurred.');
        const safeReason = String(reason).replace(/[&<>"']/g, (c) => (
          { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
        const mailBody =
          `Name: ${data.fullName}\nEmail: ${data.email}\nPhone: ${data.phone || '—'}\n\n${data.message}`;
        const mailto = `mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(mailBody)}`;
        showStatus('error',
          `Sorry, your message could not be sent. <small>(${safeReason})</small> ` +
          `Please <a href="${mailto}">send it by email</a>, email us directly at ` +
          `<a href="mailto:${COMPANY_EMAIL}">${COMPANY_EMAIL}</a>, or call ` +
          `<a href="tel:+2349032095767">+234 (0) 9032095767</a>.`);
      } finally {
        clearTimeout(timeoutId);
        submitBtn.disabled = false;
        submitLabel.textContent = 'Submit Message';
      }
    });
  }

  /* 14. MISC ============================================================= */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Load the Google Map only when it approaches the viewport AND cookies are allowed
  if (mapFrame) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        mapVisible = true;
        maybeLoadMap();
      }
    }, { rootMargin: '600px 0px' }).observe(mapFrame);
  }

  onScroll();
})();
