export function openCandleWindow(art, onClose) {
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
    floating.addEventListener('pagehide', () => onClose(floating), { once: true });
    return { floating, art: copy, isPictureInPicture };
  }

  function openPopup() {
    const floating = window.open('', 'candle-goes-out-popout', 'popup,width=300,height=340,resizable=yes');
    if (!floating) throw new Error('Popup blocked');
    return mount(floating, false);
  }

  if (!window.documentPictureInPicture) return Promise.resolve().then(openPopup);

  return window.documentPictureInPicture.requestWindow({ width: 280, height: 320 }).then(
    (floating) => mount(floating, true),
    openPopup,
  );
}
