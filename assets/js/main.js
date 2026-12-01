/* Skin Care by Cis · propuesta v2. GSAP + ScrollTrigger + Lenis (un solo ticker; Lenis solo en escritorio con puntero fino). */
(function () {
  'use strict';

  var html = document.documentElement;
  html.setAttribute('data-app', 'on');

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;

  /* Menu movil: aria-expanded, cierre con Esc. Antes de GSAP para que funcione aunque falle. */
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

  /* Partir texto en palabras (solo con JS). cls: clase de cada palabra. */
  function splitWords(el, cls) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span');
            w.className = cls.w;
            var i = document.createElement('span');
            i.className = cls.i;
            i.textContent = p;
            w.appendChild(i);
            frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) {
          walk(c);
        }
      });
    })(el);
  }

  var heroTitle = document.querySelector('.hero-title[data-split]');
  if (heroTitle) splitWords(heroTitle, { w: 'w', i: 'wi' });
  var fraseText = document.querySelector('[data-split-words]');
  if (fraseText) splitWords(fraseText, { w: 'sw', i: 'swi' });

  if (!window.gsap || !window.ScrollTrigger) {
    html.classList.remove('js', 'fx');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  var fx = html.classList.contains('fx');

  /* Lenis solo en escritorio con puntero fino y sin reduccion de movimiento. Un solo ticker: GSAP. */
  if (!reduce && fine && window.Lenis) {
    var lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* CABECERA: tono (clear / cream / wine) segun la seccion bajo ella. Solo cambia una clase en el cambio de seccion. */
  var head = document.querySelector('.site-head');
  function setTone(tone) {
    if (head.getAttribute('data-tone') !== tone) head.setAttribute('data-tone', tone);
  }
  gsap.utils.toArray('[data-tone-sec]').forEach(function (sec) {
    var tone = sec.getAttribute('data-tone-sec');
    var tones = { clear: 'clear', cream: 'cream', blush: 'cream', warm: 'cream', wine: 'wine' };
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 110px',
      end: 'bottom 110px',
      onToggle: function (self) { if (self.isActive) setTone(tones[tone] || 'cream'); }
    });
  });

  /* Entrada del titular (una vez). GSAP es el unico dueño del transform de las palabras. */
  if (fx && heroTitle) {
    var words = heroTitle.querySelectorAll('.wi');
    gsap.set(words, { yPercent: 110 });
    gsap.to(words, { yPercent: 0, duration: 1.1, ease: 'power3.out', stagger: 0.06, delay: 0.15 });
  }

  /* HERO: capas a profundidades distintas con parallax por puntero y por scroll. */
  if (fx) {
    var layers = gsap.utils.toArray('.hero-art .layer');
    layers.forEach(function (layer) {
      var depth = parseFloat(layer.getAttribute('data-depth')) || 20;
      gsap.to(layer, {
        yPercent: -depth * 0.12, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });
    if (fine) {
      var brand = document.querySelector('.brand-cut');
      var qRy = gsap.quickTo(brand, 'rotationY', { duration: 0.9, ease: 'power3' });
      var qRx = gsap.quickTo(brand, 'rotationX', { duration: 0.9, ease: 'power3' });
      var lq = layers.map(function (layer) {
        return {
          d: parseFloat(layer.getAttribute('data-depth')) || 20,
          x: gsap.quickTo(layer, 'x', { duration: 1, ease: 'power3' }),
          y: gsap.quickTo(layer, 'y', { duration: 1, ease: 'power3' })
        };
      });
      document.querySelector('.hero').addEventListener('pointermove', function (e) {
        var nx = e.clientX / window.innerWidth - 0.5;
        var ny = e.clientY / window.innerHeight - 0.5;
        lq.forEach(function (l) { l.x(nx * l.d); l.y(ny * l.d * 0.6); });
        qRy(nx * 16); qRx(-ny * 12);
      });
    }
  }

  /* Revelado de bloques: una vez, por scroll. Estado final inline (sin clearProps). */
  gsap.utils.toArray('[data-reveal]:not(.pkg)').forEach(function (el) {
    gsap.fromTo(el, { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  /* PAQUETES: entrada 3D escalonada (desfase no uniforme) y tilt por puntero solo en escritorio. */
  var pkgs = gsap.utils.toArray('.pkg');
  if (fx) {
    gsap.fromTo(pkgs, { opacity: 0, rotationX: 20, z: -120, y: 60 }, {
      opacity: 1, rotationX: 0, z: 0, y: 0, duration: 1.2, ease: 'power3.out',
      stagger: { each: 0.16, ease: 'power1.in' },
      scrollTrigger: { trigger: '.pkgs', start: 'top 78%', once: true }
    });
    if (fine) {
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
    }
  }

  /* FRASE: palabra por palabra, solo opacidad, ligada al scroll. */
  if (fx && fraseText) {
    var sw = fraseText.querySelectorAll('.sw');
    gsap.set(sw, { opacity: 0.15 });
    gsap.to(sw, {
      opacity: 1, duration: 1, ease: 'none', stagger: { each: 0.05 },
      scrollTrigger: { trigger: '.frase', start: 'top 72%', end: 'bottom 48%', scrub: true }
    });
    var shapes = gsap.utils.toArray('.frase-shape');
    shapes.forEach(function (s, i) {
      gsap.to(s, {
        yPercent: (i ? -10 : -22), ease: 'none',
        scrollTrigger: { trigger: '.frase', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* MARQUESINA ligada al scroll. */
  if (fx) {
    gsap.fromTo('.marquee-track', { xPercent: 0 }, {
      xPercent: -50, ease: 'none',
      scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.5 }
    });
  }

  /* GALERIA HORIZONTAL: pin + translateX por scrub. Profundidad por distancia al centro (rotacion, escala, opacidad). */
  if (fx) {
    var gal = document.querySelector('.galeria');
    var track = gal.querySelector('.gal-track');
    var items = gsap.utils.toArray('.gal-item');
    var meta = { maxShift: 0, vw: window.innerWidth, centers: [] };

    /* Se mide una vez por refresh (no en cada frame). */
    function measureGallery() {
      meta.vw = window.innerWidth;
      meta.maxShift = Math.max(0, track.scrollWidth - meta.vw);
      meta.centers = items.map(function (el) { return el.offsetLeft + el.offsetWidth / 2; });
    }

    gsap.to(track, {
      x: function () { return -meta.maxShift; },
      ease: 'none',
      scrollTrigger: {
        trigger: gal,
        start: 'top top',
        end: function () { return '+=' + (meta.maxShift + window.innerHeight * 0.4); },
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onRefreshInit: measureGallery,
        onUpdate: function (self) {
          var x = -self.progress * meta.maxShift;
          var half = meta.vw / 2;
          for (var i = 0; i < items.length; i++) {
            var d = (meta.centers[i] + x - half) / half;
            if (d > 1) d = 1; else if (d < -1) d = -1;
            var a = Math.abs(d);
            items[i].style.transform = 'rotateY(' + (-d * 26).toFixed(2) + 'deg) scale(' + (1 - 0.1 * a).toFixed(3) + ')';
            items[i].style.opacity = (1 - 0.42 * a).toFixed(3);
          }
        }
      }
    });
  }

  /* ANILLO 360: pin + scrub. Giro total de 360 grados, contador, barra de progreso y brillo por angulo. */
  function ringTimeline(endPct) {
    var sec = document.querySelector('.ring-section');
    var ring = document.querySelector('.ring');
    var brandEl = document.querySelector('.ring-brand');
    var panels = gsap.utils.toArray('.panel');
    var cur = document.querySelector('.ring-count .cur');
    var bar = document.querySelector('.ring-bar i');
    var lastIdx = -1;

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: sec, start: 'top top', end: '+=' + endPct + '%', pin: true, scrub: 0.6, anticipatePin: 1,
        onUpdate: function (self) {
          var p = self.progress;
          /* Opacidad por angulo: el panel frontal es nitido, los de atras se atenuan (solo opacity) */
          for (var i = 0; i < panels.length; i++) {
            var ang = (i * 90 - 360 * p) * Math.PI / 180;
            var front = Math.max(0, Math.cos(ang));
            panels[i].style.opacity = (0.38 + 0.62 * front).toFixed(3);
          }
          /* Contador: el panel frontal es round(4p) mod 4 */
          var idx = Math.round(4 * p) % 4;
          if (idx !== lastIdx) {
            lastIdx = idx;
            if (cur) cur.textContent = '0' + (idx + 1);
          }
          if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        }
      }
    });
    tl.fromTo(ring, { rotationY: 0 }, { rotationY: -360, ease: 'none', duration: 1 }, 0);
    tl.fromTo(brandEl, { rotationY: 0 }, { rotationY: -16, ease: 'sine.inOut', yoyo: true, repeat: 3, duration: 0.25 }, 0);
    return tl;
  }

  /* Lineas de la primera cita: se dibujan con scrub (scaleX en escritorio, scaleY en movil). */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    gsap.fromTo('.cita-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', transformOrigin: '0 50%',
      scrollTrigger: { trigger: '.pasos', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    ringTimeline(160);
  });
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    gsap.fromTo('.cita-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: '50% 0',
      scrollTrigger: { trigger: '.pasos', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    ringTimeline(130);
  });

  /* Bucles pausados fuera de la vista (cue del hero y pulso del boton). */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle('is-paused', !e.isIntersecting);
      });
    });
    document.querySelectorAll('[data-loop]').forEach(function (el) { io.observe(el); });
  }

  /* Medidas: refrescar cuando cargan imagenes y fuentes. */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
