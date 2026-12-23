const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');const {pathToFileURL}=require('node:url');const root=path.resolve(__dirname,'..');
const svg=mark=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="red" data-test="${mark}"/></svg>`;
const entries={
 'algset.json':{id:'lbt',puzzle:'FTO'},'groups.json':{algset:'lbt',groups:[{id:'g',caseIds:['27','28']}]},
 'cases.json':{algset:'lbt',cases:[{id:'27',name:'IS1-10',group:'g',svgId:'27',scramble:'R',algorithms:['U'],tags:{recognition:'a'},imageState:{view:'old'}},{id:'28',name:'Other',group:'g',svgId:'28',scramble:'U',algorithms:['R'],imageState:{view:'old'}}]},
 'svgs.json':{algset:'lbt',svgs:{'27':svg('old'),'28':svg('old-2')}}
};
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{for(const protocol of ['file','http']){
  const c=await b.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});const p=await c.newPage(),errors=[];p.on('pageerror',error=>errors.push(error.message));
  const url=name=>protocol==='file'?pathToFileURL(path.join(root,'image-simulator-engine',name)).href:`http://127.0.0.1:${server.address().port}/image-simulator-engine/${name}`;
  await p.goto(url('index.html'));
  await p.evaluate(async({a,b})=>{await window.AlgNoteImageStore.save('FTO:lbt','27',a,{view:'eif',settings:{image:{baseColors:{R0:'#ffffff'}}}});await window.AlgNoteImageStore.save('FTO:lbt','28',b);window.dispatchEvent(new Event('focus'));},{a:svg('edited'),b:svg('uploaded')});
  await p.waitForFunction(()=>document.querySelector('#image-defaults-status').textContent.includes('2개'));
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export-image-defaults').click()]);assert.equal(download.suggestedFilename(),'alg-note-image-defaults.json');const file=path.join(root,`output/image-defaults-export-test-${protocol}.json`);await download.saveAs(file);const pkg=JSON.parse(fs.readFileSync(file));assert.equal(pkg.imageCount,2);assert(pkg.images[0].svg.includes('edited'));assert.equal(pkg.images[0].imageState.view,'eif');
  const outcome=await p.evaluate(async({entries})=>{
   const api=window.AlgNoteImageDefaults,records=await window.AlgNoteImageStore.list();
   const source=JSON.stringify(entries),plan=api.plan(records,{lbt:entries});
   if(JSON.stringify(entries)!==source)throw Error('mutated input');
   const clean=plan.datasets.lbt['cases.json'].cases[0];const old=structuredClone(entries['cases.json'].cases[0]);delete old.imageState;const protectedValues={...clean};delete protectedValues.imageState;if(JSON.stringify(old)!==JSON.stringify(protectedValues))throw Error('metadata changed');
   if('imageState' in plan.datasets.lbt['cases.json'].cases[1])throw Error('uploaded image retains stale restore settings');
   let rejected=false;try{api.plan([{...records[0],caseId:'missing'}],{lbt:entries});}catch{rejected=true;}if(!rejected)throw Error('unknown case accepted');
   rejected=false;try{api.makePackage([{...records[0],svg:'<not-svg/>'}]);}catch{rejected=true;}if(!rejected)throw Error('invalid SVG accepted');
   function memory(failAt){
    const files=new Map(Object.entries(entries).map(([name,data])=>[`alg/fto/lbt/${name}`,JSON.stringify(data)]));files.set('app/js/data.js','window.AlgNoteBundledData = '+JSON.stringify({lbt:entries})+';\n');files.set('app/sw.js','const CACHE_NAME = "alg-note-v9";\n');
    const original=new Map(files),dirs=new Set(['','alg','alg/fto','alg/fto/lbt','app','app/js']);let fail=failAt;
    function directory(prefix){return {kind:'directory',name:prefix.split('/').at(-1),async getDirectoryHandle(name,{create=false}={}){const path=prefix?prefix+'/'+name:name;if(!dirs.has(path)){if(!create)throw new DOMException(path,'NotFoundError');dirs.add(path);}return directory(path);},async getFileHandle(name,{create=false}={}){const path=prefix?prefix+'/'+name:name;if(!files.has(path)){if(!create)throw new DOMException(path,'NotFoundError');files.set(path,'');}return {kind:'file',name,async getFile(){return {text:async()=>files.get(path)};},async createWritable(){let text;return {async write(value){text=value;},async close(){if(path===fail){fail=null;throw Error('injected write failure');}files.set(path,text);},async abort(){}};}};},async *values(){const seen=new Set();for(const path of [...dirs,...files.keys()]){const rest=prefix?(path.startsWith(prefix+'/')?path.slice(prefix.length+1):''):path;if(!rest)continue;const name=rest.split('/')[0];if(seen.has(name))continue;seen.add(name);if(dirs.has((prefix?prefix+'/':'')+name))yield directory((prefix?prefix+'/':'')+name);}}};}return {root:directory(''),files,original};
   }
   const failed=memory('app/js/data.js');rejected=false;try{await api.applyProject(failed.root,records);}catch{rejected=true;}if(!rejected)throw Error('write failure accepted');for(const [path,text]of failed.original)if(failed.files.get(path)!==text)throw Error('failed rollback: '+path);
   const m=memory();window.__defaultsTest=m;window.showDirectoryPicker=async()=>m.root;
   return {cases:plan.cases.length,records:records.length};
  },{entries});assert.equal(outcome.cases,2);
  await p.locator('#apply-image-defaults').click();await p.waitForFunction(()=>document.querySelector('#image-defaults-status').textContent.includes('2개 이미지를 기본 이미지로 반영'));
  const saved=await p.evaluate(()=>{const m=window.__defaultsTest;return {cases:JSON.parse(m.files.get('alg/fto/lbt/cases.json')),svgs:JSON.parse(m.files.get('alg/fto/lbt/svgs.json')),data:m.files.get('app/js/data.js'),sw:m.files.get('app/sw.js'),backup:[...m.files.keys()].filter(path=>path.startsWith('output/'))};});
  assert(saved.svgs.svgs['27'].includes('edited'));assert(saved.sw.includes('v10'));assert(saved.data.includes('edited'));assert(saved.backup.some(file=>file.endsWith('manifest.json')));assert.equal(await p.evaluate(async()=>(await window.AlgNoteImageStore.list()).length),2);
  if(protocol==='file')await p.screenshot({path:path.join(root,'output/image-defaults-home.png'),fullPage:true});
  await p.goto(url('image-gen-fto.html'));await p.locator('.image-defaults-tools').waitFor();assert.equal(await p.locator('#export-image-defaults').count(),1);
  await p.evaluate(()=>localStorage.setItem('algNote.imageContext.defaults-test',JSON.stringify({dataset:'FTO:lbt',caseId:'27',name:'IS1-10',puzzle:'FTO',scramble:'R',algorithms:['U']})));
  await p.goto(url('image-gen-fto.html')+'?context=defaults-test');
  await p.evaluate(()=>{window.__pickerCalled=false;window.showDirectoryPicker=async()=>{window.__pickerCalled=true;throw new DOMException('cancel','AbortError');};});
  await p.locator('.bridge-image-actions button').filter({hasText:'기본 이미지로 반영'}).click();
  assert(await p.evaluate(()=>window.__pickerCalled));
  await p.setViewportSize({width:390,height:844});await p.goto(url('index.html'));assert(await p.locator('#export-image-defaults').isVisible());assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);await c.close();console.log('PASS',protocol,'lossless export, source-only image changes, validation, project folder writes, backup/rollback, bundle/cache, saved overrides retained, generator UI');
 }}finally{await b.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
