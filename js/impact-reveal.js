/**
 * Impact reveal
 *
 * The small entrance moves shared by the Impact Report pages: titles rise
 * word by word, photos uncover from the bottom, cards rise in one after
 * another, copy fades up, lead lines light up word by word as they scroll,
 * and a photo can drift a little slower than the page. Each move plays once
 * when its element scrolls into view; elements already on screen at load
 * play straight away.
 *
 * The layout lives in Webflow: style everything as it should look at the
 * end. Without JavaScript, without GSAP or with reduced motion, everything
 * simply shows.
 *
 * Needs GSAP with ScrollTrigger (and SplitText for "words" and "light"),
 * e.g. from Webflow's GSAP integration. Without SplitText, "words" fades up
 * instead and "light" shows the text as is.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-reveal.js" defer></script>
 *
 * Markup (attribute data-impact-reveal, its value picks the move):
 *   [data-impact-reveal="words"]       A heading. Its words rise into place
 *                                      through a mask (0.8s, 0.06s apart).
 *   [data-impact-reveal="fade"]        Anything. Fades up 24px (0.7s).
 *   [data-impact-reveal="uncover"]     An image frame. Its clip opens from
 *                                      the bottom (1.2s) while the image
 *                                      inside eases from -scale to 100%.
 *   [data-impact-reveal="group"]       A row or list, e.g. a CMS list. Its
 *                                      [data-impact-reveal-item] children
 *                                      rise in one after another; with none
 *                                      marked, its direct children do.
 *   [data-impact-reveal="light"]       A lead line. Its words light up from
 *                                      faint to full in reading order as it
 *                                      scrolls through the screen.
 *   [data-impact-reveal-parallax="0.15"]
 *                                      An image inside a clipped frame.
 *                                      Drifts down by that share of its
 *                                      height as the frame scrolls away, and
 *                                      is scaled up to cover the gap. Can
 *                                      sit on the same image as an uncover.
 *
 * Settings on any [data-impact-reveal]:
 *   -delay="0.2"                       Seconds before it plays.
 *   -start="top 85%"                   ScrollTrigger start (default top 88%).
 * On "uncover":   -scale="1.08"        Starting scale of the image inside.
 * On "group":     -stagger="0.12"      Seconds between items.
 * On "light":     -end="bottom 45%"    Where the last word is lit.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-reveal";

  function numberAttr(el, name, fallback) {
    const value = parseFloat(el.getAttribute(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function settings(el) {
    return {
      delay: numberAttr(el, `${ATTR}-delay`, 0),
      start: el.getAttribute(`${ATTR}-start`) || "top 88%",
    };
  }

  // Plays once; ScrollTrigger fires straight away if the start is already passed
  function onEnter(el, start, play) {
    window.ScrollTrigger.create({ trigger: el, start, once: true, onEnter: play });
  }

  function splitWords(el) {
    const SplitText = window.SplitText;
    if (!SplitText) return null;
    window.gsap.registerPlugin(SplitText);
    return SplitText.create(el, { type: "words", mask: "words", wordsClass: "impact-reveal-word" });
  }

  function fade(el, gsap) {
    const { delay, start } = settings(el);
    gsap.set(el, { autoAlpha: 0, y: 24 });
    onEnter(el, start, () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.7, delay, ease: "power2.out" }));
  }

  function words(el, gsap) {
    const split = splitWords(el);
    if (!split || !split.words.length) {
      fade(el, gsap);
      return;
    }
    const { delay, start } = settings(el);
    gsap.set(split.words, { yPercent: 110 });
    onEnter(el, start, () =>
      gsap.to(split.words, { yPercent: 0, duration: 0.8, stagger: 0.06, delay, ease: "power3.out" })
    );
  }

  function uncover(el, gsap) {
    const { delay, start } = settings(el);
    const image = el.querySelector("img");
    const scale = numberAttr(el, `${ATTR}-scale`, 1.08);
    // A parallax image owns its own scale, so ease the frame instead
    const target = image && !image.hasAttribute(`${ATTR}-parallax`) ? image : el;
    gsap.set(el, { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(target, { scale });
    onEnter(el, start, () => {
      gsap.to(el, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, delay, ease: "power3.inOut" });
      gsap.to(target, { scale: 1, duration: 1.4, delay, ease: "power3.out" });
    });
  }

  function group(el, gsap) {
    const { delay, start } = settings(el);
    const marked = el.querySelectorAll(`[${ATTR}-item]`);
    const items = marked.length ? [...marked] : [...el.children];
    if (!items.length) return;
    const stagger = numberAttr(el, `${ATTR}-stagger`, 0.12);
    gsap.set(items, { autoAlpha: 0, y: 40 });
    onEnter(el, start, () =>
      gsap.to(items, { autoAlpha: 1, y: 0, duration: 0.9, stagger, delay, ease: "power3.out" })
    );
  }

  function light(el, gsap) {
    const split = splitWords(el);
    if (!split || !split.words.length) return;
    gsap.fromTo(
      split.words,
      { opacity: 0.2 },
      {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: el.getAttribute(`${ATTR}-start`) || "top 80%",
          end: el.getAttribute(`${ATTR}-end`) || "bottom 45%",
          scrub: true,
        },
      }
    );
  }

  function parallax(image, gsap) {
    const amount = numberAttr(image, `${ATTR}-parallax`, 0.15);
    if (!amount) return;
    const frame = image.parentElement || image;
    const onScreen = frame.getBoundingClientRect().top < window.innerHeight;
    const drift = amount * 50;
    gsap.set(image, { scale: 1 + amount });
    gsap.fromTo(
      image,
      { yPercent: onScreen ? 0 : -drift },
      {
        yPercent: drift,
        ease: "none",
        scrollTrigger: { trigger: frame, start: onScreen ? "top top" : "top bottom", end: "bottom top", scrub: true },
      }
    );
  }

  const MOVES = { words, fade, uncover, group, light };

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
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!gsap || !window.ScrollTrigger) {
      debug("impact-reveal", "init", "GSAP or ScrollTrigger missing, staying static", "warn");
      return;
    }
    if (reducedMotion) {
      debug("impact-reveal", "init", "Reduced motion, staying static", "info");
      return;
    }
    gsap.registerPlugin(window.ScrollTrigger);
    syncLenis();

    document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
      const move = MOVES[el.getAttribute(ATTR)];
      if (!move) return;
      try {
        move(el, gsap);
      } catch (error) {
        console.error("Impact reveal failed on an element:", error);
        gsap.set(el, { clearProps: "all" });
      }
    });

    document.querySelectorAll(`[${ATTR}-parallax]`).forEach((image) => {
      try {
        parallax(image, gsap);
      } catch (error) {
        console.error("Impact reveal parallax failed:", error);
      }
    });

    window.ScrollTrigger.refresh();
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
