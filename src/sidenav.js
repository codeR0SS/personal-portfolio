// Glass dock, bottom centre, shown once the sand pages begin. One icon per page; hovering (or focusing) an icon reveals its name in a little
// glass bubble above it. Clicking jumps there (see goTo in main.js). The page you are on is lifted and marked with a dot.
// Small illustrated icons rather than line glyphs: each is a little object from that page's own world (a scallop shell, the AI Gazette, a pencil,
// the buried slate, the leather diary), drawn with gradients and soft shadows. Gradient ids are prefixed so the inline defs do not clash.
function shell() {
  const cx = 24, cy = 43, R = 30, n = 9, a0 = -141, a1 = -39, tips = [];
  for (let i = 0; i < n; i++) { const a = ((a0 + (a1 - a0) * (i / (n - 1))) * Math.PI) / 180; tips.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  const chord = Math.hypot(tips[1][0] - tips[0][0], tips[1][1] - tips[0][1]), r = (chord / 2) * 1.08;
  let d = `M${cx} ${cy}L${tips[0][0].toFixed(1)} ${tips[0][1].toFixed(1)}`;
  for (let i = 1; i < n; i++) d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${tips[i][0].toFixed(1)} ${tips[i][1].toFixed(1)}`;
  d += 'Z';
  const ribs = tips.map(([x, y]) => `<path d="M${cx} ${cy - 1}L${(cx + (x - cx) * 0.96).toFixed(1)} ${(cy + (y - cy) * 0.96).toFixed(1)}" stroke="#a85f46" stroke-opacity=".38" stroke-width="1.1" fill="none"/>`).join('');
  return `<defs><radialGradient id="snSh" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff4e8"/><stop offset=".55" stop-color="#f4c4a8"/><stop offset="1" stop-color="#d98b6a"/></radialGradient></defs>
    <ellipse cx="24" cy="44.5" rx="14" ry="2.2" fill="#6b4a2c" opacity=".22"/>
    <path d="${d}" fill="url(#snSh)" stroke="#b9694c" stroke-opacity=".55" stroke-width=".9" stroke-linejoin="round"/>${ribs}
    <path d="M18.5 41.5h11l-1.7 3.6h-7.6z" fill="#e3a085" stroke="#b9694c" stroke-opacity=".5" stroke-width=".8"/>
    <path d="M13 22c3-5 7-7.5 11-7.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>`;
}
const NEWS = `<defs><linearGradient id="snNp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e4dfd0"/></linearGradient></defs>
  <g transform="rotate(-7 24 24)"><rect x="9" y="6" width="30" height="37" rx="1.6" fill="#000" opacity=".2" transform="translate(1.5 2)"/>
  <rect x="9" y="6" width="30" height="37" rx="1.6" fill="url(#snNp)" stroke="#bdb6a2" stroke-width=".8"/>
  <rect x="12.5" y="9.2" width="23" height="4.6" fill="#1a1a1a"/><rect x="12.5" y="15.2" width="23" height=".9" fill="#1a1a1a"/>
  <rect x="12.5" y="18" width="15" height="2.4" fill="#2a2a2a"/><rect x="12.5" y="21.6" width="11" height="2.4" fill="#2a2a2a"/>
  <rect x="26" y="21.4" width="9.5" height="7.5" fill="#8fa9c4"/><path d="M26 28.9l3.2-3.6 2.4 2.4 1.6-1.6 2.3 2.8z" fill="#5d7ea0"/>
  <g fill="#8d8b84"><rect x="12.5" y="26" width="11" height=".9"/><rect x="12.5" y="28.2" width="11" height=".9"/><rect x="12.5" y="30.4" width="23" height=".9"/><rect x="12.5" y="32.6" width="23" height=".9"/><rect x="12.5" y="34.8" width="23" height=".9"/><rect x="12.5" y="37" width="16" height=".9"/></g>
  <path d="M24 6v37" stroke="#000" stroke-opacity=".12" stroke-width=".8"/></g>`;
const PENCIL = `<defs><linearGradient id="snPb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#f4c21e"/><stop offset="1" stop-color="#cf9a0a"/></linearGradient>
  <linearGradient id="snPf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".5" stop-color="#a9adb3"/><stop offset="1" stop-color="#e9eaec"/></linearGradient></defs>
  <rect x="7" y="9" width="30" height="34" rx="1.8" fill="#fffdf5" stroke="#cfc8b4" stroke-width=".8" transform="rotate(-6 22 26)"/>
  <path d="M11 17h20M11 21h20M11 25h14" stroke="#c9d3df" stroke-width=".7" transform="rotate(-6 22 26)"/>
  <g transform="rotate(-38 24 24)"><ellipse cx="25" cy="38" rx="17" ry="2.6" fill="#000" opacity=".16"/>
  <rect x="9" y="19.5" width="6.5" height="9" rx="2.4" fill="#ee8c9a"/><rect x="15.3" y="19.2" width="3.6" height="9.6" fill="url(#snPf)"/><path d="M15.3 21.6h3.6M15.3 26.4h3.6" stroke="#6e7378" stroke-width=".6"/>
  <rect x="18.9" y="19.5" width="17" height="9" fill="url(#snPb)"/><path d="M18.9 22.5h17" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><path d="M18.9 26h17" stroke="#8f6a05" stroke-opacity=".35" stroke-width=".8"/>
  <path d="M35.9 19.5l7.2 4.5-7.2 4.5z" fill="#efd2a6"/><path d="M35.9 19.5l7.2 4.5-7.2 4.5" fill="none" stroke="#c9a46f" stroke-width=".6"/><path d="M40.4 22.4l2.7 1.6-2.7 1.6z" fill="#34363a"/></g>`;
const SLATE = `<defs><linearGradient id="snSl" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#7d8086"/><stop offset=".5" stop-color="#47494e"/><stop offset="1" stop-color="#232427"/></linearGradient>
  <radialGradient id="snSa" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8cfa6"/><stop offset="1" stop-color="#e8cfa6" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="24" cy="38" rx="21" ry="8" fill="url(#snSa)"/><ellipse cx="25.5" cy="39.5" rx="15" ry="3" fill="#000" opacity=".25"/>
  <path d="M9 26c-1-8 4-15 12-16.5 8-1.5 17 1 19.5 9 2 6.5-.5 14-7 17-6 2.8-17 3-21-1.5C10.5 31.5 9.2 28.6 9 26z" fill="url(#snSl)" stroke="#16171a" stroke-opacity=".7" stroke-width=".8"/>
  <path d="M13 17.5c3-4 8-6 13-5.6" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="24" cy="22" r="4" fill="none" stroke="#c9c5b8" stroke-width="1" stroke-opacity=".8"/><path d="M17.5 30h13M20 33h8" stroke="#c9c5b8" stroke-width="1" stroke-opacity=".6" stroke-linecap="round"/>
  <g fill="#e8cfa6" opacity=".9"><circle cx="9.5" cy="34.5" r=".9"/><circle cx="12" cy="37" r=".7"/><circle cx="36" cy="36" r=".9"/><circle cx="39" cy="33" r=".7"/><circle cx="33" cy="39" r=".6"/></g>`;
const DIARY = `<defs><linearGradient id="snDy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f72c8"/><stop offset=".5" stop-color="#2f4b9b"/><stop offset="1" stop-color="#1f3478"/></linearGradient></defs>
  <path d="M13 38h5v7l-2.5-1.6L13 45z" fill="#1c2c63"/>
  <rect x="9" y="5" width="30" height="38" rx="2.4" fill="#000" opacity=".22" transform="translate(1.5 2)"/>
  <rect x="9" y="5" width="30" height="38" rx="2.4" fill="url(#snDy)" stroke="#16255a" stroke-width=".8"/>
  <path d="M14 5v38" stroke="#0f1b47" stroke-opacity=".6" stroke-width="1.6"/><path d="M15.2 5v38" stroke="#fff" stroke-opacity=".12" stroke-width=".8"/>
  <path d="M10 6.5c6-1.8 20-1.8 28 0" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
  <rect x="17" y="10" width="15" height="7.5" rx="2.4" fill="#c9ff3b" stroke="#fff" stroke-width="1.1" transform="rotate(-6 24 14)"/>
  <ellipse cx="33.5" cy="27" rx="4.6" ry="2.8" fill="#ff5fc1" stroke="#fff" stroke-width="1" transform="rotate(8 33.5 27)"/>
  <g stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M24 22v8M20 26h8M21.2 23.2l5.6 5.6M26.8 23.2l-5.6 5.6"/></g>
  <rect x="17.5" y="33" width="14" height="5.6" rx="1.8" fill="#ff6a13" stroke="#fff" stroke-width=".8"/>`;
const PADDLE = `<defs><radialGradient id="snPr" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ff7a63"/><stop offset=".55" stop-color="#d9412c"/><stop offset="1" stop-color="#9c2414"/></radialGradient>
  <linearGradient id="snPw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ecc98f"/><stop offset="1" stop-color="#b98a4e"/></linearGradient>
  <radialGradient id="snPl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e7e0d0"/></radialGradient></defs>
  <ellipse cx="22" cy="43.5" rx="14" ry="2.2" fill="#6b4a2c" opacity=".22"/>
  <g transform="rotate(-32 22 22)"><rect x="19.4" y="28" width="5.8" height="14.5" rx="2.7" fill="url(#snPw)" stroke="#8d6532" stroke-opacity=".6" stroke-width=".8"/>
  <ellipse cx="22.3" cy="18.5" rx="12.6" ry="13.6" fill="url(#snPr)" stroke="#7c1c10" stroke-opacity=".7" stroke-width=".9"/>
  <path d="M13.8 13.5c2-3.6 5.6-5.6 9.2-5.8" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" stroke-linecap="round"/>
  <rect x="18.6" y="30.4" width="7.4" height="2.6" rx="1" fill="#2a2a2a" opacity=".7"/></g>
  <ellipse cx="37.5" cy="41" rx="3.8" ry="1" fill="#000" opacity=".18"/>
  <circle cx="37" cy="36" r="4.5" fill="url(#snPl)" stroke="#cdbf9f" stroke-width=".7"/>
  <path d="M34.2 34a4 4 0 0 1 3-1.6" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`;
const ICONS = [shell(), NEWS, PADDLE, PENCIL, SLATE, DIARY];

export function createSideNav(items, onGo) {
  const el = document.createElement('nav');
  el.id = 'sidenav'; el.className = 'sn'; el.dataset.theme = 'dark'; el.setAttribute('aria-label', 'Sections');
  el.innerHTML = `<ol class="sn-list">${items.map((t, i) =>
    `<li><button type="button" class="sn-btn" data-i="${i}" aria-label="${t}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[i] || ''}</svg><i class="sn-dot"></i><span class="sn-label">${t}</span></button></li>`).join('')}</ol>`;
  document.body.appendChild(el);
  const btns = [...el.querySelectorAll('.sn-btn')];
  let active = -2, shown = false, theme = 'dark', tipT = 0;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.sn-btn'); if (!b) return;
    btns.forEach((x) => x.classList.remove('tip')); b.classList.add('tip');          // on a phone there is no hover: show the name briefly after a tap
    clearTimeout(tipT); tipT = setTimeout(() => b.classList.remove('tip'), 1400);
    onGo(+b.dataset.i);
  });
  return {
    // idx: the page on screen (-1: none of them); visible: from the sand pages on; dark: the page behind is dark (the night footer)
    set(idx, visible, dark) {
      if (idx !== active) { active = idx; btns.forEach((b, i) => { b.classList.toggle('on', i === idx); b.setAttribute('aria-current', i === idx ? 'page' : 'false'); }); }
      if (visible !== shown) { shown = visible; el.classList.toggle('show', visible); }
      const t = dark ? 'dark' : 'light'; if (t !== theme) { theme = t; el.dataset.theme = t; }
    },
  };
}
