# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```powershell
npm install
npm run dev       # Vite dev server (http://localhost:5173)
npm run build     # static site to dist/
npm run preview   # serve the built dist/
```

No linter or test suite is configured. Verify changes in the browser; the sequence is scroll-driven, so test by dispatching `wheel` events (see "Scroll model").

## Architecture

A scroll-driven, single-page portfolio: vanilla JS + Vite + `three`. No framework. The page itself never scrolls (`body.locked`); wheel / touch / key input drives hand-rolled progress values instead.

**Flow:** intro video → "Enter the Beach" → drone clip → About-me paper note (peels in/out) → one continuous sand world of sections: case-study page (shells heap → spread, postcard + polaroids → case-study popups) → AI newspaper on a beanbag chair (flips to experiments → popups) → desk of paper artifacts → buried reminder (wipe sand) → contact booklet (opens). The old hero/3D-beach scene (`scene.js`, `ui.js` `render()`) still exists but is deliberately not revealed yet (`reveal()` in `main.js` is unused).

### Scroll model (`src/main.js`)
- Progress values, each 0..1 with a smoothed twin (`*d`): `shells` target (spread), `At` (AI), `Bt` (desk), `Ct` (reminder), `Dt` (contact). `onScrub` routes input to the first unfinished stage; scrolling up unwinds in reverse. `armReopen` brings the About note back when pulling up at the very start.
- `layoutWorld()` lays the sections out one screen apart with plain sand spacer pages between them and pans the whole stack by camera position `cam` (a handoff crosses a spacer, then arrives at the next section). Sections do not fade; earlier artifacts stay in place and pan away. Every layer is `position: fixed` and moved with `translate3d(...vh)`; don't give section roots their own opacity/visibility.
- Sand continuity: all sand layers use `--sandbg`; alternate layers are mirrored (`scaleY(-1)`) so edges tile. Spacers are mirrored; case study page, AI, desk, reminder, contact are not. Keep this alternation if you add or remove a page.
- Each section module exposes `update(progress, ...)` called per frame from `main.js`; its own animation windows are tuned to the pan windows in `layoutWorld`.

### Modules
- `shells.js`: procedural Three.js shells/starfish (parametric geometry, canvas textures, shadows); `setTarget/target/progress` drive heap → ring.
- `ui.js`: `renderNote`, `renderPostcard`, `renderCases`/`fillCase` (frosted case-study popup, also used for AI experiments with `kind = 'lab'`).
- `ai.js`: chair + shadow cut-outs, DOM newspaper projected onto the photo with a homography (`QUAD`, `PW/PH`, `BBOX`); flip animation; experiments list.
- `desk.js`, `remind.js` (canvas sand cover, wipe + grain), `contact.js` (3D booklet), `peel.js` (page-peel via clip-path polygons + mirrored flap).
- `content.js` holds all copy and data. Placeholders are marked `[swap]`. `aiNews` is an unverified snapshot of AI headlines: refresh before publishing.
- Chair/sand assets in `public/` (`ai-chair.webp`, `ai-shadow.webp`, `sand.webp`, `intro.mp4`, `transition.mp4`) were prepared offline; the paper position/shape is tuned to the chair image, so changing the image means updating `QUAD`/`BBOX` in `ai.js`.
