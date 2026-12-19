import { candles, candleImage } from '../src/candles.js';
import { normalizeScene } from './scene.js';
import { origins, overlayMessage, siteOrigin } from './protocol.js';

const scriptId = 'candle-overlay';
const stateKey = 'overlay';
const art = new Map();
let pending = Promise.resolve();

function queue(operation) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}

async function state() {
  return (await chrome.storage.session.get(stateKey))[stateKey] ?? null;
}

async function broadcast(next) {
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(tabs.map(({ id }) => chrome.tabs.sendMessage(id, {
    type: overlayMessage,
    scene: next?.scene ?? null,
    ownsOverlay: next?.tabId === id,
  })));
}

async function save(next) {
  await chrome.storage.session.set({ [stateKey]: next });
  await broadcast(next);
}

async function configureOverlay(refreshTabs = false) {
  const allowed = await chrome.permissions.contains({ origins });
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
  if (!allowed) {
    if (scripts.length) await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
    if (await state()) await save(null);
    return false;
  }

  if (!scripts.length) {
    await chrome.scripting.registerContentScripts([{ id: scriptId, matches: origins, js: ['overlay.js'] }]);
  }
  if (refreshTabs || !scripts.length) {
    const tabs = await chrome.tabs.query({ url: origins });
    await Promise.allSettled(tabs.map(({ id }) => chrome.scripting.executeScript({
      target: { tabId: id }, files: ['overlay.js'],
    })));
  }
  return true;
}

async function candleArtwork(id) {
  if (!candles.some((candle) => candle.id === id)) return null;
  if (!art.has(id)) {
    const response = await fetch(chrome.runtime.getURL(candleImage(id).slice(1)));
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    art.set(id, btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')));
  }
  return art.get(id);
}

async function handleSite(message, tabId) {
  const current = await state();
  if (message.action === 'status') return { ownsOverlay: current?.tabId === tabId };
  if (message.action === 'hide') {
    if (current?.tabId === tabId) await save(null);
    return { ownsOverlay: false };
  }

  const scene = normalizeScene(message.scene);
  if (!scene) return { error: 'invalid-scene' };
  if (message.action === 'show') {
    if (!(await configureOverlay())) return { error: 'site-access-required' };
  } else if (message.action !== 'sync' || current?.tabId !== tabId) {
    return {};
  }
  await save({ tabId, scene });
  return { ownsOverlay: true };
}

async function handlePopup(action) {
  if (action === 'hide') await save(null);
  const allowed = action === 'allow' ? await configureOverlay(true) : await chrome.permissions.contains({ origins });
  return { allowed, showing: Boolean(await state()) };
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !message) return false;
  let operation;
  if (message.type === 'overlay:get' && sender.tab) {
    operation = pending.then(state).then((entry) => entry?.scene ?? null);
  } else if (message.type === 'overlay:art' && sender.tab) {
    operation = candleArtwork(message.candleId);
  } else if (message.type === 'site' && sender.origin === siteOrigin && sender.tab) {
    operation = queue(() => handleSite(message, sender.tab.id));
  } else if (message.type === 'popup' && sender.url === chrome.runtime.getURL('popup.html')) {
    operation = queue(() => handlePopup(message.action));
  } else {
    return false;
  }
  operation.then(reply, () => reply({ error: 'overlay-unavailable' }));
  return true;
});

function refreshOverlay() {
  void queue(() => configureOverlay(true)).catch(() => {});
}

chrome.runtime.onInstalled.addListener(refreshOverlay);
chrome.permissions.onAdded.addListener(refreshOverlay);
chrome.permissions.onRemoved.addListener(refreshOverlay);
