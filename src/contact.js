import { content as c } from './content.js';

// "Contact me": a boarding-pass booklet floating in a blue sky. It starts closed; scrolling opens the cover
// (3D hinge on the spine) to reveal the details inside, and scrolling back closes it again.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => x * x * (3 - 2 * x), easeOut = (x) => 1 - Math.pow(1 - x, 3);
const BW = 360, BH = 520; // one page

const plane = (cls = '') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="M60 8 L8 30 L22 36 L26 54 L34 42 L48 50z" fill="currentColor"/><path d="M22 36 L58 10" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/></svg>`;
const chev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const asterisk = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${[0, 45, 90, 135].map((a) => `<rect x="43" y="4" width="14" height="92" rx="7" fill="#fff" transform="rotate(${a} 50 50)"/>`).join('')}</svg>`;
const flower = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="24" rx="15" ry="22" fill="#2fa8f2" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="10" fill="#274a98"/></svg>`;
function barcode(seed, n = 64) { // decorative barcode from a text seed
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  let x = 0, out = '';
  for (let i = 0; i < n; i++) { h = (h * 1103515245 + 12345) | 0; const w = 1 + ((h >>> 16) % 4); const gap = 1 + ((h >>> 20) % 3); out += `<rect x="${x}" y="0" width="${w}" height="40"/>`; x += w + gap; }
  return `<svg class="barcode" viewBox="0 0 ${x} 40" preserveAspectRatio="none" aria-hidden="true" fill="#1a1a1c">${out}</svg>`;
}

export function createContact() {
  const root = document.getElementById('contact'), k = c.contact, e = k.card;
  const links = k.links.map(([n, h]) => `<a href="${h}" target="_blank" rel="noopener">${n}</a>`).join('');
  root.innerHTML = `
    <div class="ct-sky"></div>
    <div class="ct-scene" id="ctScene">
      <div class="ct-book" id="ctBook">
        <i class="ct-under u1"></i><i class="ct-under u2"></i>
        <div class="ct-rw"><section class="ct-right">
          <div class="ct-stripes"></div>
          <header><span>${plane('pl')}${c.name} · ${c.role}</span><em>Boarding pass · next role</em></header>
          <h2>${k.title}</h2>
          <div class="ct-status"><b><i></i>${e.status}</b><span>${e.statusNote}</span></div>
          <dl class="ct-rows">
            <div><dt>Email</dt><dd><a href="mailto:${k.email}">${k.email}</a></dd></div>
            <div><dt>Phone</dt><dd>${e.phone}</dd></div>
            <div><dt>Based in</dt><dd>${e.location}</dd></div>
          </dl>
          <div class="ct-tear"></div>
          <dl class="ct-meta">
            <div><dt>Time zone</dt><dd>${e.timezone}</dd></div>
            <div><dt>Replies</dt><dd>${e.reply}</dd></div>
            <div><dt>Work mode</dt><dd>${e.mode}</dd></div>
          </dl>
          <nav class="ct-links">${links}</nav>
          ${barcode(k.email)}
          <p class="ct-foot">${k.foot}</p>
        </section></div>
        <div class="ct-leaf" id="ctLeaf">
          <div class="ct-face front">
            <i class="dy-ribbon"></i>
            <div class="dy-cover"><i class="dy-hinge"></i></div>
            <span class="dy-st dy-lime">Let's<br>make<br>something</span>
            <span class="dy-st dy-pill">Open to work</span>
            <span class="dy-st dy-pink">Say hi</span>
            ${asterisk('dy-st dy-ast')}
            <h3 class="dy-title">for when you have something worth building</h3>
            <p class="dy-st dy-note">${c.name}, ${c.role}. Open it up and let's talk about what you're making.</p>
            ${flower('dy-st dy-flo')}
            <span class="dy-st dy-tab a">Scroll<br>to open<i>${chev}</i></span>
            <span class="dy-st dy-tab b"><i>${chev}</i>Scroll<br>to open</span>
          </div>
          <div class="ct-face back">
            <div class="ct-photo">${plane('pl')}<i class="cl a"></i><i class="cl b"></i></div>
            <p class="ct-vert"><span>Open</span><span>to work</span></p>
            <div class="ct-badges"><b>${e.roles.split(' · ')[0]}</b><b>${e.roles.split(' · ')[1] || 'Freelance'}</b></div>
            <p class="ct-seat">Seat 1A · Gate: my inbox</p>
          </div>
        </div>
      </div>
    </div>`;
  const book = root.querySelector('#ctBook'), leaf = root.querySelector('#ctLeaf'), scene = root.querySelector('#ctScene');

  function layout() {
    const W = innerWidth, H = innerHeight;
    scene.style.setProperty('--k', Math.min(W / (BW * 2 + 110), H / (BH + 130)).toFixed(3));
  }
  addEventListener('resize', layout); layout();
  let mx = 0, my = 0;
  addEventListener('pointermove', (ev) => { mx = (ev.clientX / innerWidth) * 2 - 1; my = (ev.clientY / innerHeight) * 2 - 1; });

  let last = -1;
  return {
    // D: 0 → 0.2 the sky and the closed booklet arrive; 0.2 → 1 the cover swings open
    update(D) {
      if (Math.abs(D - last) < 0.0004) return; last = D;
      const show = easeOut(clamp(D / 0.45)), O = ease(clamp((D - 0.5) / 0.5));
      const angle = -178 * O + Math.sin(O * Math.PI) * -5;                  // the cover swings past slightly as it opens
      leaf.style.transform = `rotateY(${angle}deg)`;
      book.style.setProperty('--open', clamp(O * 3).toFixed(3));                 // the page block only shows once the cover lifts
      leaf.style.setProperty('--shade', (Math.sin(O * Math.PI) * 0.35).toFixed(3));
      const shift = (BW / 2) * O;                                           // closed: centred; as it opens the spine slides to the centre so the spread is centred
      book.style.transform = `translate3d(${shift}px, ${(1 - show) * 90}px, 0) rotateX(${8 - 8 * O}deg) rotateZ(${-3 * (1 - O)}deg) scale(${0.9 + 0.1 * show})`;
      book.style.opacity = show;
      root.classList.toggle('live', D > 0.95);
    },
  };
}
