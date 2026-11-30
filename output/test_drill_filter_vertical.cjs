const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=http.createServer((req,res)=>{let p=path.join(process.cwd(),decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css'})[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true});try{
for(const width of [390,360,1280]){
const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}/app/`);
if(width<720){const title=await page.locator('.header-title-row').boundingBox(),actions=await page.locator('.header-actions').boundingBox();assert.ok(actions.y>=title.y+title.height);}
await page.screenshot({path:`output/mobile-fixes-home-${width}.png`});
await page.locator('#languageButton').click();await page.locator('[data-language="en"]').click();await page.locator('#languageButton').click();await page.locator('[data-language="ko"]').click();
await page.locator('[data-dataset-key="pll"]').click();if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
for(const [id,text] of [['groupFilterButton','그룹'],['recognitionFilterButton','인식'],['bookmarkFilterButton','북마크'],['drillFilterButton','드릴'],['clearFiltersButton','초기화']]){assert.equal(await page.locator('#'+id).textContent(),text);const box=await page.locator('#'+id).boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width);}
const before=await page.locator('#quizStartButton').boundingBox();await page.locator('#caseGrid .case-card').first().click();const selected=await page.locator('#quizStartButton').boundingBox();assert.equal(before.width,selected.width);assert.equal(before.x,selected.x);
await page.locator('#clearSelectedCardsButton').click();assert.equal((await page.locator('#quizStartButton').boundingBox()).width,before.width);
await page.locator('#drillFilterButton').click();for(const value of ['good','bad']){const option=page.locator(`#drillFilterOptions [data-value="${value}"]`);assert.equal((await option.textContent()).trim(),'');assert.ok(await option.getAttribute('aria-label'));assert.equal(await option.locator('.drill-rating-icon').count(),1);}
const panel=await page.locator('#drillFilterOptions').boundingBox();console.log({width,panel});assert.ok(panel.x>=0&&panel.x+panel.width<=width);
await page.locator('#drillFilterOptions [data-value="good"]').click();await page.locator('#drillFilterOptions [data-value="bad"]').click();
await page.locator('#drillFilterOptions').evaluate(el=>el.getAnimations().forEach(a=>a.finish()));
const rows=await page.locator('#drillFilterOptions .drill-filter-choice').evaluateAll(elements=>elements.map(el=>{const b=el.getBoundingClientRect(),icon=el.querySelector('.drill-rating-icon')?.getBoundingClientRect(),dot=getComputedStyle(el,'::after');return {x:b.x,y:b.y,width:b.width,height:b.height,iconRight:icon?.right,dotLeft:b.right-parseFloat(dot.right)-parseFloat(dot.width)};}));
rows.forEach((row,i)=>{assert.ok(row.height>=36);if(i)assert.ok(row.y>=rows[i-1].y+rows[i-1].height);if(row.iconRight)assert.ok(row.iconRight+8<row.dotLeft);});
assert.equal(Math.round((await page.locator('#drillFilterOptions').boundingBox()).width),220);
await page.screenshot({path:`output/drill-filter-vertical-${width}.png`});
await page.reload();if(await page.locator('[data-dataset-key="pll"]').isVisible())await page.locator('[data-dataset-key="pll"]').click();assert.match(await page.locator('#drillFilterButton').textContent(),/2/);await page.locator('#clearFiltersButton').click();
for(const mode of ['compact','list','full']) {await page.locator(`button[data-view-mode="${mode}"]`).click();assert.equal(await page.locator('#caseGrid .case-card').count(),21);}
assert.deepEqual(errors,[]);console.log('PASS mobile fixes',width);await context.close();}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
