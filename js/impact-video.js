/**
 * Impact video
 *
 * Plays a YouTube video in place of its cover image. The cover is a plain
 * link to the video on YouTube, so without this script a click opens
 * YouTube; with it, a click swaps the cover for the YouTube player, which
 * starts straight away. No YouTube code loads until then. No GSAP.
 *
 * Load standalone on pages that need it (not part of the framework's main.js):
 *   <script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/impact-video.js" defer></script>
 *
 * Markup:
 *   [data-impact-video]          Link to the video (youtube.com/watch?v=…,
 *                                youtu.be/… or youtube.com/embed/…) wrapping
 *                                the cover. Its parent sets the frame size
 *                                (e.g. aspect-ratio 16/9); the player fills it.
 *                                aria-label becomes the player's title.
 *   [data-impact-video-play]     Play button inside the link; grows a little
 *                                on hover and keyboard focus.
 *
 * Ctrl, Cmd, Shift or middle clicks still open YouTube in a new tab.
 */
(function () {
  "use strict";

  const debug = window.WebflowFramework?.debug || function () {};
  const ATTR = "data-impact-video";

  const CSS = `
[${ATTR}-play]{transition:transform .3s ease}
[${ATTR}]:hover [${ATTR}-play],[${ATTR}]:focus-visible [${ATTR}-play]{transform:scale(1.08)}
.impact-video_player{display:block;width:100%;height:100%;border:0}
`;

  function injectStyles() {
    if (document.getElementById("impact-video-styles")) return;
    const style = document.createElement("style");
    style.id = "impact-video-styles";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function videoId(href) {
    try {
      const url = new URL(href, window.location.href);
      if (url.hostname.endsWith("youtu.be")) return url.pathname.slice(1) || null;
      return url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop() || null;
    } catch {
      return null;
    }
  }

  function play(link, id) {
    const player = document.createElement("iframe");
    player.className = "impact-video_player";
    player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1`;
    player.title = link.getAttribute("aria-label") || "YouTube video";
    player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    player.allowFullscreen = true;
    link.replaceWith(player);
    player.focus();
  }

  function start() {
    const links = document.querySelectorAll(`[${ATTR}]`);
    if (!links.length) return;
    injectStyles();

    links.forEach((link) => {
      if (link.hasAttribute(`${ATTR}-ready`)) return;
      const id = videoId(link.getAttribute("href"));
      if (!id) return;
      link.setAttribute(`${ATTR}-ready`, "");
      link.addEventListener("click", (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        play(link, id);
      });
    });

    debug("impact-video", "init", `${links.length} video covers ready`, "info");
  }

  function init() {
    try {
      start();
    } catch (error) {
      console.error("Impact video failed to load:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
