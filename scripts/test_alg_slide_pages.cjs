const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),storageKey='algNote.ollPllSlide';
const algorithm=JSON.parse(fs.readFileSync(path.join(root,'alg/fto/lbt/cases.json'),'utf8')).cases.find(item=>item.id==='9').algorithms[1];
const legacy={version:4,activeIndex:0,slides:[{name:'프리셋 A',cards:[{key:'oll:1',x:1100,y:650,algorithm:"(R U2 R') (R' F R F') U2 (R' F R F')",size:{width:300,height:350}},{key:'lbt:9',x:1450,y:650,algorithm,size:null}],connections:[{from:'oll:1',to:'lbt:9',type:'arrow'}],sets:[{id:'existing-set',title:'기존 SET',color:'#a5d6c8',keys:['oll:1'],x:1080,y:600,width:340,height:420}],showNotation:true,view:{x:1500,y:843.75,zoom:100}},{name:'프리셋 B',cards:[],connections:[],sets:[],showNotation:false,view:{x:1500,y:843.75,zoom:100}}]};
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{for(const protocol of ['file','http']){
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>{delete Object.getPrototypeOf(navigator).serviceWorker;});
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const url=protocol==='file'?pathToFileURL(path.join(root,'app/alg-slide.html')).href:`http://127.0.0.1:${server.address().port}/app/alg-slide.html`;
  await page.goto(url);await page.evaluate(({storageKey,legacy})=>localStorage.setItem(storageKey,JSON.stringify(legacy)),{storageKey,legacy});await page.reload();
  const panels=page.locator('#page-stack > .board-panel'),one=panels.nth(0),two=panels.nth(1);
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(await panels.count(),1);assert.equal(await one.locator('.placed-card').count(),2);
  assert.equal(await one.locator('.placed-card[data-key="lbt:9"] .notation-alg > span').innerText(),algorithm);
  await page.locator('#add-page').click();
  let data=await saved();assert.equal(data.version,5);assert.equal(data.slides[0].pages.length,2);
  assert.deepEqual(data.slides[0].pages[0].cards,legacy.slides[0].cards);
  assert.deepEqual(data.slides[0].pages[0].sets,legacy.slides[0].sets);
  assert.deepEqual(data.slides[0].pages[0].connections,legacy.slides[0].connections);
  assert.equal(await panels.count(),2);
  assert.equal(await one.locator('#size-auto').isChecked(),true);
  assert.equal(await two.locator('[data-control="size-fixed"]').isChecked(),true);
  await one.locator('#notation-settings').click();
  await one.locator('#size-fixed').check();
  await one.locator('#include-setup').uncheck();
  await page.keyboard.press('Escape');
  const geometry=()=>one.locator('.placed-card,.connection-line,.board-set').evaluateAll(nodes=>
    nodes.map(el=>[el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight,el.style.transform]));
  const fixed=await geometry();
  assert.equal(await one.locator('.notation-setup:visible').count(),0);
  assert.equal(await one.locator('.notation-alg:visible').count(),2);
  await one.locator('#show-notation').click();
  assert.deepEqual(await geometry(),fixed);
  assert.equal(await one.locator('.board-notation:visible').count(),0);
  await one.locator('#show-notation').click();
  assert.deepEqual(await geometry(),fixed);
  await page.reload();
  assert.equal(await one.locator('#include-setup').isChecked(),false);
  assert.equal(await two.locator('[data-control="include-setup"]').isChecked(),true);
  await one.locator('#notation-settings').click();
  await one.locator('#include-setup').check();
  await one.locator('#include-alg').uncheck();
  assert.equal(await one.locator('.notation-setup:visible').count(),2);
  assert.equal(await one.locator('.notation-alg:visible').count(),0);
  await one.locator('#include-alg').check();
  await one.locator('#size-auto').check();
  await page.keyboard.press('Escape');
  await two.locator('[data-control="board-title"]').click();
  const firstRect=await one.boundingBox(),secondRect=await two.boundingBox();assert(secondRect.y>firstRect.y+firstRect.height);
  await page.locator('.library-card[data-key="oll:1"]').click();
  data=await saved();assert.equal(data.slides[0].pages[0].cards.length,2);assert.equal(data.slides[0].pages[1].cards[0].key,'oll:1');
  assert.equal(await page.locator('.library-card[data-key="oll:1"] .placed-badge').isVisible(),true);
  await two.locator('[data-control="show-notation"]').click();
  await two.locator('[data-control="create-set"]').click();
  await two.locator('[data-control="set-name"]').fill('두 번째 SET');
  await two.locator('.set-color-swatch[aria-label="파랑"]').click();await two.locator('[data-control="set-form"] button[type="submit"]').click();
  await one.locator('[data-control="board-title"]').click();
  assert((await page.locator('#active-page-label').innerText()).startsWith('1 '));
  await page.locator('.library-card[data-key="oll:2"]').click();
  data=await saved();assert.equal(data.slides[0].pages[0].cards.length,3);assert.equal(data.slides[0].pages[1].cards.length,1);
  await two.locator('[data-control="undo"]').click();data=await saved();assert.equal(data.slides[0].pages[1].sets.length,0);assert.equal(data.slides[0].pages[0].cards.length,3);assert.equal(data.slides[0].pages[0].sets.length,1);
  await two.locator('[data-control="redo"]').click();
  const zoomOne=(await saved()).slides[0].pages[0].view.zoom;
  await two.locator('[data-control="zoom-in"]').click();data=await saved();assert.equal(data.slides[0].pages[0].view.zoom,zoomOne);assert.equal(data.slides[0].pages[1].view.zoom,125);
  await page.locator('#slide-tab-2').click();assert.equal(await panels.count(),1);assert.equal(await page.locator('.placed-card').count(),0);
  await page.locator('.library-card[data-key="oll:3"]').click();
  await page.locator('#add-page').click();assert.equal(await panels.count(),2);
  await page.locator('#slide-tab-1').click();assert.equal(await panels.count(),2);assert.equal(await one.locator('.placed-card').count(),3);assert.equal(await two.locator('.placed-card').count(),1);
  await page.reload();data=await saved();assert.equal(data.slides[0].pages.length,2);assert.equal(data.slides[1].pages.length,2);assert.equal(await two.locator('.set-handle').innerText(),'두 번째 SET (0)');
  const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id));assert.equal(new Set(ids).size,ids.length,'all pages have unique IDs');
  // Every page retains independent ALG, size, setup visibility and its own DOM controls.
  assert.equal(await one.locator('.placed-card[data-key="oll:1"]').evaluate(el=>el.offsetWidth),300);
  assert.equal(await one.locator('.placed-card[data-key="lbt:9"] .notation-alg > span').innerText(),algorithm);
  await two.locator('[data-control="create-set"]').click();assert.equal(await one.locator('dialog[open]').count(),0);assert.equal(await two.locator('dialog[open]').count(),1);await two.locator('[data-control="cancel-set"]').click();
  await page.locator('.library-filters details').first().locator('summary').click();await page.locator('#group-filter input').first().check();assert.equal(await page.locator('#group-count').innerText(),'(1)');await page.locator('#reset-filters').click();await page.locator('.library-filters details').first().locator('summary').click();
  // A library drag goes to the board under the pointer, even when another page was active.
  await two.locator('[data-control="board-title"]').click();
  await page.evaluate(()=>window.scrollTo(0,0));
  const target=await one.locator('[data-control="board-viewport"]').boundingBox();
  const libraryCard=await page.locator('.library-card[data-key="oll:3"]').boundingBox();
  await page.mouse.move(libraryCard.x+libraryCard.width/2,libraryCard.y+libraryCard.height/2);await page.mouse.down();
  await page.mouse.move(target.x+target.width*.8,target.y+target.height*.65,{steps:10});await page.mouse.up();
  data=await saved();assert(data.slides[0].pages[0].cards.some(card=>card.key==='oll:3'));assert(!data.slides[0].pages[1].cards.some(card=>card.key==='oll:3'));
  await one.locator('[data-control="remove-card"]').click();
  await page.locator('#rename-slide').click();await page.locator('#slide-name').fill('다중 페이지 프리셋');await page.locator('#slide-name-form button[type="submit"]').click();
  assert((await two.locator('[data-control="board-title"]').innerText()).includes('다중 페이지 프리셋'));
  await page.screenshot({path:path.join(root,`output/slide-pages-${protocol}.png`),fullPage:true});
  const beforePDF=await saved();
  await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'));});await page.locator('#save-pdf').click();await page.locator('#slide-print').waitFor({state:'attached'});
  assert.equal(await page.locator('#slide-print .print-page').count(),2);
  assert((await page.locator('#slide-print .print-page').nth(1).locator('h1').innerText()).includes('2 페이지'));
  assert.equal(await page.locator('#slide-print .print-page').nth(0).locator('.placed-card').count(),3);assert.equal(await page.locator('#slide-print .print-page').nth(1).locator('.placed-card').count(),1);
  await page.emulateMedia({media:'print'});await page.screenshot({path:path.join(root,`output/slide-pages-print-${protocol}.png`),fullPage:true});
  const pdf=await page.pdf({path:path.join(root,`output/slide-pages-${protocol}.pdf`),preferCSSPageSize:true,printBackground:true});
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,2,'one PDF page per board');
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));await page.emulateMedia({media:'screen'});assert.deepEqual(await saved(),beforePDF);
  assert.deepEqual(errors,[]);
  for(const old of [
    {version:2,cards:[{key:'oll:1',x:1200,y:700}],view:{x:1500,y:843.75,zoom:100}},
    [{key:'oll:1',x:.2,y:.3}],
  ]) {
    await page.evaluate(({storageKey,old})=>localStorage.setItem(storageKey,JSON.stringify(old)),{storageKey,old});await page.reload();
    assert.equal(await panels.count(),1);assert.equal(await one.locator('.placed-card').count(),1);
    await one.locator('[data-control="zoom-in"]').click();
    const migrated=(await saved()).slides[0].pages[0].cards[0];
    assert.equal(migrated.x,Array.isArray(old)?1170:1200);
    assert.equal(migrated.y,Array.isArray(old)?695.25:700);
  }
  await context.close();console.log('PASS',protocol,'v4 migration, stacked boards, independent edits/history, presets, shared library, unique IDs, persistence, 2-page PDF');
 }}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
