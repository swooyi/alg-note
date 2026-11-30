const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=http.createServer((req,res)=>{let p=path.join(process.cwd(),decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css'})[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true});try {
for(const width of [1280,390])for(const type of ['fto','3x3']) {
 const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/image-simulator-engine/image-gen-'+type+'.html');await page.locator('.preset-toggle').click();
 for(const name of ['A','B','C']){if(name!=='A')await page.locator('#new-preset').click();await page.locator('#preset-name').fill(name);await page.locator('#save-preset').click();}
 const rows=page.locator('#preset-list > [data-preset-name]');assert.equal(await rows.count(),3);
 const order=()=>rows.evaluateAll(es=>es.map(e=>e.dataset.presetName));
 const a=await rows.first().locator('.preset-drag-handle').boundingBox(),b=await rows.nth(1).boundingBox();await page.mouse.move(a.x+16,a.y+16);await page.mouse.down();await page.mouse.move(a.x+16,b.y+b.height*.8,{steps:10});await page.waitForTimeout(80);await page.mouse.up();await page.waitForTimeout(220);assert.deepEqual(await order(),['B','A','C']);await page.screenshot({path:'output/preset-drag-'+type+'-'+width+'.png'});await page.reload();await page.locator('.preset-toggle').click();assert.deepEqual(await order(),['B','A','C']);await rows.first().locator('.preset-load-button').click();assert.equal(await page.locator('#preset-name').inputValue(),'B');assert.deepEqual(errors,[]);console.log('PASS presets',type,width);await context.close();
}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
