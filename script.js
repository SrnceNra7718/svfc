/* Each init function is independent: one feature = one future client component. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 64rem) and (min-height: 36rem) and (pointer: fine)');
  const clamp = (n) => Math.min(1, Math.max(0, n));

  /* One shared, frame-throttled scroll/resize loop */
  const frameTasks = [];
  let queued = false;
  const requestFrame = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; frameTasks.forEach((task) => task()); });
  };
  addEventListener('scroll', requestFrame, { passive: true });
  addEventListener('resize', requestFrame);

  function initImages() {
    $$('img[data-fallback]').forEach((img) => {
      const fail = () => img.classList.add('is-broken');
      if (img.complete && !img.naturalWidth && img.loading !== 'lazy') fail();
      img.addEventListener('error', fail, { once: true });
    });
  }

  function initHeader() {
    const header = $('[data-header]');
    const bar = $('.progress');
    frameTasks.push(() => {
      header.classList.toggle('is-solid', scrollY > 40);
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${clamp(scrollY / max)})`;
    });
  }

  function initNavigation() {
    const header = $('[data-header]');
    const burger = $('.burger');
    const drop = $('.nav__drop > button');
    const mega = $('#mega');
    const setDrop = (open) => { drop.setAttribute('aria-expanded', open); mega.classList.toggle('is-open', open); };
    const setMenu = (open) => {
      burger.setAttribute('aria-expanded', open);
      header.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      $$('main, footer').forEach((el) => { el.inert = open; });
      if (!open) setDrop(false);
    };
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    drop.addEventListener('click', () => setDrop(drop.getAttribute('aria-expanded') !== 'true'));
    $('#nav').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.nav__drop')) setDrop(false); });
    $('.nav__drop').addEventListener('focusout', (e) => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setDrop(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
      else if (drop.getAttribute('aria-expanded') === 'true') { setDrop(false); drop.focus(); }
    });
    matchMedia('(min-width: 68rem)').addEventListener('change', () => setMenu(false));

    /* Active section indicator */
    const map = { about: 'a[href="#about"]', programs: '.nav__drop > button', life: 'a[href="#life"]', clubs: 'a[href="#life"]', news: 'a[href="#news"]', contact: 'a[href="#contact"]' };
    const spy = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      $$('.nav__list [aria-current]').forEach((el) => el.removeAttribute('aria-current'));
      const selector = map[entry.target.id];
      if (selector) $(`.nav__list ${selector}`).setAttribute('aria-current', 'true');
    }), { rootMargin: '-45% 0px -54% 0px' });
    $$('main > section').forEach((s) => spy.observe(s));
  }

  function initReveal() {
    const items = $$('.reveal');
    items.forEach((el) => el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 4));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  }

  function initWords() {
    const el = $('[data-words]');
    if (reduced.matches) return;
    const text = el.textContent.trim();
    el.innerHTML = text.split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
    const words = $$('.word', el);
    frameTasks.push(() => {
      const { top, height } = el.getBoundingClientRect();
      const lit = clamp((innerHeight * 0.85 - top) / (height + innerHeight * 0.25)) * words.length;
      words.forEach((w, i) => w.classList.toggle('is-on', i < lit));
    });
  }

  function initCounters() {
    if (reduced.matches) return;
    const io = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      io.unobserve(target);
      const end = Number(target.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const p = clamp((now - start) / 1400);
        target.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString('en-PH');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 1 });
    $$('[data-count]').forEach((el) => io.observe(el));
  }

  function initParallax() {
    const items = $$('[data-parallax]').map((el) => ({ el, speed: Number(el.dataset.parallax), local: 'local' in el.dataset }));
    frameTasks.push(() => {
      const on = desktop.matches && !reduced.matches;
      items.forEach(({ el, speed, local }) => {
        let y = 0;
        if (on) {
          const box = el.parentElement.getBoundingClientRect();
          if (box.bottom < -200 || box.top > innerHeight + 200) return;
          y = local ? (box.top + box.height / 2 - innerHeight / 2) * -speed : scrollY * speed;
        }
        el.style.setProperty('--py', `${y.toFixed(1)}px`);
        if (el.classList.contains('hero__bg')) el.style.transform = `translateY(${y}px)`;
      });
    });
  }

  function initPointer() {
    const active = () => desktop.matches && !reduced.matches;
    const hero = $('.hero');
    hero.addEventListener('pointermove', (e) => {
      if (!active()) return;
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      $$('[data-tilt]', hero).forEach((el) => {
        el.style.setProperty('--tx', `${x * el.dataset.tilt}px`);
        el.style.setProperty('--ty', `${y * el.dataset.tilt}px`);
      });
    });
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        if (!active()) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * 0.12}px`);
        el.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * 0.2}px`);
      });
      el.addEventListener('pointerleave', () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
    });
  }

  function initPrograms() {
    const toggles = $$('.program__toggle');
    const open = (target) => toggles.forEach((t) => t.setAttribute('aria-expanded', t === target));
    toggles.forEach((t) => t.addEventListener('click', () => {
      open(t.getAttribute('aria-expanded') === 'true' ? null : t);
      setTimeout(requestFrame, 550);
    }));
    $$('[data-open]').forEach((link) => link.addEventListener('click', (e) => {
      e.preventDefault();
      const toggle = $(`[aria-controls="${link.dataset.open}"]`);
      open(toggle);
      setTimeout(() => { toggle.focus({ preventScroll: true }); toggle.scrollIntoView({ block: 'start' }); }, 520);
    }));
    $$('[data-interest]').forEach((a) => a.addEventListener('click', () => { $('select[name="interest"]').value = a.dataset.interest; }));
  }

  /* Vertical scroll drives the gallery on large pointer screens; otherwise native swipe. */
  function initHorizontalScroll() {
    const section = $('[data-hscroll]');
    const viewport = $('.life__viewport', section);
    const track = $('.life__track', section);
    const bar = $('.bar span', section);
    const slides = $$('.slide', section);
    let distance = 0;
    const measure = () => {
      const pin = desktop.matches && !reduced.matches;
      section.classList.toggle('is-pinned', pin);
      viewport.scrollLeft = 0;
      track.style.transform = '';
      distance = pin ? Math.max(0, track.scrollWidth - viewport.clientWidth) : 0;
      section.style.height = pin ? `${distance + innerHeight}px` : '';
      requestFrame();
    };
    const update = () => {
      const pinned = section.classList.contains('is-pinned');
      let p;
      if (pinned) {
        p = clamp(-section.getBoundingClientRect().top / (distance || 1));
        track.style.transform = `translate3d(${-p * distance}px,0,0)`;
      } else {
        p = clamp(viewport.scrollLeft / (viewport.scrollWidth - viewport.clientWidth || 1));
      }
      bar.style.transform = `scaleX(${p})`;
      slides.forEach((s) => {
        const r = s.getBoundingClientRect();
        const off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
        s.style.setProperty('--shift', reduced.matches ? '0px' : `${(-off * 30).toFixed(1)}px`);
      });
    };
    /* Arrow keys move the page (and so the track) while the gallery is pinned */
    viewport.addEventListener('keydown', (e) => {
      if (!section.classList.contains('is-pinned') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      scrollBy({ top: (e.key === 'ArrowRight' ? 1 : -1) * distance / (slides.length - 1) });
    });
    viewport.addEventListener('scroll', requestFrame, { passive: true });
    frameTasks.push(update);
    addEventListener('resize', measure);
    desktop.addEventListener('change', measure);
    reduced.addEventListener('change', measure);
    measure();
  }

  function initTabs() {
    const root = $('[data-tabs]');
    const tabs = $$('[role="tab"]', root);
    const select = (tab) => tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const next = tabs[(i + step + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
    select(tabs[0]);
  }

  function initMap() {
    const map = $('[data-map]');
    $('button', map).addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.title = 'Map to St. Vincent de Ferrer College of Camarin';
      frame.src = 'https://www.google.com/maps?q=St.+Vincent+de+Ferrer+College+of+Camarin,+Caloocan&output=embed';
      map.classList.add('is-loaded');
      map.replaceChildren(frame);
    });
  }

  function initForm() {
    const form = $('[data-form]');
    const result = $('.form__result', form);
    const out = $('output', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = $$('input, textarea', form);
      fields.forEach((f) => f.setAttribute('aria-invalid', !f.validity.valid || !f.value.trim()));
      const bad = fields.find((f) => f.getAttribute('aria-invalid') === 'true');
      if (bad) { result.hidden = true; bad.focus(); form.reportValidity(); return; }
      const d = Object.fromEntries(new FormData(form));
      out.textContent = `Good day! I am ${d.name}. I would like to ask about ${d.interest}.\n${d.message}\nMy number: ${d.phone}`;
      $('[data-sms]', form).href = `sms:+639687292593?body=${encodeURIComponent(out.textContent)}`;
      result.hidden = false;
    });
    $('[data-copy]', form).addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText(out.textContent); e.target.textContent = 'Copied'; }
      catch { getSelection().selectAllChildren(out); e.target.textContent = 'Text selected'; }
    });
  }

  [initImages, initHeader, initNavigation, initReveal, initWords, initCounters, initParallax,
    initPointer, initPrograms, initHorizontalScroll, initTabs, initMap, initForm].forEach((init) => init());
  $('[data-year]').textContent = new Date().getFullYear();
  addEventListener('load', requestFrame);
  requestFrame();
})();
