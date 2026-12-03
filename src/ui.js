import { content as c, studies, labStudies } from './content.js';

const esc = (s) => s;
export const SECTIONS = [
  ['hero', 'Hello'], ['about', 'About'], ['works', 'Works'], ['playground', 'Playground'],
  ['wanted', 'Looking for'], ['thoughts', 'Thoughts'], ['contact', 'Contact'],
];

export function render() {
  const story = document.getElementById('story');
  story.innerHTML = `
  <section id="hero" class="sec hero">
    <div class="hero-copy">
      <p class="kicker">${c.role}</p>
      <h1>${c.hero.greeting}</h1>
      <p class="lede">${c.hero.line}</p>
    </div>
    <div class="cue"><span></span>${c.hero.cue}</div>
  </section>

  <section id="about" class="sec about">
    <div class="block right">
      <p class="label">01 — ${c.about.label}</p>
      <h2>${c.about.title}</h2>
      ${c.about.paras.map((p) => `<p>${p}</p>`).join('')}
      <dl class="facts">${c.about.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    </div>
  </section>

  <section id="works" class="sec works">
    <div class="block left head">
      <p class="label">02 — ${c.works.label}</p>
      <h2>${c.works.title}</h2>
    </div>
    <div class="cards">
      ${c.works.items.map((w, i) => `
      <a class="card ${w.hue}" href="${w.href}" style="--r:${[-2.2, 1.6, -1.2, 2][i % 4]}deg">
        <div class="stamp"><span>${w.n}</span><em>${w.year}</em></div>
        <h3>${w.title}</h3>
        <p class="tag">${w.tag}</p>
        <p>${w.desc}</p>
        <span class="go">Read case study →</span>
      </a>`).join('')}
    </div>
  </section>

  <section id="playground" class="sec playground">
    <div class="block right head">
      <p class="label">03 — ${c.playground.label}</p>
      <h2>${c.playground.title}</h2>
      <p>${c.playground.sub}</p>
    </div>
    <div class="bottles">
      ${c.playground.items.map((b, i) => `
      <a class="bottle" href="${b.href}" style="--r:${[-3, 2.4, -1.6, 3][i % 4]}deg">
        <span class="cork"></span>
        <div class="scroll-paper"><span class="chip">${b.tag}</span><h3>${b.title}</h3><p>${b.desc}</p></div>
      </a>`).join('')}
    </div>
  </section>

  <section id="wanted" class="sec wanted">
    <div class="block left">
      <p class="label">04 — ${c.wanted.label}</p>
      <h2>${c.wanted.title}</h2>
      <div class="two">
        <ul class="yes">${c.wanted.yes.map((x) => `<li>${x}</li>`).join('')}</ul>
        <ul class="no">${c.wanted.no.map((x) => `<li>${x}</li>`).join('')}</ul>
      </div>
      <p class="note">${c.wanted.note}</p>
    </div>
  </section>

  <section id="thoughts" class="sec thoughts">
    <div class="block right">
      <p class="label">05 — ${c.thoughts.label}</p>
      <h2>${c.thoughts.title}</h2>
      <ul class="posts">${c.thoughts.items.map((t) => `<li><a href="${t.href}"><span>${t.title}</span><em>${t.date}</em></a></li>`).join('')}</ul>
      <a class="big-link" href="${c.thoughts.substack}">All writing on Substack ↗</a>
    </div>
  </section>

  <section id="contact" class="sec contact">
    <div class="block center">
      <p class="label">06 — ${c.contact.label}</p>
      <h2>${c.contact.title}</h2>
      <a class="mail" href="mailto:${c.contact.email}">${c.contact.email}</a>
      <div class="links">${c.contact.links.map(([n, h]) => `<a href="${h}">${n} ↗</a>`).join('')}</div>
      <p class="foot">${c.contact.foot} · © ${new Date().getFullYear()} ${c.name}</p>
    </div>
  </section>`;

  document.getElementById('nav').innerHTML = SECTIONS.map(([id, l]) => `<a href="#${id}" data-id="${id}"><i></i><span>${l}</span></a>`).join('');

  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.15 });
  story.querySelectorAll('.block, .card, .bottle, .hero-copy').forEach((el) => io.observe(el));
  const navLinks = [...document.querySelectorAll('#nav a')];
  const io2 = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('on', a.dataset.id === e.target.id));
  }), { rootMargin: '-45% 0px -45% 0px' });
  story.querySelectorAll('.sec').forEach((s) => io2.observe(s));
}

const LABELS = [[0, 'first light'], [0.12, 'morning'], [0.3, 'high noon'], [0.5, 'afternoon'], [0.62, 'golden hour'], [0.72, 'sunset'], [0.82, 'blue hour'], [0.9, 'bonfire time']];
export function updateClock(p) {
  const h = 5.75 + p * 18.2; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  const ap = hh >= 12 && hh < 24 ? 'pm' : 'am'; const h12 = ((hh + 11) % 12) + 1;
  document.getElementById('clockTime').textContent = `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
  let label = LABELS[0][1]; for (const [t, l] of LABELS) if (p >= t) label = l;
  document.getElementById('clockLabel').textContent = label;
  document.body.classList.toggle('light-text', p < 0.1 || p > 0.69);
}

// "About me" paper note shown over a dimmed scene right after the intro transition.
export function renderNote() {
  const a = c.about;
  const paper = '<div class="note-paper" aria-hidden="true"><i class="np-edge"></i><i class="np-sheet"></i></div>';
  document.getElementById('note').innerHTML = `
    <div class="pl-shadow"><div class="pl-page" id="plPage">
      ${paper}
      <div class="note-body">
        <i class="n-holes" aria-hidden="true"></i>
        <svg class="n-star" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4c2 10 3 15 8 18 5-2 11-4 18-3-5 5-9 8-9 13 4 4 7 8 8 14-8-1-12-3-17 0-3 5-5 11-7 15-2-6-4-12-8-15-6-2-12-1-19 0 4-6 7-9 8-14-4-4-9-7-15-10 8-1 14 0 18-4 3-4 3-9 3-14z" fill="#b98763" opacity=".9"/></svg>
        <figure class="n-pola"><svg class="n-pclip" viewBox="0 0 26 76" aria-hidden="true"><defs><linearGradient id="clipG" x1="0" x2="1"><stop offset="0" stop-color="#c9ced4"/><stop offset=".5" stop-color="#f4f6f8"/><stop offset="1" stop-color="#8d939a"/></linearGradient></defs><path d="M4 62V15a9 9 0 0 1 18 0v43a6 6 0 0 1-12 0V22a3 3 0 0 1 6 0v28" fill="none" stroke="url(#clipG)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="n-shot"></div><figcaption><b>Goa, India</b><span>[swap] 00 Mon 0000</span></figcaption></figure>
        <p class="n-label">${a.label}</p>
        <h2 class="n-title">${a.title}</h2>
        ${a.paras.map((p) => `<p class="n-p">${p}</p>`).join('')}
        <dl class="n-facts">${a.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <p class="n-cue">scroll to continue ↓</p>
        <svg class="n-flower" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 8c6-4 14 0 13 8 8-1 13 7 7 13 6 5 3 14-5 15-1 8-10 10-15 5-6 5-15 2-15-6-8-2-9-12-2-15-4-7 3-14 10-12 0-4 3-7 7-8z" fill="#b98763" opacity=".88"/><circle cx="30" cy="31" r="5" fill="#f3eed9"/></svg>
      </div>
      <div class="pl-cast"><i></i></div>
    </div>
    <i class="pl-roll" id="plRoll" aria-hidden="true"></i>
</div>
    <div class="pl-fshadow"><div class="pl-flap" id="plFlap" aria-hidden="true">${paper}<div class="fs"><i></i></div></div></div>`;
}

// Postcard + polaroids revealed under the shells. Photo slots show a tinted placeholder until an item has `img`.
export function renderPostcard() {
  const w = c.works, [head, tail] = w.title.replace(/\.$/, '').split(/,\s*/);
  const polas = w.items.slice(0, 3).map((it, i) => `
    <figure class="pola pola-${i + 1}" data-a="${[0.34, 0.42, 0.5][i]}" data-i="${i}" tabindex="0" role="button" aria-label="Open case study: ${it.title}">
      <div class="pola-img h-${it.hue}" ${it.img ? `style="background-image:url(${it.img})"` : ''}><span>${it.n}</span></div>
      <figcaption>${it.title}</figcaption>
    </figure>`).join('');
  document.getElementById('postcard').innerHTML = `
    <div class="pc-stage">
      <div class="badge" data-a="0.62"><b>R.</b><span>${c.role}</span></div>
      ${polas}
      <div class="stamp-card" data-a="0.16">
        <div class="stamp-in">
          <h2 class="sc-title">${head},<br>${tail || ''}</h2>
          <p class="sc-sub">${w.label}</p>
        </div>
      </div>
    </div>`;
}

// Case-study popup: a frosted window with the usual product-design write-up inside.
export function renderCases() {
  document.getElementById('cs').innerHTML = `
    <div class="cs-win" role="document">
      <div class="cs-bar"><span class="cs-dots"><button data-act="close" aria-label="Close"><i></i></button><i></i><i></i></span><span class="cs-ttl"><b id="csB">C</b><span id="csKind">case study</span></span></div>
      <div class="cs-panel">
        <div class="cs-tools">
          <button class="cs-btn" data-act="close" aria-label="Close case study">‹</button>
          <div class="cs-pill"><button data-act="prev" aria-label="Previous case study">←</button><span id="csCount"></span><button data-act="next" aria-label="Next case study">→</button></div>
          <a class="cs-btn" id="csLink" href="#" aria-label="Open live project" target="_blank" rel="noopener">↗</a>
        </div>
        <div class="cs-scroll" id="csScroll"></div>
      </div>
    </div>`;
}
const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const sec = (label, body) => `<section class="cs-sec"><h4>${label}</h4>${body}</section>`;
const fig = (hue, cap) => `<figure class="cs-fig h-${hue}"><span>${cap}</span></figure>`;
export function fillCase(i, kind = 'works') {
  const lab = kind === 'lab';
  const items = lab ? c.playground.items : c.works.items, S = lab ? labStudies : studies;
  const it = items[i], s = S[i]; if (!it || !s) return;
  const hue = it.hue || ['teal', 'coral', 'sand', 'sky'][i % 4];
  const L = lab ? { problem: 'The idea', goals: 'What I wanted to learn', process: 'How I built it', solution: 'What came out', impact: 'Results' }
                : { problem: 'The problem', goals: 'Goals', process: 'Process', solution: 'The solution', impact: 'Impact' };
  const bubbles = s.metrics.map(([v, l], k) => `<div class="bubble b-${['blue', 'rose', 'sand'][k % 3]}"><b>${v}</b><span>${l}</span></div>`).join('');
  document.getElementById('csCount').textContent = `${i + 1} / ${S.length}`;
  document.getElementById('csKind').textContent = lab ? 'ai experiment' : 'case study';
  document.getElementById('csB').textContent = lab ? 'A' : 'C';
  document.getElementById('csLink').href = s.page || it.href || '#';
  const scroll = document.getElementById('csScroll');
  scroll.classList.toggle('cs-doc', !!s.page);
  if (s.page) {                                      // a finished case study with its own page: show that page in the window
    scroll.innerHTML = `<iframe class="cs-frame" src="${s.page}" title="${it.title} case study"></iframe>`;
    const f = scroll.firstElementChild;
    f.addEventListener('load', () => {               // keys pressed inside the page don't reach this one: pass Escape up so it still closes
      try { f.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }); } catch { /* not same-origin */ }
    }, { once: true });
    return;
  }
  scroll.innerHTML = `
    <article class="cs-main" data-hue="${hue}">
      <h2 class="cs-title">${it.title} ${it.year ? `<span>${it.year}</span>` : ''}</h2>
      <p class="cs-tag">${lab ? `AI experiment · ${it.tag}` : it.tag}</p>
      <p class="cs-lede">${s.tldr}</p>
      <dl class="cs-meta"><div><dt>Role</dt><dd>${s.role}</dd></div><div><dt>Timeline</dt><dd>${s.timeline}</dd></div><div><dt>Team</dt><dd>${s.team}</dd></div><div><dt>Tools</dt><dd>${s.tools}</dd></div></dl>
      ${fig(hue, '[swap] hero image / demo')}
      ${sec(L.problem, `<p>${s.problem}</p>`)}
      ${sec(L.goals, list(s.goals))}
      ${s.research ? sec('Research', `<p class="cs-chips">${s.research.methods.map((m) => `<span>${m}</span>`).join('')}</p><div class="cs-cards">${s.research.insights.map(([t, b]) => `<div><h5>${t}</h5><p>${b}</p></div>`).join('')}</div>`) : ''}
      ${sec(L.process, `<ol class="cs-steps">${s.process.map(([t, b], k) => `<li><i>${k + 1}</i><div><h5>${t}</h5><p>${b}</p></div></li>`).join('')}</ol>${fig(hue, '[swap] sketches / screenshots')}`)}
      ${sec(L.solution, `<p>${s.solution.body}</p><div class="cs-cards">${s.solution.features.map(([t, b]) => `<div><h5>${t}</h5><p>${b}</p></div>`).join('')}</div>${fig(hue, '[swap] final screens')}`)}
      ${sec(L.impact, `<div class="cs-metrics-inline">${bubbles}</div><p>[swap] What happened when people tried it.</p>`)}
      ${sec('What I learned', list(s.learnings))}
      ${sec("What's next", `<p>${s.next}</p>`)}
    </article>
    <aside class="cs-side" aria-label="Key results">${bubbles}</aside>`;
  scroll.scrollTop = 0;
}
