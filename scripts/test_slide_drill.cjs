const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{for(const protocol of ['file','http']){
  const context=await browser.newContext({viewport:{width:1280,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>{delete Object.getPrototypeOf(navigator).serviceWorker;});
  const page=await context.newPage(),errors=[];
  context.on('page',tab=>tab.on('pageerror',err=>errors.push(err.message)));
  page.on('pageerror',err=>errors.push(err.message));
  const url=protocol==='file'?pathToFileURL(path.join(root,'app/alg-slide.html')).href:`http://127.0.0.1:${server.address().port}/app/alg-slide.html`;
  await page.goto(url);
  const expected=await page.evaluate(()=>{
   const data=window.AlgNoteBundledData,ids=data['1l3t']['cases.json'].cases.slice(0,7).map(item=>item.id),lbt=data.lbt['cases.json'].cases.slice(0,2).map(item=>item.id);
   const board=keys=>({cards:keys.map((key,i)=>({key,x:1000+i*20,y:650})),sets:[],connections:[],showNotation:false});
   const layout={version:5,activeIndex:0,slides:[{name:'드릴 테스트',pages:[board([...ids.slice(0,3).map(id=>'1l3t:'+id),'lbt:'+lbt[0]]),board(lbt.map(id=>'lbt:'+id)),board(ids.slice(2).map(id=>'1l3t:'+id))]},{name:'빈 프리셋',pages:[board([])]}]};
   localStorage.setItem('algNote.ollPllSlide',JSON.stringify(layout));
   const edits=Object.fromEntries(ids.map(id=>[id,{scramble:'R U',algorithms:['R U R']}]));
   localStorage.setItem('algNote.personal.FTO:1l3t',JSON.stringify({edits}));
   localStorage.setItem('algNote.drillAufMode.FTO:1l3t',JSON.stringify('none'));
   return {ids,lbt};
  });
  await page.reload();
  const saved=await page.evaluate(()=>localStorage.getItem('algNote.ollPllSlide'));
  for(const index of [2,1,0]){
   await page.locator('#page-stack > .board-panel').nth(index).locator('[data-control="board-title"]').click();
   await page.locator('#open-slide-drill').click();
   assert.equal(await page.locator('#slide-drill-pages input:checked').inputValue(),index===2?'2':'0');
   await page.locator('#cancel-slide-drill').click();
  }
  for(const width of [1280,390]){
   await page.setViewportSize({width,height:width===390?844:1000});
   await page.locator('#open-slide-drill').click();
   assert.equal(await page.locator('#slide-drill-stages input').count(),2);
   assert.equal(await page.locator('#slide-drill-pages label').count(),2);
   assert(await page.locator('#start-slide-drill').isEnabled());
   assert.equal(await page.locator('#slide-drill-pages input:checked').inputValue(),'0');
   await page.locator('#slide-drill-pages input[value="0"]').check();
   await page.locator('#slide-drill-pages input[value="2"]').check();
   assert.equal(await page.locator('#slide-drill-count').innerText(),'7개 케이스');
   await page.locator('#slide-drill-stages input[value="lbt"]').check();
   assert.equal(await page.locator('#slide-drill-stages input:checked').count(),1);
   assert.equal(await page.locator('#slide-drill-pages input:checked').inputValue(),'0');
   assert.equal(await page.locator('#slide-drill-pages label').count(),2);
   await page.locator('#slide-drill-stages input[value="1l3t"]').check();
   await page.locator('#slide-drill-pages input[value="0"]').check();
   await page.locator('#slide-drill-pages input[value="2"]').check();
   assert(await page.locator('#slide-drill-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await page.screenshot({path:path.join(root,`output/slide-drill-${protocol}-${width}.png`)});
   if(width===1280) await page.locator('#cancel-slide-drill').click();
  }
  const opened=context.waitForEvent('page');
  await page.locator('#start-slide-drill').click();
  const app=await opened;
  await app.locator('#drillOverlay').waitFor({state:'visible'});
  async function source(set){return app.evaluate(set=>JSON.parse(localStorage.getItem('algNote.drillState.FTO:'+set)).sourceIds,set);}
  assert.deepEqual((await source('1l3t')).sort(),expected.ids.sort());
  const view=await app.evaluate(()=>JSON.parse(localStorage.getItem('algNote.viewState.FTO:1l3t')));
  assert.deepEqual(view.selectedCards.sort(),expected.ids);
  assert.equal(await app.locator('#drillSetupText').innerText(),'R U');
  await app.evaluate(()=>{
   const key='algNote.drillState.FTO:1l3t',saved=JSON.parse(localStorage.getItem(key));
   saved.filters={excludeGood:true,target:'bad',minBadRatings:10};
   localStorage.setItem(key,JSON.stringify(saved));
  });
  await app.reload();
  await app.locator('#drillOverlay').waitFor({state:'visible'});
  assert.equal(await app.evaluate(()=>JSON.parse(localStorage.getItem('algNote.drillState.FTO:1l3t')).queueIds.length),7);
  await app.locator('#drillCloseButton').click();
  for(const mode of ['compact','list','full']){
   await app.locator(`button[data-view-mode="${mode}"]`).click();
   assert.equal(await app.locator('#caseGrid .case-card').count(),7);
  }
  await page.locator('#open-slide-drill').click();
  await page.locator('#slide-drill-stages input[value="lbt"]').check();
  await page.locator('#slide-drill-pages input[value="0"]').uncheck();
  await page.locator('#slide-drill-pages input[value="1"]').check();
  const count=context.pages().length;
  await page.locator('#start-slide-drill').click();
  await app.waitForURL(/dataset=lbt/);
  await app.locator('#drillOverlay').waitFor({state:'visible'});
  assert.deepEqual((await source('lbt')).sort(),expected.lbt.sort());
  assert.equal(context.pages().length,count);
  assert.equal(await page.evaluate(()=>localStorage.getItem('algNote.ollPllSlide')),saved);
  await page.locator('#slide-tab-2').click();
  await page.locator('#open-slide-drill').click();
  assert.equal(await page.locator('#slide-drill-stages input').count(),0);
  assert(await page.locator('#start-slide-drill').isDisabled());
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS',protocol,'stage/page choice, deduplication, mobile, latest edits, drill selection, three views, reused window, empty preset');
 }}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(err=>{console.error(err);process.exitCode=1;});
