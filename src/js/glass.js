/* Real glass, part 2: tracks the DOM surfaces that should be glass and hands their rounded rectangles to the WebGL composite pass,
   which refracts the live 3D scene through them (lens bezel, rainbow dispersion, frost, specular light that follows the pointer). */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var SEL = ".nav-pill, .btn.ghost, .menu-btn, .flip-btn, .glass-btn, .metrics > div, .certs, .timeline li, .stack-grid > div, .service-list li, .card.flip, #flip";
  var TOP = /nav-pill|glass-btn|menu-btn/;

  window.LiquidGlass = {
    init: function (world) {
      var els = [].slice.call(doc.querySelectorAll(SEL)), vis = new Set(), radius = new Map(), alpha = new Map(), fixedMap = new Map(), lead = 0, tick = 0, px = -1, py = -1, lx = -9999, ly = -9999;
      function rad(el) { var r = radius.get(el); if (r === undefined) { r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; radius.set(el, r); } return r; }
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); }, { rootMargin: "60px 0px" });
      els.forEach(function (e) { io.observe(e); });
      addEventListener("resize", function () { radius.clear(); });
      function isFixed(el) {
        var f = fixedMap.get(el);
        if (f === undefined) { f = false; for (var n = el; n && n !== doc.body; n = n.parentElement) { if (getComputedStyle(n).position === "fixed") { f = true; break; } } fixedMap.set(el, f); }
        return f;
      }

      return {
        /* position:fixed elements (nav, buttons) never move with the page, so the scroll lead must not shift them */
        frame: function () {
          var list = [], hh = innerHeight, refresh = (tick++ % 4) === 0;
          vis.forEach(function (el) {
            var r = el.getBoundingClientRect(); if (r.width < 14 || r.height < 14 || r.bottom < -30 || r.top > hh + 30) return;
            /* opacity only changes during reveals: read it every 4th frame instead of forcing a style recalc each frame */
            var a = alpha.get(el); if (a === undefined || refresh) { a = +getComputedStyle(el).opacity; alpha.set(el, a); }
            if (!(a > 0.01)) return;
            list.push({ x: r.left, y: r.top - (lead && !isFixed(el) ? lead : 0), w: r.width, h: r.height, r: rad(el), a: a, z: TOP.test(el.className) ? 1 : 0 });
          });
          list.sort(function (p, q) { return p.z - q.z; });
          world.setGlass(list);
          /* light follows the pointer, eased */
          if (px >= 0) { lx += (px - lx) * .12; ly += (py - ly) * .12; } else { lx = -.3 * innerWidth; ly = -.3 * hh; }
          world.setLight(lx, ly);
        },
        /* px the page will have scrolled by the time this frame is shown (DOM scrolls on the compositor, the canvas is a frame behind) */
        setLead: function (v) { lead = v; },
        pointer: function (x, y) { if (px < 0) { lx = x; ly = y; } px = x; py = y; },
        set: function (o) { world.setGlassParams(o); },
        lite: function () { world.setGlassLite(true); }
      };
    }
  };
})();
