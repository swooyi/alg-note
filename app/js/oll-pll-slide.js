(() => {
  const storageKey = "algNote.ollPllSlide";
  const layoutVersion = 5;
  const stack = document.getElementById("page-stack");
  const pageTemplate = document.querySelector(".board-panel");
  const dialogTemplates = ["set-dialog", "card-details"].map(id => document.getElementById(id));
  pageTemplate.remove();
  dialogTemplates.forEach(dialog => dialog.remove());
  const tabs = document.getElementById("slide-tabs");
  const layout = document.getElementById("slide-layout");
  const workspace = document.getElementById("slide-workspace");
  const addPresetButton = document.getElementById("add-slide");
  const nameDialog = document.getElementById("slide-name-dialog");
  const nameInput = document.getElementById("slide-name");
  let controllers = [];
  let presets = [];
  let activeIndex = 0;
  let editingIndex = 0;
  let storageFailed = false;
  const toolOptions = {
    s: [
      ["회색", "#c8ced8"], ["빨강", "#f2a6a6"], ["주황", "#efbc91"], ["노랑", "#f2dc91"],
      ["초록", "#bfdaa4"], ["파랑", "#a9ceef"], ["남색", "#a4afe3"], ["보라", "#dcd0f5"],
    ],
    w: [["실선", "solid"], ["화살표", "arrow"], ["점선", "dashed"]],
  };
  const shared = {
    paletteColors: toolOptions.s,
    options: {},
    active: null,
    viewing: false,
    desktop: matchMedia("(min-width: 761px)"),
    tool: "v",
    space: false,
    setTool(tool) {
      shared.tool = tool;
      document.body.dataset.tool = tool;
      for (const button of document.querySelectorAll(".slide-tools [data-tool]")) {
        button.setAttribute("aria-pressed", String(button.dataset.tool === tool));
      }
      controllers.forEach(controller => controller.resetTool());
    },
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
      shared.active?.resetTool();
      shared.active?.root.classList.remove("is-active-page");
      shared.active = controller;
      controller.root.classList.add("is-active-page");
      document.getElementById("active-page-label").textContent = presets[activeIndex].isCanvas
        ? "캔버스에 추가" : `${controllers.indexOf(controller) + 1} 페이지에 추가`;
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
    return { cards: [], connections: [], sets: [], showNotation: false,
      includeSetup: true, includeAlg: true, fixedSize: true, view: { x: 1500, y: 843.75, zoom: 100 } };
  }
  function normalizePage(page) {
    return { ...newPage(), ...page,
      cards: Array.isArray(page?.cards) ? page.cards : [],
      connections: Array.isArray(page?.connections) ? page.connections : [],
      sets: Array.isArray(page?.sets) ? page.sets : [],
      showNotation: page?.showNotation === true,
      // Keep pre-existing compact layouts from expanding over adjacent cards.
      fixedSize: page?.fixedSize ?? (Boolean(page?.courseMap) || !page?.cards?.length),
    };
  }
  function ollCourse() {
    const blue = "#a9ceef", mint = "#a5d6c8", purple = "#dcd0f5", gold = "#f2dc91";
    const lessons = [
      [
        [["선행 ① 십자 / Sune과 역 Sune", blue, 27, 26], ["선행 ② 십자 / 옆면의 노란 쌍 비교", mint, 21, 22]],
        [["선행 ③ 십자 / 윗면 코너 두 개가 이웃하는지 확인", purple, 23, 24, 25]],
      ],
      [
        [["01  T → P / F를 f로 바꾸고 좌우 반전", blue, 45, 44, 43], ["02  P / 옆면 두 칸의 위치 비교", mint, 32, 31]],
        [["03  T / 32와 가운데 동작 비교", purple, 33], ["04  물고기 / 2×2 블록과 옆면 비교", gold, 37, 35]],
      ],
      [
        [["05  코너 완성 / M과 M′ 방향", blue, 28, 57], ["06  정사각형 / r 또는 r′ 다음 U2", mint, 6, 5]],
        [["07  작은 번개 / 27과 26의 코너 비교", purple, 7, 8], ["08  작은 번개 / M으로 Sune 감싸기", gold, 11, 12]],
      ],
      [
        [["09  꺾인 모양 / Sune 계열 뒤에 45", blue, 41, 42], ["10  점 / 45 다음 44", mint, 2]],
        [["11  점 / 44와 45 사이에 U′ 또는 U", purple, 3, 4]],
      ],
      [
        [["12  물고기 / 33과 35의 R′ F R 구간", blue, 9, 10], ["13  W / 38의 끝은 33과 동일", mint, 38, 36]],
        [["14  큰 번개 / R과 L 손동작 반전", purple, 40, 39], ["15  C / 46 안의 R′ F R F′ 찾기", gold, 46, 34]],
      ],
      [
        [["16  나이트 / r로 네 동작 감싸기", blue, 16, 15], ["17  나이트 / 옆면의 노란 쌍 위치 비교", mint, 13, 14]],
        [["18  꺾인 모양 / 13과 30의 F U R U2 R′ 비교", purple, 30, 29]],
      ],
      [
        [["19  L / 45와 46의 안쪽 동작 두 번", blue, 48, 47], ["20  일자 / 51은 48의 F를 f로", mint, 51, 52]],
        [["21  L / r2 반복과 U 방향", purple, 49, 50], ["22  L / 21의 양 끝을 두 층으로", gold, 54, 53]],
      ],
      [
        [["23  일자 / 56은 16처럼 r로 감싸기", blue, 56, 55], ["24  점 / 35와 10의 앞부분에서 출발", mint, 1, 17]],
        [["25  점 / 57과 33의 끝, 28의 시작 찾기", purple, 18, 19, 20]],
      ],
    ];
    const pages = lessons.map((rows, index) => {
      const page = newPage();
      page.showNotation = true;
      page.view.zoom = index === 1 ? 54 : 63;
      rows.forEach((groups, row) => {
        const count = groups.reduce((sum, group) => sum + group.length - 2, 0);
        let x = page.view.x - (count * 350 - 16) / 2;
        const y = page.view.y + (row ? 10 : -400);
        for (const [title, color, ...ids] of groups) {
          const keys = ids.map(id => `oll:${id}`);
          page.sets.push({ id: `oll-${ids[0]}`, title, color, keys, x, y, width: keys.length * 350 - 16, height: 390 });
          keys.forEach((key, i) => {
            const card = { key, x: x + 27 + i * 350, y: y + 46 };
            if (key === "oll:43") card.algorithm = "f' L' U' L U f";
            page.cards.push(card);
            if (i) page.connections.push({ from: keys[i - 1], to: key, type: key === "oll:44" ? "arrow" : "solid" });
          });
          x += keys.length * 350;
        }
      });
      return page;
    });
    return { name: "OLL 교육과정", pages };
  }
  function newCanvas(columns = 1, rows = 1) {
    const canvasWidth = Math.max(12000, columns * 3200);
    const canvasHeight = Math.max(6750, rows * 1900);
    return { ...newPage(), canvasWidth, canvasHeight, autoFit: true,
      view: { x: canvasWidth / 2, y: canvasHeight / 2, zoom: 100 } };
  }

  function combinePages(pages) {
    const columns = Math.ceil(Math.sqrt(pages.length));
    const rows = Math.ceil(pages.length / columns);
    const canvas = newCanvas(columns, rows);
    canvas.showNotation = pages.some(page => page.showNotation);
    const source = pages.find(page => page.showNotation) || pages[0];
    canvas.includeSetup = source.includeSetup;
    canvas.includeAlg = source.includeAlg;
    canvas.fixedSize = source.fixedSize;
    const seen = new Set();
    pages.forEach((page, index) => {
      const dx = canvas.view.x + (index % columns - (columns - 1) / 2) * 3200 - 1500;
      const dy = canvas.view.y + (Math.floor(index / columns) - (rows - 1) / 2) * 1900 - 843.75;
      const shift = item => ({ ...item, x: item.x + dx, y: item.y + dy });
      const keys = new Set();
      for (const card of page.cards) {
        if (seen.has(card.key)) continue;
        seen.add(card.key);
        keys.add(card.key);
        canvas.cards.push(shift(card));
      }
      const endpoints = new Map([...keys].map(key => [key, key]));
      for (const set of page.sets) {
        const members = set.keys.filter(key => keys.has(key));
        if (members.length || !set.keys.length) {
          const id = index + "-" + set.id;
          endpoints.set("set:" + set.id, "set:" + id);
          canvas.sets.push({ ...shift(set), id, keys: members });
        }
      }
      for (const link of page.connections) {
        const from = endpoints.get(link.from), to = endpoints.get(link.to);
        if (from && to) canvas.connections.push({ ...link, from, to });
      }
    });
    return canvas;
  }

  function ollCanvasCourse(firstLesson = false) {
    const canvas = newCanvas();
    canvas.courseMap = true;
    const yellow = "#fef3b0";
    const green = firstLesson ? "#a5d6c8" : "#c8f0d6";
    const blue = firstLesson ? "#a9ceef" : "#cee9ff";
    const violet = firstLesson ? "#dcd0f5" : "#e6d7fa";
    // Set centers relative to the top row of the map.
    const groups = firstLesson ? [
      [-700, 0, blue, "T와 P / F와 f", 45, 44, 43],
      [-500, 570, blue, "P / 옆면 두 칸", 32, 31],
      [-870, 1160, blue, "T와 물고기 / 기본 트리거", 33, 37, 35],
      [640, 0, violet, "코너 완성 / M과 M′", 28, 57],
      [380, 570, green, "정사각형 / r 또는 r′ 다음 U2", 6, 5],
      [180, 1160, green, "작은 번개 / Wide Sune", 7, 8],
      [1080, 1160, violet, "작은 번개 / M과 Sune", 11, 12],
    ] : [
      [-1500, 0, yellow, "십자 / 코너 두 개", 23, 24, 25],
      [0, 0, yellow, "십자 / Sune", 27, 26],
      [1720, 0, yellow, "십자 / 옆면 쌍", 22, 21],

      [-1770, 580, green, "T와 P / F에서 f로", 45, 44, 43],
      [-530, 580, green, "Sune + 45", 41, 42],
      [960, 580, green, "코너 완성 / M과 M′", 28, 57],
      [2220, 580, green, "L / 21의 양 끝을 r로", 54, 53],

      [-2770, 1110, green, "점 / 45 + 44", 2],
      [-1000, 1110, green, "P / 옆면 두 칸", 31, 32],
      [410, 1110, green, "작은 번개 / Wide Sune", 7, 8],
      [1320, 1110, green, "정사각형 / r 다음 U2", 6, 5],
      [2460, 1110, green, "L / r2 반복", 49, 50],

      [-2900, 1690, blue, "점 / 44 + U′ 또는 U + 45", 3, 4],
      [-1980, 1690, blue, "L / 안쪽 동작 두 번", 48, 47],
      [-840, 1690, blue, "T와 물고기 / 기본 트리거", 33, 37, 35],
      [410, 1690, blue, "작은 번개 / M + Sune", 11, 12],
      [1790, 1690, blue, "나이트 / r로 감싸기", 15, 16],

      [-2520, 2220, blue, "일자 / F에서 f로", 51, 52],
      [-1500, 2220, blue, "C / R′ F R F′", 46, 34],
      [-420, 2220, blue, "물고기 / R′ F R", 9, 10],
      [2600, 2220, blue, "일자 / 안쪽 동작 반복", 56, 55],

      [-2250, 2800, violet, "큰 번개 / 좌우 반전", 40, 39],
      [-1130, 2800, violet, "W / 33의 끝 동작", 38, 36],
      [-250, 2800, violet, "점 / R′ F R F′ 반복", 1, 17],
      [810, 2800, violet, "점 / M 무브 조합", 18, 19, 20],
      [1920, 2800, violet, "나이트 / 옆면 비교", 14, 13],

      [2520, 3330, violet, "꺾인 모양 / F U R U2 R′", 30, 29],
    ];
    const link = (from, to, type = "arrow") => canvas.connections.push({ from: `oll:${from}`, to: `oll:${to}`, type });
    for (const [cx, cy, color, title, ...ids] of groups) {
      const keys = ids.map(id => `oll:${id}`);
      const width = ids.length * 336;
      const x = canvas.view.x + cx - width / 2;
      const y = canvas.view.y + cy - (firstLesson ? 782 : 1867);
      canvas.sets.push({ id: keys[0], title, color, keys, x, y, width, height: 404 });
      ids.forEach((id, i) => {
        const card = { key: keys[i], x: x + 28 + i * 336, y: y + 70 };
        if (id === 43) card.algorithm = "f' L' U' L U f";
        canvas.cards.push(card);
        if (i) link(ids[i - 1], id, "solid");
      });
    }
    if (firstLesson) {
      for (const [from, to] of [[45, 33], [44, 32], [43, 31], [32, 33], [28, 6], [57, 12],
        [6, 7], [5, 8]]) link(from, to);
      link(8, 11, "dashed");
      const pages = ollCourse().pages.slice(1, 3);
      for (const page of pages) {
        for (const set of page.sets) set.title = set.title.replace(/^\d+\s+/, "");
      }
      return { name: "OLL 첫 수업", isCanvas: true, canvas, pages };
    }
    for (const [from, to] of [
      [45, 2], [2, 3], [45, 48], [48, 51], [43, 31], [32, 33],
      [33, 46], [35, 10], [10, 17],
      [27, 41], [27, 7], [26, 8], [21, 54], [28, 6], [7, 11], [8, 12],
      [6, 15], [16, 56], [13, 30],
    ]) link(from, to);
    for (const [from, to] of [[24, 44], [28, 8], [53, 49], [15, 14],
      [9, 38], [46, 40], [11, 19]]) link(from, to, "dashed-arrow");
    link(8, 6, "dashed");
    return { ...ollCourse(), name: "OLL 전체 다이어그램", isCanvas: true, canvas };
  }
  function activePages() {
    const preset = presets[activeIndex];
    return preset.isCanvas ? [preset.canvas] : preset.pages;
  }
  function loadPresets() {
    let courseAdded = false;
    let canvasAdded = false;
    let diagramAdded = false;
    let firstLessonAdded = false;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      courseAdded = saved?.ollCourseAdded === true;
      canvasAdded = saved?.ollCanvasAdded === true;
      diagramAdded = saved?.ollDiagramAdded === true;
      firstLessonAdded = saved?.ollFirstLessonAdded === true;
      if ([3, 4, layoutVersion].includes(saved?.version) && saved.slides?.length) {
        presets = saved.slides.map((preset, index) => ({
          name: typeof preset.name === "string" && preset.name.trim() ? preset.name : `슬라이드 ${index + 1}`,
          pages: (Array.isArray(preset.pages) && preset.pages.length ? preset.pages : [preset]).map(normalizePage),
          isCanvas: Boolean(preset.isCanvas && preset.canvas),
          canvas: preset.canvas ? normalizePage(preset.canvas) : undefined,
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
    if (!courseAdded) presets.push(ollCourse());
    if (!diagramAdded) {
      const previous = presets.findIndex(preset => preset.canvas?.courseMap &&
        (preset.name === "OLL 전체 다이어그램" || preset.name === "OLL 교육과정 (캔버스형)"));
      if (previous >= 0) {
        const updated = ollCanvasCourse();
        const original = presets[previous];
        if (original.name === updated.name) original.name = "OLL 교육과정 (이전 배치)";
        presets[previous] = updated;
        presets.push(original);
      } else if (!canvasAdded || presets.some(preset => preset.canvas?.courseMap && preset.canvas.cards.length === 57)) presets.push(ollCanvasCourse());
    }
    if (!firstLessonAdded) presets.push(ollCanvasCourse(true));
  }
  function savePresets() {
    controllers.forEach(controller => controller.capture());
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: layoutVersion, activeIndex, slides: presets, ollCourseAdded: true, ollCanvasAdded: true, ollMindMapAdded: true, ollDiagramAdded: true, ollFirstLessonAdded: true }));
      storageFailed = false;
    } catch { storageFailed = true; }
    controllers.forEach(controller => controller.setSaveError(storageFailed));
  }
  function titleFor(index) {
    const preset = presets[activeIndex];
    return activePages().length === 1 ? preset.name : `${preset.name} / ${index + 1} 페이지`;
  }
  const drillDialog = document.getElementById("slide-drill-dialog");
  const drillStages = document.getElementById("slide-drill-stages");
  const drillPages = document.getElementById("slide-drill-pages");
  const drillStart = document.getElementById("start-slide-drill");
  let drillSet = "";
  function pageDrillKeys(index) {
    return [...new Set(activePages()[index].cards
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
    activePages().forEach((page, index) => {
      const keys = pageDrillKeys(index);
      if (!keys.length) return;
      const label = document.createElement("label"), input = document.createElement("input");
      input.type = "checkbox";
      input.value = index;
      label.append(input, presets[activeIndex].isCanvas ? `캔버스 (${keys.length}개)` : `${index + 1}페이지 (${keys.length}개)`);
      drillPages.append(label);
    });
    const activePage = controllers.indexOf(shared.active);
    const selected = drillPages.querySelector(`input[value="${activePage}"]`) || drillPages.querySelector("input");
    if (selected) selected.checked = true;
    updateDrillCount();
  }
  document.getElementById("open-slide-drill").addEventListener("click", () => {
    controllers.forEach(controller => controller.capture());
    const sets = [...new Set(activePages().flatMap(page => page.cards)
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
  const tools = document.querySelector(".slide-tools");
  const wireIcons = { solid: "M1 12h22", arrow: "M1 12h21M15 5l7 7-7 7", dashed: "M1 12h5m3 0h6m3 0h5" };
  function chooseOption(tool, index, save = true) {
    const [, value] = toolOptions[tool][index];
    shared.options[tool] = value;
    const menu = tools.querySelector('[data-options="' + tool + '"]');
    for (const button of menu.children) button.setAttribute("aria-pressed", String(button === menu.children[index]));
    if (tool === "s") document.body.style.setProperty("--draw-color", value);
    else {
      document.body.dataset.wire = value;
      tools.querySelector('[data-tool="w"] path').setAttribute("d", wireIcons[value]);
    }
    if (save) {
      try { localStorage.setItem("algNote.slideTool." + tool, value); } catch {}
    }
  }

  for (const [tool, options] of Object.entries(toolOptions)) {
    const trigger = tools.querySelector('[data-tool="' + tool + '"]');
    const menu = document.createElement("div");
    menu.dataset.options = tool;
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", tool === "s" ? "SET 색상" : "선 종류");
    options.forEach(([name, value], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.title = name + " (" + (index + 1) + ")";
      button.setAttribute("aria-label", name);
      button.setAttribute("aria-keyshortcuts", String(index + 1));
      const icon = trigger.querySelector("svg").cloneNode(true);
      if (tool === "s") {
        icon.querySelector("rect").removeAttribute("stroke-dasharray");
        icon.style.fill = value;
      } else icon.querySelector("path").setAttribute("d", wireIcons[value]);
      button.append(icon, String(index + 1));
      button.addEventListener("click", () => chooseOption(tool, index));
      menu.append(button);
    });
    trigger.after(menu);
    let saved;
    try { saved = localStorage.getItem("algNote.slideTool." + tool); } catch {}
    chooseOption(tool, Math.max(0, options.findIndex(([, value]) => value === saved)), false);
  }
  tools.addEventListener("click", event => {
    const button = event.target.closest("button[data-tool]");
    if (button) shared.setTool(button.dataset.tool);
  });
  shared.desktop.addEventListener("change", () => shared.setTool("v"));
  document.addEventListener("keydown", event => {
    if (!shared.desktop.matches || event.ctrlKey || event.metaKey || event.altKey ||
        event.isComposing || event.target.closest("input, textarea, select, [contenteditable], dialog, [popover]")) return;
    const key = event.key.toLowerCase();
    if (key === "tab" && !event.shiftKey && !event.target.closest(".library-filters")) {
      event.preventDefault();
      if (!event.repeat) document.querySelector(shared.viewing ? '[data-mode="edit"]' : '[data-mode="view"]').click();
      return;
    }
    if (shared.viewing) return;
    if (/^[1-8]$/.test(key) && toolOptions[shared.tool]?.[Number(key) - 1]) {
      if (!event.repeat) chooseOption(shared.tool, Number(key) - 1);
    } else if (event.code === "Space") shared.space = true;
    else if (["v", "s", "w", "escape"].includes(key)) {
      if (!event.repeat) shared.setTool(key === "escape" ? "v" : key);
    } else if (key !== "delete" || !shared.active?.deleteSelection()) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  document.addEventListener("keyup", event => { if (event.code === "Space") shared.space = false; });
  window.addEventListener("blur", () => { shared.space = false; });
  shared.setTool("v");
  const modeButtons = document.querySelectorAll(".slide-mode button");
  for (const button of modeButtons) {
    if (shared.desktop.matches) button.title = "편집 / 뷰어 전환 (Tab)";
    button.addEventListener("click", () => {
      shared.space = false;
      shared.viewing = button.dataset.mode === "view";
      for (const option of modeButtons) option.setAttribute("aria-pressed", String(option === button));
      document.body.classList.toggle("is-viewing", shared.viewing);
      shared.setTool("v");
      controllers.forEach(controller => controller.updateMode());
    });
  }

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
    controller.updateMode();
    controller.setSaveError(storageFailed);
    return controller;
  }
  function revealActivePreset() {
    const row = tabs.children[activeIndex];
    if (!row || !tabs.clientHeight) return;
    const bounds = tabs.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    if (item.top < bounds.top || item.height > bounds.height) tabs.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) tabs.scrollTop += item.bottom - bounds.bottom;
  }
  new ResizeObserver(revealActivePreset).observe(tabs);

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
      button.title = preset.isCanvas ? preset.name : `${preset.name} (${preset.pages.length}페이지)`;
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
      edit.className = "preset-edit";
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
    const currentName = document.getElementById("current-slide-name");
    currentName.textContent = currentName.title = presets[activeIndex].name;
    revealActivePreset();
    controllers.forEach(controller => controller.updateTitle());
  }
  function renderPreset() {
    controllers.forEach(controller => controller.destroy());
    controllers = [];
    shared.active = null;
    stack.replaceChildren();
    const canvas = Boolean(presets[activeIndex].isCanvas);
    layout.value = canvas ? "canvas" : "pages";
    stack.classList.toggle("is-canvas", canvas);
    document.getElementById("add-page").hidden = canvas;
    activePages().forEach(mountPage);
    shared.activate(controllers[0]);
    renderTabs();
  }
  layout.addEventListener("change", () => {
    savePresets();
    const preset = presets[activeIndex];
    preset.isCanvas = layout.value === "canvas";
    if (shared.desktop.matches) layout.blur();
    if (preset.isCanvas && !preset.canvas) preset.canvas = combinePages(preset.pages);
    renderPreset();
    savePresets();
  });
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
