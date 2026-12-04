const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../image-simulator-engine/src');
const context = vm.createContext({});
vm.runInContext(['fto-engine.js', 'fto-solid.js', 'outline-groups-fto.js']
  .map(file => fs.readFileSync(path.join(root, file), 'utf8').replace(/^export /gm, '')).join('\n') + `
const FACE_ORDER = Object.keys(FACE_NORMALS);
const simPieces = createFtoSolids(FACE_NORMALS, STICKERS);
const state = {template: null};
globalThis.geometry = ftoOutlineGeometry;
globalThis.edges = items => outlineBoundaryEdges(joinFtoImageCorners(items));
globalThis.simulatorWidth = (template, scale) => {state.template = template; return ftoSimulatorOutlineWidth(scale);};
`, context);
let adjacent = 0, separated = 0;
const reference = JSON.parse(fs.readFileSync(path.join(root, 'assets/fto-template.json'), 'utf8'));
const baseline = context.simulatorWidth(reference, 100);
assert(baseline > 20 && baseline < 22, 'FTO simulator must use the CIF image thickness instead of the former 4.5px baseline at scale 100');
assert.equal(context.simulatorWidth(reference, 200), baseline * 2, 'Thickness follows canvas scale and camera zoom');
for (const name of ['fto-template.json', 'fto-eif-template.json']) {
  const template = JSON.parse(fs.readFileSync(path.join(root, 'assets', name), 'utf8'));
  const geometry = context.geometry(template);
  const ids = [...geometry.keys()];
  const item = id => ({...geometry.get(id), outline: {group: 'test', color: '#ff4f8b', width: 100}});
  const key = p => p.join(',');
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
    const first = item(ids[a]), second = item(ids[b]);
    const common = first.keys.filter(p => second.keys.some(q => key(p) === key(q)));
    if (common.length !== 2) continue;
    const face = id => id.replace(/\d+$/, '');
    if (face(ids[a]) === face(ids[b])) {
      assert.equal(context.edges([first, second]).length, 4, name + ': adjacent ' + ids[a] + '/' + ids[b]);
      adjacent++;
    } else {
      const gaps = common.map(p => {
        const x = first.points[first.keys.findIndex(q => key(p) === key(q))];
        const y = second.points[second.keys.findIndex(q => key(p) === key(q))];
        return Math.hypot(x[0]-y[0], x[1]-y[1]);
      });
      const side = Math.hypot(first.points[0][0]-first.points[1][0], first.points[0][1]-first.points[1][1]);
      if (Math.min(...gaps) > side * .5) {
        assert.equal(context.edges([first, second]).length, 6, name + ': separated projections ' + ids[a] + '/' + ids[b]);
        separated++;
      }
    }
  }
  for (const face of new Set(ids.map(id => id.replace(/\d+$/, '')))) {
    const faceIds = ids.filter(id => id.replace(/\d+$/, '') === face);
    if (faceIds.length) assert.equal(context.edges(faceIds.map(item)).length, 9, name + ': full ' + face + ' face contour');
  }
}
assert(adjacent > 0 && separated > 0);
console.log(`PASS: ${adjacent} adjacent pairs, ${separated} separated projections and all CIF/EIF face contours`);
