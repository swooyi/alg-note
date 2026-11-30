const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=http.createServer((req,res)=>{let p=path.join(process.cwd(),decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css'})[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true});try{
for(const width of [390,1280]){
const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/app/');
await page.locator('[data-dataset-key="zbll"]').click();if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
await page.locator('button[data-view-mode="compact"]').click();
const card=page.locator('#caseGrid .case-card').first(),id=await card.getAttribute('data-case-id');
const measure=()=>card.evaluate(el=>{const b=el.getBoundingClientRect(),s=el.querySelector('.svg-box').getBoundingClientRect();return {width:b.width,height:b.height,x:s.x-b.x,y:s.y-b.y,svgWidth:s.width,svgHeight:s.height};});
const before=await measure();
await page.evaluate(id=>{const key='algNote.personal.3x3:zbll',data=JSON.parse(localStorage.getItem(key))||{};data.caseRatings={...(data.caseRatings||{}),[id]:{good:1,bad:2}};localStorage.setItem(key,JSON.stringify(data));},id);
await page.reload();if(await page.locator('[data-dataset-key="zbll"]').isVisible())await page.locator('[data-dataset-key="zbll"]').click();
assert.deepEqual(await measure(),before,'rating does not change card dimensions or image offset');
const badges=card.locator(':scope > .case-rating-counts');assert.equal(await badges.isVisible(),true);assert.equal(await badges.evaluate(el=>getComputedStyle(el).position),'absolute');
assert.equal(await badges.locator('.case-rating-count').count(),2);
await page.screenshot({path:'output/rating-overlay-'+width+'.png'});
for(const mode of ['list','full']){await page.locator('button[data-view-mode="'+mode+'"]').click();assert.equal(await card.locator('.case-rating-count').count(),2);}
assert.deepEqual(errors,[]);console.log('PASS rating overlay',width);await context.close();}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});