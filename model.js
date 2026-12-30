/* The 3D engine. 1 unit = 10 cm. x runs along the crankshaft (timing chain at -x, flywheel at +x),
   y is up, +z is the intake side, -z the exhaust side. Everything is generated in code. */
window.createEngine = function (canvas, on) {
  const { PI, sin, cos, sqrt, abs, max, min, atan2, floor } = Math, D2R = PI / 180, V3 = THREE.Vector3;
  THREE.ColorManagement.legacyMode = false;
  const small = matchMedia('(max-width:700px)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !small; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 120);
  const ctl = new THREE.OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .08, minDistance: 2.2, maxDistance: 34, maxPolarAngle: PI * .62, enablePan: true, rotateSpeed: .8 });

  /* ---------- light: a workshop with long softboxes, baked to an environment map ---------- */
  {
    const env = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m);
    };
    box(30, 16, 30, 0, 4, 0, '#8fa3ac', .55); box(30, .2, 30, 0, -3.8, 0, '#5b6a70', .5);
    box(12, .1, 2.2, 0, 11, 5, '#ffffff', 9); box(12, .1, 2.2, 0, 11, -4, '#ffffff', 6);
    box(.1, 7, 3, -14, 4, 5, '#ffffff', 5); box(.1, 6, 3, 14, 3, -2, '#e8f4ff', 4); box(5, 5, .1, 5, 4, 14, '#ffffff', 3);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .02).texture; pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff6ea', 1.9); sun.position.set(-5, 11, 8);
  sun.castShadow = !small; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 2, far: 28 }); scene.add(sun);
  const back = new THREE.DirectionalLight('#dff0ff', .7); back.position.set(6, 5, -9); scene.add(back);
  const fire = new THREE.PointLight('#ff7a2a', 0, 3.2, 2); scene.add(fire);

  /* ---------- materials: one copy per part so a part can be highlighted or faded alone ---------- */
  const grain = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 2.2); return t;
  })();
  const SPEC = {
    alu: ['#c6cacb', .82, .42, 1], aluDark: ['#8f989c', .8, .5, 1], iron: ['#6b7174', .78, .5, 1], steel: ['#dadfe0', .96, .2], steelDark: ['#80888c', .92, .34],
    cut: ['#f04a1d', 0, .55], cutBlue: ['#12a19a', 0, .6], bronze: ['#c98f42', .9, .3], copper: ['#c96f42', .9, .32], black: ['#22282b', .15, .62], crackle: ['#262d31', .35, .62, 1],
    rubber: ['#1b1f21', 0, .82], ceramic: ['#f4f3ee', 0, .28], white: ['#eef0ee', 0, .5], titan: ['#b3a58d', .9, .3], heat: ['#8a6f8e', .95, .24], forged: ['#aeb4b6', .92, .26],
    glass: ['#ffffff', .1, .12, 0, .2], oil: ['#b8730a', .1, .12, 0, .82], paper: ['#e6d3a8', 0, .8], red: ['#d8371a', .1, .45], brass: ['#d6ab52', .9, .28]
  };
  const parts = {}, mats = [];
  function part(id) {
    if (!parts[id]) { const g = new THREE.Group(); g.name = id; scene.add(g); parts[id] = { id, g, m: {}, full: new THREE.Group(), cut: new THREE.Group(), any: new THREE.Group(), op: 1, want: 1, glow: 0, ex: new V3(), off: new V3() }; g.add(parts[id].full, parts[id].cut, parts[id].any); }
    return parts[id];
  }
  function mat(p, name) {
    if (p.m[name]) return p.m[name];
    const [c, me, ro, bump, op] = SPEC[name];
    const m = new THREE.MeshStandardMaterial({ color: c, metalness: me, roughness: ro, side: name === 'glass' || ['exhaust', 'throttle', 'intercooler', 'waterPump'].includes(p.id) ? THREE.DoubleSide : THREE.FrontSide });
    if (bump) { m.bumpMap = grain; m.bumpScale = .004; }
    m.userData.base = op || 1; if (op) { m.transparent = true; m.depthWrite = false; }
    mats.push(m); return p.m[name] = m;
  }
  const add = (id, geo, name, to) => {
    const p = part(id), m = new THREE.Mesh(geo, mat(p, name)); m.userData.part = id;
    m.castShadow = m.receiveShadow = !SPEC[name][4]; if (SPEC[name][4]) m.renderOrder = 1; (to || p.any).add(m); return m;
  };

  /* ---------- geometry helpers ---------- */
  const merge = list => {
    const P = [], N = [], U = [];
    for (let g of list) { if (g.index) g = g.toNonIndexed(); const a = g.attributes; P.push(a.position.array); N.push(a.normal.array); U.push(a.uv ? a.uv.array : new Float32Array(a.position.count * 2)); }
    const cat = (a, n) => { const o = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return new THREE.BufferAttribute(o, n); };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', cat(P, 3)); g.setAttribute('normal', cat(N, 3)); g.setAttribute('uv', cat(U, 2)); return g;
  };
  const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
  const box = (x0, x1, y0, y1, z0, z1) => at(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cyl = (r, h, ax = 'y', seg = 40, r2 = r, open = false) => { const g = new THREE.CylinderGeometry(r2, r, h, seg, 1, open); if (ax === 'x') g.rotateZ(-PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g; };
  const lathe = (pts, ax = 'y', seg = 48) => { let ar = 0; for (let i = 1; i < pts.length; i++) ar += (pts[i][0] + pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1]); if (ar < 0) pts = pts.slice().reverse(); const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); if (ax === 'x') g.rotateZ(-PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g; };
  const poly = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };
  const rr = (x0, y0, x1, y1, r, S = THREE.Shape) => { const s = new S(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, PI / 2, PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5); return s; };
  const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, PI * 2, true); return p; };
  const ext = (s, d, bev = 0, seg = 20) => at(new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: seg }), 0, 0, bev);
  const exX = (s, x0, x1, b, seg) => at(ext(s, x1 - x0, b, seg).rotateY(PI / 2), x0, 0, 0);     // shape axes: (-z, y)
  const exY = (s, y0, y1, b, seg) => at(ext(s, y1 - y0, b, seg).rotateX(-PI / 2), 0, y0, 0);    // shape axes: (x, -z)
  const exZ = (s, z0, z1, b, seg) => at(ext(s, z1 - z0, b, seg), 0, 0, z0);
  const face = (list, z = .004) => merge(list.map(([x0, x1, y0, y1]) => at(new THREE.PlaneGeometry(x1 - x0, y1 - y0), (x0 + x1) / 2, (y0 + y1) / 2, z)));
  const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])), false, 'catmullrom', .5);
  const tube = (pts, r, seg = 40, taper) => {
    const c = pts.getPointAt ? pts : curve(pts), g = new THREE.TubeGeometry(c, seg, r, 14, false);
    if (taper) { const a = g.attributes.position, q = new V3(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const k = taper(i / seg); for (let j = 0; j <= 14; j++) { const n = i * 15 + j; a.setXYZ(n, q.x + (a.getX(n) - q.x) * k, q.y + (a.getY(n) - q.y) * k, q.z + (a.getZ(n) - q.z) * k); } } g.computeVertexNormals(); }
    return g;
  };
  const gear = (r, n, h, d, bore = 0, smooth = 0) => {        // toothed disc, axis x, centred
    const s = new THREE.Shape(), k = smooth ? 14 : 6;
    for (let i = 0; i < n * k; i++) { const a = i / (n * k) * PI * 2, u = (i % k) / k; const e = smooth ? (1 + cos(a * n)) / 2 : (u < .2 ? 0 : u < .4 ? 1 : u < .7 ? 1 : 0); const R = r + h * e; i ? s.lineTo(R * cos(a), R * sin(a)) : s.moveTo(R * cos(a), R * sin(a)); }
    s.closePath(); if (bore) s.holes.push(hole(0, 0, bore)); return exX(s, -d / 2, d / 2);
  };
  const bolts = (list, r = .055, h = .06) => merge(list.map(([x, y, z, ax]) => at(cyl(r, h, ax || 'y', 6), x, y, z)));

  /* ---------- dimensions ---------- */
  const CX = [-1.59, -.53, .53, 1.59], WALL = [-1.06, 0, 1.06], END = 2.15, B = .405, DECK = 2.15, ROD = 1.40, PIN_TOP = 1.835, OFF = [0, 540, 180, 360];
  const VA = 18 * D2R, VZ = .19, VX = .175, VY = 2.27, STEM = .88, CAMD = STEM + .14 + .16, CAMY = VY + CAMD * cos(VA), CAMZ = VZ + CAMD * sin(VA), CB = .16;
  let throwR = .4365;

  /* ---------- block ---------- */
  function halfDeck(zb, y0, y1, r = B) {      // back half plate with semicircle notches at the cylinders, seen from +z
    const s = new THREE.Shape(); s.moveTo(-END, 0);
    for (const x of CX) { s.lineTo(x - r, 0); s.absarc(x, 0, r, PI, 0, true); }
    s.lineTo(END, 0); s.lineTo(END, zb); s.lineTo(-END, zb); s.closePath(); return exY(s, y0, y1, 0, 28);
  }
  const fullDeck = (zb, y0, y1, bev, r = B) => { const s = rr(-END, -zb, END, zb, .1); CX.forEach(x => s.holes.push(hole(x, 0, r))); return exY(s, y0, y1, bev, 28); };
  const ringY = (x0, x1, z, t, y0, y1, cut, bev = 0) => {
    if (cut) return exY(poly([[x0, 0], [x0, z], [x1, z], [x1, 0], [x1 - t, 0], [x1 - t, z - t], [x0 + t, z - t], [x0 + t, 0]]), y0, y1);
    const s = rr(x0, -z, x1, z, .1); s.holes.push(rr(x0 + t, -z + t, x1 - t, z - t, .06, THREE.Path)); return exY(s, y0, y1, bev);
  };
  const deckFaces = (y0, y1, r = B) => { const e = [-END]; CX.forEach(x => e.push(x - r, x + r)); e.push(END); const o = []; for (let i = 0; i < e.length; i += 2) o.push([e[i], e[i + 1], y0, y1]); return o; };
  {
    const p = part('block'), saddle = (half) => { const s = new THREE.Shape(); if (half) { s.moveTo(.215, 0); s.lineTo(.84, 0); s.lineTo(.84, .72); s.lineTo(0, .72); s.lineTo(0, .215); s.absarc(0, 0, .215, PI / 2, 0, true); } else { s.moveTo(.215, 0); s.lineTo(.84, 0); s.lineTo(.84, .72); s.lineTo(-.84, .72); s.lineTo(-.84, 0); s.lineTo(-.215, 0); s.absarc(0, 0, .215, PI, 0, true); } return s; };
    const cap = half => { const s = new THREE.Shape(); s.moveTo(.215, 0); s.lineTo(.4, 0); s.lineTo(.36, -.36); if (half) { s.lineTo(0, -.36); s.lineTo(0, -.215); s.absarc(0, 0, .215, -PI / 2, 0); } else { s.lineTo(-.36, -.36); s.lineTo(-.4, 0); s.lineTo(-.215, 0); s.absarc(0, 0, .215, PI, PI * 2); } return s; };
    const MB = [-2.07, ...WALL, 2.07];
    const ribs = side => [-1.06, 0, 1.06].map(x => box(x - .035, x + .035, .8, 2.05, side * .66, side * .74)).concat([box(-2.1, 2.1, 1.98, 2.1, side * .66, side * .72)], CX.map(x => at(cyl(.15, .06, 'z', 28), x, 1.45, side * .68)), [-1.6, -.8, 0, .8, 1.6].map(x => box(x - .03, x + .03, -.1, .68, side * .95, side * 1.0)));
    const f = p.full, c = p.cut;
    add('block', merge([fullDeck(.66, .78, DECK, .02), fullDeck(.95, .70, .78, 0), ringY(-END, END, .95, .13, -.15, .70, false), ringY(-END - .04, END + .04, 1.02, .16, -.21, -.15, false), ...MB.map(x => exX(saddle(0), x - .08, x + .08)), ...ribs(1), ...ribs(-1)]), 'alu', f);
    add('block', merge(MB.map(x => exX(cap(0), x - .08, x + .08, .01))), 'iron', f);
    add('block', merge(CX.map(x => at(cyl(B - .002, DECK - .78, 'y', 48, B - .002, true), x, (DECK + .78) / 2, 0))), 'steel', f).material.side = THREE.DoubleSide;
    add('block', merge([halfDeck(.66, .78, DECK), halfDeck(.95, .70, .78), ringY(-END, END, .95, .13, -.15, .70, true), ringY(-END - .04, END + .04, 1.02, .16, -.21, -.15, true), ...MB.map(x => exX(saddle(1), x - .08, x + .08)), ...ribs(-1)]), 'alu', c);
    add('block', merge(MB.map(x => exX(cap(1), x - .08, x + .08))), 'iron', c);
    add('block', merge(CX.map(x => at(new THREE.CylinderGeometry(B - .002, B - .002, DECK - .78, 32, 1, true, PI / 2, PI), x, (DECK + .78) / 2, 0))), 'steel', c);
    add('block', face([...deckFaces(.70, DECK), ...MB.map(x => [x - .08, x + .08, .215, .70]), ...MB.map(x => [x - .08, x + .08, -.36, -.215]), [-END, -END + .13, .215, .7], [END - .13, END, .215, .7]]), 'cut', c);
    add('block', face([[-1.115, -1.005, 1.05, 2.02], [-.055, .055, 1.05, 2.02], [1.005, 1.115, 1.05, 2.02], [-2.1, -2.03, 1.05, 2.02], [2.03, 2.1, 1.05, 2.02]], .008), 'cutBlue', c);
    add('block', bolts([-1.9, -.95, 0, .95, 1.9].map(x => [x, -.1, -.99])), 'steelDark');
  }
  /* head gasket */
  {
    const p = part('gasket'), ringS = (x, half) => at(half ? new THREE.TorusGeometry(B + .02, .014, 8, 40, PI).rotateX(-PI / 2) : new THREE.TorusGeometry(B + .02, .014, 8, 60).rotateX(PI / 2), x, DECK + .035, 0);
    add('gasket', fullDeck(.66, DECK, DECK + .035, 0, B + .01), 'copper', p.full); add('gasket', merge(CX.map(x => ringS(x))), 'steel', p.full);
    add('gasket', halfDeck(.66, DECK, DECK + .035, B + .01), 'copper', p.cut); add('gasket', merge(CX.map(x => ringS(x, 1))), 'steel', p.cut);
  }
  /* cylinder head */
  {
    const p = part('head'), H0 = DECK + .04, H1 = 3.05, Z = .86;
    const walls = z1 => [...WALL.map(x => box(x - .1, x + .1, H0 + .1, H1, -Z + .1, z1)), box(-END, -END + .14, H0 + .1, H1, -Z + .1, z1), box(END - .14, END, H0 + .1, H1, -Z + .1, z1)];
    const tower = z => [-2.08, ...WALL, 2.08].map(x => box(x - .07, x + .07, H1, CAMY, z - .12, z + .12)), caps = z => merge([-2.08, ...WALL, 2.08].map(x => at(cyl(.135, .13, 'x', 24), x, CAMY, z)));
    const lug = s => CX.map(x => box(x - .3, x + .3, 2.42, 2.86, s * Z, s * (Z + .06)));
    add('head', merge([fullDeck(Z, H0, H0 + .1, 0, B - .01), ringY(-END, END, Z, .13, H0 + .1, H1, false), ...walls(Z - .1), ...tower(CAMZ), ...tower(-CAMZ), ...lug(1), ...lug(-1), ...CX.map(x => at(cyl(.13, .75, 'y', 24, .13, true), x, 2.68, 0))]), 'alu', p.full);
    add('head', caps(-CAMZ), 'aluDark'); add('head', caps(CAMZ), 'aluDark', p.full);
    add('head', merge([halfDeck(Z, H0, H0 + .1, B - .01), box(-END, END, H0 + .1, H1, -Z, -Z + .12), ...walls(0), ...tower(-CAMZ), ...lug(-1)]), 'alu', p.cut);
    add('head', face([...deckFaces(H0, H0 + .1, B - .01), ...WALL.map(x => [x - .1, x + .1, H0 + .1, H1]), [-END, -END + .14, H0 + .1, H1], [END - .14, END, H0 + .1, H1]]), 'cut', p.cut);
    const seats = merge(CX.flatMap(x => [1, -1].flatMap(s => [-VX, VX].map(dx => at(new THREE.TorusGeometry(s > 0 ? .152 : .134, .016, 8, 28).rotateX(PI / 2).rotateX(s * VA), x + dx, VY + .005, s * VZ)))));
    add('head', seats, 'bronze');
  }
  /* valve cover */
  {
    const p = part('cover'), Y0 = 3.05, Y1 = 3.86, prof = (half, i) => { const w = .9 - i, t = Y1 - i, r = .3 - i * .6, s = new THREE.Shape(); if (half) { s.moveTo(0, Y0); s.lineTo(w, Y0); s.lineTo(w, t - r); s.absarc(w - r, t - r, r, 0, PI / 2); s.lineTo(0, t); } else { s.moveTo(-w, Y0); s.lineTo(w, Y0); s.lineTo(w, t - r); s.absarc(w - r, t - r, r, 0, PI / 2); s.lineTo(-w + r, t); s.absarc(-w + r, t - r, r, PI / 2, PI); } s.closePath(); return s; };
    const shell = half => { const a = .06, w = .9, t = Y1, r = .3, s = new THREE.Shape(), i = w - a, u = t - a, q = r - a * .6; s.moveTo(w, Y0); s.lineTo(w, t - r); s.absarc(w - r, t - r, r, 0, PI / 2); if (half) { s.lineTo(0, t); s.lineTo(0, u); } else { s.lineTo(-w + r, t); s.absarc(-w + r, t - r, r, PI / 2, PI); s.lineTo(-w, Y0); s.lineTo(-i, Y0); s.lineTo(-i, u - q); s.absarc(-i + q, u - q, q, PI, PI / 2, true); } s.lineTo(i - q, u); s.absarc(i - q, u - q, q, PI / 2, 0, true); s.lineTo(i, Y0); s.closePath(); return exX(s, -END, END); };
    const ribs = s => [.34, .46, .58].map(z => box(-1.95, 1.95, Y1 - .01, Y1 + .035, s * z - .025, s * z + .025));
    const flange = half => ringY(-END - .03, END + .03, .94, .1, Y0, Y0 + .06, half);
    add('cover', merge([shell(0), exX(prof(0, 0), -END - .001, -END + .06), exX(prof(0, 0), END - .06, END + .001), flange(false), ...ribs(1), ...ribs(-1), rrBox(-1.95, 1.95, Y1, Y1 + .05, .22)]), 'crackle', p.full);
    add('cover', merge([shell(1), exX(prof(1, 0), -END - .001, -END + .06), exX(prof(1, 0), END - .06, END + .001), flange(true), ...ribs(-1)]), 'crackle', p.cut);
    add('cover', face([[-END, END, Y1 - .06, Y1], [-END, -END + .06, Y0, Y1], [END - .06, END, Y0, Y1]]), 'cut', p.cut);
    add('cover', at(lathe([[0, .16], [.15, .16], [.17, .13], [.17, 0], [0, 0]], 'y', 24), -1.98 + .28, Y1 + .02, -.62), 'red');
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    p.write = s => { g.clearRect(0, 0, 1024, 96); g.fillStyle = '#fff'; g.font = '700 72px Saira, sans-serif'; g.textBaseline = 'middle'; g.fillText(s, 20, 50, 990); t.needsUpdate = true; };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .206).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5 })); m.position.set(.3, Y1 + .02, .75); m.rotation.x = .0; m.position.y = Y1 - .02;
    m.userData.part = 'cover'; m.material.userData.base = 1; m.material.userData.clear = 1; parts.cover.m.text = m.material; m.visible = false; p.full.add(m);
  }
  function rrBox(x0, x1, y0, y1, z) { return exY(rr(x0, -z, x1, z, .12), y0, y1, .015); }
  /* oil pan */
  {
    const p = part('pan'), T = .08, L = -2.1, R = 2.1, M = -.15, build = cut => {
      const o = [ringY(L, R, .92, T, -.82, -.21, cut), ringY(L, M, .74, T, -1.32, -.82, cut), ringY(L - .06, R + .06, 1.02, .2, -.26, -.21, cut)];
      if (cut) o.push(box(M - T, R, -.88, -.82, -.92, 0), box(L, M, -.88, -.82, -.92, -.66), box(L, M, -1.38, -1.32, -.74, 0));
      else o.push(box(M - T, R, -.88, -.82, -.9, .9), box(L + .02, M, -.88, -.82, -.9, -.66), box(L + .02, M, -.88, -.82, .66, .9), box(L + .02, M - .02, -1.38, -1.32, -.72, .72));
      for (let i = 0; i < 7; i++) { const x = .15 + i * .28; o.push(box(x - .015, x + .015, -.97, -.86, -.85, cut ? 0 : .85)); }
      return merge(o);
    };
    add('pan', build(false), 'aluDark', p.full); add('pan', build(true), 'aluDark', p.cut);
    add('pan', face([[L, L + T, -1.32, -.21], [R - T, R, -.82, -.21], [M - T, R, -.88, -.82], [M - T, M, -1.32, -.88], [L, M, -1.38, -1.32]]), 'cut', p.cut);
    add('pan', box(L + T, M - T, -1.32, -.98, -.66, .66), 'oil', p.full); add('pan', box(L + T, M - T, -1.32, -.98, -.66, -.002), 'oil', p.cut);
    add('pan', at(cyl(.07, .08, 'y', 6), -1.1, -1.42, -.3), 'steelDark');
  }

  /* ---------- crankshaft ---------- */
  const crankSpin = new THREE.Group(); part('crank').any.add(crankSpin);
  function buildCrank(b) {
    clear(crankSpin); throwR = b.crank === 'stroker' ? .485 : .4365; const lt = b.crank === 'light', r = throwR, j = [], w = [];
    const web = () => { const s = new THREE.Shape(), R = lt ? .56 : .63, a = lt ? .72 : .98, n = .2; s.moveTo(n, r); s.absarc(0, r, n, 0, PI); s.lineTo(-.23, .02); s.lineTo(-R * sin(a), -R * cos(a)); s.absarc(0, 0, R, -PI / 2 - a, -PI / 2 + a); s.lineTo(.23, .02); s.closePath(); return s; };
    [[-2.34, -1.59 - .29], [-1.59 + .29, -.53 - .29], [-.53 + .29, .53 - .29], [.53 + .29, 1.59 - .29], [1.59 + .29, 2.32]].forEach(([a, c]) => j.push(at(cyl(.198, c - a, 'x', 36), (a + c) / 2)));
    CX.forEach((x, i) => {
      const up = i === 0 || i === 3 ? 1 : -1; j.push(at(cyl(.168, .34, 'x', 32), x, up * r));
      for (const s of [-1, 1]) { const g = exX(web(), -.06, .06, .012); if (up < 0) g.rotateX(PI); w.push(at(g, x + s * .22)); }
    });
    add('crank', merge(j), 'steel', crankSpin); add('crank', merge(w), lt ? 'forged' : 'iron', crankSpin);
    add('crank', at(cyl(.12, .62, 'x', 24), -2.6), 'steelDark', crankSpin);
  }
  /* main bearing shells */
  add('bearing', merge([-2.07, ...WALL, 2.07].map(x => at(cyl(.213, .15, 'x', 40, .213, true), x))), 'bronze').material.side = THREE.DoubleSide;
  const bigEnds = CX.map(x => { const m = add('bearing', cyl(.186, .2, 'x', 36, .186, true), 'bronze'); m.position.x = x; return m; });

  /* ---------- flywheel ---------- */
  const flySpin = new THREE.Group(); part('flywheel').any.add(flySpin);
  function buildFly(b) {
    clear(flySpin); const lt = b.fly === 'light', s = new THREE.Shape(); s.absarc(0, 0, 1.12, 0, PI * 2); s.holes.push(hole(0, 0, .16));
    if (lt) for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; s.holes.push(hole(.8 * cos(a), .8 * sin(a), .19)); }
    add('flywheel', exX(s, 2.32, lt ? 2.41 : 2.5, .012, 48), lt ? 'forged' : 'steelDark', flySpin);
    const g = gear(1.12, 96, .06, .1, 1.08); add('flywheel', at(g, 2.40), 'steel', flySpin);
    if (!lt) add('flywheel', merge([at(lathe([[.52, 0], [.52, .03], [.98, .03], [.98, 0]], 'x', 64), 2.5)]), 'steel', flySpin);
    add('flywheel', merge([at(cyl(.3, .06, 'x', 32), lt ? 2.43 : 2.53), ...Array.from({ length: 8 }, (_, i) => at(cyl(.04, .05, 'x', 6), lt ? 2.48 : 2.58, .21 * cos(i * PI / 4), .21 * sin(i * PI / 4)))]), 'black', flySpin);
  }

  /* ---------- pistons, rings, rods ---------- */
  const pist = CX.map(x => { const g = new THREE.Group(); g.position.x = x; part('piston').any.add(g); return g; });
  const ringG = CX.map(x => { const g = new THREE.Group(); g.position.x = x; part('ring').any.add(g); return g; });
  const rods = CX.map(x => { const g = new THREE.Group(); g.position.x = x; part('rod').any.add(g); return g; });
  const CROWN = .3;                              // wrist pin to crown
  for (const g of ringG) { const r = (y, h) => at(lathe([[.372, 0], [.4035, 0], [.4035, h], [.372, h], [.372, 0]], 'y', 56), 0, y); add('ring', merge([r(.222, .02), r(.165, .02)]), 'steelDark', g); add('ring', r(.1, .03), 'bronze', g); }
  function buildPiston(b) {
    const hi = b.piston === 'high', lo = b.piston === 'low', top = hi ? [[0, .37], [.14, .365], [.27, .315], [.33, CROWN]] : lo ? [[0, .215], [.24, .215], [.29, .24], [.31, CROWN]] : [[0, .288], [.2, .288], [.23, CROWN]];
    const c = [...top, [.385, CROWN], [.392, .292], [.392, .243], [.37, .243], [.37, .222], [.392, .222], [.392, .186], [.37, .186], [.37, .165], [.392, .165], [.392, .131], [.37, .131], [.37, .1], [.392, .1], [.392, .06], [.35, .06], [.35, .16], [0, .16]].reverse();
    for (const g of pist) {
      clear(g); const m = hi || lo ? 'forged' : 'alu', L = hi || lo ? 1.35 : 1.75;
      const skirt = [0, PI].map(a => new THREE.CylinderGeometry(.392, .392, .34, 24, 1, true, a - L / 2, L)), inn = [0, PI].map(a => new THREE.CylinderGeometry(.352, .352, .34, 24, 1, true, a - L / 2, L));
      add('piston', merge([lathe(c, 'y', 64), ...skirt.map(s => at(s, 0, -.1)), ...inn.map(s => at(s, 0, -.1)), at(cyl(.12, .16, 'x', 24), .24), at(cyl(.12, .16, 'x', 24), -.24)]), m, g).material.side = THREE.DoubleSide;
      add('piston', cyl(.075, .72, 'x', 24), 'steel', g);
    }
  }
  function buildRod(b) {
    const k = b.rod, L = PIN_TOP - throwR, m = k === 'ti' ? 'titan' : k === 'forged' ? 'steel' : 'steelDark', w = k === 'forged' ? .15 : k === 'ti' ? .125 : .105;
    const eye = (R, r, h) => { const s = new THREE.Shape(); s.absarc(0, 0, R, 0, PI * 2); s.holes.push(hole(0, 0, r)); return exX(s, -h / 2, h / 2, .01, 32); };
    for (const g of rods) {
      clear(g); const y0 = -L + .24, y1 = -.11, beam = poly([[-w * 1.25, y0], [w * 1.25, y0], [w * .85, y1], [-w * .85, y1]]);
      const web = [exX(beam, -.03, .03), exX(poly([[-w * 1.25, y0], [-w * 1.25 + .045, y0], [-w * .85 + .045, y1], [-w * .85, y1]]), -.085, .085), exX(poly([[w * 1.25 - .045, y0], [w * 1.25, y0], [w * .85, y1], [w * .85 - .045, y1]]), -.085, .085)];
      add('rod', merge([eye(.135, .076, .2), at(eye(.268, .186, .23), 0, -L), ...web, box(-.1, .1, -L - .02, -L + .02, -.33, -.2), box(-.1, .1, -L - .02, -L + .02, .2, .33), box(-.09, .09, -L - .16, -L + .1, -.33, -.235), box(-.09, .09, -L - .16, -L + .1, .235, .33)]), m, g);
      add('rod', merge([at(cyl(.035, .06, 'y', 6), 0, -L - .19, -.283), at(cyl(.035, .06, 'y', 6), 0, -L - .19, .283)]), 'steelDark', g);
    }
  }

  /* ---------- camshafts and valves ---------- */
  const camSpin = { camIn: new THREE.Group(), camEx: new THREE.Group() }; let lift = {};
  for (const k in camSpin) { camSpin[k].position.set(0, CAMY, k === 'camIn' ? CAMZ : -CAMZ); part(k).any.add(camSpin[k]); }
  const CENTRE = { camIn: 468, camEx: 246 }, NOSE = { camIn: PI + VA, camEx: PI - VA };
  function buildCam(b) {
    const [L, dur] = { eco: [.092, 212], stock: [.118, 238], sport: [.142, 264], race: [.168, 296] }[b.cam], hw = dur / 4 * 1.22 * D2R;
    const rad = a => { a = atan2(sin(a), cos(a)); const u = a / hw; return CB + (abs(u) < 1 ? L * (1 - u * u) ** 2 : 0); };
    const tab = new Float32Array(720); for (let i = 0; i < 720; i++) { const a = i / 2 * D2R; let m = 0; for (let q = -40; q <= 40; q += 2) m = max(m, rad(a + q * D2R) * cos(q * D2R)); tab[i] = max(0, m - CB); }
    lift = { L, at: deg => tab[((Math.round(deg * 2) % 720) + 720) % 720] };       // deg = cam angle away from full lift
    const lobe = nose => { const s = new THREE.Shape(); for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, r = rad(a - nose); i ? s.lineTo(-r * sin(a), r * cos(a)) : s.moveTo(-r * sin(a), r * cos(a)); } s.closePath(); return s; };
    for (const k in camSpin) {
      const g = camSpin[k]; clear(g); const L1 = [];
      CX.forEach((x, i) => { const n = NOSE[k] - (CENTRE[k] + OFF[i]) / 2 * D2R; for (const d of [-VX, VX]) L1.push(exX(lobe(n), x + d - .075, x + d + .075, .008)); });
      add(k, merge(L1), k === 'camIn' ? 'steel' : 'forged', g); add(k, at(cyl(.088, 4.5, 'x', 24), -.12), 'steelDark', g);
      const sp = new THREE.Shape(), n = 40; for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * PI * 2, u = i % 6, R = u < 2 ? .455 : .415; i ? sp.lineTo(R * cos(a), R * sin(a)) : sp.moveTo(R * cos(a), R * sin(a)); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; sp.holes.push(hole(.25 * cos(a), .25 * sin(a), .085)); }
      add(k, exX(sp, -2.39, -2.33), 'steelDark', g); add(k, at(cyl(.1, .1, 'x', 6), -2.42), 'black', g);
    }
  }
  const valves = [];
  {
    const vg = (r) => lathe([[0, 0], [r, 0], [r, .022], [r * .72, .06], [r * .36, .12], [.036, .2], [.034, STEM], [0, STEM]], 'y', 32);
    const spring = (() => { class H extends THREE.Curve { getPoint(t, o = new V3()) { const a = t * PI * 2 * 6; return o.set(.098 * cos(a), t, .098 * sin(a)); } } return new THREE.TubeGeometry(new H(), 130, .017, 7); })();
    for (const s of [1, -1]) CX.forEach((x, i) => [-VX, VX].forEach(d => {
      const id = s > 0 ? 'valveIn' : 'valveEx', piv = new THREE.Group(), sp = new THREE.Group(), mv = new THREE.Group();
      for (const [q, pid] of [[piv, id], [sp, 'spring']]) { q.position.set(x + d, VY, s * VZ); q.rotation.x = s * VA; part(pid).any.add(q); }
      piv.add(mv); add(id, vg(s > 0 ? .148 : .13), s > 0 ? 'steel' : 'copper', mv); add(id, at(lathe([[0, .14], [.125, .14], [.13, .13], [.13, 0], [.115, 0], [.115, .12], [0, .12]], 'y', 28), 0, STEM), 'forged', mv);
      const sm = add('spring', spring, 'steelDark', sp), rt = add('spring', cyl(.12, .03, 'y', 24), 'black', sp), lo = add('spring', cyl(.12, .03, 'y', 24), 'black', sp); lo.position.y = .4; sm.position.y = .415;
      valves.push({ s, i, mv, sm, rt, k: s > 0 ? 'camIn' : 'camEx' });
    }));
  }

  /* ---------- chain, belts ---------- */
  function hull(cs, z = 3) {            // circles [u,v,r] counter-clockwise -> closed path with arc length lookup
    const n = cs.length, seg = [];
    const nor = cs.map((c, i) => { const d = cs[(i + 1) % n], dx = d[0] - c[0], dy = d[1] - c[1], D = sqrt(dx * dx + dy * dy), t = [dx / D, dy / D], k = (c[2] - d[2]) / D, q = sqrt(1 - k * k); return [t[0] * k + t[1] * q, t[1] * k - t[0] * q]; });
    const P = [];
    cs.forEach((c, i) => { const a = nor[(i + n - 1) % n], b = nor[i]; let a0 = atan2(a[1], a[0]), a1 = atan2(b[1], b[0]); while (a1 < a0) a1 += PI * 2; for (let k = 0; k <= 24; k++) { const t = a0 + (a1 - a0) * k / 24; P.push([c[0] + c[2] * cos(t), c[1] + c[2] * sin(t)]); } });
    P.push(P[0]); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = S[S.length - 1];
    return { P, len, at(s) { s = ((s % len) + len) % len; let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } const t = (s - S[a]) / (S[b] - S[a] || 1), p = P[a], q = P[b]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, atan2(q[1] - p[1], q[0] - p[0])]; } };
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new V3(1, 1, 1), VV = new V3(), AX = new V3(1, 0, 0);
  class Loop {      // links that travel along a hull path in the plane x = const
    constructor(id, x, circles, count, geo, m) { this.h = hull(circles); this.x = x; this.n = count; const p = part(id); this.im = new THREE.InstancedMesh(geo, mat(p, m), count); this.im.userData.part = id; this.im.castShadow = true; this.im.frustumCulled = false; p.any.add(this.im); }
    move(s) { const st = this.h.len / this.n; for (let i = 0; i < this.n; i++) { const [u, v, a] = this.h.at(i * st - s); VV.set(this.x, v, u); Q.setFromAxisAngle(AX, -a); M4.compose(VV, Q, S1); this.im.setMatrixAt(i, M4); } this.im.instanceMatrix.needsUpdate = true; }
  }
  const CR = .215, chainC = [[0, 0, CR], [CAMZ, CAMY, CR * 2], [-CAMZ, CAMY, CR * 2]];
  const chain = new Loop('chain', -2.36, chainC, 88, merge([box(-.045, -.03, -.026, .026, -.052, .052), box(.03, .045, -.026, .026, -.052, .052), at(cyl(.02, .1, 'x', 10), 0, 0, -.028), at(cyl(.02, .1, 'x', 10), 0, 0, .028)]), 'brass');
  const crankGear = new THREE.Group(); part('chain').any.add(crankGear); add('chain', at(gear(CR - .03, 20, .05, .06, .1), -2.36), 'steelDark', crankGear);
  add('chain', tube([[-2.36, .5, .4], [-2.36, 1.4, .62], [-2.36, 2.6, .92]], .035, 24), 'black'); add('chain', tube([[-2.36, .5, -.4], [-2.36, 1.4, -.62], [-2.36, 2.6, -.92]], .035, 24), 'black');
  {
    const o = hull([[0, 0, .5], [CAMZ, CAMY, .56], [-CAMZ, CAMY, .56]]), s = poly(o.P.slice(0, -1).map(p => [-p[0], p[1]])), i = hull([[0, 0, .44], [CAMZ, CAMY, .5], [-CAMZ, CAMY, .5]]);
    const r = poly(o.P.slice(0, -1).map(p => [-p[0], p[1]])); r.holes.push(new THREE.Path(i.P.slice(0, -1).reverse().map(p => new THREE.Vector2(-p[0], p[1]))));
    s.holes.push(hole(0, 0, .15)); const g = merge([exX(s, -2.54, -2.5, .01), exX(r, -2.5, -2.16)]);
    add('frontCover', g, 'alu', part('frontCover').full); add('frontCover', g, 'glass', part('frontCover').cut);
  }
  const PU = { crank: [0, 0, .45], pump: [.62, 1.5, .28], alt: [-1.12, 1.85, .17] }, BX = -2.72;
  const pulley = (r, d, spokes) => { const g = [lathe([[r - .07, -d / 2], [r + .015, -d / 2], [r + .015, -d / 2 + .015], [r - .01, -d / 2 + .02], [r - .01, d / 2 - .02], [r + .015, d / 2 - .015], [r + .015, d / 2], [r - .07, d / 2], [r - .07, -d / 2]], 'x', 48)], s = new THREE.Shape(); s.absarc(0, 0, r - .05, 0, PI * 2); s.holes.push(hole(0, 0, .05)); if (spokes) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; s.holes.push(hole(r * .55 * cos(a), r * .55 * sin(a), r * .2)); } g.push(exX(s, -.02, .02)); return merge(g); };
  const spin = {}, spinner = (id, key, u, v, x) => { const g = new THREE.Group(); g.position.set(x, v, u); part(id).any.add(g); return spin[key] = g; };
  add('belt', pulley(.45, .16, 1), 'black', spinner('belt', 'crankP', 0, 0, BX)); add('belt', at(cyl(.09, .08, 'x', 6), -.03), 'steelDark', spin.crankP);
  const ribbon = (h, x, w, t, id, to) => { const s = new THREE.Shape(h.P.slice(0, -1).map(p => new THREE.Vector2(-p[0], p[1]))), c = h.P.slice(0, -1); const inn = c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return new THREE.Vector2(-(p[0] - dy / l * t), p[1] + dx / l * t); }).reverse(); s.holes.push(new THREE.Path(inn)); return add(id, exX(s, x - w / 2, x + w / 2), 'rubber', to); };
  const hb = [PU.crank, PU.pump, PU.alt].map(c => [c[0], c[1], c[2] + .035]); ribbon(hull(hb), BX, .11, .03, 'belt');
  const beltMarks = new Loop('belt', BX, hb.map(c => [c[0], c[1], c[2] + .004]), 26, box(-.055, .055, -.004, .004, -.03, .03), 'white');
  /* alternator */
  {
    const [u, v] = PU.alt; add('belt', pulley(.17, .14), 'steelDark', spinner('belt', 'altP', u, v, BX));
    add('belt', at(lathe([[.06, 0], [.3, 0], [.37, .07], [.37, .2], [.355, .22], [.355, .42], [.37, .44], [.37, .58], [.28, .68], [0, .68]].map(p => [p[0], p[1]]), 'x', 40), -2.58, v, u), 'alu');
    add('belt', at(cyl(.36, .12, 'x', 40), -2.58 + .32, v, u), 'copper'); add('belt', merge(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2; return box(-2.55, -2.42, v + .24 * cos(a) - .02, v + .24 * cos(a) + .02, u + .24 * sin(a) - .02, u + .24 * sin(a) + .02); })), 'black');
    add('belt', merge([box(-2.4, -2.2, v - .62, v - .3, u + .05, u + .25)]), 'aluDark');
  }
  /* water pump */
  {
    const [u, v] = PU.pump; add('waterPump', pulley(.28, .13, 1), 'steelDark', spinner('waterPump', 'pumpP', u, v, BX));
    add('waterPump', merge([at(cyl(.24, .07, 'x', 32), -2.6, v, u), at(cyl(.09, .16, 'x', 20), -2.66, v, u)]), 'aluDark');
    const g = spinner('waterPump', 'imp', u, v, -2.52); add('waterPump', merge([cyl(.2, .03, 'x', 32), ...Array.from({ length: 6 }, (_, i) => { const b = box(.01, .1, .04, .2, -.012, .012); return b.rotateX(i * PI / 3); })]), 'bronze', g);
    add('waterPump', tube([[-2.52, v + .02, u + .12], [-2.5, v + .03, u + .4], [-2.5, v - .02, u + .75], [-2.5, v - .2, u + 1.0]], .1, 24), 'rubber');
  }
  /* oil pump, filter */
  {
    add('oilPump', at(lathe([[.36, 0], [.36, .1], [.31, .1], [.31, .03], [.1, .03], [.1, 0]], 'x', 48), -2.27), 'aluDark').material.side = THREE.DoubleSide;
    const s = new THREE.Shape(), k = 7; s.absarc(0, 0, .305, 0, PI * 2); const h = new THREE.Path(); for (let i = 0; i <= k * 14; i++) { const a = -i / (k * 14) * PI * 2, r = .215 + .04 * cos(a * k); i ? h.lineTo(r * cos(a), r * sin(a)) : h.moveTo(r * cos(a), r * sin(a)); } s.holes.push(h);
    add('oilPump', exX(s, -.035, .035), 'steelDark', spinner('oilPump', 'gOut', .035, 0, -2.285)); add('oilPump', gear(.17, 6, .05, .075, .11, 1), 'bronze', spinner('oilPump', 'gIn', 0, 0, -2.288));
    add('oilPump', tube([[-2.22, -.28, -.1], [-2.02, -.5, -.24], [-1.7, -.72, -.32], [-1.45, -.9, -.33], [-1.42, -1.18, -.33]], .05, 32), 'steel'); add('oilPump', at(lathe([[0, .1], [.05, .1], [.15, 0], [0, 0]], 'y', 24), -1.42, -1.24, -.33), 'bronze');
    add('oilFilter', at(lathe([[0, 0], [.2, 0], [.21, .04], [.21, .46], [.17, .54], [0, .55]], 'z', 40).rotateY(PI), -1.0, .35, -1.0), 'red'); add('oilFilter', at(cyl(.215, .05, 'z', 40), -1.0, .35, -1.0), 'black');
    add('oilFilter', merge(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return at(cyl(.018, .2, 'z', 6), -1 + .2 * cos(a), .35 + .2 * sin(a), -1.42); })), 'black');
  }
  /* starter */
  const pinion = new THREE.Group();
  {
    const y = .35, z = -1.255; add('starter', merge([at(cyl(.2, .75, 'x', 36), 1.6, y, z), at(cyl(.11, .5, 'x', 28), 1.68, y + .3, z), at(cyl(.15, .1, 'x', 32), 1.19, y, z), box(1.94, 2.02, y - .24, y + .42, z - .16, z + .2)]), 'black');
    add('starter', merge([at(cyl(.205, .05, 'x', 36), 1.3, y, z), at(cyl(.205, .05, 'x', 36), 1.88, y, z)]), 'aluDark'); add('starter', merge([at(cyl(.035, .1, 'x', 6), 1.4, y + .34, z - .04), at(cyl(.035, .1, 'x', 6), 1.4, y + .27, z + .04)]), 'copper');
    pinion.position.set(2.1, y, z); part('starter').any.add(pinion); add('starter', merge([gear(.105, 11, .045, .12), at(cyl(.05, .3, 'x', 16), -.12)]), 'steel', pinion);
  }

  /* ---------- ignition ---------- */
  CX.forEach(x => {
    add('plug', at(lathe([[0, .1], [.05, .1], [.05, 0], [.062, 0], [.062, .26], [.1, .28], [.1, .36], [0, .36]], 'y', 20), x, 2.24, 0), 'steelDark'); add('plug', at(cyl(.1, .09, 'y', 6), x, 2.6, 0), 'steel');
    add('plug', at(lathe([[0, 0], [.06, 0], [.055, .3], [.04, .34], [0, .34]], 'y', 20), x, 2.64, 0), 'ceramic'); add('plug', merge([at(cyl(.014, .09, 'y', 10), x, 2.235, 0), box(x + .035, x + .055, 2.175, 2.25, -.015, .015), box(x - .015, x + .055, 2.165, 2.18, -.015, .015)]), 'bronze');
    add('coil', at(cyl(.072, .96, 'y', 20), x, 3.42, 0), 'rubber'); add('coil', merge([exY(rr(x - .15, -.13, x + .15, .13, .04), 3.9, 4.06, .015), box(x - .05, x + .05, 3.94, 4.03, .12, .24)]), 'black');
  });
  const spark = CX.map(x => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 0), new THREE.MeshBasicMaterial({ color: '#fffbe0', toneMapped: false })); m.position.set(x, 2.17, 0); m.visible = false; scene.add(m); return m; });
  /* fuel */
  const INJ = CX.map(x => ({ a: new V3(x, 3.22, 1.12), b: new V3(x, 2.72, .72) }));
  INJ.forEach(({ a, b }, i) => { const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), a.clone().sub(b).normalize()), g = o => o.applyQuaternion(q).translate(b.x, b.y, b.z); add('injector', g(at(cyl(.045, .24, 'y', 16), 0, .15)), 'steel'); add('injector', g(at(cyl(.075, .26, 'y', 20), 0, .38)), 'cutBlue'); add('injector', g(at(cyl(.06, .12, 'y', 20), 0, .57)), 'black'); });
  add('injector', at(cyl(.085, 4.0, 'x', 24), 0, 3.3, 1.19), 'forged'); add('injector', merge([at(cyl(.06, .12, 'x', 16), 2.05, 3.3, 1.19), at(cyl(.1, .05, 'x', 6), -2.02, 3.3, 1.19)]), 'steelDark');

  /* ---------- intake, exhaust and boost ---------- */
  const PL = [4.12, 1.74], RUN = x => [[x, 2.44, .28], [x, 2.6, .62], [x, 2.7, .95], [x, 2.98, 1.38], [x, 3.5, 1.66], [x, 3.98, PL[1]]];
  let paths = {}, plate = null, rotors = [], wheels = [], scSpin = null, scBelt = null;
  const dyn = id => { const p = part(id); [p.full, p.cut, p.any].forEach(g => { if (id !== 'throttle' || g) clear(g); }); return p; };
  function buildAir(b) {
    const boost = b.air !== 'na', turbo = b.air === 'smallT' || b.air === 'bigT', sc = b.air === 'sc', ic = b.ic === 'front', big = b.air === 'bigT' ? 1.32 : 1;
    ['intake', 'throttle', 'turbo', 'supercharger', 'intercooler', 'exhaust'].forEach(dyn); rotors = []; wheels = []; scSpin = null; scBelt = null;
    /* manifold */
    const run = merge([...CX.map(x => tube(RUN(x), .155, 36)), ...(sc ? [] : [at(lathe([[0, 0], [.2, .02], [.27, .1], [.27, 3.75], [.2, 3.9], [.17, 3.95]], 'x', 40), -2.0, PL[0], PL[1])])]);
    const port = merge(CX.flatMap(x => [-VX, VX].map(d => tube([[x + d, 2.33, .23], [x + d * .8, 2.46, .34], [x + d * .3, 2.58, .56]], .1, 14)))), fl = merge(CX.map(x => box(x - .3, x + .3, 2.5, 2.9, .92, .98)));
    const p = part('intake'); add('intake', run, 'alu', p.full); add('intake', merge([run, port]), 'glass', p.cut); add('intake', fl, 'aluDark', p.full);
    if (!sc) add('intake', merge([box(-1.6, 1.6, PL[0] - .02, PL[0] + .02, PL[1] + .26, PL[1] + .3)]), 'aluDark', p.full);
    /* throttle body */
    const tx = 1.95; add('throttle', at(lathe([[.19, 0], [.27, 0], [.27, .06], [.22, .06], [.22, .36], [.27, .36], [.27, .42], [.19, .42], [.19, 0]], 'x', 40), tx, PL[0], PL[1]), 'forged').material.side = THREE.DoubleSide;
    plate = new THREE.Group(); plate.position.set(tx + .21, PL[0], PL[1]); part('throttle').any.add(plate); add('throttle', cyl(.186, .012, 'x', 40), 'brass', plate); add('throttle', cyl(.016, .5, 'y', 12), 'steelDark', plate);
    add('throttle', box(tx + .1, tx + .32, PL[0] + .22, PL[0] + .42, PL[1] - .1, PL[1] + .1), 'black');
    /* exhaust */
    const kind = b.exh, ey = turbo ? 1.95 : 1.1, EC = turbo ? [.05, 1.98, -1.72] : [.35, .35, -1.72], er = kind === 'stock' ? .15 : .125, em = { stock: 'iron', sport: 'steel', race: 'heat' }[kind], log = kind === 'stock';
    const runE = CX.map((x, i) => {
      const s = [[x, 2.42, -.27], [x, 2.56, -.6], [x, 2.6, -.95]];
      if (log) return [...s, [x + (EC[0] - x) * .08, 2.5, -1.25], [x + (EC[0] - x) * .3, 2.26, -1.5], [EC[0] + (x - EC[0]) * .3, 2.12, -1.6], EC];
      const inner = i === 1 || i === 2; if (kind === 'sport') { const px = EC[0] + (inner ? .1 : -.1); return [...s, [x, 2.45, -1.4], [x + (px - x) * .45, turbo ? 2.3 : 1.95, -1.62 - (inner ? 0 : .16)], [px, turbo ? 2.1 : 1.2, -1.72 - (inner ? 0 : .1)], EC]; }
      return [...s, [x - (EC[0] - x) * .05, 2.52, -1.42 - .08 * i], [x + (EC[0] - x) * .3, turbo ? 2.42 : 2.05, -1.8], [x + (EC[0] - x) * .78, turbo ? 2.22 : 1.3, -1.88], EC];
    });
    const exG = [...runE.map(q => tube(q, er, 48)), ...CX.map(x => box(x - .27, x + .27, 2.42, 2.8, -.98, -.92))];
    if (log) exG.push(tube([[-1.5, 2.32, -1.42], [-.8, 2.2, -1.55], [EC[0], 2.12, -1.62], [.9, 2.2, -1.55], [1.5, 2.32, -1.42]], .17, 40));
    add('exhaust', merge(exG), em);
    const down = turbo ? [[-.38, 1.72, -1.86], [-.72, 1.6, -1.86], [-.85, 1.1, -1.8], [-.6, .3, -1.72], [-.3, -.4, -1.72], [.2, -.95, -1.7], [1.2, -1.1, -1.7]] : [EC, [.35, -.2, -1.72], [.45, -.7, -1.72], [1.0, -1.05, -1.7], [1.6, -1.1, -1.7]];
    add('exhaust', merge([tube(down, .15, 40), at(cyl(.19, .06, 'y', 28), down[turbo ? 3 : 1][0], down[turbo ? 3 : 1][1] + .05, down[turbo ? 3 : 1][2])]), log ? 'steelDark' : 'steel');
    /* turbo */
    if (turbo) {
      const cx = 0, y = 1.62, z = -1.9, k = big, vol = (r0, r1, w) => { const n = 60, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2 * .96, R = .3 * k; pts.push(new V3(0, R * cos(a), R * sin(a))); } return tube(new THREE.CatmullRomCurve3(pts), .17 * k * w, 60, t => .45 + .75 * t); };
      const T = add('turbo', merge([at(vol(1, 1, 1), cx, y, z), at(cyl(.3 * k, .2 * k, 'x', 40, .3 * k, true), cx, y, z), tube([[.05, 1.99, -1.72], [.02, 1.86, -1.78], [0, y + .2, z]], .13, 14), at(cyl(.2 * k, .26, 'x', 32, .2 * k, true), cx - .22, y, z)]), 'iron', part('turbo').full);
      const C = merge([at(vol(1, 1, 1).rotateY(PI), cx + .74, y, z), at(cyl(.3 * k, .2 * k, 'x', 40, .3 * k, true), cx + .74, y, z), at(cyl(.21 * k, .28, 'x', 32, .21 * k, true), cx + 1.0, y, z), tube([[cx + .74, y + .3 * k, z], [cx + .85, y + .42 * k, z - .02], [cx + 1.05, y + .5 * k, z]], .12, 14)]);
      add('turbo', C, 'forged', part('turbo').full); add('turbo', T.geometry, 'glass', part('turbo').cut); add('turbo', C, 'glass', part('turbo').cut);
      add('turbo', merge([at(cyl(.15, .42, 'x', 28), cx + .37, y, z), at(cyl(.24, .05, 'x', 32), cx + .2, y, z), at(cyl(.24, .05, 'x', 32), cx + .55, y, z), at(cyl(.05, .24, 'y', 14), cx + .37, y + .2, z)]), 'aluDark');
      const wheel = (r, dir, blades) => { const o = [at(lathe([[0, .2], [.03, .19], [.05, .1], [r * .55, .03], [r, 0], [r, -.02], [0, -.02]], 'x', 32)), ]; for (let i = 0; i < blades; i++) { const g = exX(poly([[-.006, .03], [.006, .03], [.006, r], [-.006, r]]), 0, .15); const a = g.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j), t = x * 3.2, yy = a.getY(j) * (1 - x * 1.9), zz = a.getZ(j); a.setXYZ(j, x, yy * cos(t) - zz * sin(t), yy * sin(t) + zz * cos(t)); } g.computeVertexNormals(); g.rotateX(i / blades * PI * 2); o.push(g); } const m = merge(o); if (dir < 0) m.rotateY(PI); return m; };
      const sp = new THREE.Group(); sp.position.set(cx, y, z); part('turbo').any.add(sp); wheels.push(sp);
      add('turbo', wheel(.26 * k, -1, 11), 'copper', sp); add('turbo', at(wheel(.27 * k, 1, 12), .74), 'steel', sp); add('turbo', at(cyl(.03, .74, 'x', 12), .37), 'steel', sp);
    }
    /* supercharger */
    if (sc) {
      const zc = [PL[1] - .2, PL[1] + .2], X0 = -1.75, X1 = 1.6, st = i => { const s = new THREE.Shape(), r = .3 - i; s.absarc(-zc[0], PL[0], r, -PI / 2, PI / 2); s.absarc(-zc[1], PL[0], r, PI / 2, PI * 1.5); return s; }, w = st(0); w.holes.push(new THREE.Path(st(.04).getPoints(24).reverse()));
      const body = merge([exX(w, X0, X1, 0, 24), exX(st(0), X1, X1 + .06, 0, 24), at(cyl(.2, .34, 'x', 32), X1 + .2, PL[0], PL[1])]);
      add('supercharger', merge([body, ...Array.from({ length: 9 }, (_, i) => box(X0 + .25 + i * .35, X0 + .29 + i * .35, PL[0] + .28, PL[0] + .36, zc[0] - .1, zc[1] + .1))]), 'forged', part('supercharger').full); add('supercharger', body, 'glass', part('supercharger').cut);
      add('supercharger', exX(st(-.01), X0 - .08, X0, 0, 24), 'aluDark');
      const lob = dir => { const s = new THREE.Shape(); for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, r = .195 + .06 * cos(3 * a); i ? s.lineTo(r * cos(a), r * sin(a)) : s.moveTo(r * cos(a), r * sin(a)); } const g = new THREE.ExtrudeGeometry(s, { depth: X1 - X0 - .1, bevelEnabled: false, steps: 28, curveSegments: 2 }), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = dir * a.getZ(i) * .55, x = a.getX(i), y = a.getY(i); a.setXY(i, x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)); } g.computeVertexNormals(); return at(g.rotateY(PI / 2), X0 + .05); };
      zc.forEach((z, i) => { const g = new THREE.Group(); g.position.set(0, PL[0], z); part('supercharger').any.add(g); add('supercharger', lob(i ? -1 : 1), i ? 'steelDark' : 'steel', g); g.rotation.x = i ? PI / 3 : 0; g.userData.d = i ? -1 : 1; rotors.push(g); });
      add('supercharger', at(cyl(.05, -X0 * 0 + 1.1, 'x', 16), X0 - .55, PL[0], zc[0]), 'steelDark');
      scSpin = new THREE.Group(); scSpin.position.set(-2.88, PL[0], zc[0]); part('supercharger').any.add(scSpin); add('supercharger', pulley(.22, .12), 'black', scSpin);
      const c2 = new THREE.Group(); part('supercharger').any.add(c2); add('supercharger', at(pulley(.45, .12, 1), -2.88), 'black', c2); c2.userData.c = 1; rotors.push(c2);
      const h = hull([[0, 0, .48], [zc[0], PL[0], .25]]); ribbon(h, -2.88, .1, .03, 'supercharger'); scBelt = new Loop('supercharger', -2.88, [[0, 0, .484], [zc[0], PL[0], .254]], 24, box(-.05, .05, -.004, .004, -.03, .03), 'white');
    }
    /* intercooler and pipes */
    const TX = 2.37, icY = -.72, icZ = 2.15, filt = (x, y, z, dir) => { add('throttle', at(lathe([[0, .62], [.17, .62], [.19, .58], [.3, .08], [.3, 0], [.18, 0]], 'x', 40).scale(dir, 1, 1), x, y, z), 'red').material.side = THREE.DoubleSide; add('throttle', merge(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2, c = curve([[.06, .305 * cos(a), .305 * sin(a)], [.58, .2 * cos(a), .2 * sin(a)]]); return at(tube(c, .012, 2).scale(dir, 1, 1), x, y, z); })), 'white'); };
    let feed; const pipe = (id, g, m) => { add(id, g, m, part(id).full); add(id, g, 'glass', part(id).cut); };
    const cz = -1.9, cy = 1.62 + .5 * big, start = [1.05, cy, cz];
    if (ic) {
      const p2 = 'intercooler', fins = []; for (let i = 0; i < 46; i++) fins.push(box(-1.3 + i * .0578, -1.29 + i * .0578, icY - .3, icY + .3, icZ - .07, icZ + .07)); for (let i = 0; i < 9; i++) fins.push(box(-1.32, 1.32, icY - .31 + i * .0755, icY - .29 + i * .0755, icZ - .085, icZ + .085));
      add(p2, merge(fins), 'forged'); const tank = s => at(lathe([[0, -.38], [.13, -.37], [.15, -.3], [.15, .3], [.13, .37], [0, .38]], 'y', 28), s * 1.42, icY, icZ); add(p2, merge([tank(1), tank(-1)]), 'steelDark');
      const back2 = [[-1.42, icY + .36, icZ], [-1.6, .2, icZ + .28], [-2.0, 1.6, icZ + .35], [-1.7, 3.2, icZ + .3], [-1.2, 3.75, icZ + .1]];
      const cold = [[1.42, icY + .34, icZ], [2.0, .3, icZ + .1], [2.75, 1.6, icZ - .1], [2.95, 3.2, PL[1] + .1], [2.8, PL[0], PL[1]], [TX, PL[0], PL[1]]];
      if (turbo) { const hot = [start, [1.6, cy + .05, cz], [2.6, 1.6, cz + .1], [3.15, .5, -1.2], [3.2, -.5, .2], [2.7, -1.05, 1.5], [1.0, -1.12, icZ], [-1.0, -1.12, icZ], [-1.42, icY - .3, icZ]]; pipe(p2, tube(hot, .13, 80), 'iron'); pipe(p2, tube(cold, .13, 60), 'forged'); feed = [hot, [[-1.42, icY, icZ], [1.42, icY, icZ]], cold]; }
      else if (sc) { pipe(p2, tube(back2, .1, 40), 'forged'); pipe(p2, tube([[1.42, icY + .34, icZ], [1.7, .4, icZ + .28], [1.9, 2.0, icZ + .3], [1.6, 3.4, icZ + .2], [1.2, 3.78, icZ]], .1, 40), 'iron'); feed = null; }
      else { pipe(p2, tube(cold, .13, 60), 'forged'); feed = [[[-1.42, icY, icZ], [1.42, icY, icZ]], cold]; filt(-1.55, icY, icZ, -1); }
      paths.ic = sc ? [[[1.2, 3.78, icZ], [1.6, 3.4, icZ + .2], [1.9, 2.0, icZ + .3], [1.7, .4, icZ + .28], [1.42, icY + .2, icZ]], [[1.42, icY, icZ], [-1.42, icY, icZ]], back2] : null;
    } else { paths.ic = null; if (turbo) { const q = [start, [1.7, cy + .15, cz], [2.6, 2.9, -1.6], [2.95, 3.7, -.6], [3.05, PL[0], .7], [2.85, PL[0], PL[1]], [TX, PL[0], PL[1]]]; pipe('throttle', tube(q, .13, 70), 'steelDark'); feed = [q]; } }
    if (!feed) { filt(TX, PL[0], PL[1], 1); feed = [[[TX + .9, PL[0], PL[1]], [TX, PL[0], PL[1]], [1.6, PL[0], PL[1]]]]; }
    if (turbo) filt(1.12, 1.62, -1.9, 1);
    paths.feed = feed; paths.run = CX.map(x => [[x > 0 ? x + .25 : x + .5, PL[0], PL[1]], ...RUN(x).slice().reverse(), [x, 2.34, .23], [x, 2.0, .16], [x, 1.55, .05]]);
    paths.ex = runE.map((q, i) => [[CX[i], 1.75, -.05], [CX[i], 2.2, -.18], ...q, ...(turbo ? [[.05, 1.7, -1.9], [-.2, 1.62, -1.9]] : []), ...down.slice(1)]);
    makeFlows();
  }
  function clear(g) { for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; if (c.isGroup) clear(c); g.remove(c); if (c.geometry && c.userData.part !== 'spring') c.geometry.dispose(); if (c.isInstancedMesh) c.dispose(); } }

  /* ---------- gas in the cylinders ---------- */
  const GAS = { intake: new THREE.Color('#3aa7ff'), comp: new THREE.Color('#7a5cf0'), power: new THREE.Color('#ff5a14'), burn: new THREE.Color('#ffd23c'), ex: new THREE.Color('#8b8078') };
  const gas = CX.map(x => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.388, .388, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: .4, depthWrite: false, toneMapped: false })); m.position.x = x; m.renderOrder = 2; scene.add(m);
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffc02e', transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); f.position.set(x, 2.2, 0); f.renderOrder = 3; scene.add(f); return { m, f };
  });
  /* force arrows on the pistons, turn arrows on shafts */
  const arrows = CX.map(x => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#d81e05', toneMapped: false }); g.add(new THREE.Mesh(at(cyl(.05, .5, 'y', 16), 0, .5), m), new THREE.Mesh(at(cyl(.001, .24, 'y', 24, .13), 0, .13), m)); g.position.set(x, 0, .42); g.visible = false; scene.add(g); return g; });
  const turn = (() => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#d81e05', toneMapped: false }), R = 1; g.add(new THREE.Mesh(new THREE.TorusGeometry(R, .035, 10, 60, 1.7).rotateY(PI / 2), m)); const c = new THREE.Mesh(new THREE.ConeGeometry(.11, .24, 20), m); c.position.set(0, R, .1); c.rotation.x = PI / 2; g.add(c); g.visible = false; scene.add(g); return g; })();
  const TURN = { flywheel: [2.75, 0, 0, 1.3, 1], belt: [-2.95, PU.alt[1], PU.alt[0], .32, 2.65] };

  /* ---------- particles for air, gas, oil, coolant and fuel ---------- */
  const MAXP = 700, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), MAXP); dots.frustumCulled = false; dots.raycast = () => { }; dots.renderOrder = 4; scene.add(dots);
  dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3);
  let flows = []; const COL = { air: '#0d6fe0', hot: '#ff7b1c', gas: '#ff5a14', ash: '#6d6660', oil: '#f0a010', cool: '#07b5aa', fuel: '#e6237a', amp: '#ffe14a' };
  const flow = (kind, pts, n, r, speed, c0, c1, gate, show) => { const c = pts.map ? curve(pts) : pts, L = c.getLength(), K = 80, T = []; for (let i = 0; i <= K; i++) T.push(c.getPointAt(i / K)); return { kind, T, K, n, r, v: speed / L, a: new THREE.Color(c0), b: new THREE.Color(c1), gate, show, ph: Array.from({ length: n }, (_, i) => i / n), jit: Array.from({ length: n }, () => [(Math.random() - .5), (Math.random() - .5), (Math.random() - .5)]) }; };
  function makeFlows() {
    flows = [];
    CX.forEach((x, i) => {
      flows.push(flow('air', paths.run[i], 16, .034, 2.6, COL.air, COL.air, th => lift.at((th - OFF[i] - CENTRE.camIn) / 2) / lift.L));
      flows.push(flow('gas', paths.ex[i], 24, .034, 3.4, COL.gas, COL.ash, th => .12 + lift.at((th - OFF[i] - CENTRE.camEx) / 2) / lift.L));
      flows.push(flow('fuel', [[x, INJ[i].b.y, INJ[i].b.z], [x, 2.56, .5], [x, 2.4, .3]], 9, .018, 1.6, COL.fuel, COL.fuel, th => { const a = ((th - OFF[i]) % 720 + 720) % 720; return a > 350 && a < 500 ? 1 : 0; }, 'gateHide'));
    });
    const f = paths.feed, tb = build.air === 'smallT' || build.air === 'bigT';
    f.forEach((p, i) => flows.push(flow('feed', p, i === 1 && f.length === 3 ? 26 : f.length > 1 && i !== 1 ? 34 : 16, .036, 1.5, tb && i === 0 ? COL.hot : (tb && i === 1 ? COL.hot : COL.air), tb && i === 0 && f.length > 1 ? COL.hot : tb && f.length === 1 ? COL.hot : COL.air, () => 1)));
    if (paths.ic) paths.ic.forEach((p, i) => flows.push(flow('feed', p, 16, .034, 1.5, i < 2 ? COL.hot : COL.air, i < 1 ? COL.hot : COL.air, () => 1)));
    if (tb) flows.push(flow('feed', [[2.2, 1.62, -1.9], [1.4, 1.62, -1.9], [.85, 1.62, -1.9]], 12, .034, 1.4, COL.air, COL.air, () => 1));
    const o = 'oil', O = COL.oil;
    flows.push(flow(o, [[-1.42, -1.2, -.33], [-1.45, -.9, -.33], [-1.7, -.72, -.32], [-2.02, -.5, -.24], [-2.22, -.2, -.1], [-2.28, .1, -.3], [-1.9, .35, -.9], [-1.4, .4, -1.1], [-1.0, .35, -1.4], [-1.0, .35, -1.05], [-1.0, .42, -.78]], 34, .034, .9, O, O, () => 1));
    flows.push(flow(o, [[-1.0, .42, -.78], [-2.0, .44, -.78], [2.0, .44, -.78]], 26, .032, .9, O, O, () => 1));
    [-2.07, -1.06, 0, 1.06, 2.07].forEach((x, i) => { flows.push(flow(o, [[x, .44, -.78], [x, .4, -.4], [x, .2, -.12], [x, 0, .24]], 7, .028, .7, O, O, () => 1)); flows.push(flow(o, [[x + .1, -.02, .23], [x + .12, -.3, .22], [x + .1, -.75, .15], [x * .5 - .6, -.98, .1]], 7, .03, .9, O, O, () => 1)); });
    flows.push(flow(o, [[2.0, .44, -.78], [2.02, 1.6, -.72], [2.0, 2.9, -.7], [1.6, CAMY + .22, -CAMZ], [-1.8, CAMY + .22, -CAMZ]], 34, .03, .9, O, O, () => 1)); flows.push(flow(o, [[2.0, 2.9, -.7], [1.9, CAMY + .24, 0], [1.6, CAMY + .24, CAMZ], [-1.8, CAMY + .24, CAMZ]], 24, .03, .9, O, O, () => 1));
    const w = 'cool', W = COL.cool, zc = .52; flows.push(flow(w, [[-2.52, 1.5, .62], [-2.2, 1.45, zc], [-1.06, 1.3, zc], [0, 1.4, zc], [1.06, 1.3, zc], [2.0, 1.5, zc], [2.06, 1.6, 0], [2.0, 1.5, -zc], [0, 1.4, -zc], [-2.0, 1.6, -zc]], 60, .036, 1.1, W, W, () => 1));
    [-1.06, 0, 1.06].forEach(x => flows.push(flow(w, [[x, 1.2, .5], [x, 1.5, .1], [x, 1.75, -.1], [x, 1.9, -.45]], 6, .03, .6, W, W, () => 1))); flows.push(flow(w, [[2.0, 1.6, zc], [2.0, 2.4, .4], [1.0, 2.75, .1], [-1.0, 2.75, .1], [-2.0, 2.7, .3], [-2.35, 2.6, .9], [-2.5, 2.7, 1.6]], 40, .034, 1.0, W, '#3bd3b0', () => 1));
    flows.push(flow(w, [[-2.5, 1.3, 1.62], [-2.5, 1.48, 1.37], [-2.5, 1.53, 1.0], [-2.52, 1.52, .7]], 10, .034, 1.0, W, W, () => 1));
    flows.push(flow('amp', [[-1.95, PU.alt[1], PU.alt[0]], [-1.7, 1.9, -1.6], [-1.6, 1.4, -2.0], [-1.6, .4, -2.2]], 10, .03, 1.2, COL.amp, COL.amp, () => 1));
  }

  /* ---------- floor ---------- */
  const floorM = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 10, 128, 128, 126); r.addColorStop(0, 'rgba(0,12,18,.62)'); r.addColorStop(.45, 'rgba(0,12,18,.34)'); r.addColorStop(1, 'rgba(0,12,18,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 7.2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); s.position.y = -1.63; s.raycast = () => { }; scene.add(s);
    const d = new THREE.Mesh(new THREE.CircleGeometry(4.6, 96).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false })); d.position.y = -1.65; d.raycast = () => { }; scene.add(d); return { s, d };
  })();
  const stand = part('stand'); add('stand', merge([-1.75, 1.75].flatMap(x => [box(x - .07, x + .07, -1.64, .1, -1.24, -1.1), box(x - .07, x + .07, -1.64, -1.54, -1.5, 1.35), box(x - .07, x + .07, -.05, .1, -1.24, -.98)]).concat([box(-1.75, 1.75, -1.64, -1.54, -1.24, -1.1)])), 'black');

  /* ---------- exploded view offsets ---------- */
  const EX = { cover: [0, 3.5, 0], coil: [0, 4.3, 0], camIn: [0, 2.55, .35], camEx: [0, 2.55, -.35], spring: [0, 1.95, 0], valveIn: [0, 1.95, .1], valveEx: [0, 1.95, -.1], plug: [0, 2.7, 0], head: [0, 1.25, 0], gasket: [0, .7, 0], block: [0, 0, -2.9], pan: [0, -.5, -2.9], stand: [0, -.5, -2.9],
    chain: [-1.1, 0, 0], frontCover: [-2.1, 0, 0], belt: [-3.1, 0, 0], waterPump: [-2.7, 0, .4], oilPump: [-.65, 0, 0], flywheel: [1.2, 0, 0], starter: [1.2, 0, -2.6], oilFilter: [0, 0, -4.2], intake: [0, 1.25, 2.4], injector: [0, 1.75, 1.6], throttle: [.6, 1.25, 2.4], exhaust: [0, 1.25, -2.8], turbo: [0, 1.0, -3.6], supercharger: [0, 1.9, 2.4], intercooler: [0, 0, 1.8] };
  for (const k in EX) part(k).ex.set(...EX[k]);

  /* ---------- state ---------- */
  let build = {}, mode = 'cut', sel = null, theta = 40, goal = null, playing = !still, rate = 26, explode = 0, thr = .5, time = 0, showFlow = true, hoverId = null, pullT = -1, startT = 0, hidden = new Set(), dirty = true;
  const INFO = Object.fromEntries(PARTS.map(p => [p.id, p])), REB = [[['cam'], buildCam, ['camIn', 'camEx']], [['piston'], buildPiston, ['piston']], [['crank'], buildCrank, ['crank']], [['rod', 'crank'], buildRod, ['rod']], [['fly'], buildFly, ['flywheel']], [['air', 'ic', 'exh'], buildAir, []]];
  const fits = id => !INFO[id] || !INFO[id].needs || INFO[id].needs(build);
  function setBuild(b) {
    const old = build; build = { ...b };
    for (const [keys, fn] of REB) if (keys.some(k => old[k] !== b[k])) fn(b);
    const flash = { cam: ['camIn', 'camEx'], piston: ['piston'], crank: ['crank'], rod: ['rod'], fly: ['flywheel'], exh: ['exhaust'], air: ['intake', 'turbo', 'supercharger'], ic: ['intercooler'] };
    if (old.air) for (const k in flash) if (old[k] !== b[k]) flash[k].forEach(i => parts[i].glow = 1);
    if (sel && !fits(sel)) select(null); applyMode();
  }
  function applyMode() {
    for (const k in parts) { const p = parts[k], c = mode === 'cut'; p.full.visible = !c; p.cut.visible = c; p.g.visible = !hidden.has(k) && fits(k); }
    parts.cover.full.children.forEach(m => { if (m.material === parts.cover.m.text) m.visible = true; });
    const g = mode === 'cut'; gas.forEach(o => { o.m.visible = g; o.f.visible = false; }); dirty = true;
  }
  function targets() {
    const i = INFO[sel];
    for (const k in parts) parts[k].want = !sel ? 1 : k === sel ? 1 : (i.ghost || []).includes(k) ? .22 : i.near.includes(k) ? 1 : .07;
    if (sel === 'block' || sel === 'head') for (const k of ['piston', 'crank', 'rod', 'valveIn', 'valveEx']) parts[k].want = sel === 'head' && k[0] !== 'v' ? .25 : .5;
  }
  const bb = new THREE.Box3(), sph = new THREE.Sphere();
  function boundsOf(id) { const p = parts[id]; bb.makeEmpty(); scene.updateMatrixWorld(true); p.g.traverseVisible(o => { if (o.isInstancedMesh) { const im = o; const m = new THREE.Matrix4(); for (let i = 0; i < im.count; i += 4) { im.getMatrixAt(i, m); bb.expandByPoint(new V3().setFromMatrixPosition(m).add(p.g.position)); } } else if (o.isMesh) bb.expandByObject(o); }); return bb.getBoundingSphere(sph); }
  const ONE = { valveIn: 1, valveEx: 1, spring: 1, plug: 1, coil: 1, piston: 1.5, ring: 1, rod: 1.5, injector: 1.4 };   // repeated parts: look at the first two, not all four
  const PV = { oilFilter: [0, 0, -.7], frontCover: [-1.3, 0, 0], gasket: [0, .28, 1.6], cover: [0, 1.0, 0], head: [0, 1.1, 0] };
  const FRAME = { turbo: [[.35, 1.75, -1.75], 1.3], supercharger: [[-.3, 3.7, 1.5], 2.1], intercooler: [[.6, 1.0, .9], 3.0], exhaust: [[0, 1.75, -1.3], 2.0], camIn: [[-.7, 3.15, .4], 1.9], camEx: [[-.7, 3.15, -.4], 1.9], oilPump: [[-2.0, -.35, -.1], 1.0] };
  let fly = null, inset = [0, 0, 0, 0], shift = null;
  function look(target, radius, dir, quick) {
    const d = new V3(...dir).normalize(), v = cam.fov * D2R, W = canvas.clientWidth - inset[1] - inset[3], H = canvas.clientHeight - inset[0] - inset[2], a = max(.3, W / max(1, H));
    const dist = radius / sin(v / 2) * max(1, 1.0 / min(1, a)) * (canvas.clientHeight / max(80, H));
    const to = { t: target.clone(), p: target.clone().add(d.multiplyScalar(dist)) };
    if (quick || still) { ctl.target.copy(to.t); cam.position.copy(to.p); fly = null; } else fly = { k: 0, t0: ctl.target.clone(), p0: cam.position.clone(), ...to };
    dirty = true;
  }
  let room = 1; const curDir = () => { const d = cam.position.clone().sub(ctl.target); return [d.x, d.y, d.z]; };
  function home(quick, dir) { mode === 'ex' ? look(new V3(.1, 2.35, -.5), 6.5 * room, dir || [-.62, .3, 1], quick) : look(new V3(.32, 1.42, .1), 3.42 * room, dir || [-.52, .34, 1], quick); }
  function focus(id, dir) {
    const i = INFO[id], s = boundsOf(id), c = s.center.clone(); let r = s.radius;
    if (ONE[id] && mode !== 'ex') { c.x = CX[0] * .5 + CX[1] * .5 - (ONE[id] > 1.2 ? .0 : .1); r = min(r, 1.0 * ONE[id]); }
    if (FRAME[id] && mode !== 'ex') { c.set(...FRAME[id][0]); r = FRAME[id][1]; }
    if (PV[id] && mode !== 'ex' && !still) { const q = new V3(...PV[id]); c.addScaledVector(q, .5); r += q.length() * .4; }
    look(c, max(.75, r * 1.12), dir || i.dir);
  }
  function select(id, opt = {}) {
    if (id && (!parts[id] || !fits(id))) return; const ch = id !== sel; sel = id; hidden.delete(id); targets(); applyMode(); pullT = -1; startT = 0;
    if (id && INFO[id].pull && !still && mode !== 'ex') pullT = 0;
    if (id) { if (!opt.stay) focus(id); } else if (ch && !opt.stay) home(); if (ch || opt.force) on.select && on.select(id); dirty = true;
  }
  function setMode(m) { mode = m; hidden.clear(); applyMode(); const e = m === 'ex' ? 1 : 0; if (still) explode = e; if (sel) { targets(); if (m !== 'ex' && explode === 0) focus(sel); else { sel = null; targets(); on.select && on.select(null); home(); } } else home(); }

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const list = []; for (const k in parts) if (parts[k].g.visible && k !== 'stand') parts[k].g.traverseVisible(o => o.isMesh && o.userData.part && list.push(o));
    const h = ray.intersectObjects(list, false); if (!h.length) return null;
    const solid = h.find(o => o.object.material.userData.base > .5 && parts[o.object.userData.part].op > .5); return (solid || h[0]).object.userData.part;
  }
  let down = null, lastMove = 0;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.pointerId]; });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { on.pick(pick(e)); } down = null; });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || e.buttons) { setHover(null); return; } const n = performance.now(); if (n - lastMove < 45) return; lastMove = n; setHover(pick(e), e); });
  canvas.addEventListener('pointerleave', () => setHover(null));
  function setHover(id, e) { hoverId = id; canvas.style.cursor = id ? 'pointer' : 'grab'; on.hover && on.hover(id && INFO[id] ? id : null, e); dirty = true; }
  ctl.addEventListener('start', () => { fly = null; }); ctl.addEventListener('change', () => { dirty = true; });

  /* ---------- frame ---------- */
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, ACC = new THREE.Color('#ff3b0f'), HOV = new THREE.Color('#ffffff'), tmpC = new THREE.Color();
  const strokeOf = i => { const a = ((theta - OFF[i]) % 720 + 720) % 720; return [a, a < 180 ? 'Power' : a < 360 ? 'Exhaust' : a < 540 ? 'Intake' : 'Compression']; };
  function pose(dt) {
    const t = theta * D2R; crankSpin.rotation.x = flySpin.rotation.x = crankGear.rotation.x = spin.crankP.rotation.x = spin.gIn.rotation.x = t;
    spin.gOut.rotation.x = t * 6 / 7; spin.altP.rotation.x = t * .485 / .205; spin.pumpP.rotation.x = spin.imp.rotation.x = t * .485 / .315;
    camSpin.camIn.rotation.x = camSpin.camEx.rotation.x = t / 2; chain.move(-t * CR); beltMarks.move(-t * .485);
    if (scSpin) { scSpin.rotation.x = t * .484 / .254; scBelt.move(-t * .484); } rotors.forEach(g => { g.rotation.x = g.userData.c ? t : g.userData.d * t * 1.2 + (g.userData.d < 0 ? PI / 3 : 0); });
    const L = PIN_TOP - throwR; let hot = -1, hk = 0;
    CX.forEach((x, i) => {
      const a = t + (i === 0 || i === 3 ? 0 : PI), cy = throwR * cos(a), cz = throwR * sin(a), y = cy + sqrt(L * L - cz * cz);
      pist[i].position.y = ringG[i].position.y = rods[i].position.y = y; rods[i].rotation.x = -Math.asin(cz / L); bigEnds[i].position.set(x, cy, cz);
      const [d, name] = strokeOf(i), G = gas[i], top = 2.24, bot = y + CROWN + .004, h = max(.02, top - bot);
      G.m.scale.y = h; G.m.position.y = bot + h / 2; const c = G.m.material.color;
      if (name === 'Power') { c.copy(GAS.burn).lerp(GAS.power, min(1, d / 50)).lerp(GAS.ex, max(0, (d - 70) / 130)); G.m.material.opacity = .72 - .3 * d / 180; } else if (name === 'Exhaust') { c.copy(GAS.ex).lerp(GAS.power, max(0, .3 - (d - 180) / 200)); G.m.material.opacity = .42 - .1 * (d - 180) / 180; } else if (name === 'Intake') { c.copy(GAS.intake); G.m.material.opacity = .3; } else { c.copy(GAS.intake).lerp(GAS.comp, (d - 540) / 180); G.m.material.opacity = .3 + .4 * (d - 540) / 180; }
      const seen = mode === 'cut' && (!sel || INFO[sel].near.includes('gas') || ['block', 'head', 'rod', 'crank', 'piston', 'intake', 'exhaust'].includes(sel)); G.m.visible = seen;
      const fl = d < 80; G.f.visible = seen && fl; if (fl) { const k = min(1, d / 45); G.f.scale.set(.36 * k + .02, min(h * .55, .42 * k + .02), .36 * k + .02); G.f.position.y = 2.22 - G.f.scale.y * .5; G.f.material.opacity = .9 * (1 - max(0, d - 35) / 45); }
      const sp = d > 708 || d < 8; spark[i].visible = sp && mode === 'cut' && parts.plug.op > .5; if (sp) { spark[i].rotation.set(time * 31, time * 17, 0); spark[i].scale.setScalar(.7 + .9 * abs(sin(time * 40 + i))); }
      if (d < 110) { const k = d < 15 ? d / 15 : 1 - (d - 15) / 95; if (k > hk) { hk = k; hot = i; } }
      const ar = arrows[i], sa = ['piston', 'rod', 'crank', 'ring'].includes(sel) && mode === 'cut' && d > 3 && d < 165; ar.visible = sa; if (sa) { const k = d < 20 ? .6 + d / 50 : max(.35, 1 - (d - 20) / 200); ar.scale.set(1, k, 1); ar.position.y = y + CROWN + .02; ar.position.z = 0; }
    });
    fire.intensity = mode === 'cut' && hot >= 0 && parts.plug.op > .05 ? hk * 5 : 0; if (hot >= 0) fire.position.set(CX[hot], 1.95, .25);
    for (const v of valves) { const f = lift.at((theta - OFF[v.i] - CENTRE[v.k]) / 2); v.mv.position.y = -f; const topY = STEM - .03 - f; v.rt.position.y = topY; v.sm.scale.y = topY - .43; }
    const want = playing ? min(1, .16 + rate / 150) : .16; thr += ((sel === 'throttle' ? .5 - .46 * cos(time * 1.3) : want) - thr) * min(1, dt * 4); if (plate) plate.rotation.y = 0, plate.rotation.z = 0, plate.rotation.y = thr * PI / 2 * .97;
    wheels.forEach(w => { w.rotation.x += dt * (playing ? 6 + rate * .22 : 0); });
    /* starter engages in a loop while it is selected */
    if (sel === 'starter' && playing) { startT += dt; const c = startT % 5, e = c < .4 ? c / .4 : c < 2.6 ? 1 : c < 2.9 ? 1 - (c - 2.6) / .3 : 0; pinion.position.x = 2.1 + .3 * e; pinion.rotation.x = e > .9 ? -t * 1.15 / .128 : pinion.rotation.x; } else pinion.position.x = 2.1;
    const T = TURN[sel]; turn.visible = !!T && mode !== 'ex'; if (T) { turn.position.set(T[0], T[1], T[2]); turn.scale.setScalar(T[3]); turn.rotation.x = t * T[4]; }
  }
  const JX = { air: .1, gas: .1, feed: .13, oil: .035, cool: .1, fuel: .1, amp: .02 };
  function drawFlows(dt) {
    let n = 0; const f = INFO[sel] && INFO[sel].flow, vis = k => { if (mode === 'ex' || !showFlow) return false; if (k === 'oil') return f === 'oil'; if (k === 'cool') return f === 'coolant'; if (k === 'amp') return sel === 'belt'; if (mode === 'full' && !f) return false; if (!sel) return mode === 'cut'; if (k === 'air') return ['intake', 'valveIn', 'camIn', 'head', 'supercharger', 'piston', 'throttle'].includes(sel) || f === 'air'; if (k === 'gas') return ['exhaust', 'valveEx', 'camEx', 'head', 'turbo', 'piston'].includes(sel); if (k === 'feed') return ['throttle', 'intake', 'turbo', 'supercharger', 'intercooler'].includes(sel); if (k === 'fuel') return sel === 'injector' || sel === 'valveIn'; };
    const sp = playing || goal !== null ? .35 + rate / 32 : 0;
    for (const F of flows) {
      if (!vis(F.kind)) continue; const g = F.gate(theta), j = JX[F.kind], thK = F.kind === 'feed' && sel === 'throttle' ? thr * 1.6 : 1;
      for (let i = 0; i < F.n && n < MAXP; i++) {
        let p = F.ph[i] = (F.ph[i] + dt * F.v * sp * g * thK) % 1; if (F.show === 'gateHide' && !g) continue; const q = p * F.K, a = floor(q), k = q - a, A = F.T[a], Bp = F.T[min(F.K, a + 1)], J = F.jit[i];
        VV.set(A.x + (Bp.x - A.x) * k + J[0] * j * 2, A.y + (Bp.y - A.y) * k + J[1] * j * 2, A.z + (Bp.z - A.z) * k + J[2] * j * 2); const s = F.r * min(1, p * 12, (1 - p) * 8); S1.set(s, s, s); M4.compose(VV, Q.identity(), S1); dots.setMatrixAt(n, M4); dots.setColorAt(n, tmpC.copy(F.a).lerp(F.b, p)); n++;
      }
    }
    S1.set(1, 1, 1); dots.material.depthTest = !sel; dots.count = n; if (n) { dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true; }
  }
  function fade(dt) {
    let busy = false; const k = still ? 1 : min(1, dt * 7);
    for (const id in parts) {
      const p = parts[id], w = id === 'stand' && sel ? .15 : p.want; if (abs(p.op - w) > .004) { p.op += (w - p.op) * k; busy = true; } else p.op = w;
      p.glow = max(0, p.glow - dt * 1.1); const hv = hoverId === id && id !== sel ? .1 : 0;
      for (const n in p.m) { const m = p.m[n], o = p.op * m.userData.base, tr = m.userData.clear || o < .985; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = o; m.depthWrite = o > .5; if (m.emissive) { m.emissive.copy(p.glow > 0 ? ACC : HOV); m.emissiveIntensity = p.glow > 0 ? p.glow * .7 : hv; } }
      const sh = p.op > .6; if (p.sh !== sh) { p.sh = sh; p.g.traverse(o => { if (o.isMesh && o.material.userData.base === 1) o.castShadow = sh; }); }
    } return busy;
  }
  let labels = null, last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    const dt = max(0, min(.05, (now - last) / 1000)); last = now; time += dt;
    if (goal !== null) { const d = goal - theta, s = max(40, abs(d) * 2.6) * dt; if (abs(d) <= s) { theta = goal; goal = null; on.jumped && on.jumped(); } else theta += s; dirty = true; } else if (playing) { theta += rate * 6 * dt; dirty = true; } if (theta > 72000) theta -= 72000;
    const e = mode === 'ex' ? 1 : 0; if (explode !== e) { explode += (e - explode) * min(1, dt * 3.2); if (abs(explode - e) < .002) explode = e; dirty = true; }
    let pull = 0; if (pullT >= 0) { pullT += dt; const c = pullT; pull = c < 1 ? ease(c) : c < 2.6 ? 1 : c < 3.6 ? 1 - ease(c - 2.6) : 0; if (c > 3.6) pullT = -1; dirty = true; }
    for (const id in parts) { const p = parts[id]; p.g.position.copy(p.ex).multiplyScalar(explode); if (id === sel && pull && PV[id]) p.g.position.addScaledVector(VV.set(...PV[id]), pull); }
    if (fade(dt)) dirty = true; for (const id in parts) if (parts[id].glow > 0) dirty = true;
    if (fly) { fly.k = min(1, fly.k + dt / .9); const k = ease(fly.k); ctl.target.lerpVectors(fly.t0, fly.t, k); cam.position.lerpVectors(fly.p0, fly.p, k); if (fly.k === 1) fly = null; dirty = true; }
    if (shift && !recentre(still ? 1 : min(1, dt * 9))) dirty = true; ctl.update(); cam.updateMatrixWorld(); watchCamera(dt); if (!dirty) return; dirty = false; pose(dt); drawFlows(dt); renderer.render(scene, cam); on.frame && on.frame(theta);
  }
  /* keep the engine centred in the part of the stage that panels leave free */
  function recentre(k) {
    const w = canvas.clientWidth, h = canvas.clientHeight, x = (inset[1] - inset[3]) / 2, y = (inset[2] - inset[0]) / 2; if (!shift) shift = [x, y];
    shift[0] += (x - shift[0]) * k; shift[1] += (y - shift[1]) * k; const done = abs(x - shift[0]) + abs(y - shift[1]) < .5; if (done) shift = [x, y];
    cam.setViewOffset(w, h, shift[0], shift[1], w, h); cam.updateProjectionMatrix(); return done;
  }
  /* label anchors: a point on each part, tried in order until one is in plain sight */
  const ANCHOR = { camIn: [[-1.06, 3.5, .6]], camEx: [[1.06, 3.5, -.6]], chain: [[-2.42, 1.75, .6], [-2.42, 1.75, -.6]], waterPump: [[-2.78, 1.62, .78]], belt: [[-2.6, 2.05, -1.0], [-2.3, 2.1, -1.3]], valveIn: [[1.415, 2.33, .3]], valveEx: [[-.705, 2.33, -.3]], spring: [[-.355, 2.85, .5], [.355, 2.85, -.5]], injector: [[.53, 3.12, 1.14]], throttle: [[2.15, 4.2, 1.96], [2.15, 4.3, 1.5]], coil: [[1.59, 4.06, .1], [1.59, 4.06, -.1]], piston: [[-1.59, 0, .39]], ring: [[.53, 0, .4]], rod: [[-.53, 0, .12]], crank: [[1.06, .12, .16], [-1.06, .1, .17]], flywheel: [[2.4, -.3, 1.12], [2.5, .3, -1.05]], pan: [[-.9, -1.15, 0], [.6, -.6, .92], [.6, -.6, -.92]], block: [[0, 1.0, .01], [0, 1.2, .68], [-2.15, 1.2, -.4], [0, .3, -.96]], head: [[1.06, 2.75, .01], [.53, 2.36, .87], [.53, 3.0, -.87]], gasket: [[2.1, 2.17, .01], [0, 2.17, .66]], cover: [[.8, 3.87, -.3], [.5, 3.88, .46]], frontCover: [[-2.55, 2.3, .2]], intake: [[-.6, 4.36, 1.86], [-1.59, 3.3, 1.7]], exhaust: [[.6, 2.3, -1.6], [-1.3, 2.62, -1.1]], starter: [[1.6, .4, -1.46]], oilFilter: [[-1, .35, -1.56]], turbo: [[.4, 1.75, -2.0]], supercharger: [[-.4, 4.4, 1.95]], intercooler: [[-.5, -.7, 2.24]], plug: [[.53, 2.7, .06]], bearing: [[0, .1, .2]] };
  const AP = new V3(), DIR = new V3();
  function anchor(id, i) {
    const a = ANCHOR[id][i]; AP.set(...a); if (id === 'piston' || id === 'ring') { const k = id === 'piston' ? 0 : 2; AP.y = pist[k].position.y + (id === 'piston' ? .0 : .17); } if (id === 'rod') { AP.y = rods[1].position.y - .6; AP.z += sin(rods[1].rotation.x) * -.6; }
    return AP.add(parts[id].g.position);
  }
  const onScreen = v => { const q = v.project(cam); return [(q.x + 1) / 2 * canvas.clientWidth, (1 - q.y) / 2 * canvas.clientHeight, q.z < 1]; };
  function inSight(id) {
    if (!parts[id] || !ANCHOR[id] || !parts[id].g.visible) return -1; const list = []; for (const k in parts) if (parts[k].g.visible) parts[k].g.traverseVisible(o => o.isMesh && o.userData.part && list.push(o));
    for (let i = 0; i < ANCHOR[id].length; i++) { const p = anchor(id, i).clone(), d = p.distanceTo(cam.position); ray.set(cam.position, DIR.copy(p).sub(cam.position).normalize()); const h = ray.intersectObjects(list, false).find(o => o.object.material.userData.base > .5 || o.object.userData.part === id); if (!h || h.object.userData.part === id && h.distance > d - .6 || h.distance > d - .07) return i; }
    return -1;
  }
  let camKey = '', stillT = 0, told = false;
  function watchCamera(dt) {
    const e = cam.matrixWorld.elements, k = [e[12], e[13], e[14], e[8], e[9], shift && shift[0], shift && shift[1], explode, cam.aspect].map(v => (v || 0).toFixed(3)).join();
    if (k !== camKey) { camKey = k; stillT = 0; if (told !== 'moving') { told = 'moving'; on.move && on.move(); } } else if (told !== 'still') { stillT += dt; if (stillT > .16 && !fly) { told = 'still'; on.still && on.still(); } }
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(min(devicePixelRatio || 1, small ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h;
    shift = null; recentre(1); dirty = true;
  }
  const api = {
    setBuild, select, setMode, home, resize, get selected() { return sel; }, get mode() { return mode; }, get playing() { return playing; }, get moving() { return !!fly || goal !== null || explode !== (mode === 'ex' ? 1 : 0); },
    inset(a) { inset = a; dirty = true; }, refit() { const d = curDir(); sel ? focus(sel, d) : home(false, d); }, room(v) { room = v; }, spot(x, y, z) { return onScreen(new V3(x, y, z)); }, inSight, at(id, i) { return onScreen(anchor(id, i)); }, labelled: Object.keys(ANCHOR), get theta() { return ((theta % 720) + 720) % 720; }, stop() { goal = null; playing = false; }, play(v) { playing = v; goal = null; dirty = true; }, rate(v) { rate = v; }, flow(v) { showFlow = v; dirty = true; },
    goStroke(n) { const mid = { Power: 62, Exhaust: 268, Intake: 455, Compression: 640 }[n], cur = ((theta % 720) + 720) % 720; let d = mid - cur; if (d <= 1) d += 720; goal = theta + d; playing = false; if (still) { theta = goal; goal = null; } dirty = true; },
    strokes: () => CX.map((_, i) => strokeOf(i)), hide(id) { hidden.add(id); select(null, { stay: 1 }); applyMode(); }, showAll() { hidden.clear(); applyMode(); }, get hidden() { return hidden.size; },
    ground(c) { floorM.d.material.color.set(c); dirty = true; }, fits, setTheta(v) { theta = v; dirty = true; }, poke() { dirty = true; }, lettering(s) { parts.cover.write(s); dirty = true; }, get stats() { return renderer.info.render; },
    start(b) { setBuild(b); targets(); resize(); home(true); requestAnimationFrame(frame); }
  };
  return api;
};
