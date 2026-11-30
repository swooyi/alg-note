const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const patch = JSON.parse(fs.readFileSync('C:/Users/seung/.codex/attachments/c0b11b37-3f5a-41d1-a3a9-13db94d89876/붙여넣은 텍스트.txt', 'utf8'));
const server = http.createServer((req, res) => {
  let file = path.join(process.cwd(), new URL(req.url, 'http://localhost').pathname);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  try { res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' })[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await context.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/app/`);
      for (const key of ['tcp', '1l3t']) {
        await page.locator('#datasetSelect').evaluate((select, key) => { select.value = key; select.dispatchEvent(new Event('change', { bubbles: true })); }, key);
        if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
        for (const mode of ['compact', 'list', 'full']) {
          await page.locator(`button[data-view-mode="${mode}"]`).click();
          assert.equal(await page.locator('#caseGrid .case-card').count(), key === 'tcp' ? 18 : 179);
          for (const edited of patch.cases) assert.ok((await page.locator(`#caseGrid [data-case-id="${edited.id}"]`).textContent()).includes(edited.name));
        }
        await page.locator('#caseGrid [data-case-id="151"]').dispatchEvent('contextmenu');
        for (const algorithm of patch.cases[0].algorithms) assert.ok((await page.locator('#caseDetail').textContent()).includes(algorithm));
        await page.screenshot({ path: `output/tcp-json-import-${key}-${width}.png` });
        await page.locator('#caseDetail .play-case-algorithm').nth(1).click();
        const frame = page.frameLocator('.case-player-dialog iframe');
        await frame.locator('.player-message').filter({ hasText: '드래그로 회전' }).waitFor();
        assert.equal(await frame.locator('#notation').inputValue(), patch.cases[0].algorithms[1]);
        await frame.locator('#sim-end').click();
        await frame.locator('#sim-start').click();
        await page.frames().find(f => f.url().includes('case-player-fto.html')).locator('body').press('Escape');
        await page.locator('#caseDetail .close-detail-button').click();
      }
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}: TCP/1L3T imported data, three views, actual ALG detail/playback`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
