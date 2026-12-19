# Candle Goes Out

A virtual candle timer for studying, reading, writing, or anything that needs your attention. Click **Study** in the headline to name your activity, choose a candle, and light it.

[Open Candle Goes Out](https://candle-goes-out.vercel.app)

- **Timed** lets you choose a preset or enter a duration from 1 minute to 15 hours. The stage shows the countdown.
- **Mystery time** picks a random whole-minute duration within the chosen candle's range and keeps the exact countdown hidden.
- **Pop out** opens a candle-only window that stays in sync with the session. On desktop browsers that support [Document Picture-in-Picture](https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API), the candle floats above other tabs and windows. Other browsers can open a regular popup.
- Pause, resume, reset, or turn on the optional completion chime. A running session keeps its deadline when you switch tabs or reload the page.

| Candle | Mystery duration |
| --- | --- |
| Classic Pillar | 20–35 min |
| Tiny Tealight | 5–12 min |
| Tall Beeswax | 40–65 min |
| Diwali Diya | 12–25 min |
| Christmas Glow | 25–45 min |
| Sleepy Cat | 15–30 min |
| Amber Jar | 1–2 hr |
| Hearth Bowl | 3–5 hr |
| Moonstone Pillar | 6–9 hr |
| Cathedral Pillar | 10–15 hr |

## Run locally

Use Node.js 22.12 or newer in the 22.x release line, or Node.js 24.

```sh
npm ci
npm run dev
```

Use `npm test` to check deadline and mystery-range behavior. Use `npm run build` to generate the static site in `dist/` and `npm run preview` to serve that build locally.

The app uses JavaScript, CSS, and Vite. Activity and preferences are stored in the browser and the current session belongs to its tab. No account or backend is needed. Browsers may suspend updates or audio when the device sleeps. When the page runs again, it calculates the remaining time from the saved deadline.

The candle artwork lives in `public/candles/`. The unlit candles were generated on transparent atlases, cropped to individual assets, and optimized as WebP. The flame, glow, and smoke are drawn and animated in CSS.
