const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const source=JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8'));
const bundled={window:{}};vm.runInNewContext(fs.readFileSync('app/js/data.js','utf8'),bundled);
assert.deepEqual(JSON.parse(JSON.stringify(bundled.window.AlgNoteBundledData['1l3t']['cases.json'])),source);
assert.deepEqual(JSON.parse(JSON.stringify(bundled.window.AlgNoteBundledData['1l3t']['svgs.json'])),JSON.parse(fs.readFileSync('alg/fto/1l3t/svgs.json','utf8')));
const sample=JSON.parse(fs.readFileSync('C:/Users/seung/.codex/attachments/9ad4ff13-d7ab-48b1-971e-76f288529ab6/붙여넣은 텍스트.txt','utf8'));
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const base=`http://127.0.0.1:${server.address().port}`;
  await page.goto(base+'/app/');
  await page.locator('#datasetSelect').evaluate(el=>{el.value='1l3t';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#searchInput').fill('Y-even');
  await page.locator('#sidebarOpenButton').click();
  for(const width of [1280,390]){
   await page.setViewportSize({width,height:width===390?844:900});
   for(const mode of ['compact','list','full']){
    await page.locator(`button[data-view-mode="${mode}"]`).click();
    await page.waitForFunction(mode=>document.getElementById('caseGrid').dataset.viewMode===mode,mode);
    const ids=await page.locator('#caseGrid .case-card').evaluateAll(cards=>cards.map(c=>c.dataset.caseId));
    assert.deepEqual([...ids].sort(),source.cases.filter(c=>c.group==='y-even').map(c=>c.id).sort());
    assert.equal(await page.locator('#caseGrid .svg-box svg').count(),3);
    if(mode==='list'){for(const selector of ['.setup-section h3','.alg-section h3']){const xs=await page.locator('#caseGrid '+selector).evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().x));assert.ok(xs.every(x=>Math.abs(x-xs[0])<1));}}
    await page.screenshot({path:`output/y-even-corrected-eif-${mode}-${width}.png`,fullPage:false});
   }
  }
  await page.goto(base+'/image-simulator-engine/index.html');
  await page.evaluate(()=>{const p=window.AlgNoteCasePicker,e=p.datasets.find(e=>e.bundleKey==='1l3t');return p.openCase(e,e.dataset.cases.find(c=>c.id==='175'));});
  await page.waitForFunction(()=>document.querySelector('.bridge-status')?.textContent.includes('저장된 색 배치'));
  const restored=await page.evaluate(()=>window.AlgNoteImageEngine.capture());
  assert.deepEqual(restored.image.baseColors,sample.image.baseColors);
  assert.deepEqual(restored.image.viewpointTokens.eif,sample.image.viewpointTokens.eif);
  assert.equal(restored.image.notation,source.cases.find(c=>c.id==='175').scramble);
  assert.equal(restored.viewModes.single,'eif');
  assert.equal(restored.image.backFaceDistance,100);
  await page.screenshot({path:'output/y-even-corrected-eif-engine-390.png',fullPage:true});
  const before = JSON.parse(fs.readFileSync('output/ta0-y-even-fix-cases-before.json','utf8'));
  for (const item of source.cases.filter(c=>c.name==='Ta0'||c.group==='y-even')) {
    const settings=item.imageState.settings;
    const restoredImage=await page.evaluate(settings=>{window.AlgNoteImageEngine.restore(settings);return window.AlgNoteImageEngine.capture().resolved.displayedSources;},settings);
    if(item.group==='y-even') {
      const unsimplified=structuredClone(settings);unsimplified.image.notation=before.cases.find(c=>c.id===item.id).scramble+" U'";
      const expectedImage=await page.evaluate(settings=>{window.AlgNoteImageEngine.restore(settings);return window.AlgNoteImageEngine.capture().resolved.displayedSources;},unsimplified);
      assert.deepEqual(restoredImage,expectedImage,item.name+' FTO cancellation');
    } else assert.ok(item.scramble.endsWith(' U'));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: bundle matches source; Y-even three cases; Ta0/Y-even engine restore and FTO U cancellation in all three views at desktop/mobile; saved sample colors, EIF viewpoint and case setup restored');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

