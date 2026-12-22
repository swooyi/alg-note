window.AlgNoteRender = (() => {
const RECOGNITION_ORDER = [
  "EO",
  "1C",
  "3C",
  "Arrow",
  "Axe",
  "Bird",
  "Bunny",
  "Cadj",
  "Copp",
  "Cut",
  "Gem",
  "Hazard",
  "Kite",
  "Knight",
  "N",
  "Pair",
  "Shell",
  "Squid",
  "T",
  "U",
  "L",
  "H",
  "Pi",
  "Sune",
  "Antisune",
  "Thumb",
  "Tie",
  "Yoshi",
  "is-corner-only",
  "is-corner-flipped-only",
  "is-pair-solved",
  "is-flipped-pair-solved",
  "is-pair-wrong",
  "is-flipped-pair-wrong",
];
const BOOKMARK_TYPES = [
  { id: "red-sun", labelKey: "bookmarkRedSun", mark: "☀" },
  { id: "green-moon", labelKey: "bookmarkGreenMoon", mark: "☾" },
  { id: "yellow-star", labelKey: "bookmarkYellowStar", mark: "★" },
  { id: "blue-cloud", labelKey: "bookmarkBlueCloud", mark: "☁" },
];


function text(value) {
  return value == null ? "" : String(value);
}


function ui(key) {
  return window.AlgNoteLocale?.labels?.[key] || key;
}


function makeSummaryItem(label, value) {
  const element = document.createElement("span");
  element.textContent = `${label}: ${value}`;
  return element;
}


function makeFilterOption({ value, label, checked, className = "", mark = "" }) {
  const option = document.createElement("label");
  option.className = `filter-option ${className}`.trim();

  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = value;
  input.checked = checked;

  const textNode = document.createElement("span");
  textNode.textContent = mark ? `${mark} ${label}` : label;

  option.append(input, textNode);
  return option;
}


function makeFilterButton({ value, label, selected, className = "", mark = "" }) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `filter-choice-button ${className}`.trim();
  button.dataset.value = value;
  button.classList.toggle("is-active", selected);
  button.setAttribute("aria-pressed", selected ? "true" : "false");
  button.setAttribute("aria-label", label);
  button.title = label;
  button.textContent = mark || label;
  return button;
}


function renderGroupFilterOptions(container, groups, selectedValues) {
  container.innerHTML = "";

  for (const group of groups) {
    container.append(makeFilterOption({
      value: group.id,
      label: group.name,
      checked: selectedValues.has(group.id),
    }));
  }
}


function renderRecognitionFilterOptions(container, cases, selectedValues) {
  const isCsp = isCspDataset(cases);
  const values = sortedRecognitionValues(cases, isCsp);
  container.innerHTML = "";
  container.classList.remove("bookmark-filter-panel");
  container.classList.add("recognition-filter-panel");

  for (const value of values) {
    container.append(makeFilterButton({
      value,
      label: value,
      selected: selectedValues.has(value),
      className: `tag-badge ${recognitionClassName(value, isCsp)}`,
    }));
  }
}


function renderBookmarkFilterOptions(container, selectedValues) {
  container.innerHTML = "";
  container.classList.remove("recognition-filter-panel");
  container.classList.add("bookmark-filter-panel");

  for (const bookmark of BOOKMARK_TYPES) {
    container.append(makeFilterButton({
      value: bookmark.id,
      label: ui(bookmark.labelKey),
      selected: selectedValues.has(bookmark.id),
      className: `bookmark-choice bookmark-${bookmark.id}`,
      mark: bookmark.mark,
    }));
  }
}


function renderSummary(element, dataset, rows, state) {
  const items = [makeSummaryItem(ui("all"), dataset.cases.length)];
  const hasFilters = Boolean(state.groupFilters?.size || state.recognitionFilters?.size || state.drillFilters?.size);
  const hasBookmarkFilter = Boolean(state.bookmarkFilters?.size);
  if (hasFilters) items.push(makeSummaryItem(ui("filteredShown"), rows.length));
  if (hasBookmarkFilter) items.push(makeSummaryItem(ui("bookmarks"), rows.length));
  items.push(makeSummaryItem(ui("selection"), state.selectedCards?.size || 0));
  element.replaceChildren(...items);
}


function ratingIcon(rating) {
  const icon = document.createElement("span");
  icon.className = `drill-rating-icon is-${rating}`;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}


function renderDrillFilterOptions(container, selected) {
  container.replaceChildren();
  for (const [value, label] of [["all", ui("all")], ["good", ui("goodPresent")], ["bad", ui("badPresent")], ["unrated", ui("unrated")]]) {
    const button = makeFilterButton({ value, label, selected: value === "all" ? !selected.size : selected.has(value), className: `drill-filter-choice is-${value}` });
    if (["good", "bad"].includes(value)) button.replaceChildren(ratingIcon(value));
    container.append(button);
  }
}


function makeAlgorithmNote(algorithm, value = "") {
  const wrapper = document.createElement("div");
  wrapper.className = "algorithm-note";
  wrapper.dataset.algorithm = algorithm;
  const display = document.createElement("div");
  display.className = "algorithm-note-display";
  const text = document.createElement("p");
  text.className = "algorithm-note-text";
  text.textContent = value;
  if (value) display.append(text);
  const button = (className, label) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = ui(label);
    return element;
  };
  if (value) {
    const more = button("toggle-algorithm-note", "moreNote");
    more.setAttribute("aria-expanded", "false");
    display.append(more);
  }
  wrapper.append(display);
  return wrapper;
}


function makeCaseRatingCounts(item, state, allowReset = true) {
  const counts = state.caseRatings?.get(item.id) || { good: 0, bad: 0 };
  const section = document.createElement("div");
  section.className = "case-rating-counts";
  if (!(counts.good > 0 || counts.bad > 0)) {
    section.hidden = true;
    return section;
  }
  for (const rating of ["good", "bad"]) {
    if (!(counts[rating] > 0)) continue;
    const count = document.createElement("span");
    count.className = `case-rating-count is-${rating}`;
    count.setAttribute("aria-label", `${ui(rating === "good" ? "goodPractice" : "needsPractice")} ${counts[rating]}`);
    count.append(ratingIcon(rating), String(counts[rating]));
    section.append(count);
  }
  if (allowReset) {
    const reset = document.createElement("button");
    reset.className = "reset-case-ratings";
    reset.type = "button";
    reset.textContent = ui("reset");
    reset.disabled = !(counts.good || counts.bad) || state.drill?.timerStatus === "running";
    section.append(reset);
  }
  return section;
}


function caseMetaParts(item) {
  const tags = typeof item.tags === "object" && !Array.isArray(item.tags) ? item.tags : {};
  const parts = [item.id, item.groupName];
  parts.push(...recognitionList(tags.recognition));
  if (tags.typeCode) parts.push(tags.typeCode);
  if (tags.parity) parts.push(tags.parity);
  if (tags.tcp) parts.push("TCP");
  return parts;
}


function caseGroupTitle(item, state) {
  const tags = typeof item.tags === "object" && !Array.isArray(item.tags) ? item.tags : {};
  if (state.dataset?.algset === "1l3t" && tags.parity && !String(item.groupName).toLowerCase().includes(tags.parity)) {
    return `${item.groupName} - ${tags.parity}`;
  }
  return item.groupName || ui("other");
}


function detailGroupLabel(item, state) {
  const tags = typeof item.tags === "object" && !Array.isArray(item.tags) ? item.tags : {};
  if (state.dataset?.algset === "1l3t" && tags.parity && !String(item.groupName).toLowerCase().includes(tags.parity)) {
    return `${item.groupName}-${tags.parity}`;
  }
  return item.groupName || ui("other");
}


function recognitionValues(state) {
  const cases = state.dataset?.cases || [];
  return sortedRecognitionValues(cases, state.dataset?.puzzle === "SQ1" && state.dataset?.algset === "csp");
}


function recognitionList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(text);
  return value ? [text(value)] : [];
}


function isCspDataset(cases) {
  return cases.some((item) => item.csp);
}


function cspRecognitionCategory(value) {
  const label = text(value);
  const digitSum = [...label.matchAll(/\d/g)].reduce((sum, match) => sum + Number(match[0]), 0);
  if (digitSum === 8) return "sum-eight";
  if (label === "Star") return "star";
  if (digitSum === 6) return "sum-six";
  if (["Pair", "I", "L"].includes(label)) return "red";
  if (/left|right/i.test(label)) return "green";
  return "blue";
}


function cspRecognitionOrder(value) {
  return ["sum-eight", "star", "sum-six", "red", "green", "blue"].indexOf(cspRecognitionCategory(value));
}


function sortedRecognitionValues(cases, isCsp = false) {
  return [...new Set(cases.flatMap((item) => recognitionList(item.tags?.recognition)))]
    .sort((a, b) => {
      if (isCsp) {
        const categoryOrder = cspRecognitionOrder(a) - cspRecognitionOrder(b);
        return categoryOrder || a.localeCompare(b);
      }
      const indexA = RECOGNITION_ORDER.indexOf(a);
      const indexB = RECOGNITION_ORDER.indexOf(b);
      if (indexA !== -1 || indexB !== -1) {
        if (indexA === -1) return 1;
        if (indexB === -1) return -1;
        return indexA - indexB;
      }
      return a.localeCompare(b);
    });
}


function recognitionClassName(value, isCsp = false) {
  if (isCsp) return `csp-recognition-${cspRecognitionCategory(value)}`;
  return `tag-${text(value).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}


function displayCaseName(item, state) {
  const name = text(item.name);
  if (state.dataset?.algset !== "obl" || state.dataset?.puzzle !== "SQ1") return name;
  return name.replaceAll("cee", "ce").replaceAll("eec", "ec");
}


function splitOblCompactName(label, state) {
  if (state.dataset?.algset !== "obl" || state.dataset?.puzzle !== "SQ1") return null;
  const name = text(label);
  if (name.length < 10) return null;
  const parts = name.split("|");
  return parts.length === 2 && parts[0] && parts[1] ? parts : null;
}


function makeCaseCard(template, item, state) {
  const node = template.content.firstElementChild.cloneNode(true);
  const currentBookmark = state.bookmarks?.get(item.id) || "";
  const isEditing = state.editingCaseId === item.id;
  const isCompact = state.viewMode === "compact" && !state.renderingDetail;
  const isList = state.viewMode === "list" && !state.renderingDetail;
  const isDetail = Boolean(state.renderingDetail) || state.viewMode === "full";
  const isCsp = state.dataset?.puzzle === "SQ1" && state.dataset?.algset === "csp";
  const recognitions = typeof item.tags === "object" && !Array.isArray(item.tags) ? recognitionList(item.tags.recognition) : [];
  const showRecognitionBadges = !(state.dataset?.puzzle === "FTO" && state.dataset?.algset === "lbt");

  node.dataset.caseId = item.id;
  node.classList.toggle("is-editing", isEditing);
  node.classList.toggle("is-detail-card", isDetail);
  node.classList.toggle("is-list-card", isList);
  node.classList.toggle("is-selected", state.selectedCaseId === item.id);
  node.classList.toggle("is-active-card", state.selectedCards?.has(item.id));
  node.classList.toggle("is-compact", isCompact);
  node.classList.toggle("is-obl-case", state.dataset?.algset === "obl" && state.dataset?.puzzle === "SQ1");
  node.classList.toggle("images-hidden", !state.imagesVisible || isList);
  node.classList.toggle("has-recognition-badges", showRecognitionBadges && !isEditing && (isDetail || isCompact || isList) && recognitions.length > 0);
  const caseName = displayCaseName(item, state);
  const titleLabel = isDetail ? `[${detailGroupLabel(item, state)}] ${caseName}` : caseName;
  renderCaseTitle(node.querySelector(".case-name"), titleLabel, {
    currentBookmark,
    titleParts: isCompact ? splitOblCompactName(caseName, state) : null,
  });
  node.querySelector(".case-meta").textContent = isDetail ? "" : caseMetaParts(item).filter(Boolean).join(" · ");
  renderSvgBox(node.querySelector(".svg-box"), item.svg);

  const cardTop = node.querySelector(".card-top");
  const setupSection = node.querySelector(".setup-section");
  const algSection = node.querySelector(".alg-section");

  if (isEditing) {
    setupSection.querySelector(".scramble").replaceWith(makeSetupEditor(item.scramble));
    algSection.querySelector(".algorithm-list").replaceWith(makeAlgorithmEditor(item.algorithms));
    if (state.dataset?.algset !== "f2l") node.append(makeRecognitionEditor(recognitions, recognitionValues(state), isCsp));
  } else {
    node.querySelector(".scramble").textContent = item.scramble || "-";

    const algorithmList = node.querySelector(".algorithm-list");
    for (const [index, algorithm] of item.algorithms.entries()) {
      const li = document.createElement("li");
      li.textContent = text(algorithm);
      if (state.renderingDetail && (state.dataset?.puzzle === "FTO" || (state.dataset?.puzzle === "3x3" && ["f2l", "oll", "pll"].includes(state.dataset?.algset)))) {
        li.classList.add("algorithm-playable");
        const play = document.createElement("button");
        play.type = "button";
        play.className = "play-case-algorithm";
        play.dataset.algorithmIndex = index;
        play.textContent = "▶";
        play.setAttribute("aria-label", `${ui("imageSimulator")} · ALG ${index + 1}`);
        play.title = `${ui("imageSimulator")} · ALG ${index + 1}`;
        const algorithmText = document.createElement("span");
        algorithmText.textContent = text(algorithm);
        li.replaceChildren(play, algorithmText);
      }
      const note = state.algorithmNotes?.get(item.id)?.[text(algorithm)];
      if (state.renderingDetail) {
        const count = window.AlgNoteMoveCount(text(algorithm), state.dataset?.puzzle);
        if (count !== null) {
          li.classList.add("algorithm-counted");
          const badge = document.createElement("span");
          badge.className = "algorithm-move-count";
          badge.textContent = `${count}수`;
          badge.setAttribute("aria-label", `총 회전수 ${count}수`);
          li.append(badge);
        }
      }
      if (isDetail && note) li.append(makeAlgorithmNote(text(algorithm), note));
      algorithmList.append(li);
    }
    if (showRecognitionBadges && (isDetail || isCompact || isList) && recognitions.length) cardTop.after(makeRecognitionBadges(recognitions, isCsp));
  }

  for (const button of node.querySelectorAll(".bookmark-button")) {
    const active = button.dataset.bookmark === currentBookmark;
    const bookmark = BOOKMARK_TYPES.find((item) => item.id === button.dataset.bookmark);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
    if (bookmark) {
      button.setAttribute("aria-label", ui(bookmark.labelKey));
      button.title = ui(bookmark.labelKey);
    }
  }
  node.querySelector(".edit-button").textContent = isEditing ? "×" : "✎";
  node.querySelector(".edit-button").setAttribute("aria-label", isEditing ? ui("closeEdit") : ui("edit"));
  node.querySelector(".edit-button").title = isEditing ? ui("closeEdit") : ui("edit");

  if (isCsp && item.csp) {
    renderCspCard(node, item, { isEditing, isCompact, isList, renderingDetail: state.renderingDetail });
    if (isDetail && !isEditing) {
      for (const [index, section] of [...node.querySelectorAll(".csp-parity")].entries()) {
        const algorithm = item.algorithms[index] || "";
        const note = state.algorithmNotes?.get(item.id)?.[algorithm];
        if (note) section.append(makeAlgorithmNote(algorithm, note));
      }
    }
  }
  for (const [index, editor] of [...node.querySelectorAll(".algorithm-editor")].entries()) {
    editor.dataset.originalAlgorithm = item.algorithms[index] || "";
    editor.parentElement.append(makeAlgorithmNoteEditor(state.algorithmNotes?.get(item.id)?.[editor.dataset.originalAlgorithm], isDetail));
  }
  if (isDetail) {
    const meta = document.createElement("div");
    meta.className = "case-detail-meta";
    const badges = node.querySelector(".recognition-badges");
    if (badges) meta.append(badges);
    meta.append(makeCaseRatingCounts(item, state));
    cardTop.after(meta);
  } else {
    const counts = makeCaseRatingCounts(item, state, false);
    if (isCompact) node.append(counts);
    else cardTop.firstElementChild.append(counts);
  }


  return node;
}


function renderCspCard(node, item, { isEditing, isCompact, isList, renderingDetail }) {
  node.classList.add("is-csp-case");
  const info = item.csp;
  node.querySelector(".case-meta").textContent = "";
  const summary = node.querySelector(".setup-section");
  summary.className = "csp-summary";
  summary.replaceChildren();
  const probability = document.createElement("span");
  probability.textContent = `${ui("cspProbability")} ${info.probabilityLabel}`;
  summary.append(probability);
  if (info.extraCount) {
    const counting = document.createElement("span");
    counting.className = "csp-counting has-extra-count";
    counting.textContent = ui("cspCountPlusOne");
    summary.append(counting);
  }

  const algorithms = node.querySelector(".alg-section");
  algorithms.className = "csp-algorithms";
  algorithms.replaceChildren();
  for (const [index, parity] of ["Odd", "Even"].entries()) {
    const section = document.createElement("section");
    section.className = `case-section csp-parity csp-${parity.toLowerCase()}`;
    const heading = document.createElement("h3");
    heading.textContent = parity;
    const content = document.createElement(isEditing ? "textarea" : "p");
    content.className = isEditing ? "algorithm-editor" : "csp-alg-text";
    if (isEditing) {
      content.rows = 4;
      content.value = item.algorithms[index] || "";
      content.setAttribute("aria-label", `${parity} ${ui("editAlgorithm")}`);
    } else {
      content.textContent = item.algorithms[index] || "—";
      const count = renderingDetail && window.AlgNoteMoveCount(item.algorithms[index] || "", "SQ1");
      if (typeof count === "number" && item.algorithms[index]) {
        content.classList.add("algorithm-counted");
        const badge = document.createElement("span");
        badge.className = "algorithm-move-count";
        badge.textContent = `${count}수`;
        badge.setAttribute("aria-label", `총 회전수 ${count}수`);
        content.append(badge);
      }
    }
    section.append(heading, content);
    algorithms.append(section);
  }
  if (isEditing) {
    const actions = document.createElement("div");
    actions.className = "edit-actions";
    for (const [className, label] of [["save-edit-button", "save"], ["cancel-edit-button", "cancel"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.textContent = ui(label);
      actions.append(button);
    }
    algorithms.append(actions);
  }
  if (!isCompact && !isList) {
    const shapes = document.createElement("p");
    shapes.className = "csp-shape-names";
    shapes.textContent = `U: ${info.u.name}\nD: ${info.d.name}`;
    summary.before(shapes);
    if (info.notes) {
      const notes = document.createElement("p");
      notes.className = "csp-notes";
      notes.textContent = info.notes;
      summary.after(notes);
    }
    const pending = document.createElement("p");
    pending.className = "csp-pending";
    pending.textContent = ui("cspSetupPending");
    node.append(pending);
  }
}


function renderCaseTitle(title, label, { currentBookmark, titleParts = null }) {
  title.replaceChildren();

  const labelNode = document.createElement("span");
  labelNode.className = "case-title-text";
  if (titleParts) {
    const firstLine = document.createElement("span");
    firstLine.textContent = `${titleParts[0]}|`;
    const secondLine = document.createElement("span");
    secondLine.textContent = titleParts[1];
    labelNode.append(firstLine, secondLine);
  } else {
    labelNode.textContent = label;
  }
  title.append(labelNode);

  const badges = document.createElement("span");
  badges.className = "case-title-badges";

  const bookmark = BOOKMARK_TYPES.find((item) => item.id === currentBookmark);
  if (bookmark) {
    const badge = document.createElement("span");
    badge.className = `case-title-badge case-title-bookmark bookmark-${bookmark.id}`;
    badge.textContent = bookmark.mark;
    badge.title = ui(bookmark.labelKey);
    badges.append(badge);
  }

  if (badges.children.length) title.append(badges);
}


function renderSvgBox(box, svg) {
  if (text(svg).trim()) {
    box.innerHTML = svg;
    box.classList.remove("is-missing");
    return;
  }

  box.replaceChildren();
  box.classList.add("is-missing");
  const message = document.createElement("span");
  message.className = "image-missing-message";
  message.textContent = ui("noImage");
  box.append(message);
}


function makeSetupEditor(scramble) {
  const textarea = document.createElement("textarea");
  textarea.className = "setup-editor";
  textarea.rows = 3;
  textarea.value = text(scramble);
  textarea.setAttribute("aria-label", ui("editSetup"));
  return textarea;
}


function makeAlgorithmEditor(algorithms) {
  const wrapper = document.createElement("div");
  wrapper.className = "algorithm-editor-list";

  const values = algorithms.length ? algorithms : [""];
  for (const algorithm of values) {
    wrapper.append(makeAlgorithmEditorRow(algorithm));
  }

  const actions = document.createElement("div");
  actions.className = "edit-actions";

  const addButton = document.createElement("button");
  addButton.className = "add-algorithm-button";
  addButton.type = "button";
  addButton.textContent = `+ ${ui("algorithm")}`;

  const saveButton = document.createElement("button");
  saveButton.className = "save-edit-button";
  saveButton.type = "button";
  saveButton.textContent = ui("save");

  const cancelButton = document.createElement("button");
  cancelButton.className = "cancel-edit-button";
  cancelButton.type = "button";
  cancelButton.textContent = ui("cancel");

  actions.append(addButton, saveButton, cancelButton);
  wrapper.append(actions);
  return wrapper;
}


function makeAlgorithmNoteEditor(value = "", showSaved = false) {
  const field = document.createElement("div");
  field.className = "card-algorithm-note-field";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "toggle-card-algorithm-note";
  toggle.textContent = ui(showSaved && value ? "lessNote" : "addNote");
  toggle.setAttribute("aria-expanded", String(Boolean(showSaved && value)));
  const label = document.createElement("label");
  label.className = "card-algorithm-note-input";
  label.hidden = !(showSaved && value);
  const title = document.createElement("span");
  title.textContent = ui("algorithmNotes");
  const input = document.createElement("textarea");
  input.className = "card-algorithm-note-editor";
  input.rows = 2;
  input.value = value;
  label.append(title, input);
  field.append(toggle, label);
  return field;
}


function makeAlgorithmEditorRow(algorithm) {
  const row = document.createElement("div");
  row.className = "algorithm-editor-row";

  const handle = document.createElement("button");
  handle.className = "algorithm-drag-handle icon-button";
  handle.type = "button";
  handle.textContent = "⠿";
  handle.setAttribute("aria-label", ui("dragAlgorithm"));
  handle.title = ui("dragAlgorithm");

  const textarea = document.createElement("textarea");
  textarea.className = "algorithm-editor";
  textarea.rows = 2;
  textarea.value = text(algorithm);
  textarea.setAttribute("aria-label", ui("editAlgorithm"));

  const removeButton = document.createElement("button");
  removeButton.className = "remove-algorithm-button icon-button";
  removeButton.type = "button";
  removeButton.textContent = "×";
  removeButton.setAttribute("aria-label", ui("deleteAlgorithm"));
  removeButton.title = ui("deleteAlgorithm");

  row.append(handle, textarea, removeButton);
  return row;
}


function makeRecognitionBadges(recognitions, isCsp = false) {
  const section = document.createElement("div");
  section.className = "recognition-badges";

  for (const recognition of recognitions) {
    const badge = document.createElement("span");
    badge.className = `tag-badge ${recognitionClassName(recognition, isCsp)}`;
    badge.textContent = recognition;
    section.append(badge);
  }
  return section;
}


function makeRecognitionEditor(recognitions, values, isCsp = false) {
  const section = document.createElement("div");
  section.className = "case-section recognition-edit-section";

  const title = document.createElement("h3");
  title.textContent = "recognition";

  const badges = document.createElement("div");
  badges.className = "recognition-toggle-list";

  const selected = new Set(recognitions);
  for (const value of values) {
    const label = document.createElement("label");
    label.className = "recognition-toggle";

    const input = document.createElement("input");
    input.className = "recognition-editor";
    input.type = "checkbox";
    input.value = value;
    input.checked = selected.has(value);

    const badge = document.createElement("span");
    badge.className = `tag-badge ${recognitionClassName(value, isCsp)}`;
    badge.textContent = value;

    label.append(input, badge);
    badges.append(label);
  }

  section.append(title, badges);
  return section;
}


function makeLiveDrillCard(template, item, state) {
  const card = makeCaseCard(template, { ...item, scramble: state.drill.currentSetup }, {
    ...state, viewMode: "full", imagesVisible: true, editingCaseId: "", selectedCaseId: "", selectedCards: null,
  });
  card.querySelector(".quick-actions").remove();
  card.querySelectorAll("button").forEach((button) => button.remove());
  card.querySelectorAll(".algorithm-note-text").forEach((note) => note.classList.add("is-expanded"));
  return card;
}


function renderCaseDetail(container, template, item, state) {
  if (!item) {
    container.hidden = true;
    container.replaceChildren();
    return;
  }

  const detailState = {
    ...state,
    renderingDetail: true,
  };
  const top = document.createElement("div");
  top.className = "case-detail-top";

  const prevButton = document.createElement("button");
  prevButton.className = "detail-nav-button prev-detail-button";
  prevButton.type = "button";
  prevButton.textContent = ui("previousAlgorithm");
  prevButton.disabled = !state.detailNav?.hasPrev;

  const nextButton = document.createElement("button");
  nextButton.className = "detail-nav-button next-detail-button";
  nextButton.type = "button";
  nextButton.textContent = ui("nextAlgorithm");
  nextButton.disabled = !state.detailNav?.hasNext;

  const closeButton = document.createElement("button");
  closeButton.className = "close-detail-button";
  closeButton.type = "button";
  closeButton.textContent = ui("close");

  top.append(prevButton, nextButton, closeButton);

  const card = makeCaseCard(template, item, detailState);
  container.replaceChildren(top, card);
  container.hidden = false;
  updateAlgorithmNoteOverflow(container);
}


function updateAlgorithmNoteOverflow(container) {
  requestAnimationFrame(() => {
    for (const note of container.querySelectorAll(".algorithm-note")) {
      const text = note.querySelector(".algorithm-note-text");
      const more = note.querySelector(".toggle-algorithm-note");
      if (more) more.hidden = text.scrollHeight <= text.clientHeight;
    }
  });
}


function renderCases(grid, template, rows, state) {
  const fragment = document.createDocumentFragment();

  for (const item of rows) {
    fragment.append(makeCaseCard(template, item, state));
  }

  grid.replaceChildren(fragment);
  if (state.viewMode === "full") updateAlgorithmNoteOverflow(grid);
}


function renderGroupedCases(grid, template, rows, state) {
  const fragment = document.createDocumentFragment();
  const groupOrder = [];
  const byGroup = new Map();

  for (const item of rows) {
    const title = caseGroupTitle(item, state);
    if (!byGroup.has(title)) {
      byGroup.set(title, []);
      groupOrder.push(title);
    }
    byGroup.get(title).push(item);
  }

  for (const titleText of groupOrder) {
    const section = document.createElement("section");
    section.className = "case-group-section";

    const title = document.createElement("h2");
    title.className = "case-group-title";
    title.dataset.groupTitle = titleText;
    title.textContent = titleText;
    section.append(title);

    const groupGrid = document.createElement("div");
    groupGrid.className = "case-grid grouped-grid";
    groupGrid.dataset.viewMode = state.viewMode;
    groupGrid.dataset.columns = state.columns;
    groupGrid.style.setProperty("--image-size", `${state.imageSize}px`);

    for (const item of byGroup.get(titleText)) {
      groupGrid.append(makeCaseCard(template, item, state));
    }

    section.append(groupGrid);
    fragment.append(section);
  }

  grid.replaceChildren(fragment);
}


function renderCasesByRecognition(grid, template, rows, state) {
  const fragment = document.createDocumentFragment();
  const otherLabel = ui("other");
  const groupOrder = [...new Set(rows.flatMap((item) => recognitionList(item.tags?.recognition).length ? recognitionList(item.tags?.recognition) : [otherLabel]))].sort();

  for (const recognition of groupOrder) {
    const section = document.createElement("section");
    section.className = "recognition-section";

    const title = document.createElement("h2");
    title.className = "recognition-title";
    title.textContent = recognition;
    section.append(title);

    const groupGrid = document.createElement("div");
    groupGrid.className = "case-grid recognition-grid";
    groupGrid.dataset.columns = state.columns;
    groupGrid.dataset.viewMode = state.viewMode;

    for (const item of rows.filter((candidate) => {
      const values = recognitionList(candidate.tags?.recognition);
      return values.length ? values.includes(recognition) : recognition === otherLabel;
    })) {
      groupGrid.append(makeCaseCard(template, item, state));
    }

    section.append(groupGrid);
    fragment.append(section);
  }

  grid.replaceChildren(fragment);
}


return {
  renderCases,
  renderGroupedCases,
  renderCasesByRecognition,
  makeLiveDrillCard,
  renderCaseDetail,
  renderGroupFilterOptions,
  renderRecognitionFilterOptions,
  renderBookmarkFilterOptions,
  renderDrillFilterOptions,
  renderSummary,
  makeAlgorithmNoteEditor,
};
})();
