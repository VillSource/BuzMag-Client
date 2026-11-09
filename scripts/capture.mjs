import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DEBUG_PORT = Number(process.env.CDP_PORT ?? 9333);
const BASE = 'http://127.0.0.1:' + DEBUG_PORT;
const OUT = process.env.SHOT_DIR ?? 'shots';
const APP = 'http://127.0.0.1:5173';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getTarget() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const list = await fetch(BASE + '/json/list').then((response) => response.json());
      const page = list.find((target) => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
      // Chrome booting.
    }
    await sleep(300);
  }
  throw new Error('Chrome debugging endpoint unavailable');
}

const target = await getTarget();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const consoleErrors = [];

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (typeof message.id === 'number') {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('exception: ' + (message.params.exceptionDetails?.text ?? 'unknown'));
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    consoleErrors.push('log: ' + message.params.entry.text);
  }
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

async function viewport(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return result.result?.value;
}

async function waitReady(path, timeout = 35000) {
  const pathname = path.split('?')[0];
  const start = Date.now();
  await sleep(400);
  while (Date.now() - start < timeout) {
    const ready = await evaluate(
      "location.pathname === " + JSON.stringify(pathname) +
        " && Boolean(document.querySelector('#buzmag-workspace')) && !document.getElementById('app-splash-screen')",
    );
    if (ready) {
      await sleep(650);
      return true;
    }
    await sleep(300);
  }
  console.log('NOT READY', path);
  return false;
}

async function goto(path, settle = 500) {
  await send('Page.navigate', { url: APP + path });
  await waitReady(path);
  await sleep(settle);
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
  console.log('captured', name);
}

async function clickPoint(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function clickSelector(selector) {
  const point = await evaluate(
    "(() => { const el = document.querySelector(" + JSON.stringify(selector) + "); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()",
  );
  if (!point) return false;
  await clickPoint(point.x, point.y);
  return true;
}

async function clickMenuText(text) {
  const point = await evaluate(
    "(() => { const items = Array.from(document.querySelectorAll('[role=menuitem]')); const el = items.find((item) => item.textContent.includes(" + JSON.stringify(text) + ")); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()",
  );
  if (!point) return false;
  await clickPoint(point.x, point.y);
  return true;
}

async function pressControlK() {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
}

async function setPrefs(state) {
  await evaluate(
    "localStorage.setItem('buzmag.shell.prefs', JSON.stringify({ state: " + JSON.stringify(state) + ", version: 1 }))",
  );
}

mkdirSync(OUT, { recursive: true });

// Mobile experience at a true 390 × 844 viewport.
await viewport(390, 844, true);
await goto('/dashboard/overview');
await shot('mobile-dashboard-390.png');

await clickSelector('[aria-label="All modules"]');
await sleep(700);
await shot('mobile-more-sheet-390.png');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(350);

await goto('/accounting/invoices?tab=due');
await shot('mobile-invoices-390.png');

await goto('/accounting/invoices?tab=overdue&inspectId=INV-2026-0148');
await shot('mobile-invoice-drawer-390.png');

// Desktop light experience.
await viewport(1440, 980, false);
await setPrefs({ tenantId: 'buzmag-hq', languageOverride: null, modeOverride: 'light', densityOverride: null });
await goto('/dashboard/overview');
await shot('dashboard-desktop.png');

await pressControlK();
await sleep(500);
await shot('command-palette.png');
await send('Input.insertText', { text: 'invoice' });
await sleep(450);
await shot('command-palette-search.png');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(400);

await goto('/accounting/invoices?tab=due');
await shot('invoices.png');

await goto('/inventory/stock');
await shot('stock.png');

await goto('/hrm/employees');
await shot('employees.png');

await goto('/sales/pipeline?tab=open');
await shot('pipeline.png');

await goto('/settings/preferences');
await shot('contract-view.png');

// Dark theme with a drill-down drawer.
await setPrefs({ tenantId: 'buzmag-hq', languageOverride: null, modeOverride: 'dark', densityOverride: null });
await goto('/accounting/invoices?tab=due&inspectId=INV-2026-0150');
const darkState = await evaluate(
  "({ cls: document.documentElement.className, primary: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() })",
);
console.log('dark state', JSON.stringify(darkState));
await shot('dark-invoices.png');

await goto('/dashboard/overview');
await shot('dark-dashboard.png');

// Tenant switch to Sahara (dark + compact + amber theme).
await setPrefs({ tenantId: 'sahara-logistics', languageOverride: null, modeOverride: null, densityOverride: null });
await goto('/dashboard/overview');
await shot('tenant-sahara-dark.png');

// Thai shell + backend-localized labels, Latin numerals.
await setPrefs({ tenantId: 'buzmag-hq', languageOverride: 'th', modeOverride: 'light', densityOverride: null });
await goto('/accounting/invoices?tab=due');
await shot('thai-invoices.png');

// Impersonation via the profile menu, with the toast faded out.
await setPrefs({ tenantId: 'buzmag-hq', languageOverride: 'en', modeOverride: 'light', densityOverride: null });
await goto('/dashboard/overview');
await clickSelector('[aria-label="Profile & preferences"]');
await sleep(500);
await shot('profile-menu.png');
const clicked = await clickMenuText('Impersonate Sarah Jenkins');
console.log('impersonation clicked', clicked);
await sleep(4200);
await shot('impersonation.png');

console.log('console errors:', consoleErrors.length ? JSON.stringify(consoleErrors, null, 2) : 'none');
socket.close();
