// Things lying around the intro polaroid on portrait screens (tvEnter.js, .tvx-pol): two shells tucked behind its top corners,
// a scallop on its bottom-left corner, and a postage stamp with a first-light postmark on the bottom-right.
// Shells: public/shell-*.webp are the site's own procedural shells (shells.js) rendered top-down to transparent images (source: source-art/shells-render);
// the ammonite is the loader's photo. The stamp and postmark are inline SVG. Sizes and positions are in tvEnter.css, relative to the card.

const INK = '#33474f';

// perforated paper: a white rect with black circles punched along every edge
function perforations(w, h, step, r, m) {
  const nx = Math.round((w - 2 * m) / step), ny = Math.round((h - 2 * m) / step);
  let s = '';
  for (let i = 0; i <= nx; i++) { const x = m + (i * (w - 2 * m)) / nx; s += `<circle cx="${x.toFixed(1)}" cy="${m}" r="${r}"/><circle cx="${x.toFixed(1)}" cy="${h - m}" r="${r}"/>`; }
  for (let j = 0; j <= ny; j++) { const y = m + (j * (h - 2 * m)) / ny; s += `<circle cx="${m}" cy="${y.toFixed(1)}" r="${r}"/><circle cx="${w - m}" cy="${y.toFixed(1)}" r="${r}"/>`; }
  return s;
}

function stamp() {
  const W = 90, H = 110;
  return `<svg class="tvx-stamp" viewBox="0 0 ${W} ${H}" aria-hidden="true">
  <defs>
    <mask id="stm"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="#fff"/><g fill="#000">${perforations(W, H, 8.6, 2.7, 3)}</g></mask>
    <linearGradient id="stsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b57c"/><stop offset=".55" stop-color="#f7dcb4"/><stop offset="1" stop-color="#fbeed6"/></linearGradient>
    <linearGradient id="stsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3aa"/><stop offset="1" stop-color="#1f7f86"/></linearGradient>
  </defs>
  <g mask="url(#stm)">
    <rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="#f8f2e2"/>
    <rect x="9" y="9" width="72" height="78" fill="url(#stsky)"/>
    <circle cx="58" cy="54" r="11" fill="#f7efe0" opacity=".92"/>
    <rect x="9" y="58" width="72" height="29" fill="url(#stsea)"/>
    <path d="M9 66q6-3 12 0t12 0t12 0t12 0t12 0t12 0" fill="none" stroke="#bfe6df" stroke-width="1.1" opacity=".75"/>
    <path d="M9 74q6-3 12 0t12 0t12 0t12 0t12 0t12 0" fill="none" stroke="#bfe6df" stroke-width="1" opacity=".5"/>
    <path d="M9 87v-10c10 4 22 3 30-1c14-6 28-3 42-1v12z" fill="#e7cf9e"/>
    <path d="M30 88c1-14 3-26 9-40" fill="none" stroke="#2a2b22" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="none" stroke="#1f4a38" stroke-width="2.3" stroke-linecap="round">
      <path d="M39 48c-9-1-17 3-22 11"/><path d="M39 48c-3-8-11-13-20-12"/><path d="M39 48c5-8 13-11 22-8"/><path d="M39 48c9 0 17 5 21 13"/><path d="M39 48c-1-5 0-10 3-14"/>
    </g>
    <text x="45" y="99" text-anchor="middle" font-family="'Courier Prime',monospace" font-weight="700" font-size="7.2" letter-spacing=".8" fill="${INK}">GOA · 5</text>
    <rect x="9" y="9" width="72" height="78" fill="none" stroke="#fff6e6" stroke-width="1.4"/>
  </g>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="none" stroke="#cdbf9f" stroke-width=".5" mask="url(#stm)"/>
</svg>`;
}

// round postmark with a wavy cancellation, half over the stamp and half over the card
function postmark() {
  return `<svg class="tvx-pm" viewBox="0 0 150 70" aria-hidden="true">
  <defs>
    <path id="pmt" d="M10 35a25 25 0 0 1 50 0"/>
    <path id="pmb" d="M5 35a30 30 0 0 0 60 0"/>
  </defs>
  <g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".82">
    <circle cx="35" cy="35" r="31"/><circle cx="35" cy="35" r="20" stroke-width="1"/>
    <path d="M68 22q6-5 12 0t12 0t12 0t12 0t12 0t12 0"/><path d="M68 31q6-5 12 0t12 0t12 0t12 0t12 0t12 0"/>
    <path d="M68 40q6-5 12 0t12 0t12 0t12 0t12 0t12 0"/><path d="M68 49q6-5 12 0t12 0t12 0t12 0t12 0t12 0"/>
  </g>
  <g fill="${INK}" font-family="'Courier Prime',monospace" font-weight="700" text-anchor="middle" opacity=".85">
    <text font-size="7.4" letter-spacing="1.2"><textPath href="#pmt" startOffset="50%">GOA · INDIA</textPath></text>
    <text font-size="6.6" letter-spacing="1.2" dy="5.4"><textPath href="#pmb" startOffset="50%">FIRST LIGHT</textPath></text>
    <text x="35" y="37.5" font-size="9.5">5:45</text><text x="35" y="46" font-size="5.6" letter-spacing="1">AM</text>
  </g>
</svg>`;
}

// shells that sit behind the card (their inner halves are hidden by it) …
export function decorBack() {
  return `<img class="tvx-sh tvx-sh-ammo" src="/ammonite.webp" alt="" draggable="false" loading="lazy" decoding="async">
    <img class="tvx-sh tvx-sh-cockle" src="/shell-cockle-amber.webp" alt="" draggable="false" loading="lazy" decoding="async">`;
}
// … and the things that lie on top of it
export function decorFront() {
  return `<img class="tvx-sh tvx-sh-scallop" src="/shell-scallop-cream.webp" alt="" draggable="false" loading="lazy" decoding="async">
    <div class="tvx-stampwrap">${stamp()}${postmark()}</div>`;
}
