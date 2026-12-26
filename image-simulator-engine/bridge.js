(() => {
  const pages = {
    FTO: "image-gen-fto.html",
    "3x3": "image-gen-3x3.html",
    SQ1: "image-gen-square1.html",
  };
  const contextId = new URLSearchParams(location.search).get("context");
  let context;
  if (contextId) {
    try {
      const named = window.name.startsWith("algNoteContext:")
        ? JSON.parse(window.name.slice("algNoteContext:".length)) : null;
      context = named?.id === contextId ? named.context
        : JSON.parse(localStorage.getItem(`algNote.imageContext.${contextId}`));
    } catch { /* A generator page also works without an alg-note case. */ }
  }
  if (context && pages[context.puzzle] !== location.pathname.split("/").pop()) context = null;
  const picker = window.AlgNoteCasePicker;
  if (!picker && !context) return;
  const panel = document.createElement("section");
  panel.className = "bridge-toolbar";
  panel.setAttribute("aria-label", "ALG note 케이스 연동");
  const entry = picker?.datasets.find(({ dataset }) =>
    window.AlgNoteStorage.datasetKey(dataset) === context?.dataset);
  document.querySelector("main > header").append(panel);
  const puzzle = Object.keys(pages).find((key) => pages[key] === location.pathname.split("/").pop());

  const title = document.createElement("h2");
  function caseTitle(data) {
    return data ? [data.puzzle, data.name, data.group].filter(Boolean).join(" / ") : "";
  }
  title.textContent = caseTitle(context);
  function caseRows(data) {
    return data ? [
      { label: "Setup", value: data.scramble || "", mode: "setup" },
      ...(data.algorithms || []).map((value, index) => ({ label: `ALG ${index + 1}`, value, mode: "alg" })),
    ] : [];
  }
  const rows = caseRows(context);
  let listWindow;
  let activeRow;
  const drafts = new Map();
  const notationInput = document.getElementById("notation");
  const openList = button("ALG 불러오기", showList);
  openList.className = "button-primary";

  function showList() {
    if (listWindow && !listWindow.closed) { listWindow.focus(); return; }
    listWindow = window.open("", "_blank", "popup,width=600,height=680,resizable=yes,scrollbars=yes");
    if (!listWindow) {
      window.showGeneratorFeedback("브라우저에서 팝업을 허용한 뒤 ALG 목록을 다시 열어 주세요.");
      return;
    }
    const doc = listWindow.document;
    doc.documentElement.lang = "ko";
    doc.title = "ALG 불러오기";
    for (const sheet of ["src/generator-ui.css", "bridge.css"]) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL(sheet, location.href).href;
      doc.head.append(link);
    }
    doc.body.className = "generator-ui bridge-list-window";
    const content = doc.createElement("section");
    doc.body.append(content);
    const showPicker = picker?.createPicker(doc, renderList);

    function renderList(source, selected) {
      const current = !selected || (source === entry && selected.id === context?.caseId);
      const data = current ? context : picker.caseData(source, selected);
      content.replaceChildren();
      content.dataset.current = String(current);
      const heading = doc.createElement("h1");
      heading.textContent = caseTitle(data) || "ALG 불러오기";
      content.append(heading);
      if (showPicker) {
        const nav = doc.createElement("nav");
        const cases = source?.dataset.cases || [];
        const caseIndex = cases.findIndex((item) => item.id === data?.caseId);
        const choose = button(data ? "다른 케이스 선택" : "케이스 선택", () => showPicker(source?.bundleKey));
        if (caseIndex >= 0) {
          const move = (offset) => renderList(source, cases[caseIndex + offset]);
          const previous = button("← 이전 케이스", () => move(-1));
          previous.disabled = caseIndex === 0;
          const next = button("다음 케이스 →", () => move(1));
          next.disabled = caseIndex === cases.length - 1;
          nav.append(previous, choose, next);
        } else {
          nav.append(choose);
        }
        content.append(nav);
      }
      if (data?.caseNote) {
        const note = doc.createElement("p");
        note.textContent = data?.caseNote;
        content.append(note);
      }
      for (const [index, row] of (current ? rows : caseRows(data)).entries()) {
        const item = button("", () => {
          if (!current) return picker.openCase(source, selected, index);
          loadNotation(drafts.get(row) ?? row.value, row.mode);
          selectRow(row);
        });
        item.className = "bridge-alg-row";
        item.dataset.label = row.label;
        item.setAttribute("aria-pressed", String(row === activeRow));
        const label = doc.createElement("strong");
        label.textContent = row.label;
        const moves = doc.createElement("code");
        moves.textContent = drafts.get(row) ?? (row.value || "(없음)");
        item.append(label, moves);
        const memo = row.mode === "alg" && data.notes?.[row.value];
        if (memo) {
          const note = doc.createElement("small");
          note.textContent = memo;
          item.append(note);
        }
        content.append(item);
      }
    }
    renderList(entry);
    if (!context) showPicker(picker.initialSet);
  }

  function selectRow(row) {
    activeRow = row;
    if (!listWindow || listWindow.closed) return;
    for (const item of listWindow.document.querySelectorAll('[data-current="true"] .bridge-alg-row')) {
      item.setAttribute("aria-pressed", String(item.dataset.label === row?.label));
    }
  }
  notationInput.addEventListener("input", () => {
    if (!activeRow) return;
    drafts.set(activeRow, notationInput.value);
    if (listWindow && !listWindow.closed) {
      const moves = listWindow.document.querySelector('[aria-pressed="true"] code');
      if (moves) moves.textContent = notationInput.value;
    }
  });
  document.getElementById("input-mode").addEventListener("change", () => selectRow(null));
  window.addEventListener("pagehide", () => listWindow?.close());

  const actions = document.createElement("div");
  actions.className = "bridge-image-actions";
  const setupLabel = document.createElement("label");
  setupLabel.className = "bridge-setup";
  const includeSetup = document.createElement("input");
  includeSetup.type = "checkbox";
  includeSetup.autocomplete = "off";
  setupLabel.append(includeSetup, "Setup 같이 반영");
  actions.append(setupLabel);
  const views = puzzle === "FTO" ? ["cif", "eif"] : puzzle === "3x3" ? ["3d", "ll"] : ["current"];
  for (const view of views) {
    const apply = button(`${view === "current" ? "현재 보기" : view.toUpperCase()} 이미지 반영`, () => savePreview(view));
    apply.className = "bridge-apply";
    if (view === "cif") apply.dataset.applyCif = "";
    actions.append(apply);
  }
  const upload = document.createElement("label");
  upload.className = "file-button bridge-file";
  upload.textContent = "별도 이미지 지정";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/png,image/jpeg,image/webp,image/svg+xml";
  file.addEventListener("change", () => uploadImage(file.files?.[0]));
  upload.append(file);
  actions.append(upload);
  const restore = button("기존 이미지로 복원", restoreImage);
  restore.className = "bridge-restore";
  const defaults = button("기본 이미지로 반영", () => window.AlgNoteImageDefaultsUI.apply({ dataset: context.dataset, caseId: context.caseId }));
  defaults.className = "bridge-defaults";
  actions.append(restore, defaults);
  if (!context) {
    for (const control of actions.querySelectorAll("input, button")) control.disabled = true;
  }
  panel.append(openList);
  if (context) panel.append(title);
  panel.append(actions);

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }

  function loadNotation(value, mode) {
    const modeInput = document.getElementById("input-mode");
    const notation = document.getElementById("notation");
    modeInput.value = mode;
    modeInput.dispatchEvent(new Event("change", { bubbles: true }));
    notation.value = value || "";
    notation.dispatchEvent(new Event("input", { bubbles: true }));
    window.showGeneratorFeedback(`${mode === "setup" ? "setup" : "ALG"}를 불러왔습니다.`);
  }

  function preview(view) {
    const selector = context.puzzle === "FTO" ? `#${view}-preview svg`
      : context.puzzle === "3x3" ? `#cube-${view}-preview svg`
        : "#single-view svg";
    return document.querySelector(selector);
  }

  async function savePreview(view) {
    const notation = document.getElementById("notation");
    const error = document.getElementById("notation-error");
    if (notation.getAttribute("aria-invalid") === "true" || !error.hidden) {
      window.showGeneratorFeedback("회전기호 오류를 먼저 수정하세요.");
      return;
    }
    const svg = preview(view);
    if (!svg) { window.showGeneratorFeedback("이미지 미리보기를 찾지 못했습니다."); return; }
    const copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    try {
      const svg = new XMLSerializer().serializeToString(copy);
      const settings = window.AlgNoteImageEngine.capture();
      await storeImage(svg, { view, settings }, includeSetup.checked ? notation.value.trim() : undefined);
    } catch (error) {
      window.showGeneratorFeedback(`이미지 저장 실패: ${error.message}`);
    }
  }

  async function uploadImage(blob) {
    if (!blob) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(blob.type)) {
      window.showGeneratorFeedback("PNG, JPEG, WebP 또는 SVG 이미지를 선택하세요.");
      return;
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" role="img" aria-label="${escapeXml(context.name)}"><image href="${dataUrl}" width="150" height="150" preserveAspectRatio="xMidYMid meet"/></svg>`;
    await storeImage(svg);
    file.value = "";
  }

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
  }

  function saveSetup(scramble) {
    const { loadJson, saveJson } = window.AlgNoteStorage;
    const key = context.dataset === "FTO:tcp" ? "FTO:1l3t" : context.dataset;
    const saved = loadJson(`personal.${key}`, {});
    saved.edits ??= {};
    const edit = saved.edits[context.caseId] ?? { algorithms: context.algorithms || [] };
    saved.edits[context.caseId] = { ...edit, scramble };
    saveJson(`personal.${key}`, saved);
    context.scramble = rows[0].value = scramble;
    drafts.delete(rows[0]);
    if (listWindow && !listWindow.closed) {
      const setup = listWindow.document.querySelector('[data-current="true"] [data-label="Setup"] code');
      if (setup) setup.textContent = scramble || "(없음)";
    }
  }

  async function storeImage(svg, imageState, scramble) {
    try {
      await window.AlgNoteImageStore.save(context.dataset, context.caseId, svg, imageState);
      context.imageState = imageState;
      notify(svg, imageState);
      if (scramble !== undefined) {
        try {
          saveSetup(scramble);
        } catch (error) {
          window.showGeneratorFeedback(`이미지는 저장했지만 Setup 저장에 실패했습니다. ${error.message}`);
          return;
        }
      }
      saveContext();
      window.showGeneratorFeedback(scramble === undefined
        ? "이 케이스의 이미지에 반영했습니다. ALG note 화면에도 적용됩니다."
        : "이미지와 카드의 Setup을 함께 반영했습니다.");
    } catch (error) {
      window.showGeneratorFeedback(`이미지 저장 실패: ${error.message}`);
    }
  }

  async function restoreImage() {
    try {
      await window.AlgNoteImageStore.remove(context.dataset, context.caseId);
      context.imageState = entry?.dataset.cases.find((item) => item.id === context.caseId)?.imageState;
      saveContext();
      window.showGeneratorFeedback("기존 이미지로 복원했습니다.");
      notify(null);
    } catch (error) {
      window.showGeneratorFeedback(`복원 실패: ${error.message}`);
    }
  }

  function notify(svg, imageState) {
    if (window.opener) window.opener.postMessage(
      { type: "alg-note-image-changed", dataset: context.dataset, caseId: context.caseId, svg, imageState },
      location.origin === "null" ? "*" : location.origin,
    );
  }

  function saveContext() {
    localStorage.setItem(`algNote.imageContext.${contextId}`, JSON.stringify(context));
    window.name = `algNoteContext:${JSON.stringify({ id: contextId, context })}`;
  }

  if (!context) return;
  const requestedRow = rows[new URLSearchParams(location.search).get("row")];
  if (requestedRow || context.imageState?.settings || context.scramble) {
    const ready = setInterval(() => {
      if (!preview(views[0])) return;
      clearInterval(ready);
      try {
        if (context.imageState?.settings) {
          window.AlgNoteImageEngine.restore(context.imageState.settings);
          window.showGeneratorFeedback("케이스에 저장된 색 배치와 이미지 설정을 불러왔습니다.");
        }
        if (requestedRow) {
          loadNotation(requestedRow.value, requestedRow.mode);
          selectRow(requestedRow);
        } else if (!context.imageState?.settings) {
          loadNotation(context.scramble, "setup");
          selectRow(rows[0]);
        }
      } catch (error) {
        window.showGeneratorFeedback(`이미지 설정 불러오기 실패: ${error.message}`);
      }
    }, 50);
    setTimeout(() => clearInterval(ready), 5000);
  }
})();
