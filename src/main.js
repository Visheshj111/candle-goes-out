import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './style.css';
import {
  createIcons, CircleHelp, Download, EyeOff, Flame, Pause, Pencil, PictureInPicture2, Play,
  Puzzle, RotateCcw, Shuffle, Timer, Volume2, VolumeX, X,
} from 'lucide';
import { candles, candleImage, formatMysteryRange, mysteryMinutes } from './candles.js';
import { candleWax, formatTime, isTimedDuration, light, minute, minutesPerHour, phase, remaining, togglePause } from './timer.js';
import { openCandleWindow } from './popout.js';
import { prepareChime, ringChime } from './chime.js';
import { fromExtension, fromPage, siteOrigin } from '../extension/protocol.js';

const byId = (id) => document.getElementById(id);
const app = byId('app');
const candleOptions = byId('candle-options');
const sessionForm = byId('session-form');
const candleArt = byId('candle-art');
const activity = byId('activity');
const activityInput = byId('activity-input');
const customHours = byId('custom-hours');
const customMinutes = byId('custom-minutes');
const customFields = [customHours, customMinutes];
const customTrigger = byId('custom-trigger');
const popout = byId('popout');
const stageClock = byId('stage-clock');
const sound = byId('sound');
const help = byId('help');
const presetButtons = [...byId('duration').querySelectorAll('[data-minutes]')];
const modes = [...sessionForm.querySelectorAll('[name="mode"]')];
const actionIcons = [...sessionForm.querySelectorAll('[data-action]')];

const preferenceKey = 'candle-goes-out.preferences';
const sessionKey = 'candle-goes-out.session';

function readStorage(area, key) {
  try {
    return JSON.parse(window[area].getItem(key));
  } catch {
    return null;
  }
}

function writeStorage(area, key, value) {
  try {
    window[area].setItem(key, JSON.stringify(value));
  } catch {
    // The timer still works when browser storage is unavailable.
  }
}

const preferences = readStorage('localStorage', preferenceKey);
const saved = readStorage('sessionStorage', sessionKey);
const config = saved?.session ? saved : preferences;
let action = typeof preferences?.action === 'string' ? preferences.action.trim().slice(0, 28) || 'Study' : 'Study';
let candle = candles.find(({ id }) => id === config?.candleId) ?? candles[0];
let mode = config?.mode === 'mystery' ? 'mystery' : 'timed';
let minutes = isTimedDuration(config?.minutes) ? config.minutes : 25;
let custom = !presetButtons.some((button) => Number(button.dataset.minutes) === minutes);
let chime = preferences?.chime === true;
let session = saved?.session ?? null;
let currentPhase = phase(session);
let floatingCandle;
let popoutOpening = false;
let popoutScene;
let extensionAvailable = false;
let extensionShowing = false;

function save() {
  const values = { candleId: candle.id, mode, minutes };
  writeStorage('localStorage', preferenceKey, { ...values, action, chime });
  writeStorage('sessionStorage', sessionKey, { ...values, session });
}

function selectActivity(editing) {
  activity.hidden = editing;
  activityInput.hidden = !editing;
  if (editing) {
    activityInput.value = action;
    activityInput.focus();
    activityInput.select();
  } else {
    byId('activity-label').textContent = action;
    activity.setAttribute('aria-label', `Edit activity: ${action}`);
  }
}

function finishActivity(commit, returnFocus = false) {
  if (activityInput.hidden) return;
  if (commit) action = activityInput.value.trim() || 'Study';
  selectActivity(false);
  save();
  if (returnFocus) activity.focus();
}

function buildShelf() {
  for (const option of candles) {
    const label = document.createElement('label');
    label.className = 'candle-option';
    label.innerHTML = `
      <input type="radio" name="candle" value="${option.id}" />
      <span class="candle-card" data-candle="${option.id}">
        <span class="selection-dot" aria-hidden="true"></span>
        <span class="card-image"><img src="${candleImage(option.id)}" alt="" /></span>
        <span class="card-name">${option.name}</span>
        <span class="card-time">${formatMysteryRange(option.range)}</span>
      </span>`;
    candleOptions.append(label);
  }
}

function configureArt(art) {
  const image = art.querySelector('img');
  const path = candleImage(candle.id);
  if (image.getAttribute('src') !== path) image.src = path;
  art.style.setProperty('--candle-width', candle.width);
  art.style.setProperty('--wick-x', `${candle.wick[0]}%`);
  art.style.setProperty('--wick-y', `${candle.wick[1]}%`);
}

function updateArt(art, wax) {
  art.dataset.phase = currentPhase;
  art.style.setProperty('--wax', wax);
}

function renderClock(now = Date.now()) {
  const left = session ? remaining(session, now) : minutes * minute;
  const wax = candleWax(candle, mode, session, currentPhase, now);
  const clock = mode === 'timed' ? formatTime(left) : '— : —';
  if (stageClock.textContent !== clock) stageClock.textContent = clock;
  updateArt(candleArt, wax);
  popoutScene = { candle, phase: currentPhase, wax, label: `${candle.name} · ${byId('status').textContent}` };
  floatingCandle?.render(popoutScene);
}

function render() {
  const active = currentPhase === 'running' || currentPhase === 'paused';
  const timed = mode === 'timed';
  const showCustom = timed && custom;
  app.dataset.phase = currentPhase;
  byId('setup-fields').disabled = active;
  candleOptions.disabled = active;
  for (const input of modes) input.checked = input.value === mode;
  for (const input of candleOptions.querySelectorAll('input')) input.checked = input.value === candle.id;
  for (const button of presetButtons) button.setAttribute('aria-pressed', String(!custom && Number(button.dataset.minutes) === minutes));
  byId('duration').hidden = !timed;
  byId('custom-duration').hidden = !showCustom;
  for (const field of customFields) {
    field.disabled = !showCustom;
    field.required = showCustom;
  }
  customTrigger.setAttribute('aria-expanded', String(showCustom));
  byId('mystery-note').hidden = timed;
  byId('reset').hidden = currentPhase === 'idle';

  const actionName = { idle: 'Light candle', running: 'Pause', paused: 'Resume', complete: 'Light again' }[currentPhase];
  byId('session-action-label').textContent = actionName;
  const icon = { idle: 'light', running: 'pause', paused: 'resume', complete: 'light' }[currentPhase];
  for (const item of actionIcons) item.hidden = item.dataset.action !== icon;

  const status = { idle: 'Ready to light', running: 'Burning', paused: 'Paused', complete: 'Candle out · session complete' }[currentPhase];
  byId('status').textContent = status;
  byId('stage-candle-name').textContent = candle.name;
  byId('stage-type').textContent = timed ? 'Timed burn' : 'Mystery burn';
  stageClock.setAttribute('aria-label', timed ? 'Time remaining' : 'Mystery time: countdown hidden');
  configureArt(candleArt);
  renderClock();
  if (extensionShowing) sendExtension('sync');
}

function update() {
  const previous = currentPhase;
  const now = Date.now();
  currentPhase = phase(session, now);
  if (currentPhase !== previous) render();
  if (previous === 'running' && currentPhase === 'complete' && chime) ringChime();
  if (currentPhase === 'running') renderClock(now);
  if (floatingCandle?.closed) clearPopout(floatingCandle);
}

function reset() {
  session = null;
  currentPhase = 'idle';
  save();
  render();
}

function fillCustomDuration() {
  customHours.value = Math.floor(minutes / minutesPerHour);
  customMinutes.value = minutes % minutesPerHour;
  customMinutes.setCustomValidity('');
}

function updateCustomDuration() {
  customMinutes.setCustomValidity('');
  if (customFields.some((field) => !field.validity.valid)) return;
  const total = customHours.valueAsNumber * minutesPerHour + customMinutes.valueAsNumber;
  if (!isTimedDuration(total)) {
    customMinutes.setCustomValidity('Enter a duration from 1 minute to 15 hours.');
    return;
  }
  minutes = total;
  reset();
}

function syncSound() {
  byId('sound-on').hidden = !chime;
  byId('sound-off').hidden = chime;
  sound.setAttribute('aria-pressed', String(chime));
  sound.title = `Completion chime ${chime ? 'on' : 'off'}`;
}

function setPopoutStatus(message = '') {
  const feedback = byId('popout-feedback');
  feedback.textContent = message;
  feedback.hidden = !message;
}

function syncPopoutButton() {
  const isOpen = Boolean(floatingCandle || extensionShowing);
  popout.setAttribute('aria-pressed', String(isOpen));
  popout.setAttribute('aria-label', isOpen ? 'Close candle pop-out' : 'Pop out candle');
  popout.title = isOpen ? 'Close candle pop-out' : 'Pop out candle';
  byId('popout-label').textContent = isOpen ? 'Close pop-out' : 'Pop out';
}

function clearPopout(closed) {
  if (floatingCandle !== closed) return;
  floatingCandle = null;
  syncPopoutButton();
  setPopoutStatus();
}

function sendExtension(action) {
  if (location.origin !== siteOrigin) return;
  window.postMessage({ source: fromPage, action, scene: { candleId: candle.id, mode, session } }, siteOrigin);
}

function updateExtension(event) {
  if (event.source !== window || event.origin !== siteOrigin || event.data?.source !== fromExtension) return;
  const { action, ownsOverlay, error } = event.data;
  if (action === 'disconnected') {
    extensionAvailable = false;
    extensionShowing = false;
    syncPopoutButton();
    return;
  }
  if (action !== 'status') return;
  extensionAvailable = true;
  if (error) {
    setPopoutStatus(error === 'site-access-required'
      ? 'Open the Candle Goes Out toolbar menu and choose Allow candle overlay, then click Pop out again.'
      : 'The candle overlay could not open. Refresh and try again.');
    return;
  }
  const next = ownsOverlay === true;
  if (extensionShowing !== next) setPopoutStatus();
  const newlyShowing = next && !extensionShowing;
  extensionShowing = next;
  if (newlyShowing) sendExtension('sync');
  syncPopoutButton();
}

activity.addEventListener('click', () => selectActivity(true));
activityInput.addEventListener('blur', () => finishActivity(true));
activityInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== 'Escape') return;
  event.preventDefault();
  finishActivity(event.key === 'Enter', true);
});

byId('mode').addEventListener('change', (event) => {
  mode = event.target.value;
  reset();
});

candleOptions.addEventListener('change', (event) => {
  candle = candles.find(({ id }) => id === event.target.value);
  reset();
});

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    custom = false;
    minutes = Number(button.dataset.minutes);
    reset();
  });
}

customTrigger.addEventListener('click', () => {
  custom = true;
  fillCustomDuration();
  reset();
  customHours.focus();
  customHours.select();
});

for (const field of customFields) field.addEventListener('input', updateCustomDuration);

sessionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const before = phase(session);
  if (chime && before !== 'running') void prepareChime();
  session = before === 'running' || before === 'paused'
    ? togglePause(session)
    : light(mode === 'timed' ? minutes : mysteryMinutes(candle));
  currentPhase = phase(session);
  save();
  render();
});

byId('reset').addEventListener('click', () => {
  reset();
  byId('session-action').focus();
});

sound.addEventListener('click', () => {
  chime = !chime;
  save();
  syncSound();
  if (chime) void prepareChime();
});

popout.addEventListener('click', async () => {
  if (popoutOpening) return;
  if (floatingCandle && !floatingCandle.closed) {
    const view = floatingCandle;
    clearPopout(view);
    view.close();
    return;
  }
  if (extensionAvailable) {
    setPopoutStatus();
    sendExtension(extensionShowing ? 'hide' : 'show');
    return;
  }
  popoutOpening = true;
  setPopoutStatus();
  try {
    floatingCandle = await openCandleWindow(candleArt, popoutScene, clearPopout);
    syncPopoutButton();
    renderClock();
    if (!floatingCandle.isPictureInPicture) setPopoutStatus('Opened a separate window. Floating above tabs requires Picture-in-Picture support.');
  } catch {
    setPopoutStatus('The candle window could not open. Allow pop-ups for this site and try again.');
  } finally {
    popoutOpening = false;
  }
});

byId('help-trigger').addEventListener('click', () => help.showModal());
byId('extension-trigger').addEventListener('click', () => byId('extension-dialog').showModal());
const storeUrl = import.meta.env.VITE_CHROME_WEB_STORE_URL;
if (storeUrl?.startsWith('https://chromewebstore.google.com/detail/')) {
  const download = byId('extension-download');
  download.href = storeUrl;
  download.removeAttribute('download');
  byId('extension-download-label').textContent = 'Get it on Chrome Web Store';
  byId('extension-install-steps').hidden = true;
}
document.addEventListener('visibilitychange', update);
window.addEventListener('pageshow', update);
window.addEventListener('pagehide', () => floatingCandle?.close());
window.addEventListener('message', updateExtension);

createIcons({ icons: { CircleHelp, Download, EyeOff, Flame, Pause, Pencil, PictureInPicture2, Play, Puzzle, RotateCcw, Shuffle, Timer, Volume2, VolumeX, X } });
buildShelf();
selectActivity(false);
syncSound();
fillCustomDuration();
render();
sendExtension('status');
setInterval(update, 200);
