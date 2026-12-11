// "Beach status": a small glass chip on the sand pages, in the spirit of a "2 people joined / 89 online" presence card.
//   row 1  how many people are on the beach = how many tabs of this site are open right now (real, from api/presence.js)
//   row 2  live temperature, sky and UV index for Goa
//   row 3  humidity and the next sunrise / sunset
// The count is only shown when the counter really answered: if it is not set up, offline or failing, row 1 just says
// "Welcome to the beach". There is no estimate and no made-up number. Each tab sends a heartbeat every 25 s with a random id
// kept in that tab's sessionStorage (no cookie, no personal data); a tab silent for 60 s stops counting.
// Weather comes from Open-Meteo (free, no key, fixed coordinates, so nothing about the visitor is sent). A reading is cached 20 min.

const LAT = 15.4989, LON = 73.8278, TZ = 'Asia/Kolkata', TTL = 20 * 60 * 1000, KEY = 'beachStatus.v1', ID_KEY = 'beachStatus.id', BEAT = 25 * 1000, SLOW = 5 * 60 * 1000;

function goaNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { hh: +parts.hour, mm: +parts.minute };
}

const SKY = (c, day) => {
  if (c === 0) return day ? 'Clear' : 'Clear night';
  if (c === 1) return day ? 'Mostly clear' : 'Mostly clear';
  if (c === 2) return 'Partly cloudy';
  if (c === 3) return 'Overcast';
  if (c === 45 || c === 48) return 'Foggy';
  if (c >= 51 && c <= 57) return 'Drizzle';
  if (c >= 61 && c <= 67) return 'Rain';
  if (c >= 80 && c <= 82) return 'Showers';
  if (c >= 95) return 'Thunderstorm';
  return 'Cloudy';
};
const UV = (u) => (u < 3 ? 'low' : u < 6 ? 'moderate' : u < 8 ? 'high' : u < 11 ? 'very high' : 'extreme');
const clock = (iso) => { const [h, m] = iso.slice(11, 16).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

async function loadWeather() {
  try { const c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.t < TTL) return c.d; } catch { /* no storage */ }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,relative_humidity_2m,uv_index,weather_code,is_day&daily=sunrise,sunset&forecast_days=2&timezone=${encodeURIComponent(TZ)}`;
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status);
    const j = await r.json(), c = j.current, d = j.daily;
    const data = { temp: Math.round(c.temperature_2m), rh: Math.round(c.relative_humidity_2m), uv: Math.round(c.uv_index * 10) / 10, code: c.weather_code, day: !!c.is_day, now: c.time, rise: d.sunrise, set: d.sunset };
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: data })); } catch { /* no storage */ }
    return data;
  } finally { clearTimeout(to); }
}

function myId() {
  let id = null; try { id = sessionStorage.getItem(ID_KEY); } catch { /* no storage */ }
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join(''); try { sessionStorage.setItem(ID_KEY, id); } catch { /* no storage */ } }
  return id;
}
async function beat(id) {                                            // -> the number of people, or null if the counter did not really answer
  const r = await fetch('/api/presence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }), cache: 'no-store' });
  if (r.status === 404 || r.status === 503) throw Object.assign(new Error('no counter'), { gone: true });   // not deployed / not set up: stop asking so often
  if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null;                              // (the dev server can answer /api with the page itself)
  const n = (await r.json()).count; return Number.isFinite(n) && n >= 1 ? Math.round(n) : null;
}

export function createBeachStatus() {
  const el = document.createElement('aside');
  el.className = 'bs'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'off');   // (the count changes often: no announcements)
  el.title = 'People on the beach = tabs of this site open right now. Weather: Open-Meteo.';
  el.innerHTML = '<i class="bs-dot" aria-hidden="true"></i><b class="bs-t"></b><span class="bs-a"></span><span class="bs-b"></span>';
  document.body.appendChild(el);
  const t = el.querySelector('.bs-t'), a = el.querySelector('.bs-a'), b = el.querySelector('.bs-b');
  let w = null, people = null;

  function paint() {
    const n = goaNow(), label = people === null ? 'Welcome to the beach' : people === 1 ? 'Just you on the beach' : `${people} people on the beach`;
    if (t.textContent !== label) t.textContent = label;
    el.dataset.tone = people === null ? 'idle' : 'live';
    if (!w) { a.textContent = `Goa · ${String(n.hh).padStart(2, '0')}:${String(n.mm).padStart(2, '0')} local`; b.textContent = ''; return; }
    a.textContent = `${w.temp}°C · ${SKY(w.code, w.day)} · UV ${w.uv} ${UV(w.uv)}`;
    const nowIso = w.now, next = nowIso < w.rise[0] ? ['sunrise', w.rise[0]] : nowIso < w.set[0] ? ['sunset', w.set[0]] : ['sunrise', w.rise[1]];
    b.textContent = `${w.rh}% humidity · ${next[0]} ${clock(next[1])}`;
  }

  paint();
  loadWeather().then((d) => { w = d; paint(); }).catch(() => { /* keep the plain chip */ });
  setInterval(paint, 60 * 1000);

  // presence: a heartbeat while this tab is in view; backs off if the counter is not there, and says goodbye when the tab closes
  const id = myId(); let fails = 0, timer = 0, off = false;
  async function pulse() {
    clearTimeout(timer); if (off) return;
    try { const n = await beat(id); if (n === null) throw new Error('no count'); people = n; fails = 0; }
    catch (e) { fails = e && e.gone ? 3 : fails + 1; if (fails >= 2) people = null; }
    paint(); timer = setTimeout(pulse, fails >= 3 ? SLOW : BEAT);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { off = true; clearTimeout(timer); } else { off = false; pulse(); } });
  addEventListener('pagehide', () => { try { navigator.sendBeacon('/api/presence', new Blob([JSON.stringify({ id, leave: true })], { type: 'application/json' })); } catch { /* ignore */ } });
  addEventListener('pageshow', (e) => { if (e.persisted) { off = false; pulse(); } });
  pulse();

  return {
    show(on, dark) { el.classList.toggle('show', !!on); el.dataset.theme = dark ? 'dark' : 'light'; },
  };
}
