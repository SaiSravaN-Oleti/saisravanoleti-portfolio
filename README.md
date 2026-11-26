# Sai Sravan Oleti — Portfolio · Release 1.4

Static site (no framework): HTML + minified CSS/JS + Three.js. Everything is local, with no third-party requests.

## Deploy (free)
- **Vercel / Netlify:** drag this folder onto the dashboard, or connect the GitHub repo. `vercel.json` and `_headers` already set cache and security headers.
- **GitHub Pages:** push the folder, then Settings > Pages.
- To preview locally: `npx serve .`

## Before you go live (5 minutes)
1. **Domain:** replace `saisravan-portfolio.vercel.app` with your real domain in `index.html` (4 tags near the top), `robots.txt` and `sitemap.xml`.
2. **GitHub button:** it is hidden because no real URL was provided. In `index.html`, search for `GitHub:`, put your profile URL in and remove the comment markers.
3. **WhatsApp:** the number comes from your resume. Remove the WhatsApp button in the contact section if you prefer.

## Editing
Edit the sources in `src/` (`src/css/main.css`, `src/js/world.js`, `src/js/main.js`, `src/js/glass.js`: which surfaces are glass; the glass shader itself is in `src/js/world.js`) and `index.html`, then rebuild:

    npm install
    npm run build

This regenerates `css/main.min.css` and `js/app.min.js` (what the page loads).

- Text, project cards and their scrollable back sides: `index.html` (each card has a `class="scroller"` block)
- Project diagrams and neon wires: `src/js/main.js`
- Colours and fonts: top of `src/css/main.css` (`--red`, `--red-hi`, Geist)
- 3D background and per-chapter colours: `src/js/world.js` (`SHOTS` table)
- Resume: replace `Saisravan_Oleti_Resume.pdf` (keep the file name)

## What changed in 1.1
- All six project cards now carry the full project documentation on their backs (fixed card height, glowing scrollbar); the last card’s back is the Agentforce learning section.
- **Real glass.** Every card, tile, menu and button is rendered as a refractive lens inside the WebGL scene (rounded lens bezel, rainbow dispersion, frost, specular light that follows the pointer), so there are no outline lines and it works in every browser with WebGL, not only Chrome. The droplet button (top right) opens four sliders: Refraction, Rainbow, Frost (0 = fully clear, the default) and Light. Settings are remembered. Browsers without WebGL fall back to a CSS blur version, and slow devices automatically switch rainbow off.
- The page scrollbar now matches the theme, and the points inside the cards have more breathing room.

## What was checked for this release
No console errors or failed requests · fonts loaded · all links and the resume file reachable · every nav link · all 7 flip cards (hover, tap, keyboard; hidden faces are inert) · mobile menu · no horizontal overflow or hero overlap from 360 px phones to 1440 px desktops, including landscape · works with WebGL unavailable, with reduced motion, and with JavaScript off · deep links such as `/#contact`.
Rendering: about 35 draw calls per frame, frame rate capped near 60 (50 on phones), resolution lowers itself on slow devices, animations pause when the tab is hidden.

## Credits
Scroll-world architecture follows MengTo/Skills (MIT). Three.js r149 (MIT, `js/three.LICENSE.txt`). Font: Geist (SIL Open Font Licence).

## Mobile hardening (release 1.4-smooth)
- `#world`/`.veil` use `100lvh`: the canvas no longer resizes with the mobile URL bar (glass stays aligned).
- Card faces swap `visibility` mid-flip, so a browser that drops `backface-visibility` can never show both faces.
- Hover-flip needs `(hover: hover) and (pointer: fine)`; phones that report touches as "mouse" no longer flip cards.
- Phone frame pacing: no more halving of the frame rate on 60/90/120 Hz screens; quality-drop thresholds are per device class.
- WebGL failure (link error, lost context, render exception) falls back to the DOM glass instead of leaving bare text.
- Looping decorative animations pause while scrolling and on the card face that is turned away.
- Note: `js/app.min.js` and `css/main.min.css` were patched to match `src/` (build tooling was unavailable); `npm run build` regenerates them from `src/`.

## v1.5 – smoothness release
- **Cache-proof assets:** `index.html` loads `css/main.min.css?v=1.5.0`, `js/app.min.js?v=1.5.0`, `js/three.min.js?v=1.5.0`. Bump the `?v=` on every deploy so phones never keep an old bundle (the server caches /js and /css for 7 days).
- **Bloom reuse on phones:** bloom is rebuilt every 2nd frame (every 3rd while scrolling) and reused in between, removing 7 of the 9 render passes on those frames. Desktop renders bloom every frame as before.
- **Staged governor:** if a phone still runs slow, the first step is cheaper bloom (no resize hitch), then resolution steps down.
- **Scroll lead:** the glass is positioned from main-thread measurements while the DOM scrolls on the compositor, so it trailed the text. The lenses are now nudged by the scroll velocity × `LEAD_MS` (default 9 ms; `position:fixed` elements are not shifted). Tune live with `?lead=0` (off) … `?lead=16`.
- **Live diagnostics:** open the site with `?perf` for an on-screen overlay: render fps, JS ms/frame, resolution, bloom cadence, draw calls, scroll state.
- `js/app.min.js` in this zip is the concatenated source (world+glass+main+scroll); run `npm install && npm run build` to minify it.
