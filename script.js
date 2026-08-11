/* ============================================================
   AFTERCARE — motion
   Lenis (smooth scroll) + GSAP ScrollTrigger + SplitText
   ============================================================ */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine   = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* year */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- failsafe --------------------------------------
     CSS hides animated elements. If GSAP didn't load (blocked
     CDN, offline, old browser) we must reveal everything or the
     page looks empty. This runs before anything else.
  ----------------------------------------------------------- */
  function revealAll() {
    document.querySelectorAll('[data-fade],[data-split],[data-split-lines]')
      .forEach(function (el) { el.style.opacity = 1; });
  }

  if (typeof window.gsap === 'undefined' || reduce) {
    revealAll();
    initCounters(true);
    initNav();
    initMarqueeFallback();
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  var ST = window.ScrollTrigger;
  var hasSplit = typeof window.SplitText !== 'undefined';

  /* ---------- smooth scroll (Lenis) ------------------------- */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.6
    });

    lenis.on('scroll', ST.update);

    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    // anchor links go through Lenis so easing stays consistent
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id === '#') return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -70, duration: 1.15 });
      });
    });
  }

  /* ---------- nav ------------------------------------------- */
  function initNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var stuck = false;
    function check() {
      var s = window.scrollY > 24;
      if (s !== stuck) { nav.classList.toggle('is-stuck', s); stuck = s; }
    }
    check();
    window.addEventListener('scroll', check, { passive: true });
  }
  initNav();

  /* ---------- hero headline --------------------------------- */
  var hero = document.querySelector('[data-split]');
  if (hero) {
    gsap.set(hero, { opacity: 1 });

    if (hasSplit) {
      var split = new window.SplitText(hero, {
        type: 'lines',
        linesClass: 'split-line'
      });
      // wrap each line so it can slide out of an overflow-hidden mask
      var inners = split.lines.map(function (line) {
        var span = document.createElement('span');
        span.style.display = 'block';
        while (line.firstChild) span.appendChild(line.firstChild);
        line.appendChild(span);
        return span;
      });

      gsap.from(inners, {
        yPercent: 115,
        duration: 1.15,
        ease: 'expo.out',
        stagger: 0.075,
        delay: 0.15
      });
    } else {
      gsap.from(hero, { y: 30, opacity: 0, duration: 1, ease: 'expo.out' });
    }
  }

  /* ---------- section titles -------------------------------- */
  document.querySelectorAll('[data-split-lines]').forEach(function (el) {
    gsap.set(el, { opacity: 1 });

    if (!hasSplit) {
      gsap.from(el, {
        y: 26, opacity: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 82%' }
      });
      return;
    }

    var s = new window.SplitText(el, { type: 'lines', linesClass: 'split-line' });
    var inner = s.lines.map(function (line) {
      var span = document.createElement('span');
      span.style.display = 'block';
      while (line.firstChild) span.appendChild(line.firstChild);
      line.appendChild(span);
      return span;
    });

    gsap.from(inner, {
      yPercent: 112,
      duration: 1.05,
      ease: 'expo.out',
      stagger: 0.07,
      scrollTrigger: { trigger: el, start: 'top 84%' }
    });
  });

  /* ---------- generic fades --------------------------------- */
  // group siblings so they stagger together rather than one by one
  var groups = new Map();
  document.querySelectorAll('[data-fade]').forEach(function (el) {
    var key = el.parentElement;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  });

  groups.forEach(function (els) {
    gsap.fromTo(els,
      { opacity: 0, y: 26 },
      {
        opacity: 1, y: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.09,
        scrollTrigger: { trigger: els[0], start: 'top 88%' }
      }
    );
  });

  /* ---------- counters -------------------------------------- */
  function initCounters(instant) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseInt(el.dataset.count, 10);
      var pre = el.dataset.prefix || '';
      var suf = el.dataset.suffix || '';

      function render(v) {
        el.textContent = pre + Math.round(v).toLocaleString('en-US') + suf;
      }

      if (instant) { render(target); return; }

      var obj = { v: 0 };
      gsap.to(obj, {
        v: target,
        duration: 1.9,
        ease: 'expo.out',
        onUpdate: function () { render(obj.v); },
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
  }
  initCounters(false);

  /* ---------- parallax blobs -------------------------------- */
  document.querySelectorAll('[data-para]').forEach(function (el) {
    var amt = parseFloat(el.dataset.para) || 0.15;
    gsap.to(el, {
      yPercent: amt * 100,
      ease: 'none',
      scrollTrigger: {
        trigger: el.closest('section') || el,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });
  });

  /* ---------- marquee (scroll-velocity reactive) ------------ */
  var track = document.getElementById('marquee');
  if (track) {
    var base = -0.55;          // px per frame at rest
    var x = 0;
    var half = track.scrollWidth / 2;
    var boost = 0;

    ST.create({
      onUpdate: function (self) {
        boost = self.getVelocity() / -260;
        boost = Math.max(-22, Math.min(22, boost));
      }
    });

    gsap.ticker.add(function () {
      x += base + boost * 0.25;
      boost *= 0.92;
      if (half && x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    });

    window.addEventListener('resize', function () { half = track.scrollWidth / 2; });
  }

  function initMarqueeFallback() {
    var t = document.getElementById('marquee');
    if (!t) return;
    t.style.animation = 'none';
  }

  /* ---------- steps rail ------------------------------------ */
  var rail = document.getElementById('railFill');
  var steps = document.getElementById('steps');
  if (rail && steps) {
    gsap.fromTo(rail, { height: '0%' }, {
      height: '100%',
      ease: 'none',
      scrollTrigger: {
        trigger: steps,
        start: 'top 72%',
        end: 'bottom 72%',
        scrub: 0.6
      }
    });
  }

  /* ---------- transform section ----------------------------- */
  var stage = document.getElementById('transform-stage');
  if (stage) {
    var phone = stage.querySelector('.phone');
    var post  = stage.querySelector('.post');
    var arrow = stage.querySelector('.tf-arrow');

    var tl = gsap.timeline({
      scrollTrigger: { trigger: stage, start: 'top 76%' }
    });

    tl.from(phone, {
        opacity: 0, y: 44, rotateY: -14, rotateZ: -3,
        duration: 1.2, ease: 'expo.out'
      })
      .from(arrow, {
        opacity: 0, scaleX: 0.4, transformOrigin: 'left center',
        duration: .8, ease: 'expo.out'
      }, '-=0.65')
      .from(post, {
        opacity: 0, y: 44, rotateY: 14, rotateZ: 3,
        duration: 1.2, ease: 'expo.out'
      }, '-=0.7');

    // slow counter-drift so the two mockups feel alive
    if (!reduce) {
      gsap.to(phone, {
        yPercent: -5, ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true }
      });
      gsap.to(post, {
        yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
  }

  /* ---------- pointer tilt ---------------------------------- */
  if (fine) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var wrapEl = el.parentElement;
      wrapEl.style.perspective = '1100px';

      wrapEl.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(el, {
          rotateY: px * 11,
          rotateX: -py * 9,
          duration: 0.7,
          ease: 'power2.out',
          transformPerspective: 1100
        });
      });

      wrapEl.addEventListener('mouseleave', function () {
        gsap.to(el, { rotateY: 0, rotateX: 0, duration: 1, ease: 'expo.out' });
      });
    });

    /* magnetic buttons */
    document.querySelectorAll('[data-magnet]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        gsap.to(btn, {
          x: ((e.clientX - r.left) / r.width - 0.5) * 9,
          y: ((e.clientY - r.top) / r.height - 0.5) * 6,
          duration: 0.5, ease: 'power2.out'
        });
      });
      btn.addEventListener('mouseleave', function () {
        gsap.to(btn, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,0.4)' });
      });
    });
  }

  /* ---------- FAQ height animation -------------------------- */
  document.querySelectorAll('.qa').forEach(function (qa) {
    var body = qa.querySelector('.qa__body');
    var sum = qa.querySelector('summary');

    sum.addEventListener('click', function (e) {
      e.preventDefault();

      if (qa.open) {
        gsap.to(body, {
          height: 0, opacity: 0, duration: .4, ease: 'power2.inOut',
          onComplete: function () { qa.open = false; body.style.height = ''; }
        });
      } else {
        qa.open = true;
        gsap.fromTo(body,
          { height: 0, opacity: 0 },
          {
            height: 'auto', opacity: 1, duration: .55, ease: 'expo.out',
            onComplete: function () { body.style.height = ''; ST.refresh(); }
          }
        );
      }
    });
  });

  /* recalc once fonts have settled */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ST.refresh(); });
  }
  window.addEventListener('load', function () { ST.refresh(); });

})();
