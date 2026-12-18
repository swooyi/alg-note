// Groups follow sticker sources; their shared edges are omitted at the current pose.
const ftoOutlineSelection = new Set();
let ftoOutlineSelecting = false;
let ftoOutlineToolbar;
function syncFtoOutlineSelection() {
  if (!ftoOutlineToolbar) return;
  ftoOutlineToolbar.querySelector('[data-select]').setAttribute('aria-pressed', String(ftoOutlineSelecting));
  ftoOutlineToolbar.querySelector('[data-count]').textContent = `선택 ${ftoOutlineSelection.size}개`;
  ftoOutlineToolbar.querySelector('[data-group]').disabled = ftoOutlineSelection.size < 2;
  ftoOutlineToolbar.querySelector('[data-ungroup]').disabled = !ftoOutlineSelection.size;
}
function selectFtoOutline(source) {
  if (!ftoOutlineSelecting) return false;
  if (ftoOutlineSelection.has(source)) ftoOutlineSelection.delete(source);
  else ftoOutlineSelection.add(source);
  syncFtoOutlineSelection();
  update();
  return true;
}
function initFtoOutlineGroups() {
  if (document.body.classList.contains('case-player')) return;
  ftoOutlineToolbar = document.createElement('div');
  ftoOutlineToolbar.className = 'outline-group-toolbar';
  ftoOutlineToolbar.setAttribute('role', 'group');
  ftoOutlineToolbar.setAttribute('aria-label', '스티커 테두리 묶기');
  ftoOutlineToolbar.innerHTML = '<button type="button" data-select aria-pressed="false">스티커 선택</button><span data-count></span><button type="button" data-group>묶기</button><button type="button" data-ungroup>묶기 해제</button><button type="button" data-cancel>선택 취소</button>';
  document.querySelector('.custom-palette-row').after(ftoOutlineToolbar);
  ftoOutlineToolbar.querySelector('[data-select]').onclick = () => {
    ftoOutlineSelecting = !ftoOutlineSelecting;
    syncFtoOutlineSelection();
    update();
  };
  const finish = () => {
    ftoOutlineSelection.clear();
    ftoOutlineSelecting = false;
    syncFtoOutlineSelection();
  };
  ftoOutlineToolbar.querySelector('[data-cancel]').onclick = () => { finish(); update(); };
  ftoOutlineToolbar.querySelector('[data-group]').onclick = () => {
    const first = [...ftoOutlineSelection].map(id => state.outlines[id]).find(Boolean);
    const color = customBrush?.outline || outlineColor(first) || '#ff4f8b';
    const width = customBrush?.outline ? outlineWidth(customBrush.outlineWidth) : outlineScale(first) * 100;
    const group = 'fto-' + crypto.randomUUID();
    for (const id of ftoOutlineSelection) state.outlines[id] = { color, width, group };
    els.showStickerText.checked = true;
    finish();
    updateAndRecord();
  };
  ftoOutlineToolbar.querySelector('[data-ungroup]').onclick = () => {
    for (const id of ftoOutlineSelection) {
      const outline = state.outlines[id];
      if (outline?.group) state.outlines[id] = { color: outline.color, width: outline.width };
    }
    finish();
    updateAndRecord();
  };
  syncFtoOutlineSelection();
}
function outlineBoundaryEdges(items) {
  const edges = new Map();
  const key = point => point.map(value => Math.round(value * 100000)).join(',');
  items.forEach((item, index) => {
    if (!item.outline?.group) return;
    item.keys.forEach((a, i) => {
      const j = (i + 1) % item.keys.length, b = item.keys[j];
      const ends = [key(a), key(b)].sort();
      if (ends[0] === ends[1]) return;
      const name = item.outline.group + '/' + ends.join('/');
      const edge = edges.get(name);
      if (edge) edge.count++;
      else edges.set(name, { index, a: item.points[i], b: item.points[j], outline: item.outline, count: 1 });
    });
  });
  return [...edges.values()].filter(edge => edge.count === 1);
}
const ftoOutlineGeometryCache = new WeakMap();
function ftoStickerTriangle(sticker) {
  const lines = [];
  let point, start;
  const addLine = next => {
    if (point && Math.hypot(next[0]-point[0], next[1]-point[1]) > 1e-6) lines.push([point,next]);
    point = next;
  };
  for (const [,command,argumentsText] of sticker.path.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const values = (argumentsText.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) || []).map(Number);
    if (command === 'M') point = start = values;
    else if (command === 'C') point = values.slice(-2);
    else if (command === 'L') addLine(values);
    else addLine(start);
  }
  lines.sort((a,b) => Math.hypot(...b[1].map((v,i)=>v-b[0][i]))-Math.hypot(...a[1].map((v,i)=>v-a[0][i])));
  const intersect = ([a,b],[c,d]) => {
    const u=b.map((v,i)=>v-a[i]),v=d.map((value,i)=>value-c[i]);
    const t=((c[0]-a[0])*v[1]-(c[1]-a[1])*v[0])/(u[0]*v[1]-u[1]*v[0]);
    return a.map((value,i)=>value+u[i]*t);
  };
  return [intersect(lines[0],lines[1]),intersect(lines[1],lines[2]),intersect(lines[2],lines[0])]
    .map(p => p.map((value,axis) => {
      const center=sticker.center[axis === 0 ? 'x' : 'y'];
      return center+(value-center)*1.035;
    }));
}
function ftoOutlineGeometry(template) {
  if (ftoOutlineGeometryCache.has(template)) return ftoOutlineGeometryCache.get(template);
  const geometry = new Map();
  for (const face of FACE_ORDER) {
    const stickers = template.stickers.filter(sticker => sticker.face === face);
    if (stickers.length < 3) continue;
    const samples = stickers.map(sticker => {
      const points = ftoStickerTriangle(sticker);
      return { sticker, points, center: [0,1].map(axis => points.reduce((sum,p)=>sum+p[axis]/3,0)), position: STICKERS.find(item => item.id === sticker.id).position };
    });
    // The face lies in a plane with nonzero Z normal, so X/Y form a basis.
    const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    let triangle, area = 0;
    for (let a=0; a<samples.length; a++) for (let b=a+1; b<samples.length; b++) for (let c=b+1; c<samples.length; c++) {
      const candidate = cross(samples[a].position,samples[b].position,samples[c].position);
      if (Math.abs(candidate)>Math.abs(area)) { triangle=[samples[a],samples[b],samples[c]]; area=candidate; }
    }
    const [a,b,c] = triangle;
    const project = point => {
      const weights = [cross(point,b.position,c.position)/area,cross(a.position,point,c.position)/area,cross(a.position,b.position,point)/area];
      return [0,1].map(axis => triangle.reduce((sum,sample,i) => sum+sample.center[axis]*weights[i],0));
    };
    for (const surface of simPieces.flatMap(piece => piece.faces).filter(surface => surface.sticker && surface.face === face)) {
      const actual = samples.find(sample => sample.sticker.id === surface.sticker).points;
      const projected = surface.points.map(project);
      const permutations = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
      const error = order => order.reduce((sum,index,i)=>sum+Math.hypot(projected[i][0]-actual[index][0],projected[i][1]-actual[index][1]),0);
      permutations.sort((a,b)=>error(a)-error(b));
      geometry.set(surface.sticker, { keys: surface.points, points: permutations[0].map(index=>actual[index]) });
    }
  }
  ftoOutlineGeometryCache.set(template, geometry);
  return geometry;
}
function ftoSimulatorOutlineWidth(scale) {
  // Match the CIF image's stroke-to-sticker ratio before camera zoom/projection.
  const reference = ftoOutlineGeometry(state.template).get('U0');
  const area = ([a,b,c]) => Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
  return state.template.stroke.width * 2 * scale * Math.sqrt(area(reference.keys) / area(reference.points));
}
function joinFtoImageCorners(items) {
  const vertices = new Map();
  let index = 0;
  const joined = items.map(item => {
    const corners = item.points.map((point,i) => {
      const before=item.points[(i+2)%3],after=item.points[(i+1)%3];
      const tolerance=Math.min(Math.hypot(point[0]-before[0],point[1]-before[1]),Math.hypot(point[0]-after[0],point[1]-after[1]))*.15;
      const key=item.outline.group+'/'+item.keys[i].join(',');
      if (!vertices.has(key)) vertices.set(key,[]);
      const clusters=vertices.get(key);
      let cluster=clusters.find(c=>Math.hypot(c.point[0]-point[0],c.point[1]-point[1])<=Math.min(tolerance,c.tolerance));
      if (!cluster) { cluster={index:index++,point:[...point],count:0,tolerance}; clusters.push(cluster); }
      cluster.point=point.map((value,axis)=>(cluster.point[axis]*cluster.count+value)/(cluster.count+1));
      cluster.count++;
      return cluster;
    });
    return {...item,corners};
  });
  return joined.map(item=>({...item, keys:item.corners.map(c=>[c.index]), points:item.corners.map(c=>c.point)}));
}
function appendFtoGroupOutlines(svg, stickers, template, sources) {
  if (!els.showStickerText.checked) return;
  const grouped = stickers.filter(sticker => state.outlines[sources[sticker.id]]?.group);
  if (!grouped.length) return;
  const items = grouped[0].points
    ? grouped.map(({id, points}) => ({ points, keys: points, outline: state.outlines[sources[id]] }))
    : joinFtoImageCorners(grouped.map(sticker => ({ ...ftoOutlineGeometry(template).get(sticker.id), outline: state.outlines[sources[sticker.id]] })));
  const groups = new Map();
  for (const edge of outlineBoundaryEdges(items)) {
    const group = edge.outline.group;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(edge);
  }
  for (const [group, edges] of groups) {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const attributes = { d: edges.map(edge => `M ${edge.a.join(' ')} L ${edge.b.join(' ')}`).join(' '), fill:'none', stroke:edges[0].outline.color, 'stroke-width':template.stroke.width*2*outlineScale(edges[0].outline), 'stroke-linecap':'round', 'stroke-linejoin':'round', 'pointer-events':'none', 'data-outline-group':group, 'data-edge-count':edges.length };
    for (const [name,value] of Object.entries(attributes)) path.setAttribute(name,value);
    svg.append(path);
  }
}
