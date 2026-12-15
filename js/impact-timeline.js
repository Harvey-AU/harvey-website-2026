/**
 * Impact timeline
 *
 * A row of cards that scrolls sideways, like the Team page's "The year
 * together". On desktop the section pins and scrolling down moves the row
 * sideways until its last card is in view, holds there for a short
 * stretch of scrolling, then the page carries on. A progress line fills as
 * the row moves, and each photo uncovers from the bottom once most of its
 * card is on screen, so every card in view shows its photo.
 *
 * The row is a normal sideways-scrolling strip built in Webflow
 * (overflow-x auto, snap points if wanted), so on smaller screens, with
 * reduced motion or without JavaScript people swipe it. The script only
 * drives that strip's own scroll position while pinned, so the fill and
 * photos follow swiping and pinning alike.
 *
 * Needs GSAP with ScrollTrigger for the pin. Without them the row stays a
 * swipeable strip and the fill still follows it.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-timeline.js" defer></script>
 *
 * Markup:
 *   [data-impact-timeline]             The section. Pinned on desktop.
 *     [-track]                         The sideways-scrolling row.
 *     [-fill]                          Optional: a line scaled from 0 to its
 *                                      full width as the row moves. Style it
 *                                      full width with transform-origin left.
 *     [-photo]                         Optional: card image frames (overflow
 *                                      hidden) that uncover once mostly on
 *                                      screen. Their img eases out of a
 *                                      slight zoom.
 *
 * With a fill line, the row's own scrollbar is hidden so the line is the
 * one indicator (phones otherwise show both).
 *
 * Settings on [data-impact-timeline]:
 *   -min-width="992"                   Narrowest screen, in px, that pins.
 *   -hold="0.35"                       How long the last card stays pinned
 *                                      before the page moves on, as a share
 *                                      of the screen height (a couple of
 *                                      scroll-wheel steps).
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-timeline";
  const CLIP_HIDDEN = "inset(100% 0% 0% 0%)";
  const CLIP_SHOWN = "inset(0% 0% 0% 0%)";
  // A photo uncovers once this share of its card is on screen
  const REVEAL_SHOWN = 0.6;

  const CSS = `
.is-impact-timeline-bar{overflow-y:hidden;scrollbar-width:none;-ms-overflow-style:none}
.is-impact-timeline-bar::-webkit-scrollbar{display:none}
`;

  function injectStyles() {
    if (document.getElementById("impact-timeline-styles")) return;
    const style = document.createElement("style");
    style.id = "impact-timeline-styles";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  // Keep ScrollTrigger in step with Lenis, whether smooth scroll started
  // before or after this script
  function syncLenis() {
    const update = () => window.ScrollTrigger.update();
    const wire = (lenis) => {
      if (!lenis || lenis.__impactTimelineSynced) return;
      lenis.__impactTimelineSynced = true;
      lenis.on("scroll", update);
    };
    wire(window.WebflowFramework?.lenis);
    document.addEventListener("smoothScrollReady", (event) => wire(event.detail?.lenis));
  }

  function setup(root, gsap, reducedMotion) {
    const track = root.querySelector(`[${ATTR}-track]`);
    if (!track) {
      debug("impact-timeline", "init", "No track, leaving the section", "warn");
      return;
    }
    const fill = root.querySelector(`[${ATTR}-fill]`);
    if (fill) {
      injectStyles();
      track.classList.add("is-impact-timeline-bar");
    }
    const photos = [...root.querySelectorAll(`[${ATTR}-photo]`)];
    const distance = () => Math.max(track.scrollWidth - track.clientWidth, 0);
    const progress = () => (distance() ? track.scrollLeft / distance() : 1);

    function updateFill() {
      if (fill) fill.style.transform = `scaleX(${progress()})`;
    }

    // Photos still waiting to uncover; empty with reduced motion or no GSAP
    let pending = [];
    function revealDue() {
      if (!pending.length) return;
      const rootBox = root.getBoundingClientRect();
      if (rootBox.top > window.innerHeight * 0.8 || rootBox.bottom < 0) return;
      const atEnd = progress() > 0.98;
      pending = pending.filter((photo) => {
        const box = photo.getBoundingClientRect();
        if (!atEnd && box.left + box.width * REVEAL_SHOWN > window.innerWidth) return true;
        gsap.to(photo, { clipPath: CLIP_SHOWN, duration: 1.1, ease: "power3.inOut" });
        const img = photo.querySelector("img");
        if (img) gsap.fromTo(img, { scale: 1.08 }, { scale: 1, duration: 1.3, ease: "power3.out" });
        return false;
      });
    }

    track.addEventListener("scroll", () => {
      updateFill();
      revealDue();
    }, { passive: true });
    window.addEventListener("scroll", revealDue, { passive: true });
    updateFill();

    if (!gsap || !window.ScrollTrigger || reducedMotion) return;

    pending = photos.slice();
    gsap.set(pending, { clipPath: CLIP_HIDDEN });
    revealDue();

    const minWidth = numberAttr(root, `${ATTR}-min-width`, 992);
    const hold = () => Math.max(numberAttr(root, `${ATTR}-hold`, 0.35), 0) * window.innerHeight;
    gsap.matchMedia().add(`(min-width: ${minWidth}px)`, () => {
      // The script owns the row's position while pinned
      const saved = { overflow: track.style.overflowX, snap: track.style.scrollSnapType };
      track.style.overflowX = "hidden";
      track.style.scrollSnapType = "none";

      // Built on a timeline so its first refresh waits a tick: a trigger
      // refreshed straight away inside matchMedia loses the scroll position
      // when the screen crosses the breakpoint, and the page jumps to the top
      const trigger = gsap.timeline({ scrollTrigger: {
        trigger: root,
        // A section taller than the screen pins once its bottom is in view
        start: () => (root.offsetHeight > window.innerHeight ? "bottom bottom" : "center center"),
        end: () => "+=" + (distance() + hold()),
        pin: true,
        pinSpacing: true,
        invalidateOnRefresh: true,
        // The row reaches its end before the pin does; the rest is the hold
        onUpdate: (self) => {
          const travel = distance();
          track.scrollLeft = Math.min(self.progress * (travel + hold()), travel);
        },
      } }).scrollTrigger;

      return () => {
        trigger.kill();
        track.style.overflowX = saved.overflow;
        track.style.scrollSnapType = saved.snap;
      };
    });
  }

  function start() {
    const gsap = window.gsap;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (gsap && window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      syncLenis();
    } else {
      debug("impact-timeline", "init", "GSAP or ScrollTrigger missing, row stays swipeable", "warn");
    }

    document.querySelectorAll(`[${ATTR}]`).forEach((root) => {
      try {
        setup(root, gsap, reducedMotion);
      } catch (error) {
        console.error("Impact timeline failed on a section:", error);
      }
    });

    debug("impact-timeline", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact timeline failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
