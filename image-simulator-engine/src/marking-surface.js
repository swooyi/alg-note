// Track tangent axes as well as sticker identities, including in-place center turns.
function createMarkingFrameTracker(stickers, basis, rotate) {
  let signature, frames;
  const identity = Object.fromEntries(stickers.map(sticker => [sticker.id, sticker.id]));
  const byId = Object.fromEntries(stickers.map(sticker => [sticker.id, sticker]));
  return (key, operations) => {
    if (key === signature) return frames;
    signature = key;
    frames = Object.fromEntries(stickers.map(sticker => [sticker.id, basis(sticker)]));
    for (const operation of operations) {
      const mapping = operation.apply(identity);
      const next = {};
      for (const sticker of stickers) {
        const source = mapping[sticker.id];
        const original = byId[source];
        next[sticker.id] = operation.moves(original.position)
          ? frames[source].map(vector => rotate(vector, operation.axis, operation.angle)) : frames[source];
      }
      frames = next;
    }
    return frames;
  };
}
function drawSurfaceMarking(context, path, center, axes, label, fontSize, maxWidth) {
  context.save();
  context.clip(path);
  // Local x points right, local y points down on the sticker surface.
  context.transform(axes[0][0], -axes[0][1], axes[1][0], -axes[1][1], center[0], center[1]);
  context.font = `bold ${fontSize}px Arial, "Segoe UI Emoji", sans-serif`;
  context.textAlign = 'center'; context.textBaseline = 'middle';
  context.lineWidth = 3; context.strokeStyle = '#fff'; context.fillStyle = '#111827';
  context.strokeText(label, 0, 0, maxWidth); context.fillText(label, 0, 0, maxWidth);
  context.restore();
}
function mountMarkingOrientation(redraw) {
  const label = document.createElement('label');
  label.id = 'mark-orientation-option';
  label.textContent = '표시 방식';
  const select = document.createElement('select');
  select.id = 'mark-orientation'; select.setAttribute('aria-label', '마킹 표시 방식');
  for (const [value, text] of [['front', '항상 정면'], ['surface', '면에 붙이기']]) {
    const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option);
  }
  select.onchange = redraw;
  const panel = document.getElementById('mark-scale-adjust');
  label.append(select); panel.append(label);
  const gear = panel.previousElementSibling;
  gear.setAttribute('aria-label', '마킹 설정'); gear.title = '마킹 설정';
  panel.addEventListener('toggle', event => {
    if (event.newState !== 'open') return;
    const rect = gear.getBoundingClientRect();
    const size = panel.getBoundingClientRect();
    panel.style.positionAnchor = 'auto'; panel.style.right = 'auto'; panel.style.bottom = 'auto';
    panel.style.left = `${Math.max(4, Math.min(innerWidth - size.width - 4, rect.right - size.width))}px`;
    panel.style.top = `${Math.max(4, Math.min(innerHeight - size.height - 4, rect.bottom + 4))}px`;
  });
  const toggle = document.getElementById('show-sticker-text') || document.getElementById('show-markings');
  const sync = () => { select.disabled = !toggle.checked; };
  toggle.addEventListener('change', sync); sync();
  return select;
}
function mountPlayerMarkingSettings(markings, redraw) {
  const panel = document.getElementById('mark-scale-adjust');
  const select = panel.querySelector('#mark-orientation');
  const scale = panel.querySelector('#mark-scale');
  const output = panel.querySelector('#mark-scale-value');
  const gear = panel.previousElementSibling;
  const wrapper = document.createElement('div'); wrapper.className = 'sim-display-option';
  markings.parentElement.before(wrapper); wrapper.append(markings.parentElement, gear, panel);
  gear.setAttribute('aria-label', '마킹 설정'); gear.title = '마킹 설정';
  panel.querySelector('#mark-orientation-option').hidden = false;
  const sync = () => { gear.disabled = markings.disabled || !markings.checked; select.disabled = gear.disabled; };
  markings.addEventListener('change', sync);
  new MutationObserver(sync).observe(markings, { attributes: true, attributeFilter: ['disabled'] });
  panel.addEventListener('beforetoggle', sync);
  for (const type of ['input', 'change']) scale.addEventListener(type, event => {
    event.stopImmediatePropagation();
    output.textContent = event.target.value + '%';
    redraw(Number(event.target.value));
  }, true);
  sync();
  return sync;
}
