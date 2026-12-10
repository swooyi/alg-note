const cubeCameraMotion = createCameraMotion();
function cubeResetCamera(target) {
  cubeCameraMotion.cancel();
  cubeCameraMotion.enqueue(() => {
    const basisAt = cameraBasisTween(cubeBasis, target.basis);
    const yaw = cubeYaw, pitch = cubePitch, zoom = cubeZoom;
    return t => {
      cubeBasis = basisAt(t);
      cubeYaw = yaw + (target.yaw-yaw)*t; cubePitch = pitch + (target.pitch-pitch)*t; cubeZoom = zoom + (target.zoom-zoom)*t;
      cubeDraw();
    };
  });
}
const cubeCanvas = $('cube-sim-canvas'), cubeContext = cubeCanvas.getContext('2d');
let cubeCaseSources = null, cubePlayerDraw = null;
let cubeSteps = [], cubeIndex = 0, cubeSignature = '', cubeAnimation = null, cubePlaying = false;
let cubeSources = identityState(), cubeYaw = -Math.PI / 4, cubePitch = Math.PI / 6, cubeZoom = 1, cubePointer = null;
let cubeHits = [];
let cubeBasis = [[1,0,0], [0,1,0], [0,0,1]];
let cubeCaseMarkingTokens = [];
const cubeMarkOrientation = mountMarkingOrientation(() => cubeDraw());
let cubeMarkTracker, cubeMarkSize;
function cubeMarkingFrames() {
  if (cubeMarkSize !== state.size) {
    cubeMarkSize = state.size;
    cubeMarkTracker = createMarkingFrameTracker(cubeGeometry(state.size), sticker => FRAMES[sticker.id[0]].slice(1), rotateCubePoint);
  }
  const tokens = [...(cubeCaseSources ? cubeCaseMarkingTokens : state.mode === 'alg' ? invertTokens(cubeSteps) : []), ...cubeSteps.slice(0, cubeIndex)];
  return cubeMarkTracker(JSON.stringify(tokens), tokens.map(token => ({
    apply: values => applyTokens(values, [token], state.size),
    axis: token.move === '.' ? [0,0,1] : cubeTurnAxis(token.move), angle: cubeTurnAngle(token),
    moves: position => cubeLayerMoves(position, token.move, state.size),
  })));
}
function cubeStateAt(index) {
  return applyTokens(cubeCaseSources || (state.mode === 'alg' ? applyTokens(identityState(state.size), invertTokens(cubeSteps), state.size) : identityState(state.size)), cubeSteps.slice(0,index), state.size);
}
function cubeSimulatorRefresh() {
  const signature = JSON.stringify([state.size, state.notation, state.mode, valid]);
  if (signature !== cubeSignature) {
    cubeSignature = signature; cubePlaying = false; cubeAnimation = null;
    cubeSteps = valid ? parseNotation(state.notation, state.size) : [];
    cubeIndex = state.mode === 'alg' ? 0 : cubeSteps.length;
  }
  cubeSources = cubeStateAt(cubeIndex);
  $('cube-sim-title').textContent = `${state.size}×${state.size}×${state.size} 시뮬레이터`;
  cubeDraw();
}
function cubeCamera(p) {
  const oriented = p.map((_,i) => p.reduce((sum,v,j) => sum + v*cubeBasis[j][i],0));
  return rotateCubePoint(rotateCubePoint(oriented,[0,1,0],cubeYaw),[1,0,0],cubePitch);
}
function cubeDraw() {
  cubeMarkOrientation.disabled = state.showMarkings === false;
  const width = cubeCanvas.clientWidth, height = cubeCanvas.clientHeight, ratio = window.devicePixelRatio || 1;
  if (cubeCanvas.width !== Math.round(width*ratio) || cubeCanvas.height !== Math.round(height*ratio)) {
    cubeCanvas.width = Math.round(width*ratio); cubeCanvas.height = Math.round(height*ratio);
  }
  cubeContext.setTransform(ratio,0,0,ratio,0,0); cubeContext.clearRect(0,0,width,height);
  const showBack = state.showBackFaces;
  const backDistance = (state.backFaceDistance ?? 100) / 100;
  const rearOffset = state.size * (1 + backDistance) * 0.175;
  const scale = Math.min(width,height)/(state.size*1.94 + (showBack ? rearOffset * 2 : 0))*cubeZoom, polygons = [];
  const markingFrames = cubeMarkOrientation.value === 'surface' ? cubeMarkingFrames() : null;
  const project = (p, normal, rear) => [width/2 + (p[0] + (rear ? normal[0]*rearOffset : 0))*scale, height/2 - (p[1] + (rear ? normal[1]*rearOffset : 0))*scale];
  for (const piece of createCubePieces(state.size)) {
    const moving = cubeAnimation && cubeLayerMoves(piece.center,cubeAnimation.token.move,state.size);
    const transform = p => cubeCamera(moving ? rotateCubePoint(p,cubeAnimation.axis,cubeAnimation.angle) : p);
    for (const face of piece.faces) {
      const normal = transform(face.normal);
      const rear = normal[2] < -1e-7;
      if (normal[2] <= 1e-7 && !(showBack && rear && face.sticker)) continue;
      const points = face.points.map(transform);
      polygons.push({ face, rear, transform, depth: points.reduce((sum,p) => sum+p[2],0)/4, points: points.map(p => project(p, normal, rear)) });
    }
  }
  polygons.sort((a, b) => Number(b.rear) - Number(a.rear) || a.depth - b.depth);
  cubeHits = [];
  // Rear stickers and badges are covered by the front geometry.
  for (const rearPass of [true, false]) {
    for (const {face,points,transform} of polygons.filter(polygon => polygon.rear === rearPass)) {
      const path = new Path2D(roundedPath(points,Math.min(3,scale*.08)));
      cubeHits.push({path, source: face.sticker && cubeSources[face.sticker]});
      cubeContext.fillStyle = face.sticker ? state.base[cubeSources[face.sticker]] : '#20242b';
      const outline = state.showMarkings && state.outlines[cubeSources[face.sticker]];
      cubeContext.fill(path);
      cubeContext.strokeStyle = outlineColor(outline) || '#20242b';
      cubeContext.lineWidth = outline ? scale*.09 * outlineScale(outline) : Math.min(2,scale*.06);
      cubeContext.stroke(path);
      const marking = state.showMarkings !== false && (state.stickerNames || {})[cubeSources[face.sticker]];
      if ((state.labels || marking) && face.sticker) {
        const center = points.reduce((sum,p) => [sum[0]+p[0]/4,sum[1]+p[1]/4],[0,0]);
        if (marking && markingFrames?.[face.sticker]) {
          drawSurfaceMarking(cubeContext, path, center, markingFrames[face.sticker].map(transform), marking,
            scale * .24 * markingSize(state.markSizes?.[cubeSources[face.sticker]]) * markingSize(state.markScale) / 10000, scale * .8);
        }
        cubeContext.textAlign = 'center'; cubeContext.textBaseline = 'middle';
        for (const [label, offset, factor = 1] of [[state.labels && face.sticker, marking ? -6 : 0], [marking, state.labels ? 6 : 0, markingSize(state.markSizes?.[cubeSources[face.sticker]]) * markingSize(state.markScale) / 10000]]) {
          if (!label) continue;
          if (label === marking && markingFrames?.[face.sticker]) continue;
          cubeContext.font = `bold ${(state.labels && marking ? 10 : 12) * factor}px Arial, "Segoe UI Emoji", sans-serif`;
          cubeContext.lineWidth = 3; cubeContext.strokeStyle = '#fff'; cubeContext.strokeText(label,center[0],center[1]+offset,scale*.8);
          cubeContext.fillStyle = '#111'; cubeContext.fillText(label,center[0],center[1]+offset,scale*.8);
        }
      }
    }
    drawFaceSymbols(rearPass);
  }
  function drawFaceSymbols(rearPass) {
    if (!state.faceSymbols) return;
    const symbolScale = $('sim-face-symbol-size').valueAsNumber / 100;
    const half = (state.size - 1) / 2 + .48;
    for (const [face, [normal]] of Object.entries(FRAMES)) {
      const cameraNormal = cubeCamera(normal), rear = cameraNormal[2] < -1e-7;
      if (rear !== rearPass || (cameraNormal[2] <= 1e-7 && !(showBack && rear))) continue;
      const point = cubeCamera(normal.map(value => value * half));
      const [x, y] = project(point, cameraNormal, rear);
      const badgeSize = 26 * symbolScale;
      cubeContext.fillStyle = rear ? '#e5edf4' : ('#172936'); cubeContext.strokeStyle = rear ? '#61778c' : '#f4fbff'; cubeContext.lineWidth = 2 * symbolScale;
      cubeContext.setLineDash(rear ? [3 * symbolScale, 2 * symbolScale] : []);
      cubeContext.beginPath(); cubeContext.roundRect(x-badgeSize/2, y-badgeSize/2, badgeSize, badgeSize, 6 * symbolScale); cubeContext.fill(); cubeContext.stroke();
      cubeContext.setLineDash([]);
      cubeContext.fillStyle = rear ? '#43596e' : '#fff'; cubeContext.font = `bold ${15 * symbolScale}px sans-serif`; cubeContext.textAlign = 'center'; cubeContext.textBaseline = 'middle';
      cubeContext.fillText(face, x, y);
    }
  }
  $('cube-sim-progress').textContent = `${cubeIndex} / ${cubeSteps.length} 단계${cubeAnimation ? cubeAnimation.token.move === '.' ? ' · 대기 중' : ' · 회전 중' : ''}`;
  cubePlayerDraw?.();
  const playButton = $('cube-sim-play');
  playButton.setAttribute('data-playing', String(cubePlaying));
  playButton.setAttribute('aria-label', cubePlaying ? '일시정지' : '자동 재생');
  playButton.title = cubePlaying ? '일시정지' : '자동 재생';
  for (const name of ['start','prev','next','end']) $('cube-sim-'+name).disabled = !valid || !!cubeAnimation;
  $('cube-sim-prev').disabled ||= cubeIndex === 0;
  $('cube-sim-next').disabled ||= cubeIndex === cubeSteps.length;
  $('cube-sim-play').disabled = !valid || !cubeSteps.length;
}
function cubeDuration() {
  const value = Number($('cube-sim-speed').value);
  return Number.isFinite(value) ? Math.max(50,Math.min(1000,value || 600)) : 600;
}
function cubeTurn(token, finish) {
  if (cubeAnimation || !valid) return;
  const animation = { token, axis: token.move === '.' ? [0,0,1] : cubeTurnAxis(token.move), angle: 0 };
  cubeAnimation = animation;
  const start = performance.now(), duration = !cubePlaying ? 600 : cubeDuration();
  const tick = now => {
    if (cubeAnimation !== animation) return;
    const t = Math.min(1,(now-start)/duration);
    animation.angle = cubeTurnAngle(token)*t*t*(3-2*t); cubeDraw();
    if (t < 1) requestAnimationFrame(tick);
    else {
      cubeSources = applyTokens(cubeSources,[token],state.size); cubeAnimation = null; finish(); cubeDraw();
      if (cubePlaying) cubeNext();
    }
  };
  requestAnimationFrame(tick);
}
function cubeNext() {
  if (cubeIndex >= cubeSteps.length) { cubePlaying = false; cubeDraw(); return; }
  cubeTurn(cubeSteps[cubeIndex], () => cubeIndex++);
}
function cubeSeek(index) {
  cubeAnimation = null; cubePlaying = false; cubeIndex = index; cubeSources = cubeStateAt(index); cubeDraw();
}
$('cube-sim-start').onclick = () => cubeSeek(0);
$('cube-sim-end').onclick = () => cubeSeek(cubeSteps.length);
$('cube-sim-next').onclick = () => { cubePlaying = false; cubeNext(); };
$('cube-sim-prev').onclick = () => {
  cubePlaying = false;
  if (cubeIndex) cubeTurn(invertTokens([cubeSteps[cubeIndex-1]])[0], () => cubeIndex--);
};
$('cube-sim-play').onclick = () => {
  if (cubePlaying) { cubePlaying = false; cubeDraw(); return; }
  if (cubeIndex === cubeSteps.length && !cubeAnimation) cubeSeek(0);
  cubePlaying = true; if (!cubeAnimation) cubeNext(); cubeDraw();
};
let cubeSpeedMenu;
if (!document.body.classList.contains('case-player')) {
  const stage = document.createElement('div');
  cubeCanvas.before(stage); stage.append(cubeCanvas);
  cubeSpeedMenu = mountSimulatorSpeed(stage, $('cube-sim-speed'));
}
$('cube-sim-camera').onclick = () => {
  cubeResetCamera({yaw:-Math.PI/4, pitch:Math.PI/6, zoom:1, basis:[[1,0,0],[0,1,0],[0,0,1]]});
};
for (const token of parseNotation("x x' x2 y y' y2 z z' z2")) {
  const control = document.createElement('button'); control.type = 'button';
  control.textContent = token.move + (token.turns === 3 ? "'" : token.turns === 2 ? '2' : '');
  control.onclick = () => cubeCameraMotion.enqueue(() => {
    const from = cubeBasis.map(row => [...row]);
    return t => { cubeBasis = from.map(p => rotateCubePoint(p,cubeTurnAxis(token.move),cubeTurnAngle(token)*t)); cubeDraw(); };
  });
  $('cube-sim-viewpoints').append(control);
}
cubeCanvas.onpointerdown = event => {
  cubeCameraMotion.cancel();
  cubePointer = {x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false};
  cubeCanvas.setPointerCapture(event.pointerId);
};
cubeCanvas.onpointermove = event => {
  if (!cubePointer) return;
  if (Math.hypot(event.clientX-cubePointer.startX, event.clientY-cubePointer.startY) > 4) cubePointer.moved = true;
  if (cubePointer.moved) {
    cubeCanvas.classList.add('dragging');
    cubeYaw += (event.clientX-cubePointer.x)*0.008; cubePitch += (event.clientY-cubePointer.y)*0.008;
    cubeDraw();
  }
  cubePointer.x = event.clientX; cubePointer.y = event.clientY;
};
cubeCanvas.onpointerup = event => {
  if (cubePointer && !cubePointer.moved && $('cube-sim-paint').checked && !cubeAnimation && !cubePlaying && valid) {
    const rect = cubeCanvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    const hit = [...cubeHits].reverse().find(item => cubeContext.isPointInPath(item.path, (event.clientX-rect.left)*ratio, (event.clientY-rect.top)*ratio));
    if (hit?.source && customBrush) {
      change(() => {
        if (customBrush.color !== null) {
          state.base[hit.source] = customBrush.color;
          state.colorOrigin = null;
        }
        stampMark(state.stickerNames, state.markSizes, state.outlines, hit.source, customBrush);
      });
    } else if (hit?.source) change(() => { state.base[hit.source] = selectedColor; state.colorOrigin = null; });
  }
  cubePointer = null;
  cubeCanvas.classList.remove('dragging');
};
cubeCanvas.onpointercancel = cubeCanvas.onlostpointercapture = () => {
  cubePointer = null;
  cubeCanvas.classList.remove('dragging');
};
cubeCanvas.addEventListener('wheel', event => { cubeCameraMotion.cancel(); event.preventDefault(); cubeZoom = Math.max(.5,Math.min(2,cubeZoom*Math.exp(-event.deltaY*.001))); cubeDraw(); },{passive:false});
new ResizeObserver(cubeDraw).observe(cubeCanvas);
const cubeTabs = ['single','batch','simulator'];
const syncCubeDisplay = initSimulatorDisplayOptions('cube-', cubeDraw);
function selectCubeTab(name, focus = false) {
  if (!cubeTabs.includes(name)) name = 'single';
  if (name !== 'simulator') { cubePlaying = false; cubeCameraMotion.cancel(); }
  for (const tab of cubeTabs) {
    const selected = tab === name, control = $('cube-tab-'+tab);
    control.setAttribute('aria-selected',String(selected)); control.tabIndex = selected ? 0 : -1;
    $('cube-'+tab+'-workspace').hidden = !selected;
    if (selected && focus) control.focus();
  }
  syncCubeDisplay?.(name);
  $('save-settings').hidden = name === 'simulator';
  $('batch-save-controls').hidden = name !== 'batch';
  document.querySelector('.header-save-filename').hidden = name === 'batch';
  cubeDraw();
}
for (const name of cubeTabs) {
  $('cube-tab-'+name).onclick = () => selectCubeTab(name);
  $('cube-tab-'+name).addEventListener('keydown', event => {
    const i = cubeTabs.indexOf(name);
    const next = { ArrowRight: (i+1)%3, ArrowLeft: (i+2)%3, Home: 0, End: 2 }[event.key];
    if (next === undefined) return;
    event.preventDefault(); selectCubeTab(cubeTabs[next],true);
  });
}
selectCubeTab(window.location?.hash.slice(1));
