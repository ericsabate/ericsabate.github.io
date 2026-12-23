/* Power BI theme generator. Everything runs in the browser. By Eric Sabaté Muga. */
{
  const $ = s => document.querySelector(s), ES = document.documentElement.lang === 'es', L = (en, es) => ES ? es : en;
  /* ---------- colour: hex <-> OKLCH, contrast, and how a colour-blind person sees it ---------- */
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
  const rgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16)));
  const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, gam(Math.max(0, v))))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const lab = ([r, g, b]) => { const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s] };
  const unlab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s] };
  const lch = h => { const [l, a, b] = lab(rgb(h)); return [l, Math.hypot(a, b), Math.atan2(b, a) * 180 / Math.PI] };
  const mix = (l, c, h) => { for (; ; c -= .004) { const q = unlab([l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)]); if (c <= 0 || q.every(v => v > -.0005 && v < 1.0005)) return hex(q) } };
  const lum = h => { const [r, g, b] = rgb(h); return .2126 * r + .7152 * g + .0722 * b }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
  const EYES = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881], [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998]];
  const seen = EYES.map(m => new Map()), eye = (h, k) => { const c = seen[k]; if (!c.has(h)) { const q = rgb(h), m = EYES[k]; c.set(h, lab([0, 3, 6].map(i => Math.max(0, m[i] * q[0] + m[i + 1] * q[1] + m[i + 2] * q[2])))) } return c.get(h) };
  const apart = (a, b) => 100 * Math.min(...EYES.map((_, k) => { const p = eye(a, k), q = eye(b, k); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }));
  const reach = (h, on, min, step) => { let [l, c, u] = lch(h), x = h; while (ratio(x, on) < min && l > .05 && l < .98) x = mix(l += step, c, u); return x };

  /* ---------- from one colour to a whole theme ---------- */
  const make = o => {
    const dark = o.mode === 'dark', [bl, bc, h] = lch(o.color), n = Math.min(bc, .12) / .12, N = (l, c) => mix(l, c * n, h), st = dark ? .01 : -.01;
    const p = dark ? { card: N(.225, .014), canvas: N(.165, .012), line: N(.33, .014), soft: N(.46, .02), ink: N(.955, .008), mut: N(.76, .016), tip: N(.32, .02), good: '#4FD1A5', bad: '#FF7A59' }
      : { card: '#FFFFFF', canvas: N(.963, .007), line: N(.92, .01), soft: N(.86, .022), ink: N(.225, .03), mut: N(.475, .022), tip: N(.24, .035), good: '#1E7A59', bad: '#C9431C' };
    p.accent = reach(o.color, p.card, 4.5, st); p.main = reach(o.color, p.card, 3, st); p.moved = p.main !== o.color.toUpperCase(); p.dark = dark;
    const G = [], put = c => G.push(c), away = c => Math.min(...G.map(g => apart(c, g))), best = list => list.sort((a, b) => away(b) - away(a))[0];
    if (o.style === 'tones') {
      const ls = dark ? [.9, .8, .7, .6, .5, .42, .36, .3] : [.34, .43, .52, .61, .69, .77, .84, .9], c = Math.max(bc * .92, .0);
      const T = ls.map((l, i) => mix(l, c * (i > 4 ? .62 : 1), h + (i - 3) * 2)); [2, 5, 0, 4, 1, 6, 3, 7].forEach(i => put(T[i])); if (ratio(p.main, p.card) >= 3) { let k = 0; T.forEach((t, i) => { if (Math.abs(ls[i] - lch(p.main)[0]) < Math.abs(ls[k] - lch(p.main)[0])) k = i }); G[G.indexOf(T[k])] = p.main; G.splice(G.indexOf(p.main), 1); G.unshift(p.main) }
    } else if (o.style === 'distinct') {
      put(p.main); const pool = []; for (let u = 0; u < 360; u += 15) for (const l of dark ? [.62, .74, .86] : [.4, .55, .7]) { const c = mix(l, .135, u); if (ratio(c, p.card) >= 2.2) pool.push(c) } while (G.length < 8) put(best(pool));
    } else {
      put(p.main); const at = (l, c, us) => us.map(u => mix(l, c, u)), cool = bc < .03 || ((h + 360) % 360 > 110 && (h + 360) % 360 < 345), first = list => list.find(x => away(x) >= 11) || best(list);   // a warm partner for a cool brand, and the other way round
      put(first(at(cool ? (dark ? .77 : .73) : (dark ? .72 : .62), cool ? .14 : .085, cool ? [52, 75, 30, 250] : [215, 190, 250, 165]))); const h2 = lch(G[1])[2];
      put(mix(dark ? .88 : .79, Math.max(.06 * n, bc * .5), h)); put(dark ? N(.62, .03) : p.ink); put(mix(dark ? .62 : .5, .13, h2)); put(p.soft); put(first(at(dark ? .82 : .66, .09, cool ? [230, 95, 340, 20] : [85, 300, 130, 340]))); put(p.mut);
    }
    p.series = G; return p;
  };
  const theme = (p, o) => {
    const c = h => ({ solid: { color: h } }), F = o.font, B = F === 'Segoe UI' ? 'Segoe UI Semibold' : F;
    const axis = [{ showAxisTitle: false, labelColor: c(p.mut), fontFamily: F, fontSize: 10, gridlineColor: c(p.line) }], w = c('#FFFFFF');
    return { name: o.name, dataColors: p.series, good: p.good, neutral: p.soft, bad: p.bad, maximum: p.main, center: p.soft, minimum: p.line, null: p.soft,
      foreground: p.ink, foregroundNeutralSecondary: p.mut, foregroundNeutralTertiary: p.mut, foregroundDark: p.ink, foregroundNeutralDark: p.ink, foregroundSelected: p.ink, background: p.card, backgroundLight: p.canvas, backgroundNeutral: p.line, tableAccent: p.accent, hyperlink: p.accent, visitedHyperlink: p.accent,
      textClasses: { callout: { fontFace: B, fontSize: 28, color: p.ink }, title: { fontFace: B, fontSize: 13, color: p.ink }, header: { fontFace: B, fontSize: 11, color: p.ink }, label: { fontFace: F, fontSize: 10, color: p.mut } },
      visualStyles: { '*': { '*': { background: [{ show: true, color: c(p.card), transparency: 0 }], border: [{ show: true, color: c(p.dark ? p.line : p.card), radius: o.radius, width: 1 }], title: [{ fontColor: c(p.ink), fontFamily: B, fontSize: 13, titleWrap: true }], subTitle: [{ fontColor: c(p.mut), fontFamily: F, fontSize: 10 }], padding: [{ top: 14, bottom: 12, left: 18, right: 18 }],
        visualTooltip: [{ show: true, fontFamily: F, fontSize: 10, transparency: 0, background: c(p.tip), themedBackground: c(p.tip), titleFontColor: w, themedTitleFontColor: w, valueFontColor: w, themedValueFontColor: w, actionFontColor: w }], categoryAxis: axis, valueAxis: axis, legend: [{ labelColor: c(p.mut), fontFamily: F, fontSize: 10, showTitle: false }] } },
        page: { '*': { background: [{ color: c(p.canvas), transparency: 0 }], outspace: [{ color: c(p.canvas), transparency: 0 }] } },
        slicer: { '*': { items: [{ fontColor: c(p.ink), background: c(p.card), textSize: 11 }], header: [{ fontColor: c(p.ink), textSize: 11 }] } },
        tableEx: { '*': { columnHeaders: [{ fontColor: c(p.mut), backColor: c(p.card), fontFamily: F, fontSize: 10 }], values: [{ fontColorPrimary: c(p.ink), fontColorSecondary: c(p.ink), backColorPrimary: c(p.card), backColorSecondary: c(p.card), fontSize: 11 }], grid: [{ gridHorizontal: true, gridHorizontalColor: c(p.line), gridVertical: false, rowPadding: 6 }] } } } };
  };

  /* ---------- the report of the preview ---------- */
  const D = [[42, 20, 14, 8], [40, 23, 15, 9], [46, 22, 13, 10], [44, 26, 16, 9], [50, 25, 15, 12], [55, 28, 17, 11]], MON = L('Jan Feb Mar Apr May Jun', 'Ene Feb Mar Abr May Jun').split(' ');
  const CH = L('Shops,Online,Partners,Phone', 'Tiendas,Online,Socios,Teléfono').split(','), CITY = [['Barcelona', 92], ['Madrid', 78], ['Valencia', 54], ['Sevilla', 41], ['Bilbao', 30]], eur = n => ES ? n + ' €' : '€' + n, dec = s => ES ? s.replace('.', ',') : s;
  const draw = (p, o) => {
    const r = o.radius / 5, S = p.series, H = 232, W = 330;
    const cols = D.map((d, i) => { let y = 208, x = 22 + i * 52; return d.map((v, k) => { const h = v * 1.68; y -= h; return `<rect x="${x}" y="${y.toFixed(1)}" width="34" height="${(h - 1.6).toFixed(1)}" rx="${Math.min(r, 3)}" fill="${S[k]}"/>` }).join('') + `<text x="${x + 17}" y="227" text-anchor="middle" fill="${p.mut}" font-size="11">${MON[i]}</text>` }).join('');
    const bars = CITY.map(([n, v], i) => `<text x="0" y="${26 + i * 47}" fill="${p.mut}" font-size="11">${n}</text><rect x="66" y="${13 + i * 47}" width="${v * 1.05}" height="19" rx="${Math.min(r, 4)}" fill="${S[0]}"/><text x="${72 + v * 1.05}" y="${26 + i * 47}" fill="${p.ink}" font-size="11">${v}</text>`).join('');
    const card = (t, v, g, up) => `<div class="v k"><i>${t}</i><b>${v}</b><span><em style="color:${up ? p.good : p.bad}">${g}</em> ${L('vs target', 'frente al objetivo')}</span></div>`;
    const row = (a, b, c2, up) => `<tr><td>${a}</td><td>${b}</td><td style="color:${up ? p.good : p.bad}">${c2}</td></tr>`;
    $('#rep').innerHTML = `<div class="pg" style="--i:${p.ink};--m:${p.mut};--cv:${p.canvas};--cd:${p.card};--l:${p.line};--bd:${p.dark ? p.line : 'transparent'};--r:${o.radius};--f:'${o.font}'"><div class="hd"><b>${L('Sales are 3.1% above target', 'Las ventas superan el objetivo un 3,1 %')}</b><span>${L('Online explains most of it. June 2026.', 'El canal online explica la mayor parte. Junio de 2026.')}</span></div>
      ${card(L('Sales', 'Ventas'), eur('663K'), '+3.1%'.replace('.', ES ? ',' : '.'), 1)}${card(L('Orders', 'Pedidos'), dec('8.4K'), dec('+1.8%'), 1)}${card(L('Margin', 'Margen'), dec('41.2%'), dec('-0.9 pp'), 0)}${card(L('Returns', 'Devoluciones'), dec('2.6%'), dec('-0.4 pp'), 1)}
      <div class="v c1"><i>${L('Sales by month and channel', 'Ventas por mes y canal')}</i><div class="lg">${CH.map((c, k) => `<span><u style="background:${S[k]}"></u>${c}</span>`).join('')}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet"><path d="M14 208H326M14 141H326M14 74H326" stroke="${p.line}"/>${cols}</svg></div>
      <div class="v c2"><i>${L('Sales by city', 'Ventas por ciudad')}</i><svg viewBox="0 0 185 240" preserveAspectRatio="xMidYMid meet">${bars}</svg></div>
      <div class="v c3"><i>${L('Products', 'Productos')}</i><table><tr><th>${L('Product', 'Producto')}</th><th>${L('Sales', 'Ventas')}</th><th>${L('Change', 'Cambio')}</th></tr>${row(L('Backpack', 'Mochila'), eur('182K'), dec('+6.2%'), 1)}${row(L('Bottle', 'Botella'), eur('141K'), dec('+3.4%'), 1)}${row(L('Notebook', 'Libreta'), eur('118K'), dec('-2.1%'), 0)}${row(L('Lamp', 'Lámpara'), eur('97K'), dec('+0.8%'), 1)}${row(L('Mug', 'Taza'), eur('64K'), dec('-4.6%'), 0)}</table></div></div>`;
    $('#sw').innerHTML = S.map(s => `<i style="background:${s}"></i>`).join('');
    const YES = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#0e7a5a"/><path d="M6.4 11.4l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>', SEE = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#a8481a"/><path d="M11 5.8v6.4M11 15.7v.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
    const say = [], add = (ok, a, b) => say.push(`<li>${ok ? YES : SEE}<div><b>${a}</b><span>${b}</span></div></li>`), one = x => dec(x.toFixed(1)), low = Math.min(ratio(p.ink, p.card), ratio(p.mut, p.card));
    add(low >= 4.5, L('Text is easy to read', 'El texto se lee bien'), L(`The palest text has a contrast of ${one(low)}. The minimum is 4.5.`, `El texto más claro tiene un contraste de ${one(low)}. El mínimo es 4,5.`));
    if (p.moved) add(false, L('I made your colour ' + (p.dark ? 'lighter' : 'darker'), 'He ' + (p.dark ? 'aclarado' : 'oscurecido') + ' tu color'), L(`${o.color} is hard to see on this background. The charts use ${p.main}.`, `${o.color} cuesta de ver sobre este fondo. Los gráficos usan ${p.main}.`));
    else add(true, L('Your colour stands out', 'Tu color destaca'), L(`Contrast of ${one(ratio(p.main, p.card))} with the background. The minimum for a chart is 3.`, `Contraste de ${one(ratio(p.main, p.card))} con el fondo. El mínimo para un gráfico es 3.`));
    let m = 99, pair = [1, 2]; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const d = apart(S[i], S[j]); if (d < m) m = d, pair = [i + 1, j + 1] }
    add(m >= 9, m >= 9 ? L('Colour-blind people can tell them apart', 'Las personas daltónicas los distinguen') : L(`Colours ${pair[0]} and ${pair[1]} look alike for colour-blind people`, `Los colores ${pair[0]} y ${pair[1]} se parecen para una persona daltónica`), m >= 9 ? L('Checked with the first four chart colours.', 'Comprobado con los cuatro primeros colores de los gráficos.') : L('Try “Distinct”, or write the names on the chart.', 'Prueba “Distintos” o escribe los nombres en el gráfico.'));
    const near = (a, b) => { const x = eye(a, 0), y = eye(b, 0); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }, plain = near(p.main, p.bad) < 12 ? 'bad' : near(p.main, p.good) < 6 ? 'good' : '', clash = plain || (apart(p.main, p.bad) < 9 ? 'bad' : apart(p.main, p.good) < 6 ? 'good' : ''), who = clash === 'bad' ? 'mal' : 'bien';
    add(!clash, clash ? (plain ? L(`Your colour looks like the one for “${clash}”`, `Tu color se parece al de “${who}”`) : L(`Colour-blind people see your colour like “${clash}”`, `Una persona daltónica ve tu color como el de “${who}”`)) : L('Good and bad stay clear', 'Bien y mal se distinguen'), clash ? L('Add an arrow or a sign next to the number, so nobody has to guess.', 'Pon una flecha o un signo junto al número, para que nadie tenga que adivinar.') : L('Your colour can’t be confused with the green or the red.', 'Tu color no se confunde con el verde ni con el rojo.'));
    $('#checks').innerHTML = say.join('');
  };

  /* ---------- what the person chooses. The address keeps it, so a theme can be shared ---------- */
  const o = { color: '#0E7A5A', style: 'lead', mode: 'light', radius: 18, font: 'Segoe UI', name: '' }, f = $('#gen'), auto = () => L('Theme ', 'Tema ') + o.color.slice(1);
  let named = false, P;
  const clean = v => /^#?[0-9a-f]{6}$/i.test(v = v.trim()) ? ('#' + v.replace('#', '')).toUpperCase() : /^#?[0-9a-f]{3}$/i.test(v) ? ('#' + [...v.replace('#', '')].map(x => x + x).join('')).toUpperCase() : null;
  const read = () => { const q = new URLSearchParams(location.hash.slice(1)), c = clean(q.get('c') || ''); if (c) o.color = c; if (['lead', 'distinct', 'tones'].includes(q.get('s'))) o.style = q.get('s'); if (['light', 'dark'].includes(q.get('m'))) o.mode = q.get('m'); if (['0', '8', '18'].includes(q.get('r'))) o.radius = +q.get('r'); const ft = [...$('#font').options].find(x => x.value === q.get('f')); if (ft) o.font = ft.value };
  const go = () => {
    P = make(o); $('#pick').value = o.color.toLowerCase(); if (document.activeElement !== $('#hex')) $('#hex').value = o.color; if (!named) $('#name').value = o.name = auto();
    for (const k of ['style', 'mode', 'radius']) f.elements[k].value = o[k]; $('#font').value = o.font; draw(P, o);
  };
  const mark = () => history.replaceState(null, '', '#' + new URLSearchParams({ c: o.color.slice(1), s: o.style, m: o.mode, r: o.radius, f: o.font })), hit = (n, d) => { try { window.umami && umami.track(n, d) } catch { } };
  let used = false; const change = () => { mark(); go(); if (!used) { used = true; hit('theme started') } };
  $('#pick').addEventListener('input', e => { o.color = e.target.value.toUpperCase(); change() });
  $('#hex').addEventListener('input', e => { const c = clean(e.target.value); if (c && e.target.value.replace('#', '').length === 6) { o.color = c; change() } }); $('#hex').addEventListener('change', e => { const c = clean(e.target.value); if (c) o.color = c; e.target.value = o.color; change() });
  f.addEventListener('change', e => { if (e.target.type === 'radio') { o[e.target.name] = e.target.name === 'radius' ? +e.target.value : e.target.value; change() } }); $('#font').addEventListener('change', e => { o.font = e.target.value; change() });
  $('#name').addEventListener('input', e => { named = !!e.target.value.trim(); o.name = e.target.value.trim() || auto() });
  const chip = (c, box) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-label', L('Use ', 'Usar ') + c); b.onclick = () => { o.color = c; change() }; box.append(b) };
  for (const c of ['#0E7A5A', '#5B2A86', '#D4582A', '#B3123A', '#1F6F8B', '#E0A100']) chip(c, $('#starts'));
  $('#cvd').addEventListener('change', e => { $('#rep').classList.toggle('sim', e.target.checked); $('#sw').style.filter = e.target.checked ? 'url(#deutan)' : '' });
  $('#logo').addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return; const im = new Image(), u = URL.createObjectURL(file), box = $('#found');
    im.onload = () => { const k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true }); k.width = k.height = 80; x.drawImage(im, 0, 0, 80, 80); URL.revokeObjectURL(u);
      const d = x.getImageData(0, 0, 80, 80).data, sum = new Map(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const key = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, s = sum.get(key) || [0, 0, 0, 0]; s[0]++; s[1] += d[i]; s[2] += d[i + 1]; s[3] += d[i + 2]; sum.set(key, s) }
      const all = [...sum.values()].map(s => { const c = '#' + [1, 2, 3].map(i => Math.round(s[i] / s[0]).toString(16).padStart(2, '0')).join('').toUpperCase(), q = lch(c); return { c, w: s[0] * (.15 + q[1] * 6) * (q[0] > .96 || q[0] < .12 ? .05 : 1) } }).sort((a, b) => b.w - a.w), out = [];
      for (const a of all) if (out.length < 5 && a.w > 3 && out.every(q => apart(q, a.c) > 7)) out.push(a.c); if (!out.length) return; box.replaceChildren(); out.forEach(c => chip(c, box)); box.hidden = false; o.color = out[0]; change(); hit('theme from logo') };
    im.onerror = () => { box.hidden = false; box.textContent = L('I can’t read that file. Try a PNG.', 'No puedo leer ese archivo. Prueba con un PNG.') }; im.src = u;
  });
  window.themeOf = x => { const q = { ...o, name: 'Test', ...x }; return theme(make(q), q) };
  $('#save').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(theme(P, o), null, 2)], { type: 'application/json' })); a.download = o.name.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); hit('theme download', { style: o.style, mode: o.mode }) });
  $('#share').addEventListener('click', async e => { mark(); const b = e.currentTarget, t = b.textContent; try { await navigator.clipboard.writeText(location.href); b.textContent = L('Link copied', 'Enlace copiado') } catch { b.textContent = L('Copy it from the address bar', 'Cópialo de la barra de direcciones') } setTimeout(() => b.textContent = t, 2200); hit('theme shared') });
  addEventListener('hashchange', () => { read(); go() }); read(); go();
}
