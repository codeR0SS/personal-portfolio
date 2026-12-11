// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE. Everything on the site is rendered from here.
//  Placeholder text is marked with [swap]. Drop your intro video
//  at /public/intro.mp4 and it plays automatically while loading.
// ─────────────────────────────────────────────────────────────
export const content = {
  name: 'Rohit',
  role: 'Product Designer',

  hero: {
    greeting: "Hey, I'm Rohit.",
    line: 'I design products that stay calm, even when the problem is loud.',
    cue: 'scroll to spend a day here',
  },

  about: {
    label: 'About me',
    heading: 'Meet Rohit',                    // the big typewriter line at the top of the card
    title: 'Slow shores, sharp thinking.',   // handwritten under it
    photo: '',                               // your picture, e.g. '/me.webp' (put the file in public/); empty shows a Goa beach photo as a stand-in
    caption: 'Goa, India',
    paras: [
      "[swap] I'm a product designer who likes untangling messy, high-stakes flows until they feel obvious. A recent trip to a secluded beach in Goa reminded me what good design does: it makes you exhale.",
      "[swap] I work across research, interaction and prototyping, and I build my own ideas in code with AI so I can test them before I pitch them.",
      "[swap] Off-screen: long walks, coastlines, old buildings, and techno played at a sensible volume.",
    ],
    facts: [
      ['Based in', '[swap] City, India'],
      ['Years designing', '[swap] N'],
      ['Currently', '[swap] Company / freelance'],
    ],
  },

  works: {
    label: 'Works & case studies',
    title: 'Things I made, and why.',
    items: [
      { n: '01', title: 'Renewal Check', tag: 'UX case study · Self-initiated', year: '2026',
        desc: 'A renewal verdict for PolicyBazaar that can say “stay”, and names the public source behind its answer.',
        href: '/case-studies/renewal-check.html', hue: 'teal' },
      { n: '02', title: 'HireAide', tag: 'Product design · AI hiring', year: '2026',
        desc: 'An AI-native interview platform where the AI scores, guides and fails gracefully, and the interviewer keeps the final say.',
        href: '/case-studies/hireaide/index.html', hue: 'sky' },
      { n: '03', title: 'Lillia', tag: 'Product design · AI healthtech', year: '2026',
        desc: 'A chat-first AI health companion for people managing diabetes and PCOS, live on Google Play.',
        href: '/case-studies/lillia/index.html', hue: 'coral' },
      { n: '04', title: 'BumpRegain', tag: 'Product design · Health', year: '2026',
        desc: '[swap] An app for postpartum recovery, shaped by user research and a lot of listening.',
        href: '#', hue: 'coral' },
      { n: '05', title: 'Forgotten Architecture of India', tag: '3D explainer · Awareness', year: '2026',
        desc: '[swap] An interactive anatomy viewer for endangered vernacular buildings, starting with Kath-Kuni.',
        href: '#', hue: 'sand' },
    ],
  },

  playground: {
    label: 'Playground',
    title: 'Messages in bottles.',
    sub: 'AI experiments and half-finished ideas, washed ashore.',
    items: [
      { title: 'Berlin Club Hangout', tag: 'prototype', desc: 'A chill 3D hangout in fictional underground Berlin techno clubs. Friends join by link.', href: '#' },
      { title: 'Viking RTS', tag: 'in the works', desc: 'An Age of Empires-style strategy game set in Scandinavian fjords, fully 3D.', href: '#' },
      { title: 'GTA Auto Clipper', tag: 'tool', desc: 'Turns YouTube live-streams into vertical 9:16 shorts automatically.', href: '#' },
      { title: 'Personal Guide', tag: 'idea', desc: 'An AI well-wisher that maps your strengths and helps you outperform yourself.', href: '#' },
    ],
  },

  wanted: {
    label: 'What I’m looking for',
    title: 'The kind of team I’d walk with.',
    yes: [
      '[swap] Small, senior product teams where design has a seat at the start',
      '[swap] Hard, human problems: health, money, trust',
      '[swap] Room to prototype in code and ship the real thing',
      '[swap] Kind people who disagree well',
    ],
    no: [
      '[swap] Pixel-pushing on a finished spec',
      '[swap] Design-by-committee',
      '[swap] Dark patterns of any size',
    ],
    note: '[swap] Open to full-time roles from [month, year].',
  },

  thoughts: {
    label: 'Thoughts',
    title: 'Notes from the tideline.',
    substack: '#', // your Substack URL
    items: [
      { title: '[swap] Article title one', date: 'Nov 2026', href: '#' },
      { title: '[swap] Article title two', date: 'Oct 2026', href: '#' },
      { title: '[swap] Article title three', date: 'Sep 2026', href: '#' },
    ],
  },

  contact: {
    label: 'Contact',
    title: 'Pull up a log. Let’s talk.',
    email: 'rohbot4@gmail.com',
    social: { linkedin: 'https://www.linkedin.com/in/rohit-bose221/', x: 'https://x.com/rohitbuild5tuff' },   // the Gmail button uses `email` above
    links: [
      ['LinkedIn', 'https://www.linkedin.com/in/rohit-bose221/'],
      ['Substack', '#'],
      ['Behance / Dribbble', '#'],
      ['Résumé (PDF)', '#'],
    ],
    foot: 'Designed and built with a beach in my head.',
  },
};

// ─────────────────────────────────────────────────────────────
//  Case study write-ups shown in the popup (same order as works.items).
//  All placeholder text is marked [swap]; replace with the real story and numbers.
// ─────────────────────────────────────────────────────────────
export const studies = [
  { // 01 Renewal Check: the finished case study is its own page (public/case-studies), shown in the popup instead of the fields below
    page: '/case-studies/renewal-check.html',
    role: 'Product Designer', timeline: '[swap] 8 weeks', team: '[swap] 1 designer · 1 PM · 3 engineers', tools: 'Figma · Maze · Notion',
    tldr: '[swap] Renewal is the one moment a customer looks hard at what they pay for. We redesigned it so people understand their cover, spot gaps and renew with confidence, instead of abandoning at the price.',
    problem: '[swap] Customers reached the renewal page with no clear picture of what their policy covered, what had changed since last year, or why the premium moved. Many dropped off or bought a cheaper plan they did not need.',
    goals: ['[swap] Make the premium and the cover legible in under 30 seconds', '[swap] Reduce renewal drop-off at the price step', '[swap] Surface relevant upgrades without feeling pushy'],
    research: {
      methods: ['[swap] 12 customer interviews', '[swap] Funnel and drop-off analysis', '[swap] Competitor renewal audit', '[swap] 5-second tests'],
      insights: [['Price shock came first', '[swap] People reacted to the number before reading anything about cover.'], ['Last year was invisible', '[swap] Nobody remembered what they had bought, so nothing felt comparable.'], ['Trust beats discounts', '[swap] Clear reasons for a change mattered more than a lower figure.']],
    },
    process: [['Define', '[swap] Mapped the renewal journey and picked the three moments that lose people.'], ['Ideate', '[swap] Sketched side-by-side "last year vs this year" and plain-language cover summaries.'], ['Prototype', '[swap] Built a clickable flow in Figma with real policy data.'], ['Test', '[swap] Ran unmoderated tests and two rounds of moderated sessions.']],
    solution: { body: '[swap] A renewal summary that leads with what you are covered for, shows exactly what changed, and explains the premium before asking for payment.', features: [['Cover at a glance', '[swap] One screen, plain language, no jargon.'], ['What changed', '[swap] Year-on-year comparison with reasons.'], ['Smart add-ons', '[swap] Suggestions based on the policy, shown after trust is built.']] },
    metrics: [['+00%', '[swap] renewal completion'], ['−00%', '[swap] drop-off at price step'], ['0.0×', '[swap] faster to decide']],
    learnings: ['[swap] Explain the number before you show it.', '[swap] Comparison beats persuasion in high-stakes money decisions.'], next: '[swap] Extend the summary to claims and mid-term changes.',
  },
  { // 02 HireAide: the finished case study is its own page (public/case-studies/hireaide), shown in the popup
    page: '/case-studies/hireaide/index.html',
    metrics: [],
  },
  { // 03 Lillia: the finished case study is its own page (public/case-studies/lillia), shown in the popup
    page: '/case-studies/lillia/index.html',
    metrics: [],
  },
  { // 04 BumpRegain
    role: 'Product Designer', timeline: '[swap] 10 weeks', team: '[swap] 1 designer · 1 physio advisor · 2 engineers', tools: 'Figma · Dovetail · ProtoPie',
    tldr: '[swap] A recovery companion for the weeks after birth, shaped by mothers and physiotherapists, that turns scattered advice into small, doable daily routines.',
    problem: '[swap] New mothers get a lot of advice and little structure. Recovery information is scattered, generic and easy to feel guilty about.',
    goals: ['[swap] Give a clear, gentle daily plan', '[swap] Build confidence, never guilt', '[swap] Make professional guidance easy to follow at home'],
    research: {
      methods: ['[swap] 14 interviews with mothers', '[swap] 3 physiotherapist consultations', '[swap] Diary study over 2 weeks', '[swap] Concept testing'],
      insights: [['Time is the scarcest thing', '[swap] Sessions had to fit into a baby\'s nap, not a gym slot.'], ['Progress needs to be felt', '[swap] People wanted gentle signals of improvement, not scores.'], ['Tone decides retention', '[swap] Language that felt clinical or pushy made people quit.']],
    },
    process: [['Define', '[swap] Turned interviews into four recovery stages and key needs.'], ['Ideate', '[swap] Explored routines, check-ins and tone of voice.'], ['Prototype', '[swap] Built a tappable prototype with real routines.'], ['Test', '[swap] Tested with mothers at two recovery stages.']],
    solution: { body: '[swap] A calm app that offers one short routine a day, adapts to how you feel, and celebrates small progress.', features: [['Today\'s routine', '[swap] 5–10 minutes, adjustable.'], ['Feel check-in', '[swap] Adapts the plan to energy and pain.'], ['Guided by experts', '[swap] Physio-reviewed content in plain language.']] },
    metrics: [['00%', '[swap] week-4 retention'], ['0.0 / 5', '[swap] confidence rating'], ['00', '[swap] avg. routines completed']],
    learnings: ['[swap] Tone is a feature.', '[swap] Design for the interrupted day, not the ideal one.'], next: '[swap] Partner programme with clinics and a partner-support mode.',
  },
  { // 05 Forgotten Architecture of India
    role: 'Designer & Builder', timeline: '[swap] 6 weeks', team: '[swap] Solo project', tools: 'Three.js · Figma · Blender',
    tldr: '[swap] An interactive 3D anatomy viewer that lets anyone take apart an endangered vernacular building, starting with Kath-Kuni houses, and understand why they stand.',
    problem: '[swap] Vernacular buildings are disappearing, and the knowledge in how they are built is rarely visible to the people who could care about them.',
    goals: ['[swap] Make construction logic understandable at a glance', '[swap] Create awareness without a lecture', '[swap] Work smoothly on a phone'],
    research: {
      methods: ['[swap] Archive and literature review', '[swap] Conversations with a conservation architect', '[swap] Site photo study', '[swap] Audience interviews'],
      insights: [['Structure is the story', '[swap] Seeing layers come apart explained more than any caption.'], ['Curiosity needs a hook', '[swap] One surprising fact opened people up to the rest.'], ['Mobile is the default', '[swap] Most viewers would arrive from a phone.']],
    },
    process: [['Define', '[swap] Chose one building type and its five key components.'], ['Ideate', '[swap] Explored explode-view and guided-tour interactions.'], ['Prototype', '[swap] Modelled and rigged the building for the web.'], ['Test', '[swap] Tested comprehension with people unfamiliar with the topic.']],
    solution: { body: '[swap] A scroll-and-drag 3D viewer where each layer lifts away with a short explanation of what it does and why it is built that way.', features: [['Explode view', '[swap] Peel the building layer by layer.'], ['Why it works', '[swap] Short notes on climate and material logic.'], ['Light on devices', '[swap] Optimised models that run on mid-range phones.']] },
    metrics: [['00k', '[swap] visitors'], ['0:00', '[swap] avg. time on page'], ['00%', '[swap] could explain the structure afterwards']],
    learnings: ['[swap] Interaction can carry an argument.', '[swap] Performance is part of accessibility.'], next: '[swap] More building types and a teaching kit.',
  },
];

// ─────────────────────────────────────────────────────────────
//  AI section: the newspaper on the beach (front = news, back = your experiments).
//  The stories are a hedged snapshot taken from public AI newsletters in mid-Nov 2026 and were NOT
//  checked against primary sources. Refresh them (and the date) before you publish.
// ─────────────────────────────────────────────────────────────
export const aiNews = {
  paper: 'The AI Gazette',
  edition: 'Snapshot · mid-November 2026',
  source: 'Compiled from public AI newsletters. Not independently verified.',
  top: { kicker: 'Models', head: 'OpenAI releases GPT-6.2 Astra and Sol', script: 'for pro work', body: 'Two new models aimed at professional tasks, reportedly cheaper to run on complex jobs.' },
  stories: [
    { kicker: 'Markets', head: 'Anthropic reportedly eyes a higher share price ahead of its market debut', body: 'Reports say the lab is targeting a richer price as tech stocks wobble.' },
    { kicker: 'Policy', head: 'US Treasury asks Nvidia how advanced chips reached China', body: 'A request to explain whether the shipments were knowing, reported mid-November.' },
    { kicker: 'Platforms', head: 'Meta pauses a commercial-terms change set for Nov 20', body: 'The update, tied to scraping of business-linked sites, is on hold.' },
    { kicker: 'Security', head: 'Cursor confirms an intrusion in its incident report', body: 'The coding-tool maker published details on Nov 13.' },
    { kicker: 'Travel', head: 'United Airlines blocks personal AI assistants from booking flights', body: 'Privacy and regulatory concerns are cited.' },
  ],
};

// Write-ups for the playground experiments (same order as playground.items). Replace the [swap] text.
export const labStudies = [
  { role: 'Maker', timeline: '[swap] 3 weekends', team: 'Solo', tools: 'Three.js · WebSockets · Claude Code',
    tldr: 'A chill 3D hangout set in fictional underground Berlin techno clubs. Friends join by link and just exist together.',
    problem: '[swap] Most social spaces are built for doing things. I wanted one built for lingering: a place with good music and no agenda.',
    goals: ['[swap] Make a shared 3D space that runs in a browser tab', '[swap] Get a friend into the room with one link', '[swap] Capture the feel of a club, not the mechanics'],
    process: [['Sketch', '[swap] Mood boards, floor plans and a sound palette.'], ['Build', '[swap] Prompted the scene and networking layer with AI, then rewrote the parts that felt wrong.'], ['Play', '[swap] Invited friends in and watched where they stood.'], ['Tune', '[swap] Adjusted lighting, scale and audio falloff.']],
    solution: { body: '[swap] A small multiplayer room with moving lights, spatial audio and simple avatars.', features: [['Join by link', '[swap] No account, no install.'], ['Spatial audio', '[swap] Music gets louder as you move toward the speakers.'], ['Moods', '[swap] Each club has its own lighting and tempo.']] },
    metrics: [['00', '[swap] friends in one room'], ['0 s', '[swap] time to join'], ['00%', '[swap] came back']],
    learnings: ['[swap] Atmosphere is mostly light and sound.', '[swap] AI is fastest when the brief is a feeling plus constraints.'], next: '[swap] More clubs, and a way to leave a note on the wall.' },
  { role: 'Maker', timeline: '[swap] Ongoing', team: 'Solo', tools: 'Three.js · Claude Code',
    tldr: 'An Age of Empires-style strategy game set in Scandinavian fjords, built fully in 3D.',
    problem: '[swap] I wanted to find out how far an AI-assisted workflow could go on something as complex as a real-time strategy game.',
    goals: ['[swap] Get units, resources and pathfinding working', '[swap] Keep the fjord setting readable and beautiful', '[swap] Learn where AI helps and where it stalls'],
    process: [['Scope', '[swap] A tiny vertical slice: one map, two unit types, one building.'], ['Build', '[swap] Systems first, art later.'], ['Test', '[swap] Played it daily and wrote down what felt off.'], ['Refine', '[swap] Rebuilt the parts that fought me.']],
    solution: { body: '[swap] A playable slice with gathering, building and combat in a stylised fjord.', features: [['Fjord terrain', '[swap] Water, cliffs and fog shape movement.'], ['Unit AI', '[swap] Simple, readable behaviours.'], ['Build menu', '[swap] Kept small on purpose.']] },
    metrics: [['00', '[swap] units on screen'], ['00 fps', '[swap] on a laptop'], ['0', '[swap] systems working']],
    learnings: ['[swap] Game feel is the hard part, not the code.', '[swap] Small slices beat big plans.'], next: '[swap] Campaign map and a second faction.' },
  { role: 'Maker', timeline: '[swap] 1 week', team: 'Solo', tools: 'Python · Video APIs · Claude Code',
    tldr: 'A tool that turns YouTube live-streams into vertical 9:16 shorts automatically.',
    problem: '[swap] Highlights from long streams get lost. Clipping them by hand takes longer than watching them.',
    goals: ['[swap] Find the best moments automatically', '[swap] Output ready-to-post vertical clips', '[swap] Keep a human in the loop for the final pick'],
    process: [['Detect', '[swap] Scored moments by chat activity and audio peaks.'], ['Clip', '[swap] Cut and reframed to 9:16 with captions.'], ['Review', '[swap] A simple queue to approve or discard.'], ['Ship', '[swap] One-click export.']],
    solution: { body: '[swap] A pipeline that watches a stream, proposes clips and exports them in the right format.', features: [['Moment finder', '[swap] Ranks highlights.'], ['Auto reframe', '[swap] Keeps the action in the vertical crop.'], ['Review queue', '[swap] Approve in seconds.']] },
    metrics: [['0×', '[swap] faster than manual'], ['00', '[swap] clips per stream'], ['00%', '[swap] kept after review']],
    learnings: ['[swap] The boring pipeline matters more than the clever model.', '[swap] A review step builds trust.'], next: '[swap] Better caption styling and scheduling.' },
  { role: 'Maker', timeline: '[swap] Concept', team: 'Solo', tools: 'Claude · Figma',
    tldr: 'An AI well-wisher that maps your strengths and helps you outperform yourself.',
    problem: '[swap] Advice is generic. People rarely get a calm, honest read on what they are actually good at.',
    goals: ['[swap] Build a private picture of strengths over time', '[swap] Offer encouragement without flattery', '[swap] Keep the person in charge of their own goals'],
    process: [['Listen', '[swap] Short daily reflections.'], ['Map', '[swap] Patterns turned into strengths and blind spots.'], ['Nudge', '[swap] One small suggestion a day.'], ['Review', '[swap] A weekly look back.']],
    solution: { body: '[swap] A gentle companion that reflects your patterns back and suggests one next step.', features: [['Strengths map', '[swap] Updates as you grow.'], ['Daily nudge', '[swap] One small, doable step.'], ['Private by default', '[swap] Your notes stay yours.']] },
    metrics: [['—', '[swap] concept stage'], ['—', '[swap] prototype next'], ['—', '[swap] user tests planned']],
    learnings: ['[swap] Tone decides whether people come back.', '[swap] Privacy is a design feature.'], next: '[swap] Build a first working prototype.' },
];

// ─────────────────────────────────────────────────────────────
//  "Desk" section: artifacts on the sand (wishlist, what I look for in a company, philosophy, Substack).
//  "What I look for" comes from `wanted`; the Substack list comes from `thoughts`. Everything else is here.
//  Placeholder text is marked [swap].
// ─────────────────────────────────────────────────────────────
export const desk = {
  wishlist: {
    title: 'My wishlist',
    items: [
      '[swap] Ship a product that people tell their friends about',
      '[swap] Build a tool that helps someone breathe easier',
      '[swap] Teach a workshop on designing with AI',
      '[swap] Spend a month working from a coastline',
      '[swap] Publish my first long-form essay',
    ],
  },
  philosophy: {
    design: { title: 'Design philosophy', lines: ['[swap] Make it obvious, then make it kind.', '[swap] Prototype early, in code if possible.', '[swap] Calm is a feature.'] },
    life: { title: 'Life philosophy', lines: ['[swap] Walk more than you scroll.', '[swap] Stay curious, stay small, stay generous.', '[swap] Rest is part of the work.'] },
  },
  written: { title: 'Things I’ve written', more: 'Read on Substack →' },
  noteTitle: 'What I look for in a company',
  quote: '[swap] Today I’m choosing the work that feels like me. Slow shores, sharp thinking.',
};

// ─────────────────────────────────────────────────────────────
//  "A reminder to me and everyone": the card hidden under the sand. [swap] the message with your own.
// ─────────────────────────────────────────────────────────────
export const reminder = {
  label: 'A reminder to me and everyone',
  eyebrow: 'A hidden note',                          // shown while the stone is still buried
  headline: 'Something is buried here.',
  sub: 'Brush the sand away to uncover it.',
  hint: 'Drag across the sand to wipe it away',
  skip: 'or reveal it for me',
  prog: 'uncovered',
  sign: '— Rohit',
  bury: 'bury it again',
  tapHint: 'tap for another',
  another: 'Show another reminder',
};

// The messages engraved on the stone. [swap] with your own: keep 2–4, one or two short lines each. Write them in normal case: the
// card sets them in capitals with CSS. `note` is an optional small caption under the signature (leave '' for none).
export const reminders = [
  { text: '[swap] first reminder', note: '' },
  { text: '[swap] second reminder', note: '' },
  { text: '[swap] third reminder', note: '' },
];

// ─────────────────────────────────────────────────────────────
//  Still screen (src/still.js): the framed photo shown BEFORE the intro video. Pressing the red button (or the photo)
//  opens the photo out into the full-screen video. `poster` must be the video's first frame (public/intro-poster.*),
//  so the hand-off is seamless. Keep `meta` to 4–5 rows. No camera specs: the caption stays honest.
// ─────────────────────────────────────────────────────────────
export const stillScreen = {
  poster: '/intro-poster.jpg',
  posterWebp: '/intro-poster.webp',                 // the same frame, smaller; used where supported
  posterSize: [1280, 720],
  posterAlt: '[swap] A quiet beach in Goa at first light, the opening frame of the intro video',
  video: matchMedia('(max-width:759px)').matches ? '/intro-m.mp4' : '/intro.mp4',   // phones: the 720p copy, a third of the weight
  name: 'Rohit',
  role: 'Product Designer',
  line: 'Out of office, back soon.',               // [swap] tagline
  meta: [                                          // photo-metadata style bio, 4 to 5 rows max
    ['Subject', 'Rohit'],
    ['Role', 'Product Designer'],
    ['Focus', '[swap] business-first problem solving'],
    ['Location', '[swap] City, India'],
    ['Status', '[swap] Out of office, open to work from Month Year'],
  ],
  caption: '[swap] Goa, Month Year',                // honest caption; no fake camera specs
  ui: {                                            // the screen's own labels
    play: 'Press to play',
    playAria: 'Play intro video',
    skip: 'Skip intro',
    cont: 'Continue',
    soundOff: 'Video sound off',
    soundOn: 'Video sound on',
    failed: 'The video could not play here.',
  },
};

// ─────────────────────────────────────────────────────────────
//  Intro concept B, the TV screen (src/intro-tv.js): a rounded screen on a navy page showing the intro video's first frame,
//  smeared and washed light (public/intro-tv.webp, made from the same frame), with a greeting, a short line about me and Enter.
//  Which intro runs: `introStyle` below ('train', 'tv' or 'camera'). Add ?intro=<name> to the URL to compare them.
//  The live one is the train window (src/windowEnter.js); it takes its words and clip from `introTv` below.
// ─────────────────────────────────────────────────────────────
export const introStyle = 'train';
export const introTv = {
  poster: stillScreen.poster,
  posterWebp: stillScreen.posterWebp,
  posterSize: stillScreen.posterSize,
  posterAlt: stillScreen.posterAlt,
  video: stillScreen.video,
  hello: 'Hi,',
  title: 'I am Rohit',
  body: 'Product designer, 3.5 years in the game.\nI start with the business, diagnose the real problem, then design and build the answer.',   // \n = line break
  ui: { ...stillScreen.ui, scroll: 'Scroll' },      // the cue under the screen: scrolling lifts the screen away
  caption: 'Goa, India · first light',              // handwritten under the clip on portrait screens (the polaroid frame)
};

content.reminder = reminder; // so modules can read it from `content`
content.reminders = reminders;

// Details inside the contact booklet. [swap] with your real ones. Email and links come from `contact` above.
content.contact.card = {
  status: 'Open to work',
  statusNote: content.wanted.note,
  phone: '[swap] +91 00000 00000',
  location: '[swap] City, India',
  timezone: 'IST · UTC+5:30',
  reply: '[swap] Within 24 hours',
  mode: '[swap] Remote · Hybrid',
  roles: 'Full-time · Freelance',
};


// ─────────────────────────────────────────────────────────────
//  Projection board (src/board.js): a retro LED trading-floor board for PROJECTED impact. Nothing here is a measured result.
//  Edit the values below; every one is a placeholder range until you replace it ([swap]).
//  Item fields: symbol (up to ~5 letters), name, metric (what moves), projected (always a range or a labelled estimate),
//  direction ('up' | 'down'), confidence ('low' | 'medium' | 'high'), basis (one line: where the estimate comes from), href (the case study),
//  optional  good: true | false  (is this direction a good outcome? default: up = good; set good:true on a "down" drop-off metric),
//  optional  measured: true  (real results: switches the item to the solid style and a MEAS tag),
//  optional  tag: 'EST'  (instead of the default PROJ tag).
//  Crawl items must say "Projected" or "Est." (the board adds "Est." if you forget).
// ─────────────────────────────────────────────────────────────
export const board = {
  title: 'PROJECTED IMPACT',
  disclaimer: 'All figures are projections unless tagged MEAS.',
  featured: [
    { symbol: 'RNWL', name: 'Renewal Check', metric: '14-day switch rate', projected: 'NOT TESTED', direction: 'up', confidence: 'low', tag: 'TBD',
      basis: 'Not user-tested yet, so no projection. The provisional metric is the share of users who act on a switch suggestion within 14 days.', href: '#case-renewal-check' },
    { symbol: 'BMPR', name: 'BumpRegain', metric: 'week-4 retention', projected: '+00 to 00%', direction: 'up', confidence: 'medium',
      basis: '[swap] Estimated from diary-study completion and concept-test feedback.', href: '#case-bumpregain' },
    { symbol: 'KATH', name: 'Forgotten Architecture of India', metric: 'time in viewer', projected: '+0 to 0 MIN', direction: 'up', confidence: 'low',
      basis: '[swap] Estimated from comparable 3D explainers; the viewer has not launched.', href: '#case-forgotten-architecture' },
  ],
  groups: [
    { label: 'Product projections', rows: [
      { symbol: 'RNWL', name: 'Renewal Check', metric: 'can say what carries over', projected: 'TO TEST', direction: 'up', confidence: 'low', tag: 'PLAN',
        basis: 'Planned: a prototype test with five people from the interview pool, against the current renewal screen.', href: '#case-renewal-check' },
      { symbol: 'BMPR', name: 'BumpRegain', metric: 'confidence rating', projected: '+0.0 to 0.0 PTS', direction: 'up', confidence: 'low',
        basis: '[swap] Estimated from concept-test ratings, small sample.', href: '#case-bumpregain' },
      { symbol: 'KATH', name: 'Forgotten Architecture of India', metric: 'awareness reach', projected: '+00 to 00%', direction: 'up', confidence: 'low',
        basis: '[swap] Estimated from similar awareness projects.', href: '#case-forgotten-architecture' },
      { symbol: 'HIRE', name: 'HireAide', metric: 'AI accept / override rate', projected: 'PRE-LAUNCH', direction: 'up', confidence: 'low', tag: 'PLAN',
        basis: 'Pre-launch, so no data yet. The primary metric is how often interviewers accept or override the AI, a trust signal that needs no baseline.', href: '#case-hireaide' },
      { symbol: 'LILA', name: 'Lillia', metric: 'Google Play downloads', projected: '10K+', direction: 'up', confidence: 'high', measured: true,
        basis: 'Live on Google Play: 10,000+ downloads and a 4.6 / 5 rating from 180 reviews. Behaviour change is not measured yet.', href: '#case-lillia' },
    ] },
    { label: 'Research signals', rows: [
      { symbol: 'ASK1', name: 'Renewal Check', metric: 'asked for one answer', projected: '3 OF 6', direction: 'up', confidence: 'low', measured: true,
        basis: 'Six interviews: 3 of 6 asked for one recommendation instead of a menu of options.', href: '#case-renewal-check' },
      { symbol: 'ROUT', name: 'BumpRegain', metric: 'routines completed', projected: '+0 to 0 /WK', direction: 'up', confidence: 'low',
        basis: '[swap] Estimated from the two-week diary study.', href: '#case-bumpregain' },
      { symbol: 'CLUB', name: 'Berlin Club Hangout', metric: 'friends per room', projected: '+0 to 0', direction: 'up', confidence: 'low',
        basis: '[swap] Estimated from early prototype sessions.', href: '#case-berlin-club' },
      { symbol: 'NXT2', name: '[swap] Your next experiment', metric: '[swap] metric', projected: '+00 to 00%', direction: 'up', confidence: 'low',
        basis: '[swap] Say how you estimated this.', href: '#case-next' },
    ] },
  ],
  crawl: [
    { code: 'TBD', text: 'Est. impact for Renewal Check: none yet. Not user-tested; the 14-day switch rate is the metric to watch', href: '#case-renewal-check' },
    { code: 'EST', text: 'Est. gentler week-4 retention for BumpRegain, based on diary-study feedback', href: '#case-bumpregain' },
    { code: 'PROJ', text: 'Projected longer time in the Kath-Kuni viewer, from comparable 3D explainers', href: '#case-forgotten-architecture' },
    { code: 'MEAS', text: 'Lillia: 10,000+ downloads and a 4.6 / 5 rating on Google Play; behaviour change still to measure', href: '#case-lillia' },
    { code: 'PLAN', text: 'Est. impact for HireAide: none yet. Pre-launch; AI accept and override rate is the metric to watch', href: '#case-hireaide' },
    { code: 'PROJ', text: 'Projected impact only: every figure here is an estimate until it carries the MEAS tag', href: '#case-renewal-check' },
  ],
};

// Music player (musicPlayer.js). `gen` = a station generated live in music.js (no file). To use a real track instead, give it a `src`
// (put the file in public/, e.g. src: '/music/shore.mp3') and drop `gen`. Only use music you have the rights to.
export const music = {
  tracks: [
    { title: 'Sunrise Tide', mood: 'slow ambient', gen: 'sunrise' },
    { title: 'Midday Drift', mood: 'lo-fi chill', gen: 'midday' },
    { title: 'Golden Hour', mood: 'warm marimba', gen: 'golden' },
  ],
};
