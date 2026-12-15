/**
 * Impact pair
 *
 * Links things that mean the same thing on an Impact Report page, e.g. a
 * phrase in a quote and the numbered note that explains it. Hovering or
 * focusing any member of a pair lights every member, whichever one the
 * visitor points at. Plain JavaScript and CSS, no GSAP.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-pair.js" defer></script>
 *
 * Markup:
 *   [data-impact-pair="key"]           Every member of one pair shares a key
 *                                      (e.g. "1"). Members get the class
 *                                      is-impact-paired while any member is
 *                                      hovered or focused.
 *
 * Settings on a member:
 *   -look="highlight"                  Ink background, yellow text.
 *   -look="bold"                       Text turns bold.
 *   (no -look)                         Triggers the pair but doesn't change.
 *
 * Colours can be themed with --impact-pair-bg and --impact-pair-fg.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-pair";
  const LIT = "is-impact-paired";

  const CSS = `
[${ATTR}-look="highlight"]{transition:background-color .25s ease,color .25s ease}
[${ATTR}-look="highlight"].${LIT}{background-color:var(--impact-pair-bg,#151514);color:var(--impact-pair-fg,#ffb200)}
[${ATTR}-look="bold"].${LIT}{font-weight:600}
`;

  function injectStyles() {
    if (document.getElementById("impact-pair-styles")) return;
    const style = document.createElement("style");
    style.id = "impact-pair-styles";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function start() {
    const groups = new Map();
    document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
      if (el.hasAttribute(`${ATTR}-ready`)) return;
      const key = el.getAttribute(ATTR);
      if (!key) return;
      el.setAttribute(`${ATTR}-ready`, "");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    });
    if (!groups.size) return;
    injectStyles();

    groups.forEach((members) => {
      // Count active members, so moving between two members of the same
      // pair (e.g. from a note onto its title) never flickers off
      let active = 0;
      const set = (lit) => members.forEach((el) => el.classList.toggle(LIT, lit));
      const enter = () => {
        active += 1;
        set(true);
      };
      const leave = () => {
        active = Math.max(active - 1, 0);
        if (!active) set(false);
      };
      members.forEach((el) => {
        el.addEventListener("mouseenter", enter);
        el.addEventListener("mouseleave", leave);
        el.addEventListener("focusin", enter);
        el.addEventListener("focusout", leave);
      });
    });

    debug("impact-pair", "init", `${groups.size} pairs ready`, "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact pair failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
