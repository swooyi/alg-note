const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const storageKey = 'algNote.ollPllSlide';
const legacy = {version:3,activeIndex:0,slides:[{name:'기존 슬라이드',cards:[{key:'oll:1',x:1100,y:650},{key:'pll:1',x:1320,y:650}],connections:[{from:'oll:1',to:'pll:1',type:'arrow'}],view:{x:1500,y:843.75,zoom:100}}]};
(async () => {
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)];fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',type||'application/octet-stream');res.end(data);});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try {
  for(const protocol of ['file','http']) for(const width of [1280,390]) {
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:844},hasTouch:width===390});
   await context.addInitScript(()=>{delete Object.getPrototypeOf(navigator).serviceWorker;});
   const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url=relative=>protocol==='file'?pathToFileURL(path.join(root,relative)).href:`http://127.0.0.1:${server.address().port}/${relative}`;
   await page.goto(url('app/alg-slide.html'));
   await page.evaluate(({storageKey,legacy})=>localStorage.setItem(storageKey,JSON.stringify(legacy)),{storageKey,legacy});
   await page.reload();
   assert.equal(await page.locator('.placed-card').count(),2);
   assert.equal(await page.locator('.connection-line').count(),1);
   assert.equal(await page.locator('#board-title').innerText(),'기존 슬라이드');
   assert.equal(await page.locator('.placed-card[data-key="oll:1"]').evaluate(e=>e.style.left),'1100px');
   for(const set of ['oll','pll','1l3t','lbt']) {
    await page.locator(`[data-set="${set}"]`).click();
    const total=await page.evaluate(set=>window.AlgNoteBundledData[set]['cases.json'].cases.length,set);
    assert.equal(await page.locator('.library-card').count(),total);
    await page.locator('.library-filters details').nth(0).locator('summary').click();
    const group=await page.locator('#group-filter input').first().inputValue();
    await page.locator('#group-filter input').first().check();
    const size=await page.evaluate(({set,group})=>window.AlgNoteBundledData[set]['groups.json'].groups.find(g=>g.id===group).caseIds.length,{set,group});
    assert.equal(await page.locator('.library-card').count(),size);
    await page.locator('#card-search').fill('no-such-case');assert(await page.locator('#no-cards').isVisible());
    await page.locator('#card-search').fill('');
    await page.locator('#group-filter input').first().uncheck();
    await page.locator('.library-filters details').nth(0).locator('summary').click();
    if(set==='1l3t'||set==='lbt')await page.locator('.library-card').first().click();
   }
   // Shared ALG bookmarks, edited recognition, and combined multi-select filtering.
   await page.evaluate(()=>localStorage.setItem('algNote.personal.FTO:1l3t',JSON.stringify({bookmarks:{'1':'red-sun','2':'blue-cloud'},edits:{'1':{recognition:['slide-probe']}}})));
   await page.reload();
   await page.locator('[data-set="1l3t"]').click();
   await page.locator('.library-filters details').nth(2).locator('summary').click();
   await page.locator('#bookmark-filter [data-value="red-sun"]').click();
   assert.equal(await page.locator('.library-card').count(),1);
   await page.locator('#bookmark-filter [data-value="blue-cloud"]').click();
   assert.equal(await page.locator('.library-card').count(),2);
   await page.locator('.library-filters details').nth(2).locator('summary').click();
   await page.locator('.library-filters details').nth(1).locator('summary').click();
   await page.locator('#recognition-filter [data-value="slide-probe"]').click();
   assert.equal(await page.locator('.library-card').count(),1);
   await page.reload();
   assert.equal(await page.locator('.library-card').count(),57); // OLL initial dataset has independent filter state.
   await page.locator('[data-set="1l3t"]').click();
   assert.equal(await page.locator('.library-card').count(),1);
   await page.locator('#reset-filters').click();
   assert.equal(await page.locator('.library-card').count(),await page.evaluate(()=>window.AlgNoteBundledData['1l3t']['cases.json'].cases.length));
   assert.equal(await page.locator('.placed-card').count(),4);
   await page.locator('#show-notation').click();
   assert(await page.locator('.board-notation').first().isVisible());
   const saved=()=>page.evaluate(key=>{const data=JSON.parse(localStorage.getItem(key));return {...data,slides:data.slides.map(preset=>({...preset.pages[0],name:preset.name}))};},storageKey);
   const lbtCard=page.locator('.placed-card[data-key="lbt:9"]');
   await page.locator('#zoom-fit').click();
   await lbtCard.locator('.board-card').click({position:{x:30,y:40}});
   await lbtCard.hover();await lbtCard.locator('.card-detail-button').click();
   await page.locator('#details-algorithms input').last().check();
   const selectedAlgorithm=await page.locator('#details-algorithms label').last().locator('span').innerText();
   await page.locator('#card-details form button').click();
   assert.equal(await lbtCard.locator('.notation-alg > span').innerText(),selectedAlgorithm);
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='lbt:9').algorithm,selectedAlgorithm);
   assert(await page.locator('.board-notation').evaluateAll(nodes=>nodes.every(el=>el.scrollHeight<=el.clientHeight+1)),'no inner card scrolling');
   const infoRect=await lbtCard.locator('.card-detail-button').boundingBox(), resizeRect=await lbtCard.locator('.card-resize').boundingBox();
   assert(infoRect.y+infoRect.height<=resizeRect.y,'info button and resize handle must not overlap');
   const naturalWidth=await lbtCard.evaluate(el=>el.offsetWidth);
   await lbtCard.locator('.card-resize').focus();await page.keyboard.press('ArrowRight');
   assert.equal(await lbtCard.evaluate(el=>el.offsetWidth),naturalWidth+16);
   await page.locator('#zoom-fit').click();
   const handle=await lbtCard.locator('.card-resize').boundingBox();
   await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x+handle.width/2+12,handle.y+handle.height/2+10,{steps:3});await page.mouse.up();
   const manualSize=(await saved()).slides[0].cards.find(c=>c.key==='lbt:9').size;
   assert(manualSize.width>naturalWidth+16);
   await page.reload();
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='lbt:9').algorithm,selectedAlgorithm);
   assert.deepEqual((await saved()).slides[0].cards.find(c=>c.key==='lbt:9').size,manualSize);
   assert.equal(await lbtCard.locator('.notation-alg > span').innerText(),selectedAlgorithm);
   await lbtCard.locator('.card-resize').dblclick();
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='lbt:9').size,null);

   await page.locator('#create-set').click();
   assert(await page.locator('#set-dialog').isVisible());
   assert.equal(await page.locator('.board-set').count(),0);
   await page.locator('#cancel-set').click();
   assert.equal(await page.locator('.board-set').count(),0);
   await page.locator('#create-set').click();
   assert(await page.locator('#dissolve-set').isHidden());
   await page.locator('.set-color-swatch[aria-label="파랑"]').click();
   await page.locator('#set-form button[type="submit"]').click();
   assert.equal((await saved()).slides[0].sets[0].color,'#a9ceef');
   assert.equal((await saved()).slides[0].sets[0].keys.length,0);
   await page.locator('#undo').click();assert.equal(await page.locator('.board-set').count(),0);
   await page.locator('#redo').click();assert.equal(await page.locator('.board-set').count(),1);
   await page.locator('.set-settings').first().click();
   await page.locator('#set-name').fill('연습 SET');
   assert.equal(await page.locator('.set-color-swatch').count(),8);
   await page.locator('.set-color-swatch[aria-label="파랑"]').click();
   assert.equal(await page.locator('#set-color').inputValue(),'#a9ceef');
   assert.equal(await page.locator('.set-color-swatch[aria-label="파랑"]').getAttribute('aria-pressed'),'true');
   await page.locator('#set-color').fill('#a5d6c8');
   assert.equal(await page.locator('#set-members').count(),0);
   await page.locator('#set-form button[type="submit"]').click();
   // Put a card outside the SET, then perform real pointer drops in and out.
   async function drop(key, inside) {
    const data=await saved(), set=data.slides[0].sets[0];
    const dest=await page.locator('#board').evaluate((board,{set,inside})=>{
     const r=board.getBoundingClientRect(),scale=r.width/3000;
     return {x:r.left+(inside?set.x+set.width/2:set.x-110)*scale,y:r.top+(set.y+set.height/2)*scale};
    },{set,inside});
    const box=await page.locator(`.placed-card[data-key="${key}"] .case-diagram`).boundingBox();
    const start={x:box.x+box.width/2,y:box.y+box.height/2};
    if(width===390){
     const cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[dest]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
    }else{await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(dest.x,dest.y,{steps:8});await page.mouse.up();}
   }
   await drop('oll:1',true);
   let data=await saved();assert(data.slides[0].sets[0].keys.includes('oll:1'));
   assert.equal(await page.locator(".set-membership").count(),0);
   assert(await page.locator('.board-card[data-key="oll:1"]').evaluate(el=>el.classList.contains('belongs-to-set')));
   assert((await page.locator('.set-handle').innerText()).endsWith('(1)'));
   assert.equal(await page.locator('.board-card[data-key="oll:1"]').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(165, 214, 200)');
   await page.locator('.set-settings').first().click();
   await page.locator('.set-color-swatch[aria-label="분홍"]').click();
   await page.locator('#set-form button[type="submit"]').click();
   assert.equal((await saved()).slides[0].sets[0].color,'#edb4cf');
   await page.locator('#undo').click();assert.equal((await saved()).slides[0].sets[0].color,'#a5d6c8');
   await page.locator('#redo').click();assert.equal((await saved()).slides[0].sets[0].color,'#edb4cf');
   await page.locator('#undo').click();
   const region={...data.slides[0].sets[0]};
   await drop('oll:1',false);
   data=await saved();assert(!data.slides[0].sets[0].keys.includes('oll:1'));
   assert.equal(await page.locator('.board-card[data-key="oll:1"].belongs-to-set').count(),0);
   assert.equal(data.slides[0].sets[0].width,region.width,'drag out must not expand SET');
   assert(await page.locator('#redo').isDisabled(),'new action clears redo');
   await page.locator('#undo').click();assert((await saved()).slides[0].sets[0].keys.includes('oll:1'));
   await page.locator('#redo').click();assert(!(await saved()).slides[0].sets[0].keys.includes('oll:1'));
   await drop('oll:1',true);
   const originalX=(await saved()).slides[0].cards.find(c=>c.key==='oll:1').x;
   await page.locator('.set-handle').focus();await page.keyboard.press('ArrowRight');
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='oll:1').x,originalX+8);
   await page.keyboard.press('Control+z');
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='oll:1').x,originalX);
   await page.keyboard.press('Control+Shift+z');
   assert.equal((await saved()).slides[0].cards.find(c=>c.key==='oll:1').x,originalX+8);
   await page.reload();
   data=await saved();assert.equal(data.slides[0].sets[0].title,'연습 SET');
   assert.deepEqual(data.slides[0].sets[0].keys,['oll:1']);
   assert.equal(await page.locator('#show-notation').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.notation-setup').count(),4);
   assert.equal(await page.locator('.notation-alg').count(),4);
   const styles=await page.locator('.board-notation').first().evaluate(el=>[...el.querySelectorAll('b')].map(b=>getComputedStyle(b).backgroundColor));
   assert.notEqual(styles[0],styles[1]);
   await page.locator('#zoom-fit').click();
   assert.equal(await page.locator('#set-picker, #edit-set').count(),0);
   if(width===1280){
    const vp=await page.locator('#board-viewport').boundingBox();
    const point={x:vp.x+vp.width*.25,y:vp.y+25};
    const wheel=async delta=>{await page.mouse.move(point.x,point.y);await page.mouse.wheel(0,delta);await page.waitForTimeout(150);};
    const view=async()=> (await saved()).slides[0].view;
    const before=await view();
    await wheel(-100);assert.equal((await view()).zoom,before.zoom,'wheel inactive until board click');
    await page.mouse.click(point.x,point.y);
    const anchor=await page.locator('#board').evaluate((el,p)=>{const r=el.getBoundingClientRect(),scale=r.width/3000;return {x:(p.x-r.left)/scale,y:(p.y-r.top)/scale};},point);
    await wheel(-100);assert((await view()).zoom>before.zoom);
    const afterAnchor=await page.locator('#board').evaluate((el,p)=>{const r=el.getBoundingClientRect(),scale=r.width/3000;return {x:(p.x-r.left)/scale,y:(p.y-r.top)/scale};},point);
    assert(Math.abs(anchor.x-afterAnchor.x)<1 && Math.abs(anchor.y-afterAnchor.y)<1,'wheel anchors to cursor');
    await wheel(100);assert((await view()).zoom<=before.zoom+1);
    await page.keyboard.press('Escape');const stopped=(await view()).zoom;await wheel(-100);assert.equal((await view()).zoom,stopped);
    await page.mouse.click(point.x,point.y);await page.locator('#library-title').click();await wheel(-100);assert.equal((await view()).zoom,stopped,'outside click disables wheel');
    // Text notation preserves normal scrolling even with board wheel mode enabled.
    await page.locator('.placed-card[data-key="oll:1"] .board-notation').click();const textZoom=(await view()).zoom;
    await page.locator('.board-notation').first().dispatchEvent('wheel',{deltaY:-120,bubbles:true,cancelable:true});assert.equal((await view()).zoom,textZoom);
    // Gear click must not move the SET or its cards.
    const oldSet=(await saved()).slides[0].sets[0];
    await page.locator('.set-settings').first().click();
    assert(await page.locator('#set-dialog').isVisible());await page.locator('#cancel-set').click();
    assert.deepEqual((await saved()).slides[0].sets[0],oldSet);
   }
   await page.screenshot({path:path.join(root,`output/alg-slide-${protocol}-${width}.png`),fullPage:true});
   if(protocol==='file' && width===1280){
    await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'));});
    await page.locator('#save-pdf').click();await page.locator('#slide-print').waitFor({state:'attached'});
    assert.equal(await page.locator('#slide-print .placed-card').count(),4);
    assert.equal(await page.locator('#slide-print .set-settings, #slide-print .card-resize').count(),0);
    await page.emulateMedia({media:'print'});
    assert(await page.locator('#slide-print').isVisible());assert(!(await page.locator('main').isVisible()));
    await page.screenshot({path:path.join(root,'output/alg-slide-print.png'),fullPage:true});
    const pdf=await page.pdf({path:path.join(root,'output/alg-slide-print.pdf'),preferCSSPageSize:true,printBackground:true});
    assert(pdf.subarray(0,4).toString()==='%PDF');
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));await page.emulateMedia({media:'screen'});
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('#add-slide').click();assert.equal(await page.locator('.placed-card').count(),0);assert.equal(await page.locator('#show-notation').getAttribute('aria-pressed'),'false');
   await page.locator('#slide-tab-1').click();assert.equal(await page.locator('.placed-card').count(),4);assert.equal(await page.locator('.board-set').count(),1);
   data=await saved();await page.locator('.set-settings').first().click();await page.locator('#dissolve-set').click();assert.equal(await page.locator('.board-set').count(),0);assert.equal(await page.locator('.placed-card').count(),4);assert.equal(await page.locator('.connection-line').count(),1);
   await page.goto(url('app/index.html'));
   assert.equal(await page.locator('.app-version').innerText(),protocol==='file'?'v1.17.0-dev':'v1.17.0');
   if(protocol==='file'){
    await page.evaluate(()=>{document.querySelector('.app-version').textContent='v1.17.0';const script=[...document.scripts].find(s=>s.textContent.includes('version.textContent'));(0,eval)(script.textContent);});
    assert.equal(await page.locator('.app-version').innerText(),'v1.17.0-dev');
   }
   assert.equal(await page.locator('a.app-title-link').count(),0);
   assert.equal(await page.locator('#simulatorLink').isVisible(),protocol==='file');
   assert(await page.locator('.header-tool-links a[href="./alg-slide.html"]').isVisible());
   await page.locator('.dataset-choice-button[data-dataset-key="lbt"]').click();
   if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
   for(const mode of ['compact','list','full']){await page.locator(`button[data-view-mode="${mode}"]`).click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   await page.screenshot({path:path.join(root,`output/alg-home-${protocol}-${width}.png`),fullPage:false});
   assert.deepEqual(errors,[]);await context.close();console.log('PASS',protocol,width,'legacy, datasets, filters, notation, SET, persistence, home views');
  }
 } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
