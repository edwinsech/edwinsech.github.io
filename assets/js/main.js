/* Edwin Segura — portfolio behaviour (vanilla JS, no dependencies).
   Language, theme, menu, project filter, e-mail, reveal on scroll, lightbox,
   pointer spotlight and the hero node network (canvas). */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'es-theme';
  var LANG_KEY = 'es-lang';
  var ES = window.I18N_ES || {};
  var UI = window.I18N_UI || { en: {}, es: {} };

  root.classList.add('js');

  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage disabled */ } }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function ui(key) { var lang = root.lang === 'es' ? 'es' : 'en'; return (UI[lang] && UI[lang][key]) || UI.en[key] || ''; }

  /* ---------- Language ---------- */
  var originals = [];
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    originals.push({ el: el, key: el.getAttribute('data-i18n'), html: el.innerHTML });
  });
  var attrOriginals = [];
  document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
    el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
      var parts = pair.split(':');
      if (parts.length < 2) return;
      var attr = parts[0].trim();
      var key = parts.slice(1).join(':').trim();
      attrOriginals.push({ el: el, attr: attr, key: key, value: el.getAttribute(attr) });
    });
  });

  function applyLang(lang) {
    var isEs = lang === 'es';
    originals.forEach(function (o) {
      o.el.innerHTML = isEs && ES[o.key] != null ? ES[o.key] : o.html;
    });
    attrOriginals.forEach(function (o) {
      var v = isEs && ES[o.key] != null ? ES[o.key] : o.value;
      if (v != null) o.el.setAttribute(o.attr, v);
    });
    root.lang = isEs ? 'es' : 'en';
    document.querySelectorAll('.lang-toggle').forEach(function (btn) {
      btn.textContent = isEs ? 'EN' : 'ES';
      btn.setAttribute('aria-label', ui('langSwitch'));
      btn.setAttribute('title', ui('langSwitch'));
    });
    updateThemeLabels();
    updateMenuLabel();
    updateFilterStatus();
    setupEmail();
  }

  /* ---------- Theme ---------- */
  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function updateThemeLabels() {
    var label = currentTheme() === 'dark' ? ui('themeToLight') : ui('themeToDark');
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', currentTheme() === 'dark' ? '#0a0f1d' : '#f6f7fb');
  }
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store(THEME_KEY, next);
      updateThemeLabels();
    });
  });
  document.querySelectorAll('.lang-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.lang === 'es' ? 'en' : 'es';
      store(LANG_KEY, next);
      applyLang(next);
    });
  });

  /* ---------- Mobile menu ---------- */
  var nav = document.querySelector('.nav');
  var menuBtn = document.querySelector('.menu-toggle');
  function updateMenuLabel() {
    if (!menuBtn) return;
    var open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-label', open ? ui('menuClose') : ui('menuOpen'));
  }
  function closeMenu() {
    if (!nav || !menuBtn) return;
    nav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    updateMenuLabel();
  }
  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      updateMenuLabel();
    });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); }
    });
  }

  /* ---------- Project filter ---------- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  var cards = document.querySelectorAll('.projects-grid .card');
  var statusEl = document.querySelector('.filter-status');
  var activeFilter = 'all';
  function updateFilterStatus() {
    if (!statusEl) return;
    var visible = 0;
    cards.forEach(function (c) { if (!c.hidden) visible++; });
    statusEl.textContent = ui('showing').replace('{n}', visible).replace('{total}', cards.length);
  }
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeFilter = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      cards.forEach(function (card) {
        var cats = (card.getAttribute('data-cats') || '').split(' ');
        card.hidden = !(activeFilter === 'all' || cats.indexOf(activeFilter) !== -1);
        if (!card.hidden) card.classList.add('is-visible');
      });
      updateFilterStatus();
    });
  });

  /* ---------- Email (assembled at runtime to limit scraping) ---------- */
  function setupEmail() {
    document.querySelectorAll('.js-email').forEach(function (el) {
      var u = (el.getAttribute('data-u') || '').split('').reverse().join('');
      var d = (el.getAttribute('data-d') || '').split('').reverse().join('');
      if (!u || !d) return;
      var addr = u + '@' + d;
      el.setAttribute('href', 'mailto:' + addr);
      var label = el.querySelector('.js-email-text');
      if (label) label.textContent = addr;
    });
  }

  /* ---------- Motion preference ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var noAnimParam = /[?&]noanim\b/.test(window.location.search);
  var reduce = (mq && mq.matches) || noAnimParam || document.visibilityState === 'hidden';
  if ((mq && mq.matches) || noAnimParam) root.classList.add('no-motion');

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Pointer spotlight on cards and tiles ---------- */
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Hero node network (canvas) ----------
     Nodes drift slowly; data pulses travel along nearby links.
     Respects devicePixelRatio (capped at 2), pauses when off-screen or when
     the tab is hidden, and renders a single static frame with reduced motion. */
  function heroNetwork(canvas) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var w = 0, h = 0, dpr = 1, nodes = [], pulses = [], raf = 0, last = 0;
    var onScreen = true, pointer = null, col = {};
    var LINK = 150;

    function readColors() {
      var cs = getComputedStyle(root);
      col.node = cs.getPropertyValue('--net-node').trim() || '61,214,181';
      col.alt = cs.getPropertyValue('--net-alt').trim() || '124,108,255';
      col.line = cs.getPropertyValue('--net-line').trim() || '120,160,230';
    }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function build() {
      var r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(22, Math.min(90, Math.round(w * h / 15000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({ x: rand(0, w), y: rand(0, h), vx: rand(-.12, .12), vy: rand(-.12, .12),
          r: Math.random() < .12 ? rand(2.4, 3.2) : rand(1, 1.9), hub: Math.random() < .12 });
      }
      pulses = [];
    }
    function spawnPulse() {
      var a = nodes[(Math.random() * nodes.length) | 0], best = null, bd = LINK;
      for (var i = 0; i < nodes.length; i++) {
        var b = nodes[i]; if (b === a) continue;
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < bd && Math.random() < .6) { bd = d; best = b; }
      }
      if (best) pulses.push({ a: a, b: best, t: 0, s: rand(.006, .014), alt: Math.random() < .3 });
    }
    function draw(step) {
      ctx.clearRect(0, 0, w, h);
      var i, j, a, b, d, al;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (step) {
          a.x += a.vx * step; a.y += a.vy * step;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
          if (d > LINK * 1.3) continue;
          d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            al = (1 - d / LINK) * .28;
            ctx.strokeStyle = 'rgba(' + col.line + ',' + al.toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (pointer) {
          d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < 180) {
            ctx.strokeStyle = 'rgba(' + col.node + ',' + ((1 - d / 180) * .45).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        ctx.fillStyle = 'rgba(' + (a.hub ? col.node : col.line) + ',' + (a.hub ? .9 : .55) + ')';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
        if (a.hub) {
          ctx.strokeStyle = 'rgba(' + col.node + ',.25)';
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 5, 0, 6.2832); ctx.stroke();
        }
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var p = pulses[i];
        if (step) p.t += p.s * step;
        if (p.t >= 1) { pulses.splice(i, 1); continue; }
        var x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        var c = p.alt ? col.alt : col.node;
        ctx.fillStyle = 'rgba(' + c + ',.18)';
        ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + c + ',1)';
        ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.2832); ctx.fill();
      }
    }
    function frame(ts) {
      raf = 0;
      if (!onScreen || document.hidden) return;
      var step = last ? Math.min(3, (ts - last) / 16.7) : 1;
      last = ts;
      if (pulses.length < 14 && Math.random() < .08 * step) spawnPulse();
      draw(step);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame); } }
    function staticFrame() {
      for (var k = 0; k < 10; k++) spawnPulse();
      pulses.forEach(function (p) { p.t = Math.random() * .9; });
      draw(0);
    }

    readColors(); build();
    if (reduce) { staticFrame(); }
    else { start(); }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { build(); if (reduce) staticFrame(); else start(); }, 150);
    });
    new MutationObserver(function () { readColors(); if (reduce) draw(0); })
      .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen) start();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    if (!reduce) {
      var hero = canvas.closest('.hero') || canvas;
      hero.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      });
      hero.addEventListener('pointerleave', function () { pointer = null; });
    }
  }
  var heroCanvas = document.querySelector('.hero-canvas');
  if (heroCanvas) heroNetwork(heroCanvas);

  /* ---------- Gallery lightbox ---------- */
  var dialog = document.querySelector('.lightbox');
  if (dialog && typeof dialog.showModal === 'function') {
    var dImg = dialog.querySelector('img');
    var dCap = dialog.querySelector('p');
    var dClose = dialog.querySelector('.lightbox-close');
    var opener = null;
    document.querySelectorAll('.zoom').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.querySelector('img');
        var cap = btn.closest('figure').querySelector('figcaption');
        opener = btn;
        dImg.src = img.getAttribute('src');
        dImg.alt = img.getAttribute('alt');
        dCap.textContent = cap ? cap.textContent : '';
        dialog.showModal();
        dClose.focus();
      });
    });
    dClose.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { if (opener) opener.focus(); });
  } else {
    document.querySelectorAll('.zoom').forEach(function (btn) {
      btn.addEventListener('click', function () { window.open(btn.querySelector('img').src, '_blank', 'noopener'); });
    });
  }

  /* ---------- Init ---------- */
  var year = document.querySelectorAll('.js-year');
  year.forEach(function (el) { el.textContent = new Date().getFullYear(); });
  /* Optional URL overrides, e.g. ?lang=es or ?theme=light (not stored). */
  var qLang = (window.location.search.match(/[?&]lang=(en|es)\b/) || [])[1];
  var qTheme = (window.location.search.match(/[?&]theme=(light|dark)\b/) || [])[1];
  if (qTheme) root.setAttribute('data-theme', qTheme);
  applyLang(qLang || (read(LANG_KEY) === 'es' ? 'es' : 'en'));
})();
