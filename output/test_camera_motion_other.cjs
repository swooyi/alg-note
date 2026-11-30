const fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require('C:/Users/seung/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});try{
for(const width of [1280,390]){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(require('path').resolve('image-simulator-engine/image-gen-3x3.html')).href);
 await page.locator('#cube-size').selectOption('4');await page.locator('#cube-tab-simulator').click();
 const capture=()=>page.evaluate(()=>window.AlgNoteImageEngine.capture());
 const before=await capture();await page.locator('#cube-sim-viewpoints button').nth(2).click();await page.waitForTimeout(100);const mid=await capture();await page.waitForTimeout(280);const after=await capture();assert.notDeepEqual(mid.simulator.basis,after.simulator.basis);assert.deepEqual(before.image,after.image);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#cube-sim-camera').click();await page.waitForTimeout(50);assert.deepEqual((await capture()).simulator.basis,before.simulator.basis);
 await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('#cube-sim-viewpoints button').first().click();await page.waitForTimeout(80);await page.locator('#cube-sim-canvas').dispatchEvent('pointerdown',{pointerId:1,clientX:100,clientY:100});const stopped=await capture();await page.waitForTimeout(380);assert.deepEqual((await capture()).simulator,stopped.simulator);
 await page.screenshot({path:`output/camera-motion-4x4-${width}.png`,fullPage:true});
 await page.goto(pathToFileURL(require('path').resolve('image-simulator-engine/image-gen-square1.html')).href);await page.locator('#tab-simulator').click();
 const original=await capture(), data=structuredClone(original);data.camera.yaw+=1;data.camera.pitch+=.4;
 await page.evaluate(data=>window.AlgNoteImageEngine.restore(data),data);await page.locator('#sim-camera-reset').click();await page.waitForTimeout(100);const sqMid=await capture();await page.waitForTimeout(280);const sqEnd=await capture();assert.notDeepEqual(sqMid.camera,sqEnd.camera);assert.deepEqual(sqEnd.camera,original.camera);assert.equal(sqEnd.simIndex,original.simIndex);
 await page.screenshot({path:`output/camera-motion-square1-${width}.png`,fullPage:true});assert.deepEqual(errors,[]);console.log('PASS',width,'4x4 state, reduced motion, drag cancellation; Square-1 reset');await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
