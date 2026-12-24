/* Use a report in the page. Pick a question: a hand goes to the button, presses it and the answer is written above. By Eric Sabaté Muga.
   Two kinds: the live one (web/src/live-people.src.js, everything responds) and the pictures of the others (tours.json: one per state, and where its buttons are). */
{
  const $$ = (s, x = document) => [...x.querySelectorAll(s)], ES = document.documentElement.lang === 'es', L = (en, es) => ES ? es : en, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), track = (n, d) => { try { window.umami && umami.track(n, d) } catch { } };
  const HAND = '<svg viewBox="0 0 32 36" aria-hidden="true"><path d="M11 20V6.500a2.500 2.500 0 0 1 5 0V15l8.500 1.700a4 4 0 0 1 3.200 4.300l-.8 7a6 6 0 0 1-6 5.300h-5.300a6 6 0 0 1-5-2.700L4.300 21.300a2.300 2.300 0 0 1 3.600-2.800z" fill="#fff" stroke="#0e1b16" stroke-width="2" stroke-linejoin="round"/></svg>';
  let all;   // the pictures of every report, asked for once
  for (const box of $$('.tour')) {
    const top = box.previousElementSibling, foot = box.nextElementSibling, qs = top.querySelector('.qs'), says = top.querySelector('.says'), at = foot.querySelector('p'), first = box.innerHTML, hint = says.textContent;
    let R, slug, run = 0, used = false;
    const tell = (t, on = true) => { says.textContent = t; says.classList.toggle('on', on) }, where = () => {
      const V = R.views; at.textContent = L('You are looking at: ', 'Estás viendo: ') + (V ? '' : R.where()); if (!V) return;
      const s = document.createElement('select'); s.setAttribute('aria-label', L('Choose a view of the report', 'Elige una vista del informe')); for (const [id, t] of V) s.add(new Option(t, id, false, id === R.now())); s.onchange = () => { own(); R.go(s.value).then(() => at.querySelector('select')?.focus({ preventScroll: true })) }; at.append(s);
    };
    const start = () => { if (!used) { used = true; track('report used', { report: slug }) } };

    /* ---------- the hint: a soft light passes once over what responds ---------- */
    const hello = () => { if (calm) return; box.classList.toggle('hello', false); void box.offsetWidth; $$('button', box).forEach((b, i) => b.style.setProperty('--i', i)); box.classList.add('hello'); clearTimeout(hello.t); hello.t = setTimeout(() => box.classList.toggle('hello', false), 2600) };
    let greeted; const greet = () => { greeted?.disconnect(); greeted = new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); if (!used) hello() } }, { threshold: .55 }); greeted.observe(box) };

    /* ---------- the hand ---------- */
    const hand = document.createElement('div'); hand.className = 'hand'; hand.innerHTML = HAND;
    const press = async (el, me) => {
      if (calm) return;
      const s = el.closest('.r-deps'); if (s && s.scrollWidth > s.clientWidth) { el.scrollIntoView({ block: 'nearest', inline: 'center' }); await wait(120) }
      const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), x = r.x - b.x + r.width / 2, y = r.y - b.y + Math.min(r.height / 2, 90);
      if (r.top < 70 || r.top > innerHeight - 40) scrollBy({ top: r.top - innerHeight / 2, behavior: 'smooth' });
      if (!hand.isConnected) { hand.style.transform = `translate(${b.width / 2}px,${b.height * .8}px)`; box.append(hand); void hand.offsetWidth }
      hand.classList.add('on'); hand.style.transform = `translate(${x}px,${y}px)`; await wait(620); if (me !== run) return;
      hand.classList.add('down'); await wait(170); hand.classList.remove('down');
    };
    const ask = async (i, b) => {
      const me = ++run, [path, answer] = R.asks[i]; start(); for (const q of $$('button', qs)) q.setAttribute('aria-pressed', q === b); track('report question', { report: slug, question: i + 1 });
      for (let n = 0; n < 6; n++) { const el = path(); if (!el) break; await press(el, me); if (me !== run) return; await R.press(el); await wait(calm ? 0 : 260); if (me !== run) return }
      b.classList.add('seen'); tell(answer()); hand.classList.remove('on');
    };
    const questions = list => qs.replaceChildren(...list.map((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.innerHTML = `<i>${i + 1}</i>`; b.append(q); b.onclick = () => ask(i, b); return b }));
    const own = () => { run++; start(); hand.classList.remove('on'); for (const q of $$('[aria-pressed=true]', qs)) q.setAttribute('aria-pressed', 'false'); where() };   // somebody clicks on the report

    /* ---------- a live report ---------- */
    const live = async (name, list) => {
      await (window.LIVE?.[name] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = box.dataset.live; s.onload = ok; s.onerror = no; document.head.append(s) }));
      await new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 800 }) : setTimeout(r)); if (slug !== name) return;
      let mine = false; const A = window.LIVE[name](box, { ES, calm, done: () => mine || own() });
      R = { live: true, where: A.where, press: async el => { mine = true; el.click(); mine = false; where() }, reset: A.reset, asks: A.asks.map(([steps, a]) => [() => { const s = steps().find(Boolean); const el = s && box.querySelector(s); return el && !(el.dataset.h && el.getAttribute('aria-pressed') === 'true') ? el : null }, a]) };
      box.report = A; await wait(0); if (slug !== name) return; questions(list); where();
    };

    /* ---------- a report in pictures ---------- */
    const still = async (name, list) => {
      all ||= await (await fetch('/assets/tours.json')).json();
      const T = all[ES && all[name + '-es'] ? name + '-es' : name], src = f => '/img/' + f, load = f => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src(f) }); let now = T.first, turn = 0;
      box.classList.remove('is-live'); box.style.height = ''; if (!box.querySelector('img:not(.rep img)')) box.innerHTML = first; const img = box.querySelector('img'); img.removeAttribute('srcset');
      const paint = async to => {
        const me = ++turn, s = T.states[to]; await load(s.img); if (me !== turn || slug !== name) return;
        if (img.getAttribute('src') !== src(s.img)) { if (!calm) { const old = img.cloneNode(); old.className = 'old'; old.alt = ''; img.after(old); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => old.remove() } img.src = src(s.img) }
        now = to; const had = box.contains(document.activeElement) && document.activeElement.dataset.to;
        for (const b of $$('button', box)) b.remove();
        for (const [t, x, y, w, h] of s.to) if (T.states[t]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.to = t; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; b.setAttribute('aria-label', L('Go to ', 'Ir a ') + T.states[t].name); b.onclick = () => { own(); paint(t).then(where) }; b.onpointerenter = b.onfocus = () => load(T.states[t].img); box.append(b) }
        if (had) box.querySelector('button')?.focus({ preventScroll: true });
      };
      const route = to => { const from = { [now]: null }, line = [now]; for (const s of line) { if (s === to) break; for (const [t] of T.states[s].to) if (T.states[t] && !(t in from)) { from[t] = s; line.push(t) } } if (!(to in from) || to === now) return null; let t = to; while (from[t] !== now) t = from[t]; return box.querySelector(`[data-to="${t}"]`) };   // the next button on the way there
      img.onclick = () => { hello(); tell(L('This one is a picture: the menu and the buttons respond.', 'Este es una imagen: responden el menú y los botones.'), false) };
      R = { views: Object.entries(T.states).map(([id, s]) => [id, s.name]), now: () => now, go: to => paint(to).then(where), where: () => T.states[now].name, press: el => paint(el.dataset.to).then(where), reset: () => paint(T.first), asks: T.guide.map(g => [() => route(g[0]), () => g[2]]) };
      questions(list); await paint(T.first); where();
      new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); for (const g of T.guide) load(T.states[g[0]].img) } }).observe(box);
    };

    const open = (name, list) => { slug = name; run++; used = false; hand.remove(); tell(hint, false); qs.dataset.on = name; qs.inert = true; return (name === 'team-and-turnover' ? live(name, list) : still(name, list)).then(() => { if (slug !== name) return; qs.inert = false; greet() }) };
    const ready = new Promise(ok => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); ok() } }, { rootMargin: '700px' }).observe(box));
    ready.then(() => open(box.dataset.t, $$('button', qs).map(b => b.lastChild.textContent)));
    foot.querySelector('[data-reset]').onclick = async () => { if (!R) return; run++; await R.reset(); hand.remove(); for (const q of $$('button', qs)) { q.classList.remove('seen'); q.setAttribute('aria-pressed', 'false') } tell(hint, false); where() };
    for (const b of $$('.pick button')) b.addEventListener('click', () => { for (const x of $$('.pick button')) x.setAttribute('aria-pressed', x === b); for (const p of $$('[data-for]')) p.hidden = p.dataset.for !== b.dataset.t; box.dataset.t = b.dataset.t; open(b.dataset.t, JSON.parse(b.dataset.q)) });
  }
}
