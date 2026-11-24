/* Scroll smoothness: while the page is actively scrolling, pause purely decorative looping animations
   (neon card borders, ping dots, SVG wire streaks) so the main thread and GPU only do scroll work.
   They resume ~150 ms after scrolling stops. Nothing visible changes at rest. */
(function () {
  "use strict";
  var root = document.documentElement, t = 0, on = false;
  function svgs(pause) { var l = document.querySelectorAll(pause ? ".flip svg" : ".flip.in-view svg"); for (var i = 0; i < l.length; i++) { var s = l[i]; if (pause ? s.pauseAnimations : s.unpauseAnimations) { pause ? s.pauseAnimations() : s.unpauseAnimations(); } } }
  addEventListener("scroll", function () {
    if (!on) { on = true; root.classList.add("is-scrolling"); svgs(true); }
    clearTimeout(t);
    t = setTimeout(function () { on = false; root.classList.remove("is-scrolling"); svgs(false); }, 150);
  }, { passive: true });
})();
