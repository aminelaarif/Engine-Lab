/* Page logic. Three modes share one panel: explore (what parts do), tune (swap parts), results (what it did to the car).
   Explore and tune work the same way: a list, then one item with back, previous and next. */
{
  const $ = id => document.getElementById(id), { SHOP, STOCK, PRESETS, run, notes, repair } = SIM, { t } = I18N, KEY = 'engine-lab-build';
  const narrow = matchMedia('(max-width:899px) and (min-height:521px),(max-width:899px) and (orientation:portrait)'), phone = matchMedia('(max-width:560px)'), mouse = matchMedia('(hover:hover) and (pointer:fine)');
  const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`, cache = new Map(), stockR = run(STOCK);
  const sim = b => { const k = SHOP.map(c => b[c.id]).join(); if (!cache.has(k)) { if (cache.size > 600) cache.clear(); cache.set(k, run(b)); } return cache.get(k); };
  const valid = b => { const o = { ...STOCK }; if (b) for (const c of SHOP) if (c.opts.some(x => x.id === b[c.id])) o[c.id] = b[c.id]; return o; };
  const same = (a, b) => SHOP.every(c => a[c.id] === b[c.id]), changed = b => SHOP.filter(c => b[c.id] !== STOCK[c.id]);
  const optOf = (c, b = build) => c.opts.find(o => o.id === b[c.id]), optName = (c, b) => I18N.opt(c, optOf(c, b)).name;
  let build = { ...STOCK }, past = [], mode = 'explore', part = null, cat = null, eng = null, chartKey = 'hp', find = '', names = !phone.matches, toastT = 0;

  /* ---- numbers ---- */
  // [key, unit in the language file or as is, digits, better direction, bar maximum, smallest change worth showing]
  const M = [['hp', 'u.hp', 0, 1, 420, 1], ['nm', 'Nm', 0, 1, 520, 1], ['t100', 's', 1, -1, 14, .1], ['top', 'km/h', 0, 1, 330, 1], ['fuel', 'L', 1, -1, 16, .1], ['hard', 'L', 0, -1, 80, 1], ['stab', '', 0, 1, 100, 1], ['life', '', 0, 1, 100, 1]], by = k => M.find(m => m[0] === k);
  const pct = (m, r) => Math.min(100, r[m[0]] / m[4] * 100), unit = m => m[1] ? t(m[1]) : '';
  const delta = (m, a, b) => { const d = +(+a[m[0]].toFixed(m[2]) - +b[m[0]].toFixed(m[2])).toFixed(1); return Math.abs(d) < m[5] - 1e-6 ? null : { s: (d > 0 ? '+' : '−') + I18N.dec(Math.abs(d), m[2]), c: d * m[3] > 0 ? 'up' : 'dn' }; };
  const warnings = () => notes(build, sim(build), I18N.notes(), I18N.int).filter(n => n.id !== 'ok');

  /* ---- instrument strip: always shows the build while tuning, and previews an option under the mouse ---- */
  function dash(tryB, label) {
    const el = $('dash'), r = sim(tryB || build), base = tryB ? sim(build) : stockR, n = changed(build).length; el.hidden = mode !== 'tune'; el.classList.toggle('try', !!tryB); if (el.hidden) return;
    el.innerHTML = `<div class="who">${tryB ? label : t('car')}<small>${tryB ? t('ifFitted') : n ? t(n === 1 ? 'changed1' : 'changedN', { n }) : t('allStd')}</small></div>` + ['hp', 'fuel', 'stab', 'life', 't100', 'top'].map((k, i) => {
      const m = by(k), d = delta(m, r, base), a = pct(m, base), b = pct(m, r), lo = Math.min(a, b);
      return `<div class="g ${i > 3 ? 'o' : ''}">${t('m.' + (k === 'fuel' ? 'fuelS' : k))}<b>${I18N.dec(r[k], m[2])}<small>${unit(m)}</small></b><em class="${d ? d.c : ''}">${d ? d.s : ''}</em><span class="t"><i style="left:0;width:${lo}%"></i>${d ? `<i style="left:${lo}%;width:${Math.abs(a - b)}%;background:var(--${d.c === 'up' ? 'good' : 'cut'})"></i>` : ''}<u style="left:${a}%"></u></span></div>`;
    }).join('');
  }
  function alertBar() {
    const w = warnings(), n = w[0], el = $('alert'), c = $('count'); c.hidden = !w.length || mode === 'results'; c.textContent = w.length;
    if (mode !== 'tune' || !n || n.lv < 2) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="alert ${n.lv === 3 ? 'bad' : ''}"><button data-go="results"><b>${n.title}</b>${w.length > 1 ? t(w.length === 2 ? 'more1' : 'moreN', { n: w.length - 1 }) : t('seeWhy')}</button>${repair(build, n.id) ? `<button class="fixit" data-fix="${n.id}">${t('fixIt')}</button>` : ''}</div>`;
  }

  /* ---- panel views ---- */
  const nav = (back, prev, next, title) => `<div class="nav"><button data-a="back" aria-label="${back}">${icon('back')}<span class="bt">${back}</span></button><h2>${title}</h2><button data-a="prev" aria-label="${prev}" title="${prev}">${icon('back')}</button><button data-a="next" aria-label="${next}" title="${next}">${icon('next')}</button></div>`;
  const shown = () => PARTS.filter(p => !p.needs || p.needs(build));
  const VIEWS = {
    list() {
      const q = find.trim().toLowerCase(), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), g = {};
      shown().filter(p => !q || plain(I18N.part(p).name).includes(plain(q))).forEach(p => (g[p.group] ??= []).push(p));
      const body = Object.entries(g).map(([k, a]) => `<h3>${I18N.group(k)}</h3><ul class="two">${a.map(p => `<li><button data-part="${p.id}">${I18N.part(p).name}</button></li>`).join('')}</ul>`).join('') || `<p class="lead" style="margin-top:14px">${t('noMatch')}</p>`;
      return { head: `<div class="find">${icon('find')}<input type="search" id="find" autocomplete="off" placeholder="${t('find')}" aria-label="${t('find')}"></div><p class="lead">${t('lead')}</p>`, body };
    },
    part() {
      const p = PARTS.find(p => p.id === part), P = I18N.part(p), c = SHOP.find(c => c.id === p.shop);
      return nav(t('all'), t('prevL'), t('nextL'), P.name) + `<p class="what">${P.what}</p><div class="pair"><div><h3>${t('watch')}</h3><p>${P.watch}</p></div><div><h3>${t('fail')}</h3><p>${P.fail}</p></div></div><dl class="facts">${P.facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl>${c ? `<p class="why" style="margin-top:0">${t('fitted')} ${optName(c)}</p>` : ''}<div class="acts">${c ? `<button class="btn main" data-cat="${c.id}">${t('change')}</button>` : ''}<button class="btn" data-a="hide">${t('hide')}</button></div>`;
    },
    shop() {
      return `<h3>${t('presets')}</h3><div class="pre">${PRESETS.map(p => `<button data-p="${p.id}" aria-pressed="${same({ ...STOCK, ...p.set }, build)}">${I18N.preset(p)}</button>`).join('')}</div>` + ['Engine', 'Car'].map(g => `<h3>${t('g.' + g)}</h3>` + SHOP.filter(c => c.group === g).map(c => `<button class="row" data-cat="${c.id}"><b>${I18N.cat(c).name}</b><span class="${build[c.id] !== STOCK[c.id] ? 'ch' : ''}">${optName(c)}</span>${icon('next')}</button>`).join('')).join('');
    },
    cat() {
      const c = SHOP.find(c => c.id === cat), C = I18N.cat(c), cur = sim(build);
      return nav(t('allCats'), t('prevC'), t('nextC'), C.name) + `<div class="cb"><p class="why">${C.why}</p><div class="opts" role="radiogroup" aria-label="${C.name}">${c.opts.map(o => {
        const on = o.id === build[c.id], O = I18N.opt(c, o); let fx = `<span>${t('fittedNow')}</span>`;
        if (!on) { const r = sim({ ...build, [c.id]: o.id }); fx = ['hp', 't100', 'top', 'fuel', 'stab', 'life'].map(k => { const d = delta(by(k), r, cur); return d ? `<span class="${d.c}">${d.s}\u00a0${t('fx.' + k)}</span>` : ''; }).join('') || `<span style="grid-column:1/-1">${t('noChange')}</span>`; }
        return `<button class="opt" role="radio" aria-checked="${on}" data-o="${o.id}"><b>${O.name}</b><span>${O.text}</span><span class="fx">${fx}</span></button>`;
      }).join('')}</div></div>`;
    },
    results() {
      const r = sim(build), w = warnings(), mine = changed(build);
      return `<div class="rh"><h2>${t('car')}</h2><button data-a="undo" ${past.length ? '' : 'disabled'}>${t('undo')}</button><button data-a="reset" ${mine.length ? '' : 'disabled'}>${t('reset')}</button></div>` +
        (w.length ? `<h3>${t('warn')}</h3>` + w.map(n => `<div class="warn l${n.lv}"><p><b>${n.title}</b>${n.text}${n.fix ? ' ' + n.fix : ''}</p>${repair(build, n.id) ? `<button class="fixit" data-fix="${n.id}">${t('fixIt')}</button>` : ''}</div>`).join('') : `<p class="why">${t('healthy')}</p>`) +
        `<h3>${t('versus')}</h3>` + M.map(m => { const d = delta(m, r, stockR), a = pct(m, stockR), b = pct(m, r), lo = Math.min(a, b); return `<div class="m"><span>${t('m.' + m[0])}</span><span class="v">${I18N.dec(r[m[0]], m[2])}${m[1] ? '\u00a0' + unit(m) : ''}</span><span class="d ${d ? d.c : ''}">${d ? d.s : ''}</span><span class="t"><i style="left:0;width:${lo}%;background:var(--bar)"></i>${d ? `<i style="left:${lo}%;width:${Math.abs(a - b)}%;background:var(--${d.c === 'up' ? 'good' : 'cut'})"></i>` : ''}<u style="left:${a}%"></u></span></div>`; }).join('') +
        `<div class="ch2"><h3 id="ctitle">${t('c.' + chartKey)}</h3><div class="seg" role="group" aria-label="${t('chartShows')}"><button data-k="hp" aria-pressed="${chartKey === 'hp'}">${t('m.hp')}</button><button data-k="nm" aria-pressed="${chartKey === 'nm'}">${t('m.nm')}</button></div></div><svg id="dyno" role="img" aria-label="${t('chartAlt')}"></svg>` +
        `<h3>${t('mine')}</h3>` + (mine.length ? mine.map(c => `<div class="mine"><p><b>${optName(c)}</b><br><span>${I18N.cat(c).name}</span></p><button data-revert="${c.id}">${t('revert')}</button></div>`).join('') : `<p class="why">${t('noMine')}</p>`) + `<p class="fine">${t('fine')}</p>`;
    }
  };
  const viewName = () => mode === 'explore' ? part ? 'part' : 'list' : mode === 'tune' ? cat ? 'cat' : 'shop' : 'results';
  const keep = {};                               // scroll position of each list
  function render(stay) {
    const v = viewName(), el = $('view'), old = el.dataset.v; if (old) keep[old] = el.scrollTop; const left = el.querySelector('.opts') ? el.querySelector('.opts').scrollLeft : 0, html = VIEWS[v]();
    if (v === 'list') { if (old !== v || !stay) { el.innerHTML = html.head + `<div id="hits">${html.body}</div>`; const f = $('find'); f.value = find; f.oninput = () => { find = f.value; $('hits').innerHTML = VIEWS.list().body; }; f.onfocus = () => sheet('full'); } else $('hits').innerHTML = html.body; } else el.innerHTML = html;
    el.dataset.v = v; el.scrollTop = stay || v === 'list' || v === 'shop' ? keep[v] || 0 : 0;
    if (v === 'cat') { const o = el.querySelector('.opts'); if (stay) o.scrollLeft = left; else { const s = o.querySelector('[aria-checked=true]'); if (s) o.scrollLeft = s.offsetLeft - 16; } }
    if (v === 'results') { chart(); const s = $('dyno'); s.onpointermove = e => chart(e.clientX - s.getBoundingClientRect().left); s.onpointerleave = () => chart(); }
    for (const b of $('tabs').children) b.dataset.t === mode ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    dash(); alertBar(); place(); labels();
  }

  /* ---- moving between modes, parts and categories ---- */
  const partOf = c => { const p = optOf(c).part || c.part; return p && eng && eng.fits(p) ? p : null; };
  const point = id => { if (eng && eng.selected !== id) eng.select(id); };
  function go(m) { mode = m; if (m !== 'tune') cat = null; if (m !== 'explore') part = null; if (narrow.matches) sheet(m === 'explore' && !part ? 'peek' : 'half', true); const had = eng && eng.selected; point(m === 'explore' ? part : null); render(); if (eng && !eng.selected) had ? eng.home() : eng.refit(); hash(); }
  function openPart(id, step) { mode = 'explore'; part = id; cat = null; if (narrow.matches && size !== 'full') sheet(id ? 'half' : 'peek', true); render(); point(id); hash(step); }
  function openCat(id) { mode = 'tune'; cat = id; part = null; if (narrow.matches) sheet(size === 'peek' ? 'half' : size, true); render(); point(id ? partOf(SHOP.find(c => c.id === id)) : null); hash(); }
  /* the browser's back button closes a part or mode; links such as #part-piston open one */
  let own = '';
  function hash(replace) { const h = part ? 'part-' + part : cat ? 'tune-' + cat : mode === 'explore' ? '' : mode; if (location.hash.slice(1) === h) return; own = h; try { replace ? location.replace('#' + h) : location.hash = h; } catch { } }
  function fromHash() { const h = location.hash.slice(1); if (h === own) { own = null; return; } own = null; const [a, b] = [h.split('-')[0], h.split('-').slice(1).join('-')]; if (a === 'part' && shown().some(p => p.id === b)) openPart(b); else if (a === 'tune' && b && SHOP.some(c => c.id === b)) openCat(b); else { part = cat = null; go(a === 'tune' || a === 'results' ? a : 'explore'); } }
  addEventListener('hashchange', fromHash);

  function set(next, { undo = true, say } = {}) {
    if (same(next, build)) return; const old = build; if (undo) { past.push(build); if (past.length > 60) past.shift(); }
    build = next; try { localStorage.setItem(KEY, JSON.stringify(build)); } catch { } if (eng) eng.setBuild(build); if (part && !shown().some(p => p.id === part)) part = null; render(true); if (say) toast(say(old));
  }
  const undo = () => { const b = past.pop(); if (b) set(b, { undo: false }); toast(null); };
  function toast(text) { const el = $('toast'); clearTimeout(toastT); el.hidden = !text; if (text) { el.innerHTML = `<span></span><button>${t('undo')}</button>`; el.firstChild.textContent = text; el.lastChild.onclick = undo; toastT = setTimeout(() => toast(null), 7000); } place(); }
  const step = (list, id, d) => list[(list.indexOf(id) + d + list.length) % list.length];
  $('panel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.id === 'grab') return; const d = b.dataset;
    if (d.part) openPart(d.part); else if (d.cat) openCat(d.cat); else if (d.go) go(d.go);
    else if (d.p) set({ ...STOCK, ...PRESETS.find(p => p.id === d.p).set });
    else if (d.o) { const c = SHOP.find(c => c.id === cat); set({ ...build, [cat]: d.o }); const f = $('view').querySelector(`[data-o="${d.o}"]`); if (f) f.focus({ preventScroll: true }); point(partOf(c)); }
    else if (d.fix) { const x = repair(build, d.fix); if (x) set(x, { say: old => t('fixed') + ' ' + SHOP.filter(c => old[c.id] !== x[c.id]).map(c => optName(c, x)).join(', ') }); }
    else if (d.revert) set({ ...build, [d.revert]: STOCK[d.revert] });
    else if (d.k) { chartKey = d.k; render(true); }
    else if (d.a === 'back') part ? openPart(null) : openCat(null);
    else if (d.a === 'prev' || d.a === 'next') { const n = d.a === 'next' ? 1 : -1; if (part) openPart(step(shown().map(p => p.id), part, n), true); else { cat = step(SHOP.map(c => c.id), cat, n); openCat(cat); } const f = $('view').querySelector(`[data-a=${d.a}]`); if (f) f.focus({ preventScroll: true }); }
    else if (d.a === 'hide') { const id = part; openPart(null); eng && eng.hide(id); $('unhide').hidden = false; }
    else if (d.a === 'undo') undo(); else if (d.a === 'reset') set({ ...STOCK });
  });
  /* preview: hover or keyboard focus on an option shows it in the instrument strip before it is fitted */
  const peekOpt = e => { const o = e.target.closest && e.target.closest('[data-o]'); if (o && !narrow.matches && o.dataset.o !== build[cat]) { const c = SHOP.find(c => c.id === cat); dash({ ...build, [cat]: o.dataset.o }, I18N.opt(c, c.opts.find(x => x.id === o.dataset.o)).name); } else if ($('dash').classList.contains('try')) dash(); };
  $('view').addEventListener('pointerover', e => mouse.matches && peekOpt(e)); $('view').addEventListener('pointerleave', () => mode === 'tune' && dash());
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (narrow.matches && b.dataset.t === mode && !part && !cat) return sheet(size === 'peek' ? 'half' : 'peek'); if (b.dataset.t === mode) { part = cat = null; } go(b.dataset.t); };

  /* ---- sheet on narrow screens: three heights, by drag, tap or keyboard; it never blocks the engine ---- */
  let size = 'peek', px = 0; const H = () => $('app').clientHeight - 60, heights = () => ({ peek: mode === 'tune' ? 126 : 138, half: Math.round(H() * (mode === 'results' ? .52 : cat ? .5 : .46)), full: H() - 58 });
  function sheet(s, quiet) { if (!narrow.matches) return; size = s; px = heights()[s]; $('app').style.setProperty('--sheet', px + 'px'); $('grab').setAttribute('aria-expanded', s !== 'peek'); if (!quiet) { place(); if (s !== 'full') setTimeout(() => eng && eng.refit(), 20); } }
  {
    const g = $('grab'), p = $('panel'); let y0 = null, h0 = 0, moved = 0, last = 0, v = 0;
    g.onpointerdown = e => { y0 = last = e.clientY; h0 = px; moved = v = 0; g.setPointerCapture(e.pointerId); p.classList.add('drag'); };
    g.onpointermove = e => { if (y0 === null) return; v = e.clientY - last; last = e.clientY; moved = Math.max(moved, Math.abs(e.clientY - y0)); px = Math.max(90, Math.min(H() - 40, h0 + y0 - e.clientY)); $('app').style.setProperty('--sheet', px + 'px'); };
    g.onpointerup = g.onpointercancel = () => { if (y0 === null) return; y0 = null; p.classList.remove('drag'); if (moved < 6) return; const hs = heights(), o = ['peek', 'half', 'full'], near = o.reduce((a, b) => Math.abs(hs[b] - px) < Math.abs(hs[a] - px) ? b : a); sheet(Math.abs(v) > 7 ? o[Math.max(0, Math.min(2, o.indexOf(size) + (v < 0 ? 1 : -1)))] : near); };
    g.onclick = () => { if (moved < 6) sheet(size === 'peek' ? 'half' : 'peek'); moved = 0; };
  }
  /* put the strip where it belongs and tell the 3D view how much room is left */
  function place() {
    const n = narrow.matches, d = $('dash'), sp = $('rate'), spot = phone.matches ? document.querySelector('.tools') : $('cycle'); if (sp.parentNode !== spot) spot.append(sp); if (n ? d.parentNode !== $('panel') : d.parentNode !== $('low')) n ? $('grab').after(d) : $('low').append(d); if (!n) $('app').style.removeProperty('--sheet');
    if (!eng) return; const low = $('cycle').offsetHeight + 18 + (n ? px : d.hidden ? 0 : d.offsetHeight); eng.room(phone.matches ? 1.07 : wantLabels() ? n ? 1.3 : 1.1 : 1); eng.inset(n ? [phone.matches ? 104 : 66, 0, Math.min(low, H() - 160), 0] : [70, 0, low, 0]);
  }
  let wasNarrow = narrow.matches;
  function relayout() { if (wasNarrow !== narrow.matches) { wasNarrow = narrow.matches; size = mode === 'explore' && !part ? 'peek' : 'half'; } sheet(size, true); place(); if (eng) { eng.resize(); eng.refit(); } if (mode === 'results') chart(); }
  const ro = new ResizeObserver(relayout);

  /* ---- textbook labels with leader lines ---- */
  let set2 = [], job = 0; const ORDER = ['camIn', 'piston', 'crank', 'flywheel', 'chain', 'rod', 'pan', 'valveIn', 'block', 'exhaust', 'turbo', 'supercharger', 'intercooler', 'cover', 'belt', 'injector', 'throttle', 'head', 'spring', 'waterPump', 'intake', 'coil', 'gasket', 'starter', 'oilFilter', 'camEx', 'valveEx', 'frontCover'];
  const wantLabels = () => eng && names && mode === 'explore' && !part && !(narrow.matches && size === 'full');
  function hideLabels() { job++; $('labels').classList.add('off'); $('lines').classList.add('off'); }
  function labels() { hideLabels(); if (wantLabels() && eng.isStill) findLabels(); }
  function findLabels() {
    if (!wantLabels()) return; const id = ++job, todo = ORDER.filter(k => shown().some(p => p.id === k)), hit = [], cap = phone.matches ? 7 : narrow.matches ? 12 : 16;
    const go2 = () => { if (id !== job) return; const t0 = performance.now(); while (todo.length && performance.now() - t0 < 9) { const k = todo.shift(), i = eng.inSight(k); if (i >= 0) hit.push([k, i]); } if (todo.length && hit.length < cap) requestAnimationFrame(go2); else layLabels(hit.slice(0, cap)); }; go2();
  }
  function layLabels(hit) {
    const W = $('stage').clientWidth, box = $('labels'), top = phone.matches ? 108 : 78, bottom = $('stage').clientHeight - $('low').offsetHeight - (narrow.matches ? px : 0) - 8, right = W - (narrow.matches ? 66 : 74);
    box.innerHTML = hit.map(([k]) => `<button data-part="${k}">${I18N.part(PARTS.find(p => p.id === k)).name}</button>`).join('');
    const L = hit.map(([k, i], n) => { const [x, y] = eng.at(k, i), el = box.children[n]; return { k, i, x, y, el, w: el.offsetWidth, h: el.offsetHeight }; }).filter(l => { const ok = l.y > top - 20 && l.y < bottom + 10 && l.x > 0 && l.x < W; if (!ok) l.el.remove(); return ok; });
    if (phone.matches) {            // small screens: tags right on the parts, only where they do not collide
      const put = [], tools = document.querySelector('.tools').getBoundingClientRect(), hits = (a, b) => a.lx < b.lx + b.w + 4 && b.lx < a.lx + a.w + 4 && a.ly < b.ly + b.h + 4 && b.ly < a.ly + a.h + 4;
      put.push({ lx: tools.left, ly: tools.top, w: tools.width, h: tools.height });
      set2 = L.filter(l => { for (const dy of [-l.h - 12, 14]) { l.lx = Math.max(8, Math.min(W - l.w - 8, l.x - l.w / 2)); l.ly = l.y + dy; if (l.ly > top && l.ly + l.h < bottom && !put.some(p => hits(p, l))) { put.push(l); l.el.className = 'tagged'; l.el.style.transform = `translate(${l.lx}px,${l.ly}px)`; return true; } } l.el.remove(); return false; });
      $('lines').innerHTML = set2.map(() => '<path/><circle r="4.5"/>').join(''); drawLines(); box.classList.remove('off'); $('lines').classList.remove('off'); return;
    }
    const mid = (Math.min(...L.map(l => l.x)) + Math.max(...L.map(l => l.x))) / 2, x0 = Math.min(...L.map(l => l.x)), x1 = Math.max(...L.map(l => l.x)); let out = [];
    for (const side of [-1, 1]) {
      const a = L.filter(l => (l.x < mid ? -1 : 1) === side).sort((p, q) => p.y - q.y), gap = 34, room = Math.max(1, Math.floor((bottom - top) / gap)); while (a.length > room) a.pop().el.remove();
      // keep the right-hand column clear of the air filter
      let y = top; if (side > 0 && eng.mode !== 'ex') { const f = eng.spot(3.05, 4.1, 1.74), g = eng.spot(3.05, 3.75, 1.74); if (f[0] > x1 - 40 && f[0] + 30 > Math.min(right - 120, x1 + 34)) y = Math.max(top, g[1] + 14); }
      for (const l of a) { l.ly = Math.max(y, l.y - 26); y = l.ly + gap; } y = bottom; for (const l of [...a].reverse()) { l.ly = Math.min(l.ly, y - gap); y = l.ly; }
      for (const l of a) { l.side = side; l.lx = side < 0 ? Math.max(8, Math.min(x0 - l.w - 34, l.x - l.w - 30)) : Math.min(right - l.w, Math.max(x1 + 34, l.x + 30)); l.el.className = side < 0 ? 'l' : 'r'; l.el.style.transform = `translate(${l.lx}px,${l.ly}px)`; } out = out.concat(a);
    }
    // on narrow screens a label may not sit on another label's point or on the engine's middle
    set2 = out.filter(l => { const cover = l.side < 0 ? l.lx + l.w > l.x - 6 : l.lx < l.x + 6; if (cover) l.el.remove(); return !cover; });
    $('lines').innerHTML = set2.map(() => '<path/><circle r="4.5"/>').join(''); drawLines(); box.classList.remove('off'); $('lines').classList.remove('off');
  }
  function drawLines() { const s = $('lines').children; set2.forEach((l, n) => { const [x, y] = eng.at(l.k, l.i), ex = l.side < 0 ? l.lx + l.w + 1 : l.lx - 1, ey = l.ly + l.h / 2; if (!s[n * 2]) return; if (l.side) s[n * 2].setAttribute('d', `M${ex} ${ey}h${l.side < 0 ? 12 : -12}L${x} ${y}`); s[n * 2 + 1].setAttribute('cx', x); s[n * 2 + 1].setAttribute('cy', y); }); }
  $('labels').onclick = e => { const b = e.target.closest('[data-part]'); if (b) openPart(b.dataset.part); };

  /* ---- power curve ---- */
  function chart(hx) {
    const svg = $('dyno'); if (!svg) return; const W = svg.clientWidth || 340, H = 220, L = 34, R = 12, T = 22, Bm = 26, r = sim(build), k = chartKey, X1 = Math.max(7000, r.s.redline, stockR.s.redline), mx = Math.max(...r.curve.map(c => c[k]), ...stockR.curve.map(c => c[k])), st = mx > 330 ? 100 : 50, Y1 = Math.ceil(mx * 1.05 / st) * st;
    const x = v => L + (v - 1000) / (X1 - 1000) * (W - L - R), y = v => H - Bm - v / Y1 * (H - T - Bm), path = c => 'M' + c.map(p => x(p.rpm).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join('L');
    const pk = r.curve.reduce((a, c) => c[k] > a[k] ? c : a), sp = same(build, STOCK), u = k === 'hp' ? t('u.hp') : 'Nm'; let g = '';
    for (let v = 0; v <= Y1; v += st) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    for (let v = 2000; v <= X1; v += 2000) g += `<text x="${x(v)}" y="${H - 6}" text-anchor="middle">${I18N.int(v)}</text>`;
    g += `<text x="${L - 22}" y="${H - 6}">${t('u.rpm')}</text>`;
    if (!sp) g += `<path d="${path(stockR.curve)}" fill="none" stroke="var(--bar)" stroke-width="2" stroke-dasharray="5 4"/>`;
    g += `<path d="${path(r.curve)}" fill="none" stroke="var(--cut)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(pk.rpm)}" cy="${y(pk[k])}" r="4.5" fill="var(--cut)" stroke="var(--panel)" stroke-width="2"/>`;
    if (hx == null) { const end = x(pk.rpm) > W - 90; g += `<text class="k" x="${x(pk.rpm) + (end ? 4 : 0)}" y="${y(pk[k]) - 10}" text-anchor="${end ? 'end' : 'middle'}">${Math.round(pk[k])} ${u} ${t('at')} ${I18N.int(pk.rpm)}</text>`; if (!sp) g += `<text x="${x(X1)}" y="${y(0) - 10}" text-anchor="end">${t('dashed')}</text>`; }
    else { const rpm = Math.max(1000, Math.min(r.s.redline, Math.round((1000 + (hx - L) / (W - L - R) * (X1 - 1000)) / 100) * 100)), a = r.curve.find(c => c.rpm === rpm) || r.curve[r.curve.length - 1], b = stockR.curve.find(c => c.rpm === rpm), px = x(a.rpm), rt = px > W * .55; g += `<line x1="${px}" x2="${px}" y1="${T - 6}" y2="${H - Bm}" stroke="var(--ink)"/><circle cx="${px}" cy="${y(a[k])}" r="4.5" fill="var(--cut)" stroke="var(--panel)" stroke-width="2"/><text class="k" x="${px + (rt ? -8 : 8)}" y="${T + 2}" text-anchor="${rt ? 'end' : 'start'}">${Math.round(a[k])} ${u} ${t('at')} ${I18N.int(a.rpm)} ${t('u.rpm')}</text>${b && !sp ? `<text x="${px + (rt ? -8 : 8)}" y="${T + 19}" text-anchor="${rt ? 'end' : 'start'}">${t('std')} ${Math.round(b[k])} ${u}</text>` : ''}`; }
    svg.innerHTML = g;
  }

  /* ---- four-stroke timeline ---- */
  const ST = [['Intake', '#1f8fe8'], ['Compression', '#7a5cf0'], ['Power', '#ff5a14'], ['Exhaust', '#7d746d']], RATES = [[.35, '⅓×'], [1, '1×'], [2.5, '2×'], [6, '5×']]; let rate = 1, lastS = '';
  ST.forEach(([n, c]) => { const i = document.createElement('i'); i.dataset.s = n; i.style.setProperty('--c', c); i.innerHTML = '<span></span><small></small>'; $('track').insertBefore(i, $('scrub')); });
  const seg = Object.fromEntries([...$('track').querySelectorAll('i')].map(i => [i.dataset.s, i]));
  function cycleText() {
    lastS = ''; for (const n in seg) seg[n].firstChild.textContent = t('st.' + n); const p = !eng || eng.playing; $('play').innerHTML = icon(p ? 'pause' : 'play'); $('play').setAttribute('aria-label', t(p ? 'pause' : 'play')); $('play').title = t(p ? 'pause' : 'play');
    $('rate').textContent = RATES[rate][1]; $('rate').title = t('speed'); $('rate').setAttribute('aria-label', t('speed') + ' ' + RATES[rate][1]);
    for (const b of document.querySelectorAll('.tools button:not(#rate)')) b.setAttribute('aria-label', b.lastElementChild.textContent);
  }
  $('scrub').oninput = e => { if (!eng) return; if (eng.playing) { eng.stop(); cycleText(); } eng.setTheta((+e.target.value + 360) % 720); };
  $('play').onclick = () => { if (eng) { eng.play(!eng.playing); cycleText(); } };
  $('rate').onclick = () => { rate = (rate + 1) % RATES.length; eng && eng.rate(RATES[rate][0] * 11); cycleText(); };
  function tick() {
    const p = (eng.theta + 360) % 720; $('head').style.left = p / 7.2 + '%'; if (document.activeElement !== $('scrub') || eng.playing) $('scrub').value = p;
    const s = eng.strokes(), k = s.map(x => x[1]).join(); if (k !== lastS) { lastS = k; s.forEach(([, n], i) => { seg[n].lastChild.textContent = `${t('cyl')} ${i + 1}`; seg[n].toggleAttribute('data-on', i === 0); if (!i) $('scrub').setAttribute('aria-valuetext', t('st.' + n)); }); }
    if (set2.length && !$('lines').classList.contains('off')) drawLines();
  }

  /* ---- view tools ---- */
  $('views').onclick = e => { const b = e.target.closest('button'); if (!b || !eng) return; for (const x of $('views').children) x.setAttribute('aria-pressed', x === b); $('unhide').hidden = true; eng.setMode(b.dataset.m); if (part) openPart(null); };
  $('home').onclick = () => { if (!eng) return; if (part) openPart(null); else if (cat) openCat(null); eng.home(); };
  $('unhide').onclick = () => { eng && eng.showAll(); $('unhide').hidden = true; labels(); };
  $('flow').onclick = () => { const v = $('flow').getAttribute('aria-pressed') !== 'true'; $('flow').setAttribute('aria-pressed', v); eng && eng.flow(v); };
  $('names').onclick = () => { names = !names; $('names').setAttribute('aria-pressed', names); place(); if (eng && !eng.selected) eng.refit(); labels(); };
  $('names').setAttribute('aria-pressed', names);
  addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName) && e.key !== 'Escape') return; if (e.key === 'Escape') { if (part) openPart(null); else if (cat) openCat(null); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); } });

  /* ---- start ---- */
  function resolve(v) { const s = document.createElement('i'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; }
  const paint = () => eng && eng.ground(resolve('--floor'));
  const mo = new MutationObserver(paint); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint);
  I18N.onChange(() => { cycleText(); $('view').dataset.v = ''; render(); toast(null); if (eng) { eng.lettering(t('decal')); eng.poke(); } });
  function boot(d) {
    let saved = d && d.build; if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { } build = valid(saved); if (d && d.lang && d.lang !== I18N.lang) I18N.set(d.lang);
    if (d && d.mode) { mode = d.mode; part = d.part; cat = d.cat; } sheet(mode === 'explore' && !part ? 'peek' : 'half', true); cycleText(); render();
    const fail = k => { $('wait').dataset.i = k; $('wait').textContent = t(k); };
    if (!window.THREE || !window.createEngine) return fail('noLib');
    const go3 = () => {
      try {
        eng = createEngine($('gl'), {
          pick: id => { if (mode !== 'explore' && id) { const p = PARTS.find(p => p.id === id), c = SHOP.find(c => partOf(c) === id) || SHOP.find(c => c.id === p.shop); if (c) return openCat(c.id); return openPart(id); } if (id) openPart(id); else if (part) openPart(null); else if (cat) openCat(null); else if (narrow.matches && size !== 'peek') sheet('peek'); },
          hover: (id, e) => { const tip = $('tip'); tip.hidden = !id; if (id) { const r = $('stage').getBoundingClientRect(); tip.textContent = I18N.part(PARTS.find(p => p.id === id)).name; tip.style.left = Math.min(e.clientX - r.left, r.width - 180) + 'px'; tip.style.top = e.clientY - r.top + 'px'; } },
          move: () => { eng.isStill = false; hideLabels(); }, still: () => { eng.isStill = true; findLabels(); }, frame: () => tick()
        });
      } catch (err) { console.error(err); eng = null; return fail('noGL'); }
      paint(); eng.lettering(t('decal')); eng.rate(RATES[rate][0] * 11); place(); eng.start(build); cycleText(); $('wait').hidden = true; window.engine = eng; ro.observe($('stage')); if (part || cat) render(); if (location.hash.length > 1) fromHash(); else if (part) point(part);
    };
    const f = document.fonts && document.fonts.load ? document.fonts.load('700 72px Saira') : Promise.resolve(); Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(go3, go3);
  }
  const hot = window.claude && window.claude.hot; if (hot) hot.snapshot(() => ({ build, mode, part, cat, lang: I18N.lang }));
  hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data || {});
}
