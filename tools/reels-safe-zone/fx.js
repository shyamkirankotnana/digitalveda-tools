/* SAFE ZONE CHECK: motion layer. Every function is safe to call when a CDN failed. MIT. */
/* global gsap, ScrollTrigger, Lenis, anime */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  var hasAnime = typeof window.anime === 'function';
  var lenis = null;

  if (!hasAnime) document.documentElement.classList.add('no-anime');

  function initScroll() {
    if (hasST) gsap.registerPlugin(ScrollTrigger);
    if (reduced || typeof window.Lenis === 'undefined' || !hasGsap) return;
    try {
      lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
      if (hasST) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      // In-page anchors go through Lenis.
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a) return;
        var target = document.querySelector(a.getAttribute('href'));
        if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -10 }); }
      });
    } catch (err) { lenis = null; }
  }

  function initReveals() {
    if (!hasST || reduced) return;
    var items = gsap.utils.toArray('[data-pop]');
    items.forEach(function (el) { el.dataset.rot = el.dataset.rot || ((Math.random() * 6 - 3).toFixed(1)); });
    gsap.set(items, { opacity: 0, y: 40, scale: 0.85 });
    ScrollTrigger.batch(items, {
      start: 'top 92%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.09, overwrite: true,
          onComplete: function () { batch.forEach(function (el) { el.style.transform = ''; }); } });
      }
    });
    // Parallax sky layers.
    gsap.utils.toArray('[data-parallax]').forEach(function (el) {
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.3;
      gsap.to(el, { yPercent: speed * 60, ease: 'none',
        scrollTrigger: { trigger: el.closest('section'), start: 'top top', end: 'bottom top', scrub: true } });
    });
  }

  function initStory() {
    var steps = document.querySelectorAll('.story-step');
    var layers = document.querySelectorAll('.story-layer');
    if (!hasST || reduced) {
      steps.forEach(function (s) { s.classList.add('active'); });
      return;
    }
    gsap.set(layers, { opacity: 0, scale: 0.9, transformOrigin: '50% 50%' });
    var tl = gsap.timeline({
      scrollTrigger: { trigger: '#story', start: 'top top', end: '+=220%', scrub: 0.6, pin: '.story-pin', anticipatePin: 1 }
    });
    layers.forEach(function (layer, i) {
      tl.to(layer, { opacity: 1, scale: 1, duration: 1, ease: 'back.out(2)',
        onStart: function () { setActive(i); }, onReverseComplete: function () { setActive(i - 1); } });
      tl.to({}, { duration: 0.5 });
    });
    function setActive(n) { steps.forEach(function (s, j) { s.classList.toggle('active', j <= n); }); }
  }

  function bindKeys() {
    document.addEventListener('pointerdown', function (e) {
      var k = e.target.closest && e.target.closest('.key');
      if (!k || k.disabled) return;
      k.classList.add('is-pressed');
      if (hasAnime && !reduced) { anime.remove(k); anime({ targets: k, scale: 0.94, duration: 90, easing: 'easeOutQuad' }); }
    });
    function release(e) {
      var pressed = document.querySelectorAll('.key.is-pressed');
      pressed.forEach(function (k) {
        k.classList.remove('is-pressed');
        if (hasAnime && !reduced) { anime.remove(k); anime({ targets: k, scale: [0.94, 1], duration: 700, easing: 'spring(1, 90, 9, 0)', complete: function () { k.style.transform = ''; } }); }
      });
    }
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
  }

  function count(el, to, suffix) {
    suffix = suffix || '';
    if (!hasAnime || reduced) { el.textContent = to + suffix; return; }
    var from = parseInt(el.textContent, 10);
    if (isNaN(from)) from = 0;
    var o = { v: from };
    anime.remove(o);
    anime({ targets: o, v: to, round: 1, duration: 650, easing: 'easeOutExpo', update: function () { el.textContent = o.v + suffix; } });
  }

  function confetti(origin) {
    if (reduced) return;
    var r = origin.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var colors = ['#FF3D81', '#FFC93C', '#00C9A7', '#3FA9F5', '#FF7A1A', '#FFF3DC'];
    var pieces = [];
    for (var i = 0; i < 30; i++) {
      var p = document.createElement('div');
      p.className = 'confetti-piece';
      p.style.left = cx + 'px'; p.style.top = cy + 'px';
      p.style.background = colors[i % colors.length];
      document.body.appendChild(p);
      pieces.push(p);
    }
    if (!hasAnime) { setTimeout(function () { pieces.forEach(function (p) { p.remove(); }); }, 50); return; }
    anime({
      targets: pieces,
      translateX: function () { return anime.random(-180, 180); },
      translateY: [{ value: function () { return anime.random(-220, -60); }, duration: 500, easing: 'easeOutQuad' },
        { value: function () { return anime.random(120, 320); }, duration: 900, easing: 'easeInQuad' }],
      rotate: function () { return anime.random(-540, 540); },
      opacity: [{ value: 1, duration: 900 }, { value: 0, duration: 500 }],
      delay: anime.stagger(8),
      complete: function () { pieces.forEach(function (p) { p.remove(); }); }
    });
  }

  function stamp(el) {
    el.classList.add('show');
    if (!hasAnime || reduced) return;
    anime.remove(el);
    anime({ targets: el, scale: [3, 1], rotate: [-28, -10], opacity: [0, 1], translateX: ['-50%', '-50%'], translateY: ['-50%', '-50%'],
      duration: 520, easing: 'easeOutBack' });
    var phone = document.getElementById('phone');
    if (phone) anime({ targets: phone, translateX: [0, -6, 6, -3, 0], duration: 320, delay: 260, easing: 'linear' });
  }

  function unstamp(el) {
    if (hasAnime) anime.remove(el);
    el.classList.remove('show');
    el.style.opacity = '';
  }

  // Arcade shutters: each band rolls in from its own edge.
  function shutters(container) {
    if (!hasGsap || reduced) return;
    var origins = { top: ['scaleY', '50% 0%'], bottom: ['scaleY', '50% 100%'], left: ['scaleX', '0% 50%'], right: ['scaleX', '100% 50%'] };
    var els = container.querySelectorAll('.band');
    els.forEach(function (b, i) {
      var o = origins[b.dataset.side];
      var from = { transformOrigin: o[1] }; from[o[0]] = 0;
      var to = { duration: 0.55, ease: 'bounce.out', delay: i * 0.06 }; to[o[0]] = 1;
      gsap.fromTo(b, from, to);
    });
    var safe = container.querySelector('.safe-outline');
    if (safe) gsap.fromTo(safe, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.4, delay: 0.3, ease: 'back.out(2)' });
  }

  function wiggle(el) {
    if (!hasAnime || reduced || !el) return;
    anime.remove(el);
    anime({ targets: el, rotate: [0, -4, 4, -2, 0], duration: 420, easing: 'easeInOutSine' });
  }

  function init() {
    try { initScroll(); initReveals(); initStory(); } catch (e) { /* motion is optional */ }
    bindKeys();
  }

  window.FX = {
    reduced: reduced, init: init, count: count, confetti: confetti, stamp: stamp, unstamp: unstamp,
    shutters: shutters, wiggle: wiggle,
    refresh: function () { if (hasST) ScrollTrigger.refresh(); }
  };
})();
