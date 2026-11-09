import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'http://127.0.0.1:9333';
const APP = 'http://127.0.0.1:4173';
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
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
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

async function viewport(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
}

async function goto(path) {
  await send('Page.navigate', { url: APP + path });
  await sleep(500);
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const ready = await evaluate(
      "location.pathname === " + JSON.stringify(path.split('?')[0]) +
        " && Boolean(document.querySelector('#buzmag-workspace')) && !document.getElementById('app-splash-screen')",
    );
    if (ready) {
      await sleep(700);
      return;
    }
    await sleep(250);
  }
  throw new Error('production not ready: ' + path);
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  writeFileSync(join('shots', name), Buffer.from(data, 'base64'));
  console.log('captured', name);
}

async function pressControlK() {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

await viewport(1440, 980, false);
await goto('/dashboard/overview');
await shot('production-dashboard.png');

await goto('/accounting/invoices?tab=due&inspectId=INV-2026-0150');
await shot('production-invoices.png');

await pressControlK();
await sleep(400);
await send('Input.insertText', { text: 'invoice' });
await sleep(500);
const paletteText = await evaluate("document.querySelector('[cmdk-list]')?.innerText ?? ''");
await shot('command-palette-search.png');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(300);

await viewport(390, 844, true);
await goto('/dashboard/overview');
await shot('mobile-dashboard-390.png');

await goto('/accounting/invoices?tab=due');
await shot('mobile-invoices-390.png');

console.log(JSON.stringify({ paletteText, errors }, null, 2));
socket.close();
