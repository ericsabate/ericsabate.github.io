/* Reads a theme somebody already has: finds what stops the import and what Power BI ignores, and repairs it. By Eric Sabaté Muga. */
var ThemeCheck = (() => {
  const hexOk = v => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v), obj = v => v && typeof v === 'object' && !Array.isArray(v);
  /* a text that is almost JSON: notes, commas at the end, curly quotes */
  const parse = t => {
    t = t.replace(/^\uFEFF/, ''); try { return { json: JSON.parse(t), fixed: false } } catch (e) {
      let s = t.replace(/[\u201C\u201D]/g, '"'), out = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { out += c; if (c === '\\') out += s[++i] || ''; else if (c === '"') q = false } else if (c === '"') q = true, out += c; else if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; out += '\n' } else if (c === '/' && s[i + 1] === '*') i = Math.max(i, s.indexOf('*/', i + 2) + 1 || s.length); else if (c === ',' && /^\s*[}\]]/.test(s.slice(i + 1).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''))) continue; else out += c }
      try { return { json: JSON.parse(out), fixed: true } } catch (x) { const at = /position (\d+)/.exec(e.message), line = at ? t.slice(0, +at[1]).split('\n').length : /line (\d+)/.exec(e.message)?.[1]; return { error: line ? +line : 0 } } } };
  /* K = the rules. stop: Power BI refuses the file. idle: Power BI accepts the line and does nothing with it */
  const check = (json, K) => {
    const stop = [], idle = [], T = JSON.parse(JSON.stringify(json)), S = (path, why, now) => stop.push({ path, why, now }), I = (path, why) => idle.push({ path, why });
    if (!obj(T)) return { stop: [{ path: '', why: 'shape' }], idle, clean: { name: 'Theme' } };
    if (typeof T.name !== 'string' || !T.name.trim()) { S('name', 'missing'); T.name = 'Theme' }
    for (const k of Object.keys(T)) { if (!K.top.includes(k)) { S(k, 'unknown'); delete T[k]; continue }
      if (typeof T[k] === 'string' && !['name', '$schema', 'baseTheme'].includes(k) && !hexOk(T[k])) { const c = PBT.clean(T[k]); S(k, 'colour', c || ''); if (c) T[k] = c; else delete T[k] } }
    if (T.dataColors) { if (!Array.isArray(T.dataColors)) { S('dataColors', 'list'); delete T.dataColors } else T.dataColors = T.dataColors.map((c, i) => { if (hexOk(c)) return c; const x = PBT.clean(c); S(`dataColors ${i + 1}`, 'colour', x || ''); return x }).filter(Boolean) }
    if (obj(T.textClasses)) for (const k of Object.keys(T.textClasses)) { const t = T.textClasses[k]; if (!K.text.includes(k)) { S('textClasses.' + k, 'unknown'); delete T.textClasses[k] } else if (obj(t)) for (const p of Object.keys(t)) { if (!['fontFace', 'fontSize', 'fontWeight', 'color'].includes(p)) { S(`textClasses.${k}.${p}`, 'unknown'); delete t[p] } else if (p === 'fontSize' && typeof t[p] === 'string') { const n = parseFloat(t[p]); S(`textClasses.${k}.${p}`, 'number', n || ''); if (n) t[p] = n; else delete t[p] } } }
    const V = T.visualStyles; if (V !== undefined && !obj(V)) { S('visualStyles', 'shape'); delete T.visualStyles } else if (V) for (const v of Object.keys(V)) {
      const cards = K.cards[v]; if (!cards) { if (!/\d{5}|[0-9A-F]{12}|^PBI_CV/.test(v)) { I(v, 'visual'); delete V[v] } continue }
      if (!obj(V[v])) { S(v, 'shape'); delete V[v]; continue }
      for (const st of Object.keys(V[v])) { const C = V[v][st]; if (!obj(C)) { S(`${v} › ${st}`, 'shape'); delete V[v][st]; continue }
        for (const c of Object.keys(C)) { const at = [v, st, c].filter((x, i) => i !== 1 || x !== '*').join(' › '); if (!(c in cards)) { I(at, 'card'); delete C[c]; continue }
          if (obj(C[c])) { S(at, 'list'); C[c] = [C[c]] } if (!Array.isArray(C[c])) { S(at, 'list'); delete C[c]; continue }
          const P = K.sets[cards[c]], all = { ...K.sets[cards['*']], ...P }; for (const it of C[c]) if (obj(it)) for (const p of Object.keys(it)) { if (p === '$id') continue; const kind = all[p], val = it[p], here = at + ' › ' + p; if (kind === undefined) { I(here, 'property'); delete it[p]; continue }
            if (kind === 'c' && typeof val === 'string') { const x = PBT.clean(val); S(here, 'solid', x || ''); if (x) it[p] = { solid: { color: x } }; else delete it[p] }
            else if (kind === 'n' && typeof val === 'string') { const n = parseFloat(val); S(here, 'number', Number.isNaN(n) ? '' : n); if (Number.isNaN(n)) delete it[p]; else it[p] = n }
            else if (kind === 'b' && typeof val === 'string') { S(here, 'yesno', /^true$/i.test(val)); it[p] = /^true$/i.test(val) }
            else if (Array.isArray(kind) && typeof val !== 'object' && !kind.includes(val)) { const x = kind.find(k => String(k).toLowerCase() === String(val).toLowerCase()); S(here, 'option', x ?? kind.slice(0, 6).join(', ')); if (x !== undefined) it[p] = x; else delete it[p] } } } } }
    return { stop, idle, clean: T };
  };
  /* what the tool can take from it, to go on editing */
  const read = T => {
    const o = {}, one = (v, c, p) => T.visualStyles?.[v]?.['*']?.[c]?.[0]?.[p], col = x => PBT.clean(typeof x === 'string' ? x : x?.solid?.color || ''), put = (k, v) => { if (v) o[k] = v }, tc = T.textClasses || {};
    const D = (T.dataColors || []).map(PBT.clean).filter(Boolean); if (D.length) { const p = D.slice(0, 8), auto = PBT.make({ color: D[0], style: 'distinct' }).series; for (const a of auto) if (p.length < 8 && !p.includes(a)) p.push(a); o.pal = p; o.color = p[0] }
    const card = col(one('*', 'background', 'color')) || col(T.background); put('card', card); if (card) o.mode = PBT.lch(card)[0] < .5 ? 'dark' : 'light'; put('canvas', col(one('page', 'background', 'color')) || col(T.backgroundLight)); put('ink', col(T.foreground) || col(T.firstLevelElements) || col(tc.title?.color)); put('mut', col(T.foregroundNeutralSecondary) || col(T.secondLevelElements) || col(tc.label?.color)); put('good', col(T.good)); put('mid', col(T.neutral)); put('bad', col(T.bad));
    const font = f => { const x = String(f || '').split(',')[0].replace(/'/g, '').trim(), k = PBT.FONTS.find(y => y.toLowerCase() === x.toLowerCase()) || (/^segoe ui/i.test(x) ? 'Segoe UI' : ''); return k }; put('font', font(tc.label?.fontFace)); const tf = font(tc.title?.fontFace || tc.header?.fontFace); if (tf && tf !== (o.font || 'Segoe UI')) o.tfont = tf;
    const lim = (k, n) => { if (typeof n === 'number') o[k] = Math.round(Math.min(PBT.RANGE[k][1], Math.max(PBT.RANGE[k][0], n))) }; lim('ts', one('*', 'title', 'fontSize') ?? tc.title?.fontSize); lim('bs', tc.label?.fontSize); lim('ns', tc.callout?.fontSize); lim('radius', one('*', 'border', 'radius') ?? 0);
    o.edge = one('*', 'dropShadow', 'show') === true ? 'shadow' : one('*', 'border', 'show') === true ? 'line' : 'none'; return o };
  /* the new choices on top of what was there: everything the tool doesn't know stays */
  const join = (base, made) => { const T = JSON.parse(JSON.stringify(base)); for (const k in made) if (k !== 'visualStyles' && k !== 'textClasses' && k !== 'dataColors') T[k] = made[k]; T.dataColors = [...made.dataColors, ...(base.dataColors || []).slice(8)]; T.textClasses = { ...T.textClasses, ...made.textClasses }; const V = T.visualStyles = T.visualStyles || {}; for (const v in made.visualStyles) for (const s in made.visualStyles[v]) { V[v] = V[v] || {}; V[v][s] = { ...(V[v][s] || {}), ...made.visualStyles[v][s] } } return T };
  return { parse, check, read, join };
})();
if (typeof module !== 'undefined') module.exports = ThemeCheck;
