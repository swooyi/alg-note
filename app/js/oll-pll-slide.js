(() => {
  const storageKey = "algNote.ollPllSlide";
  const layoutVersion = 3;
  const maxSlides = 3;
  const referenceWidth = 1000;
  const referenceHeight = referenceWidth * 9 / 16;
  const boardWidth = referenceWidth * 3;
  const boardHeight = referenceHeight * 3;
  const cardWidth = 150;
  const cardHeight = 120;
  const minZoom = 25;
  const maxZoom = 250;
  const defaultView = { x: boardWidth / 2, y: boardHeight / 2, zoom: 100 };
  const connectionStyles = { solid: "기본선", arrow: "화살표", dashed: "점선" };
  const entries = new Map();
  const cards = new Map();
  const connections = new Map();
  const slideTabs = document.getElementById("slide-tabs");
  const addSlideButton = document.getElementById("add-slide");
  const renameSlideButton = document.getElementById("rename-slide");
  const workspace = document.getElementById("slide-workspace");
  const nameDialog = document.getElementById("slide-name-dialog");
  const nameForm = document.getElementById("slide-name-form");
  const nameInput = document.getElementById("slide-name");
  const boardTitle = document.getElementById("board-title");
  const viewport = document.getElementById("board-viewport");
  const board = document.getElementById("board");
  const connectionLayer = document.getElementById("connection-layer");
  const connectButton = document.getElementById("connect-cards");
  const connectionEditor = document.getElementById("connection-editor");
  const connectionStyle = document.getElementById("connection-style");
  const reverseConnectionButton = document.getElementById("reverse-connection");
  const removeConnectionButton = document.getElementById("remove-connection");
  const boardInstructions = document.getElementById("board-instructions");
  const connectionInstructions = document.getElementById("connection-instructions");
  const empty = document.getElementById("board-empty");
  const count = document.getElementById("card-count");
  const zoomOut = document.getElementById("zoom-out");
  const zoomIn = document.getElementById("zoom-in");
  const zoomFit = document.getElementById("zoom-fit");
  const zoomLevel = document.getElementById("zoom-level");
  const details = document.getElementById("card-details");
  const removeButton = document.getElementById("remove-card");
  const saveError = document.getElementById("save-error");
  const types = document.getElementById("card-types");
  const search = document.getElementById("card-search");
  const list = document.getElementById("card-list");
  const noCards = document.getElementById("no-cards");
  const camera = { x: defaultView.x, y: defaultView.y };
  let slides = [makeSlide(1)];
  let activeIndex = 0;
  let currentSet = "oll";
  let zoom = defaultView.zoom;
  let selectedKey = null;
  let selectedConnection = null;
  let connecting = false;
  let connectionStart = null;
  let layer = 0;
  let drag = null;
  let suppressClick = null;

  board.style.width = `${boardWidth}px`;
  board.style.height = `${boardHeight}px`;
  board.style.setProperty("--card-width", `${cardWidth}px`);
  board.style.setProperty("--card-height", `${cardHeight}px`);

  for (const set of ["oll", "pll"]) {
    const dataset = window.AlgNoteNormalize.normalizeDataset(window.AlgNoteBundledData[set]);
    for (const item of dataset.cases) {
      const key = `${set}:${item.id}`;
      const image = URL.createObjectURL(new Blob([item.svg], { type: "image/svg+xml" }));
      cards.set(key, { ...item, key, set, image });
    }
  }

  function makeCard(key, className) {
    const { name, image } = cards.get(key);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `case-card ${className}`;
    button.dataset.key = key;
    const diagram = document.createElement("span");
    diagram.className = "case-diagram";
    const img = document.createElement("img");
    img.src = image;
    img.alt = "";
    img.draggable = false;
    diagram.append(img);
    const label = document.createElement("span");
    label.textContent = name;
    button.append(diagram, label);
    if (className === "library-card") {
      const badge = document.createElement("span");
      badge.className = "placed-badge";
      badge.textContent = "배치됨";
      button.append(badge);
      setPlacedBadge(button, entries.has(key));
    }
    return button;
  }

  function setPlacedBadge(button, placed) {
    if (!button) return;
    button.classList.toggle("is-placed", placed);
    button.querySelector(".placed-badge").hidden = !placed;
  }

  function updateLibraryCard(key, placed) {
    setPlacedBadge(list.querySelector(`[data-key="${CSS.escape(key)}"]`), placed);
  }

  function searchText(text) {
    return text.toLowerCase().replace(/\s+/g, "");
  }

  function renderList() {
    const query = searchText(search.value);
    const matches = [...cards.values()].filter(({ set, name }) =>
      set === currentSet && searchText(name).includes(query),
    );
    list.replaceChildren(...matches.map(({ key }) => makeCard(key, "library-card")));
    list.hidden = matches.length === 0;
    noCards.hidden = matches.length > 0;
    list.scrollTo(0, 0);
  }

  function updateToolbar() {
    empty.hidden = entries.size > 0;
    count.textContent = `${entries.size}개`;
    removeButton.disabled = !selectedKey;
    connectButton.disabled = entries.size < 2;
    if (connectButton.disabled && connecting) setConnectionMode(false);
    connectionEditor.hidden = !selectedConnection;
    connectionStyle.value = selectedConnection?.type || "solid";
    reverseConnectionButton.hidden = selectedConnection?.type !== "arrow";
  }

  function connectionId(from, to) {
    return from < to ? `${from}|${to}` : `${to}|${from}`;
  }

  function positionConnection({ from, to, element }) {
    const start = entries.get(from);
    const end = entries.get(to);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const inset = Math.min(cardWidth / (2 * Math.abs(dx)), cardHeight / (2 * Math.abs(dy)));
    element.hidden = inset >= 0.5;
    if (element.hidden) return;
    element.style.left = `${start.x + cardWidth / 2 + dx * inset}px`;
    element.style.top = `${start.y + cardHeight / 2 + dy * inset}px`;
    element.style.width = `${Math.hypot(dx, dy) * (1 - 2 * inset)}px`;
    element.style.setProperty("--line-angle", `${Math.atan2(dy, dx)}rad`);
  }

  function labelConnection({ from, to, type, element }) {
    const separator = type === "arrow" ? " → " : " ↔ ";
    element.dataset.style = type;
    element.setAttribute("aria-label", `${cards.get(from).name}${separator}${cards.get(to).name} ${connectionStyles[type]}`);
  }

  function addConnection(from, to, type) {
    if (from === to || !entries.has(from) || !entries.has(to)) return;
    const id = connectionId(from, to);
    if (connections.has(id)) return connections.get(id);
    const element = document.createElement("button");
    element.type = "button";
    element.className = "connection-line";
    element.dataset.connection = id;
    element.setAttribute("aria-pressed", "false");
    const connection = { from, to, type, element };
    connections.set(id, connection);
    connectionLayer.append(element);
    labelConnection(connection);
    positionConnection(connection);
    return connection;
  }

  function selectConnection(connection) {
    selectedConnection?.element.setAttribute("aria-pressed", "false");
    selectedConnection = connection;
    if (connection) {
      entries.get(selectedKey)?.button.setAttribute("aria-pressed", "false");
      selectedKey = null;
      connection.element.setAttribute("aria-pressed", "true");
    }
    updateToolbar();
  }

  function deleteConnection(connection) {
    connections.delete(connectionId(connection.from, connection.to));
    connection.element.remove();
    if (connection === selectedConnection) selectConnection(null);
  }

  function removeConnection(connection) {
    if (!connection) return;
    deleteConnection(connection);
    connectButton.focus({ preventScroll: true });
    saveLayout();
  }

  function setConnectionStart(key) {
    entries.get(connectionStart)?.button.classList.remove("is-connection-start");
    connectionStart = key;
    entries.get(key)?.button.classList.add("is-connection-start");
    connectionInstructions.textContent = key
      ? `${cards.get(key).name}에서 이어 줄 카드를 선택하세요.`
      : "연결을 시작할 카드를 선택하세요.";
  }

  function setConnectionMode(enabled) {
    connecting = enabled;
    connectButton.setAttribute("aria-pressed", String(enabled));
    viewport.classList.toggle("is-connecting", enabled);
    boardInstructions.hidden = enabled;
    connectionInstructions.hidden = !enabled;
    setConnectionStart(null);
  }

  function connectTo(key, keyboard) {
    if (!connectionStart || connectionStart === key) {
      setConnectionStart(connectionStart === key ? null : key);
      return;
    }
    const connection = addConnection(connectionStart, key, "solid");
    setConnectionMode(false);
    selectConnection(connection);
    if (keyboard) connectionStyle.focus({ preventScroll: true });
    saveLayout();
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function viewSize() {
    const bounds = viewport.getBoundingClientRect();
    const scale = bounds.width / referenceWidth * zoom / 100;
    return { width: bounds.width / scale, height: bounds.height / scale, scale };
  }

  function renderCamera() {
    const { width, height, scale } = viewSize();
    const limitX = Math.min(width, boardWidth) / 2;
    const limitY = Math.min(height, boardHeight) / 2;
    camera.x = clamp(camera.x, limitX, boardWidth - limitX);
    camera.y = clamp(camera.y, limitY, boardHeight - limitY);
    const tx = (width / 2 - camera.x) * scale;
    const ty = (height / 2 - camera.y) * scale;
    board.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    board.style.setProperty("--view-scale", scale);
  }

  function updateZoom() {
    zoomLevel.value = `${zoom}%`;
    zoomOut.disabled = zoom === minZoom;
    zoomIn.disabled = zoom === maxZoom;
  }

  function setZoom(nextZoom) {
    zoom = clamp(nextZoom, minZoom, maxZoom);
    renderCamera();
    updateZoom();
    saveLayout();
  }

  function fitBoard() {
    if (entries.size === 0) {
      camera.x = boardWidth / 2;
      camera.y = boardHeight / 2;
      setZoom(100);
      return;
    }
    const items = [...entries.values()];
    const left = Math.min(...items.map(({ x }) => x));
    const right = Math.max(...items.map(({ x }) => x)) + cardWidth;
    const top = Math.min(...items.map(({ y }) => y));
    const bottom = Math.max(...items.map(({ y }) => y)) + cardHeight;
    const { width, height } = viewSize();
    const fit = Math.min(100, width * zoom / (right - left + 48), height * zoom / (bottom - top + 48));
    camera.x = (left + right) / 2;
    camera.y = (top + bottom) / 2;
    setZoom(Math.floor(fit / 25) * 25);
  }

  function revealCard({ x, y }) {
    const { width, height } = viewSize();
    camera.x += Math.min(0, x - camera.x + width / 2) + Math.max(0, x + cardWidth - camera.x - width / 2);
    camera.y += Math.min(0, y - camera.y + height / 2) + Math.max(0, y + cardHeight - camera.y - height / 2);
    renderCamera();
  }

  function setPosition(entry, x, y) {
    entry.x = clamp(x, 0, boardWidth - cardWidth);
    entry.y = clamp(y, 0, boardHeight - cardHeight);
    entry.card.style.left = `${entry.x}px`;
    entry.card.style.top = `${entry.y}px`;
    const key = entry.card.dataset.key;
    for (const connection of connections.values()) {
      if (connection.from === key || connection.to === key) positionConnection(connection);
    }
  }

  function addCard(key, x, y) {
    const card = document.createElement("div");
    card.className = "placed-card";
    card.dataset.key = key;
    card.style.zIndex = ++layer;
    const button = makeCard(key, "board-card");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-keyshortcuts", "Enter");
    const info = document.createElement("button");
    info.type = "button";
    info.className = "card-detail-button";
    const infoLabel = `${cards.get(key).name} 세부 보기`;
    info.setAttribute("aria-label", infoLabel);
    info.setAttribute("aria-haspopup", "dialog");
    info.title = infoLabel;
    const icon = document.createElement("span");
    icon.textContent = "i";
    icon.setAttribute("aria-hidden", "true");
    info.append(icon);
    card.append(button, info);

    const entry = { card, button };
    setPosition(entry, x, y);
    entries.set(key, entry);
    board.append(card);
    updateLibraryCard(key, true);
    return entry;
  }

  function addAtNextPosition(key) {
    const { width, height } = viewSize();
    const left = Math.max(0, camera.x - width / 2);
    const top = Math.max(0, camera.y - height / 2);
    const right = Math.min(boardWidth, camera.x + width / 2);
    const bottom = Math.min(boardHeight, camera.y + height / 2);
    const items = [...entries.values()];
    for (let y = top + 12; y + cardHeight <= bottom; y += cardHeight + 16) {
      for (let x = left + 12; x + cardWidth <= right; x += cardWidth + 16) {
        if (!items.some((entry) => Math.abs(entry.x - x) < cardWidth + 8 && Math.abs(entry.y - y) < cardHeight + 8)) {
          return addCard(key, x, y);
        }
      }
    }
    return addCard(key, camera.x - cardWidth / 2, camera.y - cardHeight / 2);
  }

  function selectCard(key) {
    selectedConnection?.element.setAttribute("aria-pressed", "false");
    selectedConnection = null;
    entries.get(selectedKey)?.button.setAttribute("aria-pressed", "false");
    const entry = entries.get(key);
    entry.button.setAttribute("aria-pressed", "true");
    entry.card.style.zIndex = ++layer;
    entries.delete(key);
    entries.set(key, entry);
    selectedKey = key;
    updateToolbar();
  }

  function makeSlide(number) {
    return { name: `슬라이드 ${number}`, cards: [], connections: [], view: { ...defaultView } };
  }

  function loadSlides() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved?.version === layoutVersion && Array.isArray(saved.slides) && saved.slides.length) {
        slides = saved.slides.slice(0, maxSlides).map((item, index) => ({
          name: (typeof item?.name === "string" && item.name.trim()) || makeSlide(index + 1).name,
          cards: Array.isArray(item?.cards) ? item.cards : [],
          connections: Array.isArray(item?.connections) ? item.connections : [],
          view: item?.view,
        }));
        if (Number.isInteger(saved.activeIndex) && slides[saved.activeIndex]) activeIndex = saved.activeIndex;
      } else if (saved?.version === 2) {
        slides[0].cards = Array.isArray(saved.cards) ? saved.cards : [];
        slides[0].view = saved.view;
      } else if (Array.isArray(saved)) {
        slides[0].cards = saved
          .filter((item) => Number.isFinite(item?.x) && Number.isFinite(item.y))
          .map(({ key, x, y }) => ({
            key,
            x: (boardWidth - referenceWidth) / 2 + x * (referenceWidth - cardWidth),
            y: (boardHeight - referenceHeight) / 2 + y * (referenceHeight - cardHeight),
          }));
      }
    } catch {
      saveError.hidden = false;
    }
  }

  function renderSlideTabs() {
    slideTabs.replaceChildren(...slides.map((slide, index) => {
      const button = document.createElement("button");
      button.id = `slide-tab-${index + 1}`;
      button.type = "button";
      button.dataset.slideIndex = index;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", workspace.id);
      button.setAttribute("aria-selected", String(index === activeIndex));
      button.tabIndex = index === activeIndex ? 0 : -1;
      button.textContent = slide.name;
      button.title = slide.name;
      return button;
    }));
    workspace.setAttribute("aria-labelledby", `slide-tab-${activeIndex + 1}`);
    boardTitle.textContent = slides[activeIndex].name;
    addSlideButton.disabled = slides.length >= maxSlides;
    addSlideButton.title = addSlideButton.disabled ? "슬라이드는 최대 3개입니다." : "슬라이드 추가";
  }

  function restoreSlide() {
    const { cards: items, connections: links, view } = slides[activeIndex];
    setConnectionMode(false);
    entries.clear();
    connections.clear();
    connectionLayer.replaceChildren();
    board.replaceChildren(connectionLayer);
    selectedKey = null;
    selectedConnection = null;
    layer = 0;
    suppressClick = null;
    for (const item of items) {
      if (cards.has(item?.key) && !entries.has(item.key) && Number.isFinite(item.x) && Number.isFinite(item.y)) {
        addCard(item.key, item.x, item.y);
      }
    }
    for (const link of links) {
      if (link && Object.hasOwn(connectionStyles, link.type)) addConnection(link.from, link.to, link.type);
    }
    for (const button of list.children) setPlacedBadge(button, entries.has(button.dataset.key));
    camera.x = Number.isFinite(view?.x) ? view.x : defaultView.x;
    camera.y = Number.isFinite(view?.y) ? view.y : defaultView.y;
    zoom = Number.isFinite(view?.zoom) ? clamp(view.zoom, minZoom, maxZoom) : defaultView.zoom;
    renderCamera();
    updateZoom();
    updateToolbar();
  }

  function captureSlide() {
    const slide = slides[activeIndex];
    slide.cards = [...entries].map(([key, { x, y }]) => ({ key, x, y }));
    slide.connections = [...connections.values()].map(({ from, to, type }) => ({ from, to, type }));
    slide.view = { ...camera, zoom };
  }

  function saveLayout() {
    captureSlide();
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: layoutVersion, activeIndex, slides }));
      saveError.hidden = true;
    } catch {
      saveError.hidden = false;
    }
  }

  function switchSlide(index) {
    if (drag || index === activeIndex || !slides[index]) return;
    captureSlide();
    activeIndex = index;
    restoreSlide();
    renderSlideTabs();
    slideTabs.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
    saveLayout();
  }

  function removeCard(key) {
    for (const connection of connections.values()) {
      if (connection.from === key || connection.to === key) deleteConnection(connection);
    }
    if (connectionStart === key) setConnectionStart(null);
    entries.get(key).card.remove();
    entries.delete(key);
    updateLibraryCard(key, false);
    const nextKey = [...entries.keys()].at(-1);
    if (nextKey) {
      selectCard(nextKey);
      const next = entries.get(nextKey);
      revealCard(next);
      next.button.focus({ preventScroll: true });
    } else {
      selectedKey = null;
      updateToolbar();
      types.querySelector('[aria-pressed="true"]').focus();
    }
    saveLayout();
  }

  function openDetails(key) {
    if (!key || details.open) return;
    const { set, name, image, groupName, scramble, algorithms } = cards.get(key);
    details.querySelector("#details-title").textContent = name;
    details.querySelector("#details-group").textContent = [set.toUpperCase(), groupName].filter(Boolean).join(" / ");
    const diagram = details.querySelector("#details-image");
    diagram.src = image;
    diagram.alt = `${name} 도해`;
    details.querySelector("#details-setup").textContent = scramble || "-";
    const lines = (algorithms.length ? algorithms : ["-"]).map((algorithm) => {
      const line = document.createElement("li");
      line.textContent = algorithm;
      return line;
    });
    details.querySelector("#details-algorithms").replaceChildren(...lines);
    details.showModal();
  }

  function beginDrag(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const button = event.target.closest(".case-card");
    if (!button && (event.currentTarget !== viewport || event.target.closest(".placed-card, .connection-line"))) return;
    if (connecting && button?.classList.contains("board-card")) return;
    suppressClick = null;
    const start = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
    if (!button) {
      drag = { ...start, pan: true, originalX: camera.x, originalY: camera.y };
      viewport.setPointerCapture(event.pointerId);
      return;
    }
    const rect = button.getBoundingClientRect();
    const key = button.dataset.key;
    const fromBoard = button.classList.contains("board-card");
    const entry = fromBoard ? entries.get(key) : null;
    drag = {
      ...start, button, key, entry,
      offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top,
      originalX: entry?.x, originalY: entry?.y,
      preview: null,
    };
    button.setPointerCapture(event.pointerId);
  }

  function moveAtPointer(entry, event, offsetX, offsetY) {
    const rect = board.getBoundingClientRect();
    const scale = rect.width / boardWidth;
    setPosition(
      entry,
      (event.clientX - rect.left - (offsetX ?? cardWidth * scale / 2)) / scale,
      (event.clientY - rect.top - (offsetY ?? cardHeight * scale / 2)) / scale,
    );
  }

  function overBoard(event) {
    return [board.getBoundingClientRect(), viewport.getBoundingClientRect()].every(({ left, top, right, bottom }) =>
      event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom,
    );
  }

  function moveDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
      drag.moved = true;
      if (drag.pan) {
        viewport.classList.add("is-panning");
      } else if (drag.entry) {
        selectCard(drag.key);
      } else {
        drag.preview = makeCard(drag.key, "library-card drag-preview");
        drag.preview.tabIndex = -1;
        drag.preview.setAttribute("aria-hidden", "true");
        document.body.append(drag.preview);
      }
    }
    if (drag.pan) {
      const { scale } = viewSize();
      camera.x = drag.originalX - (event.clientX - drag.startX) / scale;
      camera.y = drag.originalY - (event.clientY - drag.startY) / scale;
      renderCamera();
    } else if (drag.entry) {
      moveAtPointer(drag.entry, event, drag.offsetX, drag.offsetY);
    } else {
      drag.preview.style.left = `${event.clientX}px`;
      drag.preview.style.top = `${event.clientY}px`;
      viewport.classList.toggle("is-drop-target", overBoard(event));
    }
  }

  function finishDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;
    const { button, key, entry, moved, preview, originalX, originalY, pan } = drag;
    const cancelled = event.type === "pointercancel";
    if (pan) {
      if (moved && cancelled) {
        camera.x = originalX;
        camera.y = originalY;
        renderCamera();
      } else if (moved) {
        saveLayout();
      }
      viewport.classList.remove("is-panning");
      drag = null;
      return;
    }
    if (moved) {
      suppressClick = button;
      if (entry) {
        if (cancelled) setPosition(entry, originalX, originalY);
        else saveLayout();
      } else if (!cancelled && overBoard(event)) {
        const placed = entries.get(key) || addCard(key, 0, 0);
        moveAtPointer(placed, event);
        selectCard(key);
        saveLayout();
      }
    }
    viewport.classList.remove("is-drop-target");
    preview?.remove();
    drag = null;
  }

  slideTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-slide-index]");
    if (button) switchSlide(Number(button.dataset.slideIndex));
  });
  slideTabs.addEventListener("keydown", (event) => {
    const targets = {
      ArrowLeft: (activeIndex + slides.length - 1) % slides.length,
      ArrowRight: (activeIndex + 1) % slides.length,
      Home: 0,
      End: slides.length - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    switchSlide(targets[event.key]);
  });
  addSlideButton.addEventListener("click", () => {
    if (drag || slides.length >= maxSlides) return;
    slides.push(makeSlide(slides.length + 1));
    switchSlide(slides.length - 1);
  });
  renameSlideButton.addEventListener("click", () => {
    if (drag) return;
    nameInput.value = slides[activeIndex].name;
    nameDialog.showModal();
    nameInput.select();
  });
  document.getElementById("cancel-slide-name").addEventListener("click", () => nameDialog.close());
  nameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    slides[activeIndex].name = nameInput.value.trim();
    renderSlideTabs();
    saveLayout();
    nameDialog.close();
  });

  types.addEventListener("click", (event) => {
    const button = event.target.closest("[data-set]");
    if (!button || currentSet === button.dataset.set) return;
    types.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    currentSet = button.dataset.set;
    search.value = "";
    renderList();
  });
  search.addEventListener("input", renderList);

  viewport.addEventListener("pointerdown", beginDrag);
  list.addEventListener("pointerdown", beginDrag);
  for (const region of [board, list]) {
    region.addEventListener("click", (event) => {
      const line = event.target.closest(".connection-line");
      if (line) {
        setConnectionMode(false);
        selectConnection(connections.get(line.dataset.connection));
        return;
      }
      const info = event.target.closest(".card-detail-button");
      if (info) {
        openDetails(info.closest(".placed-card").dataset.key);
        return;
      }
      const button = event.target.closest(".case-card");
      if (!button || (event.detail && suppressClick === button)) return;
      const key = button.dataset.key;
      if (region === board && connecting) {
        connectTo(key, event.detail === 0);
        return;
      }
      if (!entries.has(key)) addAtNextPosition(key);
      selectCard(key);
      if (region === list) revealCard(entries.get(key));
      saveLayout();
    });
  }
  document.addEventListener("pointermove", moveDrag);
  document.addEventListener("pointerup", finishDrag);
  document.addEventListener("pointercancel", finishDrag);
  zoomOut.addEventListener("click", () => setZoom(zoom - 25));
  zoomIn.addEventListener("click", () => setZoom(zoom + 25));
  zoomFit.addEventListener("click", fitBoard);
  removeButton.addEventListener("click", () => removeCard(selectedKey));
  connectButton.addEventListener("click", () => {
    if (drag) return;
    selectConnection(null);
    suppressClick = null;
    setConnectionMode(!connecting);
  });
  connectionStyle.addEventListener("change", () => {
    selectedConnection.type = connectionStyle.value;
    labelConnection(selectedConnection);
    updateToolbar();
    saveLayout();
  });
  reverseConnectionButton.addEventListener("click", () => {
    const connection = selectedConnection;
    [connection.from, connection.to] = [connection.to, connection.from];
    labelConnection(connection);
    positionConnection(connection);
    saveLayout();
  });
  removeConnectionButton.addEventListener("click", () => removeConnection(selectedConnection));
  viewport.closest(".board-panel").addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || (!connecting && !selectedConnection)) return;
    setConnectionMode(false);
    selectConnection(null);
    connectButton.focus({ preventScroll: true });
  });

  board.addEventListener("dblclick", (event) => {
    if (!connecting) openDetails(event.target.closest(".board-card")?.dataset.key);
  });
  board.addEventListener("focusin", (event) => {
    if (!event.target.matches(":focus-visible")) return;
    const key = event.target.closest(".placed-card")?.dataset.key;
    if (key) {
      revealCard(entries.get(key));
    } else {
      const connection = connections.get(event.target.dataset.connection);
      if (connection) {
        const start = entries.get(connection.from);
        const end = entries.get(connection.to);
        revealCard({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 });
      }
    }
  });
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  viewport.addEventListener("keydown", (event) => {
    if (event.target !== viewport || !Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    const [dx, dy] = directions[event.key];
    const step = 48 / viewSize().scale;
    camera.x += dx * step;
    camera.y += dy * step;
    renderCamera();
    saveLayout();
  });
  board.addEventListener("keydown", (event) => {
    const connection = connections.get(event.target.dataset.connection);
    const key = event.target.dataset.key;
    if (connection && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      removeConnection(connection);
      return;
    }
    if (!key) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeCard(key);
    } else if (event.key === "Enter" && !connecting) {
      event.preventDefault();
      openDetails(key);
    } else if (Object.hasOwn(directions, event.key)) {
      event.preventDefault();
      const [dx, dy] = directions[event.key];
      const entry = entries.get(key);
      const step = event.shiftKey ? 64 : 8;
      selectCard(key);
      setPosition(entry, entry.x + dx * step, entry.y + dy * step);
      revealCard(entry);
      saveLayout();
    }
  });

  loadSlides();
  restoreSlide();
  renderList();
  renderSlideTabs();
  new ResizeObserver(renderCamera).observe(viewport);
})();
