import { candleImage } from './candles.js';
import { openCandleVideo } from './candle-video.js';

export async function openCandleWindow(art, scene, onClose) {
  if (document.pictureInPictureEnabled && HTMLCanvasElement.prototype.captureStream) {
    try {
      return await openCandleVideo(scene, onClose);
    } catch {
      // Some platforms support document PiP even when video PiP cannot open.
    }
  }

  function mount(floating, isPictureInPicture) {
    const floatingDocument = floating.document;
    floatingDocument.title = 'Candle Goes Out';
    floatingDocument.documentElement.lang = 'en';
    const viewport = floatingDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    floatingDocument.head.append(viewport);

    for (const stylesheet of document.querySelectorAll('link[rel="stylesheet"], style')) {
      const copy = floatingDocument.importNode(stylesheet, true);
      if (stylesheet.tagName === 'LINK') copy.href = stylesheet.href;
      floatingDocument.head.append(copy);
    }

    floatingDocument.body.className = 'floating-body';
    const copy = floatingDocument.importNode(art, true);
    copy.removeAttribute('aria-hidden');
    copy.setAttribute('role', 'img');
    floatingDocument.body.replaceChildren(copy);
    const image = copy.querySelector('img');
    const view = {
      isPictureInPicture,
      get closed() { return floating.closed; },
      close() { floating.close(); },
      render({ candle, phase, wax, label }) {
        const path = candleImage(candle.id);
        if (image.getAttribute('src') !== path) {
          image.src = path;
          copy.style.setProperty('--candle-width', candle.width);
          copy.style.setProperty('--wick-x', `${candle.wick[0]}%`);
          copy.style.setProperty('--wick-y', `${candle.wick[1]}%`);
        }
        copy.dataset.phase = phase;
        copy.style.setProperty('--wax', wax);
        copy.setAttribute('aria-label', label);
      },
    };
    floating.addEventListener('pagehide', () => onClose(view), { once: true });
    return view;
  }

  function openPopup() {
    const floating = window.open('', 'candle-goes-out-popout', 'popup,width=300,height=340,resizable=yes');
    if (!floating) throw new Error('Popup blocked');
    return mount(floating, false);
  }

  if (!window.documentPictureInPicture) return openPopup();

  return window.documentPictureInPicture.requestWindow({ width: 280, height: 320 }).then(
    (floating) => mount(floating, true),
    openPopup,
  );
}
