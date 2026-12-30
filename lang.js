/* Languages. English is the base: fixed text lives in index.html, part text in parts.js and sim.js,
   and the short strings that app.js builds are below. Other languages live in lang-xx.js. */
window.I18N = (() => {
  const KEY = 'engine-lab-lang', LANGS = {
    en: {
      short: 'EN', name: 'English', locale: 'en-US',
      ui: {
        play: 'Play', pause: 'Pause', speed: 'Animation speed', cyl: 'cylinder',
        lead: 'Tap a part on the engine or in this list. Drag to turn the engine, scroll or pinch to zoom.', find: 'Search parts', noMatch: 'No part has that name.', car: 'Your car', undo: 'Undo', reset: 'Reset', presets: 'Ready-made builds', chartShows: 'Chart shows', chartAlt: 'Your build against the standard engine across engine speeds',
        ifFitted: 'if you fit it', allStd: 'All parts standard', changed1: '1 part changed', changedN: '{n} parts changed', more1: 'and 1 more warning', moreN: 'and {n} more warnings', seeWhy: 'See why', fixIt: 'Fix it', fixed: 'Fitted:', warn: 'Warnings', healthy: 'Nothing is overloaded, and the parts work with each other.', versus: 'Against the standard car', mine: 'Parts you changed', noMine: 'Nothing yet. Pick a ready-made build or swap a part in Tune.', revert: 'Back to standard',
        allCats: 'All categories', prevC: 'Previous category', nextC: 'Next category',
        fine: 'Figures come from a simplified physics model of a 1.8 litre, 1,230 kg front-wheel-drive hatchback. They show the direction and rough size of each change. Fuel is in litres per 100 km. A real car will differ. Stability and engine life are scores out of 100, not measurements.',
        'st.Intake': 'Intake', 'st.Compression': 'Compression', 'st.Power': 'Power', 'st.Exhaust': 'Exhaust',
        'm.hp': 'Power', 'm.nm': 'Torque', 'm.t100': '0 to 100 km/h', 'm.top': 'Top speed', 'm.fuel': 'Fuel, everyday', 'm.hard': 'Fuel, flat out', 'm.stab': 'Stability', 'm.life': 'Engine life', 'm.fuelS': 'Fuel',
        'u.hp': 'hp', 'u.rpm': 'rpm',
        'fx.hp': 'hp', 'fx.t100': 's to 100', 'fx.top': 'km/h', 'fx.fuel': 'L fuel', 'fx.stab': 'stability', 'fx.life': 'engine life',
        fitted: 'Fitted:', fittedNow: 'Fitted now', noChange: 'No real change on this build',
        'g.Engine': 'Engine parts', 'g.Car': 'Rest of the car',
        'c.hp': 'Power at each engine speed', 'c.nm': 'Torque at each engine speed', at: 'at', dashed: 'dashed: standard engine', std: 'standard',
        all: 'All parts', prevL: 'Previous part', nextL: 'Next part', watch: 'Watch the animation', fail: 'When it goes wrong', change: 'Change this part', hide: 'Hide it',
        noLib: 'The 3D library did not load. Check your connection and reload. The sidebar still works.',
        noGL: 'This browser could not start 3D graphics (WebGL). Turn on hardware acceleration or try another browser. The sidebar still works.',
        decal: '16 valve  twin cam'
      }
    }, ...window.LANGS
  };
  /* French spacing: a thin space inside large numbers, a fixed space before : ; ! ? and % */
  const space = v => typeof v === 'string' ? v.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f').replace(/ ([:;!?%])/g, '\u00a0$1') : Array.isArray(v) ? v.map(space) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, space(x)])) : v;
  if (LANGS.fr) LANGS.fr = space(LANGS.fr);

  const fixed = [...document.querySelectorAll('[data-i],[data-ia]')], after = [];
  for (const e of fixed) { if (e.dataset.i) LANGS.en.ui[e.dataset.i] ??= e.textContent; if (e.dataset.ia) LANGS.en.ui[e.dataset.ia] ??= e.getAttribute('aria-label'); }
  let lang = 'en', saved = null; try { saved = localStorage.getItem(KEY); } catch { }
  const L = () => LANGS[lang], t = (k, v) => { let s = L().ui[k] ?? LANGS.en.ui[k] ?? k; for (const n in v) s = s.replace(`{${n}}`, v[n]); return s; };
  const boxes = [...document.querySelectorAll('.lang')];
  for (const b of boxes) {
    b.innerHTML = Object.entries(LANGS).map(([k, l]) => `<button data-l="${k}" lang="${k}" aria-label="${l.name}" title="${l.name}">${l.short}</button>`).join('');
    b.onclick = e => { const x = e.target.closest('[data-l]'); if (x) set(x.dataset.l, true); };
  }
  function set(l, keep) {
    if (!LANGS[l]) return; lang = l; document.documentElement.lang = l; if (keep) try { localStorage.setItem(KEY, l); } catch { }
    for (const e of fixed) { if (e.dataset.i) e.textContent = t(e.dataset.i); if (e.dataset.ia) e.setAttribute('aria-label', t(e.dataset.ia)); }
    for (const b of boxes) for (const x of b.children) x.setAttribute('aria-pressed', x.dataset.l === l);
    after.forEach(f => f());
  }
  set(LANGS[saved] ? saved : (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2)).find(x => LANGS[x]) || 'en');

  return {
    t, set, get lang() { return lang; }, onChange: f => after.push(f),
    /* numbers: 6,800 and 6.7 in English, 6 800 and 6,7 in French */
    int: n => Math.round(n).toLocaleString(L().locale), dec: (n, d) => n.toLocaleString(L().locale, { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }),
    group: g => (L().groups || {})[g] || g, preset: p => (L().presets || {})[p.id] || p.name, notes: () => L().notes,
    cat: c => { const x = (L().shop || {})[c.id]; return x ? { name: x[0], why: x[1] } : c; },
    opt: (c, o) => { const x = ((L().shop || {})[c.id] || [])[2]; return x && x[o.id] ? { name: x[o.id][0], text: x[o.id][1] } : o; },
    part: p => { const x = (L().parts || {})[p.id]; return x ? { name: x[0], what: x[1], watch: x[2], fail: x[3], facts: x[4] } : p; }
  };
})();
