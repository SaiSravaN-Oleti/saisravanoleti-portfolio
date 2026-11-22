/* Clear liquid glass: real refraction (Chromium) on the nav, buttons, tiles and cards.
   A convex-lens displacement map per element size feeds an SVG filter used as a backdrop-filter; chromatic dispersion on small pieces.
   Other browsers keep the clear-glass look (rim light, sheen) without the bending. */
(function () {
  "use strict";
  var ua = navigator.userAgent;
  var chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPR\/|SamsungBrowser/.test(ua);
  if (!chromium || !(window.CSS && CSS.supports && CSS.supports("backdrop-filter", "blur(1px)"))) return;
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches || matchMedia("(prefers-contrast: more)").matches) return;
  var coarse = matchMedia("(pointer: coarse)").matches;

  var NS = "http://www.w3.org/2000/svg", doc = document, root = doc.documentElement;
  var svg = doc.createElementNS(NS, "svg"); svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
  var defs = doc.createElementNS(NS, "defs"); svg.appendChild(defs); doc.body.appendChild(svg);
  var cache = {}, uid = 0;

  /* convex lens bezel: strongest bending right at the rim, fading to nothing inside the bezel (inward normal, encoded in R/G) */
  function mapURL(w, h, r, bez, k) {
    var mw = Math.max(2, Math.round(w * k)), mh = Math.max(2, Math.round(h * k)), c = doc.createElement("canvas"); c.width = mw; c.height = mh;
    var g = c.getContext("2d"), img = g.createImageData(mw, mh), d = img.data, hw = mw / 2, hh = mh / 2, rr = r * k, bb = bez * k;
    for (var y = 0; y < mh; y++) for (var x = 0; x < mw; x++) {
      var px = x + .5 - hw, py = y + .5 - hh, qx = Math.abs(px) - (hw - rr), qy = Math.abs(py) - (hh - rr);
      var depth = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr), i = (y * mw + x) * 4, nx = 0, ny = 0, m = 0;
      if (depth >= 0) {
        m = Math.pow(1 - Math.min(1, depth / bb), 2);
        var ox, oy;
        if (qx > 0 && qy > 0) { var l = Math.hypot(qx, qy) || 1; ox = Math.sign(px) * qx / l; oy = Math.sign(py) * qy / l; }
        else if (qx > qy) { ox = Math.sign(px); oy = 0; } else { ox = 0; oy = Math.sign(py); }
        nx = -ox; ny = -oy;
      }
      d[i] = 128 + nx * m * 127; d[i + 1] = 128 + ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c.toDataURL("image/png");
  }
  var CM = function (r, g, b) { return '<feColorMatrix type="matrix" values="' + r + ' 0 0 0 0 ' + g + ' 0 0 0 ' + b + '"/>'; };
  function filterFor(w, h, r) {
    var key = w + "x" + h + "r" + r; if (cache[key]) return cache[key];
    var area = w * h, big = area > 90000, id = "lg" + (++uid), bez = Math.max(10, Math.min(h * .5, big ? 38 : 26)), scale = big ? 30 : Math.min(34, Math.max(14, h * .42)), k = area > 120000 ? .5 : 1;
    var f = doc.createElementNS(NS, "filter"); f.setAttribute("id", id); f.setAttribute("x", "0"); f.setAttribute("y", "0"); f.setAttribute("width", "1"); f.setAttribute("height", "1"); f.setAttribute("primitiveUnits", "userSpaceOnUse"); f.setAttribute("color-interpolation-filters", "sRGB");
    var im = '<feImage href="' + mapURL(w, h, r, bez, k) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/>', body;
    if (big) body = '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + scale + '" xChannelSelector="R" yChannelSelector="G"/>';
    else { /* chromatic dispersion: red, green and blue bend by slightly different amounts */
      var dm = function (s, n) { return '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + (scale * s).toFixed(1) + '" xChannelSelector="R" yChannelSelector="G" result="' + n + '"/>'; };
      body = dm(1, "a") + dm(1.025, "b") + dm(1.05, "c") +
        '<feColorMatrix in="a" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
        '<feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
        '<feColorMatrix in="c" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>' +
        '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bl" mode="screen"/>';
    }
    f.innerHTML = im + body; defs.appendChild(f); return (cache[key] = id);
  }
  var VAL = "blur(calc(.5px + var(--f, 0) * 20px)) saturate(calc(1.2 + var(--f, 0) * .35))";
  function apply(el) {
    var rc = el.getBoundingClientRect(); if (rc.width < 20 || rc.height < 20) return;
    var w = Math.round(rc.width), h = Math.round(rc.height), r = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2);
    if (el.__lg === w + "x" + h) return; el.__lg = w + "x" + h;
    var v = "url(#" + filterFor(w, h, Math.round(r)) + ") " + VAL;
    el.style.webkitBackdropFilter = v; el.style.backdropFilter = v; el.classList.add("lg");
  }
  function clear(el) { el.style.backdropFilter = el.style.webkitBackdropFilter = ""; el.classList.remove("lg"); el.__lg = ""; }
  function gc() {
    var used = {}; els.forEach(function (e) { var m = /url\(#(lg\d+)\)/.exec(e.style.backdropFilter || ""); if (m) used[m[1]] = 1; });
    Object.keys(cache).forEach(function (k) { if (!used[cache[k]]) { var n = doc.getElementById(cache[k]); if (n) n.remove(); delete cache[k]; } });
  }
  /* small controls everywhere; the large surfaces (tiles, cards) on pointer devices */
  var SEL = ".nav-pill, .btn.ghost, .flip-btn, .menu-btn" + (coarse ? "" : ", .metrics > div, .certs, .timeline li, .stack-grid > div, .service-list li, .card.flip, #flip");
  var els = [].slice.call(doc.querySelectorAll(SEL)), vis = new Set(), t;
  function all() { if (root.classList.contains("lite")) return; els.forEach(function (e) { if (vis.has(e)) apply(e); }); gc(); }
  root.classList.add("lg-on");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { vis.add(e.target); if (!root.classList.contains("lite")) apply(e.target); } else { vis.delete(e.target); clear(e.target); } });
  }, { rootMargin: "120px 0px" });
  els.forEach(function (e) { io.observe(e); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(all);
  addEventListener("load", all);
  if ("ResizeObserver" in window) { var ro = new ResizeObserver(function () { clearTimeout(t); t = setTimeout(all, 140); }); els.forEach(function (e) { ro.observe(e); }); }
  new MutationObserver(function () { if (root.classList.contains("lite")) { els.forEach(clear); gc(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
})();
