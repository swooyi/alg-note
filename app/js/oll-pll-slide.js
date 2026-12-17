(() => {
  const storageKey = "algNote.ollPllSlide";
  const layoutVersion = 5;
  const stack = document.getElementById("page-stack");
  const pageTemplate = document.querySelector(".board-panel");
  const dialogTemplates = ["set-dialog", "card-details"].map(id => document.getElementById(id));
  pageTemplate.remove();
  dialogTemplates.forEach(dialog => dialog.remove());
  const tabs = document.getElementById("slide-tabs");
  const workspace = document.getElementById("slide-workspace");
  const addPresetButton = document.getElementById("add-slide");
  const nameDialog = document.getElementById("slide-name-dialog");
  const nameInput = document.getElementById("slide-name");
  let controllers = [];
  let presets = [];
  let activeIndex = 0;
  let editingIndex = 0;
  let storageFailed = false;
  const shared = {
    active: null,
    cards: new Map(), datasets: new Map(),
    filters: { group: new Set(), recognition: new Set(), bookmark: new Set() },
    bookmarks: new Map(), currentSet: "oll",
    save: savePresets,
    scaleWidth(viewport) {
      return viewport.getBoundingClientRect().width;
    },
    dropOnPage(key, event) {
      const target = controllers.find(controller => controller.contains(event));
      if (target) { shared.activate(target);target.dropCard(key, event); }
    },
    activate(controller) {
      if (shared.active === controller) return;
      shared.active?.root.classList.remove("is-active-page");
      shared.active = controller;
      controller.root.classList.add("is-active-page");
      document.getElementById("active-page-label").textContent = `${controllers.indexOf(controller) + 1} 페이지에 추가`;
      controller.activate();
    },
  };
  for (const set of ["oll", "pll", "1l3t", "lbt"]) {
    const dataset = window.AlgNoteNormalize.normalizeDataset(window.AlgNoteBundledData[set]);
    shared.datasets.set(set, dataset);
    for (const item of dataset.cases) {
      const image = URL.createObjectURL(new Blob([item.svg], { type: "image/svg+xml" }));
      const key = `${set}:${item.id}`;
      shared.cards.set(key, { ...item, key, set, image, sourceSvg: item.svg, sourceScramble: item.scramble, sourceAlgorithms: item.algorithms });
    }
  }
  function refreshText() {
    const changed = new Set();
    for (const [set, dataset] of shared.datasets) {
      let personal = {};
      try { personal = JSON.parse(localStorage.getItem(`algNote.personal.${dataset.puzzle}:${dataset.algset}`)) || {}; } catch {}
      for (const item of dataset.cases) {
        const card = shared.cards.get(`${set}:${item.id}`);
        const edit = personal.edits?.[item.id];
        const scramble = typeof edit?.scramble === "string" ? edit.scramble : card.sourceScramble;
        const algorithms = Array.isArray(edit?.algorithms) ? edit.algorithms : card.sourceAlgorithms;
        if (card.scramble === scramble && JSON.stringify(card.algorithms) === JSON.stringify(algorithms)) continue;
        card.scramble = scramble;
        card.algorithms = algorithms;
        changed.add(card.key);
      }
    }
    if (changed.size) controllers.forEach(controller => controller.refreshCards(changed));
  }
  refreshText();
  // Read browser edits and image overrides without changing slide layouts.
  let imageRefresh = Promise.resolve();
  function refreshImages() {
    refreshText();
    imageRefresh = imageRefresh.then(async () => {
      try {
        const records = await window.AlgNoteImageStore.list();
        const overrides = new Map(records.map(record => [`${record.dataset}:${record.caseId}`, record.svg || record.imageState?.svg]));
        for (const card of shared.cards.values()) {
          const dataset = shared.datasets.get(card.set);
          const svg = overrides.get(`${dataset.puzzle}:${dataset.algset}:${card.id}`) || card.sourceSvg;
          if (svg === card.svg) continue;
          const previous = card.image;
          card.svg = svg;
          card.image = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
          URL.revokeObjectURL(previous);
        }
        for (const image of document.querySelectorAll(".case-diagram img, .details-image[data-case-key]")) {
          const key = image.dataset.caseKey || image.closest(".case-card")?.dataset.key;
          const card = shared.cards.get(key);
          if (card && image.src !== card.image) image.src = card.image;
        }
      } catch (error) {
        console.error("슬라이드 이미지 불러오기 실패", error);
      }
    });
    return imageRefresh;
  }
  window.addEventListener("focus", refreshImages);
  window.addEventListener("storage", event => {
    if (event.key === null || event.key.startsWith("algNote.personal.")) refreshText();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshImages(); });
  function newPage() {
    return { cards: [], connections: [], sets: [], showNotation: false, view: { x: 1500, y: 843.75, zoom: 100 } };
  }
  function normalizePage(page) {
    return { ...newPage(), ...page,
      cards: Array.isArray(page?.cards) ? page.cards : [],
      connections: Array.isArray(page?.connections) ? page.connections : [],
      sets: Array.isArray(page?.sets) ? page.sets : [],
      showNotation: page?.showNotation === true,
    };
  }
  function loadPresets() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if ([3, 4, layoutVersion].includes(saved?.version) && saved.slides?.length) {
        presets = saved.slides.map((preset, index) => ({
          name: typeof preset.name === "string" && preset.name.trim() ? preset.name : `슬라이드 ${index + 1}`,
          pages: (Array.isArray(preset.pages) && preset.pages.length ? preset.pages : [preset]).map(normalizePage),
        }));
        if (Number.isInteger(saved.activeIndex) && presets[saved.activeIndex]) activeIndex = saved.activeIndex;
      } else if (saved?.version === 2) {
        presets = [{ name: "슬라이드 1", pages: [normalizePage(saved)] }];
      } else if (Array.isArray(saved)) {
        presets = [{ name: "슬라이드 1", pages: [normalizePage({ cards: saved
          .filter(item => Number.isFinite(item?.x) && Number.isFinite(item.y))
          .map(({ key, x, y }) => ({ key, x: 1000 + x * 850, y: 562.5 + y * 442.5 })) })] }];
      }
    } catch { storageFailed = true; }
    if (!presets.length) presets = [{ name: "슬라이드 1", pages: [newPage()] }];
  }
  function savePresets() {
    controllers.forEach(controller => controller.capture());
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: layoutVersion, activeIndex, slides: presets }));
      storageFailed = false;
    } catch { storageFailed = true; }
    controllers.forEach(controller => controller.setSaveError(storageFailed));
  }
  function titleFor(index) {
    const preset = presets[activeIndex];
    return preset.pages.length === 1 ? preset.name : `${preset.name} / ${index + 1} 페이지`;
  }
  const drillDialog = document.getElementById("slide-drill-dialog");
  const drillStages = document.getElementById("slide-drill-stages");
  const drillPages = document.getElementById("slide-drill-pages");
  const drillStart = document.getElementById("start-slide-drill");
  let drillSet = "";
  function pageDrillKeys(index) {
    return [...new Set(presets[activeIndex].pages[index].cards
      .map(card => card.key).filter(key => shared.cards.has(key) && shared.cards.get(key).set === drillSet))];
  }
  function selectedDrillKeys() {
    return [...new Set([...drillPages.querySelectorAll("input:checked")].flatMap(input => pageDrillKeys(Number(input.value))))];
  }
  function updateDrillCount() {
    const count = selectedDrillKeys().length;
    document.getElementById("slide-drill-count").textContent = `${count}개 케이스`;
    drillStart.disabled = count === 0;
  }
  function renderDrillPages() {
    drillPages.querySelectorAll("label").forEach(label => label.remove());
    presets[activeIndex].pages.forEach((page, index) => {
      const keys = pageDrillKeys(index);
      if (!keys.length) return;
      const label = document.createElement("label"), input = document.createElement("input");
      input.type = "checkbox";
      input.value = index;
      label.append(input, `${index + 1}페이지 (${keys.length}개)`);
      drillPages.append(label);
    });
    const activePage = controllers.indexOf(shared.active);
    const selected = drillPages.querySelector(`input[value="${activePage}"]`) || drillPages.querySelector("input");
    if (selected) selected.checked = true;
    updateDrillCount();
  }
  document.getElementById("open-slide-drill").addEventListener("click", () => {
    controllers.forEach(controller => controller.capture());
    const sets = [...new Set(presets[activeIndex].pages.flatMap(page => page.cards)
      .filter(card => shared.cards.has(card.key)).map(card => shared.cards.get(card.key).set))];
    drillStages.querySelectorAll("label").forEach(label => label.remove());
    drillSet = sets[0] || "";
    for (const set of sets) {
      const label = document.createElement("label"), input = document.createElement("input");
      input.type = "radio";
      input.name = "slide-drill-stage";
      input.value = set;
      input.checked = set === drillSet;
      input.addEventListener("change", () => { drillSet = set; renderDrillPages(); });
      label.append(input, ({ "1l3t": "L3T", lbt: "LBT", oll: "OLL", pll: "PLL" })[set] || set.toUpperCase());
      drillStages.append(label);
    }
    renderDrillPages();
    if (!sets.length) document.getElementById("slide-drill-count").textContent = "현재 프리셋에 배치된 케이스가 없습니다.";
    drillDialog.showModal();
  });
  drillPages.addEventListener("change", updateDrillCount);
  document.getElementById("cancel-slide-drill").addEventListener("click", () => drillDialog.close());
  drillStart.addEventListener("click", () => {
    const keys = selectedDrillKeys();
    if (!keys.length) return;
    const hash = new URLSearchParams({ dataset: drillSet, drill: JSON.stringify(keys.map(key => shared.cards.get(key).id)), open: String(Date.now()) });
    const target = window.open(`./index.html#${hash}`, "alg-note-main");
    if (target) { target.focus(); drillDialog.close(); }
  });
  function mountPage(page, index) {
    const root = pageTemplate.cloneNode(true);
    root.dataset.pageIndex = index;
    root.setAttribute("aria-label", `${index + 1} 페이지`);
    for (const template of dialogTemplates) root.append(template.cloneNode(true));
    const ids = new Map();
    for (const element of root.querySelectorAll("[id]")) {
      const id = element.id;
      element.dataset.control = id;
      if (index > 0) { element.id = `page-${index + 1}-${id}`; ids.set(id, element.id); }
    }
    for (const element of root.querySelectorAll("[for], [aria-labelledby], [aria-describedby], [aria-controls]")) {
      for (const attribute of ["for", "aria-labelledby", "aria-describedby", "aria-controls"]) {
        if (element.hasAttribute(attribute)) element.setAttribute(attribute, element.getAttribute(attribute).split(" ").map(id => ids.get(id) || id).join(" "));
      }
    }
    stack.append(root);
    const controller = window.AlgNoteSlidePage(root, page, shared, () => titleFor(index));
    controllers.push(controller);
    controller.setSaveError(storageFailed);
    return controller;
  }
  function renderTabs() {
    tabs.replaceChildren(...presets.map((preset, index) => {
      const row = document.createElement("div");
      row.className = "slide-preset-row";
      row.dataset.presetIndex = index;
      const button = document.createElement("button");
      button.id = `slide-tab-${index + 1}`;
      button.type = "button";
      button.dataset.slideIndex = index;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", workspace.id);
      button.setAttribute("aria-selected", String(index === activeIndex));
      button.tabIndex = index === activeIndex ? 0 : -1;
      button.textContent = preset.name;
      button.title = `${preset.name} (${preset.pages.length}페이지)`;
      const handle = window.AlgNotePresetDrag(row, "slide", rows => {
        savePresets();
        const active = presets[activeIndex];
        presets = rows.map(row => presets[Number(row.dataset.presetIndex)]);
        activeIndex = presets.indexOf(active);
        renderTabs();savePresets();
      });
      handle.addEventListener("keydown", event => {
        if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const next = index + (event.key === "ArrowUp" ? -1 : 1);
        if (!presets[next]) return;
        savePresets();
        const active = presets[activeIndex];
        [presets[index], presets[next]] = [presets[next], presets[index]];
        activeIndex = presets.indexOf(active);
        renderTabs();savePresets();
        tabs.children[next].querySelector(".preset-drag-handle").focus();
      });
      const edit = document.createElement("button"), drill = document.createElement("button");
      edit.type = drill.type = "button";
      edit.textContent = "편집";
      edit.setAttribute("aria-label", `${preset.name} 편집`);
      edit.addEventListener("click", () => editPreset(index));
      drill.textContent = "드릴";
      drill.setAttribute("aria-label", `${preset.name} 드릴`);
      drill.addEventListener("click", () => {
        switchPreset(index);
        document.getElementById("open-slide-drill").click();
      });
      row.append(handle, button, edit, drill);
      return row;
    }));
    workspace.setAttribute("aria-labelledby", `slide-tab-${activeIndex + 1}`);
    document.getElementById("current-slide-name").textContent = presets[activeIndex].name;
    controllers.forEach(controller => controller.updateTitle());
  }
  function renderPreset() {
    controllers.forEach(controller => controller.destroy());
    controllers = [];
    shared.active = null;
    stack.replaceChildren();
    presets[activeIndex].pages.forEach(mountPage);
    shared.activate(controllers[0]);
    renderTabs();
  }
  function switchPreset(index) {
    if (index === activeIndex || !presets[index]) return;
    savePresets();
    activeIndex = index;
    renderPreset();
    savePresets();
    tabs.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  }
  tabs.addEventListener("click", event => {
    const button = event.target.closest("[data-slide-index]");
    if (button) switchPreset(Number(button.dataset.slideIndex));
  });
  tabs.addEventListener("keydown", event => {
    if (!event.target.matches("[data-slide-index]")) return;
    const targets = { ArrowLeft: (activeIndex + presets.length - 1) % presets.length, ArrowRight: (activeIndex + 1) % presets.length, Home: 0, End: presets.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();switchPreset(targets[event.key]);
  });
  addPresetButton.addEventListener("click", () => {
    presets.push({ name: `슬라이드 ${presets.length + 1}`, pages: [newPage()] });
    switchPreset(presets.length - 1);
  });
  function editPreset(index) {
    editingIndex = index;
    nameInput.value = presets[index].name;
    nameDialog.showModal();nameInput.select();
  }
  document.getElementById("rename-slide").addEventListener("click", () => editPreset(activeIndex));
  document.getElementById("delete-slide").addEventListener("click", () => {
    if (!window.confirm(`"${presets[editingIndex].name}" 프리셋을 삭제할까요?`)) return;
    savePresets();
    const active = presets[activeIndex];
    presets.splice(editingIndex, 1);
    if (!presets.length) presets.push({ name: "슬라이드 1", pages: [newPage()] });
    activeIndex = Math.max(0, presets.indexOf(active));
    renderPreset();savePresets();nameDialog.close();
  });
  document.getElementById("cancel-slide-name").addEventListener("click", () => nameDialog.close());
  document.getElementById("slide-name-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    presets[editingIndex].name = name;
    renderTabs();savePresets();nameDialog.close();
  });
  document.getElementById("add-page").addEventListener("click", () => {
    const pages = presets[activeIndex].pages;
    const page = newPage();
    pages.push(page);
    const controller = mountPage(page, pages.length - 1);
    shared.activate(controller);
    renderTabs();savePresets();
    controller.root.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  function preparePrint() {
    document.getElementById("slide-print")?.remove();
    const surface = document.createElement("section");
    surface.id = "slide-print";
    surface.style.display = "block";
    document.body.append(surface);
    controllers.forEach(controller => surface.append(controller.print()));
    surface.style.removeProperty("display");
  }
  document.getElementById("save-pdf").addEventListener("click", async () => {
    await refreshImages();
    await Promise.all([...document.querySelectorAll(".case-diagram img")].map(image => image.decode().catch(() => {})));
    window.print();
  });
  window.addEventListener("beforeprint", preparePrint);
  window.addEventListener("afterprint", () => document.getElementById("slide-print")?.remove());
  loadPresets();renderPreset();
  refreshImages();
})();
