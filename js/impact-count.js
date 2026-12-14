/**
 * Impact count
 *
 * A marked figure counts up to its own value when it scrolls into view, e.g.
 * the 2003 → 2026 year on the Good Native page. The figure's text in Webflow
 * is the final value, so without JavaScript or with reduced motion it simply
 * shows. Prefixes, suffixes, thousands separators and decimals in that text
 * are kept while counting ("$333,009", "27+", "4.5x").
 *
 * No GSAP needed: an IntersectionObserver starts the count and
 * requestAnimationFrame runs it. Anything else around the figure (a rule
 * filling, a lead fading in after it) is built in Webflow Interactions.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-count.js" defer></script>
 *
 * Markup:
 *   [data-impact-count="2003"]         The figure; the value is where the
 *                                      count starts (default 0).
 *
 * Settings on the figure:
 *   -duration="1.6"                    Seconds to count (default 1.6).
 *   -delay="0.2"                       Seconds before it starts.
 *   -offset="15"                       How far up the screen, in %, the
 *                                      figure must be before it starts
 *                                      (default 15, like "top 85%").
 *   -trigger="event"                   Wait for another script instead of
 *                                      scrolling: it starts when the figure
 *                                      receives an "impact-count:start"
 *                                      event (impact-receipt.js does this as
 *                                      each line prints).
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-count";
  const FIGURE = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  // Split "$333,009" into the parts a count has to keep
  function parse(text) {
    const match = text.trim().match(FIGURE);
    if (!match) return null;
    const [, prefix, digits, suffix] = match;
    const decimals = digits.includes(".") ? digits.split(".")[1].length : 0;
    return {
      prefix,
      suffix,
      decimals,
      grouped: digits.includes(","),
      end: parseFloat(digits.replace(/,/g, "")),
    };
  }

  function format(value, figure) {
    const fixed = value.toFixed(figure.decimals);
    if (!figure.grouped) return figure.prefix + fixed + figure.suffix;
    const [whole, fraction] = fixed.split(".");
    const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return figure.prefix + withCommas + (fraction ? `.${fraction}` : "") + figure.suffix;
  }

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function run(el, figure, from, finalText) {
    const duration = numberAttr(el, `${ATTR}-duration`, 1.6) * 1000;
    const delay = numberAttr(el, `${ATTR}-delay`, 0) * 1000;
    let startTime = null;

    function step(now) {
      if (startTime === null) startTime = now + delay;
      const progress = Math.min(Math.max((now - startTime) / duration, 0), 1);
      el.textContent = format(from + (figure.end - from) * easeOut(progress), figure);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = finalText;
        el.style.fontVariantNumeric = "";
      }
    }

    // Even-width digits stop the figure and its neighbours jittering
    el.style.fontVariantNumeric = "tabular-nums";
    // Write the start value now, not a frame later, so the real value
    // never flashes first
    step(performance.now());
  }

  function watch(el) {
    // Loaded twice (e.g. site and page footer): the second copy would read
    // the start value as the figure's own and end on it
    if (el.hasAttribute(`${ATTR}-ready`)) return;
    el.setAttribute(`${ATTR}-ready`, "");
    const finalText = el.textContent;
    const figure = parse(finalText);
    if (!figure) {
      debug("impact-count", "init", `No number in "${el.textContent}", leaving it`, "warn");
      return;
    }
    const from = numberAttr(el, ATTR, 0);
    const offset = numberAttr(el, `${ATTR}-offset`, 15);

    // Keeps its real value until told to start, so a figure whose starter
    // never runs is still right
    if (el.getAttribute(`${ATTR}-trigger`) === "event") {
      el.addEventListener("impact-count:start", () => run(el, figure, from, finalText), { once: true });
      return;
    }

    el.textContent = format(from, figure);

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        run(el, figure, from, finalText);
      },
      { rootMargin: `0px 0px -${offset}% 0px` }
    );
    observer.observe(el);
  }

  function start() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      debug("impact-count", "init", "Reduced motion, figures stay as written", "info");
      return;
    }
    document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
      try {
        watch(el);
      } catch (error) {
        console.error("Impact count failed on a figure:", error);
      }
    });
    debug("impact-count", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact count failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
