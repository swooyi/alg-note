const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const source=JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8')).cases.find(c=>c.name==='Qb0');
const marked=structuredClone(source);marked.imageState.settings.image.stickerTexts.U0='A';
const unmarked=structuredClone(source);unmarked.imageState.settings.image.stickerTexts={};
// Opposing saved visibility must not override the player's selected options.
unmarked.imageState.settings.image.showFaceSymbols=false;
marked.imageState.settings.image.showStickerText=true;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const p=path.join(process.cwd(),new URL(req.url,'http://localhost').pathname);fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{for(const protocol of ['file','http'])for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
  await context.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(protocol==='file'?pathToFileURL(path.resolve('app/index.html')).href:`http://127.0.0.1:${server.address().port}/app/index.html`);
  const frame=page.frameLocator('.case-player-dialog iframe');
  async function open(item,index){await page.evaluate(({item,index})=>window.AlgNoteCasePlayer.open(item,item.algorithms[index],index,null),{item,index});await frame.locator('#notation').evaluate((el,alg)=>new Promise(resolve=>{function check(){if(el.value===alg)resolve();else setTimeout(check,10);}check();}),item.algorithms[index]);}
  async function close(){await page.locator('.case-player-header button').click();await page.waitForFunction(()=>!document.querySelector('.case-player-dialog').open);}
  await open(marked,0);
  await frame.locator('#player-symbols').check();await frame.locator('#player-markings').uncheck();
  await frame.getByText('속도 · 관찰 시점',{exact:true}).click();
  await frame.locator('#sim-speed').fill('280');await frame.locator('#sim-speed').dispatchEvent('change');
  await close();await open(marked,1);
  assert.equal(await frame.locator('#player-symbols').isChecked(),true);
  assert.equal(await frame.locator('#player-markings').isChecked(),false);
  assert.equal(await frame.locator('#sim-speed').inputValue(),'280');assert.equal(await frame.locator('#sim-speed-range').inputValue(),'280');
  await frame.locator('#player-markings').check();await close();await open(unmarked,0);
  assert.equal(await frame.locator('#player-markings').isDisabled(),true);assert.equal(await frame.locator('#player-markings').isChecked(),false);
  assert.equal(await frame.locator('#player-symbols').isChecked(),true);
  await close();await open(marked,1);
  assert.equal(await frame.locator('#player-markings').isEnabled(),true);assert.equal(await frame.locator('#player-markings').isChecked(),true);
  await frame.locator('#player-symbols').uncheck();
  await frame.locator('#sim-speed-range').fill('420');await frame.locator('#sim-speed-range').dispatchEvent('input');
  await close();await open(marked,0);
  assert.equal(await frame.locator('#player-symbols').isChecked(),false);assert.equal(await frame.locator('#sim-speed').inputValue(),'420');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${protocol} ${width}: ALG/case switches keep speed(input/range), symbols on/off and markings on/off through unmarked case`);
  await context.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

