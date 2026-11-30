const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const payload = JSON.parse(fs.readFileSync('C:/Users/seung/.codex/attachments/3e81727b-6165-49ec-b6ec-0e00ba45a6ef/붙여넣은 텍스트.txt', 'utf8'));
const server = http.createServer((req, res) => {
  let file = path.join(process.cwd(), new URL(req.url, 'http://localhost').pathname);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  try { res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await context.addInitScript(payload => {
        delete Navigator.prototype.serviceWorker;
        if (localStorage.getItem('test.actualEditsSeeded')) return;
        for (const dataset of payload.datasets) localStorage.setItem(`algNote.personal.${dataset.key}`, JSON.stringify({
          edits: Object.fromEntries(dataset.cases.map(c => [c.id, { scramble: c.scramble, algorithms: c.algorithms, recognition: c.recognition }])),
          algorithmNotes: Object.fromEntries(dataset.cases.map(c => [c.id, c.algorithmNotes])),
          bookmarks: { '150': 'yellow-star' }, caseRatings: { '150': { good: 2, bad: 1 } },
        }));
        localStorage.setItem('test.actualEditsSeeded', '1');
      }, payload);
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/app/`);
      const personal = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('algNote.personal.')).map(k => [k, localStorage.getItem(k)])));
      const baseline = await personal();
      const exportJson = async () => {
        if (await page.locator('#homeButton').isVisible()) await page.locator('#homeButton').click();
        if (!(await page.locator('#exportJsonButton').isVisible())) await page.locator('#homeSettingsButton').click();
        await page.locator('#exportJsonButton').click();
        return JSON.parse(await page.locator('#exportJsonText').inputValue());
      };
      assert.deepEqual(await exportJson(), { editedCount: 0, datasets: [] });
      assert.deepEqual(await personal(), baseline, 'comparison does not erase saved data');
      await page.screenshot({ path: `output/actual-edits-zero-${width}.png` });
      await page.locator('#closeExportButton').click();
      const chooseTcp = async () => {
        await page.locator('#datasetSelect').evaluate(select => { select.value = 'tcp'; select.dispatchEvent(new Event('change', { bubbles: true })); });
        if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
      };
      await chooseTcp();
      for (const mode of ['compact', 'list', 'full']) {
        await page.locator(`button[data-view-mode="${mode}"]`).click();
        assert.equal(await page.locator('#caseGrid .case-card').count(), 18);
      }
      const originalSetup = await page.evaluate(() => window.AlgNoteBundledData.tcp['cases.json'].cases.find(c => c.id === '150').scramble);
      const editSetup = async setup => {
        await page.locator('#caseGrid [data-case-id="150"]').dispatchEvent('contextmenu');
        await page.locator('#caseDetail .edit-button').click();
        await page.locator('#caseDetail .setup-editor').fill(setup);
        await page.locator('#caseDetail .save-edit-button').click();
        await page.locator('#caseDetail .close-detail-button').click();
      };
      await editSetup(originalSetup + ' U');
      let result = await exportJson();
      assert.equal(result.editedCount, 1);
      assert.equal(result.datasets[0].key, 'FTO:1l3t', 'TCP export uses shared source once');
      assert.equal(result.datasets[0].cases[0].id, '150');
      assert.ok(!JSON.stringify(result).includes('"imageState"'));
      await page.reload();
      result = await exportJson();
      assert.equal(result.editedCount, 1, 'actual differences survive reload');
      await page.locator('#closeExportButton').click();
      await chooseTcp();
      await editSetup(originalSetup);
      assert.deepEqual(await exportJson(), { editedCount: 0, datasets: [] }, 'reverting to current source removes export entry');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}: 117 historical records export zero, saved data preserved, real edit exports once, reload persists, revert returns zero, three views`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
