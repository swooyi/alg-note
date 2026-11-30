// Shared by selection presets and the two image generators.
window.AlgNotePresetDrag = function (row, group, save, label = "드래그하여 프리셋 순서 변경") {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "preset-drag-handle";
  handle.textContent = "⠿";
  handle.setAttribute("aria-label", label);
  handle.title = label;
  Object.assign(handle.style, { cursor: "grab", touchAction: "none", userSelect: "none", width: "32px", minHeight: "32px", padding: "4px" });
  row.dataset.dragGroup = group;
  handle.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    const list = row.parentElement;
    const original = [...list.children];
    const peers = () => [...list.children].filter(item => item.dataset.dragGroup === group);
    if (peers().length < 2) return;
    const origin = row.getBoundingClientRect(), offset = event.clientY - origin.top;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let y = event.clientY, preview, frame, done = false;
    let scroller = list;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    scroller ||= document.scrollingElement;
    const animations = new Map();
    list.setPointerCapture(event.pointerId);
    function tick() {
      if (done) return;
      if (!row.isConnected) { finish(true); return; }
      if (!preview && Math.abs(y - event.clientY) >= 5) {
        preview = row.cloneNode(true);
        preview.inert = true;
        preview.setAttribute("aria-hidden", "true");
        Object.assign(preview.style, { position: "fixed", left: origin.left + "px", width: origin.width + "px", margin: "0", zIndex: "10000", pointerEvents: "none", animation: "none", background: "var(--panel, var(--ui-panel, #fff))", boxShadow: "0 8px 24px #0003", transform: "scale(1.015)" });
        (row.closest("dialog, [popover]") || document.body).append(preview);
        row.style.opacity = "0";
      }
      if (preview) {
        preview.style.top = (y - offset) + "px";
        const bounds = scroller === document.scrollingElement ? {top: 0, bottom: innerHeight} : scroller.getBoundingClientRect();
        if (y < Math.max(0,bounds.top) + 40) scroller.scrollTop -= 8;
        else if (y > Math.min(innerHeight,bounds.bottom) - 40) scroller.scrollTop += 8;
        const items = peers();
        const target = items.find(item => item !== row && y < item.getBoundingClientRect().top + item.offsetHeight / 2);
        const next = items[items.indexOf(row) + 1];
        if (target !== next) {
          const before = new Map(items.map(item => [item,item.getBoundingClientRect().top]));
          animations.forEach(a => a.cancel()); animations.clear();
          list.insertBefore(row, target || items.at(-1).nextSibling);
          if (!reduced) for (const item of items) {
            if (item === row) continue;
            const delta = before.get(item) - item.getBoundingClientRect().top;
            if (delta) animations.set(item,item.animate([{transform: "translateY(" + delta + "px)"},{transform:"translateY(0)"}],{duration:160,easing:"ease-out"}));
          }
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function move(e) { if(e.pointerId === event.pointerId) y = e.clientY; }
    function cancel() { finish(true); }
    function key(e) { if(e.key === "Escape") {e.preventDefault();e.stopImmediatePropagation();cancel();} }
    function up(e) { if(e.pointerId === event.pointerId) finish(false); }
    function finish(cancelled) {
      if(done) return; done = true; cancelAnimationFrame(frame);
      list.removeEventListener("pointermove",move);list.removeEventListener("pointerup",up);list.removeEventListener("pointercancel",cancel);list.removeEventListener("lostpointercapture",cancel);
      window.removeEventListener("blur",cancel);document.removeEventListener("keydown",key,true);
      if(list.hasPointerCapture(event.pointerId)) list.releasePointerCapture(event.pointerId);
      animations.forEach(a=>a.cancel());
      if(cancelled && row.isConnected) original.forEach(item=>list.append(item));
      const cleanup = () => {preview?.remove();row.style.opacity = "";};
      const commit = () => { cleanup(); if(!cancelled && row.isConnected && original.some((item,i)=>list.children[i]!==item)) save(peers()); };
      if(preview && row.isConnected && !reduced) preview.animate([{top:preview.style.top,transform:"scale(1.015)"},{top:row.getBoundingClientRect().top+"px",transform:"scale(1)"}],{duration:160,easing:"ease-out",fill:"forwards"}).finished.then(commit,commit);
      else commit();
    }
    list.addEventListener("pointermove",move);list.addEventListener("pointerup",up);list.addEventListener("pointercancel",cancel);list.addEventListener("lostpointercapture",cancel);window.addEventListener("blur",cancel);document.addEventListener("keydown",key,true);
    frame = requestAnimationFrame(tick);
  });
  return handle;
};
