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
 * It also writes signatures on: a soft-edged wipe runs left to right
 * across the signature image, like a pen.
 *
 * And it gives the word and line masks that Webflow Interactions' split
 * text makes a little room below, so tight display headings keep their
 * descenders (the g in "big" was cut off).
 *
 * Markup:
 *   [data-impact-reveal="uncover"]     An image frame (clipped to its own
 *                                      box, e.g. rounded corners). Leave the
 *                                      image inside free for Interactions,
 *                                      e.g. a parallax drift.
 *   [data-impact-reveal="with-photo"]  Copy beside an uncover frame, inside
 *                                      the frame's parent. Fades up on the
 *                                      frame's trigger with the same timing,
 *                                      so text and photo arrive together.
 *                                      If it sits off screen at that moment
 *                                      (stacked under the photo on mobile),
 *                                      it waits for its own scroll-in.
 *   [data-impact-reveal="sign"]        A signature image (or its wrapper).
 *                                      Wipes on once, in about 1.6s.
 *
 * Settings on the frame:
 *   -delay="0.2"                       Seconds before it plays.
 *   -start="top 85%"                   ScrollTrigger start (default top 88%).
 *   -scale="1.08"                      Starting scale of the frame; "1" for
 *                                      no zoom, e.g. on a frame that an
 *                                      Interaction also scales.
 *   -duration="1.6"                    Signatures only: seconds to write.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-reveal";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  const UNCOVER = { duration: 1.2, ease: "power3.inOut" };

  function uncover(frame, gsap) {
    const delay = numberAttr(frame, `${ATTR}-delay`, 0);
    const scale = numberAttr(frame, `${ATTR}-scale`, 1.08);
    const start = frame.getAttribute(`${ATTR}-start`) || "top 88%";
    const zoom = scale !== 1;
    const copy = frame.parentElement ? [...frame.parentElement.querySelectorAll(`[${ATTR}="with-photo"]`)] : [];
    const fadeUp = (els) => gsap.to(els, { autoAlpha: 1, y: 0, delay, ...UNCOVER });
    gsap.set(frame, zoom ? { clipPath: "inset(100% 0% 0% 0%)", scale } : { clipPath: "inset(100% 0% 0% 0%)" });
    if (copy.length) gsap.set(copy, { autoAlpha: 0, y: 24 });
    // Plays once; ScrollTrigger fires straight away if the start is already passed
    window.ScrollTrigger.create({
      trigger: frame,
      start,
      once: true,
      // Measured after pins created later on the page (receipt, timeline,
      // pinned steps), so frames below them start at the right place
      refreshPriority: -1,
      onEnter: () => {
        gsap.to(frame, { clipPath: "inset(0% 0% 0% 0%)", delay, ...UNCOVER });
        if (zoom) gsap.to(frame, { scale: 1, duration: 1.4, delay, ease: "power3.out" });
        const onScreen = copy.filter((el) => el.getBoundingClientRect().top < window.innerHeight);
        if (onScreen.length) fadeUp(onScreen);
        copy
          .filter((el) => !onScreen.includes(el))
          .forEach((el) => {
            window.ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => fadeUp(el) });
          });
      },
    });
  }

  // Split-text masks are exactly one line tall; with a line height of 1
  // that clips descenders. Pad them and pull the line back, so nothing moves.
  const MASK_CSS = `
.gsap_split_word-mask,.gsap_split_line-mask,.gsap_split_char-mask{padding-bottom:.1em;margin-bottom:-.1em}
`;

  function injectMaskStyles() {
    if (document.getElementById("impact-reveal-mask-styles")) return;
    const style = document.createElement("style");
    style.id = "impact-reveal-mask-styles";
    style.textContent = MASK_CSS;
    document.head.appendChild(style);
  }

  // A soft pen edge sweeps left to right; the mask clears once written
  function sign(el, gsap) {
    const delay = numberAttr(el, `${ATTR}-delay`, 0.2);
    const duration = Math.max(numberAttr(el, `${ATTR}-duration`, 1.6), 0.3);
    const EDGE = 14;
    const state = { written: 0 };
    const paint = () => {
      const at = state.written * (100 + EDGE);
      const mask = `linear-gradient(90deg, #000 ${at - EDGE}%, transparent ${at}%)`;
      el.style.webkitMaskImage = mask;
      el.style.maskImage = mask;
    };
    const clear = () => {
      el.style.webkitMaskImage = "";
      el.style.maskImage = "";
    };
    paint();
    window.ScrollTrigger.create({
      trigger: el,
      start: el.getAttribute(`${ATTR}-start`) || "top 90%",
      once: true,
      refreshPriority: -1,
      onEnter: () => {
        gsap.to(state, { written: 1, duration, delay, ease: "power1.inOut", onUpdate: paint, onComplete: clear });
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
    injectMaskStyles();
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
        gsap.set(frame.parentElement?.querySelectorAll(`[${ATTR}="with-photo"]`) || [], {
          clearProps: "opacity,visibility,transform",
        });
      }
    });

    document.querySelectorAll(`[${ATTR}="sign"]`).forEach((el) => {
      try {
        sign(el, gsap);
      } catch (error) {
        console.error("Impact reveal failed on a signature:", error);
        el.style.webkitMaskImage = "";
        el.style.maskImage = "";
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
