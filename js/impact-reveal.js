/**
 * Impact reveal
 *
 * The photo uncover on the Impact Report pages: as a marked image frame
 * scrolls into view, its clip opens from the bottom up while the frame eases
 * from a slight zoom to its own size. Frames already on screen at load play
 * straight away.
 *
 * Everything else on those pages that moves on entrance (titles rising word
 * by word, copy fading up, cards rising in turn, lead lines lighting up,
 * the hero photo's parallax) is built in Webflow Interactions, which cannot
 * animate a clip. This script covers only that gap.
 *
 * The layout lives in Webflow: style the frame as it should look at the end.
 * Without JavaScript, without GSAP or with reduced motion, the photos show.
 *
 * Needs GSAP with ScrollTrigger, e.g. from Webflow's GSAP integration.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-reveal.js" defer></script>
 *
 * Markup:
 *   [data-impact-reveal="uncover"]     An image frame (clipped to its own
 *                                      box, e.g. rounded corners). Leave the
 *                                      image inside free for Interactions,
 *                                      e.g. a parallax drift.
 *
 * Settings on the frame:
 *   -delay="0.2"                       Seconds before it plays.
 *   -start="top 85%"                   ScrollTrigger start (default top 88%).
 *   -scale="1.08"                      Starting scale of the frame; "1" for
 *                                      no zoom, e.g. on a frame that an
 *                                      Interaction also scales.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-reveal";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function uncover(frame, gsap) {
    const delay = numberAttr(frame, `${ATTR}-delay`, 0);
    const scale = numberAttr(frame, `${ATTR}-scale`, 1.08);
    const zoom = scale !== 1;
    gsap.set(frame, zoom ? { clipPath: "inset(100% 0% 0% 0%)", scale } : { clipPath: "inset(100% 0% 0% 0%)" });
    // Plays once; ScrollTrigger fires straight away if the start is already passed
    window.ScrollTrigger.create({
      trigger: frame,
      start: frame.getAttribute(`${ATTR}-start`) || "top 88%",
      once: true,
      // Measured after pins created later on the page (receipt, timeline,
      // pinned steps), so frames below them start at the right place
      refreshPriority: -1,
      onEnter: () => {
        gsap.to(frame, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, delay, ease: "power3.inOut" });
        if (zoom) gsap.to(frame, { scale: 1, duration: 1.4, delay, ease: "power3.out" });
      },
    });
  }

  // Keep ScrollTrigger in step with Lenis, whether smooth scroll started
  // before or after this script
  function syncLenis() {
    const update = () => window.ScrollTrigger.update();
    const wire = (lenis) => {
      if (!lenis || lenis.__impactRevealSynced) return;
      lenis.__impactRevealSynced = true;
      lenis.on("scroll", update);
    };
    wire(window.WebflowFramework?.lenis);
    document.addEventListener("smoothScrollReady", (event) => wire(event.detail?.lenis));
  }

  function start() {
    const gsap = window.gsap;
    if (!gsap || !window.ScrollTrigger) {
      debug("impact-reveal", "init", "GSAP or ScrollTrigger missing, staying static", "warn");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      debug("impact-reveal", "init", "Reduced motion, staying static", "info");
      return;
    }
    gsap.registerPlugin(window.ScrollTrigger);
    syncLenis();

    document.querySelectorAll(`[${ATTR}="uncover"]`).forEach((frame) => {
      try {
        uncover(frame, gsap);
      } catch (error) {
        console.error("Impact reveal failed on a frame:", error);
        gsap.set(frame, { clearProps: "clipPath,scale" });
      }
    });

    debug("impact-reveal", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact reveal failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
