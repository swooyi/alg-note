const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=http.createServer((req,res)=>{let p=path.join(process.cwd(),decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css'})[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true});try {
for(const width of [1280,390]) {
 const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}/app/`);await page.locator('[data-dataset-key="pll"]').click();if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
 for(const mode of ['compact','list','full']) {
 await page.locator(`button[data-view-mode="${mode}"]`).click();const gridCard=page.locator('#caseGrid .case-card').first();if(await gridCard.locator('.edit-button').isVisible()){await gridCard.locator('.edit-button').click();assert.ok(await gridCard.locator('.algorithm-drag-handle').count());await gridCard.locator('.add-algorithm-button').click();await gridCard.locator('.algorithm-editor-row').last().locator('.algorithm-editor').fill('B U');await gridCard.locator('.algorithm-drag-handle').first().scrollIntoViewIfNeeded();await page.screenshot({path:'output/alg-drag-grid-'+mode+'-'+width+'.png'});await gridCard.locator('.cancel-edit-button').click();}await page.locator('#caseGrid .case-card').first().dispatchEvent('contextmenu');let card=page.locator('#caseDetail .case-card');await card.locator('.edit-button').click();
 let rows=card.locator('.algorithm-editor-row');while(await rows.count()<3) await card.locator('.add-algorithm-button').click();
 for(let i=0;i<await rows.count();i++)await rows.nth(i).locator('.algorithm-editor').fill(['R U','F U','L U'][i]||`R U${i}`);
 await rows.first().locator('.toggle-card-algorithm-note').click();await rows.first().locator('.card-algorithm-note-editor').fill('drag note');
 const values=()=>rows.locator('.algorithm-editor').evaluateAll(es=>es.map(e=>e.value));const before=await values();
 await rows.first().scrollIntoViewIfNeeded();const text=await rows.first().locator('.algorithm-editor').boundingBox();await page.mouse.move(text.x+12,text.y+15);await page.mouse.down();await page.mouse.move(text.x+70,text.y+20,{steps:5});await page.mouse.up();assert.deepEqual(await values(),before);
 async function drag(from,to,cancel=false) {await rows.nth(from).evaluate(e=>{let p=e.parentElement;while(p&&!/(auto|scroll)/.test(getComputedStyle(p).overflowY))p=p.parentElement;if(p)p.scrollTop+=e.getBoundingClientRect().top-200;});const a=await rows.nth(from).locator('.algorithm-drag-handle').boundingBox(),b=await rows.nth(to).boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(a.x+a.width/2,b.y+b.height*(to>from?0.8:0.2),{steps:12});await page.waitForTimeout(100);if(cancel)await page.keyboard.press('Escape');await page.mouse.up();await page.waitForTimeout(220);}
 await drag(0,1);assert.equal((await values())[1],before[0]);assert.equal(await rows.nth(1).locator('.card-algorithm-note-editor').inputValue(),'drag note');await drag(1,0);assert.deepEqual(await values(),before);await drag(0,1,true);assert.deepEqual(await values(),before);await drag(0,1);
 const saved=await values();await card.locator('.save-edit-button').click();await card.locator('.edit-button').click();assert.deepEqual(await values(),saved);
 await page.screenshot({path:`output/alg-drag-${mode}-${width}.png`});
 await card.locator('.add-algorithm-button').click();assert.equal(await rows.last().locator('.algorithm-drag-handle').count(),1);await rows.last().locator('.algorithm-editor').fill('B U');await rows.last().locator('.remove-algorithm-button').click();assert.deepEqual(await values(),saved);await card.locator('.cancel-edit-button').click();await page.locator('#caseDetail .close-detail-button').click();
 console.log('PASS drag/edit/save',width,mode);
 }
 await page.reload();if(await page.locator('[data-dataset-key="pll"]').isVisible())await page.locator('[data-dataset-key="pll"]').click();if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();await page.locator('#caseGrid .case-card').first().dispatchEvent('contextmenu');await page.locator('#caseDetail .edit-button').click();assert.equal(await page.locator('#caseDetail .algorithm-editor').first().inputValue(),'F U');if(width===390) {
 const rows=page.locator('#caseDetail .algorithm-editor-row');await rows.first().evaluate(e=>{document.querySelector('#caseDetail').scrollTop+=e.getBoundingClientRect().top-200;});
 const a=await rows.first().locator('.algorithm-drag-handle').boundingBox(),b=await rows.nth(1).boundingBox();const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+16,y:a.y+16}]});
 for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+16,y:a.y+16+(b.y+b.height*.8-a.y-16)*i/12}]});await page.waitForTimeout(16);}
 assert.equal(await page.locator('.algorithm-drag-preview').count(),1);await page.screenshot({path:'output/alg-drag-touch-390.png'});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(250);assert.equal(await rows.nth(1).locator('.algorithm-editor').inputValue(),'F U');console.log('PASS touch drag');
}
assert.deepEqual(errors,[]);await context.close();
}
} finally {await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});


