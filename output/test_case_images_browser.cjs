const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req,res) => {
  const filename = path.join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  const resolved = fs.existsSync(filename) && fs.statSync(filename).isDirectory() ? path.join(filename, 'index.html') : filename;
  fs.readFile(resolved, (err,data) => { res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(resolved)] || 'application/octet-stream' }); res.end(err ? '' : data); });
});
function entries(puzzle, scramble) {
  return {
    'algset.json': { id: 'test', puzzle, name: 'Test', schemaVersion: 1 },
    'groups.json': { algset: 'test', groups: [{ id: 'g', name: 'Group', caseIds: ['1','2'] }] },
    'cases.json': { algset: 'test', cases: ['1','2'].map(id => ({ id, name: 'Case '+id, group: 'g', svgId: id, scramble, algorithms: [scramble] })) },
    'svgs.json': { algset: 'test', svgs: { '1': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" fill="red"/></svg>' } },
  };
}
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    for (const [puzzle, filename, scramble, view, preview] of [
      ['3x3','3x3',"R U R'",'ll','#cube-ll-preview svg'],
      ['FTO','fto',"R U R'",'cif','#cif-preview svg'],
      ['SQ1','square1','(1,0)','current','#single-view svg'],
    ]) {
      const fixture = entries(puzzle,scramble);
      const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
      await context.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
      await context.route('**/app/js/data.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.AlgNoteBundledData = '+JSON.stringify({ test: fixture })+';' }));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base+`/image-simulator-engine/image-gen-${filename}.html`);
      await page.waitForSelector(preview);
      const settings = await page.evaluate(puzzle => {
        const settings = window.AlgNoteImageEngine.capture();
        if (puzzle === '3x3') { const id = Object.keys(settings.image.base)[0]; settings.image.base[id] = '#112233'; settings.image.orientations.ll = [{move:'y',turns:1}]; settings.simulator.yaw = .3; }
        else if (puzzle === 'FTO') { const id = Object.keys(settings.image.baseColors)[0]; settings.image.baseColors[id] = '#112233'; settings.image.viewpointTokens.cif = [{move:'U',suffix:"'"}]; settings.simulator.yaw = .3; }
        else { settings.colors.U = '#112233'; settings.view = 'horizontal'; settings.camera.yaw = .3; }
        window.AlgNoteImageEngine.restore(settings);
        return window.AlgNoteImageEngine.capture();
      }, puzzle);
      const bridgeContext = { dataset: puzzle+':test', caseId: '1', name: 'Case 1', group: 'Group', puzzle, scramble, algorithms: [scramble], imageState: { settings } };
      await page.evaluate(c => localStorage.setItem('algNote.imageContext.test',JSON.stringify(c)), bridgeContext);
      await page.goto(base+`/image-simulator-engine/image-gen-${filename}.html?context=test`);
      await page.waitForFunction(() => document.querySelector('.bridge-status')?.textContent.includes('저장된 색 배치'));
      await page.getByRole('button', { name: `${view === 'current' ? '현재 보기' : view.toUpperCase()} 이미지 반영`, exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.bridge-status')?.textContent.includes('반영했습니다'));
      const record = await page.evaluate(async puzzle => (await window.AlgNoteImageStore.list(puzzle+':test'))[0], puzzle);
      assert.equal(record.imageState.view, view);
      assert.equal(record.imageState.svg, undefined);
      assert.ok(record.svg.includes('<svg'));
      assert.deepEqual(record.imageState.settings.image || record.imageState.settings.colors, settings.image || settings.colors);
      await page.reload();
      await page.waitForFunction(() => document.querySelector('.bridge-status')?.textContent.includes('저장된 색 배치'));
      assert.deepEqual(await page.evaluate(() => {
        const s = window.AlgNoteImageEngine.capture(); return s.image || s.colors;
      }), settings.image || settings.colors);
      // App export includes the actual stored record, even for image-only edits.
      await page.goto(base+'/app/');
      await page.locator('#homeSettingsButton').click();
      await page.locator('#exportJsonButton').click();
      await page.waitForFunction(() => !document.querySelector('#exportPanel').hidden);
      const homeExport = JSON.parse(await page.locator('#exportJsonText').inputValue());
      assert.equal(homeExport.editedCount, 1, 'home export includes images without opening a dataset');
      assert.deepEqual(homeExport.datasets[0].cases[0].imageState, record.imageState);
      assert.equal(homeExport.datasets[0].svgs['1'],record.svg);
      await page.locator('#datasetSelect').evaluate(el => { el.value = 'test'; el.dispatchEvent(new Event('change', { bubbles: true })); });
      await page.waitForFunction(() => document.querySelector('.svg-box')?.innerHTML.includes('112233'));
      await page.locator('#exportJsonButton').evaluate(el => el.click());
      await page.waitForFunction(() => !document.querySelector('#exportPanel').hidden);
      let exported = JSON.parse(await page.locator('#exportJsonText').inputValue());
      // The initial button may open all edits; choose full output through the real handler.
      await page.locator('#exportFullButton').evaluate(el => el.click());
      exported = JSON.parse(await page.locator('#exportJsonText').inputValue());
      assert.deepEqual(exported.cases[0].imageState, record.imageState);
      assert.ok(!JSON.stringify(exported).includes('<svg'));
      await page.locator('#exportSvgsButton').click();
      const exportedSvgs = JSON.parse(await page.locator('#exportJsonText').inputValue());
      assert.equal(exportedSvgs.svgs['1'],record.svg);
      if (puzzle === 'FTO') {
        await page.setViewportSize({width:390,height:844});
        if (await page.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await page.locator('#sidebarOpenButton').click();
        await page.locator('#exportPanel').scrollIntoViewIfNeeded();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
        await page.screenshot({path:'output/split-image-export-390.png',fullPage:true});
        await page.setViewportSize({width:1280,height:900});
      }
      await page.locator('#exportEditsButton').evaluate(el => el.click());
      assert.equal(JSON.parse(await page.locator('#exportJsonText').inputValue()).editedCount, 1);
      // Use JSON as the source in a fresh browser context, with no IndexedDB state.
      fixture['cases.json'] = exported;
      fixture['svgs.json'] = exportedSvgs;
      const fresh = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
      await fresh.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
      await fresh.route('**/app/js/data.js', route => route.fulfill({ contentType:'text/javascript', body:'window.AlgNoteBundledData = '+JSON.stringify({test:fixture})+';' }));
      const imported = await fresh.newPage();
      imported.on('pageerror',error => errors.push(error.message));
      await imported.goto(base+'/image-simulator-engine/index.html');
      await imported.evaluate(() => {
        const picker = window.AlgNoteCasePicker; return picker.openCase(picker.datasets[0], picker.datasets[0].dataset.cases[0]);
      });
      await imported.waitForFunction(() => document.querySelector('.bridge-status')?.textContent.includes('저장된 색 배치'));
      assert.deepEqual(await imported.evaluate(() => { const s = window.AlgNoteImageEngine.capture(); return s.image || s.colors; }), settings.image || settings.colors);
      assert.deepEqual(await imported.evaluate(() => { const s = window.AlgNoteImageEngine.capture(); return s.simulator || s.camera; }), settings.simulator || settings.camera);
      await imported.screenshot({path:`output/case-image-state-${filename}-390.png`,fullPage:true});
      await imported.goto(base+'/app/');
      await imported.locator('#datasetSelect').evaluate(el => { el.value='test'; el.dispatchEvent(new Event('change',{bubbles:true})); });
      if (await imported.locator('#sidebarOpenButton').getAttribute('aria-expanded') === 'true') await imported.locator('#sidebarOpenButton').click();
      for (const mode of ['compact','list','full']) {
        await imported.locator(`button[data-view-mode="${mode}"]`).evaluate(el => el.click());
        assert.ok(await imported.locator('.svg-box').first().innerHTML().then(html=>html.includes('112233')));
        if (mode === 'list') {
          for (const selector of ['.setup-section h3', '.alg-section h3']) {
            const positions = await imported.locator('#caseGrid '+selector).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().x));
            assert.ok(positions.length >= 2);
            assert.ok(positions.every(x => Math.abs(x-positions[0]) < 1), selector+' alignment');
          }
        }
        await imported.screenshot({path:`output/case-image-state-${filename}-${mode}-390.png`,fullPage:true});
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS ${puzzle}: color edit, apply, reload, exports, JSON-only restore, mobile three views`);
      await fresh.close(); await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode=1; });
