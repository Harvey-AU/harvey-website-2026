/**
 * Impact receipt
 *
 * The year-in-numbers receipt on the Impact Report landing page prints out
 * of its slot. On desktop the printer pins near the top of the screen and
 * the paper steps out downwards as the page scrolls, like a till printer.
 * Each figure counts up as its line comes out, the highlighted total gets
 * its highlighter swiped across and the paper gives a small bounce, and the
 * barcode comes out last before the page carries on. On smaller screens it
 * prints once, in about two seconds, as it scrolls into view.
 *
 * The receipt is built in full in Webflow, so without JavaScript, without
 * GSAP or with reduced motion it simply shows, printed.
 *
 * Needs GSAP with ScrollTrigger. The count-ups need impact-count.js, with
 * the figures marked data-impact-count-trigger="event"; this script sends
 * each one its start as its line prints.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-receipt.js" defer></script>
 *
 * Markup:
 *   [data-impact-receipt]              The printer: the slot with the paper
 *                                      right under it. Pinned on desktop.
 *     [-paper]                         The receipt, its top lined up with
 *                                      the slot. It shows from the top down,
 *                                      top line first.
 *       [-total]                       Optional: the highlighted total.
 *                                      Style its highlighter as a background;
 *                                      the script sweeps its width in.
 *       [data-impact-count]            Figures to count as their line prints
 *         [data-impact-count-trigger="event"]
 *
 * Settings on [data-impact-receipt]:
 *   -min-width="992"                   Narrowest screen, in px, that pins.
 *   -distance="1.5"                    Screens of scrolling the print takes.
 *   -steps="16"                        Printer steps from start to end.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-receipt";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  // Keep ScrollTrigger in step with Lenis, whether smooth scroll started
  // before or after this script
  function syncLenis() {
    const update = () => window.ScrollTrigger.update();
    const wire = (lenis) => {
      if (!lenis || lenis.__impactReceiptSynced) return;
      lenis.__impactReceiptSynced = true;
      lenis.on("scroll", update);
    };
    wire(window.WebflowFramework?.lenis);
    document.addEventListener("smoothScrollReady", (event) => wire(event.detail?.lenis));
  }

  // How far down the paper, as a share of its height, an element's top or
  // bottom sits
  function shareDown(el, paper, edge) {
    const paperBox = paper.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return paperBox.height ? (box[edge] - paperBox.top) / paperBox.height : 1;
  }

  function setup(root, gsap) {
    const paper = root.querySelector(`[${ATTR}-paper]`);
    if (!paper) {
      debug("impact-receipt", "init", "No paper, leaving the receipt", "warn");
      return;
    }
    const total = paper.querySelector(`[${ATTR}-total]`);
    const lines = [...paper.querySelectorAll('[data-impact-count-trigger="event"]')].map((el) => ({ el, at: 1, done: false }));
    const highlight = total ? { at: 1, done: false } : null;
    const steps = Math.max(Math.round(numberAttr(root, `${ATTR}-steps`, 16)), 2);
    const distance = Math.max(numberAttr(root, `${ATTR}-distance`, 1.5), 0.5);
    const minWidth = numberAttr(root, `${ATTR}-min-width`, 992);
    const state = { out: 1 };

    // A figure counts from the moment any of its line shows, so it never
    // shows its final value first; the highlighter waits for the whole total
    function measure() {
      lines.forEach((line) => {
        line.at = shareDown(line.el, paper, "top");
      });
      if (highlight) highlight.at = shareDown(total, paper, "bottom");
    }

    function swipe() {
      const [, height = "100%"] = getComputedStyle(total).backgroundSize.split(" ");
      gsap.fromTo(total, { backgroundSize: `0% ${height}` }, { backgroundSize: `100% ${height}`, duration: 0.5, ease: "power2.out", clearProps: "backgroundSize" });
      // A tiny settle
      paper.animate([{ translate: "0 6px" }, { translate: "0 -2px" }, { translate: "0 0" }], { duration: 450, easing: "ease-out" });
    }

    // The paper shows from the slot down, top line first; each line starts
    // its count and the total its highlighter once fully out
    function render() {
      const hidden = 1 - state.out;
      paper.style.clipPath = hidden ? `inset(0% 0% ${hidden * 100}% 0%)` : "";
      lines.forEach((line) => {
        if (line.done || state.out < line.at - 0.001) return;
        line.done = true;
        line.el.dispatchEvent(new CustomEvent("impact-count:start"));
      });
      if (highlight && !highlight.done && state.out >= highlight.at - 0.001) {
        highlight.done = true;
        swipe();
      }
    }

    function reset() {
      state.out = 1;
      paper.style.clipPath = "";
    }

    const mm = gsap.matchMedia();

    mm.add(`(min-width: ${minWidth}px)`, () => {
      measure();
      state.out = 0;
      render();
      // A timeline, so the trigger's first refresh waits a tick: refreshed
      // straight away inside matchMedia it loses the scroll position when
      // the screen crosses the breakpoint, and the page jumps to the top
      const print = gsap
        .timeline({
          scrollTrigger: {
            trigger: root,
            start: "top 5%",
            end: () => "+=" + window.innerHeight * distance,
            pin: true,
            // A flex parent would otherwise turn the spacing off
            pinSpacing: true,
            scrub: 0.4,
            invalidateOnRefresh: true,
            onRefresh: measure,
          },
        })
        .to(state, { out: 1, ease: `steps(${steps})`, onUpdate: render });
      return () => {
        print.scrollTrigger?.kill();
        print.kill();
        reset();
      };
    });

    mm.add(`(max-width: ${minWidth - 0.02}px)`, () => {
      measure();
      state.out = 0;
      render();
      const print = gsap
        .timeline({ scrollTrigger: { trigger: root, start: "top 75%", once: true } })
        .to(state, { out: 1, duration: 2, ease: `steps(${steps})`, onUpdate: render });
      return () => {
        print.scrollTrigger?.kill();
        print.kill();
        reset();
      };
    });
  }

  function start() {
    const gsap = window.gsap;
    if (!gsap || !window.ScrollTrigger) {
      debug("impact-receipt", "init", "GSAP or ScrollTrigger missing, receipt stays printed", "warn");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      debug("impact-receipt", "init", "Reduced motion, receipt stays printed", "info");
      return;
    }
    gsap.registerPlugin(window.ScrollTrigger);
    syncLenis();

    document.querySelectorAll(`[${ATTR}]`).forEach((root) => {
      try {
        setup(root, gsap);
      } catch (error) {
        console.error("Impact receipt failed on a receipt:", error);
      }
    });

    debug("impact-receipt", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact receipt failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
