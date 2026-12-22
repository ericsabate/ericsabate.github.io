{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const ES = document.documentElement.lang === 'es', L = (en, es) => ES ? es : en;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the three reports follow the pointer a little ---------- */
  const st = $('.stack');
  if (st && !calm && matchMedia('(hover:hover)').matches) $('#top').addEventListener('pointermove', e => { st.style.setProperty('--ry', (e.clientX / innerWidth - .5) * 5 + 'deg'); st.style.setProperty('--rx', (.5 - e.clientY / innerHeight) * 4 + 'deg') });

  /* ---------- header follows the section underneath ---------- */
  const head = $('header');
  const tone = () => { let t = 'day'; for (const s of $$('[data-tone]')) if (s.getBoundingClientRect().top < 40) t = s.dataset.tone; head.dataset.on = t; head.classList.toggle('stuck', scrollY > 30) };
  addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone); tone();

  /* ---------- demo clips play only while they are on screen ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !v.dataset.off) { v.preload = 'auto'; v.play().catch(() => {}) } else v.pause() }), { threshold: .5 });
  for (const v of $$('video')) {
    const b = v.closest('.frame').querySelector('.pp'), say = () => { b.classList.toggle('off', v.paused); b.setAttribute('aria-label', v.paused ? L('Play clip', 'Reproducir') : L('Pause clip', 'Pausar')) };
    if (calm) v.dataset.off = 1;
    v.addEventListener('play', say); v.addEventListener('pause', say); b.hidden = false; say();
    b.onclick = () => { if (v.paused) { delete v.dataset.off; v.play() } else { v.dataset.off = 1; v.pause() } };
    io.observe(v);
  }

  if ($('#doors')) {
  /* ---------- the decision: numbers exported from the Logistics Tower app ----------
     [extra doors, peak load, trucks queuing, waiting cost €, extra shift cost €, longest wait h] */
  const ROWS = [[0, 2.154, 31.586, 7390, 0, 4.512], [1, 1.885, 25.586, 5419, 434, 3.198], [2, 1.675, 19.586, 3640, 868, 2.176], [3, 1.508, 13.586, 2012, 1302, 1.359], [4, 1.371, 9.215, 1024, 1736, .838], [5, 1.256, 6.715, 663, 2170, .56], [6, 1.16, 4.215, 345, 2604, .324], [7, 1.077, 1.715, 109, 3038, .122], [8, 1.005, .019, 0, 3472, 0], [9, .942, 0, 0, 3906, 0], [10, .887, 0, 0, 4340, 0], [11, .838, 0, 0, 4774, 0], [12, .794, 0, 0, 5208, 0]];
  const HOURS = [['23', 10.502], ['00', 10.519], ['01', 10.556], ['02', 14.423], ['03', 14.609], ['04', 14.957], ['05', 6.527]], CREW = 7, MAX = 20;
  const eur = n => ES ? Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €' : '€' + Math.round(n).toLocaleString('en-GB');
  const hm = h => { const m = Math.round(h * 6) * 10; return m < 5 ? L('none', 'nada') : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') };
  const inp = $('#doors'), bars = $('#bars');
  bars.insertAdjacentHTML('afterbegin', HOURS.map(([h]) => `<div class="b"><i class="o"></i><i class="u"></i><span>${h}</span></div>`).join(''));
  const shown = {};
  function count(id, to, fmt) {
    const el = $(id), from = shown[id] ?? to, t0 = performance.now(); shown[id] = to;
    if (calm || from === to) { el.textContent = fmt(to); return }
    const step = t => { if (shown[id] !== to) return; const k = Math.min(1, (t - t0) / 380), e = 1 - (1 - k) ** 3; el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step) }; requestAnimationFrame(step);
  }
  function verdict(d, q, w) {
    const n = Math.round(q), load = Math.round(ROWS[d][1] * 100);
    if (d === 0) return ['bad', L('Nobody acts.', 'Nadie actúa.'), L('Trucks queue all night and the last ones wait four and a half hours.', 'Los camiones hacen cola toda la noche y los últimos esperan cuatro horas y media.')];
    if (d < 4) return ['bad', L('Not enough.', 'No basta.'), L(`Up to ${n} trucks still queue, for as long as ${w}.`, `Hasta ${n} camiones siguen en cola, con esperas de ${w}.`)];
    if (d === 4) return ['mid', L('The cheapest night.', 'La noche más barata.'), L('But 9 trucks still queue, for up to 50 minutes. Is that saving worth it?', 'Pero 9 camiones siguen en cola, hasta 50 minutos. ¿Compensa ese ahorro?')];
    if (d < 8) return ['mid', L('Close.', 'Cerca.'), L(`Fewer trucks wait, but the doors still run at ${load}% in the worst hour.`, `Esperan menos camiones, pero los muelles siguen al ${load}% en la peor hora.`)];
    if (d === 8) return ['mid', L('Almost there.', 'Casi.'), L('The queue is gone, but the worst hour has no margin at all.', 'Ya no hay cola, pero en la peor hora no queda ningún margen.')];
    if (d === 9) return ['good', L('This is what the app suggests.', 'Esto es lo que propone la app.'), L('The fewest doors that clear the queue and keep the load under 100%.', 'El mínimo de muelles que elimina la cola y deja la carga por debajo del 100%.')];
    return ['good', L('Safe, but you pay for it.', 'Seguro, pero lo pagas.'), L(`No queue either, and ${eur((d - 9) * 434)} more than nine doors.`, `Tampoco hay cola, y cuesta ${eur((d - 9) * 434)} más que nueve muelles.`)];
  }
  function show() {
    const d = +inp.value, [, pk, q, wait, shift, lw] = ROWS[d], cap = CREW + d, net = ROWS[0][3] - wait - shift;
    $('#dn').textContent = '+' + d; inp.style.setProperty('--p', d / 12 * 100 + '%');
    inp.setAttribute('aria-valuetext', L(`${d} extra doors, peak load ${Math.round(pk * 100)}%`, `${d} muelles extra, carga máxima ${Math.round(pk * 100)}%`));
    [...bars.querySelectorAll('.b')].forEach((b, i) => { const v = HOURS[i][1], ok = Math.min(v, cap); b.querySelector('.u').style.height = ok / MAX * 100 + '%'; b.querySelector('.o').style.height = Math.max(0, v - cap) / MAX * 100 + '%' });
    $('#cap').style.bottom = cap / MAX * 100 + '%'; $('#cap span').textContent = cap + L(' doors crewed', ' muelles con equipo');
    count('#k1', pk * 100, x => Math.round(x) + '%'); count('#k2', q, x => String(Math.round(x))); $('#k3').textContent = hm(lw);
    count('#k4', net, x => eur(x)); $('#k1').className = pk > 1 ? 'bad' : 'good'; $('#k2').className = q >= .5 ? 'bad' : 'good';
    const [c, a, b] = verdict(d, q, hm(lw)); $('#ver').className = c; $('#ver b').textContent = a; $('#ver span').textContent = b;
    $('#pick').disabled = d === 9;
  }
  inp.addEventListener('input', show);
  $('#pick').onclick = () => { let d = +inp.value; if (calm) { inp.value = 9; show(); return } const s = Math.sign(9 - d); const go = () => { if (d === 9) return; d += s; inp.value = d; show(); setTimeout(go, 70) }; go() };
  show();
  }

  /* ---------- drag to compare two pictures ---------- */
  for (const c of $$('.cmp')) c.querySelector('input').addEventListener('input', e => c.style.setProperty('--x', e.target.value + '%'));

  /* ---------- filter the projects ---------- */
  const pickType = f => { let n = 0; for (const b of $$('#filters button')) b.setAttribute('aria-pressed', b.dataset.f === f); for (const c of $$('.card')) if (!(c.hidden = f !== 'all' && c.dataset.type !== f)) n++; $('.cards').classList.toggle('few', n === 2 || n === 4) };
  for (const b of $$('[data-f]')) b.addEventListener('click', () => pickType(b.dataset.f));

  /* ---------- click through a report: pictures and the buttons that work in each one ---------- */
  const tours = $$('.tour');
  if (tours.length) fetch('/assets/tours.json').then(r => r.json()).then(all => {
    for (const box of tours) {
      const img = box.querySelector('img'), src = f => '/img/' + f; let set, first = true;
      const go = state => {
        const s = set[state]; if (!s) return; const next = new Image(); next.src = src(s.img);
        const paint = () => { img.src = next.src; for (const b of box.querySelectorAll('button')) b.remove();
          for (const [to, x, y, w, h] of s.to) if (set[to]) { const b = document.createElement('button'); b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; b.setAttribute('aria-label', L('Go to ', 'Ir a ') + set[to].name); b.onclick = () => { box.classList.remove('new'); go(to) }; box.append(b) }
          if (first) { first = false; if (!calm) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { box.classList.add('new'); o.disconnect(); for (const v of Object.values(set)) new Image().src = src(v.img) } }, { threshold: .4 }).observe(box) } };
        next.complete ? paint() : next.onload = paint;
      };
      const load = slug => { set = all[ES && all[slug + '-es'] ? slug + '-es' : slug]; go(Object.keys(set)[0]) };
      load(box.dataset.t);
      for (const b of $$('.pick button')) b.addEventListener('click', () => { for (const x of $$('.pick button')) x.setAttribute('aria-pressed', x === b); for (const p of $$('[data-for]')) p.hidden = p.dataset.for !== b.dataset.t; load(b.dataset.t) });
    }
  });
}
