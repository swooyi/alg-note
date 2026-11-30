const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const hint = '드래그로 회전 · 휠로 확대 · Space 재생/정지 · ← → 한 수씩 이동';
const server = http.createServer((req, res) => {
  let file = path.join(root, new URL(req.url, 'http://localhost').pathname);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  try { res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' })[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
(async () => {
  const { compileFtoSimulation, ftoSimulationState } = await import('../image-simulator-engine/src/fto-eif.js');
  const { applyTokens, parseNotation } = await import('../image-simulator-engine/src/fto-engine.js');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const protocol of ['http', 'file']) for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await context.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
      await context.route('**/src/app.bundle.js*', route => route.fulfill({
        contentType: 'text/javascript', body: fs.readFileSync('image-simulator-engine/src/app.bundle.js', 'utf8').replace(/\}\)\(\);\s*$/, 'window.__double = () => ({ sources: simSources, index: simIndex, angle: simAnimation?.angle, target: simAnimation ? simTokenAngle(simAnimation.token) : null, animating: !!simAnimation });\n})();'),
      }));
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(protocol === 'http' ? `http://127.0.0.1:${server.address().port}/app/` : pathToFileURL(path.join(root, 'app/index.html')).href);
      await page.locator('.dataset-choice-button[data-dataset-key="tcp"]').click();
      if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
      await page.locator('#caseGrid [data-case-id="150"]').dispatchEvent('contextmenu');
      await page.locator('#caseDetail .play-case-algorithm').first().click();
      const player = page.frameLocator('.case-player-dialog iframe');
      await player.locator('.player-message').filter({ hasText: hint }).waitFor();
      const item = await page.evaluate(() => window.AlgNoteNormalize.normalizeDataset(window.AlgNoteBundledData.tcp).cases[0]);
      await page.evaluate(item => window.AlgNoteCasePlayer.open(item, "R2 R'2", 0, null, 'cif'), item);
      await player.locator('#notation').filter({ visible: true }).waitFor();
      const inner = page.frames().find(f => f.url().includes('case-player-fto.html'));
      await inner.waitForFunction(() => document.querySelector('#notation').value === "R2 R'2");
      assert.equal(await player.locator('.player-message').textContent(), hint);
      assert.equal((await inner.locator('body').textContent()).split(hint).length - 1, 1);
      assert.ok(!(await inner.locator('body').textContent()).includes('case의 setup과 저장된 색 배치로 시작합니다.'));
      const setup = compileFtoSimulation(item.scramble), initial = ftoSimulationState(setup, setup.steps.length).values;
      await player.getByText('속도 · 관찰 시점', { exact: true }).click();
      await player.locator('#sim-speed').fill('1000');
      await player.getByText('속도 · 관찰 시점', { exact: true }).click();
      for (const [control, direction, index] of [['#sim-next', -1, 1], ['#sim-prev', 1, 0], ['#sim-next', -1, 1], ['#sim-next', 1, 2]]) {
        await player.locator(control).click();
        await inner.waitForFunction(direction => { const s = window.__double(); return s.animating && s.angle * direction > 2.2; }, direction);
        assert.ok(Math.abs((await inner.evaluate(() => window.__double())).target - direction * 4 * Math.PI / 3) < 1e-10);
        await inner.waitForFunction(index => { const s = window.__double(); return s.index === index && !s.animating; }, index);
        assert.deepEqual((await inner.evaluate(() => window.__double())).sources, index === 1 ? applyTokens(initial, parseNotation("R'")) : initial);
      }
      assert.ok(await inner.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: `output/fto-double-turn-${protocol}-${width}.png` });
      await player.locator('#sim-start').click();
      assert.deepEqual((await inner.evaluate(() => window.__double())).sources, initial);
      await inner.locator('body').press('Escape');
      assert.equal(await page.locator('#caseDetail').isVisible(), true);
      assert.deepEqual(errors, []);
      console.log(`PASS ${protocol} ${width}: top hint once, signed 240-degree forward/backward animation, final state, rewind, layout`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
