const fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const server=require('http').createServer((req,res)=>{const file=require('path').join(process.cwd(),decodeURIComponent(req.url.split('?')[0]));try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});try{
for(const protocol of ['file','http']) for(const width of [1280,390]) for(const puzzle of ['fto','3x3']){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(protocol==='file'?pathToFileURL(require('path').resolve(`image-simulator-engine/case-player-${puzzle}.html`)).href:`http://127.0.0.1:${server.address().port}/image-simulator-engine/case-player-${puzzle}.html`);
 const cases=JSON.parse(fs.readFileSync(`alg/${puzzle}/${puzzle==='fto'?'1l3t':'oll'}/cases.json`,'utf8')).cases;
 const c=cases.find(x=>x.imageState),data={type:'alg-note-player-load',scramble:c.scramble,algorithm:puzzle==='fto'?'R U R\'':'R U R\'',imageState:c.imageState};
 data.imageState.settings.image.backFaceDistance = 300;
 await page.evaluate(data=>window.postMessage(data,'*'),data);
 const prefix=puzzle==='fto'?'sim':'cube-sim';
 await page.waitForFunction(()=>document.querySelector('.player-message').textContent.includes('드래그'));

 await page.locator('.player-root details').first().locator('summary').click();
 const capture=()=>page.evaluate(()=>window.AlgNoteImageEngine.capture().simulator);
 const before=await capture();
 const buttons=page.locator('#'+prefix+'-viewpoints button');
 await buttons.nth(0).click();await page.waitForTimeout(100);const mid=await capture();
 await page.waitForTimeout(280);const after=await capture();
 assert.notDeepEqual(mid.basis,before.basis);assert.notDeepEqual(mid.basis,after.basis);assert.equal(after.index,before.index);
 for(const row of mid.basis)assert.ok(Math.abs(Math.hypot(...row)-1)<1e-8);
 await buttons.nth(1).click();await page.waitForTimeout(370);
 const inverse=await capture();for(let i=0;i<3;i++)for(let j=0;j<3;j++)assert.ok(Math.abs(inverse.basis[i][j]-before.basis[i][j])<1e-8);
 await buttons.nth(0).evaluate(el=>{el.click();el.click()});await page.waitForTimeout(730);
 await page.locator('#'+prefix+'-camera').click();await page.waitForTimeout(100);const resetMid=await capture();await page.waitForTimeout(280);const reset=await capture();
 assert.notDeepEqual(resetMid.basis,reset.basis);assert.deepEqual(reset.basis,before.basis);
 await buttons.nth(0).click();await page.waitForTimeout(80);await page.evaluate(()=>window.postMessage({type:'alg-note-player-stop'},'*'));await page.waitForTimeout(40);const stopped=await capture();await page.waitForTimeout(400);assert.deepEqual(await capture(),stopped);
 await page.evaluate(data=>window.postMessage(data,'*'),data);await page.waitForTimeout(80);
 await page.screenshot({path:'output/camera-motion-'+puzzle+'-'+width+'.png',fullPage:true});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('PASS',protocol,puzzle,width,'intermediate rotation, orthonormal basis, inverse, queue, reset, stop, reload');await page.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
