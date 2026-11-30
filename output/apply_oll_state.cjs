const fs=require('fs'),assert=require('assert/strict');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
const p='alg/3x3/oll/cases.json',v='alg/3x3/oll/svgs.json';
const cases=JSON.parse(fs.readFileSync(p)), svgs=JSON.parse(fs.readFileSync(v));
fs.writeFileSync('output/oll-before-state-update.json',JSON.stringify(cases,null,2));
const base=Object.fromEntries(['U','R','F','D','L','B'].flatMap((f)=>Array.from({length:9},(_,i)=>[f+i,f==='U'?'#fff100':f==='D'?'#ffffff':i<3?'#424242':({R:'#ef8b2c',F:'#38a05a',L:'#d93636',B:'#3971c9'})[f]])));
const settings={schemaVersion:1,application:'nxnxn-image-generator',puzzle:'NxNxN',description:'image: 현재 크기의 스티커 색과 공식, 팔레트 및 3D/LL 시점. simulator: 진행 단계와 3D 관찰 방향. 재생은 정지 상태로 복원됩니다.',image:{size:3,base,notation:'',mode:'setup',orientations:{'3d':[],ll:[]},labels:false,markingMode:false,showMarkings:true,stickerNames:{},faceSymbols:false,faceSymbolSize:100,showBackFaces:true,backFaceDistance:100,singleView:'ll',batchView:'ll',colorOrigin:null,palette:{U:'#ffffff',R:'#ff0d00',F:'#67e000',D:'#fff100',L:'#ff981c',B:'#1265ff',Blank:'#424242'}},selectedPaletteName:'Blank',controls:{'save-filename':'nxnxn','batch-json':'','batch-format':'png','cube-sim-speed':'600','cube-sim-paint':true},tab:'single',simulator:{index:0,yaw:-Math.PI/4,pitch:Math.PI/6,zoom:1,basis:[[1,0,0],[0,1,0],[0,0,1]]}};
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try {
const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file:///'+process.cwd().replaceAll('\\','/')+'/image-simulator-engine/image-gen-3x3.html');
await page.waitForFunction(()=>!!window.AlgNoteImageEngine);
for(const c of cases.cases){
const s=structuredClone(settings);s.image.notation=c.scramble;
await page.evaluate(s=>window.AlgNoteImageEngine.restore(s),s);
const svg=await page.locator('#cube-ll-preview svg').evaluate(el=>new XMLSerializer().serializeToString(el));
assert.ok(svg.includes('#424242'));assert.ok(!svg.includes('#585858'));
c.imageState={view:'ll',settings:s};svgs.svgs[c.svgId||c.id]=svg;
}
assert.deepEqual(errors,[]);
fs.writeFileSync(p,JSON.stringify(cases,null,2)+'\n');fs.writeFileSync(v,JSON.stringify(svgs,null,2)+'\n');
console.log('Updated '+cases.cases.length+' OLL settings and LL SVGs');
} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
