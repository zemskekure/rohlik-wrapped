// Renders every slide to a 1080×1920 PNG (Instagram story size) into out/.
// Add --video to also record each slide's animation as .webm.
import { chromium } from 'playwright';
import { mkdirSync, renameSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const page0 = pathToFileURL(fileURLToPath(new URL('../wrapped/index.html', import.meta.url))).href;
const outDir = fileURLToPath(new URL('../out/', import.meta.url));
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(page0 + '?static');
await page.evaluate(() => document.fonts.ready);
const n = await page.evaluate(() => window.__WRAPPED__.count);
for (let i = 1; i <= n; i++) {
  await page.goto(`${page0}?static&slide=${i}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const file = `${outDir}story-${String(i).padStart(2, '0')}.png`;
  await page.locator('#stage').screenshot({ path: file });
  console.log('✔ ' + file);
}
if (process.argv.includes('--video')) {
  for (let i = 1; i <= n; i++) {
    const vctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: outDir, size: { width: 1080, height: 1920 } } });
    const p = await vctx.newPage();
    await p.goto(`${page0}?slide=${i}`);
    await p.evaluate(() => { document.getElementById('tools').style.display = 'none'; });
    await p.waitForTimeout(4500);
    const v = p.video(); await vctx.close();
    const file = `${outDir}story-${String(i).padStart(2, '0')}.webm`;
    renameSync(await v.path(), file); console.log('✔ ' + file);
  }
}
await browser.close();
