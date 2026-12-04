'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function capture(browser, html, out, layout, height) {
  const phone = layout === 'phone';
  const viewport = phone ? {width:390,height:844} : {width:1440,height:900};
  const context = await browser.newContext({viewport, isMobile:phone, hasTouch:phone,
    recordVideo:{dir:path.join(out,'raw'),size:viewport}});
  const page = await context.newPage();
  const errors = [];
  try {
    await context.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
    await page.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.atlasDraws = [];
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (this.canvas.id === 'court' && image instanceof HTMLImageElement && image.naturalWidth === 384 &&
            image.src.startsWith('data:image/png') && args.length === 8) {
          if (window.atlasDraws.length < 12000) window.atlasDraws.push([args[0],args[1],args[6],this.imageSmoothingEnabled]);
        }
        return draw.apply(this,[image,...args]);
      };
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(html).href+'?atlas='+height);
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.locator('#fmtSeg [data-f="2"]').click();
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    const court = page.locator('#court');
    await court.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => window.atlasDraws.length > 30);
    await page.waitForTimeout(2200);
    const name = layout + '-' + height;
    await page.screenshot({path:path.join(out,name+'.png')});
    const png = await court.evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]);
    fs.writeFileSync(path.join(out,name+'-court.png'), Buffer.from(png,'base64'));
    await page.waitForTimeout(4200);
    const draws = await page.evaluate(() => window.atlasDraws);
    assert(draws.every(d => d[2] === 48 * height / 64 && d[3] === false), 'Unexpected sampling');
    const poses = new Set(draws.map(d => d[0]+','+d[1]));
    assert(poses.size >= 2, 'Court did not animate');
    assert.deepEqual(errors, []);
    console.log(name, draws.length, 'actual atlas draws;', poses.size, 'different cells');
    await context.close();
    await page.video().saveAs(path.join(out,name+'.webm'));
  } finally { await context.close(); }
}
(async () => {
  const html=path.resolve(process.argv[2]), out=path.resolve(process.argv[3]);
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch();
  try {
    for (const layout of ['desktop','phone']) for (const height of [20,24,32]) await capture(browser,html,out,layout,height);
  } finally { await browser.close(); }
  fs.rmSync(path.join(out,'raw'),{recursive:true,force:true});
})().catch(error => { console.error(error); process.exitCode=1; });
