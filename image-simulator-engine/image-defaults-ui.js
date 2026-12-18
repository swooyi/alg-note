(() => {
  if (!window.AlgNoteImageStore || !window.AlgNoteImageDefaults || document.body.classList.contains('case-player')) return;
  const panel = document.createElement('details');
  panel.className = 'image-defaults-tools';
  panel.open = location.pathname.endsWith('/index.html');
  const summary = document.createElement('summary');summary.textContent = '기본 이미지 관리';
  const status = document.createElement('p');status.id = 'image-defaults-status';status.setAttribute('role', 'status');
  const actions = document.createElement('div');actions.className = 'image-defaults-actions';
  function button(id, title, action) {
    const element = document.createElement('button');element.type = 'button';element.id = id;element.textContent = title;element.addEventListener('click', action);return element;
  }
  const apply = button('apply-image-defaults', '수정 이미지 일괄 반영', () => applyImages());
  const download = button('export-image-defaults', '수정 이미지 내보내기', () => exportImages());
  actions.append(apply, download);panel.append(summary, status, actions);
  document.querySelector('main > header').after(panel);
  function notify(text) { status.textContent = text;if (window.showGeneratorFeedback) window.showGeneratorFeedback(text); }
  async function records(filter) {
    const values = await window.AlgNoteImageStore.list();
    return filter ? values.filter(value => value.dataset === filter.dataset && String(value.caseId) === String(filter.caseId)) : values;
  }
  async function exportImages(filter) {
    try {
      const bundle = window.AlgNoteImageDefaults.makePackage(await records(filter));
      if (!bundle.imageCount) { notify('저장된 수정 이미지가 없습니다.');return false; }
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2) + '\n'], { type: 'application/json' }));
      const link = document.createElement('a');link.href = url;link.download = 'alg-note-image-defaults.json';link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      notify(`수정 이미지 ${bundle.imageCount}개를 내보냈습니다. 브라우저 저장분은 유지됩니다.`);
      return true;
    } catch (error) { notify(`내보내기 실패: ${error.message}`);return false; }
  }
  async function applyImages(filter) {
    if (!window.showDirectoryPicker) { if (await exportImages(filter)) notify('이 브라우저에서는 내보낸 JSON 파일로 원본에 반영해 주세요.');return; }
    apply.disabled = true;download.disabled = true;
    try {
      const root = await window.showDirectoryPicker({ id: 'alg-note-project', mode: 'readwrite' });
      const saved = await records(filter);
      if (!saved.length) { notify('저장된 수정 이미지가 없습니다.');return; }
      const result = await window.AlgNoteImageDefaults.applyProject(root, saved);
      notify(result.cases.length ? `${result.cases.length}개 이미지를 기본 이미지로 반영했습니다. 백업: ${result.backup}` : '저장된 이미지가 이미 원본과 같습니다.');
    } catch (error) { if (error.name !== 'AbortError') notify(`반영 실패: ${error.message}`); }
    finally { apply.disabled = false;download.disabled = false; }
  }
  async function refreshCount() {
    try { const values = await records();status.textContent = `저장된 수정 이미지 ${values.length}개`; }
    catch (error) { notify(`수정 이미지 불러오기 실패: ${error.message}`); }
  }
  window.AlgNoteImageDefaultsUI = { apply: applyImages, export: exportImages };
  window.addEventListener('focus', refreshCount);refreshCount();
})();
