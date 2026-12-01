/* phone3d.js: the phone in Safe Zone Check, in 3D.
 * The phone turns to face you on load, tilts gently with the pointer, and the platform
 * overlay slides in each time you change placement or mode. CSS 3D transforms driven by GSAP,
 * so the overlays and your video stay pin-sharp. Classic script. MIT, Digital Veda. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function init() {
    var tilt = document.getElementById("phone-tilt");
    var g = window.gsap;
    if (!tilt || !g || reduced) return;
    g.set(tilt, { transformPerspective: 1300, transformOrigin: "50% 60%" });
    g.from(tilt, { rotationY: -32, rotationX: 12, y: 40, opacity: 0, duration: 1.2, ease: "power3.out", delay: 0.15 });
    var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    var area = document.getElementById("tool");
    if (fine && area) {
      var rx = g.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power2.out" });
      var ry = g.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power2.out" });
      area.addEventListener("pointermove", function (e) {
        var r = tilt.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        var dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        ry(Math.max(-10, Math.min(10, dx * 22)));
        rx(Math.max(-8, Math.min(8, -dy * 16)));
      });
      area.addEventListener("pointerleave", function () { rx(0); ry(0); });
    }
    var screen = document.getElementById("screen");
    var mock = document.getElementById("mock-layer");
    var slide = function () {
      g.fromTo([mock, document.getElementById("danger-layer")], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.06, overwrite: true });
    };
    if (mock && "MutationObserver" in window) new MutationObserver(slide).observe(mock, { childList: true });
    if (screen && "MutationObserver" in window) new MutationObserver(slide).observe(screen, { attributes: true, attributeFilter: ["data-mode"] });
  }
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
