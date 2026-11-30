const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=process.cwd(),cases=JSON.parse(fs.readFileSync('alg/3x3/pll/cases.json')).cases;
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{
const engine=await import('../image-simulator-engine/src/cube-engine.js');
const before=JSON.parse(fs.readFileSync('output/pll-before-state-update.json')).cases;
for(const [i,c] of cases.entries()){
const {imageState,...rest}=c;assert.deepEqual(rest,before[i]);
assert.equal(imageState.settings.image.singleView,'ll');assert.equal(imageState.settings.image.batchView,'ll');
const start=engine.applyTokens(imageState.settings.image.base,engine.parseNotation(c.scramble));
const finish=engine.applyTokens(start,engine.parseNotation(c.algorithms[0]));
for(const face of ['U','D']) for(let j=0;j<9;j++) assert.equal(finish[face+j],imageState.settings.image.base[face+j], 'PLL orientation '+c.id);
for(const face of ['R','F','L','B']) {for(let j=0;j<3;j++)assert.equal(finish[face+j],finish[face+'4']);for(let j=3;j<9;j++)assert.equal(finish[face+j],finish[face+'4']);}
}
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
for(const protocol of ['http','file'])for(const width of [1280,390]){
const context=await browser.newContext({viewport:{width,height:width===390?844:900},serviceWorkers:'block'});
await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
await context.route('**/src/cube-3x3.bundle.js*',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync('image-simulator-engine/src/cube-3x3.bundle.js','utf8').replace(/\}\)\(\);\s*$/,`window.__snap=()=>JSON.parse(JSON.stringify({sources:cubeSources,index:cubeIndex,length:cubeSteps.length,playing:cubePlaying,animating:!!cubeAnimation,base:state.base}));\n})();`)}));
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=protocol==='http'?`http://127.0.0.1:${server.address().port}`:'file:///'+root.replaceAll('\\','/');
await page.goto(base+'/app/index.html');
await page.locator('#datasetSelect').evaluate(el=>{el.value='pll';el.dispatchEvent(new Event('change',{bubbles:true}));});
if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
for(const mode of ['compact','list','full']){
await page.locator(`button[data-view-mode="${mode}"]`).click();
assert.equal(await page.locator('#caseGrid .case-card').count(),21);
assert.equal(await page.locator('#caseGrid .play-case-algorithm').count(),0);
await page.screenshot({path:`output/pll-${mode}-${protocol}-${width}.png`});
}
const item=cases[0];await page.locator('#caseGrid [data-case-id="1"]').dispatchEvent('contextmenu');
await page.locator('#caseDetail .play-case-algorithm').first().click();
const frame=page.frameLocator('.case-player-dialog iframe:not([hidden])');
await frame.locator('.player-message').filter({hasText:'드래그로 회전'}).waitFor();
const inner=page.frames().find(f=>f.url().includes('case-player-3x3.html'));
const snap=()=>inner.evaluate(()=>window.__snap());
const initial=engine.applyTokens(engine.identityState(),engine.parseNotation(item.scramble));
assert.deepEqual((await snap()).sources,initial);assert.equal((await snap()).index,0);
await frame.locator('#cube-sim-next').click();await inner.waitForFunction(()=>window.__snap().index===1&&!window.__snap().animating);
assert.deepEqual((await snap()).sources,engine.applyTokens(initial,engine.parseNotation(item.algorithms[0]).slice(0,1)));
await frame.locator('#cube-sim-prev').click();await inner.waitForFunction(()=>window.__snap().index===0&&!window.__snap().animating);assert.deepEqual((await snap()).sources,initial);
await frame.locator('#cube-sim-end').click();assert.deepEqual((await snap()).sources,engine.applyTokens(initial,engine.parseNotation(item.algorithms[0])));
await frame.locator('#cube-sim-start').click();assert.deepEqual((await snap()).sources,initial);
assert.equal(await frame.locator('.notation-current').count(),1);
await frame.locator('#player-symbols').check();await frame.getByText('속도 · 관찰 시점',{exact:true}).click();
await frame.locator('#cube-sim-speed').fill('50');await frame.locator('#cube-sim-speed').dispatchEvent('change');
await frame.locator('#cube-sim-play').click();await inner.waitForFunction(()=>window.__snap().index>=2);
await frame.locator('#cube-sim-play').click();
await page.screenshot({path:`output/pll-player-${protocol}-${width}.png`});
assert.equal(await inner.evaluate(()=>document.documentElement.scrpllWidth>innerWidth),false);
await inner.locator('body').press('Escape');await page.waitForFunction(()=>!document.querySelector('.case-player-dialog').open);
assert.equal((await snap()).playing,false);assert.equal((await snap()).animating,false);
await page.locator('#caseDetail .play-case-algorithm').first().click();await frame.locator('.player-message').filter({hasText:'드래그로 회전'}).waitFor();
assert.equal(await frame.locator('#player-symbols').isChecked(),true);assert.equal(await frame.locator('#cube-sim-speed').inputValue(),'50');
const marked=structuredClone(item);marked.imageState.settings.image.stickerNames={U0:'A'};
await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,'R',0,null,undefined,'3x3'),marked);
assert.equal(await frame.locator('#player-markings').isDisabled(),false);await frame.locator('#player-markings').uncheck();
await frame.locator('#cube-sim-end').click();assert.deepEqual((await snap()).sources,engine.applyTokens(initial,engine.parseNotation('R')),'selected ALG is independent of setup');
const fto=JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json')).cases[0];
await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,c.algorithms[0],0,null,'cif','FTO'),fto);
const ftoFrame=page.frameLocator('iframe[src*="case-player-fto.html"]');await ftoFrame.locator('.player-message').filter({hasText:'드래그로 회전'}).waitFor();
assert.equal(await page.locator('.case-player-dialog iframe:visible').count(),1);
await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,c.algorithms[0],0,null,undefined,'3x3'),item);
assert.equal(await frame.locator('#player-markings').isDisabled(),true);
await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,c.algorithms[0],0,null,undefined,'3x3'),marked);
assert.equal(await frame.locator('#player-markings').isChecked(),false);
assert.equal(await frame.locator('#player-symbols').isChecked(),true);
assert.equal(await frame.locator('#cube-sim-speed').inputValue(),'50');
await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,'INVALID',0,null,undefined,'3x3'),item);
await frame.locator('#notation-error:not([hidden])').waitFor();
assert.equal(await frame.locator('#cube-sim-play').isDisabled(),true);
assert.deepEqual(errors,[]);console.log('PASS',protocol,width);await context.close();
}
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
