// "Take a 60-second break": the beach table tennis game (src/pingpong, self-contained, left as delivered) as its own stop on the beach path,
// between the AI lab and the desk. It is one more page in the sand world (see WORLD / layoutWorld in main.js), not a section of a scrolling page.
//
// The page rests on the site's sand with the table and paddles lying on it and a taped note, "Game On?". Clicking the note opens the game (its
// start card first); every exit (Back to the beach, Leave the game, the close button, "Skip the game" on the start card) closes it again, back to
// the sand and the table. Scrolling on from there works as on any page.
//
// - Lazy: the game's code and sand photos are a separate chunk, fetched when the page is about two screens away (an IntersectionObserver on the
//   layer; main.js lays it out far below the viewport until then). The game itself is only mounted on click and destroyed on exit, so it costs
//   no GPU while the visitor is just passing by (it is also closed if the page scrolls out of view).
// - While a round is on (`.pp-playing`), the page's wheel / touch / key scrolling is ignored (see blocked() in main.js) so the game gets the
//   input; the music, crowd and dock chips step out of the way (body.game-on). Between rounds, scrolling carries on as usual.
// - The keyboard skip link ("Skip the game") pans on to the desk without opening anything (onSkip).

export function createBreakStop({ el, skipLink, onSkip }) {
  const stage = el.querySelector('#ppGame'), note = el.querySelector('.pp-note');
  let mod = null, game = null, busy = false, closeTimer = 0;
  const playing = () => stage.classList.contains('pp-playing');
  const load = () => (mod ||= import('./pingpong/index.js'));

  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load().catch(() => { mod = null; }); } }, { rootMargin: '250% 0px' });
  near.observe(el);

  async function open() {
    if (game || busy) return;
    busy = true; clearTimeout(closeTimer);
    stage.hidden = false; el.classList.add('pp-open');
    try {
      const { mountPingPong } = await load();
      game = mountPingPong(stage, { onExit: close });
    } catch (err) {
      console.error('The break game could not load', err); mod = null;
      stage.innerHTML = '<div class="pp-fail"><p>The table is closed for now.</p><button type="button" class="pp-failbtn">Back to the beach</button></div>';
      stage.querySelector('.pp-failbtn').addEventListener('click', close);
    }
    busy = false;
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('on')));      // fade the game in once it has its first frame
  }
  function close(instant) {
    if (!el.classList.contains('pp-open')) return;
    stage.classList.remove('on'); el.classList.remove('pp-open');
    const done = () => { try { stage.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* already gone */ } game?.destroy(); game = null; stage.innerHTML = ''; stage.hidden = true; stage.className = 'pp-stage'; document.body.classList.remove('game-on'); };
    clearTimeout(closeTimer);
    if (instant === true) done(); else { closeTimer = setTimeout(() => { done(); note.focus({ preventScroll: true }); }, 650); }   // focus returns to the note once the game's own (focused) controls are gone
  }
  note.addEventListener('click', open);

  // the chips (dock, music, crowd) would sit on the game's controls while a round is on
  new MutationObserver(() => document.body.classList.toggle('game-on', playing())).observe(stage, { attributes: true, attributeFilter: ['class'] });
  // scrolled away (dock, keys, skip link) while the game is open: close it quietly so nothing keeps rendering off screen
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && el.classList.contains('pp-open')) close(true); }).observe(el);

  skipLink?.addEventListener('click', (e) => { e.preventDefault(); onSkip(true); });

  return { playing };
}
