/**
 * Impact spotlight
 *
 * One client up close at a time, rotating: a row of client names above a
 * stack of slides. Every few seconds the next slide takes over: the copy
 * slides up and out, then the next copy slides up in while its image
 * crossfades in, both on the same timing.
 * A yellow line under the active name fills as the timer. It keeps going
 * while hovered; clicking a name jumps to it, keyboard focus holds it (so
 * what has focus never rotates away) and it waits while off screen.
 *
 * Built for two CMS lists from the same collection and selection, one for
 * the names and one for the slides, matched by order. Without JavaScript
 * the slides simply stack.
 *
 * Needs GSAP for the transitions and the timer, e.g. from Webflow's GSAP
 * integration. Without GSAP, or with reduced motion, it does not rotate on
 * its own and clicking a name swaps the slide straight away.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-spotlight.js" defer></script>
 *
 * Markup (attribute prefix data-impact-spotlight):
 *   [data-impact-spotlight]            Section.
 *     [-tab]                           One name per spotlight, in order.
 *                                      Gets .is-active while it shows. If
 *                                      the names' row scrolls sideways
 *                                      (styled so in Webflow on phones),
 *                                      the active name slides to its start.
 *     [-slide]                         One slide per spotlight, same order.
 *                                      The slides (or the CMS items holding
 *                                      them) are stacked in one grid cell.
 *       [-text]                        The slide's copy. Slides up out/in.
 *       [-image]                       The slide's image frame. Crossfades.
 *
 * Settings on [data-impact-spotlight]:
 *   -interval="7"                      Seconds per slide.
 *
 * The timer line is yellow (#ffb200); set --impact-spotlight-timer on any
 * ancestor to change it. Inactive names are dimmed to 55%.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const P = "data-impact-spotlight";

  const CSS = `
.impact-spotlight-stack{display:grid}
.impact-spotlight-stack>*{grid-area:1/1;position:relative}
.impact-spotlight-stack>.is-impact-spotlight-hidden{visibility:hidden;pointer-events:none}
.is-impact-spotlight-armed [${P}-tab]{position:relative;cursor:pointer;transition:opacity .3s}
.is-impact-spotlight-armed [${P}-tab]:not(.is-active){opacity:.55}
.is-impact-spotlight-armed [${P}-tab]:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.impact-spotlight-timer{position:absolute;left:0;right:0;bottom:-2px;height:2px;background:var(--impact-spotlight-timer,#ffb200);transform:scaleX(0);transform-origin:left center;pointer-events:none}
`;

  function injectStyles() {
    if (document.getElementById("impact-spotlight-styles")) return;
    const style = document.createElement("style");
    style.id = "impact-spotlight-styles";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  // The nearest element holding every node, and each node's child of it
  function stackOf(nodes) {
    let parent = nodes[0].parentElement;
    while (parent && !nodes.every((node) => parent.contains(node))) parent = parent.parentElement;
    if (!parent) return null;
    const cells = nodes.map((node) => {
      let cell = node;
      while (cell.parentElement !== parent) cell = cell.parentElement;
      return cell;
    });
    return { parent, cells };
  }

  function createSpotlight(root, animate) {
    const tabs = [...root.querySelectorAll(`[${P}-tab]`)];
    const slides = [...root.querySelectorAll(`[${P}-slide]`)];
    const count = Math.min(tabs.length, slides.length);
    if (count < 2) return;

    const stack = stackOf(slides.slice(0, count));
    if (!stack) return;
    const gsap = window.gsap;
    const interval = Math.max(2, parseFloat(root.getAttribute(`${P}-interval`)) || 7);
    const parts = slides.slice(0, count).map((slide, i) => ({
      tab: tabs[i],
      cell: stack.cells[i],
      text: slide.querySelector(`[${P}-text]`),
      image: slide.querySelector(`[${P}-image]`),
      timer: null,
    }));

    // Fetch and decode every slide's images up front: hidden slides are
    // lazy, so the first switch to one would otherwise wait on the network
    const warm = () =>
      parts.forEach((part) => {
        part.cell.querySelectorAll("img").forEach((img) => {
          img.loading = "eager";
          if (img.decode) img.decode().catch(() => {});
        });
      });
    if (document.readyState === "complete") warm();
    else window.addEventListener("load", warm, { once: true });

    stack.parent.classList.add("impact-spotlight-stack");
    root.classList.add("is-impact-spotlight-armed");
    tabs.slice(count).forEach((tab) => (tab.hidden = true));

    let current = 0;
    let timerTween = null;
    let transition = null;
    let focused = false;
    let onScreen = true;

    // A tab list for assistive tech: Webflow's list and item roles in
    // between would otherwise break the tab pattern
    const tabRow = stackOf(tabs.slice(0, count));
    if (tabRow) {
      tabRow.parent.setAttribute("role", "tablist");
      tabRow.cells.forEach((cell, i) => {
        if (cell !== tabs[i]) cell.setAttribute("role", "none");
      });
    }

    parts.forEach((part, i) => {
      part.tab.setAttribute("role", "tab");
      part.tab.setAttribute("tabindex", "0");
      part.tab.setAttribute("aria-selected", String(i === 0));
      part.tab.classList.toggle("is-active", i === 0);
      part.cell.classList.toggle("is-impact-spotlight-hidden", i !== 0);
      part.cell.setAttribute("aria-hidden", String(i !== 0));
      if (animate) {
        part.timer = document.createElement("span");
        part.timer.className = "impact-spotlight-timer";
        part.timer.setAttribute("aria-hidden", "true");
        // Sits exactly on the name's underline, whatever its thickness
        const line = parseFloat(getComputedStyle(part.tab).borderBottomWidth) || 0;
        if (line) {
          part.timer.style.bottom = `${-line}px`;
          part.timer.style.height = `${line}px`;
        }
        part.tab.appendChild(part.timer);
      }
      part.tab.addEventListener("click", () => go(i));
      part.tab.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          go(i);
        }
      });
    });

    function syncTimer() {
      if (!timerTween) return;
      if (focused || !onScreen || document.hidden) timerTween.pause();
      else timerTween.resume();
    }

    function runTimer() {
      if (!animate) return;
      if (timerTween) timerTween.kill();
      parts.forEach((part) => gsap.set(part.timer, { scaleX: 0 }));
      timerTween = gsap.to(parts[current].timer, {
        scaleX: 1,
        duration: interval,
        ease: "none",
        onComplete: () => go((current + 1) % count),
      });
      syncTimer();
    }

    // Where the names run in one scrolling row (phones), the active one
    // slides to the start of the row
    function bringIntoRow(tab) {
      const row = tabRow && tabRow.parent;
      if (!row || row.scrollWidth <= row.clientWidth + 1) return;
      const inset = parseFloat(getComputedStyle(row).paddingLeft) || 0;
      const left = tab.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - inset;
      row.scrollTo({ left, behavior: animate ? "smooth" : "auto" });
    }

    function go(next) {
      if (next === current) return;
      // Finish the last change first, so its clean-up cannot hide the
      // slide coming back in
      if (transition) transition.progress(1);
      const from = parts[current];
      const to = parts[next];
      current = next;

      parts.forEach((part, i) => {
        part.tab.classList.toggle("is-active", i === next);
        part.tab.setAttribute("aria-selected", String(i === next));
      });
      bringIntoRow(to.tab);
      to.cell.classList.remove("is-impact-spotlight-hidden");
      to.cell.setAttribute("aria-hidden", "false");
      from.cell.setAttribute("aria-hidden", "true");

      if (!animate) {
        from.cell.classList.add("is-impact-spotlight-hidden");
        return;
      }

      gsap.set(to.cell, { zIndex: 2 });
      gsap.set(from.cell, { zIndex: 1 });
      const tl = gsap.timeline({
        onComplete: () => {
          from.cell.classList.add("is-impact-spotlight-hidden");
          gsap.set([from.text, from.image].filter(Boolean), { clearProps: "opacity,transform,visibility" });
          if (transition === tl) transition = null;
        },
      });
      transition = tl;
      if (from.text) tl.to(from.text, { y: -24, autoAlpha: 0, duration: 0.3, ease: "power2.in" }, 0);
      // The new image and copy arrive together, once the old copy is mostly out
      const enter = { duration: 0.5, ease: "power3.out" };
      if (to.image) tl.fromTo(to.image, { autoAlpha: 0 }, { autoAlpha: 1, ...enter }, 0.18);
      if (to.text) tl.fromTo(to.text, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ...enter }, 0.18);
      runTimer();
    }

    // Keyboard users reading a slide keep it: rotating would hide what
    // has focus. A mouse click also focuses a name, which must not hold it.
    const keyboardFocus = (el) => {
      try {
        return el.matches(":focus-visible");
      } catch {
        return true;
      }
    };
    root.addEventListener("focusin", (event) => {
      focused = keyboardFocus(event.target);
      syncTimer();
    });
    root.addEventListener("focusout", (event) => {
      focused = root.contains(event.relatedTarget) && keyboardFocus(event.relatedTarget);
      syncTimer();
    });
    document.addEventListener("visibilitychange", syncTimer);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        syncTimer();
      }).observe(root);
    }

    runTimer();
    debug("impact-spotlight", "init", `Rotating ${count} spotlights`, "info");
  }

  function start() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = Boolean(window.gsap) && !reducedMotion;
    if (!window.gsap) debug("impact-spotlight", "init", "GSAP missing, switching without motion", "warn");

    document.querySelectorAll(`[${P}]`).forEach((root) => {
      try {
        createSpotlight(root, animate);
      } catch (error) {
        console.error("Impact spotlight failed to start:", error);
      }
    });
  }

  function init() {
    try {
      injectStyles();
      start();
    } catch (error) {
      console.error("Impact spotlight failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
