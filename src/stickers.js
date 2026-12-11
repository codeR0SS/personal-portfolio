// The beach stickers on the About card: embroidered patches, passport stamps and a ticket, drawn as inline SVG.
// Each one is a function so its ids (text paths, clips) stay unique; text uses the page's own fonts through the .stk classes in style.css.
const C = { cream: '#f6efd9', sand: '#ead9b0', sun: '#e9b246', coral: '#e2673c', teal: '#2c7c78', deep: '#1c5f5c', navy: '#22364a', sky: '#bcdad6', ink: '#2e5b86', rust: '#b5472c' };

// a round embroidered patch: coloured disc, stitched ring, curved text above and below, artwork in the middle
const patch = (id, fill, ring, top, bottom, art, ink) => `
  <svg class="stk" viewBox="0 0 100 100" aria-hidden="true">
    <defs><path id="${id}t" d="M17 50a33 33 0 0 1 66 0"/><path id="${id}b" d="M11 50a39 39 0 0 0 78 0"/></defs>
    <circle cx="50" cy="50" r="49" fill="${C.cream}"/><circle cx="50" cy="50" r="46" fill="${fill}"/>
    <circle cx="50" cy="50" r="43.2" fill="none" stroke="${ring}" stroke-width="1.4" stroke-dasharray="2.6 2.2" opacity=".85"/>
    <text class="stk-t" fill="${ink}"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${top}</textPath></text>
    <text class="stk-t" fill="${ink}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${bottom}</textPath></text>
    ${art}
  </svg>`;

// 1. Sunrise Club: a sun coming up over the water behind a palm
const sunrise = () => patch('sk1', C.sun, C.cream, 'SUNRISE CLUB', 'GOA · INDIA', `
    <clipPath id="sk1c"><circle cx="50" cy="50" r="25.5"/></clipPath>
    <g clip-path="url(#sk1c)">
      <rect x="20" y="20" width="60" height="60" fill="#f6d27a"/>
      <circle cx="42" cy="53" r="13" fill="${C.coral}"/>
      <g stroke="${C.coral}" stroke-width="2" stroke-linecap="round"><path d="M42 33v-4M29 38l-3-3M55 38l3-3M24 52h-4M60 52h4"/></g>
      <rect x="20" y="53" width="60" height="30" fill="${C.teal}"/>
      <path d="M20 60q6-4 12 0t12 0 12 0 12 0v8H20z" fill="${C.deep}"/>
      <path d="M62 62c0-12 1-22 4-30" fill="none" stroke="#5a3a22" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M66 32c-5-5-11-4-15 0 5-2 9-1 15 0zM66 32c4-6 11-6 15-2-5-1-10 0-15 2zM66 32c-3-6-2-11 2-14-1 5 0 9-2 14zM66 32c5-3 10-2 13 3-5-2-9-3-13-3z" fill="#2f6b3d"/>
    </g>`, C.deep);

// 2. Wave Chaser: a small sailboat on layered waves under a low sun
const waves = () => patch('sk2', C.sky, C.navy, 'WAVE CHASER', 'SALT · SAND · SUN', `
    <clipPath id="sk2c"><circle cx="50" cy="50" r="25.5"/></clipPath>
    <g clip-path="url(#sk2c)">
      <rect x="20" y="20" width="60" height="60" fill="#e8f1ea"/>
      <circle cx="64" cy="38" r="8" fill="${C.sun}"/>
      <path d="M47 60V34l-13 22z" fill="${C.cream}" stroke="${C.navy}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M50 60V40l9 17z" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M33 60h28l-4 6H37z" fill="${C.navy}"/>
      <path d="M20 64q5-4 10 0t10 0 10 0 10 0 10 0v20H20z" fill="${C.ink}"/>
      <path d="M20 71q5-4 10 0t10 0 10 0 10 0 10 0v14H20z" fill="${C.navy}"/>
    </g>`, C.navy);

// 3. Passport stamp: an inked rectangle with the real coordinates the weather chip uses
const passport = () => `
  <svg class="stk stk-ink" viewBox="0 0 120 80" aria-hidden="true">
    <rect x="3" y="3" width="114" height="74" rx="5" fill="rgba(246,239,217,.78)" stroke="${C.ink}" stroke-width="2.6"/>
    <rect x="8" y="8" width="104" height="64" rx="3" fill="none" stroke="${C.ink}" stroke-width="1"/>
    <text class="stk-m" x="60" y="25" text-anchor="middle" fill="${C.ink}" font-size="9.5">GOA · INDIA</text>
    <path d="M14 31h92" stroke="${C.ink}" stroke-width="1"/>
    <text class="stk-s" x="60" y="49" text-anchor="middle" fill="${C.ink}" font-size="15.5">ARRIVED</text>
    <g transform="translate(18 53)" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="3" r="2.4"/><path d="M5 5.4V14M0 9h10M0 11.5c1 3 3.4 4.5 5 4.5s4-1.5 5-4.5"/></g>
    <path d="M36 61h70" stroke="${C.ink}" stroke-width="1"/>
    <text class="stk-m" x="71" y="69" text-anchor="middle" fill="${C.ink}" font-size="7.2">15.50°N  73.83°E</text>
  </svg>`;

// 4. Low-tide postmark: a rounded triangle
const lowtide = () => `
  <svg class="stk stk-ink" viewBox="0 0 100 92" aria-hidden="true">
    <path d="M50 6 94 84H6z" fill="${C.cream}" stroke="${C.rust}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M50 15 85 78H15z" fill="none" stroke="${C.rust}" stroke-width="1" stroke-linejoin="round"/>
    <text class="stk-m" x="50" y="53" text-anchor="middle" fill="${C.rust}" font-size="8.4">LOW TIDE</text>
    <path d="M33 60q4.5-3.4 9 0t9 0 9 0 9 0M36 66q4-3 8 0t8 0 8 0 8 0" fill="none" stroke="${C.rust}" stroke-width="2" stroke-linecap="round"/>
    <text class="stk-m" x="50" y="77" text-anchor="middle" fill="${C.rust}" font-size="7">05:45 AM</text>
  </svg>`;

// 5. Honorary Beachcomber: the dark patch with a scallop shell
const comber = () => patch('sk5', C.navy, C.sand, 'HONORARY', 'BEACHCOMBER', `
    <g stroke="${C.navy}" stroke-linejoin="round" stroke-linecap="round">
      <path d="M50 68C33 65 27 51 31 42c6-11 32-11 38 0 4 9-2 23-19 26z" fill="${C.coral}" stroke-width="1.6"/>
      <path d="M50 66 33 43M50 66 41 38M50 66 50 36M50 66 59 38M50 66 67 43" fill="none" stroke-width="1.5"/>
      <path d="M44 66h12l-2 6H46z" fill="${C.sand}" stroke-width="1.4"/>
    </g>`, C.sand);

// 6. Sand · Salt · Sun: the orange oval with a sun and water lines
const oval = () => `
  <svg class="stk" viewBox="0 0 140 72" aria-hidden="true">
    <defs><path id="sk6t" d="M19 36a51 24 0 0 1 102 0"/><path id="sk6b" d="M13 36a57 30 0 0 0 114 0"/></defs>
    <ellipse cx="70" cy="36" rx="69" ry="35" fill="${C.cream}"/><ellipse cx="70" cy="36" rx="66" ry="32" fill="${C.coral}"/>
    <ellipse cx="70" cy="36" rx="63" ry="29.5" fill="none" stroke="${C.cream}" stroke-width="1.3" stroke-dasharray="2.6 2.2" opacity=".9"/>
    <text class="stk-t" fill="${C.cream}" font-size="10"><textPath href="#sk6t" startOffset="50%" text-anchor="middle">SAND · SALT</textPath></text>
    <text class="stk-t" fill="${C.cream}" font-size="10"><textPath href="#sk6b" startOffset="50%" text-anchor="middle">GOOD VIBES ONLY</textPath></text>
    <circle cx="70" cy="35" r="8.5" fill="${C.sun}" stroke="${C.cream}" stroke-width="1.6"/>
    <g stroke="${C.cream}" stroke-width="1.8" stroke-linecap="round"><path d="M70 21v-3M60 25l-2-2M80 25l2-2M55 35h-3M85 35h3"/></g>
    <path d="M48 47q5.5-3.6 11 0t11 0 11 0 11 0" fill="none" stroke="${C.cream}" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

// 7. Small square sticker: a sunset over stripes of sea
const square = () => `
  <svg class="stk" viewBox="0 0 100 100" aria-hidden="true">
    <rect x="2" y="2" width="96" height="96" rx="20" fill="${C.cream}"/>
    <clipPath id="sk7c"><rect x="8" y="8" width="84" height="84" rx="15"/></clipPath>
    <g clip-path="url(#sk7c)">
      <rect x="8" y="8" width="84" height="84" fill="${C.sun}"/><rect x="8" y="8" width="84" height="38" fill="#f0c36a"/>
      <circle cx="50" cy="54" r="22" fill="${C.coral}"/>
      <g fill="none" stroke="${C.coral}" stroke-width="4" stroke-linecap="round" opacity=".55"><path d="M50 14v-6M24 24l-4-4M76 24l4-4M12 54H6M88 54h6"/></g>
      <rect x="8" y="54" width="84" height="40" fill="${C.teal}"/>
      <path d="M8 62q10-6 21 0t21 0 21 0 21 0" fill="none" stroke="${C.sky}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M8 74q10-6 21 0t21 0 21 0 21 0" fill="none" stroke="${C.deep}" stroke-width="3.4" stroke-linecap="round"/>
    </g>
  </svg>`;

// 8. Ferry ticket: the green stub peeking out from under the photo
const ticket = () => `
  <svg class="stk" viewBox="0 0 190 76" aria-hidden="true">
    <path d="M6 3h178a3 3 0 0 1 3 3v22a8 8 0 0 0 0 16v26a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V44a8 8 0 0 0 0-16V6a3 3 0 0 1 3-3z" fill="#9dc4b4" stroke="${C.cream}" stroke-width="2"/>
    <path d="M128 6v64" stroke="${C.deep}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/>
    <text class="stk-m" x="14" y="20" fill="${C.deep}" font-size="8">BEACH PASS</text>
    <text class="stk-s" x="14" y="42" fill="${C.deep}" font-size="17">ADMIT ONE</text>
    <text class="stk-m" x="14" y="60" fill="${C.deep}" font-size="7.4">FIRST LIGHT → LAST LIGHT</text>
    <g fill="${C.deep}"><rect x="137" y="14" width="2" height="48"/><rect x="142" y="14" width="4" height="48"/><rect x="149" y="14" width="1.5" height="48"/><rect x="154" y="14" width="3" height="48"/><rect x="160" y="14" width="2" height="48"/><rect x="165" y="14" width="4.5" height="48"/><rect x="172" y="14" width="1.5" height="48"/><rect x="176" y="14" width="2.5" height="48"/></g>
  </svg>`;

// each sticker's place on the card (cqw of the card's width: x from the left, y from the top, w wide, r degrees)
export const stickers = [
  { name: 'ticket', svg: ticket, x: 60, y: 52, w: 36, r: -7, z: 1 },
  { name: 'sunrise', svg: sunrise, x: 6.5, y: 26, w: 17, r: -8, z: 3 },
  { name: 'waves', svg: waves, x: 24.5, y: 24, w: 18, r: 6, z: 3 },
  { name: 'passport', svg: passport, x: 45, y: 25, w: 19, r: 5, z: 4 },
  { name: 'lowtide', svg: lowtide, x: 25, y: 41.5, w: 14, r: -4, z: 4 },
  { name: 'comber', svg: comber, x: 7.5, y: 45, w: 20, r: -6, z: 3 },
  { name: 'oval', svg: oval, x: 30, y: 54.5, w: 28, r: 3, z: 5 },
  { name: 'square', svg: square, x: 82, y: 23, w: 11.5, r: 12, z: 6 },
];

export const stickerHTML = () => stickers.map((s) => `<div class="stk-w stk-${s.name}" style="left:${s.x}cqw;top:${s.y}cqw;width:${s.w}cqw;rotate:${s.r}deg;z-index:${s.z}">${s.svg()}</div>`).join('');
