# Engine Lab

An interactive 3D car engine that runs in the browser. Open it up, click any part to see what it does, then swap parts and see how each one changes power, speed, fuel use, stability and engine life.

## What you can do

- **Explore the engine.** Click a part to focus on it, see it move, and read what it does and what happens when it fails.
- **Change the view.** Switch between cutaway, closed and exploded, slow the engine down, or jump to one stroke (intake, compression, power, exhaust).
- **Swap parts.** 14 categories, including turbos, camshafts, pistons, exhaust, fuel, gearing and tyres. Each option shows its trade-offs before you choose it.
- **Try ready-made builds.** From "Economy" to "How to break it".
- **Choose your language.** English or French, with the EN / FR switch. The app starts in your browser's language and remembers your choice.

## Run it

There is nothing to install or build. You need an internet connection, because Three.js and the font load from a CDN.

Open `index.html` in a browser, or start a local server:

```bash
python3 -m http.server 8000
```

Then go to <http://localhost:8000>.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page layout and styles |
| `sim.js` | Physics model, part options, ready-made builds and warnings |
| `parts.js` | Text for each engine part |
| `model.js` | The 3D engine: shapes, movement, particles, camera and clicking |
| `app.js` | Connects the page, the sidebar and the 3D engine |
| `lang.js` | Language switch, number formats and short English strings |
| `lang-fr.js` | All French text |

`sim.js` does not touch the page, so you can also use it in Node:

```js
const { STOCK, run } = require('./sim.js');

const standard = run(STOCK);
const turbo = run({ ...STOCK, air: 'smallT' });
console.log(Math.round(standard.hp), Math.round(turbo.hp));
```

### Add a part option

Add an entry to the right category in `SHOP` in `sim.js`. `set` lists the physical inputs that the part changes, such as compression, boost, weight or grip. The results are then calculated from them.

### Add a language

Copy `lang-fr.js`, translate the text, change the two-letter code at the top, and load the new file in `index.html` before `lang.js`. Its button appears by itself. Anything you leave out falls back to English.

## About the numbers

The figures come from a simplified model of a 1.8 litre, 1,230 kg front-wheel-drive hatchback. They show the direction and rough size of each change, not what a specific car will do. Stability and engine life are scores out of 100 designed for this app, not measurements.

## Built with

[Three.js](https://threejs.org/) r147 and plain JavaScript.
