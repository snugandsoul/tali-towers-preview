/* Tali Towers website: menu, opening sequence, turning questions, counters, scroll reveal. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer logo: build the tower when it scrolls into view
  var fl = document.querySelector('.foot-logo');
  if (fl) {
    if ('IntersectionObserver' in window && !reduce) {
      var fio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { fl.classList.add('play'); fio.disconnect(); } });
      }, { threshold: 0.6 });
      fio.observe(fl);
    } else { fl.classList.add('play'); }
  }

  // Mobile menu
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('nav');
  if (btn && nav) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
  });

  // Opening sequence (home page, once per visit)
  var intro = document.getElementById('intro');
  function endIntro() {
    if (!intro || intro.classList.contains('done')) return;
    intro.classList.add('done');
    root.classList.remove('intro-on');
    try { sessionStorage.setItem('tt-intro', '1'); } catch (e) {}
    setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 1000);
  }
  if (intro) {
    if (!root.classList.contains('intro-on')) { intro.parentNode.removeChild(intro); intro = null; }
    else {
      setTimeout(endIntro, 3900);
      intro.addEventListener('click', endIntro);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') endIntro(); });
    }
  }

  // The question that turns
  var turning = document.querySelector('.turning span');
  if (turning && !reduce) {
    var qs = JSON.parse(turning.parentNode.getAttribute('data-questions') || '[]'), i = 0;
    setInterval(function () {
      if (document.hidden || qs.length < 2) return;
      turning.classList.add('out');
      setTimeout(function () {
        i = (i + 1) % qs.length;
        turning.textContent = qs[i];
        turning.classList.remove('out'); turning.classList.add('in');
        requestAnimationFrame(function () { requestAnimationFrame(function () { turning.classList.remove('in'); }); });
      }, 600);
    }, 5200);
  }

  // Count-up figures
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-to')), dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var pre = el.getAttribute('data-pre') || '', post = el.getAttribute('data-post') || '';
    if (reduce || isNaN(to)) return;
    var t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (to * e).toFixed(dec) + post;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Home page: full-screen scenes, each animated as it arrives
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  if (scenes.length && 'IntersectionObserver' in window) {
    root.classList.add('scenes-on');
    if (!location.hash) { window.scrollTo(0, 0); window.addEventListener('load', function () { window.scrollTo(0, 0); }); }
    var rail = document.querySelector('.rail'), bar = document.querySelector('.progress span'),
        counter = document.querySelector('.counter b');
    var setActive = function (sc) {
      var i = scenes.indexOf(sc);
      scenes.forEach(function (s) { if (s !== sc) s.classList.remove('active'); });
      if (!sc.classList.contains('active')) {
        sc.classList.add('active');
        if (!reduce) sc.querySelectorAll('[data-to]').forEach(countUp);
      }
      if (bar) bar.style.setProperty('--p', (i + 1) / scenes.length);
      if (counter) counter.textContent = ('0' + (i + 1)).slice(-2);
      if (rail) {
        rail.querySelectorAll('a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-for') === sc.id); });
        rail.classList.toggle('dark', /manifesto|record|finale/.test(sc.className));
      }
      document.dispatchEvent(new CustomEvent('scenechange', { detail: sc }));
    };
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target); });
    }, { rootMargin: '-48% 0px -48% 0px', threshold: 0 });
    scenes.forEach(function (s) { sio.observe(s); });
    // Desktop keyboard: arrows move a whole scene
    document.addEventListener('keydown', function (e) {
      if (root.classList.contains('intro-on') || /input|textarea|select|button/i.test((e.target || {}).tagName || '')) return;
      var cur = scenes.indexOf(document.querySelector('.scene.active')), to = null;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') to = cur + 1;
      if (e.key === 'ArrowUp' || e.key === 'PageUp') to = cur - 1;
      if (to === null || to < 0 || to >= scenes.length) return;
      e.preventDefault();
      scenes[to].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  // Practice panel: tabs, cycling on their own until the visitor chooses
  var pt = document.querySelector('.pt');
  if (pt) {
    var tabs = Array.prototype.slice.call(pt.querySelectorAll('[role=tab]')), timer = pt.querySelector('.pt-timer span'),
        cycle = null, chosen = false, ptScene = pt.closest('.scene');
    var show = function (n, focus) {
      tabs.forEach(function (t, k) {
        var on = k === n;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tabs[n].focus();
      if (window.innerWidth <= 980) tabs[n].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    };
    var restartTimer = function () { if (!timer) return; timer.classList.remove('run'); void timer.offsetWidth; if (!chosen && !reduce) timer.classList.add('run'); };
    var stop = function () { clearInterval(cycle); cycle = null; if (timer) timer.classList.remove('run'); };
    var start = function () {
      if (chosen || reduce || cycle) return;
      restartTimer();
      cycle = setInterval(function () {
        if (document.hidden) return;
        var cur = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
        show((cur + 1) % tabs.length); restartTimer();
      }, 6000);
    };
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { chosen = true; stop(); show(k); });
      t.addEventListener('keydown', function (e) {
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return; e.preventDefault(); e.stopPropagation(); chosen = true; stop(); show((k + d + tabs.length) % tabs.length, true);
      });
    });
    document.addEventListener('scenechange', function (e) { if (e.detail === ptScene) start(); else stop(); });
  }

  // Scroll reveal on the inner pages (only when JavaScript runs, so nothing is ever hidden without it)
  var targets = Array.prototype.filter.call(
    document.querySelectorAll('.section-head, .figure, .practice, .case, .principles li, .practice-detail, .leader, .contact-grid > *, .cta-band h2'),
    function (el) { return !el.closest('.scene'); });
  if (!('IntersectionObserver' in window) || reduce) {
    document.querySelectorAll('[data-to]').forEach(function (el) { el.textContent = el.getAttribute('data-final'); });
    return;
  }
  targets.forEach(function (el) {
    var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
    el.style.setProperty('--d', Math.min(sib, 5) * 90 + 'ms');
    el.classList.add('reveal');
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('seen');
      en.target.querySelectorAll('[data-to]').forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  targets.forEach(function (el) { io.observe(el); });
})();
