/* Skin Care by Cis · propuesta. GSAP + ScrollTrigger + Lenis (solo escritorio con puntero fino). */
(function () {
  'use strict';

  var html = document.documentElement;
  html.setAttribute('data-app', 'on');

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;

  /* Menu movil: aria-expanded, cierre con Esc. Va antes de GSAP para que funcione aunque falle. */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) menu.setAttribute('data-open', ''); else menu.removeAttribute('data-open');
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });

  /* Partir el titular en palabras (solo con JS; sin JS el h1 es texto normal). */
  function splitWords(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) {
          walk(c);
        }
      });
    })(el);
  }
  var title = document.querySelector('[data-split]');
  if (title) splitWords(title);

  if (!window.gsap || !window.ScrollTrigger) {
    html.classList.remove('js', 'fx');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  var fx = html.classList.contains('fx');

  /* Lenis solo en escritorio con puntero fino y sin reduccion de movimiento. */
  if (!reduce && fine && window.Lenis) {
    var lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* Entrada del titular, una sola vez. */
  if (fx && title) {
    /* GSAP es el unico dueño del transform de las palabras: sin CSS de estado oculto (leeria el 110% como base). */
    var words = title.querySelectorAll('.wi');
    gsap.set(words, { yPercent: 110 });
    gsap.to(words, { yPercent: 0, duration: 1.1, ease: 'power3.out', stagger: 0.06, delay: 0.15 });
  }

  /* Hero con profundidad: parallax por puntero y por scroll en capas, marca con inclinacion. */
  if (fx) {
    var layers = gsap.utils.toArray('.hero-art .layer');
    layers.forEach(function (layer) {
      var depth = parseFloat(layer.getAttribute('data-depth')) || 20;
      gsap.to(layer, {
        yPercent: -depth / 4, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });
    if (fine) {
      var brand = document.querySelector('.brand-cut');
      var qbx = gsap.quickTo(brand, 'rotationY', { duration: 0.9, ease: 'power3' });
      var qbxr = gsap.quickTo(brand, 'rotationX', { duration: 0.9, ease: 'power3' });
      var lq = layers.map(function (layer) {
        return {
          el: layer,
          d: parseFloat(layer.getAttribute('data-depth')) || 20,
          x: gsap.quickTo(layer, 'x', { duration: 1, ease: 'power3' }),
          y: gsap.quickTo(layer, 'y', { duration: 1, ease: 'power3' })
        };
      });
      document.querySelector('.hero').addEventListener('pointermove', function (e) {
        var nx = e.clientX / window.innerWidth - 0.5;
        var ny = e.clientY / window.innerHeight - 0.5;
        lq.forEach(function (l) { l.x(nx * l.d); l.y(ny * l.d * 0.6); });
        qbx(nx * 14); qbxr(-ny * 10);
      });
    }
  }

  /* Revelado de bloques: una vez, por scroll. */
  gsap.utils.toArray('[data-reveal]:not(.pkg)').forEach(function (el) {
    gsap.fromTo(el, { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  /* Paquetes en tarjetas 3D: entran con rotacion y profundidad; inclinacion por puntero en escritorio. */
  var pkgs = gsap.utils.toArray('.pkg');
  if (fx) {
    gsap.fromTo(pkgs, { opacity: 0, rotationX: 18, z: -90, y: 50 }, {
      opacity: 1, rotationX: 0, z: 0, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: '.pkgs', start: 'top 80%', once: true }
    });
  }
  if (fx && fine) {
    pkgs.forEach(function (card) {
      var rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
      var ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
      var ly = gsap.quickTo(card, 'y', { duration: 0.5, ease: 'power3' });
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      });
      card.addEventListener('pointerenter', function () { ly(-2); });
      card.addEventListener('pointerleave', function () { rx(0); ry(0); ly(0); });
    });
  } else {
    pkgs.forEach(function (card) { card.classList.add('pkg-plain'); });
  }

  /* Marquesina ligada al scroll. */
  if (fx) {
    gsap.fromTo('.marquee-track', { xPercent: 0 }, {
      xPercent: -50, ease: 'none',
      scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.5 }
    });
  }

  /* Galeria: columnas con desfase y leve rotacion por scroll. */
  if (fx) {
    gsap.utils.toArray('.gal-col').forEach(function (col) {
      var s = parseFloat(col.getAttribute('data-speed')) || 1;
      /* Empieza por debajo y sube: nunca se monta sobre el texto de introduccion */
      gsap.fromTo(col, { y: 60 * s, rotationY: -4 * s }, {
        y: -30 * s, rotationY: 4 * s, ease: 'none',
        scrollTrigger: { trigger: '.galeria', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* Anillo 360: pin + scrub. Escritorio 160% y movil 120% de recorrido. Sin reduccion de movimiento. */
  function ringTimeline(endPct) {
    var sec = document.querySelector('.ring-section');
    var ring = document.querySelector('.ring');
    var brand = document.querySelector('.ring-brand');
    var tl = gsap.timeline({
      scrollTrigger: { trigger: sec, start: 'top top', end: '+=' + endPct + '%', pin: true, scrub: 0.6, anticipatePin: 1 }
    });
    tl.fromTo(ring, { rotationY: 0 }, { rotationY: -360, ease: 'none', duration: 1 }, 0);
    tl.fromTo(brand, { rotationY: 0 }, { rotationY: 18, ease: 'sine.inOut', yoyo: true, repeat: 3, duration: 0.25 }, 0);
    return tl;
  }

  var mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    html.classList.add('fx');
    var line = document.querySelector('.cita-line');
    gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none', transformOrigin: '0 50%',
      scrollTrigger: { trigger: '.pasos', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    ringTimeline(160);
  });
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    html.classList.add('fx');
    var line = document.querySelector('.cita-line');
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: '50% 0',
      scrollTrigger: { trigger: '.pasos', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    ringTimeline(120);
  });

  /* Medidas: recalcular cuando cargan fuentes e imagenes. */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
