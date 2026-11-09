import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'http://127.0.0.1:9333';
const APP = 'http://127.0.0.1:5173';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const list = await fetch(BASE + '/json/list').then((response) => response.json());
const target = list.find((entry) => entry.type === 'page');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const errors = [];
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
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails?.text ?? 'exception');
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return result.result?.value;
}

async function waitReady(path) {
  const pathname = path.split('?')[0];
  await sleep(400);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await evaluate(
      "location.pathname === " + JSON.stringify(pathname) +
        " && Boolean(document.querySelector('#buzmag-workspace')) && !document.getElementById('app-splash-screen')",
    );
    if (ready) {
      await sleep(450);
      return;
    }
    await sleep(250);
  }
  throw new Error('not ready: ' + path);
}

async function goto(path) {
  await send('Page.navigate', { url: APP + path });
  await waitReady(path);
}

async function pressAltDigit(digit) {
  const code = 'Digit' + digit;
  const vk = 48 + Number(digit);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 1, key: digit, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 1, key: digit, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

async function pressControl(key) {
  const code = 'Key' + key.toUpperCase();
  const vk = key.toUpperCase().charCodeAt(0);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

async function clickText(text) {
  const clicked = await evaluate(
    "(() => { const els = Array.from(document.querySelectorAll('button')); const el = els.find((b) => b.textContent.trim().includes(" + JSON.stringify(text) + ")); if (!el) return false; el.click(); return true; })()",
  );
  return clicked;
}

const results = {};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 980, deviceScaleFactor: 1, mobile: false, screenWidth: 1440, screenHeight: 980 });

// 1. VS Code per-module memory
await goto('/accounting/invoices?tab=due');
results.start = await evaluate('location.pathname + location.search');
results.clickReceipts = await clickText('Customer Receipts');
await sleep(500);
results.afterReceipts = await evaluate('location.pathname + location.search');

await pressAltDigit('4');
await sleep(600);
results.afterAlt4 = await evaluate('location.pathname + location.search');

await pressAltDigit('3');
await sleep(700);
results.afterAlt3 = await evaluate('location.pathname + location.search');

// 2. Drawer pushes one history entry; browser Back closes it
await goto('/accounting/invoices?tab=due');
results.rowClick = await evaluate(
  "(() => { const row = document.querySelector('tbody tr'); if (!row) return false; row.click(); return true; })()",
);
await sleep(500);
results.afterRowClick = await evaluate('location.pathname + location.search');
await evaluate('history.back()');
await sleep(600);
results.afterBack = await evaluate('location.pathname + location.search');

// 3. Command palette searches across every module
await pressControl('k');
await sleep(400);
await send('Input.insertText', { text: 'invoice' });
await sleep(500);
results.paletteText = await evaluate("document.querySelector('[cmdk-list]')?.innerText ?? ''");
const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
writeFileSync(join('shots', 'command-palette-search.png'), Buffer.from(data, 'base64'));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(400);

// 4. Cmd/Ctrl+B collapses the secondary sidebar
results.asideBefore = await evaluate("document.querySelectorAll('aside').length");
await pressControl('b');
await sleep(450);
results.asideAfter = await evaluate("document.querySelectorAll('aside').length");
results.expandAffordance = await evaluate("Boolean(document.querySelector('[aria-label=\"Expand menu\"]'))");
await pressControl('b');
await sleep(400);
results.asideRestored = await evaluate("document.querySelectorAll('aside').length");

// 5. Url remains clean (no tenant/locale prefix)
results.finalUrl = await evaluate('location.pathname + location.search');
results.hasTenantInPath = await evaluate("/buzmag-hq|northwind|sahara|\\/en\\/|\\/th\\//.test(location.pathname)");

console.log(JSON.stringify({ results, errors }, null, 2));
socket.close();
