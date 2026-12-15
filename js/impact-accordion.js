/**
 * Impact accordion
 *
 * Native <details> rows open and close at once. This eases them instead:
 * the content grows from nothing and fades in on open, and on close it folds
 * back and fades out before the row actually closes. Clicking again part-way
 * reverses from wherever it is. Each row opens on its own.
 *
 * The rows stay real <details>/<summary> in Webflow, so without JavaScript,
 * or with reduced motion, they open and close natively; keyboard, find in
 * page and screen readers keep working either way.
 *
 * No GSAP needed (Web Animations API).
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-accordion.js" defer></script>
 *
 * Markup:
 *   [data-impact-accordion]            A wrapper around the rows (or a single
 *                                      <details> carrying it).
 *     details > summary + content      Each row: its summary, then one element
 *                                      holding everything that opens. Anything
 *                                      inside the content (e.g. a "−" icon
 *                                      over the "+") fades with it.
 *     details[-open]                   Starts open. Webflow drops the native
 *                                      open attribute when it publishes, so
 *                                      this one is set by the script.
 *
 * Settings on [data-impact-accordion]:
 *   -duration="0.45"                   Seconds to open or close.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-accordion";
  const EASE = "cubic-bezier(.2,.7,.1,1)";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function setup(row, duration) {
    const summary = row.querySelector(":scope > summary");
    const content = summary?.nextElementSibling;
    if (!summary || !content || row.hasAttribute(`${ATTR}-ready`)) return;
    row.setAttribute(`${ATTR}-ready`, "");

    let animation = null;
    let closing = false;

    // The content's full open size, padding included, so it can fold to 0
    function openSize() {
      const style = getComputedStyle(content);
      return { height: `${content.scrollHeight}px`, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom };
    }

    // Where the content is now, mid-animation or at rest
    function currentSize() {
      const style = getComputedStyle(content);
      return { height: style.height, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, opacity: style.opacity };
    }

    function run(from, to, onDone) {
      if (animation) animation.cancel();
      content.style.overflow = "hidden";
      animation = content.animate([from, to], { duration: duration * 1000, easing: EASE });
      animation.onfinish = () => {
        animation = null;
        content.style.overflow = "";
        if (onDone) onDone();
      };
    }

    function open() {
      const from = animation ? currentSize() : { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 };
      closing = false;
      row.open = true;
      run(from, { ...openSize(), opacity: 1 });
    }

    function close() {
      const from = animation ? currentSize() : { ...openSize(), opacity: 1 };
      closing = true;
      run(from, { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 }, () => {
        closing = false;
        row.open = false;
      });
    }

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      if (!row.open || closing) open();
      else close();
    });
  }

  function start() {
    // Rows marked to start open, with or without motion
    document.querySelectorAll(`[${ATTR}] details[${ATTR}-open], details[${ATTR}][${ATTR}-open]`).forEach((row) => {
      row.open = true;
    });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      debug("impact-accordion", "init", "Reduced motion, rows open natively", "info");
      return;
    }
    document.querySelectorAll(`[${ATTR}]`).forEach((root) => {
      const duration = Math.max(numberAttr(root, `${ATTR}-duration`, 0.45), 0.1);
      const rows = root.matches("details") ? [root] : [...root.querySelectorAll("details")];
      rows.forEach((row) => {
        try {
          setup(row, duration);
        } catch (error) {
          console.error("Impact accordion failed on a row:", error);
        }
      });
    });
    debug("impact-accordion", "init", "Ready", "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact accordion failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
