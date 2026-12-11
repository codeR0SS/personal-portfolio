// The music chip: a small glass player to the right of the dock (the mirror of the beach status chip on the left).
// Round play / pause button, the station name, and a "next station" button. Nothing plays until it is tapped.
import { music } from './content.js';
import * as engine from './music.js';

export function createMusicPlayer() {
  const tracks = music.tracks;
  let i = 0, playing = false;
  const el = document.createElement('aside');
  el.className = 'mp'; el.setAttribute('aria-label', 'Music player');
  el.innerHTML = `
    <button class="mp-play" type="button" aria-label="Play music" aria-pressed="false">
      <svg class="mp-i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>
      <svg class="mp-i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
    </button>
    <div class="mp-txt" aria-live="polite"><b class="mp-t"></b><span class="mp-s"></span></div>
    <i class="mp-eq" aria-hidden="true"><s></s><s></s><s></s></i>
    <button class="mp-next" type="button" aria-label="Next station"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l9-6.5zM16.5 5.5H19v13h-2.5z"/></svg></button>`;
  document.body.appendChild(el);
  const play = el.querySelector('.mp-play'), next = el.querySelector('.mp-next'), t = el.querySelector('.mp-t'), s = el.querySelector('.mp-s');

  function paint() {
    const tr = tracks[i];
    el.classList.toggle('playing', playing);
    play.setAttribute('aria-pressed', playing); play.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    if (playing) { t.textContent = tr.title; s.textContent = tr.mood; }
    else { t.textContent = 'Set the vibe'; s.textContent = `${tracks.length} stations · tap play`; }
  }
  play.addEventListener('click', () => { playing = !playing; if (playing) engine.play(tracks[i]); else engine.pause(); paint(); });
  next.addEventListener('click', () => { playing = true; i = (i + 1) % tracks.length; engine.play(tracks[i]); paint(); });   // next station (starts the music if it was off)
  paint();

  return {
    show(on, dark) { el.classList.toggle('show', !!on); el.dataset.theme = dark ? 'dark' : 'light'; },
  };
}
