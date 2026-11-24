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
