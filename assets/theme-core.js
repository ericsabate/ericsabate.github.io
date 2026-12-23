/* The engine of the theme generator: colours, contrast, the palette and Microsoft's theme file. No page here. By Eric Sabaté Muga. */
var PBT = (() => {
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
  const seen = EYES.map(() => new Map()), eye = (h, k) => { const c = seen[k]; if (!c.has(h)) { const q = rgb(h), m = EYES[k]; c.set(h, lab([0, 3, 6].map(i => Math.max(0, m[i] * q[0] + m[i + 1] * q[1] + m[i + 2] * q[2])))) } return c.get(h) };
  const gap = (a, b, k = 0) => { const p = eye(a, k), q = eye(b, k); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }, apart = (a, b) => Math.min(...EYES.map((_, k) => gap(a, b, k)));
  const reach = (h, on, min, step) => { let [l, c, u] = lch(h), x = h; while (ratio(x, on) < min && l > .05 && l < .98) x = mix(l += step, c, u); return x };
  const clean = v => /^#?[0-9a-f]{6}$/i.test(v = String(v).trim()) ? ('#' + v.replace('#', '')).toUpperCase() : /^#?[0-9a-f]{3}$/i.test(v) ? ('#' + [...v.replace('#', '')].map(x => x + x).join('')).toUpperCase() : /^#[0-9a-f]{8}$/i.test(v) ? v.slice(0, 7).toUpperCase() : null;

  /* ---------- everything that can be chosen, with its default. null = the tool decides ---------- */
  const DEF = { color: '#0E7A5A', style: 'lead', mode: 'light', pal: null, card: null, canvas: null, ink: null, mut: null, line: null, good: null, mid: null, bad: null,
    font: 'Segoe UI', tfont: '', ts: 13, bs: 10, ns: 28, radius: 18, bar: 3, edge: 'none', pad: 'm', grid: 'solid', labels: 0, legend: 'top', curve: 'straight', lw: 3, table: 'clean', rows: 'm', nav: 'fill', menu: 'side', presets: 1, name: '' };
  const CHOICE = { style: ['lead', 'distinct', 'tones'], mode: ['light', 'dark'], edge: ['none', 'line', 'shadow'], pad: ['s', 'm', 'l'], grid: ['solid', 'dotted', 'none'], labels: [0, 1], legend: ['top', 'right', 'bottom'], curve: ['straight', 'smooth'], lw: [2, 3, 4], table: ['clean', 'striped', 'head'], rows: ['s', 'm', 'l'], nav: ['fill', 'line', 'soft'], menu: ['side', 'top'], presets: [0, 1] };
  const RANGE = { radius: [0, 30], bar: [0, 14], ts: [9, 24], bs: [8, 16], ns: [16, 48] }, INKS = ['card', 'canvas', 'ink', 'mut', 'line', 'good', 'mid', 'bad'];
  const FONTS = ['Segoe UI', 'Arial', 'Calibri', 'Verdana', 'Georgia', 'Tahoma', 'Trebuchet MS', 'Candara', 'Corbel', 'Cambria', 'Constantia', 'DIN', 'Consolas', 'Times New Roman'];

  /* ---------- from one colour, or from your own, to a whole palette ---------- */
  const make = o => {
    o = { ...DEF, ...o }; const dark = o.mode === 'dark', [bl, bc, h] = lch(o.color), n = Math.min(bc, .12) / .12, N = (l, c) => mix(l, c * n, h), st = dark ? .01 : -.01;
    const p = dark ? { card: N(.225, .014), canvas: N(.165, .012), line: N(.33, .014), soft: N(.46, .02), ink: N(.955, .008), mut: N(.76, .016), tip: N(.32, .02), good: '#4FD1A5', bad: '#FF7A59' }
      : { card: '#FFFFFF', canvas: N(.963, .007), line: N(.92, .01), soft: N(.86, .022), ink: N(.225, .03), mut: N(.475, .022), tip: N(.24, .035), good: '#1E7A59', bad: '#C9431C' };
    p.mid = p.soft; for (const k of INKS) if (o[k]) p[k] = o[k];
    const lead = o.pal ? o.pal[0] : o.color;
    p.accent = reach(lead, p.card, 4.5, st); p.main = o.pal ? lead : reach(o.color, p.card, 3, st); p.moved = p.main !== lead.toUpperCase(); p.dark = dark;
    p.on = ratio('#FFFFFF', p.accent) >= 4.5 ? '#FFFFFF' : ratio(p.ink, p.accent) > ratio(p.canvas, p.accent) ? p.ink : dark ? N(.165, .012) : p.ink;
    { const a = rgb(p.card), b = rgb(p.accent), k = dark ? .2 : .13; p.tint = hex(a.map((v, i) => v * (1 - k) + b[i] * k)) }   // the accent, very pale, over the card
    if (o.pal) { p.series = o.pal.slice(); return p }
    const G = [], put = c => G.push(c), away = c => Math.min(...G.map(g => apart(c, g))), best = list => list.sort((a, b) => away(b) - away(a))[0];
    if (o.style === 'tones') {
      const ls = dark ? [.9, .8, .7, .6, .5, .42, .36, .3] : [.34, .43, .52, .61, .69, .77, .84, .9], c = Math.max(bc * .92, .0);
      const T = ls.map((l, i) => mix(l, c * (i > 4 ? .62 : 1), h + (i - 3) * 2)); [2, 5, 0, 4, 1, 6, 3, 7].forEach(i => put(T[i])); if (ratio(p.main, p.card) >= 3) { let k = 0; T.forEach((t, i) => { if (Math.abs(ls[i] - lch(p.main)[0]) < Math.abs(ls[k] - lch(p.main)[0])) k = i }); G[G.indexOf(T[k])] = p.main; G.splice(G.indexOf(p.main), 1); G.unshift(p.main) }
    } else if (o.style === 'distinct') {
      put(p.main); const pool = []; for (let u = 0; u < 360; u += 15) for (const l of dark ? [.62, .74, .86] : [.4, .55, .7]) { const c = mix(l, .135, u); if (ratio(c, p.card) >= 2.2) pool.push(c) } while (G.length < 8) put(best(pool));
    } else {
      put(p.main); const at = (l, c, us) => us.map(u => mix(l, c, u)), cool = bc < .03 || ((h + 360) % 360 > 110 && (h + 360) % 360 < 345), first = list => list.find(x => away(x) >= 11) || best(list);   // a warm partner for a cool brand, and the other way round
      put(first(at(cool ? (dark ? .77 : .73) : (dark ? .72 : .62), cool ? .14 : .085, cool ? [52, 75, 30, 250] : [215, 190, 250, 165]))); const h2 = lch(G[1])[2];
      put(mix(dark ? .88 : .79, Math.max(.06 * n, bc * .5), h)); put(dark ? N(.62, .03) : N(.225, .03)); put(mix(dark ? .62 : .5, .13, h2)); put(p.soft); put(first(at(dark ? .82 : .66, .09, cool ? [230, 95, 340, 20] : [85, 300, 130, 340]))); put(p.mut);
    }
    p.series = G; return p;
  };
  /* the same eight colours on another background: the ones that would vanish move until they show */
  const fit = (pal, card, dark) => pal.map((c, i) => reach(c, card, i ? 1.6 : 3, dark ? .01 : -.01));
  /* a colour that stays apart from the others, close to the one it replaces */
  const replace = (pal, i, card) => { const [, c0, h0] = lch(pal[i]), rest = pal.slice(0, 4).filter((_, k) => k !== i); let top = pal[i], sc = -1; for (let l = .3; l <= .9; l += .05) for (const d of [0, 15, -15, 30, -30, 60, -60, 120, 180]) { const c = mix(l, Math.max(c0, .07), h0 + d); if (ratio(c, card) < 1.9) continue; const s = Math.min(16, ...rest.map(r => apart(c, r))) - Math.abs(d) * .03; if (s > sc) sc = s, top = c } return top };

  /* ---------- Microsoft's file ---------- */
  const PADS = { s: [8, 8, 10, 10], m: [14, 12, 18, 18], l: [20, 18, 26, 26] }, ROWS = { s: 2, m: 6, l: 11 }, LEG = { top: 'Top', right: 'Right', bottom: 'Bottom' };
  const BARS = ['barChart', 'columnChart', 'clusteredBarChart', 'clusteredColumnChart', 'hundredPercentStackedBarChart', 'hundredPercentStackedColumnChart', 'waterfallChart'], LINES = ['lineChart', 'areaChart', 'stackedAreaChart', 'hundredPercentStackedAreaChart', 'lineStackedColumnComboChart', 'lineClusteredColumnComboChart'];
  const WORDS = { en: ['Labels, no axis', 'Quiet', 'Highlighted', 'No box', 'Smooth with shade', 'Striped', 'Strong header', 'Side menu', 'Top tabs', 'Outline', 'Text only'], es: ['Etiquetas sin eje', 'Discreto', 'Destacada', 'Sin caja', 'Suave con sombra', 'Filas alternas', 'Cabecera fuerte', 'Menú lateral', 'Pestañas arriba', 'Solo borde', 'Solo texto'] };
  /* white or dark text over a set of colours: the one that is easier to read on the worst of them */
  const over = (p, list) => { const d = p.dark ? p.canvas : p.ink, low = t => Math.min(...list.map(s => ratio(t, s))); return low('#FFFFFF') >= low(d) ? '#FFFFFF' : d };
  const theme = (p, o, lang = 'en') => {
    o = { ...DEF, ...o }; const c = h => ({ solid: { color: h } }), F = o.font, H = o.tfont || (F === 'Segoe UI' ? 'Segoe UI Semibold' : F), W = WORDS[lang] || WORDS.en, S = 'default', bs = o.bs, w = c('#FFFFFF');
    const [t, b, l, r] = PADS[o.pad], seg = { fontFamily: F, fontSize: bs }, txt = (col, x = {}) => ({ fontColor: c(col), fontFamily: F, ...x });
    const axis = { showAxisTitle: false, labelColor: c(p.mut), ...seg, gridlineColor: c(p.line) }, value = { ...axis, gridlineShow: o.grid !== 'none', gridlineStyle: o.grid === 'dotted' ? 'dotted' : 'solid', gridlineThickness: 1 };
    const legend = { labelColor: c(p.mut), ...seg, showTitle: false, position: LEG[o.legend] }, labels = { show: !!o.labels, color: c(p.ink), ...seg };
    const st = (all, def, over, on, off) => [...(all ? [all] : []), { $id: 'default', ...def }, { $id: 'hover', ...over }, { $id: 'press', ...on }, { $id: 'selected', ...on }, ...(off ? [{ $id: 'disabled', ...off }] : [])];
    const R = Math.min(o.radius, 14), shape = [{ $id: S, tileShape: R ? 'rectangleRoundedByPixel' : 'rectangle', rectangleRoundedCurve: R, roundEdge: R }], none = { show: false }, ON = { show: true }, full = h => ({ fillColor: c(h), transparency: 0 }), clear = { transparency: 100 };
    /* a menu: what is chosen is a full colour, a line or a pale colour */
    const menu = (nav, side) => ({ background: [none], border: [none], dropShadow: [none], title: [none], padding: [{ top: 0, bottom: 0, left: 0, right: 0 }], shape: nav === 'line' ? [{ $id: S, tileShape: 'rectangle', rectangleRoundedCurve: 0, roundEdge: 0 }] : shape,
      fill: st(ON, clear, full(p.line), nav === 'line' ? clear : full(nav === 'fill' ? p.accent : p.tint), clear),
      text: st(ON, txt(p.mut, { fontSize: bs + 1, horizontalAlignment: side ? 'left' : 'center', leftMargin: 14, rightMargin: 14 }), txt(p.ink, { fontSize: bs + 1 }), txt(nav === 'fill' ? p.on : p.accent, { fontSize: bs + 1, bold: true, horizontalAlignment: side ? 'left' : 'center', leftMargin: 14, rightMargin: 14 }), txt(p.soft, { fontSize: bs + 1 })),
      outline: [none], accentBar: nav === 'line' ? [none, ...['press', 'selected'].map($id => ({ $id, show: true, position: side ? 'Left' : 'Bottom', color: c(p.accent), width: 3 }))] : [none], layout: [{ cellPadding: 6 }] });
    const button = kind => { const on = kind === 'full', A = on ? p.on : p.accent, T = (h, x = {}) => txt(h, { fontSize: bs + 1, bold: true, horizontalAlignment: 'center', leftMargin: 12, rightMargin: 12, ...x }), deep = p.dark ? p.ink : mix(Math.max(.12, lch(p.accent)[0] - .12), lch(p.accent)[1], lch(p.accent)[2]), A2 = on ? (p.dark ? p.canvas : '#FFFFFF') : p.accent; return { background: [none], border: [none], dropShadow: [none], title: [none], padding: [{ top: 0, bottom: 0, left: 0, right: 0 }], shape,
      fill: st(ON, on ? full(p.accent) : clear, full(on ? deep : p.tint), full(on ? deep : p.tint), full(p.line)), text: st(ON, T(A), T(A2), T(A2), T(p.mut)), icon: st(null, { lineColor: c(A) }, { lineColor: c(A2) }, { lineColor: c(A2) }, { lineColor: c(p.mut) }),
      outline: kind === 'line' ? [ON, ...['default', 'hover', 'press', 'selected'].map($id => ({ $id, lineColor: c(p.accent), weight: 1 })), { $id: 'disabled', lineColor: c(p.line), weight: 1 }] : [none] } };
    /* tables */
    const grid = k => [{ gridHorizontal: k !== 'striped', gridHorizontalColor: c(p.line), gridHorizontalWeight: 1, gridVertical: false, rowPadding: ROWS[o.rows], outlineColor: c(p.line), outlineWeight: 1 }];
    const heads = k => [{ fontColor: c(k === 'head' ? p.on : p.mut), backColor: c(k === 'head' ? p.accent : p.card), fontFamily: k === 'head' ? H : F, fontSize: bs }];
    const body = k => [{ fontColorPrimary: c(p.ink), fontColorSecondary: c(p.ink), backColorPrimary: c(p.card), backColorSecondary: c(k === 'striped' ? p.canvas : p.card), fontFamily: F, fontSize: bs + 1 }];
    const total = [{ fontColor: c(p.ink), backColor: c(p.card), fontFamily: H, fontSize: bs + 1, bold: true }], tab = k => ({ grid: grid(k), columnHeaders: heads(k), values: body(k), total });
    const mat = k => ({ ...tab(k), rowHeaders: [{ fontColor: c(p.ink), backColor: c(p.card), fontFamily: F, fontSize: bs + 1, showExpandCollapseButtons: true, expandCollapseButtonsColor: c(p.mut) }], subTotals: [{ $id: 'Row', fontColor: c(p.ink), backColor: c(p.card), fontFamily: H, fontSize: bs + 1, bold: true }] });
    /* cards */
    const tile = kind => { const on = kind === 'full', A = on ? p.on : p.mut; return { value: [{ $id: S, fontColor: c(on ? p.on : p.ink), fontFamily: H, fontSize: o.ns }], label: [{ $id: S, fontColor: c(A), fontFamily: F, fontSize: bs + 1, position: 'aboveValue' }],
      referenceLabelTitle: [{ $id: S, titleFontColor: c(A), titleFontFamily: F, titleFontSize: bs }], referenceLabelValue: [{ $id: S, valueFontColor: c(on ? p.on : p.ink), valueFontFamily: H, valueFontSize: bs }],
      outline: [{ $id: S, show: false }], fillCustom: [none, { $id: S, show: false, fillColor: c(on ? p.accent : p.card), transparency: on ? 0 : 100 }], ...(on ? { background: [{ show: true, color: c(p.accent), transparency: 0 }], border: [{ show: true, color: c(p.accent), radius: o.radius, width: 1 }] } : {}), ...(kind === 'bare' ? { background: [none], border: [none], dropShadow: [none] } : {}) } };
    const V = {}, put = (list, x) => list.forEach(k => V[k] = { '*': { ...((V[k] || {})['*'] || {}), ...x } }), pre = (list, name, x) => { if (+o.presets) list.forEach(k => (V[k] = V[k] || { '*': {} })[name] = x) };
    V['*'] = { '*': { background: [{ show: true, color: c(p.card), transparency: 0 }], border: [{ show: true, color: c(o.edge === 'line' || (p.dark && o.edge !== 'shadow') ? p.line : p.card), radius: o.radius, width: 1 }],
      dropShadow: [o.edge === 'shadow' ? { show: true, preset: 'Custom', position: 'Outer', color: c(p.dark ? '#000000' : p.ink), transparency: p.dark ? 55 : 86, shadowBlur: 18, shadowSpread: 1, shadowDistance: 5, angle: 90 } : none],
      title: [{ show: true, fontColor: c(p.ink), fontFamily: H, fontSize: o.ts, titleWrap: true }], subTitle: [{ fontColor: c(p.mut), fontFamily: F, fontSize: bs, titleWrap: true }], divider: [none], padding: [{ top: t, bottom: b, left: l, right: r }],
      visualHeader: [{ show: true, background: c(p.card), border: c(p.card), foreground: c(p.mut), transparency: 0 }],
      visualTooltip: [{ show: true, fontFamily: F, fontSize: bs, transparency: 0, background: c(p.tip), themedBackground: c(p.tip), titleFontColor: w, themedTitleFontColor: w, valueFontColor: w, themedValueFontColor: w, actionFontColor: w }], categoryAxis: [axis], valueAxis: [value], legend: [legend] } };
    V.page = { '*': { background: [{ color: c(p.canvas), transparency: 0 }], outspace: [{ color: c(p.canvas), transparency: 0 }],
      outspacePane: [{ backgroundColor: c(p.card), foregroundColor: c(p.ink), transparency: 0, borderColor: c(p.line), border: true, inputBoxColor: c(p.canvas), checkboxAndApplyColor: c(p.accent), titleSize: bs + 4, headerSize: bs, searchTextSize: bs }],
      filterCard: [{ $id: 'Available', backgroundColor: c(p.card), foregroundColor: c(p.ink), transparency: 0, borderColor: c(p.line), border: true, inputBoxColor: c(p.canvas), textSize: bs }, { $id: 'Applied', backgroundColor: c(p.tint), foregroundColor: c(p.ink), transparency: 0, borderColor: c(p.accent), border: true, inputBoxColor: c(p.card), textSize: bs }] } };
    const bar = { cornerType: o.bar ? 'rounded' : 'square', cornerRadiusUnit: 'pixel', cornerRadius: o.bar, roundOuterCornersOnly: true };
    const inside = { color: c(over(p, p.series.slice(0, 5))), labelPosition: 'InsideCenter' };   // on a stacked bar the number sits on the colour
    put(BARS, { labels: [labels], dataPoint: [bar] }); put(['barChart', 'columnChart', 'hundredPercentStackedBarChart', 'hundredPercentStackedColumnChart'], { labels: [{ ...labels, ...inside }] }); put(LINES, { labels: [labels], lineStyles: [{ lineChartType: o.curve === 'smooth' ? 'smooth' : 'linear', strokeWidth: o.lw, showMarker: false }] });
    put(['clusteredBarChart', 'clusteredColumnChart'], { labels: [{ ...labels, labelPosition: 'OutsideEnd' }] });
    put(['ribbonChart', 'lineStackedColumnComboChart', 'lineClusteredColumnComboChart'], { labels: [labels], dataPoint: [bar] }); put(['scatterChart'], { bubbles: [{ bubbleSize: -10 }] });
    put(['pieChart', 'donutChart'], { labels: [{ show: true, color: c(p.mut), ...seg, labelStyle: 'Category, percent of total', position: 'outside' }], legend: [{ ...legend, show: false }] }); put(['donutChart'], { slices: [{ innerRadiusRatio: 68 }] });
    put(['treemap'], { labels: [{ show: false }], categoryLabels: [{ show: true, color: c(over(p, p.series.slice(0, 6))), ...seg }], legend: [{ ...legend, show: false }] }); put(['funnel'], { labels: [{ show: true, color: c(p.on), ...seg }] });
    put(['waterfallChart'], { sentimentColors: [{ increaseFill: c(p.good), decreaseFill: c(p.bad), totalFill: c(p.main) }], legend: [{ ...legend, show: false }] });
    put(['gauge'], { dataPoint: [{ fill: c(p.main), target: c(p.ink) }], calloutValue: [{ color: c(p.ink), fontFamily: H }], labels: [{ color: c(p.mut), ...seg }], target: [{ color: c(p.ink), ...seg }] });
    put(['kpi'], { indicator: [{ fontFamily: H, fontSize: o.ns }], goals: [{ goalFontColor: c(p.mut), goalFontFamily: F, fontSize: bs }], status: [{ goodColor: c(p.good), neutralColor: c(p.mid), badColor: c(p.bad) }] });
    put(['card'], { labels: [{ color: c(p.ink), fontFamily: H, fontSize: o.ns }], categoryLabels: [{ show: true, color: c(p.mut), ...seg }] }); put(['multiRowCard'], { dataLabels: [{ color: c(p.ink), fontFamily: H, fontSize: bs + 4 }], categoryLabels: [{ color: c(p.mut), ...seg }] });
    put(['cardVisual'], tile('')); put(['tableEx'], tab(o.table)); put(['pivotTable'], mat(o.table));
    put(['slicer'], { items: [{ fontColor: c(p.ink), background: c(p.card), fontFamily: F, textSize: bs + 1 }], header: [{ show: true, fontColor: c(p.ink), fontFamily: H, textSize: bs + 1 }], slider: [{ show: true, color: c(p.accent) }] });
    put(['listSlicer', 'advancedSlicerVisual'], { value: [{ $id: 'default', fontColor: c(p.ink), fontFamily: F, fontSize: bs + 1 }] });
    put(['advancedSlicerVisual'], { fillCustom: [{ $id: 'default', show: true, fillColor: c(p.canvas), transparency: 0 }, { $id: 'hover', show: true, fillColor: c(p.line), transparency: 0 }, { $id: 'selection:selected', show: true, fillColor: c(p.accent), transparency: 0 }], value: [{ $id: 'default', fontColor: c(p.ink), fontFamily: F, fontSize: bs + 1 }, { $id: 'selection:selected', fontColor: c(p.on), fontFamily: F, fontSize: bs + 1, bold: true }], outline: [{ $id: 'default', show: false }], shapeCustomRectangle: [{ $id: S, tileShape: shape[0].tileShape, rectangleRoundedCurve: R }] });
    put(['pageNavigator', 'bookmarkNavigator'], menu(o.nav, o.menu === 'side')); put(['actionButton'], button('full')); put(['textbox', 'shape', 'image'], { background: [none], border: [none], dropShadow: [none], ...{ padding: [{ top: 0, bottom: 0, left: 0, right: 0 }] } });
    put(['decompositionTreeVisual'], { dataBars: [{ positiveBarColor: c(p.main), dataBarColor: c(p.main), negativeBarColor: c(p.bad), dataBarBackgroundColor: c(p.line) }] });
    /* style presets: other looks for the same visual, one click away in the Format pane */
    const bare = { show: false }, loud = x => ({ labels: [{ ...labels, show: true, ...x }], valueAxis: [{ show: false, gridlineShow: false, showAxisTitle: false }] });
    pre(['barChart', 'columnChart', 'lineStackedColumnComboChart', 'lineClusteredColumnComboChart'], W[0], loud(inside)); pre(['clusteredBarChart', 'clusteredColumnChart'], W[0], loud({ labelPosition: 'OutsideEnd' })); pre([...BARS.slice(0, 4), 'lineChart', 'areaChart'], W[1], { valueAxis: [{ show: true, gridlineShow: false, showAxisTitle: false }], legend: [bare] });
    pre(['lineChart'], W[4], { lineStyles: [{ lineChartType: 'smooth', strokeWidth: o.lw, showMarker: false, areaShow: true }] }); pre(['cardVisual'], W[2], tile('full')); pre(['cardVisual'], W[3], tile('bare'));
    pre(['tableEx'], W[5], tab('striped')); pre(['tableEx'], W[6], tab('head')); pre(['pivotTable'], W[5], mat('striped')); pre(['pivotTable'], W[6], mat('head'));
    pre(['pageNavigator', 'bookmarkNavigator'], W[7], { ...menu('fill', 1), layout: [{ orientation: 1, cellPadding: 6 }] }); pre(['pageNavigator', 'bookmarkNavigator'], W[8], { ...menu('line', 0), layout: [{ orientation: 0, cellPadding: 6 }] }); pre(['actionButton'], W[9], button('line')); pre(['actionButton'], W[10], button('text'));
    return { name: o.name || 'Theme', dataColors: p.series, good: p.good, neutral: p.mid, bad: p.bad, maximum: p.main, center: p.soft, minimum: p.line, null: p.soft,
      foreground: p.ink, foregroundNeutralSecondary: p.mut, foregroundNeutralTertiary: p.mut, foregroundDark: p.ink, foregroundNeutralDark: p.ink, foregroundSelected: p.ink, background: p.card, backgroundLight: p.canvas, backgroundNeutral: p.line, tableAccent: p.accent, hyperlink: p.accent, visitedHyperlink: p.accent,
      textClasses: { callout: { fontFace: H, fontSize: o.ns, color: p.ink }, title: { fontFace: H, fontSize: o.ts, color: p.ink }, largeTitle: { fontFace: H, fontSize: o.ts, color: p.ink }, header: { fontFace: H, fontSize: bs + 1, color: p.ink }, label: { fontFace: F, fontSize: bs, color: p.mut } }, visualStyles: V };
  };

  /* ---------- the choices in the address, so that a theme can be shared ---------- */
  const KEY = { color: 'c', style: 's', mode: 'm', radius: 'r', font: 'f', tfont: 'tf', pal: 'p' };
  const pack = o => { const q = new URLSearchParams; for (const k in DEF) { if (k === 'name') continue; if (k === 'color' || String(o[k] ?? '') !== String(DEF[k] ?? '')) q.set(KEY[k] || k, k === 'pal' ? o.pal.map(x => x.slice(1)).join('-') : INKS.includes(k) || k === 'color' ? o[k].slice(1) : o[k]) } return q.toString() };
  const unpack = t => { const q = new URLSearchParams(t), o = {}; for (const k in DEF) { const v = q.get(KEY[k] || k); if (v === null || v === '') continue; if (k === 'pal') { const a = v.split('-').map(clean); if (a.length === 8 && a.every(Boolean)) o.pal = a } else if (k === 'color' || INKS.includes(k)) { const x = clean(v); if (x) o[k] = x } else if (CHOICE[k]) { const x = CHOICE[k].find(y => String(y) === v); if (x !== undefined) o[k] = x } else if (RANGE[k]) { if (/^\d+$/.test(v)) o[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], +v)) } else if (k === 'font' || k === 'tfont') { if (FONTS.includes(v)) o[k] = v } } return o };
  return { rgb, hex, lch, mix, ratio, gap, apart, reach, clean, make, fit, replace, over, theme, pack, unpack, DEF, CHOICE, RANGE, INKS, FONTS, WORDS };
})();
if (typeof module !== 'undefined') module.exports = PBT;
