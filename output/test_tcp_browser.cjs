const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const server = http.createServer((req, res) => {
  let file = path.join(root, new URL(req.url, 'http://localhost').pathname);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  try { res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
(async () => {
  const { compileFtoSimulation, ftoSimulationState } = await import('../image-simulator-engine/src/fto-eif.js');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const protocol of ['http', 'file']) for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await context.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
      await context.route('**/app/js/app.js', route => {
        const source = fs.readFileSync('app/js/app.js', 'utf8');
        return route.fulfill({ contentType: 'text/javascript', body: source.replace(/\}\)\(\);\s*$/, 'window.__tcp = { state, effectiveCases, loadImageOverrides, savePersonalState, saveCurrentViewState, saveSelectionPresetFromIds };\n})();') });
      });
      await context.route('**/src/app.bundle.js*', route => route.fulfill({
        contentType: 'text/javascript', body: fs.readFileSync('image-simulator-engine/src/app.bundle.js', 'utf8').replace(/\}\)\(\);\s*$/, 'window.__tcpPlayer = () => ({ pitch: simPitch, sources: simSources, index: simIndex, animating: !!simAnimation });\n})();'),
      }));
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const url = protocol === 'http' ? `http://127.0.0.1:${server.address().port}/app/` : pathToFileURL(path.join(root, 'app/index.html')).href;
      const choose = async key => {
        await page.locator('#datasetSelect').evaluate((el, key) => { el.value = key; el.dispatchEvent(new Event('change', { bubbles: true })); }, key);
        if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
      };
      await page.goto(url);
      assert.deepEqual(await page.locator('.dataset-puzzle-section[data-puzzle="FTO"] .dataset-choice-button').evaluateAll(els => els.map(el => el.dataset.datasetKey)), ['tcp', '1l3t', 'lbt']);
      await page.screenshot({ path: `output/tcp-home-${protocol}-${width}.png` });
      await page.locator('.dataset-choice-button[data-dataset-key="tcp"]').click();
      if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
      for (const mode of ['compact', 'list', 'full']) {
        await page.locator(`button[data-view-mode="${mode}"]`).click();
        assert.equal(await page.locator('#caseGrid .case-card').count(), 18);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (mode === 'list') {
          const positions = await page.locator('#caseGrid .case-card').evaluateAll(cards => cards.map(card => [card.querySelector('.setup-section').getBoundingClientRect().left, card.querySelector('.alg-section').getBoundingClientRect().left]));
          assert.ok(positions.every(([setup, alg]) => setup === positions[0][0] && alg === positions[0][1]), 'setup/ALG start positions align across rows');
        }
        await page.screenshot({ path: `output/tcp-${mode}-${protocol}-${width}.png` });
      }
      await page.locator('#caseGrid [data-case-id="150"]').click();
      await page.evaluate(() => {
        document.querySelector('#favoritePresetNameInput').value = 'TCP preset';
        window.__tcp.saveSelectionPresetFromIds(['150'], 'empty');
      });
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('algNote.selectionPresets.FTO:tcp')).presets.length), 1);
      await page.locator('#drillStartButton').click();
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('algNote.drillState.FTO:tcp')).sourceIds), ['150']);
      await page.locator('#drillCloseButton').click();
      await page.locator('#quizStartButton').click();
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('algNote.quizState.FTO:tcp')).sourceIds), ['150']);
      await page.locator('#quizCloseButton').click();
      // Edit through the actual case editor, then check both directions.
      await page.locator('#caseGrid [data-case-id="150"]').dispatchEvent('contextmenu');
      await page.locator('#caseDetail .edit-button').click();
      await page.locator('#caseDetail .setup-editor').fill('R U');
      await page.locator('#caseDetail .save-edit-button').click();
      await choose('1l3t');
      assert.equal(await page.evaluate(() => window.__tcp.effectiveCases().find(c => c.id === '150').scramble), 'R U');
      assert.equal(await page.evaluate(() => window.__tcp.state.selectedCards.size), 0);
      assert.equal(await page.evaluate(() => window.__tcp.state.drill.source.length), 0);
      assert.equal(await page.evaluate(() => window.__tcp.state.selectionPresets.length), 0);
      await choose('tcp');
      assert.deepEqual(await page.evaluate(() => [...window.__tcp.state.selectedCards]), ['150']);
      assert.equal(await page.evaluate(() => window.__tcp.state.selectionPresets[0].name), 'TCP preset');
      await page.locator('#caseGrid [data-case-id="150"]').dispatchEvent('contextmenu');
      await page.locator('#caseDetail .edit-button').click();
      const original = await page.evaluate(() => window.AlgNoteBundledData.tcp['cases.json'].cases[0].scramble);
      await page.locator('#caseDetail .setup-editor').fill(original);
      await page.locator('#caseDetail .save-edit-button').click();
      // Shared image overrides use the canonical 1L3T store.
      await page.evaluate(async () => {
        const item = window.__tcp.state.dataset.cases[0];
        await window.AlgNoteImageStore.save('FTO:1l3t', item.id, item.svg, item.imageState);
        await window.__tcp.loadImageOverrides();
      });
      await page.locator('#caseDetail .play-case-algorithm').first().click();
      const player = page.frameLocator('.case-player-dialog iframe');
      await player.locator('.player-message').filter({ hasText: '드래그로 회전' }).waitFor();
      const inner = page.frames().find(f => f.url().includes('case-player-fto.html'));
      const setupPlan = compileFtoSimulation(original);
      const initial = ftoSimulationState(setupPlan, setupPlan.steps.length).values;
      assert.equal((await inner.evaluate(() => window.__tcpPlayer())).pitch, 0, 'TCP inherits CIF initial view');
      assert.deepEqual((await inner.evaluate(() => window.__tcpPlayer())).sources, initial, 'uses shared setup');
      assert.equal(await player.locator('#notation').inputValue(), await page.evaluate(() => window.__tcp.effectiveCases()[0].algorithms[0]));
      await player.locator('#sim-next').click();
      await inner.waitForFunction(() => window.__tcpPlayer().index === 1 && !window.__tcpPlayer().animating);
      await player.locator('#sim-end').click();
      await player.locator('#sim-start').click();
      assert.deepEqual((await inner.evaluate(() => window.__tcpPlayer())).sources, initial, 'rewind restores shared setup');
      await page.screenshot({ path: `output/tcp-player-${protocol}-${width}.png` });
      await page.frames().find(f => f.url().includes('case-player-fto.html')).locator('body').press('Escape');
      assert.equal(await page.locator('#caseDetail').isVisible(), true);
      await page.evaluate(() => window.__tcp.saveCurrentViewState());
      await page.reload();
      await page.locator('.dataset-choice-button[data-dataset-key="tcp"]').click();
      assert.deepEqual(await page.evaluate(() => [...window.__tcp.state.selectedCards]), ['150']);
      assert.equal(await page.evaluate(() => window.__tcp.state.selectionPresets[0].name), 'TCP preset');
      assert.deepEqual(errors, []);
      console.log(`PASS TCP browser ${protocol} ${width}: order, 18 cases, three views, drill/quiz scope, shared edits/images, player, persisted selection`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
