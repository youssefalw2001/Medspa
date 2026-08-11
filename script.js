/* ============================================================
   AFTERCARE — interactions
   Vanilla JS. No dependencies. No build step.
   ============================================================ */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- year ------------------------------------------ */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- hero line reveal ------------------------------ */
  var heroTitle = document.querySelector('.hero__title');
  if (heroTitle) {
    requestAnimationFrame(function () {
      setTimeout(function () { heroTitle.classList.add('is-in'); }, 120);
    });
  }

  /* ---------- sticky nav ------------------------------------ */
  var nav = document.getElementById('nav');
  var lastStuck = false;
  function onScrollNav() {
    var stuck = window.scrollY > 24;
    if (stuck !== lastStuck) {
      nav.classList.toggle('is-stuck', stuck);
      lastStuck = stuck;
    }
  }
  if (nav) {
    onScrollNav();
    window.addEventListener('scroll', onScrollNav, { passive: true });
  }

  /* ---------- scroll reveal --------------------------------- */
  var revealEls = document.querySelectorAll('.reveal');

  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = parseInt(el.dataset.delay || '0', 10);
        setTimeout(function () { el.classList.add('is-in'); }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- number counters ------------------------------- */
  var figs = document.querySelectorAll('[data-count]');

  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function formatNum(n, prefix, suffix) {
    return prefix + n.toLocaleString('en-US') + suffix;
  }

  function runCount(el) {
    var target = parseInt(el.dataset.count, 10);
    var prefix = el.dataset.prefix || '';
    var suffix = el.dataset.suffix || '';
    var isYear = target > 1900 && target < 2200 && !prefix && !suffix;
    var duration = 1700;
    var start = null;

    if (reduce) {
      el.textContent = isYear ? String(target) : formatNum(target, prefix, suffix);
      return;
    }

    function tick(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var val = Math.round(target * easeOutExpo(p));
      el.textContent = isYear ? String(val) : formatNum(val, prefix, suffix);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCount(entry.target);
        cio.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    figs.forEach(function (el) { cio.observe(el); });
  } else {
    figs.forEach(runCount);
  }

  /* ---------- cursor spotlight ------------------------------ */
  var spot = document.querySelector('.spotlight');
  if (spot && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var sx = window.innerWidth / 2, sy = window.innerHeight / 2;
    var cx = sx, cy = sy;
    var running = false;

    document.addEventListener('mousemove', function (e) {
      sx = e.clientX; sy = e.clientY;
      if (!document.body.classList.contains('has-cursor')) {
        document.body.classList.add('has-cursor');
      }
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });

    function loop() {
      cx += (sx - cx) * 0.085;
      cy += (sy - cy) * 0.085;
      spot.style.transform = 'translate3d(' + (cx - 416) + 'px,' + (cy - 416) + 'px,0)';
      if (Math.abs(sx - cx) > 0.4 || Math.abs(sy - cy) > 0.4) {
        requestAnimationFrame(loop);
      } else {
        running = false;
      }
    }
  }

  /* ---------- magnetic buttons ------------------------------ */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.btn').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var mx = (e.clientX - r.left) / r.width - 0.5;
        var my = (e.clientY - r.top) / r.height - 0.5;
        btn.style.transform = 'translate(' + (mx * 5).toFixed(2) + 'px,' + (my * 4).toFixed(2) + 'px)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* ---------- before / after compare ----------------------- */
  var compare = document.getElementById('compare');
  var pane = document.getElementById('comparePane');
  var handle = document.getElementById('compareHandle');

  if (compare && pane && handle) {
    var dragging = false;

    function setPos(pct) {
      pct = Math.max(2, Math.min(98, pct));
      pane.style.width = pct + '%';
      handle.style.left = pct + '%';
      handle.setAttribute('aria-valuenow', Math.round(pct));
    }

    function fromEvent(e) {
      var r = compare.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      setPos((x / r.width) * 100);
    }

    function down(e) {
      dragging = true;
      compare.style.cursor = 'grabbing';
      fromEvent(e);
    }
    function move(e) {
      if (!dragging) return;
      if (e.cancelable) e.preventDefault();
      fromEvent(e);
    }
    function up() {
      dragging = false;
      compare.style.cursor = '';
    }

    compare.addEventListener('mousedown', down);
    window.addEventListener('mousemove', move, { passive: false });
    window.addEventListener('mouseup', up);

    compare.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);

    handle.addEventListener('keydown', function (e) {
      var cur = parseFloat(handle.getAttribute('aria-valuenow')) || 50;
      if (e.key === 'ArrowLeft') { setPos(cur - 4); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setPos(cur + 4); e.preventDefault(); }
    });

    /* gentle intro nudge so people notice it's draggable */
    if (!reduce && 'IntersectionObserver' in window) {
      var nudged = false;
      var nio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || nudged) return;
          nudged = true;
          var t0 = null;
          function anim(ts) {
            if (t0 === null) t0 = ts;
            var p = Math.min((ts - t0) / 1400, 1);
            var eased = easeOutExpo(p);
            setPos(50 + Math.sin(eased * Math.PI) * 14);
            if (p < 1) requestAnimationFrame(anim);
            else setPos(50);
          }
          setTimeout(function () { requestAnimationFrame(anim); }, 400);
          nio.unobserve(entry.target);
        });
      }, { threshold: 0.45 });
      nio.observe(compare);
    }
  }

})();
