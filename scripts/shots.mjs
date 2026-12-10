// Screenshots of the staff screens for design review: node scripts/shots.mjs <base> <outDir> [tag]
import puppeteer from 'puppeteer-core';
const [base = 'https://baan-saffron.pages.dev', out = '.', tag = 'before'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] });
const pins = { kitchen: '1111', staff: '2222', admin: '9999' };
const shots = [
  ['kitchen', '/kitchen', 1440, 900], ['kitchen-tablet', '/kitchen', 1024, 768],
  ['admin', '/admin', 1440, 900], ['admin-phone', '/admin', 390, 844],
  ['admin-menu', '/admin#menu', 1440, 900], ['staff', '/staff', 1440, 900],
];
for (const [name, path, w, h] of shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const role = path.split(/[/#]/)[1];
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate((r, p) => { sessionStorage.setItem(`bs-pin-${r}`, p); }, role, pins[role]);
  await page.goto(base + path.split('#')[0], { waitUntil: 'networkidle0' });
  if (path.endsWith('#menu')) { const b = await page.$$('nav[aria-label="Sections"] button, [data-tab="menu"]'); if (b[1]) await b[1].click(); await new Promise(r => setTimeout(r, 900)); }
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: `${out}/${tag}-${name}.png`, fullPage: !['kitchen-tablet', 'admin-menu'].includes(name) });
  await page.close();
}
await browser.close();
console.log('done');
