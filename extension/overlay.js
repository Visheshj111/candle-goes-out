import { candles } from '../src/candles.js';
import { drawFlame } from '../src/candle-flame.js';
import { candleWax, phase } from '../src/timer.js';
import { overlayMessage } from './protocol.js';

function mountOverlay() {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('data-candle-goes-out-overlay', '');
  for (const [property, value] of Object.entries({
    all: 'initial', display: 'block', position: 'fixed', right: '16px', bottom: '16px',
    width: 'min(180px, 33vw)', margin: '0', padding: '0', border: '0',
    background: 'transparent', 'z-index': '2147483647', 'pointer-events': 'none',
  })) host.style.setProperty(property, value, 'important');

  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 300;
  canvas.style.width = '100%';
  canvas.style.height = 'auto';
  canvas.style.display = 'block';
  host.attachShadow({ mode: 'closed' }).append(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let candle;
  let bitmap;
  let frame;
  let lastFrame = -Infinity;
  let lastPhase;
  let updateId = 0;

  function draw(time) {
    frame = undefined;
    if (!bitmap || document.hidden) return;

    const now = Date.now();
    const current = phase(scene.session, now);
    const flickers = current === 'running' && !motion.matches;
    if (current !== lastPhase || time - lastFrame >= (motion.matches ? 1000 : 50)) {
      lastFrame = time;
      lastPhase = current;
      const ratio = bitmap.width / bitmap.height;
      const width = Math.min(candle.width, 226 * ratio);
      const height = width / ratio * candleWax(candle, scene.mode, scene.session, current, now);
      const x = (canvas.width - width) / 2;
      const y = canvas.height - height - 5;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, x, y, width, height);
      if (current === 'running' || current === 'paused') {
        const [wickX, wickY] = candle.wick;
        const flicker = flickers ? Math.sin(time / 210) * 0.64 + Math.sin(time / 93) * 0.36 : 0;
        drawFlame(context, x + width * wickX / 100, y + height * wickY / 100, flicker, 0.87);
      }
    }
    if (current === 'running') frame = requestAnimationFrame(draw);
  }

  function render() {
    cancelAnimationFrame(frame);
    lastFrame = -Infinity;
    draw(performance.now());
  }

  async function update(next) {
    const renderId = ++updateId;
    scene = next?.candleId ? next : null;
    if (!scene) {
      host.remove();
      cancelAnimationFrame(frame);
      bitmap?.close();
      bitmap = undefined;
      return;
    }

    if (!bitmap || candle?.id !== scene.candleId) {
      candle = candles.find(({ id }) => id === scene.candleId);
      if (!candle) return;
      cancelAnimationFrame(frame);
      bitmap?.close();
      bitmap = undefined;
      try {
        const bytes = await chrome.runtime.sendMessage({ type: 'overlay:art', candleId: candle.id });
        if (typeof bytes !== 'string' || renderId !== updateId) return;
        const data = Uint8Array.from(atob(bytes), (character) => character.charCodeAt(0));
        const image = await createImageBitmap(new Blob([data], { type: 'image/webp' }));
        if (renderId !== updateId) {
          image.close();
          return;
        }
        bitmap = image;
      } catch {
        return;
      }
    }
    if (!host.isConnected) document.documentElement.append(host);
    render();
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === overlayMessage) void update(message.scene);
  });
  document.addEventListener('visibilitychange', render);
  motion.addEventListener('change', render);
  void chrome.runtime.sendMessage({ type: 'overlay:get' }).then((initial) => {
    if (!updateId) return update(initial);
  }).catch(() => {});
}

if (!globalThis.candleGoesOutOverlayMounted) {
  globalThis.candleGoesOutOverlayMounted = true;
  mountOverlay();
}
