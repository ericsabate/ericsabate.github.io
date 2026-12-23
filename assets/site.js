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

  /* ---------- what people do, without cookies. It does nothing while config.json has no analytics id ---------- */
  const seen = new Set(), track = (name, data) => { const k = name + JSON.stringify(data || ''); if (seen.has(k)) return; seen.add(k); try { window.umami && umami.track(name, data) } catch { } };
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return; const h = a.getAttribute('href') || '';
    if (a.dataset.buy) track(a.dataset.open ? 'checkout' : 'wants to buy', { item: a.dataset.buy });
    else if (h.includes('/downloads/')) track('download', { file: h.split('/').pop() });
    else if (a.dataset.share) track('share', { to: a.dataset.share, page: location.pathname });
    else if (h.includes('linkedin.com')) track('linkedin', { page: location.pathname }); else if (h.includes('/issues/new')) track('idea', { page: location.pathname });
  });
  const steps = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { track('saw ' + e.target.id); steps.unobserve(e.target) } }), { rootMargin: '-45% 0px -45% 0px' });
  for (const s of $$('main section[id]')) steps.observe(s);

  /* ---------- sign up without leaving the page. If Kit asks for anything else, its own page opens ---------- */
  const mail = $('.signup'), tell = m => { const p = document.createElement('p'); p.className = 'done'; p.setAttribute('role', 'status'); p.textContent = m; mail.replaceChildren(p); p.tabIndex = -1; p.focus({ preventScroll: true }) };
  if (mail) {
    if (new URLSearchParams(location.search).has('confirmed')) tell('You are on the list. / Ya estás en la lista.');
    mail.addEventListener('submit', async e => {
      e.preventDefault(); const b = mail.querySelector('button'); b.disabled = true;
      try { const r = await (await fetch(mail.action, { method: 'POST', body: new FormData(mail), headers: { Accept: 'application/json' } })).json(); if (r.status !== 'success') throw 0; track('signed up'); tell(L('Almost there: open the email I just sent you and confirm.', 'Ya casi está: abre el correo que te acabo de enviar y confirma.')) }
      catch { b.disabled = false; mail.submit() }
    });
  }

  /* ---------- drag to compare two pictures. The big one uncovers itself once ---------- */
  for (const c of $$('.cmp')) {
    const r = c.querySelector('input'), set = v => c.style.setProperty('--x', v + '%'); let mine = false;
    r.addEventListener('input', () => { mine = true; set(r.value); track('compare', { what: c.dataset.what || 'menu' }) }); r.addEventListener('pointerdown', () => { mine = true });
    if (!c.classList.contains('ba') || calm) continue;
    set(92); r.value = 92;
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now() + 500;
      const step = t => { if (mine) return; const k = Math.max(0, Math.min(1, (t - t0) / 1900)), z = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; set(r.value = 92 - 58 * z); if (k < 1) requestAnimationFrame(step) }; requestAnimationFrame(step) }, { threshold: .55 }).observe(c);
  }

  /* ---------- copy the address of the page ---------- */
  if (navigator.clipboard) for (const b of $$('button[data-share]')) { const say = b.textContent; b.hidden = false; b.onclick = () => navigator.clipboard.writeText(document.querySelector('link[rel=canonical]').href).then(() => { track('share', { to: 'copy', page: location.pathname }); b.textContent = L('Copied', 'Copiado'); setTimeout(() => b.textContent = say, 1800) }) }

  /* ---------- filter the projects ---------- */
  const pickType = f => { let n = 0; for (const b of $$('#filters button')) b.setAttribute('aria-pressed', b.dataset.f === f); for (const c of $$('.card')) if (!(c.hidden = f !== 'all' && c.dataset.type !== f)) n++; $('.cards').classList.toggle('few', n === 2 || n === 4) };
  for (const b of $$('[data-f]')) b.addEventListener('click', () => pickType(b.dataset.f));

  /* ---------- copy the code of a measure ---------- */
  if (navigator.clipboard) for (const c of $$('pre')) {
    const b = document.createElement('button'), w = document.createElement('div'); b.className = 'copy'; b.textContent = L('Copy', 'Copiar'); w.className = 'code'; c.replaceWith(w); w.append(c, b);
    b.onclick = () => navigator.clipboard.writeText(c.textContent).then(() => { track('copy code', { page: location.pathname }); b.textContent = L('Copied', 'Copiado'); setTimeout(() => b.textContent = L('Copy', 'Copiar'), 1800) });
  }

  /* ---------- use a report: one picture per state, the buttons that work in each one, and three steps to follow ---------- */
  const tours = $$('.tour');
  if (tours.length) fetch('/assets/tours.json').then(r => r.json()).then(all => {
    for (const box of tours) {
      const img = box.querySelector('img'), src = f => '/img/' + f; let T, now, step, near = false, turn = 0, slugNow;
      const lead = document.createElement('div'); lead.className = 'lead'; lead.innerHTML = '<span></span><p aria-live="polite"></p><button class="btn go"></button>'; box.before(lead);
      const [num, say, act] = lead.children;
      const foot = document.createElement('div'); foot.className = 'foot'; foot.innerHTML = `<label><input type="checkbox" checked> ${L('Show where to click', 'Mostrar dónde hacer clic')}</label><p></p>`; box.after(foot);
      foot.querySelector('input').onchange = e => box.classList.toggle('bare', !e.target.checked);
      const fetchPic = to => { if (T.states[to]) new Image().src = src(T.states[to].img) }, ahead = () => { const g = T.guide[step]; if (near && g) fetchPic(g[0]) };   // only the next step. The rest, when the pointer gets close
      const guide = () => {
        const g = T.guide[step];
        num.textContent = g ? `${step + 1} ${L('of', 'de')} ${T.guide.length}` : L('Done', 'Listo');
        say.textContent = g ? g[1] : L('Now go your own way. Everything with an outline responds.', 'Ahora sigue por tu cuenta. Todo lo que tiene borde responde.');
        act.textContent = g ? L('Do it for me', 'Hazlo por mí') : L('Start again', 'Empezar de nuevo');
        act.onclick = () => { if (g) go(g[0]); else { step = 0; go(T.first) } };
      };
      const paint = s => {
        if (img.getAttribute('src') !== src(s.img)) {
          if (now && !calm) { const old = img.cloneNode(); old.className = 'old'; old.alt = ''; img.after(old); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => old.replaceWith() }
          img.src = src(s.img);
        }
        const at = document.activeElement, had = box.contains(at) && at.dataset.to, want = T.guide[step]?.[0], spots = [];
        for (const [to, x, y, w, h] of s.to) if (T.states[to]) {
          const b = document.createElement('button'); b.dataset.to = to; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; b.setAttribute('aria-label', L('Go to ', 'Ir a ') + T.states[to].name); b.onclick = () => go(to); b.onpointerenter = b.onfocus = () => fetchPic(to);
          if (to === want) { b.classList.add('next'); b.dataset.tip = L('Click here', 'Haz clic aquí'); if (y < 12 || (y + h < 84 && !s.to.some(o => o[2] > y + h / 2 && o[2] < y + h + 12 && o[1] < x + w && o[1] + o[3] > x))) b.classList.add('low'); if (x + w / 2 > 88) b.classList.add('end'); else if (x + w / 2 < 12) b.classList.add('start') }
          spots.push(b);
        }
        box.replaceChildren(...box.querySelectorAll('img'), ...spots);
        if (had) (box.querySelector('.next') || spots[0])?.focus({ preventScroll: true });
        foot.querySelector('p').textContent = L('You are looking at: ', 'Estás viendo: ') + s.name; ahead(s);
      };
      const go = state => {
        const s = T.states[state], me = ++turn; if (!s) return;
        const k = T.guide.findIndex(g => g[0] === state); if (k >= step) { step = k + 1; track(step === T.guide.length ? 'tour finished' : 'tour step ' + step, { report: slugNow }) } guide();
        const next = new Image(); next.onload = () => { if (me !== turn) return; paint(s); now = state }; next.src = src(s.img);
      };
      const load = slug => { slugNow = slug; T = all[ES && all[slug + '-es'] ? slug + '-es' : slug]; now = null; step = 0; go(T.first) };
      img.onclick = () => { box.classList.toggle('miss', false); void box.offsetWidth; box.classList.add('miss') };   // a click where nothing happens shows where it does
      load(box.dataset.t);
      new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { near = true; o.disconnect(); if (now) ahead(T.states[now]) } }, { threshold: .2 }).observe(box);
      for (const b of $$('.pick button')) b.addEventListener('click', () => { for (const x of $$('.pick button')) x.setAttribute('aria-pressed', x === b); for (const p of $$('[data-for]')) p.hidden = p.dataset.for !== b.dataset.t; load(b.dataset.t) });
    }
  });
}
