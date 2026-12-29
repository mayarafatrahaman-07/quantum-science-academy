(function () {
  "use strict";

  var gsap = window.gsap;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!gsap || reduced) return;

  var ScrollTrigger = window.ScrollTrigger;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  var useNativeScroll = window.matchMedia && window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
  if (window.Lenis && !useNativeScroll) {
    var lenis = new window.Lenis({ duration: 1.08, smoothWheel: true, wheelMultiplier: 0.92, touchMultiplier: 1.1 });
    if (ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.QSA_LENIS = lenis;
  }

  var sceneCaption = document.querySelector(".qsa-scene-caption");
  if (sceneCaption) gsap.fromTo(sceneCaption, { autoAlpha: 0, y: 8 }, { autoAlpha: 0.88, y: 0, duration: 0.65, delay: 1.45, ease: "power2.out" });

  var hero = document.querySelector(".hero-v2");
  if (hero && ScrollTrigger && window.QSA3DArt) {
    var scrollState = { value: 0 };
    gsap.to(scrollState, {
      value: 1,
      ease: "none",
      onUpdate: function () { window.QSA3DArt.setScrollProgress(scrollState.value); },
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1.2 }
    });
  }

}());
