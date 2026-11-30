const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const source=JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8'));
const item=source.cases.find(c=>c.id==='174');
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{
 const {compileFtoSimulation,ftoSimulationState}=await import('../image-simulator-engine/src/fto-eif.js');
 const setup=compileFtoSimulation(item.scramble), initial=ftoSimulationState(setup,setup.steps.length).values;
 const plan=compileFtoSimulation(item.algorithms[0]);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  for(const width of [1280,390]) {
   const context=await browser.newContext({viewport:{width,height:width===390?844:900},serviceWorkers:'block'});
   await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
   await context.route('**/src/app.bundle.js*',route=>{
    const bundle=fs.readFileSync('image-simulator-engine/src/app.bundle.js','utf8');
    const diagnostic="\nwindow.__playerSnapshot=()=>JSON.parse(JSON.stringify({pitch:simPitch,sources:simSources,index:simIndex,length:simLength(),playing:simPlaying,animating:!!simAnimation,colors:state.baseColors,showMarkings:els.showStickerText.checked,showSymbols:els.showFaceSymbols.checked}));\n";
    return route.fulfill({contentType:'text/javascript',body:bundle.replace(/\}\)\(\);\s*$/,diagnostic+'})();')});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const base=`http://127.0.0.1:${server.address().port}`;
   await page.goto(base+'/app/');
   await page.locator('#datasetSelect').evaluate(el=>{el.value='1l3t';el.dispatchEvent(new Event('change',{bubbles:true}));});
   if(await page.locator('#sidebarOpenButton').getAttribute('aria-expanded')==='true')await page.locator('#sidebarOpenButton').click();
   for(const mode of ['compact','list','full']) {
    await page.locator(`button[data-view-mode="${mode}"]`).click();
    assert.equal(await page.locator('#caseGrid .play-case-algorithm').count(),0,'list layouts keep their existing controls');
   }
   await page.locator('#caseGrid [data-case-id="174"]').dispatchEvent('contextmenu');
   assert.equal(await page.locator('#caseDetail .play-case-algorithm').count(),item.algorithms.length);
   await page.locator('#caseDetail .play-case-algorithm').first().scrollIntoViewIfNeeded();
   const layout=await page.locator('#caseDetail .algorithm-playable').evaluateAll(rows=>rows.map(row=>{
    const button=row.querySelector('button').getBoundingClientRect(),text=row.querySelector('span').getBoundingClientRect();
    return {left:button.left,right:button.right,top:button.top,bottom:button.bottom,width:button.width,height:button.height,textLeft:text.left};
   }));
   layout.forEach((box,i)=>{assert.equal(box.width,24);assert.equal(box.height,24);assert.ok(box.textLeft>=box.right+6);if(i)assert.ok(box.top>layout[i-1].bottom);});
   await page.screenshot({path:`output/case-player-buttons-${width}.png`,fullPage:false});
   await page.locator('#caseDetail .play-case-algorithm').first().click();
   const frame=page.frameLocator('.case-player-dialog iframe');
   await frame.locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
   const inner=page.frames().find(f=>f.url().includes('case-player-fto.html'));
   let snap=await inner.evaluate(()=>window.__playerSnapshot());
   assert.deepEqual(snap.sources,initial,'starts from setup rather than inverse ALG');
   assert.deepEqual(snap.colors,item.imageState.settings.image.baseColors);
   assert.equal(snap.pitch,0,'1L3T detail playback starts from CIF despite saved EIF image');assert.equal(await page.locator('#caseDetail .open-image-engine-button').count(),0);assert.equal(snap.index,0);assert.equal(snap.playing,false);
   assert.equal(await frame.locator('#notation').inputValue(),item.algorithms[0]);
   assert.equal(await frame.locator('#player-markings').isDisabled(),true);
   await frame.locator('#player-symbols').check();
   assert.equal((await inner.evaluate(()=>window.__playerSnapshot())).showSymbols,true);
   await frame.locator('#sim-next').click();
   await inner.waitForFunction(()=>window.__playerSnapshot().index===1&&!window.__playerSnapshot().animating);
   assert.deepEqual((await inner.evaluate(()=>window.__playerSnapshot())).sources,ftoSimulationState(plan,1,'setup',initial).values);
   assert.ok(await frame.locator('.notation-current').count());
   await frame.locator('#sim-end').click();
   assert.deepEqual((await inner.evaluate(()=>window.__playerSnapshot())).sources,ftoSimulationState(plan,plan.steps.length,'setup',initial).values);
   await frame.locator('#sim-start').click();
   assert.deepEqual((await inner.evaluate(()=>window.__playerSnapshot())).sources,initial);
   await frame.getByText('속도 · 관찰 시점',{exact:true}).click();
   await frame.locator('#sim-speed').fill('50');await frame.locator('#sim-speed').dispatchEvent('change');
   await frame.locator('#sim-play').click();
   await inner.waitForFunction(()=>window.__playerSnapshot().index>=2);
   await frame.locator('#sim-play').click();
   await inner.waitForFunction(()=>!window.__playerSnapshot().animating);
   assert.equal((await inner.evaluate(()=>window.__playerSnapshot())).playing,false);
   await frame.locator('#sim-start').click();
   await frame.getByText('속도 · 관찰 시점',{exact:true}).click();
   assert.ok(await inner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:`output/case-player-modal-${width}.png`,fullPage:false});
   await inner.locator('body').press('Escape');
   await page.waitForFunction(()=>!document.querySelector('.case-player-dialog').open);
   assert.equal(await page.locator('#caseDetail').isVisible(),true,'closing player keeps case detail open');
   assert.equal(await page.locator('.case-player-dialog iframe').count(),1,'closing keeps the engine ready for reuse');
   await inner.waitForFunction(()=>!window.__playerSnapshot().playing&&!window.__playerSnapshot().animating);
   await page.locator('#caseDetail .play-case-algorithm').nth(1).click();
   await page.frameLocator('.case-player-dialog iframe').locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
   assert.equal(await page.frameLocator('.case-player-dialog iframe').locator('#notation').inputValue(),item.algorithms[1]);
   assert.equal(page.frames().find(f=>f.url().includes('case-player-fto.html')),inner,'switching ALG reuses the same frame');
   await page.locator('.case-player-header button').click();
   await page.locator('#caseGrid [data-case-id="33"]').dispatchEvent('contextmenu');
   const qbRows=await page.locator('#caseDetail .algorithm-playable').evaluateAll(rows=>rows.map(row=>{
    const b=row.querySelector('button').getBoundingClientRect(),t=row.querySelector('span').getBoundingClientRect();
    return {top:b.top,bottom:b.bottom,textLeft:t.left,right:b.right};
   }));
   assert.equal(qbRows.length,2);assert.ok(qbRows[1].top>qbRows[0].bottom);
   assert.ok(qbRows.every(row=>row.textLeft>=row.right+6));
   await page.locator('#caseDetail .algorithm-list').scrollIntoViewIfNeeded();
   await page.screenshot({path:`output/case-player-qb0-buttons-${width}.png`,fullPage:false});
   const eifCase=source.cases.find(c=>c.id==='45');
   await page.evaluate(item=>window.AlgNoteCasePlayer.open(item,item.algorithms[0],0,null),eifCase);
   const eifFrame=page.frameLocator('.case-player-dialog iframe');
   await eifFrame.locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
   assert.ok(await eifFrame.locator('.notation-eif').count(),'EIF notation is blue');assert.equal((await inner.evaluate(()=>window.__playerSnapshot())).pitch,Math.atan(Math.sqrt(2)),'without dataset override, saved EIF viewpoint remains supported');
   await eifFrame.locator('#sim-next').click();
   await page.frames().find(f=>f.url().includes('case-player-fto.html')).waitForFunction(()=>window.__playerSnapshot().index===1&&!window.__playerSnapshot().animating);
   assert.ok(await eifFrame.locator('.notation-current').count(),'EIF frame change is highlighted');
   await page.screenshot({path:`output/case-player-eif-${width}.png`,fullPage:false});
   await page.locator('.case-player-header button').click();
   // A marked case enables the toggle without altering source data.
   const marked=structuredClone(item);marked.imageState.settings.image.stickerTexts.U0='A';
   await page.evaluate(item=>window.AlgNoteCasePlayer.open(item,item.algorithms[0],0,null),marked);
   const markedFrame=page.frameLocator('.case-player-dialog iframe');
   await markedFrame.locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
   assert.equal(await markedFrame.locator('#player-markings').isEnabled(),true);
   await markedFrame.locator('#player-markings').uncheck();
   assert.equal(await page.frames().find(f=>f.url().includes('case-player-fto.html')).evaluate(()=>window.__playerSnapshot().showMarkings),false);
   await page.locator('.case-player-header button').click();
   await page.evaluate(item=>window.AlgNoteCasePlayer.open(item,'unsupported',0,null),item);
   const bad=page.frameLocator('.case-player-dialog iframe');
   await bad.locator('#notation-error').filter({hasText:'재생할 수 없습니다'}).waitFor();
   assert.equal(await bad.locator('#sim-play').isDisabled(),true);
   await page.locator('.case-player-header button').click();
   assert.deepEqual(errors,[]);
   const qb=source.cases.find(c=>c.name==='Qb0');
   for(let index=0;index<4;index++) {
    const alg=index%2;
    await page.evaluate(({item,alg})=>{window.AlgNoteCasePlayer.close();window.AlgNoteCasePlayer.open(item,item.algorithms[alg],alg,null);},{item:qb,alg});
    await inner.waitForFunction(alg=>document.getElementById('notation').value===alg&&document.querySelector('.player-message').textContent.includes('case의 setup'),qb.algorithms[alg]);
    assert.equal(await frame.locator('#sim-play').isEnabled(),true);
   }
   await page.locator('.case-player-header button').click();
   console.log(`PASS ${width}: detail play controls, real setup/colors, step/end/rewind, play/pause, selected ALG, toggles, errors, close cleanup and mobile layout`);
   await context.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
