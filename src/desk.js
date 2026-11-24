import { content as c, desk as d } from './content.js';

// The "desk": a sand surface scattered with paper artifacts (notes card, open notebook, spiral notebook,
// clipped wishlist). They drop in one after another as the visitor scrolls, then tilt gently with the pointer.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const LAND = { w: 1400, h: 900 }, PORT = { w: 800, h: 1400 };

const flower = `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M62 98 C60 130 52 150 46 168" stroke="#6b7a3a" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M46 150 c-14-4-22-14-22-24 c12 0 22 8 24 18z" fill="#6f8a3e"/><g transform="translate(62 60) rotate(-12)">
  <ellipse rx="40" ry="42" fill="#d9b25a"/><path d="M-36 -10 C-30 -44 6 -52 30 -34 C48 -18 40 22 14 36 C-14 48 -42 28 -36 -10z" fill="#e8c878"/>
  <path d="M-22 -4 C-18 -30 8 -34 24 -18 C34 -4 26 18 6 24 C-14 30 -28 14 -22 -4z" fill="#d1a247"/>
  <path d="M-8 2 C-6 -14 8 -16 14 -6 C18 4 10 12 0 12 C-8 12 -12 8 -8 2z" fill="#b98a35"/></g></svg>`;
const tree = `<svg viewBox="0 0 90 100" aria-hidden="true"><rect x="0" y="62" width="90" height="38" fill="#a9d17a"/><rect x="42" y="50" width="6" height="30" fill="#7a5a3a"/>
  <g fill="#3f8f3f"><path d="M45 52 C20 50 6 36 2 24 C20 26 34 34 45 52z"/><path d="M45 52 C70 50 84 36 88 24 C70 26 56 34 45 52z"/><path d="M45 52 C40 30 46 14 56 6 C58 24 54 40 45 52z"/><path d="M45 52 C48 28 38 14 28 8 C26 26 34 42 45 52z"/></g></svg>`;

export function createDesk() {
  const root = document.getElementById('desk'), w = c.wanted, t = c.thoughts;
  root.innerHTML = `
  <div class="dk-stage" id="dkStage">
    <article class="it it-book" data-a="0.04" data-d="3">
      <div class="bk-page bk-l"><h4>${d.philosophy.design.title}</h4><ul>${d.philosophy.design.lines.map((x) => `<li>${x}</li>`).join('')}</ul><div class="bk-stamp"><div>${tree}</div><b>BEACH</b><i>90</i></div></div>
      <div class="bk-page bk-r"><h4>${d.philosophy.life.title}</h4><ul>${d.philosophy.life.lines.map((x) => `<li>${x}</li>`).join('')}</ul><div class="bk-flower">${flower}<i class="tape"></i></div></div>
    </article>
    <article class="it it-spiral" data-a="0.16" data-d="4">
      <i class="rings"></i>
      <div class="sp-body"><h4>${d.written.title}</h4>
        <ol>${t.items.map((a) => `<li><a href="${a.href}" target="_blank" rel="noopener"><span>${a.title}</span><em>${a.date}</em></a></li>`).join('')}</ol>
        <a class="sp-more" href="${t.substack}" target="_blank" rel="noopener">${d.written.more}</a></div>
      <figure class="sp-photo"><i class="tape"></i><div></div></figure>
    </article>
    <article class="it it-notes" data-a="0.28" data-d="2">
      <div class="n-bar"><span>‹ Notes</span><b><i>•••</i>Done</b></div>
      <h3><mark>${d.noteTitle}</mark></h3>
      <ul class="n-yes">${w.yes.map((x) => `<li>${x}</li>`).join('')}</ul>
      <p class="n-no"><u>Not for me:</u> ${w.no.join(' · ')}</p>
      <p class="n-note">${w.note}</p>
    </article>
    <article class="it it-wish" data-a="0.42" data-d="5">
      <i class="paper"></i><i class="clip"><b></b></i>
      <div class="w-body"><h4>${d.wishlist.title}</h4>
        <ul>${d.wishlist.items.map((x) => `<li><i></i><span>${x}</span></li>`).join('')}</ul></div>
    </article>
    <svg class="it it-heart" data-a="0.55" data-d="1" viewBox="0 0 120 130" aria-hidden="true"><path d="M60 118 C20 84 8 58 14 36 C20 14 46 12 60 34 C72 6 106 8 112 34 C118 60 98 90 60 118z" fill="none" stroke="#6b5438" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
    <svg class="it it-arrow" data-a="0.6" data-d="1" viewBox="0 0 160 220" aria-hidden="true"><path d="M20 10 C90 6 130 24 92 50 C60 70 40 56 56 40 C74 24 110 60 76 100 C56 124 52 150 80 178" fill="none" stroke="#6b5438" stroke-width="3.5" stroke-linecap="round"/><path d="M66 166 L84 184 L104 160z" fill="#6b5438"/></svg>
    <p class="it it-quote" data-a="0.66" data-d="1">${d.quote}</p>
  </div>`;
  const stage = root.querySelector('#dkStage'), its = [...root.querySelectorAll('.it')];
  its.forEach((el) => el.style.setProperty('--d', el.dataset.d || 2));

  function layout() {
    const W = innerWidth, H = innerHeight, port = W / H < 1.12, S = port ? PORT : LAND;
    stage.classList.toggle('port', port); stage.classList.toggle('land', !port);
    stage.style.width = S.w + 'px'; stage.style.height = S.h + 'px';
    stage.style.setProperty('--k', Math.min(W / S.w, H / S.h) * 0.97);
  }
  addEventListener('resize', layout); layout();
  addEventListener('pointermove', (e) => {
    stage.style.setProperty('--mx', ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
    stage.style.setProperty('--my', ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
  });

  let last = -1;
  return {
    update(B, C = 0) {
      const key = B + C * 7; if (Math.abs(key - last) < 0.0004) return; last = key;
      its.forEach((el) => el.style.setProperty('--t', easeOut(clamp((B - 0.36 - +el.dataset.a * 0.55) / 0.28)).toFixed(4)));
      root.classList.toggle('live', B > 0.9 && C < 0.02);
    },
  };
}
