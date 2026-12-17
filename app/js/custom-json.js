window.AlgNoteCustomJson = (() => {
  const personal = "algNote.personal.";
  const presets = "algNote.selectionPresets.";
  const slides = "algNote.ollPllSlide";
  const source = "algNote.customImport";
  const images = window.AlgNoteImageStore;
  const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const isString = value => typeof value === "string";

  function updateStatus(t) {
    const name = window.AlgNoteStorage.loadJson("customImport", "");
    document.getElementById("customStatus").textContent = name
      ? t("customLoaded") + " — " + name : t("customDefault");
  }

  function collect() {
    const data = {};
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(personal)) {
        const { edits = {}, algorithmNotes = {} } = JSON.parse(localStorage.getItem(key));
        data[key] = { edits, algorithmNotes };
      } else if (key.startsWith(presets) || key === slides) {
        data[key] = JSON.parse(localStorage.getItem(key));
      }
    }
    return data;
  }

  function validEntry([key, value]) {
    if (!isObject(value)) return false;
    if (key.startsWith(personal)) {
      return isObject(value.edits) && Object.values(value.edits).every(edit =>
        isString(edit?.scramble) && Array.isArray(edit.algorithms) && edit.algorithms.every(isString))
        && isObject(value.algorithmNotes) && Object.values(value.algorithmNotes).every(notes =>
          isObject(notes) && Object.values(notes).every(isString));
    }
    if (key.startsWith(presets)) {
      return Array.isArray(value.presets) && value.presets.every(preset =>
        isString(preset?.name) && Array.isArray(preset.selectedCards) && preset.selectedCards.every(isString));
    }
    return key === slides && [3, 4, 5].includes(value.version) && Array.isArray(value.slides)
      && value.slides.every(slide => isObject(slide) && (slide.pages || [slide]).every(page =>
        isObject(page) && Array.isArray(page.cards) && page.cards.every(isObject)));
  }

  // Cards render SVG inline. Accept only static drawing elements from the generators.
  function validImage(record) {
    if (!isString(record?.dataset) || !isString(record.caseId)
        || record.key !== JSON.stringify([record.dataset, record.caseId])
        || (record.imageState != null && !isObject(record.imageState))) return false;
    const svg = record.svg || record.imageState?.svg;
    if (!isString(svg)) return false;
    const template = document.createElement("template");
    template.innerHTML = svg;
    const root = template.content.firstElementChild;
    return template.content.childElementCount === 1 && root?.localName === "svg"
      && [...template.content.querySelectorAll("*")].every(node =>
        /^(svg|g|path|polygon|polyline|rect|circle|ellipse|line|text|tspan|title|desc|image)$/.test(node.localName)
        && [...node.attributes].every(attr => {
          if (attr.localName === "href") {
            return node.localName === "image" && /^data:image\/(png|jpeg|webp|svg\+xml);base64,/i.test(attr.value);
          }
          return !/^(on|style)/i.test(attr.name) && !/url\s*\(/i.test(attr.value);
        }));
  }

  async function restore(backup, name, t) {
    if (backup?.format !== "alg-note" || backup.version !== 1 || !isObject(backup.data)
        || !Object.entries(backup.data).every(validEntry)
        || !Array.isArray(backup.images) || !backup.images.every(validImage)) {
      throw new Error("Invalid alg-note backup");
    }
    if (!confirm(t("customConfirm"))) return;
    const keys = new Set([...Object.keys(collect()), ...Object.keys(backup.data), source]);
    const previous = new Map([...keys].map(key => [key, localStorage.getItem(key)]));
    const next = new Map([[source, JSON.stringify(name)]]);
    for (const key of keys) {
      const value = backup.data[key];
      if (key.startsWith(personal)) {
        const saved = JSON.parse(previous.get(key)) || {};
        saved.edits = value?.edits || {};
        saved.algorithmNotes = value?.algorithmNotes || {};
        next.set(key, JSON.stringify(saved));
      } else if (value) {
        next.set(key, JSON.stringify(value));
      }
    }
    function write(entries) {
      for (const key of keys) localStorage.removeItem(key);
      for (const [key, value] of entries) if (value !== null) localStorage.setItem(key, value);
    }
    try {
      write(next);
      await images.replaceAll(backup.images);
    } catch (error) {
      write(previous);
      throw error;
    }
    location.reload();
  }

  function init(t, download) {
    const file = document.getElementById("customFile");
    const exportButton = document.getElementById("customExport");
    const importButton = document.getElementById("customImport");
    async function run(action) {
      exportButton.disabled = importButton.disabled = true;
      try {
        await action();
      } catch (error) {
        console.error(error);
        alert(t("customError"));
      } finally {
        exportButton.disabled = importButton.disabled = false;
      }
    }
    exportButton.onclick = () => run(async () => {
      const backup = { format: "alg-note", version: 1, data: collect(), images: await images.list() };
      download(JSON.stringify(backup), "alg-note-custom.json");
    });
    importButton.onclick = () => file.click();
    file.onchange = () => {
      const selected = file.files[0];
      file.value = "";
      if (selected) run(async () => restore(JSON.parse(await selected.text()), selected.name, t));
    };
  }

  return { init, updateStatus };
})();
