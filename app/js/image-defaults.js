window.AlgNoteImageDefaults = (() => {
  const required = ["algset.json", "groups.json", "cases.json", "svgs.json"];
  const format = "alg-note-image-defaults";
  const canonicalDataset = value => value === "FTO:tcp" ? "FTO:1l3t" : value;
  function recordsForExport(records) {
    const result = new Map();
    for (const record of records) {
      const dataset = canonicalDataset(record.dataset), caseId = String(record.caseId ?? "");
      const svg = record.svg || record.imageState?.svg;
      if (typeof dataset !== "string" || !dataset || !caseId || typeof svg !== "string" || !svg.trim()) throw new Error("이미지의 세트, 케이스 번호 또는 SVG가 올바르지 않습니다.");
      const document = new DOMParser().parseFromString(svg, "image/svg+xml");
      if (document.querySelector("parsererror") || document.documentElement.localName !== "svg") throw new Error(`${dataset} / ${caseId}: SVG 형식이 올바르지 않습니다.`);
      const item = { dataset, caseId, svg };
      if (record.imageState != null) {
        if (typeof record.imageState !== "object" || Array.isArray(record.imageState)) throw new Error(`${dataset} / ${caseId}: 이미지 설정 형식이 올바르지 않습니다.`);
        const imageState = { ...record.imageState };
        delete imageState.svg;
        if (Object.keys(imageState).length) item.imageState = imageState;
      }
      const key = JSON.stringify([dataset, caseId]);
      if (result.has(key) && JSON.stringify(result.get(key)) !== JSON.stringify(item)) throw new Error(`${dataset} / ${caseId}: 서로 다른 수정 이미지가 중복되어 있습니다.`);
      result.set(key, item);
    }
    return [...result.values()].sort((a, b) => a.dataset.localeCompare(b.dataset) || a.caseId.localeCompare(b.caseId, undefined, { numeric: true }));
  }
  function makePackage(records) {
    const images = recordsForExport(records);
    return { format, schemaVersion: 1, exportedAt: new Date().toISOString(), imageCount: images.length, images };
  }
  function plan(records, datasets) {
    const images = recordsForExport(records), next = structuredClone(datasets), changes = new Set(), cases = [];
    const byDataset = new Map(Object.entries(next).map(([bundleKey, entries]) => [`${entries['algset.json'].puzzle}:${entries['algset.json'].id}`, { bundleKey, entries }]));
    for (const image of images) {
      const target = byDataset.get(image.dataset);
      if (!target) throw new Error(`${image.dataset}: 프로젝트에 없는 세트입니다.`);
      const item = target.entries['cases.json'].cases.find(item => String(item.id) === image.caseId);
      if (!item) throw new Error(`${image.dataset} / ${image.caseId}: 프로젝트에 없는 케이스입니다.`);
      const svgId = item.svgId || item.id;
      const oldState = item.imageState;
      const changed = target.entries['svgs.json'].svgs[svgId] !== image.svg || JSON.stringify(oldState) !== JSON.stringify(image.imageState);
      if (image.imageState) item.imageState = image.imageState;
      else delete item.imageState;
      target.entries['svgs.json'].svgs[svgId] = image.svg;
      if (changed) { changes.add(target.bundleKey);cases.push({ dataset: image.dataset, caseId: item.id, name: item.name }); }
    }
    return { datasets: next, changedDatasets: [...changes], cases, imageCount: images.length };
  }
  async function fileHandle(root, path, create = false) {
    const parts = path.split('/');
    let directory = root;
    for (const part of parts.slice(0, -1)) directory = await directory.getDirectoryHandle(part, { create });
    return directory.getFileHandle(parts.at(-1), { create });
  }
  async function read(root, path) { return (await (await fileHandle(root, path)).getFile()).text(); }
  async function write(root, path, text) {
    const stream = await (await fileHandle(root, path, true)).createWritable();
    try { await stream.write(text);await stream.close(); } catch (error) { await stream.abort().catch(() => {});throw error; }
  }
  async function applyProject(root, records) {
    const alg = await root.getDirectoryHandle('alg');
    const datasets = {}, paths = {};
    const puzzleFolders = [];
    for await (const entry of alg.values()) if (entry.kind === 'directory') puzzleFolders.push(entry);
    for (const puzzle of puzzleFolders.sort((a, b) => a.name.localeCompare(b.name))) {
      const folders = [];
      for await (const entry of puzzle.values()) if (entry.kind === 'directory') folders.push(entry);
      for (const folder of folders.sort((a, b) => a.name.localeCompare(b.name))) {
        const path = `alg/${puzzle.name}/${folder.name}`;
        let entries;
        try { entries = Object.fromEntries(await Promise.all(required.map(async name => [name, JSON.parse(await read(root, `${path}/${name}`))]))); }
        catch (error) { if (error.name === 'NotFoundError') continue;throw error; }
        if (datasets[folder.name]) throw new Error(`세트 폴더 이름이 중복됩니다: ${folder.name}`);
        datasets[folder.name] = entries;paths[folder.name] = path;
      }
    }
    const result = plan(records, datasets);
    if (!result.cases.length) return { ...result, backup: null };
    const dataPath = 'app/js/data.js', swPath = 'app/sw.js';
    const sw = await read(root, swPath);
    if (!/const CACHE_NAME = "alg-note-v\d+";/.test(sw) || !(await read(root, dataPath)).startsWith('window.AlgNoteBundledData = ')) throw new Error('alg-note 프로젝트 폴더를 선택해 주세요.');
    const writes = new Map();
    for (const key of result.changedDatasets) for (const name of ['cases.json', 'svgs.json']) writes.set(`${paths[key]}/${name}`, JSON.stringify(result.datasets[key][name], null, 2) + '\n');
    writes.set(dataPath, 'window.AlgNoteBundledData = ' + JSON.stringify(result.datasets, null, 2) + ';\n');
    writes.set(swPath, sw.replace(/alg-note-v(\d+)/, (_, version) => `alg-note-v${Number(version) + 1}`));
    const originals = new Map();
    for (const path of writes.keys()) originals.set(path, await read(root, path));
    const backup = `output/image-defaults-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    for (const [path, text] of originals) await write(root, `${backup}/${path}`, text);
    await write(root, `${backup}/manifest.json`, JSON.stringify({ cases: result.cases, files: [...writes.keys()] }, null, 2));
    const written = [];
    try {
      for (const [path, text] of writes) { written.push(path);await write(root, path, text); }
    } catch (error) {
      const failed = [];
      for (const path of written.reverse()) try { await write(root, path, originals.get(path)); } catch { failed.push(path); }
      if (failed.length) throw new Error(`저장 복원 실패: ${backup}의 백업을 확인해 주세요.`);
      throw error;
    }
    return { ...result, backup };
  }
  return { makePackage, plan, applyProject };
})();
