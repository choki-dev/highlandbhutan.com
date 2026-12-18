(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const CONTACT_EMAIL = 'contact@highlandbhutan.com';
  const WHATSAPP = '97577733323';

  /* ---------- Sticky header + back to top ---------- */
  const header = $('#header');
  const toTop = $('#toTop');
  const onScroll = () => {
    const y = window.scrollY;
    // Separate on/off points so tiny scroll changes near the edge can't flip it back and forth
    if (header) {
      const sticky = header.classList.contains('is-sticky');
      if (!sticky && y > 120) header.classList.add('is-sticky');
      else if (sticky && y < 60) header.classList.remove('is-sticky');
    }
    toTop && toTop.classList.toggle('is-visible', y > 600);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop && toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Header weather: live temperature for Paro (Open-Meteo, no key) ---------- */
  const wxTemp = $('#wxTemp'), wxIcon = $('#wxIcon');
  if (wxTemp && window.fetch) {
    const ICONS = {
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
      moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
      cloud: '<path d="M7 18h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.4 1.6A3.2 3.2 0 0 0 7 18z"/>',
      rain: '<path d="M7 15h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.4 1.6A3.2 3.2 0 0 0 7 15z"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3"/>',
      snow: '<path d="M7 15h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.4 1.6A3.2 3.2 0 0 0 7 15z"/><path d="M9 19h.01M12 21h.01M15 19h.01"/>'
    };
    const pick = (c, day) => c <= 1 ? (day ? 'sun' : 'moon') : c <= 48 ? 'cloud'
      : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : 'rain';
    fetch('https://api.open-meteo.com/v1/forecast?latitude=27.43&longitude=89.41&current=temperature_2m,weather_code,is_day')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        const c = d.current; if (!c || typeof c.temperature_2m !== 'number') return;
        wxTemp.textContent = Math.round(c.temperature_2m) + '°C';
        wxTemp.hidden = false;
        if (wxIcon) wxIcon.innerHTML = ICONS[pick(c.weather_code, c.is_day)];
      })
      .catch(() => { /* offline or blocked: show place name and icon only */ });
  }

  /* ---------- Dark / light mode toggle ---------- */
  const root = document.documentElement;
  const themeBtn = $('#themeToggle');
  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', dark);
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  themeBtn && themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: still switches for this page */ }
    syncThemeBtn();
  });
  syncThemeBtn();

  /* ---------- Language switcher (automatic translation via Google Translate) ----------
     The page is written in English. The chosen language is saved (browser storage,
     plus Google's "googtrans" cookie where cookies work) and Google's translator is
     told directly which language to use, so it also works for files opened from disk.
     Google's script is only loaded once a non-English language is chosen. */
  const LANG_CODES = { en: 'EN', de: 'DE', fr: 'FR', ja: 'JA', 'zh-CN': '中文' };
  const readLang = () => {
    let l = null;
    try { l = localStorage.getItem('lang'); } catch (e) { /* storage blocked */ }
    if (!l) {
      const m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/);
      l = m && decodeURIComponent(m[1]);
    }
    return l && LANG_CODES[l] ? l : 'en';
  };
  const saveLang = lang => {
    try { lang === 'en' ? localStorage.removeItem('lang') : localStorage.setItem('lang', lang); } catch (e) { /* storage blocked */ }
    const host = location.hostname;
    ['', host, host && host.replace(/^www\./, '.')].forEach(d => {
      const dom = d ? `; domain=${d}` : '';
      try {
        document.cookie = lang === 'en'
          ? `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${dom}`
          : `googtrans=/en/${lang}; path=/${dom}`;
      } catch (e) { /* cookies unavailable (e.g. file://) */ }
    });
  };
  let curLang = readLang();
  const markLang = lang => {
    const label = $('#langCurrent');
    if (label) label.textContent = LANG_CODES[lang];
    $$('[data-lang]').forEach(b => b.toggleAttribute('aria-current', b.dataset.lang === lang));
    $$('[data-lang][aria-current]').forEach(b => b.setAttribute('aria-current', 'true'));
    document.documentElement.lang = lang === 'en' ? 'en' : lang;
  };
  // Pick a language in Google's (hidden) dropdown; retries until the widget is ready.
  const applyGoogleLang = (lang, tries = 60) => {
    const combo = $('.goog-te-combo');
    if (combo && combo.options.length > 1) {
      combo.value = lang;
      combo.dispatchEvent(new Event('change'));
    } else if (tries > 0) setTimeout(() => applyGoogleLang(lang, tries - 1), 250);
  };
  let gtLoading = false;
  const loadGoogle = lang => {
    if (window.google && window.google.translate && $('.goog-te-combo')) { applyGoogleLang(lang); return; }
    window.gtInit = () => {
      new google.translate.TranslateElement(
        { pageLanguage: 'en', includedLanguages: Object.keys(LANG_CODES).join(','), autoDisplay: false },
        'google_translate_element'
      );
      applyGoogleLang(curLang);
    };
    if (gtLoading) return;
    gtLoading = true;
    const holder = document.createElement('div');
    holder.id = 'google_translate_element';
    document.body.appendChild(holder);
    const gs = document.createElement('script');
    gs.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit';
    gs.async = true;
    document.body.appendChild(gs);
  };
  markLang(curLang);
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    const lang = b.dataset.lang;
    $$('.lang').forEach(l => l.blur && l.blur());
    document.body.classList.remove('menu-open');
    if (lang === curLang) return;
    saveLang(lang);
    if (lang === 'en') { location.reload(); return; } // reload restores the original English text
    curLang = lang;
    markLang(lang);
    loadGoogle(lang);
  }));
  if (curLang !== 'en') loadGoogle(curLang);

  /* ---------- Mobile menu ---------- */
  const burger = $('#burger');
  burger && burger.addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $$('#mobileMenu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* ---------- Swipe helper ---------- */
  const onSwipe = (el, fn) => {
    let x = null;
    el.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x === null) return;
      const dx = e.changedTouches[0].clientX - x;
      if (Math.abs(dx) > 45) fn(dx < 0 ? 1 : -1);
      x = null;
    });
  };

  /* ---------- Hero slider ---------- */
  const slides = $$('.hero__slide');
  if (slides.length) {
    const frame = $('.hero__frame');
    let cur = 0, timer, paused = false;
    const schedule = () => {
      clearInterval(timer);
      if (!paused && !document.hidden) timer = setInterval(() => goHero(cur + 1), 5000);
    };
    const goHero = i => {
      slides[cur].classList.remove('is-active');
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add('is-active');
      schedule();
    };
    const setPaused = p => { paused = p; schedule(); };
    // Pause only for keyboard focus (not mouse clicks on the arrows), resume when focus leaves
    frame.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) setPaused(true); });
    frame.addEventListener('focusout', () => setPaused(false));
    document.addEventListener('visibilitychange', schedule);
    $('.hero__prev').addEventListener('click', () => goHero(cur - 1));
    $('.hero__next').addEventListener('click', () => goHero(cur + 1));
    onSwipe(frame, d => goHero(cur + d));
    goHero(0);
  }

  /* ---------- Date pairs (check-in / check-out) ---------- */
  // Local-calendar dates (toISOString would use UTC and be off by a day in many time zones)
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  $$('[data-dates]').forEach(scope => {
    const inp = $('[data-checkin]', scope), out = $('[data-checkout]', scope);
    if (!inp || !out) return;
    const now = new Date();
    inp.min = iso(now); if (!inp.value) inp.value = iso(now);
    out.min = iso(addDays(now, 1)); if (!out.value) out.value = iso(addDays(now, 1));
    inp.addEventListener('change', () => {
      if (!inp.value) return;
      const next = iso(addDays(parseISO(inp.value), 1));
      out.min = next;
      if (out.value <= inp.value) out.value = next;
    });
  });

  /* ---------- Steppers (guest counters) ---------- */
  $$('.stepper, .counter').forEach(s => {
    const out = $('output', s);
    const hidden = $('input[type=hidden]', s);
    const min = +(s.dataset.min || 0), max = +(s.dataset.max || 20);
    const render = () => {
      const v = +out.textContent;
      $('[data-act="-"]', s).disabled = v <= min;
      $('[data-act="+"]', s).disabled = v >= max;
      if (hidden) hidden.value = v;
      s.dispatchEvent(new CustomEvent('stepper:change', { bubbles: true }));
    };
    s._render = render;
    s.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      out.textContent = Math.min(max, Math.max(min, +out.textContent + (b.dataset.act === '+' ? 1 : -1)));
      render();
    });
    render();
  });

  /* ---------- Home booking bar (guests popover) ---------- */
  const panel = $('#guestsPanel'), toggle = $('#guestsToggle');
  const setPanel = open => { if (!panel) return; panel.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', open); };
  if (panel) {
    const summary = () => {
      const g = k => +$(`[data-key="${k}"] output`, panel).textContent;
      const parts = [plural(g('adults'), 'Adult', 'Adults')];
      if (g('children')) parts.push(plural(g('children'), 'Child', 'Children'));
      if (g('infants')) parts.push(plural(g('infants'), 'Infant', 'Infants'));
      $('#guestsSummary').textContent = parts.join(', ');
    };
    panel.addEventListener('stepper:change', summary);
    summary();
    toggle.addEventListener('click', () => setPanel(!panel.classList.contains('is-open')));
    $('#guestsDone').addEventListener('click', () => setPanel(false));
    document.addEventListener('click', e => { if (!e.target.closest('.booking__field--guests')) setPanel(false); });
  }

  /* Booking bars / sidebar widgets: forward to the booking page with the chosen values */
  $$('form[data-to-booking]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const p = new URLSearchParams();
    let action = f.getAttribute('action');
    const ci = $('[data-checkin]', f), co = $('[data-checkout]', f), dome = $('[name=dome]', f);
    if (ci) p.set('checkin', ci.value);
    if (co) p.set('checkout', co.value);
    if (dome) p.set('dome', dome.value);
    const ad = $('[data-key="adults"] output', f); if (ad) p.set('adults', ad.textContent);
    const ch = $('[data-key="children"] output', f); if (ch) p.set('children', ch.textContent);
    if (dome && dome.value === 'custom-camping') action = action.replace('book.html', 'camping-request.html');
    location.href = action + '?' + p.toString();
  }));

  /* Booking page: prefill from query string */
  const q = new URLSearchParams(location.search);
  $$('form[data-prefill]').forEach(f => {
    q.forEach((v, k) => {
      const el = f.elements[k];
      if (el && 'value' in el && v) el.value = v;
      const c = $(`[data-key="${k}"]`, f);
      if (c && /^\d+$/.test(v)) { $('output', c).textContent = v; c._render && c._render(); }
    });
  });

  /* ---------- Enquiry forms (no backend: hand off to email / WhatsApp) ---------- */
  $$('form[data-enquiry]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (f.elements['company-website'] && f.elements['company-website'].value) return; // honeypot
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const lines = [];
    const seen = new Set();
    $$('input, select, textarea', f).forEach(el => {
      if (!el.name || el.name === 'company-website' || seen.has(el.name)) return;
      let val;
      if (el.type === 'checkbox' || el.type === 'radio') {
        seen.add(el.name);
        val = $$(`[name="${el.name}"]:checked`, f).map(x => x.value).join(', ');
      } else val = el.value.trim();
      if (val) lines.push(`${el.dataset.label || el.name}: ${val}`);
    });
    const subject = f.dataset.enquiry;
    const body = lines.join('\n');
    const status = $('.form-status', f.parentElement) || $('.form-status', f);
    const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(subject + '\n' + body)}`;
    if (status) {
      status.innerHTML = '<strong>Thank you — your request is ready to send.</strong><br>Choose how you would like to send it to our team; we reply personally, usually within a day.' +
        `<div class="btn-row"><a class="btn btn--fill" href="${mail}">Send by Email</a><a class="btn btn--outline" href="${wa}" target="_blank" rel="noopener">Send on WhatsApp</a></div>`;
      status.classList.add('is-shown');
      status.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else location.href = mail;
  }));

  /* ---------- Generic sliders: rooms (2 per view) & testimonials (1 per view) ---------- */
  const makeSlider = (track, prev, next, perView) => {
    const items = [...track.children];
    let i = 0;
    const move = d => {
      const max = Math.max(0, items.length - perView());
      i += d;
      if (i > max) i = 0;
      if (i < 0) i = max;
      track.style.transform = `translateX(${-i * (100 / perView())}%)`;
    };
    prev && prev.addEventListener('click', () => move(-1));
    next && next.addEventListener('click', () => move(1));
    onSwipe(track, move);
    addEventListener('resize', () => move(0));
  };
  const roomsTrack = $('#roomsTrack');
  if (roomsTrack) makeSlider(roomsTrack, $('.rooms__prev'), $('.rooms__next'), () => (innerWidth <= 768 ? 1 : 2));
  $$('.tslider').forEach(s => makeSlider($('.tslider__track', s), $('.tslider__prev', s), $('.tslider__next', s), () => 1));

  /* ---------- Review cards: "Read more" + slider (arrows only when there are more cards than fit) ---------- */
  $$('.rcard').forEach(card => {
    const text = $('.rcard__text', card), more = $('.rcard__more', card);
    if (!text || !more) return;
    const check = () => { if (!card.classList.contains('is-open')) more.hidden = text.scrollHeight <= text.clientHeight + 2; };
    more.addEventListener('click', () => {
      const open = card.classList.toggle('is-open');
      more.textContent = open ? 'Show less' : 'Read more';
      more.setAttribute('aria-expanded', open);
    });
    check();
    addEventListener('resize', check);
    document.fonts && document.fonts.ready.then(check);
  });
  $$('.rslider').forEach(sl => {
    const track = $('.rslider__track', sl), prev = $('.rslider__prev', sl), next = $('.rslider__next', sl);
    const cards = [...track.children];
    let i = 0;
    const perView = () => (innerWidth <= 700 ? 1 : innerWidth <= 1100 ? 2 : 3);
    const render = () => {
      const max = Math.max(0, cards.length - perView());
      i = Math.min(Math.max(i, 0), max);
      prev.hidden = next.hidden = max === 0;
      const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
      track.style.transform = `translateX(${-i * step}px)`;
    };
    const move = d => {
      const max = Math.max(0, cards.length - perView());
      i = i + d > max ? 0 : i + d < 0 ? max : i + d;
      render();
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    onSwipe(track, move);
    addEventListener('resize', render);
    render();
  });

  /* ---------- Centered gallery (home) ---------- */
  const gTrack = $('#galleryTrack');
  if (gTrack) {
    const gItems = $$('.gallery__item', gTrack);
    const captions = gItems.map(el => el.dataset.caption || '');
    const cap = $('#galleryCaption');
    let gIdx = 1;
    const moveGallery = () => {
      const item = gItems[gIdx];
      const offset = item.offsetLeft + item.offsetWidth / 2 - gTrack.parentElement.offsetWidth / 2;
      gTrack.style.transform = `translateX(${-offset}px)`;
      cap.style.opacity = 0;
      setTimeout(() => { cap.textContent = captions[gIdx]; cap.style.opacity = 1; }, 200);
    };
    const stepGallery = d => { gIdx = (gIdx + d + gItems.length) % gItems.length; moveGallery(); };
    $('.gallery__prev').addEventListener('click', () => stepGallery(-1));
    $('.gallery__next').addEventListener('click', () => stepGallery(1));
    onSwipe(gTrack, stepGallery);
    addEventListener('resize', moveGallery);
    moveGallery();
  }

  /* ---------- Lightbox for [data-lightbox] groups ---------- */
  const groups = {};
  $$('a[data-lightbox]').forEach(a => (groups[a.dataset.lightbox] = groups[a.dataset.lightbox] || []).push(a));
  if (Object.keys(groups).length) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = '<button class="lightbox__close" aria-label="Close">&times;</button>' +
      '<button class="arrow lightbox__prev" aria-label="Previous"><svg viewBox="0 0 16 34"><path d="M15 1L1 17l14 16"/></svg></button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="arrow lightbox__next" aria-label="Next"><svg viewBox="0 0 16 34"><path d="M1 1l14 16L1 33"/></svg></button>';
    document.body.appendChild(lb);
    let list = [], idx = 0;
    const show = () => {
      const a = list[idx], img = $('img', a);
      $('img', lb).src = a.href;
      $('img', lb).alt = img ? img.alt : '';
      $('figcaption', lb).textContent = a.dataset.caption || (img ? img.alt : '');
    };
    const close = () => lb.classList.remove('is-open');
    Object.values(groups).forEach(g => g.forEach((a, i) => a.addEventListener('click', e => {
      e.preventDefault(); list = g; idx = i; show(); lb.classList.add('is-open');
    })));
    $('.lightbox__close', lb).addEventListener('click', close);
    $('.lightbox__prev', lb).addEventListener('click', () => { idx = (idx - 1 + list.length) % list.length; show(); });
    $('.lightbox__next', lb).addEventListener('click', () => { idx = (idx + 1) % list.length; show(); });
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') $('.lightbox__prev', lb).click();
      if (e.key === 'ArrowRight') $('.lightbox__next', lb).click();
    });
  }

  /* ---------- FAQ accordion ---------- */
  $$('.acc__btn').forEach(b => b.addEventListener('click', () => {
    const acc = b.closest('.acc');
    const open = !acc.classList.contains('is-open');
    acc.classList.toggle('is-open', open);
    b.setAttribute('aria-expanded', open);
  }));

  /* ---------- Video modal ---------- */
  // Set to your own embed URL, e.g. 'https://www.youtube-nocookie.com/embed/VIDEO_ID?autoplay=1'
  const VIDEO_URL = '';
  const modal = $('#videoModal'), frame = $('#modalFrame');
  const closeModal = () => { if (!modal) return; modal.classList.remove('is-open'); frame.innerHTML = ''; };
  $$('[data-video], #videoPlay').forEach(btn => btn.addEventListener('click', () => {
    frame.innerHTML = VIDEO_URL
      ? `<iframe src="${VIDEO_URL}" allow="autoplay; fullscreen" allowfullscreen title="Highland Glamping video"></iframe>`
      : '<p>Video coming soon.</p>';
    modal.classList.add('is-open');
  }));
  if (modal) {
    $('#modalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); setPanel(false); } });

  /* ---------- Newsletter ---------- */
  const news = $('#newsForm');
  news && news.addEventListener('submit', e => {
    e.preventDefault();
    $('#newsMsg').textContent = 'Thank you — tashi delek! We’ll only email you when it matters.';
    news.reset();
  });

  /* ---------- Reveal on scroll ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('is-in'));

  /* ---------- Blog topic filter ---------- */
  const blogFilter = $('.blog-filter');
  if (blogFilter) {
    const cards = $$('#postGrid .post-card');
    blogFilter.addEventListener('click', e => {
      const btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      $$('button', blogFilter).forEach(b => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', b === btn);
      });
      const f = btn.dataset.filter;
      cards.forEach(c => { c.hidden = f !== 'all' && c.dataset.cat !== f; });
    });
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
