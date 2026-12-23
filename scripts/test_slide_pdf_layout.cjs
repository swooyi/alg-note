const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(pathToFileURL(path.join(root,'app/alg-slide.html')).href);
  const data={version:5,activeIndex:0,slides:[{name:'PDF layout',pages:[{
   cards:[{key:'oll:1',x:400,y:950},{key:'oll:2',x:400,y:1450}],
   sets:[{id:'tall',title:'TALL SET',color:'#edb4cf',keys:['oll:1','oll:2'],x:350,y:850,width:2500,height:800}],
   connections:[],showNotation:true,view:{x:500,y:800,zoom:34}
  }]}]};
  await page.evaluate(data=>localStorage.setItem('algNote.ollPllSlide',JSON.stringify(data)),data);await page.reload();
  await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'));});
  await page.locator('#toggle-card-library[aria-expanded="true"]').click();
  for(const width of [1440,390]) {
   await page.setViewportSize({width,height:width===390?844:1000});
   await page.locator('[data-control="zoom-fit"]').click();
   await page.screenshot({path:path.join(root,`output/pdf-layout-screen-${width}.png`),fullPage:true});
   await page.locator('#save-pdf').click();
   const screenPrintStyle=await page.locator('.print-board').getAttribute('style');
   await page.emulateMedia({media:'print'});
   await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
   assert.equal(await page.locator('.print-board').getAttribute('style'),screenPrintStyle,'printing hidden editor must retain measured scale');
   const metrics=await page.locator('.print-stage').evaluate(stage=>{
    const bounds=stage.getBoundingClientRect();
    return [...stage.querySelectorAll('.board-set,.placed-card')].map(el=>{
     const rect=el.getBoundingClientRect();return {left:rect.left-bounds.left,top:rect.top-bounds.top,right:rect.right-bounds.left,bottom:rect.bottom-bounds.top,width:bounds.width,height:bounds.height};
    });
   });
   for(const rect of metrics) assert(rect.left>=0&&rect.top>=0&&rect.right<=rect.width&&rect.bottom<=rect.height,JSON.stringify(rect));
   await page.screenshot({path:path.join(root,`output/pdf-layout-print-${width}.png`),fullPage:true});
   const pdf=await page.pdf({path:path.join(root,`output/pdf-layout-${width}.pdf`),preferCSSPageSize:true,printBackground:true});
   assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
   const text=execFileSync('pdftotext',['-layout',path.join(root,`output/pdf-layout-${width}.pdf`),'-'],{encoding:'utf8'});
   assert(text.includes('TALL SET (2)')&&text.includes('OLL 1')&&text.includes('OLL 2'),'PDF retains bottom card and SET title');
   const smaller=await page.pdf({path:path.join(root,`output/pdf-layout-${width}-75pct.pdf`),scale:.75,preferCSSPageSize:true,printBackground:true});
   assert.equal((smaller.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'75% print scale retains one page');
   await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));await page.emulateMedia({media:'screen'});
   await page.locator('[data-control="zoom-in"]').click();
   await page.locator('#save-pdf').click();
   const nextStyle=await page.locator('.print-board').getAttribute('style');
   assert.equal(nextStyle,screenPrintStyle,'editor zoom does not crop or resize PDF layout');
   await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  }
  console.log('PASS: SET/card bounds, hidden-editor measurement, desktop/mobile, PDF text, 75%/100% print scale, editor zoom');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
