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

  /* ---------- the menu of phones closes when you choose, press Escape or touch outside ---------- */
  const menu = $('.menu');
  if (menu) {
    document.addEventListener('click', e => { if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu a'))) menu.open = false });
    menu.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus() } });
    menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false });
  }

  /* ---------- demo clips play only while they are on screen ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !v.dataset.off) { v.preload = 'auto'; v.play().catch(() => {}) } else v.pause() }), { threshold: .5 });
  for (const v of $$('.frame video')) {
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
    else if (h.includes('/downloads/')) { track('download', { file: h.split('/').pop() }); invite() }
    else if (a.dataset.share) track('share', { to: a.dataset.share, page: location.pathname });
    else if (h.includes('linkedin.com')) track('linkedin', { page: location.pathname }); else if (h.includes('/issues/new')) track('idea', { page: location.pathname });
  });
  for (const v of $$('video[controls]')) v.addEventListener('play', () => track('video played', { video: v.currentSrc.split('/').slice(-2).join('/') }));
  const steps = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { track('saw ' + e.target.id); steps.unobserve(e.target) } }), { rootMargin: '-45% 0px -45% 0px' });
  for (const s of $$('main section[id]')) steps.observe(s);

  /* ---------- the invitation: only after a download or a copy, once, and never again for three months if it is closed ---------- */
  const slip = $('#slip'), KEY = 'invited', keep = days => { try { localStorage.setItem(KEY, Date.now() + days * 864e5) } catch { } };
  let wait; window.invite = () => {
    let no = 0; try { no = +localStorage.getItem(KEY) || 0 } catch { } if (!slip || wait || Date.now() < no) return;
    wait = setTimeout(() => { if ($$('main .signup').some(f => { const r = f.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 })) { wait = 0; return } slip.hidden = false; track('invitation shown', { page: location.pathname }) }, 2500);
  };
  if (slip) { const shut = () => { slip.hidden = true; keep(90) }; slip.querySelector('.x').onclick = shut; slip.addEventListener('keydown', e => { if (e.key === 'Escape') shut() }) }
  if (navigator.clipboard) { const w = navigator.clipboard.writeText.bind(navigator.clipboard); try { navigator.clipboard.writeText = t => { if (!/^https?:\/\/\S+$/.test(t)) invite(); return w(t) } } catch { } }

  /* ---------- sign up without leaving the page. If Kit asks for anything else, its own page opens ---------- */
  const tell = (mail, m) => { const p = document.createElement('p'); p.className = 'done'; p.setAttribute('role', 'status'); p.textContent = m; mail.replaceChildren(p); p.tabIndex = -1; p.focus({ preventScroll: true }) };
  for (const mail of $$('.signup')) {
    if (new URLSearchParams(location.search).has('confirmed')) tell(mail, 'You are on the list. / Ya estás en la lista.');
    mail.addEventListener('submit', async e => {
      e.preventDefault(); const b = mail.querySelector('button'); b.disabled = true;
      try { const r = await (await fetch(mail.action, { method: 'POST', body: new FormData(mail), headers: { Accept: 'application/json' } })).json(); if (r.status !== 'success') throw 0; track('signed up', { from: mail.closest('#slip') ? 'invitation' : 'page' }); keep(3650); tell(mail, L('Almost there: open the email I just sent you and confirm.', 'Ya casi está: abre el correo que te acabo de enviar y confirma.')) }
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
  const pickType = f => { const on = []; for (const b of $$('#filters button')) b.setAttribute('aria-pressed', b.dataset.f === f); for (const [i, c] of $$('#work .card').entries()) { c.classList.remove('wide'); if (!(c.hidden = f === 'top' ? i > 5 : f !== 'all' && c.dataset.type !== f)) on.push(c) } const k = on.length % 3; if (k) on.slice(k === 2 ? -2 : -4).forEach(c => c.classList.add('wide')); $('#more').hidden = f !== 'top' };   // the last row is always full
  if ($('#more')) {
    const go = f => { $('#work .cards').classList.remove('short'); pickType(f); track('filter', { show: f }) };
    $('#more').addEventListener('click', () => { go('all'); $$('#work .card')[6]?.querySelector('a[href]')?.focus({ preventScroll: true }) });
    for (const b of $$('[data-f]')) b.addEventListener('click', () => go(b.dataset.f));
  }

  /* ---------- copy the code of a measure ---------- */
  if (navigator.clipboard) for (const c of $$('pre:not([data-own])')) {
    const b = document.createElement('button'), w = document.createElement('div'); b.className = 'copy'; b.textContent = L('Copy', 'Copiar'); w.className = 'code'; c.replaceWith(w); w.append(c, b);
    b.onclick = () => navigator.clipboard.writeText(c.textContent).then(() => { track('copy code', { page: location.pathname }); b.textContent = L('Copied', 'Copiado'); setTimeout(() => b.textContent = L('Copy', 'Copiar'), 1800) });
  }
}
