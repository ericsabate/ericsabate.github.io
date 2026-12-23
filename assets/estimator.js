/* Power BI project cost calculator. Everything runs in the browser. By Eric Sabaté Muga. */
{
  const $ = s => document.querySelector(s), ES = document.documentElement.lang === 'es', L = (en, es) => ES ? es : en, f = $('#gen'), hit = (n, d) => { try { window.umami && umami.track(n, d) } catch { } };
  const START = { files: 1, dbs: 1, apps: 0, state: 1, pages: 4, rounds: 2, level: 1, model: 0, agreed: 1, rls: 0, big: 0, lang: 0, train: 1, rate: 350, cur: '€' }, MAX = { files: 20, dbs: 20, apps: 20, pages: 40, rounds: 8 }, MIN = { pages: 1 };
  let o = { ...START }, own = {}, used = false;
  const num = (n, d = 0) => n.toLocaleString(ES ? 'es-ES' : 'en-GB', { minimumFractionDigits: 0, maximumFractionDigits: d, useGrouping: 'always' }), cash = n => ES ? num(n) + ' ' + o.cur : o.cur + num(n), many = (n, a, b) => num(n, 1) + ' ' + (n === 1 ? a : b);
  const half = n => Math.round(n * 2) / 2, tidy = n => n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50;

  /* ---------- the hours. The same rules are written on the page, under "Where the hours come from" ---------- */
  const work = (o, own = {}) => {
    const src = o.files + o.dbs + o.apps, h = {}, set = (k, v) => h[k] = own[k] ?? half(v);
    set('agree', 3 + o.pages);
    set('data', (o.files * 2 + o.dbs * 4 + o.apps * 10) * [1, 1.5, 2.2][o.state]);
    set('model', o.model ? 1 + 1.5 * o.pages : 3 + 1.5 * src + 2.5 * o.pages);
    set('pages', [3, 6, 11][o.level] * (o.pages + 1 / 3));
    set('extra', (o.rls ? 5 : 0) + (o.big ? 8 : 0) + (o.lang ? 3 + 1.5 * o.pages : 0) + (o.train ? 4 : 0));
    set('changes', o.rounds * .07 * (h.model + h.pages));
    const before = h.agree + h.data + h.model + h.pages + h.extra + h.changes;
    set('check', 2 + .1 * before); set('talk', .06 * (before + h.check));
    const all = Object.values(h).reduce((a, b) => a + b), up = .15 + [0, .1, .3][o.state] + (o.agreed ? 0 : .15);
    return { h, all, low: all * .85, high: all * (1 + up) };
  };
  window.estimate = x => work({ ...START, ...x });

  const NAME = { agree: L('Understand and agree', 'Entender y acordar'), data: L('Get and clean the data', 'Traer y limpiar los datos'), model: L('Model and measures', 'Modelo y medidas'), pages: L('Design and build the pages', 'Diseñar y montar las páginas'), extra: L('Extras', 'Extras'), changes: L('Changes', 'Cambios'), check: L('Test and publish', 'Probar y publicar'), talk: L('Meetings and messages', 'Reuniones y mensajes') };
  const COL = { agree: '#8be3c1', data: '#f08a4b', model: '#4fbf97', pages: '#fff', extra: '#f7c59f', changes: '#b9d6ca', check: '#7fa899', talk: '#547a6c' };
  const level = () => [L('simple', 'sencillas'), L('complete', 'completas'), L('like an app', 'tipo app')][o.level], state = () => [L('tidy', 'datos en orden'), L('need work', 'datos regulares'), L('nobody knows how they are', 'nadie sabe cómo están los datos')][o.state];
  const extras = () => [o.rls && L('security by person', 'seguridad por persona'), o.big && L('large volume', 'mucho volumen'), o.lang && L('two languages', 'dos idiomas'), o.train && L('training', 'formación')].filter(Boolean);
  const why = k => ({ agree: L('Sketch of the pages and list of numbers', 'Boceto de las páginas y lista de números'), data: many(o.files + o.dbs + o.apps, L('source', 'fuente'), L('sources', 'fuentes')) + ', ' + state(), model: o.model ? L('On the model you already have', 'Sobre el modelo que ya existe') : L('A new model', 'Un modelo nuevo'), pages: many(o.pages, L('page', 'página'), L('pages', 'páginas')) + ', ' + (ES && o.pages === 1 ? ['sencilla', 'completa', 'tipo app'][o.level] : level()), extra: extras().join(', ').replace(/^./, c => c.toUpperCase()) || L('None', 'Ninguno'), changes: many(o.rounds, L('round', 'ronda'), L('rounds', 'rondas')), check: L('Compare the totals and give access', 'Comparar los totales y dar acceso'), talk: L('What nobody writes down', 'Lo que nadie apunta') })[k];

  /* ---------- questions that depend on the answers ---------- */
  const asks = () => [
    !o.agreed && [L('What will you do differently on Monday with this report?', '¿Qué harás distinto el lunes con este informe?'), L('If there is no answer, the pages will change three times.', 'Si no hay respuesta, las páginas cambiarán tres veces.')],
    o.state === 2 && [L('Can I see a sample of the data before I send the price?', '¿Puedo ver una muestra de los datos antes de pasar el precio?'), L('An hour looking at it can save a week of surprises.', 'Una hora mirándolos puede ahorrar una semana de sorpresas.')],
    o.state === 1 && [L('Who fixes the data at the source, you or me?', '¿Quién corrige los datos en origen, tú o yo?'), L('Fixing it in Power BI means fixing it again in the next report.', 'Si se corrige en Power BI, habrá que corregirlo otra vez en el siguiente informe.')],
    o.apps > 0 && [L('Who gives me access to the system, and how long does it take?', '¿Quién me da acceso al sistema y cuánto tarda?'), L('Waiting for a permission stops many projects. Ask for it before you start.', 'Esperar un permiso para muchos proyectos. Pídelo antes de empezar.')],
    o.rls && [L('Is it written down who can see what?', '¿Está escrito quién puede ver qué?'), L('A table with names and regions is enough. An org chart usually is not.', 'Basta con una tabla de nombres y zonas. Un organigrama no suele bastar.')],
    o.pages > 7 && [L('Which three pages will people open every week?', '¿Qué tres páginas se abrirán cada semana?'), L(`${o.pages} pages are a lot for a first version. Deliver those three first.`, `${o.pages} páginas son muchas para una primera versión. Entrega esas tres primero.`)],
    o.big && [L('How far back do you really need to look?', '¿Cuántos años atrás necesitas mirar de verdad?'), L('Three years by day and the rest by month is often enough.', 'Tres años por día y el resto por mes suele bastar.')],
    o.rounds > 3 && [L('Who has the last word on the design?', '¿Quién decide al final sobre el diseño?'), L('Many rounds usually mean many people giving opinions.', 'Muchas rondas suelen ser muchas personas opinando.')],
    [L('Which number must match, and with which report?', '¿Qué número tiene que cuadrar y con qué informe?'), L('Agree on it at the start. It is how you know that you have finished.', 'Acuérdalo al principio. Así se sabe cuándo está terminado.')],
    [L('Who looks after it when I leave?', '¿Quién lo mantiene cuando yo me vaya?'), L('If nobody does, offer a few hours a month in the same proposal.', 'Si no hay nadie, ofrece unas horas al mes en la misma propuesta.')]].filter(Boolean).slice(0, 4);

  /* ---------- the proposal ---------- */
  const letter = w => {
    const p = o.rate / 8, list = a => a.filter(Boolean).map(x => '- ' + x).join('\n'), src = [o.files && many(o.files, L('file', 'archivo'), L('files', 'archivos')), o.dbs && many(o.dbs, L('database', 'base de datos'), L('databases', 'bases de datos')), o.apps && many(o.apps, L('business system', 'sistema de la empresa'), L('business systems', 'sistemas de la empresa'))].filter(Boolean), and = src.length > 1 ? src.slice(0, -1).join(', ') + L(' and ', ' y ') + src.at(-1) : src[0];
    const incl = list([L('A first session to agree on the decision, the pages and the numbers', 'Una primera sesión para acordar la decisión, las páginas y los números'), and && L(`Connection to ${and}`, `Conexión a ${and}`), o.model ? L('Work on your current semantic model', 'Trabajo sobre vuestro modelo semántico actual') : L('A new semantic model, with every measure described', 'Un modelo semántico nuevo, con cada medida descrita'), many(o.pages, L('report page', 'página de informe'), L('report pages', 'páginas de informe')), o.rounds && many(o.rounds, L('round of changes', 'ronda de cambios'), L('rounds of changes', 'rondas de cambios')), o.rls && L('Security, so that each person sees only their data', 'Seguridad, para que cada persona vea solo sus datos'), o.big && L('A refresh that loads only what is new', 'Una actualización que carga solo lo nuevo'), o.lang && L('The report in two languages', 'El informe en dos idiomas'), L('Tests against a total that you already trust, and publication', 'Pruebas contra un total que ya deis por bueno, y publicación'), o.train && L('Training for the people who will use it', 'Formación para quienes lo van a usar')]);
    return L('POWER BI REPORT: PROPOSAL', 'INFORME DE POWER BI: PROPUESTA') + '\n\n' + L('What it is for', 'Para qué sirve') + '\n' + L('[The decision it helps to make, and who makes it]', '[La decisión que ayuda a tomar y quién la toma]') + '\n\n' + L('What is included', 'Qué incluye') + '\n' + incl + '\n\n' + L('What is not included', 'Qué no incluye') + '\n' + list([L('Microsoft licences', 'Licencias de Microsoft'), L('Corrections in the source systems', 'Correcciones en los sistemas de origen'), L('New pages or sources. They are quoted before starting', 'Páginas o fuentes nuevas. Se presupuestan antes de empezar'), L('Maintenance after delivery', 'Mantenimiento después de la entrega')]) + '\n\n' + L('What I need from you', 'Qué necesito de vosotros') + '\n' + list([and && L('Access to the data before the first day', 'Acceso a los datos antes del primer día'), L('One person who can answer questions within a day', 'Una persona que conteste dudas en un día'), L('One report or total to compare with', 'Un informe o un total con el que comparar')]) + '\n\n' + L('Time and price', 'Tiempo y precio') + '\n' + L(`About ${num(w.all / 8, 1)} days of work. Between ${cash(tidy(w.low * p))} and ${cash(tidy(w.high * p))}, plus taxes.`, `Unos ${num(w.all / 8, 1)} días de trabajo. Entre ${cash(tidy(w.low * p))} y ${cash(tidy(w.high * p))}, más impuestos.`) + '\n' + L('Final price after seeing the data. Valid for 30 days.', 'Precio cerrado después de ver los datos. Válido 30 días.');
  };

  /* ---------- draw ---------- */
  const steps = {}; for (const s of document.querySelectorAll('.step')) {
    const k = s.dataset.k, t = s.querySelector('span').textContent, b = d => { const x = document.createElement('button'); x.type = 'button'; x.textContent = d < 0 ? '−' : '+'; x.setAttribute('aria-label', (d < 0 ? L('Fewer: ', 'Menos: ') : L('More: ', 'Más: ')) + t); x.onclick = () => { o[k] = Math.max(MIN[k] || 0, Math.min(MAX[k], o[k] + d)); change() }; return x };
    const v = document.createElement('output'), box = document.createElement('div'); box.append(b(-1), v, b(1)); s.append(box); steps[k] = v;
  }
  const rows = {}; for (const k in NAME) { const r = $('#rows').insertRow(); r.innerHTML = `<th scope="row"><i style="background:${COL[k]}"></i><span>${NAME[k]}<small></small></span></th><td><input type="number" min="0" max="999" step="0.5" inputmode="decimal" aria-label="${L('Hours: ', 'Horas: ') + NAME[k]}"></td><td></td>`; const i = r.querySelector('input'); rows[k] = { i, why: r.querySelector('small'), p: r.cells[2] };
    i.oninput = () => { if (i.value === '') delete own[k]; else own[k] = Math.max(0, Math.min(999, +i.value)); change() }; i.onblur = () => go() }
  let W;
  const go = () => {
    W = work(o, own); const p = o.rate / 8;
    for (const k in steps) { steps[k].textContent = o[k]; const [a, , z] = steps[k].parentNode.children; a.disabled = o[k] <= (MIN[k] || 0); z.disabled = o[k] >= MAX[k] }
    for (const k of ['state', 'level']) f.elements[k].value = o[k]; for (const k of ['model', 'agreed', 'rls', 'big', 'lang', 'train']) f.elements[k].checked = !!o[k];
    if (document.activeElement !== $('#rate')) $('#rate').value = o.rate; $('#cur').value = o.cur;
    $('#lead').textContent = L(`About ${num(W.all)} hours, ${many(half(W.all / 8), 'day', 'days')} of work`, `Unas ${num(W.all)} horas, ${many(half(W.all / 8), 'día', 'días')} de trabajo`);
    $('#price').textContent = cash(tidy(W.all * p)); $('#range').textContent = L(`Quote between ${cash(tidy(W.low * p))} and ${cash(tidy(W.high * p))}, plus taxes`, `Presupuesta entre ${cash(tidy(W.low * p))} y ${cash(tidy(W.high * p))}, más impuestos`);
    $('#bar').innerHTML = Object.keys(NAME).filter(k => W.h[k]).map(k => `<i style="flex:${W.h[k]};background:${COL[k]}"></i>`).join('');
    for (const k in rows) { const r = rows[k]; if (document.activeElement !== r.i) r.i.value = W.h[k]; r.i.classList.toggle('own', k in own); r.why.textContent = why(k); r.p.textContent = cash(Math.round(W.h[k] * p)) }
    $('#back').hidden = !Object.keys(own).length; $('#text').textContent = letter(W);
    $('#asks').innerHTML = asks().map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    const d = Math.max(1, +$('#days').value || 1), day = Math.ceil((+$('#want').value + +$('#costs').value) / d / 10) * 10; $('#use').textContent = L(`Use ${cash(day)} a day`, `Usar ${cash(day)} al día`); $('#use').dataset.v = day;
  };
  const mark = () => { const q = new URLSearchParams(); for (const k in START) if (o[k] !== START[k]) q.set(k, o[k]); for (const k in own) q.set('h_' + k, own[k]); history.replaceState(null, '', q.size ? '#' + q : location.pathname + location.search) };
  const read = () => { const q = new URLSearchParams(location.hash.slice(1)), n = (k, a, z) => { const v = parseInt(q.get(k)); if (v >= a && v <= z) o[k] = v }; o = { ...START }; own = {}; for (const k in MAX) n(k, MIN[k] || 0, MAX[k]); n('state', 0, 2); n('level', 0, 2); n('rate', 0, 9999); for (const k of ['model', 'agreed', 'rls', 'big', 'lang', 'train']) n(k, 0, 1); if (['€', '$', '£'].includes(q.get('cur'))) o.cur = q.get('cur'); for (const k in NAME) { const v = parseFloat(q.get('h_' + k)); if (v >= 0 && v <= 999) own[k] = v } };
  const change = () => { mark(); go(); if (!used) { used = true; hit('estimate started') } };
  f.addEventListener('change', e => { const t = e.target; if (t.type === 'radio') { o[t.name] = +t.value; change() } else if (t.type === 'checkbox') { o[t.name] = +t.checked; change() } });
  $('#rate').addEventListener('input', e => { o.rate = Math.max(0, Math.min(9999, Math.round(+e.target.value || 0))); change() }); $('#rate').addEventListener('blur', () => go()); $('#cur').addEventListener('change', e => { o.cur = e.target.value; change() });
  for (const i of ['#want', '#costs', '#days']) $(i).addEventListener('input', () => go()); $('#use').addEventListener('click', e => { o.rate = Math.min(9999, +e.currentTarget.dataset.v); change(); hit('rate worked out') });
  $('#back').addEventListener('click', () => { own = {}; change() });
  const copy = async (b, t, ok) => { const w = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = ok } catch { b.textContent = L('Your browser did not let me copy it', 'Tu navegador no me ha dejado copiarlo') } setTimeout(() => b.textContent = w, 2200) };
  $('#copy').addEventListener('click', e => { copy(e.currentTarget, letter(W), L('Proposal copied', 'Propuesta copiada')); hit('proposal copied') }); $('#share').addEventListener('click', e => { mark(); copy(e.currentTarget, location.href, L('Link copied', 'Enlace copiado')); hit('estimate shared') });
  addEventListener('hashchange', () => { read(); go() }); read(); go();
}
