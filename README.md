# Candle Goes Out

A virtual candle timer for studying, reading, writing, or anything that needs your attention. Click **Study** in the headline to name your activity, choose a candle, and light it.

[Open Candle Goes Out](https://candle-goes-out.vercel.app)

- **Timed** lets you choose a preset or enter a duration from 1 minute to 15 hours. The stage shows the countdown.
- **Mystery time** picks a random whole-minute duration within the chosen candle's range and keeps the exact countdown hidden.
- **Pop out** displays a transparent candle over webpages when the Chrome extension is installed and has website access. The website also supports [video Picture-in-Picture](https://developer.chrome.com/blog/watch-video-using-picture-in-picture), document Picture-in-Picture, and a regular popup.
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

## Chrome extension

Download the ZIP from **Chrome extension** on [Candle Goes Out](https://candle-goes-out.vercel.app). Unzip it, open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`. From the extension's toolbar menu, choose **Allow candle overlay**, refresh the live site, then click **Pop out**. The overlay runs on supported HTTP and HTTPS pages. Chrome's internal screens and pages that restrict extensions, such as the Chrome Web Store, are excluded.

The extension uses site access to draw the candle on webpages. It keeps the selected candle and current timer in browser session storage. It does not collect browsing data or send session data to a server. A timer continues from its saved deadline after its website tab is closed. Open the extension's toolbar menu to hide the overlay.

`npm run build:extension` produces an unpacked build in `work/chrome-extension/` and the upload ZIP in `dist/downloads/`. The Chrome Web Store dashboard accepts this ZIP with `manifest.json` at its root. After the listing is published, set `VITE_CHROME_WEB_STORE_URL` to its `https://chromewebstore.google.com/detail/…` URL in Vercel and redeploy to switch the website button to the listing.

The app uses JavaScript, CSS, and Vite. Activity and preferences are stored in the browser and the current session belongs to its tab. No account or backend is needed. Browsers may suspend updates or audio when the device sleeps. When the page runs again, it calculates the remaining time from the saved deadline.

The candle artwork lives in `public/candles/`. The unlit candles were generated on transparent atlases, cropped to individual assets, and optimized as WebP. The flame, glow, and smoke are drawn and animated in CSS.
