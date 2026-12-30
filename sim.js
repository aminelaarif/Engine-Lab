/* Engine and car model. Pure functions, no DOM.
   One 1.8 litre four-cylinder petrol engine in a 1,230 kg front-wheel-drive hatchback.
   Each part changes physical inputs (compression, air mass, friction, weight, grip...);
   power, speed and fuel are then calculated, so combinations interact. */
(function (root) {
  const SHOP = [
    { id: 'air', name: 'Air feed', part: 'intake', group: 'Engine', why: 'An engine is an air pump. More air per cycle means more fuel can burn.', opts: [
      { id: 'na', name: 'Natural intake', text: 'The pistons suck in air at normal pressure. Simple, smooth and cheap to run.', set: {} },
      { id: 'smallT', part: 'turbo', name: 'Small turbo', text: 'Exhaust gas spins a small compressor. Pushes 0.6 bar of extra air from low revs.', set: { boost: .6, spool0: 1300, spool1: 2300, fall: .4, ceff: .72, lag: .22, surge: 4, mass: 18, bp: .97 } },
      { id: 'bigT', part: 'turbo', name: 'Big turbo', text: 'Pushes 1.1 bar, but the heavy wheel wakes up late, then hits hard.', set: { boost: 1.1, spool0: 2600, spool1: 4300, fall: .05, ceff: .76, lag: .9, surge: 13, mass: 26, bp: .98 } },
      { id: 'sc', part: 'supercharger', name: 'Supercharger', text: 'A belt from the crankshaft drives the compressor. Instant push, but it steals power to turn.', set: { boost: .5, sc: 1, ceff: .62, lag: 0, surge: 0, mass: 30 } } ] },
    { id: 'ic', name: 'Intercooler', part: 'intercooler', group: 'Engine', why: 'Squeezing air heats it. Cooler air is denser and resists knock.', opts: [
      { id: 'none', name: 'No intercooler', text: 'Boosted air reaches the engine hot. Fine on a natural engine.', set: {} },
      { id: 'front', name: 'Front intercooler', text: 'A radiator for the intake air. Only useful with a turbo or supercharger.', set: { ic: .75, mass: 9, cda: .01 } } ] },
    { id: 'cam', name: 'Camshafts', part: 'camIn', group: 'Engine', why: 'The lobe shape decides how far and how long the valves open.', opts: [
      { id: 'eco', name: 'Eco cams', text: 'Short, low lobes. Strong at low revs, runs out of breath early.', set: { peak: 3100, ve: .955, low: .3, high: .3, rev: 5900, part: 1.045, lift: .8 } },
      { id: 'stock', name: 'Standard cams', text: 'A compromise that works everywhere.', set: {} },
      { id: 'sport', name: 'Sport cams', text: 'Taller, wider lobes move the power up the rev range.', set: { peak: 5200, ve: 1.04, low: .46, high: .28, rev: 7300, part: .965, idle: 4, lift: 1.18, wear: 3 } },
      { id: 'race', name: 'Race cams', text: 'Huge lobes. Great at high revs, rough and weak at idle.', set: { peak: 6400, ve: 1.1, low: .66, high: .3, rev: 8300, part: .9, idle: 11, lift: 1.36, wear: 9 } } ] },
    { id: 'piston', name: 'Pistons', part: 'piston', group: 'Engine', why: 'The crown shape sets the compression ratio: how hard the mixture is squeezed.', opts: [
      { id: 'stock', name: 'Cast pistons, 10.5:1', text: 'Standard aluminium castings.', set: {} },
      { id: 'high', name: 'Forged high compression, 12.5:1', text: 'Domed crown. More work from every drop, but it needs better fuel to avoid knock.', set: { cr: 12.5, limP: 1.5, dome: 1 } },
      { id: 'low', name: 'Forged low compression, 8.5:1', text: 'Dished crown. Leaves room for lots of boost, lazy without it.', set: { cr: 8.5, limP: 1.7, dome: -1 } } ] },
    { id: 'rod', name: 'Connecting rods', part: 'rod', group: 'Engine', why: 'Rods carry the full force of combustion and get yanked at every turn.', opts: [
      { id: 'stock', name: 'Standard rods', text: 'Good to about 240 Nm and 6,800 rpm.', set: {} },
      { id: 'forged', name: 'Forged steel rods', text: 'Good to about 470 Nm and 7,800 rpm.', set: { rodNm: 470, rodRev: 7800, fr: 1.005 } },
      { id: 'ti', name: 'Titanium rods', text: 'As strong as steel and much lighter, so the engine revs freely and safely higher.', set: { rodNm: 500, rodRev: 8800, fr: .97, inertia: -.02 } } ] },
    { id: 'crank', name: 'Crankshaft', part: 'crank', group: 'Engine', why: 'The throw of the crank sets how far each piston travels.', opts: [
      { id: 'stock', name: 'Standard crank, 1.8 litre', text: '87.3 mm stroke.', set: {} },
      { id: 'stroker', name: 'Stroker crank, 2.0 litre', text: '97 mm stroke. More displacement and torque, but pistons move faster so it revs lower.', set: { stroke: 97, revMul: .93, mass: 2, wear: 3 } },
      { id: 'light', name: 'Lightened crank', text: 'Slimmer counterweights. Spins up faster, runs a little rougher.', set: { inertia: -.03, idle: 3, fr: .99, wear: 3 } } ] },
    { id: 'fly', name: 'Flywheel', part: 'flywheel', group: 'Engine', why: 'A heavy wheel smooths the pulses between power strokes.', opts: [
      { id: 'stock', name: 'Steel flywheel, 9 kg', text: 'Smooth idle and easy starts.', set: {} },
      { id: 'light', name: 'Light flywheel, 4 kg', text: 'The engine gains and loses revs quicker. Easier to stall, more vibration.', set: { inertia: -.075, idle: 4, mass: -5 } } ] },
    { id: 'exh', name: 'Exhaust manifold', part: 'exhaust', group: 'Engine', why: 'Burnt gas that cannot get out leaves less room for fresh air.', opts: [
      { id: 'stock', name: 'Cast manifold', text: 'Quiet and durable, but tight at high flow.', set: {} },
      { id: 'sport', name: 'Tubular 4-2-1 headers', text: 'Smooth pipes help pull gas out in the middle of the rev range.', set: { choke: .022, veMul: 1.02, mass: -6 } },
      { id: 'race', name: 'Long 4-1 race headers', text: 'Best flow at high revs, a little weaker low down, very loud.', set: { choke: .008, veMul: 1.03, lowAdd: .06, mass: -9 } } ] },
    { id: 'fuel', name: 'Fuel', part: 'injector', group: 'Engine', why: 'Octane is resistance to knock, not extra energy.', opts: [
      { id: '95', name: 'Petrol, 95 octane', text: 'What this engine was designed for.', set: {} },
      { id: '98', name: 'Petrol, 98 octane', text: 'Lets high compression or boost run without knock. No gain on a standard engine.', set: { ron: 98.5 } },
      { id: 'e85', name: 'E85 ethanol blend', text: 'Cools the intake air and resists knock very well, but holds less energy per litre.', set: { ron: 105, lhv: 29.8, afr: 9.95, dens: .78, chill: 8 } } ] },
    { id: 'ecu', name: 'Engine computer map', part: 'plug', group: 'Engine', why: 'Software picks spark timing, fuel mix and boost pressure.', opts: [
      { id: 'eco', name: 'Eco map', text: 'Lean cruise, gentle boost, early upshifts.', set: { boostMul: .85, part2: 1.045, eff: .985, margin: 1.12, revMul2: .95, wear: -3 } },
      { id: 'stock', name: 'Standard map', text: 'Safe on any day and any road.', set: {} },
      { id: 'sport', name: 'Sport map', text: 'More boost and spark timing closer to the knock limit.', set: { boostMul: 1.2, part2: .98, eff: 1.025, margin: .88, wear: 5 } } ] },
    { id: 'cool', name: 'Cooling', part: 'waterPump', group: 'Engine', why: 'Only about a third of the fuel energy reaches the wheels. Most of the rest is heat.', opts: [
      { id: 'stock', name: 'Standard radiator', text: 'Enough for about 190 hp of steady work.', set: {} },
      { id: 'big', name: 'Large radiator and oil cooler', text: 'Handles about 400 hp. Adds a little weight and drag.', set: { coolHp: 400, mass: 8, cda: .012, wear: -2 } } ] },
    { id: 'gear', name: 'Final drive gearing', part: null, group: 'Car', why: 'Gearing trades pull for speed. It adds no power.', opts: [
      { id: 'long', name: 'Long gearing', text: 'Lower revs at cruise. Saves fuel, feels lazier.', set: { fd: 3.5 } },
      { id: 'stock', name: 'Standard gearing', text: 'Balanced.', set: {} },
      { id: 'short', name: 'Short gearing', text: 'Pulls harder in each gear, but shifts sooner and revs higher on the motorway.', set: { fd: 4.28 } } ] },
    { id: 'tyre', name: 'Tyres', part: null, group: 'Car', why: 'Four hand-sized patches of rubber pass every newton to the road.', opts: [
      { id: 'eco', name: 'Eco tyres', text: 'Roll easily, grip less.', set: { mu: .86, crr: .0078 } },
      { id: 'stock', name: 'Road tyres', text: 'All-round tyres.', set: {} },
      { id: 'sport', name: 'Sport tyres', text: 'Softer rubber, stiffer walls.', set: { mu: 1.08, crr: .012 } },
      { id: 'semi', name: 'Semi-slick tyres', text: 'Track rubber. Excellent when warm and dry, poor in rain.', set: { mu: 1.24, crr: .0145 } } ] },
    { id: 'wing', name: 'Aerodynamics', part: null, group: 'Car', why: 'Air can press the car onto the road, but it always charges drag for it.', opts: [
      { id: 'none', name: 'Standard body', text: 'Low drag, a little light at high speed.', set: {} },
      { id: 'wing', name: 'Rear wing and splitter', text: 'Presses the tyres down at speed. Costs top speed and fuel.', set: { cda: .11, cla: .55, mass: 9 } } ] }
  ];

  const STOCK = { air: 'na', ic: 'none', cam: 'stock', piston: 'stock', rod: 'stock', crank: 'stock', fly: 'stock', exh: 'stock', fuel: '95', ecu: 'stock', cool: 'stock', gear: 'stock', tyre: 'stock', wing: 'none' };
  const PRESETS = [
    { id: 'stock', name: 'Standard', set: {} },
    { id: 'eco', name: 'Economy', set: { cam: 'eco', ecu: 'eco', gear: 'long', tyre: 'eco' } },
    { id: 'daily', name: 'Fast daily', set: { air: 'smallT', ic: 'front', exh: 'sport', fuel: '98', rod: 'forged', cool: 'big', tyre: 'sport' } },
    { id: 'rev', name: 'High-rev track', set: { cam: 'race', piston: 'high', rod: 'ti', crank: 'light', fly: 'light', exh: 'race', fuel: 'e85', ecu: 'sport', cool: 'big', gear: 'short', tyre: 'semi', wing: 'wing' } },
    { id: 'top', name: 'Top speed', set: { air: 'bigT', ic: 'front', cam: 'sport', piston: 'low', rod: 'forged', exh: 'race', fuel: 'e85', ecu: 'sport', cool: 'big', tyre: 'sport' } },
    { id: 'bad', name: 'How to break it', set: { air: 'bigT', piston: 'high', ecu: 'sport', fuel: '95' } }
  ];

  const BASE = { stroke: 87.3, cr: 10.5, limP: 1.05, dome: 0, peak: 4300, ve: .975, low: .36, high: .2, rev: 6600, part: 1, part2: 1, idle: 0, lift: 1, wear: 0,
    boost: 0, boostMul: 1, spool0: 0, spool1: 1, fall: 0, ceff: .7, lag: 0, surge: 0, sc: 0, bp: 1, ic: 0, choke: .05, veMul: 1, lowAdd: 0,
    rodNm: 240, rodRev: 6800, fr: 1, revMul: 1, revMul2: 1, ron: 95, lhv: 42.7, afr: 14.7, dens: .745, chill: 0, eff: 1, margin: 1, coolHp: 190,
    inertia: .16, mass: 1230, cda: .66, cla: -.06, crr: .0105, mu: .96, fd: 3.9 };
  const ADD = { mass: 1, cda: 1, cla: 1, inertia: 1, idle: 1, wear: 1 }, MUL = { fr: 1, revMul: 1 };
  const GEARS = [2.95, 1.74, 1.27, 1.0, .82, .69], RT = .31, ETA = .92, G = 9.81, RHO = 1.184;

  function spec(b) {
    const s = { ...BASE };
    for (const c of SHOP) {
      const o = c.opts.find(o => o.id === b[c.id]).set;
      for (const k in o) s[k] = ADD[k] ? s[k] + o[k] : MUL[k] ? s[k] * o[k] : o[k];
    }
    s.vd = Math.PI / 4 * .081 ** 2 * s.stroke / 1000 * 4;
    s.redline = Math.round(s.rev * s.revMul * s.revMul2 / 50) * 50;
    s.boost *= s.boostMul;
    return s;
  }
  const otto = cr => 1 - Math.pow(cr, -.3);
  const fmep = n => .9 + .15 * n + .025 * n * n;             // bar, n in 1000 rpm

  /* Knock index: 1.0 = standard engine flat out on 95 octane. Pressure, temperature, octane. */
  const TE0 = 298 * Math.pow(10.5, .32) * 1.25;
  function knockIndex(s, pr, T) {
    const p = pr * Math.pow(s.cr / 10.5, 1.32), te = T * Math.pow(s.cr, .32) * 1.25;
    return Math.pow(95 / s.ron, 3.4) * Math.pow(p, 1.7) * Math.exp(3000 * (1 / TE0 - 1 / te));
  }

  function torqueAt(s, rpm, withBoost) {
    const n = rpm / 1000, x = rpm / s.peak;
    let ve = s.ve * s.veMul * (1 - (x < 1 ? s.low + s.lowAdd : s.high) * (x - 1) ** 2) * s.bp;
    let pr = 1;
    if (withBoost && s.boost) {
      if (s.sc) pr = 1 + s.boost * Math.min(1, .4 + .6 * rpm / 4500);
      else {
        const u = Math.max(0, Math.min(1, (rpm - s.spool0) / (s.spool1 - s.spool0)));
        pr = 1 + s.boost * u * u * (3 - 2 * u) * (1 - s.fall * Math.max(0, (rpm - 5000) / 2000));
      }
    }
    const T1 = 298, dT = T1 * (Math.pow(pr, .286) - 1) / s.ceff;
    const T = T1 + dT * (1 - s.ic) - s.chill, p = pr - (s.ic && pr > 1 ? .03 : 0);
    let air = ve * RHO * p * T1 / T;                           // kg per m3 swept
    const flow = air * s.vd * rpm / 120;
    air *= 1 - Math.min(.32, s.choke * (flow / .1) ** 2);
    const ki = knockIndex(s, p, T), limit = 1.75 * s.margin, over = Math.max(0, Math.log(ki / 1.75));
    const eta = .872 * otto(s.cr) * s.eff * Math.max(.6, 1 - .085 * over);
    const imep = air / s.afr * s.lhv * 1e6 * eta;
    let bmep = imep - fmep(n) * 1e5 * s.fr;
    let Tq = bmep * s.vd / (4 * Math.PI);
    if (s.sc && pr > 1) Tq -= flow * 1005 * dT / .85 / (rpm * Math.PI / 30);
    return { T: Math.max(0, Tq), flow, pr, ki, over, risk: Math.max(0, Math.log(ki / limit)) };
  }

  function run(b) {
    const s = spec(b), N = [], on = [], off = [];
    for (let r = 1000; r <= s.redline; r += 100) { N.push(r); on.push(torqueAt(s, r, 1)); off.push(torqueAt(s, r, 0)); }
    const curve = N.map((r, i) => ({ rpm: r, nm: on[i].T, hp: on[i].T * r * Math.PI / 30 / 735.5 }));
    const pk = (k) => curve.reduce((a, c) => c[k] > a[k] ? c : a);
    const pHp = pk('hp'), pNm = pk('nm'), iP = N.indexOf(pHp.rpm);
    const T = (rpm, w) => {
      const f = Math.max(0, Math.min(N.length - 1.001, (rpm - 1000) / 100)), i = f | 0, k = f - i;
      const g = a => a[i].T + (a[i + 1].T - a[i].T) * k;
      return g(off) + (g(on) - g(off)) * w;
    };
    // top speed: best gear where pull still beats drag
    const resist = v => .5 * RHO * s.cda * v * v + s.crr * (s.mass * G + .5 * RHO * s.cla * v * v);
    let top = 0;
    for (const g of GEARS) for (let v = 25; v < 110; v += .1) {
      const rpm = v / RT * g * s.fd * 30 / Math.PI;
      if (rpm > s.redline) break;
      if (T(rpm, 1) * g * s.fd * ETA / RT >= resist(v)) top = Math.max(top, v);
    }
    // 0-100 km/h, with grip limit, shifts and turbo lag
    let v = 0, t = 0, g = 0, w = s.lag ? .15 : 1, shift = 0; const dt = .01;
    let spin = 0;
    while (v < 27.78 && t < 40) {
      let rpm = v / RT * GEARS[g] * s.fd * 30 / Math.PI;
      if (rpm > s.redline * .985 && g < 5 && !shift) { g++; shift = .25; w *= s.lag ? .55 : 1; rpm = v / RT * GEARS[g] * s.fd * 30 / Math.PI; }
      w = s.lag ? Math.min(1, w + dt / s.lag * (1 - w) * 1.4) : 1;
      const launch = Math.min(s.redline * .6, 3000), r = Math.max(rpm, launch);
      let F = shift > 0 ? 0 : T(r, w) * GEARS[g] * s.fd * ETA / RT;
      const load = (s.mass * .62 * G - s.mass * G * .19 * Math.min(1, F / (s.mass * G)) + .2 * RHO * s.cla * v * v);
      const grip = s.mu * load; if (F > grip) { F = grip * .96; spin += dt; }
      const me = s.mass * 1.03 + s.inertia * (GEARS[g] * s.fd / RT) ** 2;
      v += Math.max(0, (F - resist(v)) / me) * dt; t += dt; shift = Math.max(0, shift - dt);
      if (shift < .001) shift = 0;
    }
    // everyday fuel: 40 % town, 35 % at 90 km/h, 25 % at 120 km/h
    const ek = .815 * otto(s.cr) * s.part * s.part2, MJL = s.lhv * s.dens;
    const cruise = kmh => {
      const v = kmh / 3.6, n = v / RT * .69 * s.fd * 30 / Math.PI / 1000;
      const P = resist(v) * v / ETA + (fmep(n) + .4) * 1e5 * s.fr * s.vd * n * 1000 / 120 + 600;
      return P / ek / 1e6 / MJL * 1e5 / v;
    };
    const town = () => {
      const E = 1.05 * .5 * s.mass * 13.9 ** 2 * 100 + s.crr * s.mass * G * 1e5 + .5 * RHO * s.cda * 1.4 * 81 * 1e5;
      const n = 1.45 * (s.fd / 3.9) ** .5, fr = (fmep(n) + .55) * 1e5 * s.fr * s.vd * n * 1000 / 120 * 12500;
      return (E / ETA + fr + 700 * 12500) / (ek * .8) / 1e6 / MJL * (1 + s.idle * .006);
    };
    const boostTax = 1 + (s.sc ? .05 : 0) + (s.boost && !s.sc ? .012 : 0);
    const fuel = (.4 * town() + .35 * cruise(90) + .25 * cruise(120)) * boostTax;
    // track fuel: 55 % of the time at full power, 130 km/h average
    const hard = on[iP].flow / (s.afr * .86) / s.dens * .55 * 100 / 130 * 3600;

    const topK = top * 3.6;
    const pull = Math.max(...curve.map(c => c.nm)) * GEARS[1] * s.fd * ETA / RT / (s.mu * s.mass * G * .52);
    const stab = clamp(74 - 42 * Math.max(0, pull - .7) - s.surge - s.idle * .7 + 58 * (s.mu - .96) + Math.max(-.06, s.cla) * 18 + 1 - Math.max(0, topK - 215) * .1 * (s.cla > .2 ? .3 : 1) - (s.mass - 1230) * .06);

    const risk = Math.max(...on.map(o => o.risk)), over = Math.max(...on.map(o => o.over));
    const load = pNm.nm / s.rodNm, revs = s.redline / s.rodRev;
    const maxP = Math.max(...on.map(o => o.pr)) - 1, heat = pHp.hp / s.coolHp;
    const life = clamp(88 - 62 * Math.max(0, load - .82) - 210 * Math.max(0, revs - .985) - 21 * risk - 34 * Math.max(0, maxP + .3 - s.limP) - 48 * Math.max(0, heat - .82)
      - s.wear - 9 * maxP - (s.redline - 6600) / 1000 * 3.2 + (s.fr < .98 ? 1 : 0));

    return { s, curve, hp: pHp.hp, hpAt: pHp.rpm, nm: pNm.nm, nmAt: pNm.rpm, t100: t, top: topK, fuel, hard, stab, life, spin, risk, over, load, revs, heat, maxP, pull,
      litres: s.vd * 1000, boostBar: maxP };
  }
  const clamp = v => Math.max(3, Math.min(98, v));

  /* What a careful engineer would say about a combination: [title, text, { fix }]. {names} are filled in. */
  const NOTES = {
    knock3: ['Severe knock', 'Part of the mixture explodes on its own instead of burning smoothly, and hammers the pistons. This engine would not last a hard drive.', { a: 'Cooler air, lower compression or higher octane.' }],
    knock2: ['Knock under load', 'The computer hears knock and delays the spark, which wastes power and adds heat.', { fuel: 'Try 98 octane or E85.', ic: 'Fit the intercooler.', cr: 'Lower compression or a calmer map.' }],
    load: ['Rods overloaded', 'They carry {nm} Nm but are only good for about {lim} Nm. A bent rod can punch through the block.', { a: 'Fit forged rods.' }],
    revs: ['Revving past the rods', 'The limiter is {red} rpm, the rods are safe to about {rod} rpm.', { ti: 'Titanium rods would cope.', a: 'Fit forged or titanium rods.' }],
    heat: ['Running hot', '{hp} hp makes more heat than this radiator can shed for long.', { a: 'Fit the large radiator and oil cooler.' }],
    boost: ['Too much boost for these pistons', 'Cast pistons crack between the ring grooves under high pressure.', { a: 'Fit forged pistons.' }],
    grip: ['More pull than grip', 'In second gear the front tyres spin before the engine is at full torque, and the steering tugs.', { semi: 'Longer gearing would calm it.', a: 'Fit grippier tyres or longer gearing.' }],
    icNone: ['Intercooler has nothing to cool', 'Without boost the intake air is already cool, so it only adds weight and drag.', { a: 'Remove it, or fit a turbo.' }],
    lowCr: ['Low compression without boost', 'You give up efficiency and get nothing back.', { a: 'Add boost, or go back to 10.5:1.' }],
    exhCam: ['Exhaust is holding the cams back', 'The valves now flow more than the cast manifold can carry away.', { a: 'Fit tubular headers.' }],
    camBoost: ['Race cams leak boost', 'Both valves are open together for longer, so some boosted air blows straight out of the exhaust.', { a: 'Sport cams suit a turbo better.' }],
    camTurbo: ['Cams and turbo disagree', 'The turbo wakes up just as the eco cams run out of breath.', { a: 'Use sport cams or the small turbo.' }],
    octane: ['Paying for octane you do not use', 'This engine does not knock on 95, so 98 changes almost nothing.', { a: 'Save the money.' }],
    idle: ['Rough idle', 'It shakes at traffic lights and wants to stall below about 1,200 rpm.', { a: 'Normal for a track engine, tiring in town.' }],
    ok: ['A healthy match', 'Nothing here is overloaded, and the parts work with each other.', { a: '' }]
  };
  /* Worst first. text and num let the page pass another language. */
  function notes(b, r, text = NOTES, num = n => Math.round(n).toLocaleString('en-US')) {
    const n = [], s = r.s, add = (lv, id, fix = 'a', v = {}) => {
      const [title, body, fixes] = text[id] || NOTES[id];
      n.push({ lv, id, title, text: body.replace(/\{(\w+)\}/g, (_, k) => num(v[k])), fix: fixes[fix] || '' });
    };
    if (r.risk > .9) add(3, 'knock3'); else if (r.risk > .3) add(2, 'knock2', b.fuel === '95' ? 'fuel' : s.boost && b.ic === 'none' ? 'ic' : 'cr');
    if (r.load > 1) add(3, 'load', 'a', { nm: r.nm, lim: s.rodNm });
    if (r.revs > 1.01) add(3, 'revs', b.rod === 'forged' ? 'ti' : 'a', { red: s.redline, rod: s.rodRev });
    if (r.heat > 1.02) add(2, 'heat', 'a', { hp: r.hp });
    if (r.maxP + .3 > s.limP + .25) add(2, 'boost');
    if (r.pull > 1.05) add(2, 'grip', b.tyre === 'semi' ? 'semi' : 'a');
    if (b.ic === 'front' && !s.boost) add(1, 'icNone');
    if (b.piston === 'low' && !s.boost) add(1, 'lowCr');
    if (['sport', 'race'].includes(b.cam) && b.exh === 'stock') add(1, 'exhCam');
    if (b.cam === 'race' && b.air !== 'na') add(1, 'camBoost');
    if (b.air === 'bigT' && b.cam === 'eco') add(1, 'camTurbo');
    if (b.fuel === '98' && r.over === 0 && b.piston === 'stock' && !s.boost) add(1, 'octane');
    if (s.idle >= 11) add(1, 'idle');
    n.sort((a, b) => b.lv - a.lv);
    if (!n.length) add(0, 'ok');
    return n;
  }
  /* Automatic repair: apply sensible changes in order until the warning is gone, then drop any that were not needed. */
  const blown = b => b.air !== 'na', to = (k, from, v) => b => [].concat(from).includes(b[k]) && { [k]: v };
  const KNOCK = [b => blown(b) && b.ic === 'none' && { ic: 'front' }, to('fuel', '95', '98'), to('ecu', 'sport', 'stock'), to('fuel', '98', 'e85'), b => b.piston === 'high' && { piston: blown(b) ? 'low' : 'stock' }, b => blown(b) && b.piston === 'stock' && { piston: 'low' }, to('ecu', 'stock', 'eco')];
  const CALM = [to('ecu', 'sport', 'stock'), to('ecu', 'stock', 'eco'), to('air', 'bigT', 'smallT')];
  const REPAIR = {
    knock3: KNOCK, knock2: KNOCK, load: [to('rod', 'stock', 'forged'), to('rod', 'forged', 'ti'), ...CALM], revs: [to('rod', 'stock', 'forged'), to('rod', 'forged', 'ti'), to('cam', 'race', 'sport')],
    heat: [to('cool', 'stock', 'big'), ...CALM], boost: [to('piston', 'stock', 'low'), ...CALM], grip: [to('tyre', ['eco', 'stock'], 'sport'), to('tyre', 'sport', 'semi'), to('gear', ['short', 'stock'], 'long'), ...CALM],
    icNone: [to('ic', 'front', 'none')], lowCr: [to('piston', 'low', 'stock')], exhCam: [to('exh', 'stock', 'sport')], camBoost: [to('cam', 'race', 'sport')], camTurbo: [to('cam', 'eco', 'sport')], octane: [to('fuel', '98', '95')]
  };
  function repair(b, id) {
    const has = x => notes(x, run(x)).some(n => n.id === id || (id.startsWith('knock') && n.id.startsWith('knock')));
    let x = { ...b }; for (const f of REPAIR[id] || []) { const d = f(x); if (d) x = { ...x, ...d }; if (!has(x)) break; }
    if (!REPAIR[id] || has(x)) return null;
    for (const k in b) if (x[k] !== b[k]) { const y = { ...x, [k]: b[k] }; if (!has(y)) x = y; }
    return x;
  }
  root.SIM = { SHOP, STOCK, PRESETS, NOTES, run, notes, repair, spec };
  if (typeof module !== 'undefined') module.exports = root.SIM;
})(typeof window !== 'undefined' ? window : globalThis);
