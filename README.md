# Goa portfolio — a day on a quiet beach

Scroll = time. 5:45 am sunrise → 11:59 pm bonfire. Three.js scene, no framework.

    npm install
    npm run dev      # local preview
    npm run build    # static site in /dist, deploy anywhere (Netlify, Vercel, GitHub Pages)

## Make it yours
- `src/content.js` holds ALL copy. Search for `[swap]`.
- Drop your intro video at `public/intro.mp4` (muted, 16:9). It plays on load; without it a generated sunrise plays.
- Colours/time-of-day: `KEYS` at the top of `src/scene.js`.
- Layout and type: `src/style.css`.
