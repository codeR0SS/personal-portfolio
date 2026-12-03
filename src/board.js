// Projection board: a retro LED trading-floor board that shows PROJECTED impact for case studies.
// mountBoard(containerEl, data) renders it from the `board` block in content.js and returns { destroy, pause, play }.
// Everything is DOM (no canvas). The LED rendering is decorative (aria-hidden spans); each row is a real link with a full aria-label, and a
// visually hidden table carries the same data for screen readers. Links dispatch a bubbling "board:open" event ({ href, symbol }) and, for
// "#..." hrefs, are not followed, so the host page can open the matching case study.
import './board.css';

const FONT = 'https://fonts.googleapis.com/css2?family=Doto:wght@400..900&display=swap';
const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789+-%.';
const CRAWL_SPEED = 62;                                               // px per second
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const up = (s) => String(s ?? '').toUpperCase();
const CONF = { low: 1, medium: 2, high: 3 };
const isGood = (it) => (typeof it.good === 'boolean' ? it.good : it.direction !== 'down');
const tagOf = (it) => (it.measured ? 'MEAS' : up(it.tag || 'PROJ'));

function ensureFont() {
  if (document.querySelector('link[data-board-font]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT; l.dataset.boardFont = '';
  document.head.appendChild(l);
}

// a lit cell: the final text lives in data-t, and the flip engine writes into it
const led = (text, cls, r, c) => { const t = up(text); return `<span class="led ${cls}" aria-hidden="true" data-t="${esc(t)}" data-r="${r}" data-c="${c}" style="--n:${t.length}"></span>`; };
const tri = (it) => `<svg class="bd-tri ${it.direction === 'down' ? 'dn' : ''}" viewBox="0 0 12 11" aria-hidden="true"><path d="M6 1.3 11 9.8H1z" fill="${it.measured ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const pips = (it) => `<span class="bd-conf c${CONF[it.confidence] || 1}" aria-hidden="true"><i></i><i></i><i></i></span>`;
const label = (it) => `${it.name}: ${it.measured ? 'measured' : 'projected'} ${it.projected} ${it.metric}, direction ${it.direction === 'down' ? 'down' : 'up'}, confidence ${it.confidence}. Opens the case study.`;
const cls = (it) => `${isGood(it) ? 't-good' : 't-bad'}${it.measured ? ' meas' : ''}`;

function featuredHTML(it, r, k) {
  return `<a class="bd-ft ${cls(it)}" href="${esc(it.href || '#')}" data-k="${k}" aria-label="${esc(label(it))}">
    <span class="bd-ft-top">${led(it.symbol, 'sym', r, 0)}<span class="bd-tag" aria-hidden="true">${esc(tagOf(it))}</span></span>
    <span class="bd-ft-val">${led(it.projected, 'val', r, 1)}</span>
    <span class="bd-ft-d">${tri(it)}${led(it.metric, 'met', r, 2)}${pips(it)}</span></a>`;
}
function rowHTML(it, r, k) {
  return `<a class="bd-row ${cls(it)}" href="${esc(it.href || '#')}" data-k="${k}" aria-label="${esc(label(it))}">
    ${led(it.symbol, 'sym', r, 0)}${led(it.metric, 'met', r, 1)}${led(it.projected, 'val', r, 2)}
    <span class="bd-dir">${tri(it)}<span class="bd-tag" aria-hidden="true">${esc(tagOf(it))}</span></span>${pips(it)}</a>`;
}
function tableHTML(d, all) {
  const row = (it) => `<tr><th scope="row">${esc(it.symbol)}</th><td>${esc(it.name)}</td><td>${esc(it.metric)}</td><td>${esc(it.projected)}</td><td>${it.direction === 'down' ? 'DOWN' : 'UP'}</td><td>${esc(it.confidence)}</td><td>${it.measured ? 'Measured' : 'Projection'}</td><td>${esc(it.basis)}</td></tr>`;
  return `<table class="bd-sr"><caption>${esc(d.title)}. ${esc(d.disclaimer)}</caption>
    <thead><tr><th>Symbol</th><th>Project</th><th>Metric</th><th>Value</th><th>Direction</th><th>Confidence</th><th>Status</th><th>Basis</th></tr></thead>
    <tbody>${all.map(row).join('')}</tbody></table>`;
}
function crawlItems(d, dupe, pick) {
  return `<ul class="bd-cl"${dupe ? ' inert aria-hidden="true"' : ''}>${d.crawl.map((c) => {
    const text = c.code === 'MEAS' || /projected|est\./i.test(c.text) ? c.text : 'Est. ' + c.text;   // only a MEAS item may state a result without saying so
    return `<li><a href="${esc(c.href || '#')}" data-k="${pick(c)}"${dupe ? ' tabindex="-1"' : ''}><span class="bd-code">${esc(up(c.code || 'PROJ'))}</span><span class="bd-ct">${esc(up(text))}</span></a></li>`;
  }).join('')}</ul>`;
}

// opts.compact: header + featured strip + crawl only, with an "All data" button (event board:expand) for the full board.
// opts.manual: do not start on first view; call api.start() yourself (use it when the board sits in something that is revealed later).
export function mountBoard(el, d, opts = {}) {
  ensureFont();
  const compact = !!opts.compact, manual = !!opts.manual;
  const rmq = matchMedia('(prefers-reduced-motion: reduce)');
  const all = [...d.featured, ...d.groups.flatMap((g) => g.rows)];
  const byHref = new Map(); all.forEach((it) => { if (!byHref.has(it.href)) byHref.set(it.href, it); });
  const pickK = (c) => { const it = byHref.get(c.href); return it ? all.indexOf(it) : -1; };
  el.innerHTML = `<section class="bd${compact ? ' compact' : ''}" aria-label="${esc(d.title)}">
    <div class="bd-frame"><div class="bd-panel"><div class="bd-in">
      <header class="bd-head"><h2 class="bd-title">${esc(d.title)}</h2><p class="bd-disc">${esc(d.disclaimer)}</p>${compact ? '<button type="button" class="bd-all" aria-haspopup="dialog" aria-label="Open the full projection board">All data<i aria-hidden="true"></i></button>' : ''}</header>
      <div class="bd-feat" style="--nf:${d.featured.length}">${d.featured.map((it) => featuredHTML(it, 0, all.indexOf(it))).join('')}</div>
      <div class="bd-tabs" role="tablist" aria-label="Board sections">${d.groups.map((g, i) => `<button type="button" role="tab" class="bd-tab${i ? '' : ' on'}" aria-selected="${i ? 'false' : 'true'}" data-g="${i}">${esc(g.label)}</button>`).join('')}</div>
      <div class="bd-groups">${d.groups.map((g, gi) => `<div class="bd-group${gi ? '' : ' on'}" data-g="${gi}"><h3 class="bd-gl">${esc(g.label)}</h3>${g.rows.map((it, i) => rowHTML(it, i + 1, all.indexOf(it))).join('')}</div>`).join('')}</div>
      <div class="bd-crawl" role="group" aria-label="Headlines">
        <button type="button" class="bd-pp" aria-pressed="false" aria-label="Pause the headline crawl"><i aria-hidden="true"></i></button>
        <div class="bd-vp"><div class="bd-track">${crawlItems(d, false, pickK)}${crawlItems(d, true, pickK)}</div></div>
      </div>
    </div><i class="bd-dots" aria-hidden="true"></i><i class="bd-glass" aria-hidden="true"></i></div></div>
    <div class="bd-tip" role="tooltip" aria-hidden="true"></div>
    ${tableHTML(d, all)}</section>`;
  const root = el.querySelector('.bd'), tip = root.querySelector('.bd-tip'), track = root.querySelector('.bd-track'), ppBtn = root.querySelector('.bd-pp');
  const cells = [...root.querySelectorAll('.led')];
  let rm = rmq.matches, played = false, active = false, tickT = 0, flickT = 0, raf = 0, dead = false;
  root.classList.toggle('rm', rm);

  // ── the character-flip engine: one rAF loop, one text write per cell per step ──
  const jobs = new Set();
  function run(now) {
    raf = 0;
    for (const j of jobs) {
      if (now < j.t0) continue;
      const p = (now - j.t0) / j.dur;
      if (p >= 1) { j.el.textContent = j.text; jobs.delete(j); continue; }
      if (now - j.last < 48) continue;                                  // ~20 steps a second: reads as flipping, not as noise
      j.last = now;
      let s = ''; const n = j.text.length;
      for (let i = 0; i < n; i++) { const ch = j.text[i]; s += ch === ' ' || p >= 0.25 + 0.75 * ((i + 1) / n) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      j.el.textContent = s;
    }
    if (jobs.size) raf = requestAnimationFrame(run);
  }
  function flip(cell, delay = 0, dur = 250) {
    for (const j of jobs) if (j.el === cell) jobs.delete(j);
    jobs.add({ el: cell, text: cell.dataset.t, t0: performance.now() + delay, dur, last: 0 });
    if (!raf) raf = requestAnimationFrame(run);
  }
  const settle = () => { jobs.clear(); cells.forEach((c) => { c.textContent = c.dataset.t; }); };

  // ── power on: a short flicker, then rows fill top to bottom, 40 ms apart ──
  function powerOn() {
    if (played) return; played = true;
    if (rm) { settle(); root.classList.add('live'); return; }
    root.classList.add('powering');
    setTimeout(() => {
      if (dead) return;
      root.classList.add('live');
      cells.forEach((c) => { if (compact && c.closest('.bd-groups')) { c.textContent = c.dataset.t; return; } flip(c, 80 + (+c.dataset.r) * 40 + (+c.dataset.c) * 14); });
      scheduleTick();
    }, 620);
  }
  // idle: a random row re-flips its value now and then (same value; the data never changes)
  function scheduleTick() {
    clearTimeout(tickT);
    tickT = setTimeout(() => {
      if (!dead && active && !rm && !document.hidden) {
        const rows = [...root.querySelectorAll('.bd-ft,.bd-row')].filter((r) => r.offsetParent), row = rows[(Math.random() * rows.length) | 0];
        if (row) { row.classList.add('tick'); row.querySelectorAll('.led.val,.led.sym').forEach((c) => flip(c)); setTimeout(() => row.classList.remove('tick'), 420); }
      }
      scheduleTick();
    }, 4000 + Math.random() * 4000);
  }

  // ── the crawl: two identical lists side by side, translated by -50% ──
  function sizeCrawl() {
    const w = track.firstElementChild.scrollWidth; if (w) track.style.setProperty('--dur', (w / CRAWL_SPEED).toFixed(1) + 's');
  }
  let paused = false;
  ppBtn.addEventListener('click', () => {
    paused = !paused; root.classList.toggle('paused', paused);
    ppBtn.setAttribute('aria-pressed', String(paused)); ppBtn.setAttribute('aria-label', paused ? 'Play the headline crawl' : 'Pause the headline crawl');
  });

  // ── tooltip: projected range, confidence and the basis of the estimate ──
  let tipFor = null;
  function showTip(a) {
    const it = all[+a.dataset.k];
    if (!it) return;
    tipFor = a;
    tip.innerHTML = `<b>${esc(up(it.symbol))} · ${esc(it.name)}</b>
      <span class="r"><em>${it.measured ? 'Measured' : 'Projected'}</em>${esc(it.projected)} ${esc(it.metric)}</span>
      <span class="r"><em>Confidence</em>${esc(it.confidence)}</span>
      <span class="r"><em>Basis</em>${esc(it.basis)}</span>
      <small>${it.measured ? 'Measured result' : 'Projection, not a measured result'}</small>`;
    const a0 = a.getBoundingClientRect(), b0 = root.getBoundingClientRect();
    tip.classList.add('on');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = a0.left - b0.left + a0.width / 2 - tw / 2; x = Math.max(6, Math.min(b0.width - tw - 6, x));
    let y = a0.top - b0.top - th - 10; if (y < 4) y = a0.bottom - b0.top + 10;
    tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
  }
  const hideTip = () => { tipFor = null; tip.classList.remove('on'); };
  root.addEventListener('pointerover', (e) => { const a = e.target.closest('.bd-ft,.bd-row,.bd-cl a'); if (a && a !== tipFor && !a.closest('[inert]')) showTip(a); });
  root.addEventListener('pointerout', (e) => { const a = e.target.closest('.bd-ft,.bd-row,.bd-cl a'); if (a && !a.contains(e.relatedTarget)) hideTip(); });
  root.addEventListener('focusin', (e) => { const a = e.target.closest('.bd-ft,.bd-row,.bd-cl a'); if (a) showTip(a); });
  root.addEventListener('focusout', hideTip);
  addEventListener('keydown', onKey);
  function onKey(e) { if (e.key === 'Escape') hideTip(); }

  // links: tell the host page which case study was asked for
  root.addEventListener('click', (e) => {
    if (e.target.closest('.bd-all')) { root.dispatchEvent(new CustomEvent('board:expand', { bubbles: true })); return; }
    const a = e.target.closest('a[href]'); if (!a) return;
    const href = a.getAttribute('href'), it = all[+a.dataset.k];
    root.dispatchEvent(new CustomEvent('board:open', { bubbles: true, detail: { href, symbol: it?.symbol } }));
    if (href.startsWith('#')) e.preventDefault();
  });
  // phones: one group at a time
  root.querySelector('.bd-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.bd-tab'); if (!b) return;
    root.querySelectorAll('.bd-tab').forEach((t) => { const on = t === b; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
    root.querySelectorAll('.bd-group').forEach((g) => g.classList.toggle('on', g.dataset.g === b.dataset.g));
  });

  // ── lifecycle ──
  const io = !manual && 'IntersectionObserver' in window ? new IntersectionObserver((es) => { active = es[es.length - 1].isIntersecting; if (active) powerOn(); }, { threshold: 0.3 }) : null;
  if (io) io.observe(root); else if (!manual) { active = true; powerOn(); }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(sizeCrawl) : null; ro?.observe(root); sizeCrawl();
  document.fonts?.ready.then(sizeCrawl);
  const onRm = () => { rm = rmq.matches; root.classList.toggle('rm', rm); if (rm) { settle(); root.classList.add('live'); } };
  rmq.addEventListener?.('change', onRm);

  return {
    start() { active = true; powerOn(); }, stop() { active = false; },
    pause() { if (!paused) ppBtn.click(); }, play() { if (paused) ppBtn.click(); },
    destroy() { dead = true; io?.disconnect(); ro?.disconnect(); clearTimeout(tickT); cancelAnimationFrame(raf); removeEventListener('keydown', onKey); rmq.removeEventListener?.('change', onRm); el.innerHTML = ''; },
  };
}
