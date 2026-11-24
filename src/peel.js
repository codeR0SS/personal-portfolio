// Page-peel for the About-me note. A fold line sweeps diagonally across the sheet (from the bottom-right
// corner toward the top-left). The part of the sheet beyond the line is mirrored across it and shown as the
// shaded back of the paper; the rest stays flat. peel 1 = nothing showing, peel 0 = flat page.
//   arrival  → animate 1 → 0 (the page lays itself down)      leaving → animate 0 → 1 (the page peels away)

const ALPHA = (35 * Math.PI) / 180;                       // direction the fold travels (points to the bottom-right)
const N = [Math.cos(ALPHA), Math.sin(ALPHA)];
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function createPeel(note) {
  const page = note.querySelector('#plPage'), flap = note.querySelector('#plFlap');
  const fs = flap.querySelector('.fs'), cast = page.querySelector('.pl-cast');
  let W = 0, H = 0, smax = 0, cur = 1, raf = 0;
  const EDGE = 16; // the torn border bleeds a few px outside the box; keep it, but nothing more

  const measure = () => { W = note.offsetWidth; H = note.offsetHeight; smax = ((W + 2 * EDGE) / 2) * Math.abs(N[0]) + ((H + 2 * EDGE) / 2) * Math.abs(N[1]); render(cur); };
  new ResizeObserver(measure).observe(note);

  // keep the part of a convex polygon where sgn * ((x - centre)·N - s) <= 0
  function clip(poly, sgn, s) {
    const cx = W / 2, cy = H / 2, out = [];
    const f = (p) => sgn * ((p[0] - cx) * N[0] + (p[1] - cy) * N[1] - s);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const css = (poly) => (poly.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + poly.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',') + ')');

  function render(p) {
    cur = p; if (!W) return;
    const s = smax * (1 - 2 * p); // fold position along N, measured from the sheet's centre (smax: flat, -smax: gone)
    note.style.visibility = p >= 0.999 ? 'hidden' : 'visible';
    const rect = [[-EDGE, -EDGE], [W + EDGE, -EDGE], [W + EDGE, H + EDGE], [-EDGE, H + EDGE]];
    page.style.clipPath = css(clip(rect, 1, s));       // flat part of the paper
    flap.style.clipPath = css(clip(rect, -1, s));      // part that is folded over (in its own, unfolded, coordinates)
    // mirror it across the fold line: x' = x - 2((x - c)·N - s) N
    const a = 1 - 2 * N[0] * N[0], b = -2 * N[0] * N[1], d = 1 - 2 * N[1] * N[1];
    const k = 2 * ((W / 2) * N[0] + (H / 2) * N[1] + s);
    flap.style.transform = `matrix(${a},${b},${b},${d},${k * N[0]},${k * N[1]})`;
    flap.style.opacity = (1 - smooth((p - 0.5) / 0.42)).toFixed(3); // the peeled-off part thins out as it swings away
    const px = W / 2 + N[0] * s, py = H / 2 + N[1] * s; // a point on the fold line
    const place = (el) => { el.style.left = px + 'px'; el.style.top = py + 'px'; el.style.transform = `rotate(${ALPHA}rad)`; };
    place(fs); place(cast);
  }

  const api = {
    set: (p) => { cancelAnimationFrame(raf); render(p); },
    animate(from, to, ms) {
      cancelAnimationFrame(raf);
      return new Promise((res) => {
        if (ms <= 20) { render(to); return res(); }
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          render(from + (to - from) * ease(t));
          if (t < 1) raf = requestAnimationFrame(step); else res();
        };
        raf = requestAnimationFrame(step);
      });
    },
    value: () => cur,
  };
  return api;
}
