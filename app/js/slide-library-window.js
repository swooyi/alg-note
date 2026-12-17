(() => {
  const panel = document.getElementById("card-library");
  document.body.append(panel);
  const header = panel.querySelector(".library-window-header");
  const toggle = document.getElementById("toggle-card-library");
  const key = "algNote.slideLibraryWindow";
  let state = { x: innerWidth - 376, y: Math.max(240, innerHeight - 616), width: 360, height: Math.min(600, innerHeight - 176), minimized: false };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name of ["x", "y", "width", "height"]) if (Number.isFinite(saved?.[name])) state[name] = saved[name];
    state.minimized = saved ? saved.minimized === true : localStorage.getItem("algNote.slideLibraryCollapsed") === "true";
  } catch {}
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function render() {
    const maxWidth = Math.max(1, innerWidth - 16), maxHeight = Math.max(1, innerHeight - 16);
    state.width = clamp(state.width, Math.min(280, maxWidth), maxWidth);
    state.height = clamp(state.height, Math.min(320, maxHeight), maxHeight);
    const height = state.minimized ? Math.min(50, maxHeight) : state.height;
    state.x = clamp(state.x, 8, Math.max(8, innerWidth - state.width - 8));
    state.y = clamp(state.y, 8, Math.max(8, innerHeight - height - 8));
    Object.assign(panel.style, { left: state.x + "px", top: state.y + "px", width: state.width + "px", height: height + "px" });
    panel.classList.toggle("is-minimized", state.minimized);
    const label = state.minimized ? "카드 목록 복원" : "카드 목록 최소화";
    toggle.textContent = state.minimized ? "＋" : "−";
    toggle.title = label;
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("aria-expanded", String(!state.minimized));
  }
  function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} }
  toggle.addEventListener("click", () => { state.minimized = !state.minimized; render(); save(); });
  let drag;
  function begin(event, edge = "") {
    if (event.button !== 0 || !event.isPrimary || event.target.closest("#toggle-card-library")) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, edge, original: { ...state }, target: event.currentTarget };
    drag.target.setPointerCapture(event.pointerId);
  }
  function adjust(original, edge, dx, dy) {
    state = { ...original };
    if (!edge) { state.x += dx; state.y += dy; }
    if (edge.includes("e")) state.width += dx;
    if (edge.includes("s")) state.height += dy;
    if (edge.includes("w")) {
      state.width = clamp(original.width - dx, Math.min(280, innerWidth - 16), original.x + original.width - 8);
      state.x = original.x + original.width - state.width;
    }
    if (edge.includes("n")) {
      state.height = clamp(original.height - dy, Math.min(320, innerHeight - 16), original.y + original.height - 8);
      state.y = original.y + original.height - state.height;
    }
    render();
  }
  function finish(cancel = false) {
    if (!drag) return;
    const current = drag;
    drag = null;
    if (cancel) { state = current.original; render(); }
    if (current.target.hasPointerCapture(current.id)) current.target.releasePointerCapture(current.id);
    save();
  }
  function wire(target, edge = "") {
    target.addEventListener("pointerdown", event => begin(event, edge));
    target.addEventListener("pointermove", event => {
      if (drag?.id === event.pointerId) adjust(drag.original, drag.edge, event.clientX - drag.x, event.clientY - drag.y);
    });
    target.addEventListener("pointerup", () => finish());
    target.addEventListener("pointercancel", () => finish(true));
    target.addEventListener("lostpointercapture", () => finish(true));
    target.addEventListener("keydown", event => {
      if (event.target === toggle) return;
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!directions[event.key]) return;
      event.preventDefault();
      event.stopPropagation();
      const [dx, dy] = directions[event.key], step = event.shiftKey ? 40 : 10;
      adjust(state, edge, dx * step, dy * step);
      save();
    });
  }
  wire(header);
  for (const edge of ["n", "s", "e", "w", "ne", "nw", "se", "sw"]) {
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "library-window-resize";
    handle.dataset.edge = edge;
    handle.setAttribute("aria-label", `카드 목록 크기 조절 ${({ n: "위", s: "아래", e: "오른쪽", w: "왼쪽", ne: "오른쪽 위", nw: "왼쪽 위", se: "오른쪽 아래", sw: "왼쪽 아래" })[edge]}`);
    handle.title = "드래그 또는 방향키로 크기 조절";
    panel.append(handle);
    wire(handle, edge);
  }
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && drag) { event.preventDefault(); event.stopImmediatePropagation(); finish(true); }
  }, true);
  window.addEventListener("blur", () => finish(true));
  window.addEventListener("resize", () => { finish(true); render(); save(); });
  render();
})();
