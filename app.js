/* Page logic: parts list, part details, sidebar, results. */
{
  const $ = id => document.getElementById(id), { SHOP, STOCK, PRESETS, run, notes } = SIM, KEY = 'engine-lab-build', { t } = I18N;
  const wide = matchMedia('(min-width:1081px)'), stockR = run(STOCK), cache = new Map();
  const sim = b => { const k = SHOP.map(c => b[c.id]).join(); if (!cache.has(k)) { if (cache.size > 400) cache.clear(); cache.set(k, run(b)); } return cache.get(k); };
  const valid = b => { const o = { ...STOCK }; if (b) for (const c of SHOP) if (c.opts.some(x => x.id === b[c.id])) o[c.id] = b[c.id]; return o; };
  let build = { ...STOCK }, past = [], open = null, eng = null, chartKey = 'hp', dockH = 0;

  /* ---- results ---- */
  // [key, unit in the language file or as is, digits, better direction, bar maximum, smallest change worth showing]
  const M = [['hp', 'u.hp', 0, 1, 420, 1], ['nm', 'Nm', 0, 1, 520, 1], ['t100', 's', 1, -1, 14, .1], ['top', 'km/h', 0, 1, 330, 1], ['fuel', 'L', 1, -1, 16, .1], ['hard', 'L', 0, -1, 80, 1], ['stab', '', 0, 1, 100, 1], ['life', '', 0, 1, 100, 1]];
  const val = (m, r) => I18N.dec(r[m[0]], m[2]) + (m[1] ? '\u00a0' + t(m[1]) : ''), delta = (m, a, b) => { const d = +(+a[m[0]].toFixed(m[2]) - +b[m[0]].toFixed(m[2])).toFixed(1); return Math.abs(d) < m[5] - 1e-6 ? null : { d, s: (d > 0 ? '+' : '−') + I18N.dec(Math.abs(d), m[2]), c: d * m[3] > 0 ? 'up' : 'dn' }; };
  function results() {
    const r = sim(build);
    $('metrics').innerHTML = M.map(m => {
      const a = Math.min(100, stockR[m[0]] / m[4] * 100), b = Math.min(100, r[m[0]] / m[4] * 100), d = delta(m, r, stockR), lo = Math.min(a, b), hi = Math.max(a, b);
      const col = d ? `var(--${d.c === 'up' ? 'good' : 'cut'})` : 'var(--bar)', gap = b < a ? `background:repeating-linear-gradient(115deg,${col} 0 2px,transparent 2px 5px)` : `background:${col}`;
      return `<div class="m"><span>${t('m.' + m[0])}</span><span class="t"><i style="left:0;width:${lo}%;background:var(--bar)"></i><i style="left:${lo}%;width:${hi - lo}%;${gap}"></i></span><span class="v">${val(m, r)}</span><span class="d ${d ? d.c : ''}">${d ? d.s : ''}</span></div>`;
    }).join('');
    const [n, ...more] = notes(build, r, I18N.notes(), I18N.int);
    $('notes').innerHTML = `<div class="note ${n.lv === 3 ? 'bad' : ''}"><strong>${n.title}</strong><span>${n.text}${n.fix ? ' ' + n.fix : ''}</span>${more.length ? `<button id="moreN" aria-expanded="false">${t('also')}${more.map(x => x.title.toLowerCase()).join(', ')}</button>` : ''}</div>`;
    const b = $('moreN'); if (b) b.onclick = () => { b.outerHTML = more.map(x => `<span style="margin-top:6px"><strong>${x.title}.</strong> ${x.text}${x.fix ? ' ' + x.fix : ''}</span>`).join(''); };
    $('mini').innerHTML = [0, 4, 6, 7].map(i => { const m = M[i], d = delta(m, r, stockR); return `<div>${t('m.' + m[0] + (m[0] === 'fuel' ? 'S' : ''))}<b>${val(m, r)}</b><em>${d ? d.s : t('standard')}</em></div>`; }).join('');
    $('undo').disabled = !past.length; $('presets').innerHTML = PRESETS.map(p => `<button data-p="${p.id}" aria-pressed="${same({ ...STOCK, ...p.set }, build)}">${I18N.preset(p)}</button>`).join('');
    chart();
  }
  const same = (a, b) => SHOP.every(c => a[c.id] === b[c.id]);

  /* ---- parts sidebar ---- */
  function cats() {
    const cur = sim(build), FX = ['hp', 't100', 'top', 'fuel', 'stab', 'life'];
    $('cats').innerHTML = ['Engine', 'Car'].map(g => `<h3>${t('g.' + g)}</h3>` + SHOP.filter(c => c.group === g).map(c => {
      const now = c.opts.find(o => o.id === build[c.id]), ch = build[c.id] !== STOCK[c.id], on = open === c.id, C = I18N.cat(c);
      return `<section class="cat" id="cat-${c.id}"><button data-c="${c.id}" aria-expanded="${on}"><b>${C.name}</b><span class="${ch ? 'ch' : ''}">${I18N.opt(c, now).name}</span></button>${on ? `<p class="why">${C.why}</p><div class="opts" role="radiogroup" aria-label="${C.name}">${c.opts.map(o => {
        const sel = o.id === build[c.id], O = I18N.opt(c, o); let fx = t('fittedNow');
        if (!sel) { const r = sim({ ...build, [c.id]: o.id }); fx = FX.map(k => { const d = delta(M.find(m => m[0] === k), r, cur); return d ? `<span class="${d.c}">${d.s}\u00a0${t('fx.' + k)}</span>` : ''; }).join('') || t('noChange'); }
        return `<button class="opt" role="radio" aria-checked="${sel}" data-o="${o.id}"><b>${O.name}</b><span>${O.text}</span><span class="fx">${fx}</span></button>`;
      }).join('')}</div>` : ''}</section>`;
    }).join('')).join('');
  }
  function set(next, keep) {
    if (same(next, build)) return; if (!keep) { past.push(build); if (past.length > 60) past.shift(); }
    build = next; try { localStorage.setItem(KEY, JSON.stringify(build)); } catch { } if (eng) eng.setBuild(build); results(); cats(); if (eng && eng.selected) info(eng.selected);
  }
  const partFor = c => { const o = c.opts.find(o => o.id === build[c.id]); return o.part || c.part; };
  $('cats').onclick = e => {
    const h = e.target.closest('[data-c]'), o = e.target.closest('[data-o]');
    if (h) { const id = h.dataset.c; open = open === id ? null : id; cats(); const b = document.querySelector(`[data-c="${id}"]`); b.focus({ preventScroll: true }); if (open) { const c = SHOP.find(c => c.id === id), p = partFor(c); showIn(b); if (eng) { const ok = p && eng.fits(p); ok ? eng.select(p) : eng.select(null); } } }
    if (o) { const c = SHOP.find(c => c.id === open); set({ ...build, [open]: o.dataset.o }); const b = document.querySelector(`[data-o="${o.dataset.o}"]`); if (b) b.focus({ preventScroll: true }); const p = partFor(c); if (eng && p && eng.fits(p) && eng.selected !== p) eng.select(p); }
  };
  function showIn(el) { if (wide.matches) { const s = $('shop'), top = $('shop').querySelector('.res').offsetHeight, y = el.getBoundingClientRect().top - s.getBoundingClientRect().top; if (y < top || y > s.clientHeight - 260) s.scrollTo({ top: s.scrollTop + y - top - 8, behavior: 'smooth' }); } else { const y = el.getBoundingClientRect().top, t = $('stage').offsetHeight + $('mini').offsetHeight; if (y < t || y > innerHeight - 240) scrollTo({ top: scrollY + y - t - 6, behavior: 'smooth' }); } }
  $('presets').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; set({ ...STOCK, ...PRESETS.find(p => p.id === b.dataset.p).set }); if (eng && eng.selected) eng.select(null); };
  $('undo').onclick = () => { const b = past.pop(); if (b) set(b, true); }; $('reset').onclick = () => set({ ...STOCK });

  /* ---- power curve ---- */
  const svg = $('dyno');
  function chart(hx) {
    const W = svg.clientWidth || 340, H = 210, L = 34, R = 12, T = 16, Bm = 26, r = sim(build), k = chartKey, X1 = Math.max(7000, r.s.redline, stockR.s.redline), mx = Math.max(...r.curve.map(c => c[k]), ...stockR.curve.map(c => c[k])), st = mx > 330 ? 100 : 50, Y1 = Math.ceil(mx * 1.05 / st) * st;
    const x = v => L + (v - 1000) / (X1 - 1000) * (W - L - R), y = v => H - Bm - v / Y1 * (H - T - Bm), path = c => 'M' + c.map(p => x(p.rpm).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join('L');
    const pk = r.curve.reduce((a, c) => c[k] > a[k] ? c : a), sp = same(build, STOCK), u = k === 'hp' ? t('u.hp') : 'Nm'; let g = '';
    for (let v = 0; v <= Y1; v += st) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    for (let v = 2000; v <= X1; v += 2000) g += `<text x="${x(v)}" y="${H - 6}" text-anchor="middle">${I18N.int(v)}</text>`;
    g += `<text x="${L - 22}" y="${H - 6}">${t('u.rpm')}</text>`;
    if (!sp) g += `<path d="${path(stockR.curve)}" fill="none" stroke="var(--bar)" stroke-width="2" stroke-dasharray="5 4"/>`;
    g += `<path d="${path(r.curve)}" fill="none" stroke="var(--cut)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(pk.rpm)}" cy="${y(pk[k])}" r="4.5" fill="var(--cut)" stroke="var(--panel)" stroke-width="2"/>`;
    if (hx == null) { const end = x(pk.rpm) > W - 90; g += `<text class="k" x="${x(pk.rpm) + (end ? 4 : 0)}" y="${y(pk[k]) - 10}" text-anchor="${end ? 'end' : 'middle'}">${Math.round(pk[k])} ${u} ${t('at')} ${I18N.int(pk.rpm)}</text>`; if (!sp) { g += `<text x="${x(X1) - 0}" y="${y(0) - 10}" text-anchor="end">${t('dashed')}</text>`; } }
    else { const rpm = Math.max(1000, Math.min(r.s.redline, Math.round((1000 + (hx - L) / (W - L - R) * (X1 - 1000)) / 100) * 100)), a = r.curve.find(c => c.rpm === rpm) || r.curve[r.curve.length - 1], b = stockR.curve.find(c => c.rpm === rpm), px = x(a.rpm), rt = px > W * .55; g += `<line x1="${px}" x2="${px}" y1="${T - 6}" y2="${H - Bm}" stroke="var(--ink)"/><circle cx="${px}" cy="${y(a[k])}" r="4.5" fill="var(--cut)" stroke="var(--panel)" stroke-width="2"/><text class="k" x="${px + (rt ? -8 : 8)}" y="${T + 2}" text-anchor="${rt ? 'end' : 'start'}">${Math.round(a[k])} ${u} ${t('at')} ${I18N.int(a.rpm)} ${t('u.rpm')}</text>${b && !sp ? `<text x="${px + (rt ? -8 : 8)}" y="${T + 19}" text-anchor="${rt ? 'end' : 'start'}">${t('std')} ${Math.round(b[k])} ${u}</text>` : ''}`; }
    svg.innerHTML = g; $('ctitle').textContent = t('c.' + k);
  }
  svg.onpointermove = e => chart(e.clientX - svg.getBoundingClientRect().left); svg.onpointerleave = () => chart();
  $('cseg').onclick = e => { const b = e.target.closest('button'); if (!b) return; chartKey = b.dataset.k; for (const x of $('cseg').children) x.setAttribute('aria-pressed', x === b); chart(); };
  const ro = new ResizeObserver(() => { chart(); layout(); }); ro.observe(svg); ro.observe($('stage'));

  /* ---- part list and details ---- */
  const shown = () => PARTS.filter(p => !p.needs || p.needs(build));
  function list() { const g = {}; shown().forEach(p => (g[p.group] ??= []).push(p)); $('list').innerHTML = Object.entries(g).map(([k, a]) => `<h3>${I18N.group(k)}</h3><ul>${a.map(p => `<li><button data-part="${p.id}">${I18N.part(p).name}</button></li>`).join('')}</ul>`).join(''); }
  function info(id) {
    const p = PARTS.find(p => p.id === id), el = $('info'); $('intro').hidden = $('list').hidden = !!p; el.hidden = !p; if (!p) { list(); return; }
    const c = SHOP.find(c => c.id === p.shop), fitted = c && c.opts.find(o => o.id === build[c.id]), P = I18N.part(p);
    el.innerHTML = `<div class="row"><button data-a="all">${t('all')}</button><span></span><button data-a="prev" aria-label="${t('prevL')}">${t('prev')}</button><button data-a="next" aria-label="${t('nextL')}">${t('next')}</button></div><h2>${P.name}</h2><p>${P.what}</p><p><b>${t('watch')}</b>${P.watch}</p><p><b>${t('fail')}</b>${P.fail}</p><dl>${P.facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}${c ? `<div><dt>${t('fitted')}</dt><dd>${I18N.opt(c, fitted).name}</dd></div>` : ''}</dl><div class="acts">${c ? `<button class="main" data-a="shop">${t('change')}</button>` : ''}<button data-a="hide">${t('hide')}</button></div>`; el.scrollTop = 0;
  }
  $('list').onclick = e => { const b = e.target.closest('[data-part]'); if (b && eng) eng.select(b.dataset.part); };
  $('info').onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || !eng) return; const a = b.dataset.a, L = shown(), i = L.findIndex(p => p.id === eng.selected);
    if (a === 'all') eng.select(null); if (a === 'next') eng.select(L[(i + 1) % L.length].id); if (a === 'prev') eng.select(L[(i + L.length - 1) % L.length].id);
    if (a === 'next' || a === 'prev') $('info').querySelector(`[data-a=${a}]`).focus({ preventScroll: true });
    if (a === 'hide') { eng.hide(eng.selected); $('unhide').hidden = false; }
    if (a === 'shop') { open = L[i].shop; cats(); tab('shop'); requestAnimationFrame(() => showIn($('cat-' + open))); }
  };
  function tab(t) { document.body.dataset.tab = t; for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.t === t); if (!wide.matches) toTabs(); }
  function toTabs() { const y = $('mini').offsetHeight + $('stage').offsetHeight, top = $('tabs').getBoundingClientRect().top; if (top < y) scrollTo({ top: Math.max(0, scrollY + top - y) }); }
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) tab(b.dataset.t); };

  /* ---- stage controls ---- */
  const ST = [['Intake', '#1f8fe8'], ['Compression', '#7a5cf0'], ['Power', '#ff5a14'], ['Exhaust', '#7d746d']];
  $('strokes').innerHTML = ST.map(s => `<button data-s="${s[0]}" style="--c:${s[1]}"><span></span><small></small></button>`).join('');
  const sb = Object.fromEntries([...$('strokes').children].map(b => [b.dataset.s, b])); let lastS = '';
  const strokeText = () => { lastS = ''; for (const n in sb) { const s = t('st.' + n); sb[n].firstElementChild.textContent = s; sb[n].title = t('strokeTip', { s: s.toLowerCase() }); } };
  const rate = v => 1.5 * Math.pow(80, v / 100), playUI = () => { $('play').textContent = t(!eng || eng.playing ? 'pause' : 'play'); };
  function layout() { if (!eng) return; wide.matches ? eng.inset([70, 10, $('dock').offsetHeight + 22, $('inside').offsetWidth]) : eng.inset([54, 0, $('dock').offsetHeight + 12, 0]); }
  $('strokes').onclick = e => { const b = e.target.closest('button'); if (b && eng) { eng.goStroke(b.dataset.s); playUI(); } };
  $('play').onclick = () => { if (eng) { eng.play(!eng.playing); playUI(); } }; $('rate').oninput = e => eng && eng.rate(rate(+e.target.value));
  $('home').onclick = () => { if (eng) { eng.select(null); eng.home(); } }; $('unhide').onclick = () => { eng && eng.showAll(); $('unhide').hidden = true; };
  $('flow').onclick = e => { const v = $('flow').getAttribute('aria-pressed') !== 'true'; $('flow').setAttribute('aria-pressed', v); eng && eng.flow(v); };
  $('modes').onclick = e => { const b = e.target.closest('button'); if (!b || !eng) return; for (const x of $('modes').children) x.setAttribute('aria-pressed', x === b); eng.setMode(b.dataset.m); $('unhide').hidden = true; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && eng && eng.selected) eng.select(null); });

  /* ---- start ---- */
  const paint = () => eng && eng.ground(getComputedStyle(document.documentElement).getPropertyValue('--x') || resolve('--floor'));
  function resolve(v) { const s = document.createElement('i'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; }
  const mo = new MutationObserver(paint); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint);
  function boot(d) {
    let saved = d && d.build; if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { } build = valid(saved); if (d && d.open) open = d.open; else open = 'air';
    if (d && d.lang && d.lang !== I18N.lang) I18N.set(d.lang); strokeText(); tab(d && d.tab || 'shop'); results(); cats(); list();
    const fail = k => { $('wait').dataset.i = k; $('wait').textContent = t(k); };
    if (!window.THREE || !window.createEngine) return fail('noLib');
    const go = () => {
      try {
        eng = createEngine($('gl'), {
          select: id => { info(id); if (!wide.matches && document.body.dataset.tab === 'inside') toTabs(); }, hover: (id, e) => { const tip = $('tip'); tip.hidden = !id; if (id) { const r = $('stage').getBoundingClientRect(); tip.textContent = I18N.part(PARTS.find(p => p.id === id)).name; tip.style.left = Math.min(e.clientX - r.left, r.width - 180) + 'px'; tip.style.top = e.clientY - r.top + 'px'; } },
          frame: () => { const s = eng.strokes(), k = s.map(x => x[1]).join(); if (k === lastS) return; lastS = k; s.forEach(([, n], i) => { sb[n].lastElementChild.innerHTML = `<span class="w">${t('cyl')}</span><span class="n">${t('cylS')}</span> ${i + 1}`; sb[n].setAttribute('aria-current', i === 0); }); }
        });
      } catch (err) { console.error(err); eng = null; return fail('noGL'); }
      layout(); paint(); eng.lettering(t('decal')); eng.rate(rate(+$('rate').value)); eng.start(build); playUI(); dockH = $('dock').offsetHeight; $('wait').hidden = true; window.engine = eng;
    };
    const f = document.fonts && document.fonts.load ? document.fonts.load('700 72px Saira') : Promise.resolve(); Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(go, go);
  }
  I18N.onChange(() => {
    strokeText(); results(); cats(); playUI(); info(eng && eng.selected);
    if (eng) { const h = $('dock').offsetHeight; eng.lettering(t('decal')); layout(); eng.poke(); if (h !== dockH && !eng.selected) eng.home(); dockH = h; }
  });
  const hot = window.claude && window.claude.hot; if (hot) hot.snapshot(() => ({ build, open, tab: document.body.dataset.tab, lang: I18N.lang }));
  hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data || {});
}
