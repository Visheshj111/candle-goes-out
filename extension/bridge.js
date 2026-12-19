import { fromExtension, fromPage, overlayMessage, siteOrigin } from './protocol.js';

function send(action, details = {}) {
  window.postMessage({ source: fromExtension, action, ...details }, siteOrigin);
}

window.addEventListener('message', async (event) => {
  if (event.source !== window || event.origin !== siteOrigin || event.data?.source !== fromPage) return;
  const { action, scene } = event.data;
  if (!['status', 'show', 'hide', 'sync'].includes(action)) return;
  try {
    const result = await chrome.runtime.sendMessage({ type: 'site', action, scene });
    if (result && action !== 'sync') send('status', result);
  } catch {
    if (action !== 'sync') send('disconnected');
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === overlayMessage) send('status', { ownsOverlay: message.ownsOverlay });
});
