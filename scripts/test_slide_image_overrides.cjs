const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),key='algNote.ollPllSlide';
const svg=mark=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#a5d6c8" data-image-probe="${mark}"/><text x="10" y="50">${mark}</text></svg>`;
const layout={version:5,activeIndex:0,slides:[{name:'이미지 반영',pages:[{cards:[{key:'lbt:27',x:1200,y:700},{key:'oll:27',x:1450,y:700}],connections:[],sets:[],showNotation:false},{cards:[{key:'lbt:27',x:1200,y:700}],connections:[],sets:[],showNotation:false}]}]};
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{for(const protocol of ['file','http']){
  const c=await b.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});await c.addInitScript(()=>{delete Object.getPrototypeOf(navigator).serviceWorker;});
  const app=await c.newPage(),slide=await c.newPage(),errors=[];for(const page of [app,slide])page.on('pageerror',error=>errors.push(error.message));
  const url=file=>protocol==='file'?pathToFileURL(path.join(root,'app',file)).href:`http://127.0.0.1:${server.address().port}/app/${file}`;
  await app.goto(url('index.html'));await app.evaluate(async({svg,key,layout})=>{await window.AlgNoteImageStore.save('FTO:lbt','27',svg,{view:'eif'});localStorage.setItem(key,JSON.stringify(layout));},{svg:svg('edited-a'),key,layout});
  await app.locator('.dataset-choice-button[data-dataset-key="lbt"]').click();if(await app.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await app.locator('#sidebarOpenButton').click();
  await app.evaluate(()=>window.dispatchEvent(new Event('focus')));
  for(const mode of ['compact','list','full']){await app.locator(`button[data-view-mode="${mode}"]`).click();await app.locator('#caseGrid [data-case-id="27"] [data-image-probe="edited-a"]').waitFor({state:'attached'});}
  const editKey='algNote.personal.FTO:lbt';
  async function editText(scramble,algorithms){await app.evaluate(({editKey,scramble,algorithms})=>{const saved=JSON.parse(localStorage.getItem(editKey))||{};saved.edits={...saved.edits,'27':{scramble,algorithms}};localStorage.setItem(editKey,JSON.stringify(saved));},{editKey,scramble,algorithms});}
  async function checkText(setup,alg){
   await slide.waitForFunction(({setup,alg})=>[...document.querySelectorAll('.placed-card[data-key="lbt:27"]')].every(card=>card.querySelector('.notation-setup > span').textContent===setup&&card.querySelector('.notation-alg > span').textContent===alg),{setup,alg});
  }
  await editText('R U setup-a',['R U alg-a','L U alg-a2']);
  await slide.goto(url('alg-slide.html'));await slide.locator('[data-set="lbt"]').click();
  await checkText('R U setup-a','R U alg-a');
  async function waitForMarker(marker){await slide.waitForFunction(async marker=>{const imgs=[...document.querySelectorAll('.placed-card[data-key="lbt:27"] img')];return imgs.length===2 && (await Promise.all(imgs.map(async image=>(await (await fetch(image.src)).text()).includes(marker)))).every(Boolean);},marker);}
  await waitForMarker('edited-a');
  const boardImages=slide.locator('.placed-card[data-key="lbt:27"] img');assert.equal(await boardImages.nth(0).getAttribute('src'),await boardImages.nth(1).getAttribute('src'));
  assert.equal(await slide.locator('.library-card[data-key="lbt:27"] img').getAttribute('src'),await boardImages.first().getAttribute('src'));
  assert(!(await slide.locator('.placed-card[data-key="oll:27"] img').evaluate(async img=>(await (await fetch(img.src)).text()))).includes('edited-a'));
  const saved=await slide.evaluate(key=>localStorage.getItem(key),key);
  const second=slide.locator('#page-stack > .board-panel').nth(1);await second.locator('.placed-card').hover();await second.locator('.card-detail-button').click();
  assert.equal(await second.locator('.details-image').getAttribute('src'),await boardImages.first().getAttribute('src'));
  await editText('R U setup-b',['R U alg-b']);
  await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await checkText('R U setup-b','R U alg-b');
  assert.equal(await second.locator('[data-control="details-setup"]').innerText(),'R U setup-b');
  assert.equal(await second.locator('[data-control="details-algorithms"] label span').innerText(),'R U alg-b');
  await app.evaluate(async svg=>window.AlgNoteImageStore.save('FTO:lbt','27',svg,{view:'eif'}),svg('edited-b'));
  await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitForMarker('edited-b');
  assert.equal(await second.locator('.details-image').getAttribute('src'),await boardImages.first().getAttribute('src'));
  await app.evaluate(()=>window.AlgNoteImageStore.remove('FTO:lbt','27'));await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));
  const original=await slide.evaluate(()=>{const data=window.AlgNoteBundledData.lbt,item=data['cases.json'].cases.find(item=>item.id==='27');return item.imageState?.svg||data['svgs.json'].svgs[item.svgId||item.id];});
  await slide.waitForFunction(async original=>{const image=document.querySelector('.placed-card[data-key="lbt:27"] img');return (await (await fetch(image.src)).text())===original;},original);
  await second.locator('[data-control="card-details"] form button').click();
  await app.evaluate(async svg=>window.AlgNoteImageStore.save('FTO:lbt','27',svg,{view:'eif'}),svg('edited-print'));
  await editText('R U setup-print',['R U alg-print']);
  await slide.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'));});await slide.locator('#save-pdf').click();await slide.locator('#slide-print').waitFor({state:'attached'});
  const printed=await slide.locator('#slide-print .placed-card[data-key="lbt:27"] img').evaluateAll(async imgs=>Promise.all(imgs.map(async image=>(await (await fetch(image.src)).text()))));assert.equal(printed.length,2);assert(printed.every(text=>text.includes('edited-print')));
  for(const card of await slide.locator('#slide-print .placed-card[data-key="lbt:27"]').all()) {
   assert.equal(await card.locator('.notation-setup > span').textContent(),'R U setup-print');
   assert.equal(await card.locator('.notation-alg > span').textContent(),'R U alg-print');
  }
  await slide.evaluate(()=>window.dispatchEvent(new Event('afterprint')));assert.equal(await slide.evaluate(key=>localStorage.getItem(key),key),saved,'image updates do not change slide layout storage');
  await slide.reload();await waitForMarker('edited-print');
  await checkText('R U setup-print','R U alg-print');
  await slide.setViewportSize({width:390,height:844});
  await checkText('R U setup-print','R U alg-print');
  assert(await slide.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await slide.screenshot({path:path.join(root,`output/slide-browser-edits-${protocol}-390.png`),fullPage:true});
  await app.evaluate(editKey=>localStorage.removeItem(editKey),editKey);
  await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));
  const source=await slide.evaluate(()=>window.AlgNoteNormalize.normalizeDataset(window.AlgNoteBundledData.lbt).cases.find(item=>item.id==='27'));
  await checkText(source.scramble||'-',source.algorithms[0]||'-');
  let detailWindow;
  for(const width of [390,1440]){
   await slide.setViewportSize({width,height:width===390?844:1000});
   if(await slide.locator('#card-list').isVisible())await slide.locator('#toggle-card-library').click();
   await second.locator('.placed-card').hover();
   await second.locator('.card-detail-button').click();
   if (!detailWindow) {
    const opened=c.waitForEvent('page');
    await second.locator('[data-control="open-case-detail"]').click();
    detailWindow=await opened;
   } else {
    const count=c.pages().length;
    await second.locator('[data-control="open-case-detail"]').click();
    assert.equal(c.pages().length,count,'reuse ALG-note window');
   }
   await detailWindow.setViewportSize({width,height:width===390?844:1000});
   const detail=detailWindow.locator('#caseDetail');
   await detail.locator('[data-case-id="27"] .edit-button').click({timeout:6000});
   const alg=width===390?'R U R':'L U L';
   await detail.locator('.algorithm-editor').first().fill(alg);
   await detailWindow.screenshot({path:path.join(root,`output/slide-detail-link-${width}.png`)});
   await detail.locator('.save-edit-button').click();
   await detail.locator('.close-detail-button').click();
   await detail.waitFor({state:'hidden'});
   await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await checkText(source.scramble||'-',alg);
   assert.equal(await second.locator('[data-control="details-algorithms"] label span').first().innerText(),alg);
   await second.locator('[data-control="card-details"] form button').click();
   await slide.reload();
   await checkText(source.scramble||'-',alg);
  }
  await slide.locator('#toggle-card-library[aria-expanded="false"]').click();
  await slide.locator('.library-card[data-key="oll:1"] + .card-detail-button').click({timeout:5000});
  await slide.locator('dialog[open] [data-control="open-case-detail"]').click();
  const oll=detailWindow.locator('#caseDetail');
  await oll.locator('[data-case-id="1"] .edit-button').click({timeout:6000});
  await oll.locator('.algorithm-editor').first().fill('F U F');
  await oll.locator('.save-edit-button').click();
  await oll.locator('.close-detail-button').click();
  await oll.waitFor({state:'hidden'});
  await slide.evaluate(()=>window.dispatchEvent(new Event('focus')));
  assert.equal(await slide.locator('dialog[open] [data-control="details-algorithms"] label span').first().innerText(),'F U F');
  assert.deepEqual(errors,[]);await c.close();console.log('PASS',protocol,'three views, FTO and OLL detail editing, mobile, desktop, PDF refresh, reload');
 }}finally{await b.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
