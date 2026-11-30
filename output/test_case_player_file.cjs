const fs = require('node:fs');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const cases = JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json', 'utf8')).cases;
const qb = cases.find(c => c.name === 'Qb0');
(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  try {
    for (const width of [1280,390]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      await page.goto(pathToFileURL(require('node:path').resolve('app/index.html')).href);
      // Open before readiness to cover the initial handshake, then reuse the same engine.
      const frame = page.frameLocator('.case-player-dialog iframe');
      let firstFrame;
      for (const index of [1,0,1]) {
        await page.evaluate(({item,index}) => window.AlgNoteCasePlayer.open(item,item.algorithms[index],index,null), {item:qb,index});
        await frame.locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
        await frame.locator('#notation').filter({visible:true}).waitFor();
        assert.equal(await frame.locator('#notation').inputValue(), qb.algorithms[index]);
        assert.equal(await frame.locator('.player-setup').textContent(), qb.scramble);
        assert.ok(await frame.locator('#sim-progress').textContent().then(t => /^0 \/ [1-9]/.test(t)));
        await frame.locator('#sim-end').click();
        const progress = await frame.locator('#sim-progress').textContent();
        const numbers = progress.match(/(\d+) \/ (\d+)/);
        assert.equal(numbers[1],numbers[2]);
        await frame.locator('#sim-start').click();
        assert.ok((await frame.locator('#sim-progress').textContent()).startsWith('0 /'));
        const inner = page.frames().find(f => f.url().includes('case-player-fto'));
        if (firstFrame) assert.equal(inner, firstFrame); else firstFrame = inner;
        assert.equal(await inner.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
        await page.screenshot({path:`output/case-player-file-${width}.png`});
        await inner.locator('body').press('Escape');
        await page.waitForFunction(() => !document.querySelector('.case-player-dialog').open);
      }
      assert.deepEqual(errors, []);
      console.log(`PASS file ${width}: initial handshake, actual Qb0 ALG/setup, end/rewind, repeated reuse, Escape and no errors`);
      await page.close();
    }
  } finally {await browser.close();}
})().catch(error => {console.error(error); process.exitCode=1;});
