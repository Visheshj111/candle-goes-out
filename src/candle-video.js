import { candleImage } from './candles.js';

const width = 360;
const height = 420;
const frameRate = 18;
const lighting = {
  idle: ['#51382a', 'brightness(.83) saturate(.85)'],
  running: ['#845133', 'brightness(1.07) saturate(1.04)'],
  paused: ['#68432d', 'brightness(.94) saturate(.96)'],
  complete: ['#362820', 'brightness(.63) saturate(.75)'],
};

function drawFlame(context, x, y, flicker) {
  context.save();
  context.translate(x, y);
  context.rotate(flicker * 0.11);
  context.scale(1 - flicker * 0.09, 1 + flicker * 0.08);

  const flame = context.createRadialGradient(1, -9, 1, 1, -15, 26);
  flame.addColorStop(0, '#fffce7');
  flame.addColorStop(0.33, '#fff0bd');
  flame.addColorStop(0.65, '#ffbf67');
  flame.addColorStop(1, '#f07435');
  context.fillStyle = flame;
  context.shadowColor = '#ff9146';
  context.shadowBlur = 23;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(-15, 0, -10, -20, 4, -37);
  context.bezierCurveTo(1, -24, 19, -9, 0, 0);
  context.fill();
  context.restore();
}

function drawCandle(context, image, { candle, phase, wax }, time) {
  const [glow, filter] = lighting[phase];
  const background = context.createRadialGradient(180, 198, 12, 180, 198, 246);
  background.addColorStop(0, glow);
  background.addColorStop(0.68, '#2d1f18');
  background.addColorStop(1, '#1b1411');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  if (!image.complete || !image.naturalWidth) return;

  const ratio = image.naturalWidth / image.naturalHeight;
  const candleWidth = Math.min(candle.width * 1.26, height * 0.57 * ratio);
  const candleHeight = candleWidth / ratio * wax;
  const bottom = 326;
  const x = (width - candleWidth) / 2;
  const y = bottom - candleHeight;

  context.save();
  context.translate(width / 2, bottom - 2);
  context.scale(1, 0.26);
  const shadow = context.createRadialGradient(0, 0, 1, 0, 0, candleWidth * 0.76);
  shadow.addColorStop(0, '#130b08dd');
  shadow.addColorStop(1, '#130b0800');
  context.fillStyle = shadow;
  context.fillRect(-candleWidth, -candleWidth, candleWidth * 2, candleWidth * 2);
  context.restore();

  context.filter = filter;
  context.drawImage(image, x, y, candleWidth, candleHeight);
  context.filter = 'none';

  if (phase === 'running' || phase === 'paused') {
    const [wickX, wickY] = candle.wick;
    const flicker = Math.sin(time / 210) * 0.64 + Math.sin(time / 93) * 0.36;
    drawFlame(context, x + candleWidth * wickX / 100, y + candleHeight * wickY / 100, flicker);
  }
}

export async function openCandleVideo(initial, onClose) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Candle drawing surface unavailable');
  const image = new Image();
  const video = document.createElement('video');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene = initial;
  let animation;
  let startupTimeout;

  function draw() {
    const time = scene.phase === 'running' && !motion.matches ? performance.now() : 0;
    drawCandle(context, image, scene, time);
  }

  function syncAnimation() {
    clearInterval(animation);
    animation = undefined;
    if (scene.phase === 'running' && !motion.matches) {
      animation = setInterval(draw, 1000 / frameRate);
    }
    draw();
  }

  const stream = canvas.captureStream(frameRate);
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  image.addEventListener('load', draw);
  image.src = candleImage(scene.candle.id);
  draw();

  function release() {
    clearInterval(animation);
    motion.removeEventListener('change', syncAnimation);
    image.removeEventListener('load', draw);
    video.pause();
    video.srcObject = null;
    for (const track of stream.getTracks()) track.stop();
  }

  try {
    // A canvas stream needs to supply its first frame before PiP can open.
    await Promise.race([video.play(), new Promise((_, reject) => {
      startupTimeout = setTimeout(() => reject(new Error('Candle stream did not start')), 1500);
    })]);
    await video.requestPictureInPicture();
  } catch (error) {
    release();
    throw error;
  } finally {
    clearTimeout(startupTimeout);
  }

  const view = {
    isPictureInPicture: true,
    get closed() { return document.pictureInPictureElement !== video; },
    close() {
      if (!view.closed) void document.exitPictureInPicture().catch(() => {});
      release();
    },
    render(next) {
      const changedCandle = next.candle !== scene.candle;
      const changedPhase = next.phase !== scene.phase;
      const changedWax = next.wax !== scene.wax;
      scene = next;
      if (changedCandle) image.src = candleImage(scene.candle.id);
      if (changedPhase) syncAnimation();
      else if ((changedCandle || changedWax) && !animation) draw();
    },
  };

  video.addEventListener('leavepictureinpicture', () => {
    release();
    onClose(view);
  }, { once: true });
  motion.addEventListener('change', syncAnimation);
  syncAnimation();
  return view;
}
