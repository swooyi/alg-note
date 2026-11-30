const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const source=JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8'));
const item=source.cases.find(c=>c.id==='174');
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(e?'':d);});});

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage();
  await page.addInitScript(()=>{delete Navigator.prototype.serviceWorker;});
  await page.route('**/src/app.bundle.js*',route=>{
   let body=fs.readFileSync('image-simulator-engine/src/app.bundle.js','utf8');
   body=body.replace("      message.textContent = 'case의 setup과 저장된 색 배치로 시작합니다.';", "      message.textContent = 'case의 setup과 저장된 색 배치로 시작합니다.'; window.__finishedLoads=(window.__finishedLoads||0)+1;");
   return route.fulfill({contentType:'text/javascript',body});
  });
  const client=await page.context().newCDPSession(page);await client.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.goto('http://127.0.0.1:'+server.address().port+'/app/');
  const qb=source.cases.find(c=>c.name==='Qb0');
  const times=[];
  for(let i=0;i<4;i++){
   const existing=page.frames().find(f=>f.url().includes('case-player-fto.html'));
   const count=existing?await existing.evaluate(()=>window.__finishedLoads||0):0;
   const start=Date.now();
   await page.evaluate(c=>window.AlgNoteCasePlayer.open(c,c.algorithms[1],1,null),qb);
   await page.frameLocator('.case-player-dialog iframe').locator('.player-message').filter({hasText:'case의 setup'}).waitFor();
   await page.frames().find(f=>f.url().includes('case-player-fto.html')).waitForFunction(count=>(window.__finishedLoads||0)>count,count);
   times.push(Date.now()-start);
   await page.locator('.case-player-header button').click();
  }
  console.log(JSON.stringify({cpuThrottle:4,milliseconds:times}));
  fs.writeFileSync('output/player-loading-benchmark-'+(process.argv[2]||'before')+'.json',JSON.stringify(times));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
