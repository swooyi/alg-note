const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
(async()=>{const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('image-simulator-engine/src/marking-surface.js','utf8')+'\nthis.tracker=createMarkingFrameTracker;',ctx);
const cube=await import('../image-simulator-engine/src/cube-engine.js'),model=await import('../image-simulator-engine/src/cube-simulator-model.js'),fto=await import('../image-simulator-engine/src/fto-engine.js'),solid=await import('../image-simulator-engine/src/fto-solid.js');
function near(a,b){a.forEach((v,i)=>Array.isArray(v)?near(v,b[i]):assert(Math.abs(v-b[i])<1e-8,`${a} != ${b}`));}
for(const kind of ['cube','fto']) {
const stickers=kind==='cube'?cube.cubeGeometry(3):fto.STICKERS;
const basis=s=>{if(kind==='cube')return cube.FRAMES[s.id[0]].slice(1);const n=s.normal.map(v=>v/Math.sqrt(3)),r=[n[1],-n[0],0].map(v=>v/Math.sqrt(2/3));return [r,[r[1]*n[2]-r[2]*n[1],r[2]*n[0]-r[0]*n[2],r[0]*n[1]-r[1]*n[0]]];};
const rotate=kind==='cube'?model.rotateCubePoint:solid.rotateFtoPoint;
const tracker=ctx.tracker(stickers,basis,rotate);
const tokens=kind==='cube'?cube.parseNotation("U U' U U U U"):fto.parseNotation("U U' U U U");
const op=t=>({apply:values=>kind==='cube'?cube.applyTokens(values,[t]):fto.applyTokens(values,[t]),axis:kind==='cube'?model.cubeTurnAxis(t.move):fto.FACE_NORMALS[t.move],angle:kind==='cube'?model.cubeTurnAngle(t):(t.suffix==="'"?1:-1)*2*Math.PI/3,moves:p=>kind==='cube'?model.cubeLayerMoves(p,t.move):solid.ftoPieceMoves(p,t.move,fto.FACE_NORMALS)});
const initial=tracker('0',[]),once=tracker('1',[op(tokens[0])]);assert(Object.keys(initial).some(id=>JSON.stringify(initial[id])!==JSON.stringify(once[id])));
for(const sticker of stickers)for(const axis of once[sticker.id])assert(Math.abs(axis.reduce((sum,v,i)=>sum+v*sticker.normal[i],0))<1e-8,'axes must remain tangent to destination face');
const undo=tracker('2',tokens.slice(0,2).map(op));for(const s of stickers)near(undo[s.id],initial[s.id]);
const cycle=tracker('cycle',tokens.slice(2).map(op));for(const s of stickers)near(cycle[s.id],initial[s.id]);
if(kind==='cube'){const center=stickers.find(s=>s.id[0]==='U'&&s.position[0]===0&&s.position[2]===0);assert.notDeepEqual(once[center.id],initial[center.id]);}
console.log('PASS',kind,'orientation tracking, inverse, full cycle, fixed center');
}
})().catch(e=>{console.error(e);process.exitCode=1});
