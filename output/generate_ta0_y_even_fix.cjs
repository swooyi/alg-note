const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const sourceCases = JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8'));
const sample = sourceCases.cases.find(item => item.group === 'j-even').imageState.settings;
const groups = JSON.parse(fs.readFileSync('alg/fto/1l3t/groups.json','utf8')).groups;
const original = JSON.parse(fs.readFileSync('alg/fto/1l3t/cases.json','utf8'));
const targets = original.cases.filter(item => item.name === 'Ta0' || item.group === 'y-even').map(item => structuredClone(item));
assert.equal(targets.length,4);
for (const item of targets) {
 const moves=item.scramble.trim().split(/\s+/);
 if(item.name==='Ta0'){assert.equal(moves.at(-1),"U'");moves[moves.length-1]='U';}
 else if(moves.at(-1)==='U')moves.pop();
 else if(moves.at(-1)==="U'")moves[moves.length-1]='U';
 else moves.push("U'");
 item.scramble=moves.join(' ');
}
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server = http.createServer((req,res) => {
  let filename = path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(fs.existsSync(filename) && fs.statSync(filename).isDirectory()) filename = path.join(filename,'index.html');
  fs.readFile(filename,(error,data)=>{res.writeHead(error?404:200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream'});res.end(error?'':data);});
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/image-simulator-engine/image-gen-fto.html`);
    await page.waitForSelector('#eif-preview svg');
    const images={};
    for(const item of targets){
      const settings=structuredClone(item.imageState.settings);
      settings.image.notation=item.scramble;
      settings.image.mode='setup';
      settings.controls['save-filename']=`[${groups.find(group => group.id === item.group)?.name || item.group}] ${item.name}`;
      settings.viewModes.single='eif';
      settings.tab='single';
      settings.simulator.index=0;
      const result=await page.evaluate(settings=>{
        window.AlgNoteImageEngine.restore(settings);
        const error=document.getElementById('notation-error');
        if(!error.hidden) throw new Error(error.textContent);
        const svg=document.querySelector('#eif-preview svg').cloneNode(true);
        svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
        return {svg:new XMLSerializer().serializeToString(svg),view:'eif',settings:window.AlgNoteImageEngine.capture()};
      },settings);
      assert.deepEqual(result.settings.image.baseColors,sample.image.baseColors);
      assert.deepEqual(result.settings.image.viewpointTokens.eif,sample.image.viewpointTokens.eif);
      assert.equal(result.settings.image.notation,item.scramble);
      assert.ok(result.svg.includes('<svg'));
      images[item.id]=result;
      console.log(`${item.id} ${item.name}: EIF generated`);
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync('output/ta0-y-even-fix-image-states.json',JSON.stringify(images,null,2)+'\n');
    fs.writeFileSync('output/ta0-y-even-fix-cases-before.json',JSON.stringify(original,null,2)+'\n');
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
