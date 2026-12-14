/**
 * Impact rotator
 *
 * The end of a line swaps between phrases every few seconds, e.g. the
 * Clients page box: "Partnering with clients to" tackle challenging
 * problems → reach ambitious goals → build brands that last → leave behind
 * a better world. Each phrase slides up out of a mask as the next slides
 * up into it, and the next phrase's highlighter swipes in. It holds still
 * while the pointer is over its line or focus is inside it.
 *
 * The phrases are elements in Webflow, stacked in one grid cell inside a
 * clipping wrapper, the first showing and the rest hidden (visibility), so
 * without JavaScript or with reduced motion the first phrase simply shows.
 * Style the highlighter as a background on the phrase; the script sweeps
 * its width in from 0. Rotation pauses while the rotator is off screen or
 * the tab is hidden.
 *
 * No GSAP needed (Web Animations API).
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-rotator.js" defer></script>
 *
 * Markup:
 *   [data-impact-rotator]              The clipping wrapper.
 *     [-phrase]                        Each phrase, in order. The first shows.
 *
 * Settings on [data-impact-rotator]:
 *   -interval="2.5"                    Seconds each phrase stays.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-rotator";
  const SLIDE_MS = 650;
  const SWIPE_MS = 500;
  const SWIPE_DELAY_MS = 350;
  const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
  const EASE_OUT = "cubic-bezier(.215,.61,.355,1)";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function show(phrase, visible) {
    phrase.style.visibility = visible ? "visible" : "hidden";
    if (visible) phrase.removeAttribute("aria-hidden");
    else phrase.setAttribute("aria-hidden", "true");
  }

  function setup(root) {
    const phrases = [...root.querySelectorAll(`[${ATTR}-phrase]`)];
    if (phrases.length < 2) {
      debug("impact-rotator", "init", "Needs at least two phrases", "warn");
      return;
    }
    const interval = Math.max(numberAttr(root, `${ATTR}-interval`, 2.5), 1) * 1000;
    phrases.forEach((phrase, i) => show(phrase, i === 0));

    let current = 0;
    let timer = null;
    let onScreen = false;
    let hovered = false;
    let focused = false;
    // The line it ends (e.g. the heading), so hovering the sentence holds it
    const line = root.closest("h1,h2,h3,h4,h5,h6,p") || root;

    function swap() {
      const outgoing = phrases[current];
      current = (current + 1) % phrases.length;
      const incoming = phrases[current];

      outgoing
        .animate([{ transform: "translateY(0)" }, { transform: "translateY(-110%)" }], {
          duration: SLIDE_MS,
          easing: EASE_IN_OUT,
        })
        .finished.then(() => show(outgoing, false), () => {});

      show(incoming, true);
      incoming.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], {
        duration: SLIDE_MS,
        easing: EASE_IN_OUT,
      });
      // The highlighter keeps its styled height and sweeps across
      const [, height = "100%"] = getComputedStyle(incoming).backgroundSize.split(" ");
      incoming.animate([{ backgroundSize: `0% ${height}` }, { backgroundSize: `100% ${height}` }], {
        duration: SWIPE_MS,
        delay: SWIPE_DELAY_MS,
        easing: EASE_OUT,
        fill: "backwards",
      });
    }

    function schedule() {
      clearTimeout(timer);
      timer = null;
      if (!onScreen || document.hidden || hovered || focused) return;
      timer = setTimeout(() => {
        swap();
        schedule();
      }, interval);
    }

    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      schedule();
    }).observe(root);
    document.addEventListener("visibilitychange", schedule);
    line.addEventListener("mouseenter", () => {
      hovered = true;
      schedule();
    });
    line.addEventListener("mouseleave", () => {
      hovered = false;
      schedule();
    });
    line.addEventListener("focusin", () => {
      focused = true;
      schedule();
    });
    line.addEventListener("focusout", (event) => {
      focused = line.contains(event.relatedTarget);
      schedule();
    });
  }

  function start() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      debug("impact-rotator", "init", "Reduced motion, the first phrase stays", "info");
      return;
    }
    document.querySelectorAll(`[${ATTR}]`).forEach((root) => {
      try {
        setup(root);
      } catch (error) {
        console.error("Impact rotator failed on an element:", error);
      }
    });
    debug("impact-rotator", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact rotator failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
