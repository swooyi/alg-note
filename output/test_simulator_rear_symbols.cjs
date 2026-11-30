const fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const server=require('http').createServer((req,res)=>{const file=require('path').join(process.cwd(),decodeURIComponent(req.url.split('?')[0]));try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});try{
for(const protocol of ['file','http']) for(const width of [1280,390]) for(const puzzle of ['fto','3x3']){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
 window.drawLog=[];
 for(const method of ['fill','fillText','stroke']){const original=CanvasRenderingContext2D.prototype[method];CanvasRenderingContext2D.prototype[method]=function(...args){window.drawLog.push({method,fill:this.fillStyle,dash:this.getLineDash(),text:method==='fillText'?args[0]:null});return original.apply(this,args)}}
 });
 await page.goto(protocol==='file'?pathToFileURL(require('path').resolve(`image-simulator-engine/case-player-${puzzle}.html`)).href:`http://127.0.0.1:${server.address().port}/image-simulator-engine/case-player-${puzzle}.html`);
 const cases=JSON.parse(fs.readFileSync(`alg/${puzzle}/${puzzle==='fto'?'1l3t':'oll'}/cases.json`,'utf8')).cases;
 const c=cases.find(x=>x.imageState),data={type:'alg-note-player-load',scramble:c.scramble,algorithm:puzzle==='fto'?'R U R\'':'R U R\'',imageState:c.imageState};
 data.imageState.settings.image.backFaceDistance = 300;
 await page.evaluate(data=>window.postMessage(data,'*'),data);
 const prefix=puzzle==='fto'?'sim':'cube-sim';
 await page.waitForFunction(()=>document.querySelector('.player-message').textContent.includes('드래그'));
 assert.equal(await page.locator('#back-face-distance').getAttribute('max'),'200');
 assert.equal(await page.locator('#back-face-distance').inputValue(),'200');
 assert.equal(await page.locator('#back-face-distance-value').textContent(),'200%');
 await page.locator('#'+prefix+'-end').click();
 const progress=await page.locator('#'+prefix+'-progress').textContent();
 const canvas=page.locator('canvas');
 await page.locator('#back-face-distance').fill('100');await page.locator('#back-face-distance').dispatchEvent('input');
 await page.locator('#show-back-faces').uncheck();const front=await canvas.evaluate(c=>c.toDataURL());
 await page.locator('#show-back-faces').check();const back=await canvas.evaluate(c=>c.toDataURL());assert.notEqual(front,back);
 await page.locator('#back-face-distance').fill('200');await page.locator('#back-face-distance').dispatchEvent('input');assert.notEqual(back,await canvas.evaluate(c=>c.toDataURL()));
 assert.equal(await page.locator('#'+prefix+'-progress').textContent(),progress);
 await page.evaluate(data=>window.postMessage(data,'*'),data);await page.waitForTimeout(100);
 assert.equal(await page.locator('#back-face-distance').inputValue(),'200');assert.equal(await page.locator('#show-back-faces').isChecked(),true);
 await page.locator('#back-face-distance').fill('100');await page.locator('#back-face-distance').dispatchEvent('input');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('#player-symbols').check();
 await page.evaluate(()=>{window.drawLog=[];document.querySelector('#back-face-distance').dispatchEvent(new Event('input',{bubbles:true}))});
 const log=await page.evaluate(()=>window.drawLog), rear=log.findIndex(x=>x.method==='fillText'&&x.fill==='#43596e'), frontSymbol=log.findIndex(x=>x.method==='fillText'&&x.fill==='#ffffff');
 assert.ok(rear>=0 && frontSymbol>rear);assert.ok(log.slice(rear+1,frontSymbol).some(x=>x.method==='fill'));assert.ok(log.some(x=>x.method==='stroke'&&x.dash.length===2));
 await page.screenshot({path:`output/simulator-rear-symbols-${puzzle}-${width}.png`,fullPage:true});
 await page.locator('#'+prefix+'-play').click();await page.waitForTimeout(180);await page.locator('#show-back-faces').uncheck();await page.waitForTimeout(500);
 assert.deepEqual(errors,[]);console.log('PASS',protocol,puzzle,width,'toggle, distance, progress, reload preferences, playback, overflow');await page.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
