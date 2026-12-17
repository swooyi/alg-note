window.AlgNoteSlidePage = (root, pageData, shared, getTitle) => {
  const events = new AbortController();
  const get = id => root.querySelector(`[data-control="${id}"]`) || document.getElementById(id);
  function on(target, type, handler, options = {}) {
    target.addEventListener(type, handler, { ...(typeof options === "boolean" ? { capture: options } : options), signal: events.signal });
  }
  const isActive = () => shared.active === controller;
  const referenceWidth = 1000;
  const referenceHeight = referenceWidth * 9 / 16;
  const boardWidth = referenceWidth * 3;
  const boardHeight = referenceHeight * 3;
  let cardWidth = 150;
  let cardHeight = 120;
  const minZoom = 25;
  const maxZoom = 250;
  const defaultView = { x: boardWidth / 2, y: boardHeight / 2, zoom: 100 };
  const connectionStyles = { solid: "기본선", arrow: "화살표", dashed: "점선" };
  const entries = new Map();
  const cards = shared.cards;
  const connections = new Map();
  const datasets = shared.datasets;
  const filters = shared.filters;
  const bookmarks = shared.bookmarks;
  const recognitionList = value => (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean).map(String);
  const bookmarkLabels = { "red-sun": "☀ 빨간 해", "green-moon": "☾ 초록 달", "yellow-star": "★ 노란 별", "blue-cloud": "☁ 파란 구름" };
  window.AlgNoteLocale = { labels: { bookmarkRedSun: "빨간 해", bookmarkGreenMoon: "초록 달", bookmarkYellowStar: "노란 별", bookmarkBlueCloud: "파란 구름" } };
  const sets = new Map();
  let setDrag = null;
  let cardResizeDrag = null;
  let editingSet = null;
  const history = [];
  let historyIndex = -1;
  let restoringHistory = false;
  const undoButton = get("undo");
  const redoButton = get("redo");
  const setPalette = get("set-palette");
  const setColor = get("set-color");
  const paletteColors = [
    ["보라", "#dcd0f5"], ["파랑", "#a9ceef"], ["민트", "#a5d6c8"], ["초록", "#bfdaa4"],
    ["노랑", "#f2dc91"], ["주황", "#efbc91"], ["분홍", "#edb4cf"], ["회색", "#c8ced8"],
  ];
  const groupFilter = get("group-filter");
  const notationButton = get("show-notation");
  let selectedSetId = null;
  let wheelZoomActive = false;
  const setDialog = get("set-dialog");
  const nameDialog = get("slide-name-dialog");
  const boardTitle = get("board-title");
  const viewport = get("board-viewport");
  const board = get("board");
  const connectionLayer = get("connection-layer");
  const connectButton = get("connect-cards");
  const connectionEditor = get("connection-editor");
  const connectionStyle = get("connection-style");
  const reverseConnectionButton = get("reverse-connection");
  const removeConnectionButton = get("remove-connection");
  const boardInstructions = get("board-instructions");
  const connectionInstructions = get("connection-instructions");
  const empty = get("board-empty");
  const count = get("card-count");
  const zoomOut = get("zoom-out");
  const zoomIn = get("zoom-in");
  const zoomFit = get("zoom-fit");
  const zoomLevel = get("zoom-level");
  const details = get("card-details");
  const removeButton = get("remove-card");
  const saveError = get("save-error");
  const types = get("card-types");
  const search = get("card-search");
  const list = get("card-list");
  const noCards = get("no-cards");
  const camera = { x: defaultView.x, y: defaultView.y };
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
    if (className === "board-card") {
      const notation = document.createElement("span");
      notation.className = "board-notation";
      const item = cards.get(key);
      for (const [title, value] of [["setup", item.scramble || "-"], ["alg", item.algorithms[0] || "-"]]) {
        const line = document.createElement("span"), caption = document.createElement("b");
        caption.textContent = title;
        line.className = `notation-card notation-${title}`;
        const text = document.createElement("span");
        text.textContent = value;
        line.append(caption, text);
        notation.append(line);
      }
      button.append(notation);
    }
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
    if (!button?.matches(".library-card")) return;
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
    const dataset = datasets.get(shared.currentSet);
    const matches = [];
    const nodes = [];
    for (const group of dataset.groups) {
      if (filters.group.size && !filters.group.has(group.id)) continue;
      const items = group.caseIds.map(id => cards.get(`${shared.currentSet}:${id}`))
        .filter(item => item && searchText(item.name).includes(query)
          && (!filters.recognition.size || recognitionList(item.tags?.recognition).some(value => filters.recognition.has(value)))
          && (!filters.bookmark.size || filters.bookmark.has(bookmarks.get(item.key))));
      if (!items.length) continue;
      const heading = document.createElement("h3");
      heading.className = "library-group";
      heading.textContent = group.name;
      nodes.push(heading, ...items.map(({ key }) => {
        const item = document.createElement("div");
        item.className = "library-item";
        item.append(makeCard(key, "library-card"), makeDetailButton(key));
        return item;
      }));
      matches.push(...items);
    }
    list.replaceChildren(...nodes);
    list.hidden = matches.length === 0;
    noCards.hidden = matches.length > 0;
    list.scrollTo(0, 0);
    refreshSetIndicators();
  }

  function updateToolbar() {

    empty.hidden = entries.size > 0;
    count.textContent = `${entries.size}개`;
    removeButton.disabled = !selectedKey;
    removeButton.parentElement.hidden = !selectedKey;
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
    const startWidth = entryWidth(start), startHeight = entryHeight(start);
    const endWidth = entryWidth(end), endHeight = entryHeight(end);
    const dx = end.x + endWidth / 2 - start.x - startWidth / 2;
    const dy = end.y + endHeight / 2 - start.y - startHeight / 2;
    const inset = Math.min(startWidth / (2 * Math.abs(dx)), startHeight / (2 * Math.abs(dy)));
    const endInset = Math.min(endWidth / (2 * Math.abs(dx)), endHeight / (2 * Math.abs(dy)));
    element.hidden = inset + endInset >= 1;
    if (element.hidden) return;
    element.style.left = `${start.x + startWidth / 2 + dx * inset}px`;
    element.style.top = `${start.y + startHeight / 2 + dy * inset}px`;
    element.style.width = `${Math.hypot(dx, dy) * (1 - inset - endInset)}px`;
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
    const scale = shared.scaleWidth(viewport) / referenceWidth * zoom / 100;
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
    if (entries.size === 0 && sets.size === 0) {
      camera.x = boardWidth / 2;
      camera.y = boardHeight / 2;
      setZoom(100);
      return;
    }
    const items = [...entries.values()];
    const regions = [...sets.values()];
    const left = Math.min(...items.map(({ x }) => x), ...regions.map(set => set.x));
    const right = Math.max(...items.map(entry => entry.x + entryWidth(entry)), ...regions.map(set => set.x + set.width));
    const top = Math.min(...items.map(({ y }) => y), ...regions.map(set => set.y));
    const bottom = Math.max(...items.map(entry => entry.y + entryHeight(entry)), ...regions.map(set => set.y + set.height));
    const { width, height } = viewSize();
    const fit = Math.min(100, width * zoom / (right - left + 48), height * zoom / (bottom - top + 48));
    camera.x = (left + right) / 2;
    camera.y = (top + bottom) / 2;
    setZoom(Math.floor(fit / 25) * 25);
  }

  function revealCard(entry) {
    const { x, y } = entry;
    const { width, height } = viewSize();
    camera.x += Math.min(0, x - camera.x + width / 2) + Math.max(0, x + entryWidth(entry) - camera.x - width / 2);
    camera.y += Math.min(0, y - camera.y + height / 2) + Math.max(0, y + entryHeight(entry) - camera.y - height / 2);
    renderCamera();
  }

  function setPosition(entry, x, y) {
    entry.x = clamp(x, 0, boardWidth - entryWidth(entry));
    entry.y = clamp(y, 0, boardHeight - entryHeight(entry));
    entry.card.style.left = `${entry.x}px`;
    entry.card.style.top = `${entry.y}px`;

    const key = entry.card.dataset.key;
    for (const connection of connections.values()) {
      if (connection.from === key || connection.to === key) positionConnection(connection);
    }
  }

  function entryWidth(entry) { return entry.card.offsetWidth || cardWidth; }
  function entryHeight(entry) { return entry.card.offsetHeight || cardHeight; }
  function applyCardSize(entry) {
    if (entry.size) {
      entry.card.style.setProperty("--entry-width", `${clamp(entry.size.width, 180, boardWidth)}px`);
      entry.card.style.setProperty("--entry-height", `${clamp(entry.size.height, 120, boardHeight)}px`);
    } else {
      entry.card.style.removeProperty("--entry-width");
      entry.card.style.removeProperty("--entry-height");
    }
  }
  function refreshCardGeometry(entry) {
    setPosition(entry, entry.x, entry.y);
    for (const set of sets.values()) if (set.keys.includes(entry.card.dataset.key)) expandSet(set);
  }
  function mountCardResize(entry) {
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "card-resize";
    handle.textContent = "↘";
    handle.setAttribute("aria-label", "카드 크기 조절");
    handle.title = "카드 크기 조절: 끌기 또는 방향키, 두 번 클릭하면 자동 크기";
    entry.card.append(handle);
    on(handle, "pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag || setDrag || cardResizeDrag) return;
      event.preventDefault();
      event.stopPropagation();
      cardResizeDrag = { entry, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY,
        width: entryWidth(entry), height: entryHeight(entry), size: entry.size ? { ...entry.size } : null, x: entry.x, y: entry.y };
      handle.setPointerCapture(event.pointerId);
    });
    on(handle, "dblclick", event => {
      event.stopPropagation();
      entry.size = null;
      applyCardSize(entry);
      refreshCardGeometry(entry);
      saveLayout();
    });
    on(handle, "keydown", event => {
      if (!Object.hasOwn(directions, event.key)) return;
      event.preventDefault();event.stopPropagation();
      const [dx, dy] = directions[event.key];
      entry.size = { width: clamp(entryWidth(entry) + dx * 16, 180, boardWidth - entry.x), height: clamp(entryHeight(entry) + dy * 16, 120, boardHeight - entry.y) };
      applyCardSize(entry);refreshCardGeometry(entry);saveLayout();
    });
  }
  on(document, "pointermove", event => {
    if (cardResizeDrag?.pointerId !== event.pointerId) return;
    const { entry, clientX, clientY, width, height } = cardResizeDrag;
    entry.size = { width: clamp(width + (event.clientX - clientX) / viewSize().scale, 180, boardWidth - entry.x),
      height: clamp(height + (event.clientY - clientY) / viewSize().scale, 120, boardHeight - entry.y) };
    applyCardSize(entry);
    setPosition(entry, entry.x, entry.y);
  });
  for (const type of ["pointerup", "pointercancel"]) on(document, type, event => {
    if (cardResizeDrag?.pointerId !== event.pointerId) return;
    const { entry, size, x, y } = cardResizeDrag;
    if (type === "pointercancel") { entry.size = size; applyCardSize(entry);setPosition(entry, x, y); }
    else refreshCardGeometry(entry);
    cardResizeDrag = null;
    saveLayout();
  });

  function makeDetailButton(key) {
    const info = document.createElement("button");
    info.type = "button";
    info.className = "card-detail-button";
    info.dataset.key = key;
    const infoLabel = `${cards.get(key).name} 세부 보기`;
    info.setAttribute("aria-label", infoLabel);
    info.setAttribute("aria-haspopup", "dialog");
    info.title = infoLabel;
    const icon = document.createElement("span");
    icon.textContent = "i";
    icon.setAttribute("aria-hidden", "true");
    info.append(icon);
    return info;
  }

  function addCard(key, x, y, algorithm = cards.get(key).algorithms[0] || "-", size = null) {
    const card = document.createElement("div");
    card.className = "placed-card";
    card.dataset.key = key;
    card.style.zIndex = ++layer;
    const button = makeCard(key, "board-card");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-keyshortcuts", "Enter");
    const info = makeDetailButton(key);
    card.append(button, info);

    const entry = { card, button, size: size && Number.isFinite(size.width) && Number.isFinite(size.height) ? size : null, algorithm: cards.get(key).algorithms.includes(algorithm) ? algorithm : cards.get(key).algorithms[0] || "-" };
    button.querySelector(".notation-alg > span").textContent = entry.algorithm;
    entries.set(key, entry);
    board.append(card);
    applyCardSize(entry);
    mountCardResize(entry);
    setPosition(entry, x, y);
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
    const entry = addCard(key, 0, 0);
    const widthNeeded = entryWidth(entry), heightNeeded = entryHeight(entry);
    for (let y = top + 12; y + heightNeeded <= bottom; y += heightNeeded + 16) {
      for (let x = left + 12; x + widthNeeded <= right; x += widthNeeded + 16) {
        if (!items.some(item => x < item.x + entryWidth(item) + 8 && x + widthNeeded + 8 > item.x && y < item.y + entryHeight(item) + 8 && y + heightNeeded + 8 > item.y)) {
          setPosition(entry, x, y);
          return entry;
        }
      }
    }
    setPosition(entry, camera.x - widthNeeded / 2, camera.y - heightNeeded / 2);
    return entry;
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

  function updateTitle() { boardTitle.textContent = getTitle(); }

  function restoreSlide() {
    const { cards: items, connections: links, view } = pageData;
    setConnectionMode(false);
    sets.clear();
    setDrag = null;
    applyNotation(pageData.showNotation);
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
        addCard(item.key, item.x, item.y, item.algorithm, item.size);
      }
    }
    for (const item of pageData.sets || []) {
      if (!item || typeof item.id !== "string" || sets.has(item.id)) continue;
      const keys = (Array.isArray(item.keys) ? item.keys : []).filter(key => entries.has(key) && ![...sets.values()].some(set => set.keys.includes(key)));
      if (![item.x, item.y, item.width, item.height].every(Number.isFinite)) continue;
      const set = { ...item, keys, title: String(item.title || "SET"), color: /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : "#dcd0f5" };
      set.width = clamp(set.width, 180, boardWidth);
      set.height = clamp(set.height, 100, boardHeight);
      set.x = clamp(set.x, 0, boardWidth - set.width);
      set.y = clamp(set.y, 0, boardHeight - set.height);
      sets.set(set.id, set);
      mountSet(set);
    }
    selectSet();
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
    refreshSetIndicators();
  }

  function captureSlide() {
    const slide = pageData;
    slide.cards = [...entries].map(([key, { x, y, algorithm, size }]) => ({ key, x, y, algorithm, size }));
    slide.connections = [...connections.values()].map(({ from, to, type }) => ({ from, to, type }));
    slide.view = { ...camera, zoom };
    slide.sets = [...sets.values()].map(({ id, title, color, keys, x, y, width, height }) => ({ id, title, color, keys, x, y, width, height }));
    slide.showNotation = notationButton.getAttribute("aria-pressed") === "true";
  }

  function saveLayout() {
    refreshSetIndicators();
    captureSlide();
    if (!restoringHistory) recordHistory();
    shared.save();
  }

  function historySignature(snapshot) {
    return JSON.stringify({
      showNotation: snapshot.showNotation,
      cards: [...snapshot.cards].sort((a, b) => a.key.localeCompare(b.key)),
      connections: [...snapshot.connections].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      sets: [...(snapshot.sets || [])].map(set => ({ ...set, keys: [...set.keys].sort() })).sort((a, b) => a.id.localeCompare(b.id)),
    });
  }

  function updateHistoryButtons() {
    undoButton.disabled = historyIndex <= 0;
    redoButton.disabled = historyIndex >= history.length - 1;
  }

  function recordHistory() {
    const snapshot = JSON.parse(JSON.stringify(pageData));
    if (historyIndex >= 0 && historySignature(history[historyIndex]) === historySignature(snapshot)) {
      history[historyIndex] = snapshot;
    } else {
      history.splice(historyIndex + 1);
      history.push(snapshot);
      if (history.length > 51) history.shift();
      historyIndex = history.length - 1;
    }
    updateHistoryButtons();
  }

  function travelHistory(direction) {
    if (drag || setDrag || cardResizeDrag || setDialog.open || nameDialog.open || details.open) return;
    const nextIndex = historyIndex + direction;
    if (!history[nextIndex]) return;
    historyIndex = nextIndex;
    const snapshot = JSON.parse(JSON.stringify(history[historyIndex]));
    Object.assign(pageData, snapshot);
    restoringHistory = true;
    restoreSlide();
    updateTitle();
    renderList();
    saveLayout();
    restoringHistory = false;
    updateHistoryButtons();
  }

  on(undoButton, "click", () => travelHistory(-1));
  on(redoButton, "click", () => travelHistory(1));
  on(document, "keydown", event => {
    if (!isActive()) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.target.closest("input, textarea, select, [contenteditable='true'], dialog")) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    travelHistory(key === "y" || event.shiftKey ? 1 : -1);
  });

  function removeCard(key) {
    for (const connection of connections.values()) {
      if (connection.from === key || connection.to === key) deleteConnection(connection);
    }
    if (connectionStart === key) setConnectionStart(null);
    entries.get(key).card.remove();
    entries.delete(key);
    for (const set of sets.values()) set.keys = set.keys.filter(member => member !== key);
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

  on(get("open-case-detail"), "click", () => {
    const key = get("details-image").dataset.caseKey;
    const [dataset, caseId] = key.split(":");
    const hash = new URLSearchParams({ dataset, case: caseId, open: String(Date.now()) });
    const target = window.open(`./index.html#${hash}`, "alg-note-main");
    target?.focus();
  });

  function openDetails(key, refresh = false) {
    if (!key || (details.open && !refresh)) return;
    const { set, name, image, groupName, scramble, algorithms } = cards.get(key);
    get("details-title").textContent = name;
    get("details-group").textContent = [set.toUpperCase(), groupName].filter(Boolean).join(" / ");
    const diagram = get("details-image");
    diagram.src = image;
    diagram.dataset.caseKey = key;
    diagram.alt = `${name} 도해`;
    get("details-setup").textContent = scramble || "-";
    const lines = (algorithms.length ? algorithms : ["-"]).map((algorithm) => {
      const line = document.createElement("li");
      const label = document.createElement("label"), input = document.createElement("input"), text = document.createElement("span");
      input.type = "radio";
      input.name = `display-algorithm-${root.dataset.pageIndex}`;
      input.checked = algorithm === entries.get(key)?.algorithm;
      text.textContent = algorithm;
      on(input, "change", () => {
        const entry = entries.get(key);
        if (!entry) return;
        entry.algorithm = algorithm;
        entry.button.querySelector(".notation-alg > span").textContent = algorithm;
        refreshCardGeometry(entry);
        saveLayout();
      });
      label.append(input, text);
      line.append(label);
      return line;
    });
    get("details-algorithms").replaceChildren(...lines);
    if (!details.open) details.showModal();
  }

  function beginDrag(event) {
    if (event.currentTarget === list && !isActive()) return;
    if (event.target.closest(".board-set, .board-notation, .card-resize, .card-detail-button") || setDrag || cardResizeDrag) return;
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
      (event.clientX - rect.left - (offsetX ?? entryWidth(entry) * scale / 2)) / scale,
      (event.clientY - rect.top - (offsetY ?? entryHeight(entry) * scale / 2)) / scale,
    );
  }

  function overBoard(event) {
    if (document.elementFromPoint(event.clientX, event.clientY)?.closest("#card-library")) return false;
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
        else { updateSetMembership(key); saveLayout(); }
      } else if (!cancelled && overBoard(event)) {
        const placed = entries.get(key) || addCard(key, 0, 0);
        moveAtPointer(placed, event);
        selectCard(key);
        updateSetMembership(key);
        saveLayout();
      } else if (!cancelled) {
        shared.dropOnPage(key, event);
      }
    }
    viewport.classList.remove("is-drop-target");
    preview?.remove();
    drag = null;
  }

  on(types, "click", (event) => {
    if (!isActive()) return;
    const button = event.target.closest("[data-set]");
    if (!button || shared.currentSet === button.dataset.set) return;
    types.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    shared.currentSet = button.dataset.set;
    renderGroupFilter();
    search.value = "";
    renderList();
  });
  on(search, "input", () => { if (isActive()) renderList(); });

  function setWheelZoomActive(active) {
    wheelZoomActive = active;
    viewport.classList.toggle("wheel-zoom-active", active);
  }
  on(document, "pointerdown", event => setWheelZoomActive(viewport.contains(event.target)));
  on(document, "keydown", event => {
    if (event.key === "Escape") setWheelZoomActive(false);
  });
  on(window, "blur", () => setWheelZoomActive(false));
  on(viewport, "wheel", event => {
    if (!wheelZoomActive || event.target.closest(".board-notation") || drag || setDrag || cardResizeDrag || setDialog.open || details.open) return;
    if (!event.deltaY) return;
    event.preventDefault();
    const bounds = viewport.getBoundingClientRect();
    const { scale } = viewSize();
    const offsetX = event.clientX - bounds.left - bounds.width / 2;
    const offsetY = event.clientY - bounds.top - bounds.height / 2;
    const worldX = camera.x + offsetX / scale;
    const worldY = camera.y + offsetY / scale;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1);
    const nextZoom = clamp(Math.round(zoom * Math.exp(-delta * 0.0015)), minZoom, maxZoom);
    const nextScale = scale * nextZoom / zoom;
    camera.x = worldX - offsetX / nextScale;
    camera.y = worldY - offsetY / nextScale;
    setZoom(nextZoom);
  }, { passive: false });

  on(viewport, "pointerdown", beginDrag);
  on(list, "pointerdown", beginDrag);
  for (const region of [board, list]) {
    on(region, "click", (event) => {
      if (region === list && !isActive()) return;
      const line = event.target.closest(".connection-line");
      if (line) {
        setConnectionMode(false);
        selectConnection(connections.get(line.dataset.connection));
        return;
      }
      const info = event.target.closest(".card-detail-button");
      if (info) {
        openDetails(info.dataset.key);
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
  on(document, "pointermove", moveDrag);
  on(document, "pointerup", finishDrag);
  on(document, "pointercancel", finishDrag);
  on(document, "lostpointercapture", event => {
    if (drag?.pointerId === event.pointerId) finishDrag({ pointerId: event.pointerId, type: "pointercancel" });
  });
  on(document, "keydown", event => {
    if (event.key !== "Escape" || !drag) return;
    event.preventDefault();
    finishDrag({ pointerId: drag.pointerId, type: "pointercancel" });
  });
  on(window, "blur", () => {
    if (drag) finishDrag({ pointerId: drag.pointerId, type: "pointercancel" });
  });
  on(zoomOut, "click", () => setZoom(zoom - 25));
  on(zoomIn, "click", () => setZoom(zoom + 25));
  on(zoomFit, "click", fitBoard);
  on(removeButton, "click", () => removeCard(selectedKey));
  on(connectButton, "click", () => {
    if (drag) return;
    selectConnection(null);
    suppressClick = null;
    setConnectionMode(!connecting);
  });
  on(connectionStyle, "change", () => {
    selectedConnection.type = connectionStyle.value;
    labelConnection(selectedConnection);
    updateToolbar();
    saveLayout();
  });
  on(reverseConnectionButton, "click", () => {
    const connection = selectedConnection;
    [connection.from, connection.to] = [connection.to, connection.from];
    labelConnection(connection);
    positionConnection(connection);
    saveLayout();
  });
  on(removeConnectionButton, "click", () => removeConnection(selectedConnection));
  on(viewport.closest(".board-panel"), "keydown", (event) => {
    if (event.key !== "Escape" || (!connecting && !selectedConnection)) return;
    setConnectionMode(false);
    selectConnection(null);
    connectButton.focus({ preventScroll: true });
  });

  on(board, "dblclick", (event) => {
    if (!connecting) openDetails(event.target.closest(".board-card")?.dataset.key);
  });
  on(board, "focusin", (event) => {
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
  on(viewport, "keydown", (event) => {
    if (event.target !== viewport || !Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    const [dx, dy] = directions[event.key];
    const step = 48 / viewSize().scale;
    camera.x += dx * step;
    camera.y += dy * step;
    renderCamera();
    saveLayout();
  });
  on(board, "keydown", (event) => {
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
      updateSetMembership(key);
      revealCard(entry);
      saveLayout();
    }
  });

  function loadPersonalFilters() {
    for (const [set, dataset] of datasets) {
      let personal = {};
      try { personal = JSON.parse(localStorage.getItem(`algNote.personal.${dataset.puzzle}:${dataset.algset}`)) || {}; } catch {}
      for (const item of dataset.cases) {
        const key = `${set}:${item.id}`;
        const mark = personal.bookmarks?.[item.id] || (personal.favorites?.includes(item.id) ? "yellow-star" : null);
        bookmarks.set(key, mark);
        const edit = personal.edits?.[item.id];
        const card = cards.get(key);
        card.tags = { ...item.tags };
        if (edit && Object.hasOwn(edit, "recognition")) card.tags.recognition = recognitionList(edit.recognition);
      }
    }
  }

  function renderGroupFilter(restore = true) {
    if (restore) {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(`algNote.slideFilters.${shared.currentSet}`)) || {}; } catch {}
      for (const name of Object.keys(filters)) filters[name] = new Set(saved[name] || []);
    }
    const dataset = datasets.get(shared.currentSet);
    const items = [...cards.values()].filter(item => item.set === shared.currentSet);
    const groups = new Set(dataset.groups.map(group => group.id));
    const recognitions = new Set(items.flatMap(item => recognitionList(item.tags?.recognition)));
    filters.group = new Set([...filters.group].filter(value => groups.has(value)));
    filters.recognition = new Set([...filters.recognition].filter(value => recognitions.has(value)));
    filters.bookmark = new Set([...filters.bookmark].filter(value => bookmarkLabels[value]));
    window.AlgNoteRender.renderGroupFilterOptions(groupFilter, dataset.groups, filters.group);
    window.AlgNoteRender.renderRecognitionFilterOptions(get("recognition-filter"), items, filters.recognition);
    window.AlgNoteRender.renderBookmarkFilterOptions(get("bookmark-filter"), filters.bookmark);
    for (const name of Object.keys(filters)) get(`${name}-count`).textContent = filters[name].size ? `(${filters[name].size})` : "";
  }

  function changeFilter(name, value) {
    if (filters[name].has(value)) filters[name].delete(value);
    else filters[name].add(value);
    saveFilters();
  }

  function saveFilters() {
    try { localStorage.setItem(`algNote.slideFilters.${shared.currentSet}`, JSON.stringify(Object.fromEntries(Object.entries(filters).map(([key, values]) => [key, [...values]])))); } catch {}
    renderGroupFilter(false);
    renderList();
  }

  function applyNotation(show) {
    cardWidth = show ? 280 : 150;
    cardHeight = show ? 280 : 120;
    board.style.setProperty("--card-width", `${cardWidth}px`);
    board.classList.toggle("show-notation", Boolean(show));
    board.style.setProperty("--card-height", `${cardHeight}px`);
    notationButton.setAttribute("aria-pressed", String(Boolean(show)));
  }

  on(groupFilter, "change", event => {
    if (!isActive()) return;
    if (event.target.matches("input")) changeFilter("group", event.target.value);
  });
  for (const name of ["recognition", "bookmark"]) on(get(`${name}-filter`), "click", event => {
    if (!isActive()) return;
    const button = event.target.closest("[data-value]");
    if (button) changeFilter(name, button.dataset.value);
  });
  on(get("reset-filters"), "click", () => {
    if (!isActive()) return;
    for (const values of Object.values(filters)) values.clear();
    search.value = "";
    saveFilters();
  });
  function refreshPersonal() { if (!isActive()) return; loadPersonalFilters(); renderGroupFilter(false); renderList(); }
  on(window, "focus", refreshPersonal);
  on(window, "storage", event => { if (event.key?.startsWith("algNote.personal.")) refreshPersonal(); });
  on(notationButton, "click", () => {
    applyNotation(notationButton.getAttribute("aria-pressed") !== "true");
    for (const entry of entries.values()) setPosition(entry, entry.x, entry.y);
    for (const connection of connections.values()) positionConnection(connection);
    for (const set of sets.values()) expandSet(set);
    saveLayout();
  });

  function refreshSetIndicators() {
    for (const button of [...root.querySelectorAll(".board-card"), ...(isActive() ? list.querySelectorAll(".library-card") : [])]) {
      const owner = [...sets.values()].find(set => set.keys.includes(button.dataset.key));
      button.classList.toggle("belongs-to-set", Boolean(owner));
      button.style.setProperty("--member-color", owner?.color || "transparent");
    }
    for (const set of sets.values()) {
      set.element.querySelector(".set-handle").textContent = `${set.title} (${set.keys.length})`;
    }
  }

  function updateSetMembership(key) {
    const entry = entries.get(key);
    const x = entry.x + entryWidth(entry) / 2, y = entry.y + entryHeight(entry) / 2;
    const target = [...sets.values()].reverse().find(set =>
      x >= set.x && x <= set.x + set.width && y >= set.y + 32 && y <= set.y + set.height);
    for (const set of sets.values()) set.keys = set.keys.filter(member => member !== key);
    if (target) target.keys.push(key);
  }

  function selectSet(id = selectedSetId) {
    selectedSetId = sets.has(id) ? id : null;
    for (const set of sets.values()) set.element.classList.toggle("is-selected", set.id === selectedSetId);
  }

  function paintSet(set) {
    Object.assign(set.element.style, { left: `${set.x}px`, top: `${set.y}px`, width: `${set.width}px`, height: `${set.height}px` });
    set.element.style.setProperty("--set-color", set.color);
    set.element.querySelector(".set-handle").textContent = set.title;
  }

  function expandSet(set) {
    const members = set.keys.map(key => entries.get(key)).filter(Boolean);
    if (!members.length) return;
    const left = Math.max(0, Math.min(set.x, ...members.map(item => item.x - 12)));
    const top = Math.max(0, Math.min(set.y, ...members.map(item => item.y - 40)));
    const right = Math.max(set.x + set.width, ...members.map(item => item.x + entryWidth(item) + 12));
    const bottom = Math.max(set.y + set.height, ...members.map(item => item.y + entryHeight(item) + 12));
    set.x = left;
    set.y = top;
    set.width = Math.min(boardWidth - left, right - left);
    set.height = Math.min(boardHeight - top, bottom - top);
    paintSet(set);
  }

  function mountSet(set) {
    const element = document.createElement("section");
    element.className = "board-set";
    element.dataset.setId = set.id;
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "set-handle";
    handle.title = "SET 이동: 끌기 또는 방향키";
    const resize = document.createElement("button");
    resize.type = "button";
    resize.className = "set-resize";
    resize.setAttribute("aria-label", "SET 크기 조절");
    resize.title = "SET 크기 조절: 끌기 또는 방향키";
    resize.textContent = "↘";
    const settings = document.createElement("button");
    settings.type = "button";
    settings.className = "set-settings";
    settings.textContent = "⚙";
    settings.setAttribute("aria-label", "SET 편집");
    settings.setAttribute("aria-haspopup", "dialog");
    settings.title = "SET 편집";
    on(settings, "click", event => { event.stopPropagation(); selectSet(set.id); openSetEditor(set.id); });
    element.append(handle, settings, resize);
    set.element = element;
    board.insertBefore(element, connectionLayer);
    paintSet(set);
    on(element, "click", () => selectSet(set.id));
    on(element, "pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag || setDrag) return;
      const target = event.target.closest("button");
      if (!target || target === settings) return;
      event.preventDefault();
      selectSet(set.id);
      setDrag = { pointerId: event.pointerId, set, resize: target === resize, clientX: event.clientX, clientY: event.clientY,
        x: set.x, y: set.y, width: set.width, height: set.height };
      target.setPointerCapture(event.pointerId);
    });
    on(element, "keydown", event => {
      if (event.target === settings || !Object.hasOwn(directions, event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const [dx, dy] = directions[event.key];
      const step = event.shiftKey ? 64 : 8;
      if (event.target === resize) resizeSet(set, set.width + dx * step, set.height + dy * step);
      else moveSet(set, dx * step, dy * step);
      saveLayout();
    });
  }

  function moveSet(set, dx, dy) {
    dx = clamp(dx, -set.x, boardWidth - set.x - set.width);
    dy = clamp(dy, -set.y, boardHeight - set.y - set.height);
    const keys = set.keys;
    // Update members together before checking their enclosing area.
    set.keys = [];
    for (const key of keys) {
      const entry = entries.get(key);
      setPosition(entry, entry.x + dx, entry.y + dy);
    }
    set.keys = keys;
    set.x += dx;
    set.y += dy;
    paintSet(set);
  }

  function resizeSet(set, width, height) {
    const members = set.keys.map(key => entries.get(key));
    const minWidth = Math.max(180, ...members.map(item => item.x + entryWidth(item) + 12 - set.x));
    const minHeight = Math.max(100, ...members.map(item => item.y + entryHeight(item) + 12 - set.y));
    set.width = Math.min(boardWidth - set.x, Math.max(minWidth, width));
    set.height = Math.min(boardHeight - set.y, Math.max(minHeight, height));
    paintSet(set);
  }

  on(document, "pointermove", event => {
    if (setDrag?.pointerId !== event.pointerId) return;
    const { set, x, y, width, height, clientX, clientY, resize } = setDrag;
    const dx = (event.clientX - clientX) / viewSize().scale;
    const dy = (event.clientY - clientY) / viewSize().scale;
    if (resize) resizeSet(set, width + dx, height + dy);
    else moveSet(set, x + dx - set.x, y + dy - set.y);
  });
  for (const type of ["pointerup", "pointercancel"]) on(document, type, event => {
    if (setDrag?.pointerId !== event.pointerId) return;
    if (type === "pointercancel") {
      const { set, x, y, width, height } = setDrag;
      moveSet(set, x - set.x, y - set.y);
      set.width = width;
      set.height = height;
      paintSet(set);
    }
    setDrag = null;
    saveLayout();
  });

  function syncPalette() {
    for (const button of setPalette.children) button.setAttribute("aria-pressed", String(button.dataset.color === setColor.value.toLowerCase()));
  }
  for (const [name, color] of paletteColors) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "set-color-swatch";
    button.dataset.color = color;
    button.style.backgroundColor = color;
    button.title = name;
    button.setAttribute("aria-label", name);
    on(button, "click", () => { setColor.value = color; syncPalette(); });
    setPalette.append(button);
  }
  on(setColor, "input", syncPalette);

  function openSetEditor(id = null) {
    editingSet = id;
    const set = sets.get(id);
    get("set-dialog-title").textContent = set ? "SET 편집" : "SET 만들기";
    get('set-form').querySelector('button[type="submit"]').textContent = set ? "저장" : "만들기";
    get("dissolve-set").hidden = !set;
    get("set-name").value = set?.title || `SET ${sets.size + 1}`;
    get("set-color").value = set?.color || "#dcd0f5";
    syncPalette();
    setDialog.showModal();
  }

  on(get("create-set"), "click", () => openSetEditor());
  on(get("cancel-set"), "click", () => setDialog.close());
  on(get("dissolve-set"), "click", () => {
    const set = sets.get(editingSet);
    if (!set) return;
    set.element.remove();
    sets.delete(set.id);
    setDialog.close();
    selectSet();
    saveLayout();
  });
  on(get("set-form"), "submit", event => {
    event.preventDefault();
    const name = get("set-name");
    if (!name.value.trim()) { name.focus(); return; }
    const set = sets.get(editingSet) || { id: crypto.randomUUID(), keys: [],
      x: clamp(camera.x - 200, 0, boardWidth - 400), y: clamp(camera.y - 160, 0, boardHeight - 320), width: 400, height: 320 };
    set.title = name.value.trim();
    set.color = get("set-color").value;
    if (!sets.has(set.id)) { sets.set(set.id, set); mountSet(set); }
    paintSet(set);
    selectSet(set.id);
    saveLayout();
    setDialog.close();
  });

  function buildPrintPage() {
    const surface = document.createElement("section");
    surface.className = "print-page";
    const title = document.createElement("h1");
    title.textContent = getTitle();
    const stage = document.createElement("div");
    stage.className = "print-stage";
    const clone = board.cloneNode(true);
    clone.removeAttribute("id");
    clone.classList.add("print-board");
    clone.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    clone.querySelectorAll(".set-settings, .set-resize, .card-detail-button, .card-resize").forEach(el => el.remove());
    stage.append(clone);
    surface.append(title, stage);
    // Measure the printable clone: the editor is hidden during beforeprint.
    document.getElementById("slide-print").append(surface);
    const printCards = new Map([...clone.querySelectorAll(".placed-card")].map(card => [card.dataset.key, card]));
    const regions = [...entries.values()].map(entry => {
      const card = printCards.get(entry.card.dataset.key);
      return { x: entry.x, y: entry.y, width: card.offsetWidth, height: card.offsetHeight };
    });
    regions.push(...sets.values());
    const minX = regions.length ? Math.min(...regions.map(region => region.x)) : 0;
    const minY = regions.length ? Math.min(...regions.map(region => region.y)) : 0;
    const width = regions.length ? Math.max(...regions.map(region => region.x + region.width)) - minX : referenceWidth;
    const height = regions.length ? Math.max(...regions.map(region => region.y + region.height)) - minY : referenceHeight;
    const scale = Math.min(1020 / (width + 32), 610 / (height + 32));
    // Layout zoom scales print pagination too; transforms can fragment SETs
    // and cards at their unscaled page boundaries in Chromium PDFs.
    clone.style.transform = "none";
    clone.style.zoom = scale;
    clone.style.left = `${(1046 / scale - width) / 2 - minX}px`;
    clone.style.top = `${(642 / scale - height) / 2 - minY}px`;
    clone.style.setProperty("--view-scale", scale);
    surface.remove();
    return surface;
  }

  const controller = {
    root,
    refreshCards(changed) {
      for (const [key, entry] of entries) {
        if (!changed.has(key)) continue;
        const item = cards.get(key);
        if (!item.algorithms.includes(entry.algorithm)) entry.algorithm = item.algorithms[0] || "-";
        entry.button.querySelector(".notation-setup > span").textContent = item.scramble || "-";
        entry.button.querySelector(".notation-alg > span").textContent = entry.algorithm;
        refreshCardGeometry(entry);
      }
      renderList();
      const detailKey = get("details-image").dataset.caseKey;
      if (details.open && changed.has(detailKey)) openDetails(detailKey, true);
    },
    activate() { loadPersonalFilters(); renderGroupFilter(); renderList(); },
    capture: captureSlide,
    contains: overBoard,
    dropCard(key, event) {
      const entry = entries.get(key) || addCard(key, 0, 0);
      moveAtPointer(entry, event);
      selectCard(key);updateSetMembership(key);saveLayout();
    },
    print: buildPrintPage,
    setSaveError(failed) { saveError.hidden = !failed; },
    updateTitle: updateTitle,
    destroy() {
      events.abort();observer.disconnect();drag?.preview?.remove();
      for (const dialog of root.querySelectorAll("dialog[open]")) dialog.close();
    },
  };
  on(root, "pointerdown", () => shared.activate(controller), true);
  on(root, "focusin", () => shared.activate(controller));
  loadPersonalFilters();
  renderGroupFilter();
  restoreSlide();
  updateTitle();
  captureSlide();
  recordHistory();
  const observer = new ResizeObserver(renderCamera);
  observer.observe(viewport);
  return controller;
};
