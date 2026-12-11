// Screenshots of the guest-facing pages: node scripts/shots-guest.mjs <base> <outDir> [tag]
import puppeteer from 'puppeteer-core';
const [base = 'https://baan-saffron.pages.dev', out = '.', tag = 'before'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] });
const shots = [['landing', '/', 1440, 900, true], ['landing-phone', '/', 390, 844, true], ['demo', '/demo', 1440, 900, false], ['table-phone', '/t/T3', 390, 844, true]];
for (const [name, path, w, h, full] of shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 });
  await page.goto(base + path, { waitUntil: 'networkidle2' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${out}/${tag}-${name}.png`, fullPage: full });
  await page.close();
}
await browser.close();
console.log('done');
