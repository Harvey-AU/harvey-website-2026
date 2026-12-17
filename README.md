# Harvey website 2026

Motion scripts for the Harvey 2026 Webflow site (harvey-2026.webflow.io).
These are site-specific, so they live here rather than in [webflow-framework](https://github.com/Harvey-AU/webflow-framework), which is shared across client sites.

## Scripts

| File | What it does | Hooks |
| --- | --- | --- |
| `js/smooth-scroll.js` | Site-wide smooth scroll via Lenis 1.3.26 (loaded from jsDelivr), driven by the GSAP ticker when GSAP is present. | `data-lerp` on the script tag (default 0.08) |
| `js/parallax-columns.js` | Hero grid of looping columns with scroll parallax and mouse pan, optionally shrinking from full width into a rounded frame at the container width as it scrolls away. Also runs the Impact Report Clients mosaic behind its text box. | `[data-parallax-columns]` section, `data-parallax-columns-shrink/-radius/-border`, `-intro-while="view"` for a wall further down the page |
| `js/pinned-steps.js` | Pinned numbered steps with image wipes, optional per-step colours and an optional index that marks the current step (needs GSAP + ScrollTrigger). Also runs the Good Native apps stage; `-start` sets where it pins (e.g. a little below centre, clear of the nav). | `[data-pinned-steps]` section, `data-pinned-steps-bg/-fg/-sub/-accent` on steps, `-index` markers |
| `js/marquee.js` | Seamless endless row at a constant speed, with optional odd/even item split and scroll-velocity boost. | `[data-marquee]` strip, `data-marquee-items`, `data-marquee-boost` |
| `js/bg-melt.js` | Page background that melts between section colours as each section scrolls up, flipping marked artwork to light-on-dark over dark colours and melting marked text colour with it. | `[data-bg-melt]` sections, `data-bg-melt-fg`, `[data-bg-melt-invert]` artwork, `[data-bg-melt-text]` text |
| `js/smile-field.js` | Pinned statement ringed by a canvas field of grey strokes that curl into yellow rounded smiles, centre first, as it scrolls, while its words light up (needs GSAP + ScrollTrigger). | `[data-smile-field]` section, `[data-smile-field-text]` text, `data-smile-field-length/-color/-from` |
| `js/impact-chapter.js` | Impact chapter in a normal-height section: stats fade in once as they scroll into view, then fill their smile grids and count up (needs GSAP + ScrollTrigger). | `[data-impact-chapter]` section, `-stat`, `-number`, `-grid`, `-smile` |
| `js/work-explorer.js` | Row of work cards that rests at its start and, on desktop with a mouse, scrolls at constant speed from the screen's left/right edge zones or slides by click and drag with a short glide; a drag never follows a card link (needs GSAP). | `[data-work-explorer]` frame, `[data-work-explorer-track]` row, `data-work-explorer-speed` |
| `js/cursor-pill.js` | Pill that rides beside the mouse pointer over marked elements, e.g. "Case study" over work cards, wiping in and out (needs GSAP; not used). | `[data-cursor-pill]` pill, `[data-cursor-pill-text]` label, `data-cursor-text` on targets, `data-cursor-pill-offset` |
| `js/services-index.js` | Services accordion: one row open at a time, sub-services crossfade the case-study showcase on hover, focus or first tap. | `[data-services-index]` list, `data-lead` rows, `data-project` items, `data-key`/`data-url` slides and captions |
| `js/nav-reveal.js` | Header that hides on scroll down and reveals on scroll up (not used yet). | `[data-nav-reveal]` header |
| `js/impact-count.js` | Impact Report figures count up to their own value as they scroll in, keeping any $, commas or suffix (no GSAP needed). | `[data-impact-count="<start>"]` figure, `-duration`, `-delay`, `-offset`, `-trigger="event"` |
| `js/impact-receipt.js` | Impact Report receipt: rolls out of its slot in one go as it scrolls into view (no pin), each figure counting up as its line comes out (via `impact-count.js`), a small bounce as the total lands, plus a highlighter swipe if the total has a background image (needs GSAP + ScrollTrigger). | `[data-impact-receipt]` printer, `-paper`, `-total`, `-duration`, `-start`, `-steps` |
| `js/impact-accordion.js` | Impact Report accordions: native `<details>` rows ease open and closed (height, padding and fade) instead of jumping, and reverse cleanly if clicked mid-way. No GSAP. Reduced motion keeps the native toggle. | `[data-impact-accordion]` wrapper or `details`, `-open` (start open; Webflow drops `open` on publish), `-duration` |
| `js/impact-pair.js` | Impact Report hover pairs: hovering or focusing any member of a pair (e.g. a quote phrase and its numbered note) lights every member, both ways, every time. No GSAP. | `[data-impact-pair="key"]`, `-look="highlight"` or `"bold"` |
| `js/impact-reveal.js` | Impact Report photo uncover: marked image frames open their clip from the bottom while easing out of a slight zoom, as they scroll in, and copy marked to go with a photo fades up on the same trigger and timing; signatures write on with a soft left-to-right pen wipe; split-text masks get room for descenders (needs GSAP + ScrollTrigger). The other Impact Report entrances are Webflow Interactions (below). | `[data-impact-reveal="uncover"]` frame, `[data-impact-reveal="with-photo"]` copy beside it, `[data-impact-reveal="sign"]` signature, `-delay`, `-start`, `-scale`, `-duration` |
| `js/impact-rotator.js` | Impact Report rotating phrase: the end of a line swaps phrases every few seconds, sliding through a mask while the next phrase's highlighter sweeps in; holds while hovered or focused and keeps rotating off screen (no GSAP needed). | `[data-impact-rotator]` wrapper, `-phrase`, `-interval` |
| `js/impact-spotlight.js` | Impact Report client spotlight: a row of names over stacked slides that rotates every few seconds with a filling timer line, keeps going on hover, holds for keyboard focus, waits off screen and jumps on click; slide images are fetched and decoded up front so a switch never waits (needs GSAP for motion). | `[data-impact-spotlight]` section, `-tab`, `-slide`, `-text`, `-image` |
| `js/impact-timeline.js` | Impact Report sideways timeline: on desktop the section pins and scrolling moves the row sideways, a progress line fills, each photo uncovers once its card is mostly on screen and the last card holds briefly before the page moves on (`-hold`); smaller screens swipe the row, with the row's own scrollbar hidden when there is a fill line (needs GSAP + ScrollTrigger for the pin). | `[data-impact-timeline]` section, `-track`, `-fill`, `-photo` |
| `js/impact-video.js` | Impact Report video cover: a sharp still links to the video on YouTube; a click swaps it for the YouTube player, which starts straight away, so no YouTube code loads before then (no GSAP). Without the script the link opens YouTube. | `[data-impact-video]` link around the cover, `[data-impact-video-play]` button |

Each file's header comment documents its full markup and settings.

These effects are built in Webflow Interactions instead, and are edited in the Designer's Interactions panel:

| Interaction | What it does | Hooks |
| --- | --- | --- |
| Pinned reveal - pin (desktop), - words (desktop), - words (mobile), - fade content above | Intro section that pins on desktop while its words light up as it scrolls, with the content above fading out. | `section_intro` section with `intro_heading` and `intro_sub` inside, `[data-pinned-reveal-fade]` content |
| Impact \| Fade up | Impact Report copy fades up 24px as it scrolls in. | `[data-impact-reveal="fade"]` |
| Impact \| Light up words | Impact Report lead lines light up word by word as they scroll through the screen. | `[data-impact-reveal="light"]` |
| Impact \| Hero entrance, Impact \| Chapter header entrance | On load: breadcrumb and tag fade in, the title rises word by word, the intro fades up. | Impact \| Hero and Impact \| Chapter header components |
| Impact \| Hero photo parallax | The landing hero photo drifts slower than the page. | Impact \| Hero component |
| Impact \| Hero photo pins under the letter | Desktop: the landing team photo pins for about half a screen, shrinking to 94% and dimming, while the founder's letter (z-index 2) slides up over it. The pin adds no spacing because the photo's parent is a flex box, which is what lets the letter overlap. | Impact \| Hero component, `section_impact-letter` |
| Impact \| Chapter cards rise, Impact \| Team cards rise | Cards rise in one after another as their row scrolls in. | Impact \| Chapters component, Team page team list |
| Impact \| Chapter card hover | Hovering a chapter card eases its photo in to 104%, turns the Read chapter button yellow and nods its smile. | Impact \| Chapters component |
| Impact \| Past report arrow nudge | Hovering a past report row nudges its arrow up and to the right. | `impact-past_row` rows (Good Native page) |
| Impact \| Want note 01–03 lights its phrase | Hovering a What we want note flips its phrase in the quote above to yellow on ink. | Team page, What we want notes |
| Impact \| Want notes draw in, Impact \| Gap notes draw in | Each note's top rule draws left to right, then its words fade up, note by note. | `impact-note_rule` rules and `[data-impact-draw="text"]` (Team, Good Native) |
| Impact \| Years rule fills | The yellow rule between 2003 and 2026 fills while `impact-count.js` counts the year, then the lead fades up. | Good Native, Where it started |
| Impact \| Ritual tiles rise two by two, Impact \| Says rows rise | Team ritual tiles rise in pairs; the two What clients say rows rise in turn (the rows themselves run on `marquee.js`). | Team rituals grid, Clients `impact-says_row` |
| Impact \| Logo wall draws in | Each Clients logo group's hairline draws left to right, then its logos fade up in a diagonal wave from the top left. | `impact-logos_service` groups, `impact-note_rule`, `impact-logos_tile` |
| Impact \| Letter video grows in | The founder's video grows from 86% to full width as it scrolls up the screen. | Impact \| Founder's letter component |
| Impact \| Acknowledgement arrives | Label and heading fade up, then the photo, then the paragraph naming the Traditional Owners. | Impact \| Acknowledgement component |
| Impact \| Statement rises word by word | The Good Native Why it matters statement rises word by word, then the copy and button fade up. | Good Native, `section_impact-why` |

No build step: files are served as they are.

## Loading

Scripts load from jsDelivr, pinned to a release tag (`X.Y.Z` below; `npm run release-status` prints the latest):

```html
<script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/smooth-scroll.js" data-lerp="0.12" defer></script>
<script src="https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/parallax-columns.js" defer></script>
```

## Developing

`npm run dev` serves the live site at http://localhost:4321 (or the next free port) with its jsDelivr scripts swapped for the local `js/` files.
The page reloads when a script changes.
Set `SITE` to preview another Webflow domain.
Set `SCRIPTS=impact-chapter,smile-field` to also load local scripts the live footer does not load yet.

`npm install` points git at `.githooks/`, whose `pre-push` refuses to push a branch whose PR is already merged.

## Releasing a change

1. Merge to `main`, then run `npm run release-status` to see the latest tag, untagged commits and what the live footer loads.
2. Tag it and push the tag: `git tag vX.Y.Z origin/main && git push origin vX.Y.Z`.
3. Check jsDelivr serves it: `https://cdn.jsdelivr.net/gh/Harvey-AU/harvey-website-2026@X.Y.Z/js/marquee.js` returns the script, not a 404.
4. In Webflow, swap the old `@version` for the new one on every script line in the Home page footer code, then publish.

Step 2 must land before step 4.
A footer pointing at a tag that does not exist yet 404s every script and breaks all the motion on the page.
A tag is immutable, so the live site only changes when the footer URL does.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together.
