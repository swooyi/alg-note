const simCameraMotion = createCameraMotion();
function simResetCamera(target) {
  simCameraMotion.cancel();
  simCameraMotion.enqueue(() => {
    const basisAt = cameraBasisTween(simViewBasis, target.basis);
    const yaw = simYaw, pitch = simPitch, zoom = simZoom;
    return t => {
      simViewBasis = basisAt(t);
      simYaw = yaw + (target.yaw-yaw)*t; simPitch = pitch + (target.pitch-pitch)*t; simZoom = zoom + (target.zoom-zoom)*t;
      simDraw();
    };
  });
}
const simCanvas = document.querySelector('#sim-canvas');
const standaloneFto = !document.body.classList.contains('case-player');
const simContext = simCanvas.getContext('2d');
const simPieces = createFtoSolids(FACE_NORMALS, STICKERS);
let simSources = identityState(), simIndex = 0, simSignature = '', simAnimation = null;
let simPlaying = false, simYaw = 0, simPitch = 0, simZoom = 1, simHits = [];
let simPointer = null;
let simViewBasis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const simEl = id => document.getElementById(id);
let simPlan = null, simValid = false, simFrame = ftoIdentityFrame();
let simNotationPlan = null, simHighlightSignature = '';
let simCaseSources = null;
let simCaseMarkingSteps = [];
const simMarkOrientation = mountMarkingOrientation(() => simDraw());
const simMarkFrames = createMarkingFrameTracker(STICKERS, sticker => {
  const normal = sticker.normal.map(value => value / Math.sqrt(3));
  const screenRight = [Math.SQRT1_2, -Math.SQRT1_2, 0];
  const tangent = screenRight.map((value, i) => value - normal[i] * solidDot(screenRight, normal));
  const right = tangent.map(value => value / Math.hypot(...tangent));
  return [right, solidCross(right, normal)];
}, rotateFtoPoint);
function simMarkingFrames() {
  const plan = simPlan || simNotationPlan;
  if (!plan) return null;
  const inverse = step => ({ ...step, physical: step.physical && invertTokens([step.physical])[0] });
  const steps = simPlan
    ? [...(simCaseSources ? simCaseMarkingSteps : els.mode.value === 'alg' ? [...plan.steps].reverse().map(inverse) : []), ...plan.steps.slice(0, simIndex)]
    : compileFtoSimulation(simStateTokens(simIndex).map(formatToken).join(' ')).steps;
  const key = JSON.stringify(steps.map(step => [step.physical, step.vertexAxis]));
  return simMarkFrames(key, steps.filter(step => step.physical).map(step => ({
    apply: values => applyFtoSimulationStep(values, step),
    axis: step.vertexAxis || FACE_NORMALS[step.physical.move.replace(/[wso]$/, '')] || [0,0,1],
    angle: simTokenAngle(step.physical),
    moves: position => step.physical.move !== '.' && (step.physical.move === 'T' || step.physical.move.endsWith('o') || ftoPieceMoves(position, step.physical.move, FACE_NORMALS)),
  })));
}
const simReady = () => simPlan ? simValid : state.valid;
const simLength = () => simPlan ? simPlan.steps.length : state.lastTokens.length;
function simRestoreState() {
  if (simPlan) {
    const current = ftoSimulationState(simPlan, simIndex, simCaseSources ? 'setup' : els.mode.value, simCaseSources || identityState());
    simSources = current.values; simFrame = current.frame;
  } else {
    simSources = applyTokens(identityState(), state.valid ? simStateTokens(simIndex) : []);
    simFrame = ftoIdentityFrame();
  }
}

function simPlaybackTokens() {
  return els.mode.value === 'alg' ? invertTokens(state.lastTokens) : state.lastTokens;
}
function simStateTokens(index) {
  const prefix = simPlaybackTokens().slice(0, index);
  return els.mode.value === 'alg' ? [...state.lastTokens, ...prefix] : prefix;
}
function simulatorRefresh() {
  simPlan = null; simValid = false;
  if (/\{[^}]*,/.test(els.notation.value)) {
    try {
      simPlan = compileFtoSimulation(els.notation.value); simValid = true;
      els.notation.setAttribute('aria-invalid', 'false');
    } catch (error) {
      simEl('notation-error').textContent = error.message;
    }
  }
  try { simNotationPlan = simPlan || compileFtoSimulation(els.notation.value); }
  catch { simNotationPlan = null; }
  const signature = JSON.stringify([simPlan ? els.notation.value : state.lastTokens, simReady(), els.mode.value]);
  if (signature !== simSignature) {
    simSignature = signature;
    simAnimation = null; simPlaying = false;
    simIndex = simReady() && els.mode.value !== 'alg' ? simLength() : 0;
  }
  simRestoreState();
  simDraw();
}
function simCamera(p) {
  p = ftoTransform(simFrame.matrix, p);
  if (simAnimation?.frameTurn) p = rotateFtoPoint(p, simAnimation.axis, simAnimation.angle);
  const oriented = p.map((_, i) => p.reduce((sum, value, j) => sum + value * simViewBasis[j][i], 0));
  const cif = rotateFtoPoint(oriented, [0, 0, 1], Math.PI / 4);
  return rotateFtoPoint(rotateFtoPoint(cif, [0, 1, 0], simYaw), [1, 0, 0], simPitch);
}
const ftoStickerStyle = { stroke: '#30353d', width: 1.15, radius: 0.16, inset: 0.985 };

function insetFtoSticker(piece, face) {
  return face.points.map(p => p.map((v, i) => piece.center[i] + (v-piece.center[i])*ftoStickerStyle.inset));
}

function forEachFtoCorner(points, scale, visit) {
  const radius = scale * ftoStickerStyle.radius;
  points.forEach((point, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    const left = Math.hypot(before[0]-point[0], before[1]-point[1]);
    const right = Math.hypot(after[0]-point[0], after[1]-point[1]);
    const r = Math.min(radius, left*0.18, right*0.18);
    const entry = point.map((v, k) => v + (before[k]-v)*r/(left || 1));
    const exit = point.map((v, k) => v + (after[k]-v)*r/(right || 1));
    visit(entry, point, exit, i);
  });
}

function simRoundedPath(points, scale) {
  const path = new Path2D();
  forEachFtoCorner(points, scale, (entry, point, exit, i) => {
    if (i === 0) path.moveTo(...entry); else path.lineTo(...entry);
    path.quadraticCurveTo(...point, ...exit);
  });
  path.closePath();
  return path;
}
function simDraw({showSelection = true} = {}) {
  simMarkOrientation.disabled = !els.showStickerText.checked;
  simHighlightNotation(false);
  const width = simCanvas.clientWidth, height = simCanvas.clientHeight, ratio = window.devicePixelRatio || 1;
  if (simCanvas.width !== Math.round(width*ratio) || simCanvas.height !== Math.round(height*ratio)) {
    simCanvas.width = Math.round(width*ratio); simCanvas.height = Math.round(height*ratio);
  }
  simContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  simContext.clearRect(0, 0, width, height);
  const showBack = els.showBackFaces.checked;
  const backDistance = Number(els.backFaceDistance.value || 100) / 100;
  const rearOffset = 6 * (1 + backDistance) * 0.175;
  const scale = Math.min(width,height)/(23 + (showBack ? rearOffset * 2 : 0))*simZoom*(standaloneFto ? 1.25 : 1);
  const project = (p, normal, rear) => [width/2 + (p[0] + (rear ? normal[0]*rearOffset : 0))*scale, height/2 - (p[1] + (rear ? normal[1]*rearOffset : 0))*scale];
  const polygons = [];
  const markingFrames = simMarkOrientation.value === 'surface' ? simMarkingFrames() : null;
  for (const piece of simPieces) {
    const moving = simAnimation && !simAnimation.frameTurn && simAnimation.token.move !== '.' && (simAnimation.whole || ftoPieceMoves(piece.center, simAnimation.token.move, FACE_NORMALS));
    const transform = p => simCamera(moving ? rotateFtoPoint(p, simAnimation.axis, simAnimation.angle) : p);
    for (const face of piece.faces) {
      const normal = transform(face.normal);
      const rear = normal[2] < -1e-7;
      if (normal[2] <= 1e-7 && !(showBack && rear && face.sticker)) continue;
      const points = insetFtoSticker(piece, face).map(transform);
      const keys = face.points.map(transform);
      polygons.push({ face, rear, normal, transform, depth: solidMean(points)[2], points: points.map(p => project(p, normal, rear)), keys, boundaryPoints: keys.map(p => project(p, normal, rear)) });
    }
  }
  polygons.sort((a, b) => Number(b.rear) - Number(a.rear) || a.depth - b.depth);
  const outlineStroke = Object.keys(state.outlines).length ? ftoSimulatorOutlineWidth(scale) : 0;
  simHits = [];
  // Rear stickers and badges are covered by the front geometry.
  for (const rearPass of [true, false]) {
    const visible = polygons.filter(polygon => polygon.rear === rearPass);
    const boundaries = outlineBoundaryEdges(visible.map(polygon => ({ keys: polygon.keys, points: polygon.boundaryPoints, outline: els.showStickerText.checked && state.outlines[simSources[polygon.face.sticker]] })));
    for (const [index, {face, points, transform}] of visible.entries()) {
      const path = simRoundedPath(points, scale);
      const source = simSources[face.sticker];
      simContext.fillStyle = face.sticker ? state.baseColors[source] : '#20242b';
      simContext.fill(path);
      const outline = els.showStickerText.checked && state.outlines[source];
      simContext.strokeStyle = outline?.group ? ftoStickerStyle.stroke : outlineColor(outline) || ftoStickerStyle.stroke;
      simContext.lineWidth = outline && !outline.group ? outlineStroke * outlineScale(outline) : ftoStickerStyle.width;
      simContext.lineJoin = 'round'; simContext.lineCap = 'round'; simContext.stroke(path);
      if (outline?.group) {
        simContext.strokeStyle = outline.color;
        simContext.lineWidth = outlineStroke * outlineScale(outline);
        for (const edge of boundaries.filter(edge => edge.index === index)) {
          simContext.beginPath(); simContext.moveTo(...edge.a); simContext.lineTo(...edge.b); simContext.stroke();
        }
      }
      if (showSelection && ftoOutlineSelecting && ftoOutlineSelection.has(source)) {
        simContext.strokeStyle = '#1265ff'; simContext.lineWidth = 2;
        simContext.setLineDash([5,3]); simContext.stroke(path); simContext.setLineDash([]);
      }
      // Include dark internal faces so hidden stickers cannot be clicked through them.
      simHits.push({path, source});
      const idLabel = els.showLabels.checked && face.sticker;
      const marking = els.showStickerText.checked && state.stickerTexts[source];
      if (idLabel || marking) {
        const center = solidMean(points).slice(0, 2);
        if (marking && markingFrames?.[face.sticker]) {
          drawSurfaceMarking(simContext, path, center, markingFrames[face.sticker].map(transform), marking,
            scale * .65 * markingSize(state.markSizes?.[source]) * Number(els.markScale.value) / 10000, scale * 2.2);
        }
        simContext.textAlign = 'center'; simContext.textBaseline = 'middle';
        for (const [label, offset, factor = 1] of [[idLabel, marking ? -7 : 0], [marking, idLabel ? 7 : 0, markingSize(state.markSizes?.[source]) * Number(els.markScale.value) / 10000]]) {
          if (!label) continue;
          if (label === marking && markingFrames?.[face.sticker]) continue;
          simContext.font = `bold ${(idLabel && marking ? 11 : 13) * factor}px Arial, "Segoe UI Emoji", sans-serif`;
          simContext.lineWidth = 3; simContext.strokeStyle = '#ffffff'; simContext.strokeText(label, center[0], center[1] + offset, scale * 2.2);
          simContext.fillStyle = '#111827'; simContext.fillText(label, center[0], center[1] + offset, scale * 2.2);
        }
      }
    }
    drawFaceSymbols(rearPass);
  }
  function drawFaceSymbols(rearPass) {
    if (!els.showFaceSymbols.checked) return;
    const symbolScale = simEl('sim-face-symbol-size').valueAsNumber / 100;
    for (const [face, physical] of Object.entries(simFrame.faces)) {
      const normal = FACE_NORMALS[physical];
      const cameraNormal = simCamera(normal), rear = cameraNormal[2] < -1e-7;
      if (rear !== rearPass || (cameraNormal[2] <= 1e-7 && !(showBack && rear))) continue;
      const point = simCamera(normal.map(value => value * 3));
      const [x, y] = project(point, cameraNormal, rear);
      const badgeWidth = (face.length > 1 ? 29 : 23) * symbolScale;
      const badgeHeight = 22 * symbolScale;
      simContext.fillStyle = rear ? '#e5edf4' : (simFrame.mode === 'EIF' ? '#1479c9' : '#172936'); simContext.strokeStyle = rear ? '#61778c' : '#f4fbff'; simContext.lineWidth = 1.5 * symbolScale;
      simContext.setLineDash(rear ? [3 * symbolScale, 2 * symbolScale] : []);
      simContext.beginPath(); simContext.roundRect(x-badgeWidth/2, y-badgeHeight/2, badgeWidth, badgeHeight, 5 * symbolScale); simContext.fill(); simContext.stroke();
      simContext.setLineDash([]);
      simContext.fillStyle = rear ? '#43596e' : '#fff'; simContext.font = `bold ${13 * symbolScale}px sans-serif`; simContext.textAlign = 'center'; simContext.textBaseline = 'middle';
      simContext.fillText(face, x, y);
    }
  }
  simEl('sim-progress').textContent = simReady() ? `${simIndex} / ${simLength()} 단계 · ${simFrame.mode}${simAnimation ? (simAnimation.token.move === '.' && !simAnimation.frameTurn ? ' · 대기 중' : ' · 회전 중') : ''}` : '공식 입력을 확인하세요';
  const playButton = simEl('sim-play');
  playButton.setAttribute('data-playing', String(simPlaying));
  playButton.setAttribute('aria-label', simPlaying ? '일시정지' : '자동 재생');
  playButton.title = simPlaying ? '일시정지' : '자동 재생';
  for (const id of ['sim-prev', 'sim-next', 'sim-start', 'sim-end']) simEl(id).disabled = !!simAnimation || !simReady();
  simEl('sim-prev').disabled ||= simIndex === 0;
  simEl('sim-next').disabled ||= simIndex === simLength();
  simEl('sim-play').disabled = !simReady() || !simLength();
  for (const button of simEl('sim-moves').querySelectorAll('button')) button.disabled = !!simAnimation || simPlaying || !simReady();
}
function simDuration(id, fallback, min, max) {
  const value = Number(simEl(id).value);
  return Number.isFinite(value) && value >= min ? Math.min(max, value) : fallback;
}
function simTurnDuration() {
  return !simPlaying ? 600 : simDuration('sim-speed', 600, 50, 1000);
}
let ftoSpeedMenu;
function syncFtoSpeedMenu() {
  ftoSpeedMenu?.setValue(simEl('sim-speed').value);
}
function simTokenAngle(token) {
  if (token.move === '.') return 0;
  const direction = token.suffix.includes("'") ? 1 : -1;
  return direction * (token.move === 'T' ? Math.PI / 2 : Math.PI * 2 / 3) * (token.suffix.includes('2') ? 2 : 1);
}
function simPlanTurn(step, inverse, finish, notationIndex = null) {
  if (simAnimation || !simReady()) return;
  const token = step.physical ? (inverse ? invertTokens([step.physical])[0] : step.physical) : {move:'.', suffix:''};
  const target = inverse ? step.before : step.after;
  const rotation = ftoFrameRotation(simFrame, target);
  const frameTurn = !step.physical;
  const axis = frameTurn ? rotation.axis : step.vertexAxis || FACE_NORMALS[token.move.replace(/[wso]$/, '')];
  const angle = frameTurn ? rotation.angle : simTokenAngle(token);
  const animation = {token, axis, frameTurn, whole: token.move === 'T' || token.move.endsWith('o'), angle:0, notationIndex};
  simAnimation = animation;
  simDraw();
  const start = performance.now(), duration = simTurnDuration();
  const tick = now => {
    if (simAnimation !== animation) return;
    const t = Math.min(1,(now-start)/duration);
    animation.angle = angle*t*t*(3-2*t); simDraw();
    if (t < 1) requestAnimationFrame(tick);
    else {
      simSources = applyFtoSimulationStep(simSources, step, inverse);
      simFrame = target; simAnimation = null; finish(); simDraw();
      if (simPlaying) simNext();
    }
  };
  requestAnimationFrame(tick);
}

const simTriggerMoves = document.createElement('div');
simTriggerMoves.id = 'sim-trigger-moves';
simTriggerMoves.setAttribute('aria-label', '트리거 실제 회전');
els.notation.closest('.notation-editor').append(simTriggerMoves);
const simTriggerTooltip = document.createElement('div');
simTriggerTooltip.id = 'sim-trigger-tooltip';
simTriggerTooltip.setAttribute('role', 'tooltip');
simTriggerTooltip.hidden = true;
els.notation.closest('.notation-editor').append(simTriggerTooltip);
const simIsTrigger = step => step && /^[SHI]/.test(els.notation.value.slice(step.start, step.end));
function simHideTriggerTooltip() { simTriggerTooltip.hidden = true; }
els.notation.addEventListener('pointermove', event => {
  const span = [...simEl('notation-highlights').querySelectorAll('[data-trigger]')].find(span =>
    [...span.getClientRects()].some(rect => event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom));
  if (!span) { simHideTriggerTooltip(); return; }
  simTriggerTooltip.textContent = span.dataset.trigger;
  simTriggerTooltip.hidden = false;
  const rect = simTriggerTooltip.getBoundingClientRect();
  simTriggerTooltip.style.left = `${Math.max(8, Math.min(event.clientX, innerWidth - rect.width - 8))}px`;
  simTriggerTooltip.style.top = `${Math.max(8, Math.min(event.clientY + 20, innerHeight - rect.height - 8))}px`;
});
els.notation.addEventListener('pointerleave', simHideTriggerTooltip);
els.notation.addEventListener('input', simHideTriggerTooltip);
document.addEventListener('scroll', simHideTriggerTooltip, true);
document.addEventListener('keydown', simHideTriggerTooltip);
window.addEventListener('blur', simHideTriggerTooltip);
function simHighlightNotation(force = true) {
  const index = simAnimation ? simAnimation.notationIndex : simIndex - 1;
  const active = simReady() && !simEl('simulator-workspace').hidden && index !== null ? simNotationPlan?.steps[index] : null;
  const signature = JSON.stringify([els.notation.value, active ? index : null, !!simNotationPlan, simEl('simulator-workspace').hidden]);
  if (!force && signature === simHighlightSignature) return;
  simHighlightSignature = signature;
  simHideTriggerTooltip();
  simTriggerMoves.replaceChildren();
  simTriggerMoves.hidden = simEl('simulator-workspace').hidden;
  if (simIsTrigger(active)) {
    const first = index - active.expansionIndex;
    simNotationPlan.steps.slice(first, first + active.expansionLength).forEach((step, offset) => {
      const move = document.createElement('span');
      move.textContent = step.text;
      if (offset === active.expansionIndex) {
        move.className = 'notation-current';
        move.setAttribute('aria-current', 'step');
      }
      simTriggerMoves.append(move);
    });
  }
  const backdrop = simEl('notation-highlights');
  backdrop.style.width = `${els.notation.clientWidth + 2}px`;
  backdrop.style.height = `${els.notation.clientHeight + 2}px`;
  backdrop.style.boxSizing = 'border-box';
  backdrop.replaceChildren();
  const ranges = simNotationPlan?.ranges || [{start:0, end:els.notation.value.length, mode:'CIF'}];
  for (const range of ranges) {
    const span = document.createElement('span');
    span.textContent = els.notation.value.slice(range.start,range.end);
    if (simIsTrigger(range)) span.dataset.trigger = parseNotation(span.textContent, true).map(formatToken).join(' ');
    span.className = [range.mode === 'EIF' ? 'notation-eif' : '', active && range.start === active.start && range.end === active.end ? 'notation-current' : ''].filter(Boolean).join(' ');
    backdrop.append(span);
  }
  // Preserve the last empty line so the two scrolling layers have equal height.
  const end = document.createElement('span'); end.textContent = '\n'; backdrop.append(end);
  backdrop.scrollTop = els.notation.scrollTop;
  backdrop.scrollLeft = els.notation.scrollLeft;
}
els.notation.addEventListener('scroll', () => {
  simEl('notation-highlights').scrollTop = els.notation.scrollTop;
  simEl('notation-highlights').scrollLeft = els.notation.scrollLeft;
});
new ResizeObserver(() => simHighlightNotation()).observe(els.notation);
function simTurn(token, finish, notationIndex = null) {
  if (simAnimation || !state.valid) return;
  const whole = token.move === 'T' || token.move.endsWith('o');
  const axis = token.move === 'T' ? [0, 0, 1] : FACE_NORMALS[token.move.replace(/[wso]$/, '')];
  const animation = {token, axis, whole, angle: 0, notationIndex}; simAnimation = animation;
  simDraw();
  const start = performance.now(), duration = simTurnDuration();
  const angle = simTokenAngle(token);
  const tick = now => {
    if (simAnimation !== animation) return;
    const t = Math.min(1, (now-start)/duration), eased = t*t*(3-2*t);
    animation.angle = angle*eased;
    simDraw();
    if (t < 1) requestAnimationFrame(tick);
    else {
      simSources = applyTokens(simSources, [token]); simAnimation = null; finish(); simDraw();
      if (simPlaying) simNext();
    }
  };
  requestAnimationFrame(tick);
}
function simNext() {
  if (simIndex >= simLength()) { simPlaying = false; simDraw(); return; }
  if (simPlan) { simPlanTurn(simPlan.steps[simIndex], false, () => { simIndex++; }, simIndex); return; }
  simTurn(simPlaybackTokens()[simIndex], () => { simIndex++; }, simIndex);
}
simEl('sim-next').onclick = () => { simPlaying = false; simNext(); };
simEl('sim-prev').onclick = () => {
  simPlaying = false;
  if (simPlan && simIndex) { simPlanTurn(simPlan.steps[simIndex-1], true, () => { simIndex--; }, simIndex-1); return; }
  if (simIndex) simTurn(invertTokens([simPlaybackTokens()[simIndex-1]])[0], () => { simIndex--; }, simIndex-1);
};
function simSeek(index) { simPlaying = false; simAnimation = null; simIndex = index; simRestoreState(); simDraw(); }
simEl('sim-start').onclick = () => simSeek(0);
simEl('sim-end').onclick = () => simSeek(simLength());
simEl('sim-play').onclick = () => {
  if (simPlaying) { simPlaying = false; simDraw(); return; }
  if (simIndex === simLength() && !simAnimation) simSeek(0);
  simPlaying = true; if (!simAnimation) simNext(); simDraw();
};
simEl('sim-camera').onclick = () => {
  simResetCamera({yaw:0, pitch:0, zoom:1, basis:[[1,0,0],[0,1,0],[0,0,1]]});
};
if (standaloneFto) {
  ftoSpeedMenu = mountSimulatorSpeed(document.querySelector('.fto-stage'), simEl('sim-speed'));
  const desktop = matchMedia('(min-width: 760px)');
  const settings = document.querySelector('.fto-sim-settings');
  const arrange = () => { settings.open = desktop.matches; };
  desktop.addEventListener('change', arrange);
  arrange();
}
for (const token of parseNotation("{Uo} {Ro} {Fo} {Uo'} {Ro'} {Fo'} T T' T2")) {
  const button = document.createElement('button'); button.type = 'button'; button.textContent = formatToken(token);
  button.onclick = () => {
    const axis = token.move === 'T' ? [0, 0, 1] : FACE_NORMALS[token.move.slice(0, -1)];
    const angle = (token.suffix === "'" ? 1 : -1) * (token.move === 'T' ? Math.PI / 2 * (token.suffix === '2' ? 2 : 1) : Math.PI * 2 / 3);
    simCameraMotion.enqueue(() => {
      const from = simViewBasis.map(row => [...row]);
      return t => { simViewBasis = from.map(vector => rotateFtoPoint(vector, axis, angle*t)); simDraw(); };
    });
  };
  simEl('sim-viewpoints').append(button);
}
for (const move of [...Object.keys(FACE_NORMALS), ...Object.keys(FACE_NORMALS).map(f => f+'w'), 'Us', 'Fs', 'Rs', 'Ls']) {
  for (const suffix of ['', "'"]) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = move+suffix;
    button.onclick = () => {
      if (simPlan) {
        const face = move.replace(/[ws]$/, '');
        const physical = {move:simFrame.faces[face]+move.slice(face.length), suffix};
        const step = {physical, before:simFrame, after:simFrame};
        simPlanTurn(step, false, () => {
          if (els.mode.value === 'setup') {
            els.notation.value = [...simPlan.steps.slice(0,simIndex).map(s => s.text), move+suffix].join(' ');
          } else {
            // A manual turn creates a new Alg case, as in the existing CIF controls.
            const full = simPlan.steps.flatMap(ftoPhysicalTokens);
            const prefix = simPlan.steps.slice(0,simIndex).flatMap(ftoPhysicalTokens);
            els.notation.value = invertTokens([...invertTokens(full), ...prefix, physical]).map(formatToken).join(' ');
          }
          updateAndRecord();
        });
        return;
      }
      simTurn({move, suffix}, () => {
        const tokens = [...simStateTokens(simIndex), {move, suffix}];
        els.notation.value = (els.mode.value === 'alg' ? invertTokens(tokens) : tokens).map(formatToken).join(' ');
        updateAndRecord();
      });
    };
    simEl('sim-moves').append(button);
  }
}
simCanvas.onpointerdown = event => {
  simCameraMotion.cancel();
  simPointer = {x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false};
  simCanvas.setPointerCapture(event.pointerId);
};
simCanvas.onpointermove = event => {
  if (!simPointer) return;
  if (Math.hypot(event.clientX-simPointer.startX, event.clientY-simPointer.startY) > 4) simPointer.moved = true;
  if (simPointer.moved) {
    simCanvas.classList.add('dragging');
    simYaw += (event.clientX-simPointer.x)*0.008; simPitch += (event.clientY-simPointer.y)*0.008;
    simDraw();
  }
  simPointer.x = event.clientX; simPointer.y = event.clientY;
};
simCanvas.onpointerup = event => {
  if (simPointer && !simPointer.moved && (simEl('sim-paint').checked || ftoOutlineSelecting) && !simAnimation && !simPlaying && simReady()) {
    const rect = simCanvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    const hit = [...simHits].reverse().find(h => simContext.isPointInPath(h.path, (event.clientX-rect.left)*ratio, (event.clientY-rect.top)*ratio));
    if (hit?.source && selectFtoOutline(hit.source)) {
      // Selection changes the overlay without painting the sticker.
    } else if (hit?.source && customBrush) {
      if (customBrush.color !== null) {
        state.baseColors[hit.source] = customBrush.color;
        state.colorLayoutOrigin = null;
      }
        stampMark(state.stickerTexts, state.markSizes, state.outlines, hit.source, customBrush);
      updateAndRecord();
    } else if (hit?.source) {state.baseColors[hit.source] = state.selectedColor; state.colorLayoutOrigin = null; updateAndRecord();}
  }
  simPointer = null;
  simCanvas.classList.remove('dragging');
};
simCanvas.onpointercancel = simCanvas.onlostpointercapture = () => {
  simPointer = null;
  simCanvas.classList.remove('dragging');
};
simCanvas.addEventListener('wheel', event => {simCameraMotion.cancel(); event.preventDefault(); simZoom = Math.max(0.5, Math.min(2, simZoom*Math.exp(-event.deltaY*0.001))); simDraw();}, {passive:false});
new ResizeObserver(() => {if (state.colors) simDraw();}).observe(simCanvas);

const syncFtoDisplay = initSimulatorDisplayOptions('', simDraw);
