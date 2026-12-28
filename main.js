{
/* Enquiries go to the same Formspree form as the old site. */
const FORM_ENDPOINT = 'https://formspree.io/f/xgaweker';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* ---------- scenes: where the wall stands and what it wears ---------- */
const blue = { bg: '#1414f0', low: '#2020ff', high: '#f4f6ff', hot: '#ff5a1f' };
const S = {
  system:    { ...blue, wide: [6, .1, 0, .84], tall: [.1, 3.95, 0, .25], rot: [-.32, -.5, .06] },
  website:   { ...blue, wide: [4.6, 0, 0, .86], tall: [0, 2.7, 0, .48], rot: [-.2, -.46, .02] },
  booking:   { ...blue, wide: [-4.6, 0, 0, .86], tall: [0, 2.7, 0, .48], rot: [-.24, .48, -.03] },
  payment:   { ...blue, wide: [4.6, 0, 0, .86], tall: [0, 2.7, 0, .48], rot: [-.2, -.5, .1] },
  dashboard: { ...blue, wide: [-4.6, 0, 0, .86], tall: [0, 2.7, 0, .48], rot: [-.34, .44, -.03] },
  app:       { ...blue, wide: [4.7, 0, 0, .9], tall: [0, 2.7, 0, .48], rot: [-.2, -.44, .05] },
  portrait:  { bg: '#07071f', low: '#10104a', high: '#f4f6ff', hot: '#ff5a1f', wide: [5.5, 0, 0, .95], tall: [0, 3, 0, .53], rot: [-.06, -.3, 0] },
  yes:       { bg: '#ff5a1f', low: '#ff6a30', high: '#ffffff', hot: '#1414f0', wide: [-5.4, 0, 0, .74], tall: [0, 3.5, 0, .39], rot: [-.24, .42, -.04] }
};
for (const k in S) for (const c of ['bg', 'low', 'high', 'hot']) S[k][c] = hex(S[k][c]);

const NIGHT = hex('#07071f');

/* ---------- language ---------- */
const LINES = { en: ['I build the', 'system your', 'business', 'runs on'], es: ['Construyo', 'el sistema', 'con el que', 'funciona', 'tu negocio'] };
let lang = 'en', letters = [];
const menuBtn = $('#menu'), menuOpen = () => menuBtn.getAttribute('aria-expanded') === 'true';
const menuLabel = () => { menuBtn.textContent = menuOpen() ? (lang === 'en' ? 'Close' : 'Cerrar') : (lang === 'en' ? 'Menu' : 'Menú'); };
const setMenu = on => {
  if (on === menuOpen()) return;
  menuBtn.setAttribute('aria-expanded', on); menuLabel();
  $('#bar').classList.toggle('open', on); document.documentElement.classList.toggle('menu', on);
  $$('main,footer.end').forEach(e => { e.inert = on; });
};
menuBtn.onclick = () => setMenu(!menuOpen());
$$('#nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
$('#bar .me').addEventListener('click', () => setMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen()) { setMenu(false); menuBtn.focus(); } });
matchMedia('(min-width:761px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
const setLang = l => {
  lang = l; document.documentElement.lang = l;
  $$('[data-es]').forEach(e => { e.dataset.en ??= e.textContent; e.textContent = e.dataset[l]; });
  const h = $('#h1'); h.setAttribute('aria-label', LINES[l].join(' ')); h.textContent = '';
  letters = LINES[l].map(t => {
    const ln = document.createElement('span'); ln.className = 'ln'; ln.setAttribute('aria-hidden', 'true');
    const row = [...t].map(c => { const i = document.createElement('i'); i.textContent = c === ' ' ? '\u00a0' : c; ln.append(i); return i; });
    h.append(ln); return row;
  });
  const b = $('#lang'); b.textContent = l === 'en' ? 'Español' : 'English'; b.lang = l === 'en' ? 'es' : 'en'; b.dataset.short = l === 'en' ? 'ES' : 'EN'; menuLabel();
  b.setAttribute('aria-label', l === 'en' ? 'Ver en español' : 'View in English');
  $('#out').textContent = '';
};
$('#lang').onclick = () => { const l = lang === 'en' ? 'es' : 'en'; setLang(l); try { localStorage.setItem('jm-lang', l); } catch {} };
let saved; try { saved = localStorage.getItem('jm-lang'); } catch {}
setLang(saved === 'es' ? 'es' : 'en');

/* ---------- form ---------- */
$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), es = lang === 'es', out = $('#out'); out.textContent = '';
  const say = t => { const p = document.createElement('p'); p.textContent = t; out.append(p); };
  if (d.website) return;                       // hidden box: only bots fill it in
  delete d.website;
  if (FORM_ENDPOINT) {
    const b = e.target.querySelector('.btn'); b.disabled = true;
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) });
      if (!r.ok) throw 0; e.target.reset(); return say(es ? 'Enviado. Te responderé por correo.' : 'Sent. I\'ll reply by email.');
    } catch { return say(es ? 'No se ha enviado. Escribe a hello@jackiemcnally.com.' : 'That didn\'t send. Email hello@jackiemcnally.com instead.'); }
    finally { b.disabled = false; }
  }
  const body = `${d.idea}\n\n${d.name}\n${d.email}`;
  say(es ? 'Tu mensaje está listo para enviar.' : 'Your message is ready to send.');
  const a = document.createElement('a'); a.href = `mailto:hello@jackiemcnally.com?subject=${encodeURIComponent((es ? 'Proyecto de ' : 'Project from ') + d.name)}&body=${encodeURIComponent(body)}`;
  a.textContent = es ? 'Abrir en el correo' : 'Open it in your email'; out.append(a);
  const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = es ? 'Copiar mensaje' : 'Copy message';
  c.onclick = () => navigator.clipboard.writeText(body).then(() => c.textContent = es ? 'Copiado' : 'Copied', () => c.textContent = es ? 'No se pudo copiar' : 'Couldn\'t copy');
  out.append(c);
});

/* ---------- the booking ---------- */
let ground = S.system.bg;
const steps = $$('#run li'), CUE = [.04, .31, .55, .78, .965];
let pulse = still ? 1.2 : -.1, running = false;
$('#send').onclick = () => { pulse = still ? 1.2 : -.08; running = !still; if (innerWidth < 901) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };

/* ---------- frame ---------- */
const scenes = $$('[data-scene]').map(el => ({ el, ...S[el.dataset.scene], name: el.dataset.scene }));
const solids = $$('.solid'), shots = $$('.rig'), bar = $('#bar'), cv = $('#wall');
let shownY = scrollY, wall = null, ptr = [9, 9], ptrTo = [9, 9], born = 0, last = 0, pos = 0, vel = 0, lastY = scrollY, slow = 0, warp = 0;
addEventListener('pointermove', e => { ptrTo = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; if (ptr[0] > 5) ptr = [...ptrTo]; }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => ptrTo = [9, 9]);

function frame(now) {
  requestAnimationFrame(frame);
  if (!born) born = last = now;
  const raw = (now - last) / 1000, dt = Math.min(raw, .1); last = now;
  const t = (now - born) / 1000, vh = innerHeight, tall = innerWidth < 901;

  // which picture: move on as the next section's top climbs the screen
  let to = 0;
  for (let i = 1; i < scenes.length; i++) to += ease(clamp((vh * (scenes[i].name === 'portrait' ? 1.3 : .92) - scenes[i].el.getBoundingClientRect().top) / (vh * .76)));
  if (Math.abs(to - pos) > 1.5 || still) pos = still ? Math.round(to) : to; else pos += (to - pos) * (1 - Math.exp(-dt * 9));
  const i = Math.min(scenes.length - 2, Math.floor(pos)), m = clamp(pos - i), A = scenes[i], B = scenes[i + 1];

  const y = scrollY; vel += (clamp(Math.abs(y - lastY) / vh * 5) - vel) * (1 - Math.exp(-dt * 6)); lastY = y;
  for (const k of [0, 1]) ptr[k] += (ptrTo[k] - ptr[k]) * (1 - Math.exp(-dt * 10));

  // header steps aside on the way down, returns on the way up, and matches what is under it
  if (Math.abs(y - shownY) > 8) { bar.classList.toggle('away', y > shownY && y > 80); shownY = y; }
  const under = document.elementsFromPoint(innerWidth / 2, 34).find(e => !bar.contains(e) && e !== bar);
  bar.classList.toggle('ink', !!under?.closest('#said,[data-ink]'));
  const panel = under?.closest('.case,.band,#said');
  bar.style.background = y < 40 ? '' : panel ? getComputedStyle(panel).backgroundColor : `rgb(${ground.map(v => v * 255 | 0)})`;

  shots.forEach(s => { const r = s.parentNode.getBoundingClientRect(); s.style.setProperty('--t', still ? 0 : ease(clamp((r.top + r.height * .5 - vh * .52) / (vh * .75))).toFixed(3)); });

  // the headline's letters widen near the pointer and as the wall locks in
  if (!still && pos < .9 && innerWidth > 900) {
    warp += ((ptrTo[0] < 5 ? 1 : 0) - warp) * (1 - Math.exp(-dt * 5));
    letters.forEach((row, n) => {
      const r = row[0].parentNode.getBoundingClientRect(), px = (ptr[0] + 1) / 2 * innerWidth, py = (1 - ptr[1]) / 2 * vh;
      const near = Math.exp(-(((py - r.top - r.height / 2) / (r.height * 1.3)) ** 2)) * warp;
      const g = row.map((_, j) => {
        const x = r.left + (j + .5) * r.width * .62 / 11 * 1.6;
        return Math.exp(-(((px - x) / 95) ** 2)) * near + Math.exp(-(((t * 13 - 3 - j - n * 2) / 2.2) ** 2)) * .9;
      });
      const avg = g.reduce((a, b) => a + b, 0) / g.length;
      row.forEach((e, j) => { const w = clamp(112 + (g[j] - avg) * 62, 60, 150).toFixed(1); if (e._w !== w) { e._w = w; e.style.fontStretch = w + '%'; } });
    });
  }

  if (!running && !still && pulse < 0 && t > 2.6) running = true;
  if (running) { pulse += dt * .3; if (pulse > 1.2) running = false; }
  steps.forEach((s, k) => s.classList.toggle('on', pulse > CUE[k]));

  if (!wall) { ground = scenes[Math.round(pos)].bg; document.body.style.background = `rgb(${ground.map(v => v * 255 | 0)})`; }   // no WebGL: keep the colours
  const hidden = solids.some(s => { const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });
  if (!wall || hidden || document.hidden) return;
  if (raw > .034 && t > 3) { if (++slow > 40) { wall.softer(); slow = 0; } } else if (slow) slow -= .5;

  const e = ease(m), pa = tall ? A.tall : A.wide, pb = tall ? B.tall : B.wide, L = (a, b) => a.map((v, k) => mix(v, b[k], e));
  const p = L(pa, pb), rot = L(A.rot, B.rot), fit = tall ? 1 : clamp(innerWidth / innerHeight / 1.6, .62, 1.15);
  const calm = still ? 0 : 1, px = clamp(ptr[0], -1, 1) * (ptrTo[0] < 5 ? 1 : 0), py = clamp(ptr[1], -1, 1) * (ptrTo[0] < 5 ? 1 : 0);
  rot[0] += (Math.sin(t * .35) * .03 - py * .07) * calm; rot[1] += (Math.sin(t * .27) * .05 + px * .1) * calm;
  if (tall) { const k = clamp(innerWidth / innerHeight / .46, .8, 1.5); p[3] *= k; rot[1] *= .6; }
  const chaos = 0, lights = 1;   // open straight on the settled blue scene: no grey flying-cube intro
  const q = ease(clamp((m - .38) / .24)), C = (a, b) => a.map((v, k) => mix(v, b[k], q));   // colours cut quickly so they never go muddy
  const bg = ground = still ? C(A.bg, B.bg) : NIGHT.map((v, k) => mix(v, C(A.bg, B.bg)[k], lights));   // lights come on as it locks together
  if (!cv.classList.contains('ready')) requestAnimationFrame(() => cv.classList.add('ready'));
  wall.draw({ a: Wall.names.indexOf(pic(A)), b: Wall.names.indexOf(pic(B)), mix: m, rot, off: [p[0] * fit, p[1], p[2]], scale: p[3] * Math.min(1, fit * 1.04), bg, low: C(A.low, B.low), high: C(A.high, B.high), hot: C(A.hot, B.hot), ptr, chaos: chaos * 1.02, pulse, vel: vel * calm, time: still ? 0 : t, calm });
}
const pic = s => s.name === 'yes' && lang === 'es' ? 'si' : s.name;

(document.fonts?.load('900 40px Anybody') ?? Promise.resolve()).catch(() => {}).then(() => {
  try { wall = Wall.start(cv); } catch (err) { console.error(err); }
  if (!wall) cv.remove();
  requestAnimationFrame(frame);
});
}
