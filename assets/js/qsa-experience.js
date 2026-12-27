(function () {
  "use strict";

  var commands = [
    { label: "Home", note: "Start from the academy homepage", href: "index.html", tags: "home start" },
    { label: "Courses and pathways", note: "WB Board, JEE, NEET and Foundation", href: "courses.html", tags: "courses programmes jee neet wb foundation" },
    { label: "Course navigator", note: "Browse subjects and available practice topics", href: "course-catalog.html", tags: "catalog subjects chapters navigator" },
    { label: "Practice test", note: "Filter questions and review your answers", href: "practice-test.html", tags: "quiz test practice exam" },
    { label: "Concept Lab", note: "Explore projectile motion, atoms and waves", href: "concept-lab.html", tags: "physics chemistry atom bohr waves simulation" },
    { label: "Formula Vault", note: "Filter formula references and run a recall drill", href: "formula-vault.html", tags: "formula recall vault physics chemistry math biology drill" },
    { label: "WB Class XI practice", note: "Build a printable practice set", href: "wb-class-xi.html", tags: "paper wb bengali physics chemistry mathematics biology" },
    { label: "Study Studio", note: "Focus timer, notes, planner and flashcards", href: "study-studio.html", tags: "study timer focus notes planner flashcards" },
    { label: "Quantum AI", note: "Ask a study question when the AI service is configured", href: "quantum-ai.html", tags: "ai assistant doubt question" },
    { label: "Learning hub", note: "See available and unpublished learning services", href: "learning-hub.html", tags: "hub live class recording resources" },
    { label: "My progress", note: "Review practice scores saved on this device", href: "performance.html", tags: "scores progress results history" },
    { label: "Contact and admissions", note: "Ask about current details and availability", href: "callback.html", tags: "contact callback admission fees" },
    { label: "App and install guide", note: "Open the PWA install instructions", href: "download-app.html", tags: "app install pwa download" }
  ];

  function makeTrigger() {
    var trigger = Array.prototype.find.call(
      document.querySelectorAll(".qsa-command-trigger, .nav-actions button"),
      function (button) {
        return button.classList.contains("qsa-command-trigger") || !!button.querySelector(".fa-magnifying-glass, .fa-search");
      }
    );

    if (!trigger) {
      trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "qsa-command-trigger";
      trigger.innerHTML = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span>Quick access</span><kbd>Ctrl K</kbd>';
      var host = document.querySelector(".nav-actions, .qsa-page-head, .qsa-nav, .top .bar");
      if (host) host.appendChild(trigger);
      else {
        trigger.classList.add("qsa-command-fab");
        document.body.appendChild(trigger);
      }
    }

    trigger.type = "button";
    trigger.classList.add("qsa-command-trigger");
    trigger.setAttribute("aria-label", "Open quick access");
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-keyshortcuts", "Control+K Meta+K");
    if (!trigger.querySelector("kbd")) {
      var hint = document.createElement("kbd");
      hint.textContent = "Ctrl K";
      trigger.appendChild(hint);
    }
    return trigger;
  }

  function buildDialog() {
    var dialog = document.createElement("dialog");
    dialog.id = "qsa-command-dialog";
    dialog.className = "qsa-command-dialog";
    dialog.setAttribute("aria-labelledby", "qsa-command-title");
    dialog.innerHTML =
      '<div class="qsa-command-panel">' +
        '<div class="qsa-command-heading">' +
          '<div><span class="qsa-command-kicker">QUANTUM LEARNING OS</span><h2 id="qsa-command-title">Where would you like to go?</h2></div>' +
          '<button class="qsa-command-close" type="button" aria-label="Close quick access">×</button>' +
        '</div>' +
        '<label class="qsa-command-input-wrap"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span class="qsa-screen-reader">Search learning tools</span><input id="qsa-command-search" type="search" autocomplete="off" placeholder="Search courses, tests, notes…"><kbd>ESC</kbd></label>' +
        '<div class="qsa-command-results"></div>' +
        '<p class="qsa-command-empty" hidden>No matching tools. Try “practice”, “JEE”, or “notes”.</p>' +
        '<div class="qsa-command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> to browse</span><span><kbd>Enter</kbd> to open</span><span><kbd>Ctrl</kbd> + <kbd>K</kbd> anytime</span></div>' +
        '<p class="qsa-command-status" role="status" aria-live="polite"></p>' +
      '</div>';
    var results = dialog.querySelector(".qsa-command-results");
    commands.forEach(function (command) {
      var link = document.createElement("a");
      link.className = "qsa-command-item";
      link.href = command.href;
      link.dataset.search = (command.label + " " + command.note + " " + command.tags).toLowerCase();
      link.innerHTML = '<span class="qsa-command-item-icon" aria-hidden="true"><i class="fa-solid fa-arrow-up-right-from-square"></i></span><span class="qsa-command-copy"><strong></strong><small></small></span><span class="qsa-command-arrow" aria-hidden="true">↗</span>';
      link.querySelector("strong").textContent = command.label;
      link.querySelector("small").textContent = command.note;
      results.appendChild(link);
    });

    var share = document.createElement("button");
    share.type = "button";
    share.className = "qsa-command-item qsa-command-share";
    share.dataset.search = "share copy link send website academy";
    share.innerHTML = '<span class="qsa-command-item-icon" aria-hidden="true"><i class="fa-solid fa-share-nodes"></i></span><span class="qsa-command-copy"><strong>Share this page</strong><small>Use your device share sheet or copy the link</small></span><span class="qsa-command-arrow" aria-hidden="true">↗</span>';
    results.appendChild(share);
    return dialog;
  }

  async function copyCurrentLink() {
    var value = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch (error) { /* Use the local copy fallback below. */ }
    }
    var field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (error) { copied = false; }
    field.remove();
    return copied;
  }

  function setupCommandMenu() {
    var trigger = makeTrigger();
    var dialog = buildDialog();
    trigger.setAttribute("aria-controls", dialog.id);
    document.body.appendChild(dialog);
    var search = dialog.querySelector("#qsa-command-search");
    var items = Array.prototype.slice.call(dialog.querySelectorAll(".qsa-command-item"));
    var empty = dialog.querySelector(".qsa-command-empty");
    var status = dialog.querySelector(".qsa-command-status");

    function filter() {
      var value = search.value.trim().toLowerCase();
      var terms = value.split(/\s+/).filter(Boolean);
      var visible = 0;
      items.forEach(function (item) {
        var haystack = item.dataset.search;
        var match = !terms.length || terms.every(function (term) { return haystack.indexOf(term) !== -1; });
        item.hidden = !match;
        if (match) visible++;
      });
      empty.hidden = visible > 0;
    }

    function open() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      search.value = "";
      status.textContent = "";
      filter();
      window.requestAnimationFrame(function () { search.focus(); });
    }

    function close() {
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      trigger.focus();
    }

    trigger.addEventListener("click", open);
    dialog.querySelector(".qsa-command-close").addEventListener("click", close);
    search.addEventListener("input", filter);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    dialog.addEventListener("close", function () { trigger.focus(); });
    dialog.querySelectorAll(".qsa-command-item[href]").forEach(function (link) {
      link.addEventListener("click", function () {
        if (dialog.open) dialog.close();
      });
    });
    dialog.querySelector(".qsa-command-share").addEventListener("click", async function () {
      try {
        if (navigator.share) {
          await navigator.share({ title: document.title, url: window.location.href });
          status.textContent = "Share sheet opened.";
        } else {
          status.textContent = await copyCurrentLink() ? "Page link copied." : "Copy this page address from your browser bar.";
        }
      } catch (error) {
        if (error && error.name === "AbortError") return;
        status.textContent = await copyCurrentLink() ? "Page link copied." : "Copy this page address from your browser bar.";
      }
    });

    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!dialog.open) open();
      }
      if (event.key === "ArrowDown" && dialog.open) {
        var visibleItems = items.filter(function (item) { return !item.hidden; });
        if (!visibleItems.length) return;
        var index = visibleItems.indexOf(document.activeElement);
        event.preventDefault();
        visibleItems[index < 0 ? 0 : (index + 1) % visibleItems.length].focus();
      }
      if (event.key === "ArrowUp" && dialog.open) {
        var visibleItems = items.filter(function (item) { return !item.hidden; });
        if (!visibleItems.length) return;
        var index = visibleItems.indexOf(document.activeElement);
        event.preventDefault();
        visibleItems[index < 0 ? visibleItems.length - 1 : (index - 1 + visibleItems.length) % visibleItems.length].focus();
      }
      if (event.key === "Enter" && dialog.open) {
        var activeItem = items.indexOf(document.activeElement) >= 0 ? document.activeElement : items.find(function (item) { return !item.hidden; });
        if (activeItem) {
          event.preventDefault();
          activeItem.click();
        }
      }
    });
  }

  function setupDepthCards() {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (reduceMotion || !finePointer) return;

    document.querySelectorAll(".feature-card, .course-card, .faculty-card, .testimonial-card, .result-card, .hub-card, .path-card, .qsa-card").forEach(function (card) {
      if (card.closest("dialog") || card.dataset.qsaDepthReady === "true") return;
      card.dataset.qsaDepthReady = "true";
      card.classList.add("qsa-depth-card");
      var frame = 0;
      var latestPointer = { x: 0, y: 0 };
      function paintDepth() {
        frame = 0;
        var bounds = card.getBoundingClientRect();
        var x = Math.max(0, Math.min(1, (latestPointer.x - bounds.left) / Math.max(bounds.width, 1)));
        var y = Math.max(0, Math.min(1, (latestPointer.y - bounds.top) / Math.max(bounds.height, 1)));
        card.style.setProperty("--qsa-tilt-x", ((.5 - y) * 3).toFixed(2) + "deg");
        card.style.setProperty("--qsa-tilt-y", ((x - .5) * 4).toFixed(2) + "deg");
        card.style.setProperty("--qsa-glow-x", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--qsa-glow-y", (y * 100).toFixed(1) + "%");
      }
      function resetDepth() {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        card.style.setProperty("--qsa-tilt-x", "0deg");
        card.style.setProperty("--qsa-tilt-y", "0deg");
        card.style.setProperty("--qsa-glow-x", "50%");
        card.style.setProperty("--qsa-glow-y", "50%");
      }
      card.addEventListener("pointermove", function (event) {
        latestPointer.x = event.clientX;
        latestPointer.y = event.clientY;
        if (frame) return;
        frame = window.requestAnimationFrame(paintDepth);
      }, { passive: true });
      card.addEventListener("pointerleave", resetDepth, { passive: true });
      card.addEventListener("pointercancel", resetDepth, { passive: true });
    });
  }

  function init() {
    setupCommandMenu();
    setupDepthCards();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
}());
