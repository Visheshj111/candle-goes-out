import { origins } from './protocol.js';

const status = document.getElementById('status');
const allow = document.getElementById('allow');
const hide = document.getElementById('hide');

async function update(action = 'status') {
  try {
    const reply = await chrome.runtime.sendMessage({ type: 'popup', action });
    if (!reply || reply.error) throw new Error('Overlay unavailable');
    allow.hidden = reply.allowed;
    hide.hidden = !reply.showing;
    if (reply.showing) status.textContent = 'The candle is visible on supported websites.';
    else if (reply.allowed) status.textContent = 'On Candle Goes Out, click Pop out to show the candle across tabs.';
    else status.textContent = 'Allow access so the candle can appear over webpages as you switch tabs.';
  } catch {
    status.textContent = 'The candle overlay is unavailable. Reopen this menu to try again.';
  }
}

allow.addEventListener('click', async () => {
  allow.disabled = true;
  try {
    const granted = await chrome.permissions.request({ origins });
    await update(granted ? 'allow' : 'status');
  } catch {
    status.textContent = 'Chrome could not grant website access. Try again from this menu.';
  } finally {
    allow.disabled = false;
  }
});

hide.addEventListener('click', () => void update('hide'));
void update();
