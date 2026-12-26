(() => {
  const { normalizeDataset } = window.AlgNoteNormalize;
  const { datasetKey, loadJson } = window.AlgNoteStorage;
  const pages = { FTO: "image-gen-fto.html", "3x3": "image-gen-3x3.html", SQ1: "image-gen-square1.html" };
  const allSets = Object.entries(window.AlgNoteBundledData || {}).map(([bundleKey, entries]) => ({
    bundleKey, dataset: normalizeDataset(entries),
  })).filter(({ dataset }) => pages[dataset.puzzle]);
  const initialSet = allSets.find(({ dataset }) => pages[dataset.puzzle] === location.pathname.split("/").pop())?.bundleKey;
  if (!allSets.length) return;

  function caseData(entry, item) {
    const { dataset } = entry;
    const key = datasetKey(dataset);
    const saved = loadJson(`personal.${key === "FTO:tcp" ? "FTO:1l3t" : key}`, {});
    const edit = saved.edits?.[item.id];
    return {
      dataset: key, caseId: item.id, name: item.name, group: item.groupName,
      puzzle: dataset.puzzle, scramble: edit?.scramble ?? item.scramble ?? "",
      algorithms: edit?.algorithms ?? item.algorithms ?? [],
      notes: saved.algorithmNotes?.[item.id] || item.algorithmNotes || {},
      imageState: item.imageState,
      caseNote: item.csp?.notes || "", openedAt: Date.now(),
    };
  }

  async function openCase(entry, item, rowIndex) {
    const context = caseData(entry, item);

    try {
      const records = await window.AlgNoteImageStore.list(context.dataset);
      const record = records.find((record) => record.caseId === item.id);
      if (record) {
        const settings = { ...record.imageState };
        delete settings.svg;
        context.imageState = Object.keys(settings).length ? settings : undefined;
      }
    } catch (error) { console.error("케이스 이미지 불러오기 실패", error); }
    const contextId = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    localStorage.setItem(`algNote.imageContext.${contextId}`, JSON.stringify(context));
    window.name = `algNoteContext:${JSON.stringify({ id: contextId, context })}`;
    const url = new URL(pages[context.puzzle], location.href);
    url.searchParams.set("context", contextId);
    if (rowIndex !== undefined) url.searchParams.set("row", rowIndex);
    location.href = url.href;
  }

  function createPicker(ownerDocument, onSelect) {
    const dialog = ownerDocument.createElement("dialog");
    dialog.className = "bridge-picker";
    dialog.setAttribute("aria-label", "ALG note 케이스 이미지 선택");
    dialog.innerHTML = `<div class="bridge-picker-header"><h2>케이스 선택</h2><button type="button" class="bridge-picker-close" aria-label="닫기">×</button></div><select class="bridge-picker-set" aria-label="ALG 세트"></select><input class="bridge-picker-search" type="search" placeholder="이름, 그룹, 번호 검색" aria-label="케이스 검색"><div class="bridge-picker-grid"></div><button type="button" class="bridge-picker-more" hidden>더 보기</button>`;
    ownerDocument.body.append(dialog);
    const select = dialog.querySelector(".bridge-picker-set");
    for (const { bundleKey, dataset } of allSets) {
      const option = ownerDocument.createElement("option");
      option.value = bundleKey;
      option.textContent = dataset.puzzle + " / " + dataset.name;
      select.append(option);
    }
    const search = dialog.querySelector(".bridge-picker-search");
    const grid = dialog.querySelector(".bridge-picker-grid");
    const more = dialog.querySelector(".bridge-picker-more");
    let entry;
    let matches = [];
    let groupCounts = new Map();
    let count = 0;
    let overrides = new Map();

    function addCards() {
      const fragment = ownerDocument.createDocumentFragment();
      for (const [offset, item] of matches.slice(count, count + 100).entries()) {
        const index = count + offset;
        const groupName = item.groupName || "기타";
        if (index === 0 || matches[index - 1].groupName !== item.groupName) {
          const heading = ownerDocument.createElement("h3");
          heading.className = "bridge-picker-group";
          heading.textContent = `${groupName} · ${groupCounts.get(groupName)}개`;
          fragment.append(heading);
        }
        const card = ownerDocument.createElement("button");
        card.type = "button";
        card.className = "bridge-picker-card";
        const image = ownerDocument.createElement("img");
        image.alt = "";
        image.loading = "lazy";
        const svg = overrides.get(item.id) || item.svg;
        if (svg) image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        else image.className = "bridge-picker-missing";
        const label = ownerDocument.createElement("span");
        label.textContent = item.name;
        card.append(image, label);
        card.addEventListener("click", () => {
          dialog.close();
          onSelect(entry, item);
        });
        fragment.append(card);
      }
      grid.append(fragment);
      count = Math.min(count + 100, matches.length);
      more.hidden = count >= matches.length;
    }

    function filter() {
      const query = search.value.trim().toLowerCase();
      const filtered = entry.dataset.cases.filter((item) =>
        !query || [item.id, item.name, item.groupName, item.scramble].join(" ").toLowerCase().includes(query));
      const groups = new Map();
      for (const item of filtered) {
        const name = item.groupName || "기타";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(item);
      }
      groupCounts = new Map([...groups].map(([name, items]) => [name, items.length]));
      matches = [...groups.values()].flat();
      count = 0;
      grid.replaceChildren();
      addCards();
      if (!matches.length) grid.textContent = "검색 결과가 없습니다.";
    }

    search.addEventListener("input", filter);
    more.addEventListener("click", addCards);
    dialog.querySelector(".bridge-picker-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });

    async function loadSet() {
      const selected = allSets.find(({ bundleKey }) => bundleKey === select.value);
      entry = selected;
      search.value = "";
      overrides = new Map();
      filter();
      try {
        const records = await window.AlgNoteImageStore.list(datasetKey(selected.dataset));
        if (entry !== selected || !records.length) return;
        overrides = new Map(records.map((record) => [record.caseId, record.svg]));
        filter();
      } catch (error) { console.error("케이스 이미지 불러오기 실패", error); }
    }

    select.addEventListener("change", loadSet);
    return (bundleKey) => {
      select.value = bundleKey || loadJson("lastBundledDataset", "");
      if (!select.value) select.selectedIndex = 0;
      loadSet();
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }

  window.AlgNoteCasePicker = { datasets: allSets, initialSet, openCase, caseData, createPicker };
})();
