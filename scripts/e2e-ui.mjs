// Browser end-to-end test: guest orders → kitchen cooks → waiter serves → guest spins, splits and pays.
// Drives the real UI in headless Chrome against a running web + API.
// Usage: node scripts/e2e-ui.mjs [webBase] [apiBase] [tableId]
// Set CHROME_PATH if Chrome isn't in the default Windows location. Screenshots land in e2e-shots/.
import puppeteer from 'puppeteer-core';
const WEB = process.argv[2] || 'http://127.0.0.1:5173';
const API = process.argv[3] || 'http://127.0.0.1:8787';
const TABLE = process.argv[4] || 'T7';
const OUT = 'e2e-shots';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] });
const errors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const shot = (p, name) => p.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` });

async function open(path, mobile) {
  const page = await browser.newPage();
  await page.setViewport(mobile ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1366, height: 900 });
  await page.evaluateOnNewDocument(() => { sessionStorage.setItem('bs-pin-kitchen', '1111'); sessionStorage.setItem('bs-pin-staff', '2222'); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${path}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${path}: PAGEERROR ${e.message}`));
  await page.goto(WEB + path, { waitUntil: 'networkidle2' });
  await sleep(700);
  return page;
}
/** Click the innermost button/link whose text includes `text` (optionally inside a dialog). */
async function click(page, text, { inDialog = false, exact = false } = {}) {
  await page.bringToFront();
  let ok = false;
  for (let i = 0; i < 27 && !ok; i++) {
    if (i) await sleep(300);
    ok = await page.evaluate((t, inDialog, exact) => {
    const root = inDialog ? [...document.querySelectorAll('[role=dialog]')].pop() : document;
    if (!root) return false;
    const els = [...root.querySelectorAll('button, a, [role=switch], [role=radio], [role=tab], label')]
      .filter((b) => (exact ? b.textContent.trim() === t : b.textContent.trim().includes(t)) && !b.disabled);
    const el = els.find((e) => !els.some((o) => o !== e && e.contains(o))) ?? els[0];
    if (!el) return false;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return true;
  }, text, inDialog, exact);
  }
  if (!ok) throw new Error(`Not found: "${text}"`);
  await sleep(600);
}
async function dish(page, name) {
  const ok = await page.evaluate((t) => {
    const el = [...document.querySelectorAll('h3, h4, p, span')].find((e) => e.textContent.trim() === t && e.closest('button, a, [role=button]'));
    if (!el) return false; const b = el.closest('button, a, [role=button]'); b.scrollIntoView({ block: 'center' }); b.click(); return true;
  }, name);
  if (!ok) throw new Error(`Dish not found: ${name}`);
  await sleep(700);
}
const textOf = (page) => page.evaluate(() => document.body.innerText);
const expect = async (page, text, label) => {
  for (let i = 0; i < 20; i++) { if ((await textOf(page)).includes(text)) { console.log(`✓ ${label}`); return; } await sleep(300); }
  await shot(page, 'FAIL'); throw new Error(`Expected "${text}" (${label})`);
};

try {
  // Clean table first
  await fetch(`${API}/api/staff/tables/${TABLE}/reset`, { method: 'POST', headers: { 'x-pin': '2222' } });

  const guest = await open(`/t/${TABLE}`, true);
  const kitchen = await open('/kitchen', false);

  await dish(guest, 'Butter Chicken Panang');
  await shot(guest, 'item-sheet');
  await click(guest, 'Add', { inDialog: true });
  await dish(guest, 'Thai Tea Masala Chai');
  await click(guest, 'Add', { inDialog: true });
  await click(guest, 'View cart');
  await shot(guest, 'cart');
  await click(guest, 'Send to kitchen', { inDialog: true });
  await expect(guest, 'Received', 'guest sees tracker after placing order');
  await shot(guest, 'tracker');

  await expect(kitchen, TABLE, 'order appears on kitchen display (realtime)');
  await shot(kitchen, 'kitchen-new');
  const orderCard = await kitchen.evaluate((t) => {
    const card = [...document.querySelectorAll('article, li, div')].find((d) => d.textContent.startsWith(t) && d.querySelector('button'));
    return !!card;
  }, TABLE);
  if (!orderCard) console.log('(could not isolate card; clicking first Start)');
  // Start the newest ticket for our table
  await kitchen.evaluate((t) => {
    const card = [...document.querySelectorAll('article')].find((a) => a.querySelector('div div')?.textContent.trim() === t || a.innerText.trim().startsWith(t));
    [...card.querySelectorAll('button')].find((b) => b.textContent.includes('Start')).click();
  }, TABLE);
  await sleep(1200);
  await click(guest, 'Orders', { exact: false });
  await expect(guest, 'Preparing', 'guest tracker moves to Preparing');
  await kitchen.evaluate((t) => {
    const card = [...document.querySelectorAll('article')].find((a) => a.innerText.trim().startsWith(t));
    [...card.querySelectorAll('button')].find((b) => b.textContent.trim().endsWith('Ready')).click();
  }, TABLE);
  await expect(guest, 'on its way', 'guest sees Ready');
  await shot(guest, 'tracker-ready');

  // Waiter call → staff screen
  const staff = await open('/staff', false);
  await click(guest, 'Call a waiter');
  await click(guest, 'Water', { inDialog: true });
  await sleep(1200);
  await expect(staff, `${TABLE} · Water`, 'waiter call appears on staff screen');
  await shot(staff, 'staff');
  await staff.evaluate((t) => {
    const li = [...document.querySelectorAll('li')].find((l) => l.innerText.includes(`${t} ·`) && l.innerText.includes('Mark served'));
    [...li.querySelectorAll('button')].find((b) => b.textContent.includes('Mark served')).click();
  }, TABLE);
  await sleep(1200);
  await expect(guest, 'Served', 'served shows on guest tracker');

  // While you wait: spin
  await click(guest, 'While you wait');
  await shot(guest, 'wait');
  await click(guest, 'Spin!');
  await sleep(7000);
  await shot(guest, 'spin-result');

  // Bill: split by items, tip 10 %, pay
  await click(guest, 'Bill');
  await shot(guest, 'bill');
  await click(guest, 'Split equally');
  await click(guest, '10%');
  await shot(guest, 'bill-split');
  await click(guest, 'Continue to payment');
  await shot(guest, 'parts');
  await click(guest, 'Pay');
  await sleep(600);
  await shot(guest, 'pay-promptpay');
  await click(guest, 'Simulate payment', { inDialog: true });
  await sleep(1500);
  await shot(guest, 'after-pay-1');
  await click(guest, 'Pay');
  await click(guest, 'Card', { inDialog: true });
  await click(guest, 'Fill test card', { inDialog: true });
  await shot(guest, 'pay-card');
  await guest.evaluate(() => { const b = [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('button')].find((x) => /Pay ฿/.test(x.textContent.trim())); b.click(); });
  await expect(guest, 'Your bill is paid', 'bill fully paid');
  await shot(guest, 'paid');
  await click(guest, 'View receipt');
  await expect(guest, 'Receipt', 'receipt page');
  await shot(guest, 'receipt');
  console.log('\nUI flow passed.');
} catch (e) {
  console.error('UI flow FAILED:', e.message);
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `Console errors:\n${errors.join('\n')}` : 'No console errors.');
  if (errors.length) process.exitCode = 1;
  await browser.close();
}
