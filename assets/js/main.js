/* Edwin Segura — portfolio v3 behaviour (vanilla JS, no dependencies).
   Language (Spanish by default), theme, menu, scroll scenes, boot canvas,
   horizontal gallery, project filter, lightbox and image loading. */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'es-theme';
  var LANG_KEY = 'es-lang';
  var EN = window.I18N_EN || {};
  var UI = window.I18N_UI || { es: {}, en: {} };
  var search = window.location.search;

  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage disabled */ } }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lang() { return root.lang === 'en' ? 'en' : 'es'; }
  function ui(key) { return (UI[lang()] && UI[lang()][key]) || UI.es[key] || ''; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- Language (Spanish lives in the HTML, English in i18n.js) ---------- */
  var originals = [];
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    originals.push({ el: el, key: el.getAttribute('data-i18n'), html: el.innerHTML });
  });
  var attrOriginals = [];
  document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
    el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
      var i = pair.indexOf(':');
      if (i < 1) return;
      var attr = pair.slice(0, i).trim();
      attrOriginals.push({ el: el, attr: attr, key: pair.slice(i + 1).trim(), value: el.getAttribute(attr) });
    });
  });

  function applyLang(next) {
    var isEn = next === 'en';
    originals.forEach(function (o) {
      var v = isEn && EN[o.key] != null ? EN[o.key] : o.html;
      if (o.el.innerHTML !== v) o.el.innerHTML = v;
    });
    attrOriginals.forEach(function (o) {
      var v = isEn && EN[o.key] != null ? EN[o.key] : o.value;
      if (v != null) o.el.setAttribute(o.attr, v);
    });
    root.lang = isEn ? 'en' : 'es';
    document.querySelectorAll('.lang-toggle').forEach(function (btn) {
      btn.querySelector('.lang-cur').textContent = isEn ? 'EN' : 'ES';
      btn.querySelector('.lang-alt').textContent = isEn ? 'ES' : 'EN';
      btn.setAttribute('aria-label', ui('langSwitch'));
      btn.setAttribute('title', ui('langSwitch'));
    });
    updateThemeLabels();
    updateMenuLabel();
    updateFilterStatus();
    setupEmail();
    formatCounters(true);
    root.classList.remove('i18n-wait');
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
    if (meta) meta.setAttribute('content', currentTheme() === 'dark' ? '#060a14' : '#f3f6fb');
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
      var next = lang() === 'en' ? 'es' : 'en';
      store(LANG_KEY, next);
      applyLang(next);
      measure();
    });
  });

  /* ---------- Mobile menu ---------- */
  var nav = document.querySelector('.nav');
  var menuBtn = document.querySelector('.menu-toggle');
  function updateMenuLabel() {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-label', menuBtn.getAttribute('aria-expanded') === 'true' ? ui('menuClose') : ui('menuOpen'));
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
  function updateFilterStatus() {
    if (!statusEl) return;
    var visible = 0;
    cards.forEach(function (c) { if (!c.hidden) visible++; });
    statusEl.textContent = ui('showing').replace('{n}', visible).replace('{total}', cards.length);
  }
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      cards.forEach(function (card) {
        var cats = (card.getAttribute('data-cats') || '').split(' ');
        card.hidden = !(f === 'all' || cats.indexOf(f) !== -1);
        if (!card.hidden) card.classList.add('is-visible');
      });
      updateFilterStatus();
    });
  });

  /* ---------- E-mail (assembled at runtime to limit scraping) ---------- */
  function setupEmail() {
    document.querySelectorAll('.js-email').forEach(function (el) {
      var u = (el.getAttribute('data-u') || '').split('').reverse().join('');
      var d = (el.getAttribute('data-d') || '').split('').reverse().join('');
      if (!u || !d) return;
      el.setAttribute('href', 'mailto:' + u + '@' + d);
      var label = el.querySelector('.js-email-text');
      if (label) label.textContent = u + '@' + d;
    });
  }

  /* ---------- Motion mode (set by the inline script in <head>) ---------- */
  var anim = root.classList.contains('anim');
  var sda = root.classList.contains('sda');

  /* ---------- Images: never leave an empty frame ----------
     Lazy images get a skeleton background until they load. In static mode,
     before printing and when the gallery is about to be shown, every image
     is switched to eager so full-page views never show empty frames. */
  function markLoaded(img) { var box = img.parentElement; if (box) box.classList.add('is-loaded'); }
  document.querySelectorAll('.card-media img, .gmedia img, .zoom img').forEach(function (img) {
    if (img.complete && img.naturalWidth) markLoaded(img);
    else img.addEventListener('load', function () { markLoaded(img); }, { once: true });
  });
  function eager(scope) {
    (scope || document).querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
  }
  if (!anim) eager();
  window.addEventListener('beforeprint', function () { eager(); });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal, .terminal');
  if (anim && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Pointer spotlight ---------- */
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ==========================================================================
     Scroll scenes
     Each [data-scene] gets a progress p (0 → 1):
       pin  : from the top of the scene at the top of the viewport until its
              bottom reaches the bottom (the sticky .pin stays on screen);
       flow : while the element passes the line at 60 % of the viewport.
     With CSS scroll-driven animations (.sda) the browser animates --p itself
     and JS only reads p for the canvas, counters and the scene index.
     Reads (getBoundingClientRect) are batched before any write.
     ========================================================================== */
  var scenes = [].slice.call(document.querySelectorAll('[data-scene]')).map(function (el) {
    return { el: el, flow: el.getAttribute('data-scene') === 'flow', p: -1, top: 0, h: 0 };
  });
  var progressBar = document.querySelector('.progress');
  var indexLinks = [].slice.call(document.querySelectorAll('.scene-index a'));
  var indexTargets = indexLinks.map(function (a) { return document.getElementById(a.getAttribute('data-target')); });
  var gallery = document.querySelector('[data-gallery]');
  var gCount = gallery && gallery.querySelector('.gcount');
  var gCards = gallery ? gallery.querySelectorAll('.gcard').length : 0;
  var wide = window.matchMedia ? window.matchMedia('(min-width: 768px)') : { matches: true };
  var vh = window.innerHeight;
  var ticking = false;
  var lastActive = -1;

  function measure() {
    vh = window.innerHeight;
    if (gallery) {
      var hs = anim && wide.matches;
      gallery.classList.toggle('hs', hs);
      var track = gallery.querySelector('.gtrack');
      if (hs) {
        var dist = Math.max(0, track.scrollWidth - window.innerWidth);
        gallery.style.setProperty('--dist', dist);
        gallery.style.height = (dist + vh) + 'px';
      } else {
        gallery.style.removeProperty('--dist');
        gallery.style.height = '';
      }
    }
    /* timeline items reveal when the drawn line reaches them */
    document.querySelectorAll('[data-scene="flow"]').forEach(function (wrap) {
      var H = wrap.offsetHeight || 1;
      wrap.querySelectorAll('.tl-item').forEach(function (item) {
        var a = clamp((item.offsetTop + 18) / H, 0, .95);
        item.style.setProperty('--a', a.toFixed(3));
        item.style.setProperty('--b', Math.min(1, a + .08).toFixed(3));
      });
    });
    update();
  }

  function update() {
    ticking = false;
    var i, s, r;
    /* read */
    for (i = 0; i < scenes.length; i++) {
      r = scenes[i].el.getBoundingClientRect();
      scenes[i].top = r.top; scenes[i].h = r.height;
    }
    var docH = document.documentElement.scrollHeight - vh;
    var sp = docH > 0 ? clamp(window.scrollY / docH, 0, 1) : 0;
    var active = 0;
    for (i = 0; i < indexTargets.length; i++) {
      if (indexTargets[i] && indexTargets[i].getBoundingClientRect().top <= vh * .45) active = i;
    }
    /* compute + write */
    for (i = 0; i < scenes.length; i++) {
      s = scenes[i];
      var p;
      if (s.flow) p = (vh * .6 - s.top) / (s.h || 1);
      else p = -s.top / Math.max(s.h - vh, vh * .5);
      p = clamp(p, 0, 1);
      if (Math.abs(p - s.p) > .0004) {
        s.p = p;
        if (anim && !sda) s.el.style.setProperty('--p', p.toFixed(4));
        if (s.el.id === 'problema') counters(p);
        if (s.el === gallery && gCount) {
          var n = clamp(Math.round(p * (gCards - 1)) + 1, 1, gCards);
          var txt = (n < 10 ? '0' : '') + n + ' / ' + (gCards < 10 ? '0' : '') + gCards;
          if (gCount.textContent !== txt) gCount.textContent = txt;
        }
      }
    }
    if (progressBar && !sda) progressBar.style.setProperty('--sp', sp.toFixed(4));
    if (active !== lastActive) {
      lastActive = active;
      indexLinks.forEach(function (a, n) { if (n === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    if (bootNet) bootNet.setProgress(scenes[0] && scenes[0].el.id === 'inicio' ? scenes[0].p : 0);
    /* the gallery images are needed as soon as the horizontal scene gets close */
    if (gallery && !gallery.dataset.eager && gallery.getBoundingClientRect().top < vh * 2.5) { gallery.dataset.eager = '1'; eager(gallery); }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  /* dashboard counters in scene 1 */
  var counterEls = [].slice.call(document.querySelectorAll('[data-count]'));
  var lastCounterP = 1;
  function fmt(v, dec) {
    try { return v.toLocaleString(ui('locale') || 'es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { return v.toFixed(dec); }
  }
  function counters(p) {
    lastCounterP = p;
    counterEls.forEach(function (el) {
      var a = +el.getAttribute('data-a'), b = +el.getAttribute('data-b');
      var to = +el.getAttribute('data-count'), from = +(el.getAttribute('data-from') || 0), dec = +(el.getAttribute('data-dec') || 0);
      var k = anim ? clamp((p - a) / (b - a), 0, 1) : 1;
      k = 1 - Math.pow(1 - k, 3);
      var txt = fmt(from + (to - from) * k, dec);
      if (el.textContent !== txt) el.textContent = txt;
    });
  }
  function formatCounters() { counters(anim ? lastCounterP : 1); }

  /* ==========================================================================
     Boot canvas: particles assemble the headline, then become the network
     ========================================================================== */
  var bootNet = null;
  function bootCanvas(canvas) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    var title = document.getElementById('hero-title');
    var w = 0, h = 0, dpr = 1, nodes = [], pulses = [], parts = [], raf = 0, last = 0, t0 = 0;
    var onScreen = true, pointer = null, col = {}, prog = 0, LINK = 150;
    var formDone = !anim;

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
      var count = Math.max(24, Math.min(90, Math.round(w * h / 16000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({ x: rand(0, w), y: rand(0, h), vx: rand(-.12, .12), vy: rand(-.12, .12),
          r: Math.random() < .12 ? rand(2.4, 3.2) : rand(1, 1.9), hub: Math.random() < .12, ox: 0, oy: 0 });
      }
      pulses = [];
    }
    /* sample the real headline: every word is drawn where the browser laid it out */
    function sampleTitle() {
      if (!title || formDone) return;
      var cr = canvas.getBoundingClientRect();
      var off = document.createElement('canvas');
      off.width = Math.ceil(w); off.height = Math.ceil(h);
      var o = off.getContext('2d');
      o.fillStyle = '#fff'; o.textBaseline = 'middle';
      var walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT, null);
      var node, range = document.createRange();
      while ((node = walker.nextNode())) {
        var cs = getComputedStyle(node.parentElement);
        o.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        var re = /\S+/g, m;
        while ((m = re.exec(node.data))) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          var rr = range.getBoundingClientRect();
          if (!rr.width) continue;
          o.fillText(m[0], rr.left - cr.left, rr.top - cr.top + rr.height * .52);
        }
      }
      var data = o.getImageData(0, 0, off.width, off.height).data;
      var fs = parseFloat(getComputedStyle(title).fontSize) || 48;
      var step = Math.max(3, Math.round(fs / 13));
      var pts = [];
      for (var y = 0; y < off.height; y += step) {
        for (var x = 0; x < off.width; x += step) {
          if (data[(y * off.width + x) * 4 + 3] > 140) pts.push(x, y);
        }
      }
      var max = w < 700 ? 650 : 1500, n = pts.length / 2, keep = Math.min(1, max / n);
      var tr = title.getBoundingClientRect();
      parts = [];
      for (var i = 0; i < n; i++) {
        if (Math.random() > keep) continue;
        var tx = pts[i * 2], ty = pts[i * 2 + 1];
        var a = Math.random() * 6.2832, d = rand(.35, 1.1) * Math.max(w, h);
        parts.push({ tx: tx, ty: ty, sx: tx + Math.cos(a) * d, sy: ty + Math.sin(a) * d * .6,
          delay: rand(0, .35), hue: clamp((tx - (tr.left - cr.left)) / (tr.width || 1), 0, 1) });
      }
    }
    function ease(k) { return 1 - Math.pow(1 - k, 3); }
    function spawnPulse() {
      var a = nodes[(Math.random() * nodes.length) | 0], best = null, bd = LINK;
      for (var i = 0; i < nodes.length; i++) {
        var b = nodes[i]; if (b === a) continue;
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < bd && Math.random() < .6) { bd = d; best = b; }
      }
      if (best) pulses.push({ a: a, b: best, t: 0, s: rand(.006, .014), alt: Math.random() < .3 });
    }
    function drawParticles(el) {
      /* 0 → 1.5 s: fly in; 1.5 → 2.6 s: fade out while the real headline appears */
      var fade = clamp((el - 1.6) / 1.0, 0, 1);
      if (fade >= 1) { parts = []; formDone = true; return; }
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var k = ease(clamp((el - p.delay) / 1.15, 0, 1));
        var x = p.sx + (p.tx - p.sx) * k, y = p.sy + (p.ty - p.sy) * k;
        var c = p.hue < .45 ? col.node : (p.hue < .75 ? '56,189,248' : col.alt);
        ctx.fillStyle = 'rgba(' + c + ',' + ((.35 + .65 * k) * (1 - fade)).toFixed(3) + ')';
        ctx.fillRect(x - 1, y - 1, 2.2, 2.2);
      }
    }
    function draw(step, el) {
      ctx.clearRect(0, 0, w, h);
      var i, j, a, b, d, al;
      var spread = prog * prog;
      var cx = w / 2, cy = h / 2;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (step) {
          a.x += a.vx * step; a.y += a.vy * step;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        /* while scrolling the first scene the network expands outwards */
        a.ox = (a.x - cx) * spread * .9; a.oy = (a.y - cy) * spread * .9;
      }
      var netAlpha = formDone ? 1 : clamp((el - 1.2) / 1.2, .25, 1);
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        var ax = a.x + a.ox, ay = a.y + a.oy;
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          var bx = b.x + b.ox, by = b.y + b.oy;
          d = Math.abs(ax - bx) + Math.abs(ay - by);
          if (d > LINK * 1.3) continue;
          d = Math.hypot(ax - bx, ay - by);
          if (d < LINK) {
            al = (1 - d / LINK) * .28 * netAlpha;
            ctx.strokeStyle = 'rgba(' + col.line + ',' + al.toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
        }
        if (pointer) {
          d = Math.hypot(ax - pointer.x, ay - pointer.y);
          if (d < 180) {
            ctx.strokeStyle = 'rgba(' + col.node + ',' + ((1 - d / 180) * .45).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        ctx.fillStyle = 'rgba(' + (a.hub ? col.node : col.line) + ',' + ((a.hub ? .9 : .55) * netAlpha).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(a.x + a.ox, a.y + a.oy, a.r, 0, 6.2832); ctx.fill();
        if (a.hub) {
          ctx.strokeStyle = 'rgba(' + col.node + ',' + (.25 * netAlpha).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(a.x + a.ox, a.y + a.oy, a.r + 5, 0, 6.2832); ctx.stroke();
        }
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var p = pulses[i];
        if (step) p.t += p.s * step;
        if (p.t >= 1) { pulses.splice(i, 1); continue; }
        var x = p.a.x + p.a.ox + (p.b.x + p.b.ox - p.a.x - p.a.ox) * p.t, y = p.a.y + p.a.oy + (p.b.y + p.b.oy - p.a.y - p.a.oy) * p.t;
        var c = p.alt ? col.alt : col.node;
        ctx.fillStyle = 'rgba(' + c + ',.18)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + c + ',1)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.2832); ctx.fill();
      }
      if (!formDone && parts.length) drawParticles(el);
    }
    function frame(ts) {
      raf = 0;
      if (!onScreen || document.hidden) return;
      if (!t0) t0 = ts;
      var step = last ? Math.min(3, (ts - last) / 16.7) : 1;
      last = ts;
      if (pulses.length < 14 && Math.random() < .08 * step) spawnPulse();
      draw(step, (ts - t0) / 1000);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && anim) { last = 0; raf = requestAnimationFrame(frame); } }
    function staticFrame() {
      for (var k = 0; k < 10; k++) spawnPulse();
      pulses.forEach(function (p) { p.t = Math.random() * .9; });
      draw(0, 99);
    }

    readColors(); build();
    if (anim) { sampleTitle(); start(); } else { staticFrame(); }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { build(); if (anim) start(); else staticFrame(); }, 150);
    });
    new MutationObserver(function () { readColors(); if (!anim) draw(0, 99); })
      .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen) start();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    if (anim) {
      var host = canvas.closest('.scene') || canvas;
      host.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      });
      host.addEventListener('pointerleave', function () { pointer = null; });
    }
    return { setProgress: function (p) { prog = p; } };
  }

  /* ---------- Lightbox (case galleries + real screenshots on the home page) ---------- */
  var dialog = document.querySelector('.lightbox');
  function openers() { return document.querySelectorAll('.zoom, .shot-btn'); }
  function srcOf(btn) {
    if (btn.classList.contains('shot-btn')) return { src: btn.getAttribute('data-shot'), alt: btn.getAttribute('data-cap') || '', cap: btn.getAttribute('data-cap') || '' };
    var img = btn.querySelector('img');
    var cap = btn.closest('figure') && btn.closest('figure').querySelector('figcaption');
    return { src: img.currentSrc || img.getAttribute('src'), alt: img.getAttribute('alt'), cap: cap ? cap.textContent : '' };
  }
  if (dialog && typeof dialog.showModal === 'function') {
    var dImg = dialog.querySelector('img');
    var dCap = dialog.querySelector('p');
    var dClose = dialog.querySelector('.lightbox-close');
    var opener = null;
    openers().forEach(function (btn) {
      btn.addEventListener('click', function () {
        var s = srcOf(btn);
        opener = btn;
        dImg.src = s.src; dImg.alt = s.alt; dCap.textContent = s.cap;
        dialog.showModal();
        dClose.focus();
      });
    });
    dClose.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { if (opener) opener.focus(); });
  } else {
    openers().forEach(function (btn) {
      btn.addEventListener('click', function () { window.open(srcOf(btn).src, '_blank', 'noopener'); });
    });
  }

  /* ---------- Init ---------- */
  var qTheme = (search.match(/[?&]theme=(light|dark)\b/) || [])[1];
  if (qTheme) root.setAttribute('data-theme', qTheme);
  var qLang = (search.match(/[?&]lang=(en|es)\b/) || [])[1];
  applyLang(qLang || (read(LANG_KEY) === 'en' ? 'en' : 'es'));

  var canvas = document.querySelector('.net-canvas');
  if (canvas) bootNet = bootCanvas(canvas);

  measure();
  window.addEventListener('scroll', onScroll, { passive: true });
  var rT;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(measure, 120); });
  if (wide.addEventListener) wide.addEventListener('change', measure);
  window.addEventListener('load', measure);
})();
