const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const patch = JSON.parse(fs.readFileSync('C:/Users/seung/.codex/attachments/a7da1539-c843-424a-9dd8-d317afd6f325/붙여넣은 텍스트.txt', 'utf8'));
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
    for (const protocol of ['http', 'file']) for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await context.addInitScript(() => {
        delete Navigator.prototype.serviceWorker;
        localStorage.setItem('algNote.personal.FTO:1l3t', JSON.stringify({ edits: { '163': { scramble: 'R U', algorithms: ["R'2"], recognition: ['O_side'] } }, algorithmNotes: { '163': { "R'2": 'memo' } } }));
        localStorage.setItem('algNote.personal.3x3:pll', JSON.stringify({ edits: { '1': { scramble: 'R U', algorithms: ["R'"], recognition: [] } } }));
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.__copiedJson = text; } } });
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(protocol === 'http' ? `http://127.0.0.1:${server.address().port}/app/` : require('node:url').pathToFileURL(path.join(process.cwd(), 'app/index.html')).href);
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
        await page.screenshot({ path: `output/edit-json-setup-${key}-${width}.png` });
        await page.locator('#caseDetail .play-case-algorithm').nth(1).click();
        const frame = page.frameLocator('.case-player-dialog iframe');
        await frame.locator('.player-message').filter({ hasText: '드래그로 회전' }).waitFor();
        assert.equal(await frame.locator('#notation').inputValue(), patch.cases[0].algorithms[1]);
        assert.equal(await frame.locator('details').filter({ has: frame.getByText('시작 setup', { exact: true }) }).getAttribute('open'), '');
        assert.equal(await frame.locator('.player-setup').isVisible(), true);
        await page.screenshot({ path: `output/setup-default-${protocol}-${key}-${width}.png` });
        await frame.locator('#sim-end').click();
        await frame.locator('#sim-start').click();
        await page.frames().find(f => f.url().includes('case-player-fto.html')).locator('body').press('Escape');
        await page.locator('#caseDetail .close-detail-button').click();
      }
      await page.evaluate(async () => {
        const item = window.AlgNoteNormalize.normalizeDataset(window.AlgNoteBundledData['1l3t']).cases[0];
        await window.AlgNoteImageStore.save('FTO:1l3t', item.id, item.svg, item.imageState);
      });
      await page.locator('#homeButton').click();
      await page.locator('#homeSettingsButton').click();
      await page.locator('#exportJsonButton').click();
      assert.equal(await page.locator('#exportFullButton, #exportSvgsButton, #exportEditsButton').count(), 0);
      const text = await page.locator('#exportJsonText').inputValue(), exported = JSON.parse(text);
      assert.equal(exported.editedCount, 2);
      assert.deepEqual(exported.datasets.map(d => d.key).sort(), ['3x3:pll', 'FTO:1l3t']);
      assert.ok(!text.includes('"imageState"'));
      assert.ok(!text.includes('"svgs"'));
      assert.equal(exported.datasets.find(d => d.key === 'FTO:1l3t').cases[0].algorithmNotes["R'2"], 'memo');
      await page.locator('#copyJsonButton').click();
      assert.equal(await page.evaluate(() => window.__copiedJson), text);
      const downloadPromise = page.waitForEvent('download');
      await page.locator('#downloadJsonButton').click();
      const download = await downloadPromise;
      assert.equal(download.suggestedFilename(), 'alg-note-edited-cases.json');
      assert.equal(fs.readFileSync(await download.path(), 'utf8'), text);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: `output/edited-json-only-${protocol}-${width}.png` });
      await page.locator('#closeExportButton').click();
      assert.equal(await page.locator('#exportPanel').isVisible(), false);
      assert.deepEqual(errors, []);
      console.log(`PASS ${protocol} ${width}: TCP/1L3T three views, setup expanded, edits-only JSON, no image data, copy/download/close`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
