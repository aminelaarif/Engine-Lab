# Engine Lab

An interactive 3D car engine that runs in the browser. Open it up, click any part to see what it does, then swap parts and see how each one changes power, speed, fuel use, stability and engine life.

## What you can do

- **Explore.** Click a part, or its label, to focus on it, see it move, and read what it does and what happens when it fails.
- **Tune.** Swap parts in 14 categories, including turbos, camshafts, pistons, exhaust, fuel, gearing and tyres. Each option shows its trade-offs before you choose it, and the instrument strip keeps the car's numbers in view.
- **Results.** Compare your car with the standard one, see the power curve, and repair bad combinations with "Fix it".
- **Change the view.** Switch between cutaway, closed and exploded, change the animation speed, or drag the four-stroke timeline to turn the engine by hand.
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
| `sim.js` | Physics model, part options, ready-made builds, warnings and automatic repairs |
| `parts.js` | Text for each engine part |
| `model.js` | The 3D engine: shapes, movement, particles, camera and clicking |
| `app.js` | The three modes, the sliding sheet, labels, results and links between them |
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

## Layout

From 900 px wide, the engine takes about 70% of the window and the panel sits beside it. On narrower windows and phones the engine fills the screen, the panel becomes a sheet you can drag to three heights, and the three modes move to a bar at the bottom.

## About the numbers

The figures come from a simplified model of a 1.8 litre, 1,230 kg front-wheel-drive hatchback. They show the direction and rough size of each change, not what a specific car will do. Stability and engine life are scores out of 100 designed for this app, not measurements.

## Built with

[Three.js](https://threejs.org/) r147 and plain JavaScript.
