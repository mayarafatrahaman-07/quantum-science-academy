(function () {
  "use strict";

  var STORAGE_KEY = "qsa-entry-flight-seen-v2";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var overlay = null;
  var timers = [];
  var replayButton;
  var beats = [
    { at: 0, label: "FIELD NOTE / 01", title: "A living world.", deck: "From starlight to the blue planet we call home." },
    { at: 1120, label: "FIELD NOTE / 02", title: "Closer than sight.", deck: "The familiar opens into hidden structure." },
    { at: 2240, label: "FIELD NOTE / 03", title: "Reality becomes possibility.", deck: "A continuous flight from the visible into the quantum field." }
  ];

  function hasSeenIntro() {
    try { return window.sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (error) { return false; }
  }

  function markSeen() {
    try { window.sessionStorage.setItem(STORAGE_KEY, "1"); } catch (error) {}
  }

  function resetPageScroll() {
    var scrollRoot = document.scrollingElement || document.documentElement;
    var previousBehavior = scrollRoot.style.scrollBehavior;
    scrollRoot.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    scrollRoot.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    window.requestAnimationFrame(function () {
      scrollRoot.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      scrollRoot.style.scrollBehavior = previousBehavior;
    });
  }

  function addReplayControl() {
    var heroButtons = document.querySelector(".hero-buttons");
    if (!heroButtons || replayButton) return;
    replayButton = document.createElement("button");
    replayButton.type = "button";
    replayButton.className = "qsa-entry-replay";
    replayButton.textContent = "Replay the quantum flight";
    replayButton.addEventListener("click", function () {
      try { window.sessionStorage.removeItem(STORAGE_KEY); } catch (error) {}
      openIntro(true);
    });
    heroButtons.insertAdjacentElement("afterend", replayButton);
  }

  function paintBeat(index) {
    if (!overlay || !beats[index]) return;
    var content = overlay.querySelector(".qsa-entry-content");
    var label = overlay.querySelector(".qsa-entry-step");
    var title = overlay.querySelector(".qsa-entry-title");
    var deck = overlay.querySelector(".qsa-entry-deck");
    content.classList.add("is-changing");
    window.setTimeout(function () {
      if (!overlay) return;
      label.textContent = beats[index].label;
      title.textContent = beats[index].title;
      deck.textContent = beats[index].deck;
      content.classList.remove("is-changing");
    }, 130);
  }

  function closeIntro() {
    if (!overlay) return;
    timers.forEach(window.clearTimeout);
    timers = [];
    if (window.QSA3DArt && window.QSA3DArt.endCinematic) window.QSA3DArt.endCinematic();
    markSeen();
    var closingOverlay = overlay;
    overlay = null;
    document.body.classList.remove("qsa-entry-active");
    resetPageScroll();
    closingOverlay.classList.add("is-leaving");
    window.setTimeout(function () { if (closingOverlay.parentNode) closingOverlay.remove(); }, 420);
    if (replayButton) replayButton.focus({ preventScroll: true });
  }

  function openIntro(force) {
    if (reduced || overlay || (!force && hasSeenIntro())) return;
    resetPageScroll();
    overlay = document.createElement("section");
    overlay.className = "qsa-entry-intro";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "A cinematic flight from Earth into the quantum field");
    overlay.innerHTML = '<div class="qsa-entry-top"><span class="qsa-entry-mark">QSA / SCIENCE, CLOSER</span><button class="qsa-entry-skip" type="button">Skip flight</button></div>' +
      '<div class="qsa-entry-content"><p class="qsa-entry-step" aria-live="polite"></p><h2 class="qsa-entry-title"></h2><p class="qsa-entry-deck"></p></div>' +
      '<div class="qsa-entry-finale"><p class="qsa-entry-final-label">YOUR NEXT DISCOVERY</p><h1>Quantum Science<em>Academy</em></h1><p>Make space for better questions, clearer concepts, and confident practice.</p><button class="qsa-entry-enter" type="button">Enter the academy</button></div>' +
      '<div class="qsa-entry-progress" aria-hidden="true"><span></span></div>';
    document.body.appendChild(overlay);
    document.body.classList.add("qsa-entry-active");
    var skip = overlay.querySelector(".qsa-entry-skip");
    skip.addEventListener("click", closeIntro);
    overlay.querySelector(".qsa-entry-enter").addEventListener("click", closeIntro);
    overlay.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeIntro();
      if (event.key === "Enter" && overlay && overlay.classList.contains("is-final")) closeIntro();
    });
    skip.focus({ preventScroll: true });

    if (window.QSA3DArt && window.QSA3DArt.startCinematic) window.QSA3DArt.startCinematic();
    paintBeat(0);
    beats.slice(1).forEach(function (beat, index) {
      timers.push(window.setTimeout(function () { paintBeat(index + 1); }, beat.at));
    });
    timers.push(window.setTimeout(function () {
      if (overlay) overlay.classList.add("is-final");
    }, 3300));
  }

  function init() {
    if (!document.querySelector(".hero-v2")) return;
    addReplayControl();
    openIntro(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
}());
