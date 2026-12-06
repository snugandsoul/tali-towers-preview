/* Tali Towers website: menu, opening sequence, turning questions, counters, scroll reveal. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // Scroll reveal (only when JavaScript runs, so nothing is ever hidden without it)
  var targets = document.querySelectorAll('.section-head, .figure, .practice, .case, .principles li, .practice-detail, .leader, .contact-grid > *, .cta-band h2');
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
