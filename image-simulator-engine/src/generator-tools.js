const sharedPalette = { 흰색: "#ffffff", 노랑: "#fff100", 빨강: "#ff0d00", 주황: "#ff981c", 파랑: "#1265ff", 초록: "#67e000", 회색: "#898888", 보라: "#643d94", 다크블랙: "#424242" };
let generatorFeedbackTimer;
let generatorFeedbackHideTimer;
function showGeneratorFeedback(message) {
  let popup = document.getElementById('generator-feedback');
  if (!popup) {
    popup = document.createElement('div');
    popup.id = 'generator-feedback';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    document.body.append(popup);
  }
  clearTimeout(generatorFeedbackTimer);
  clearTimeout(generatorFeedbackHideTimer);
  popup.textContent = message;
  popup.hidden = false;
  void popup.offsetWidth;
  popup.classList.add('visible');
  generatorFeedbackTimer = setTimeout(() => {
    popup.classList.remove('visible');
    generatorFeedbackHideTimer = setTimeout(() => { popup.hidden = true; }, 200);
  }, 2200);
}
window.showGeneratorFeedback = showGeneratorFeedback;
async function copyGeneratorPng(makePng, notify = showGeneratorFeedback) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    notify("이 환경에서는 이미지 복사를 지원하지 않습니다. PNG 저장을 이용하세요.");
    return;
  }
  try {
    const item = new ClipboardItem({ "image/png": Promise.resolve().then(makePng) });
    await navigator.clipboard.write([item]);
    notify("PNG 이미지를 클립보드에 복사했습니다.");
  } catch (error) {
    notify(error.name === "NotAllowedError" ? "이미지 복사 권한을 확인하세요." : "이미지 복사 실패: " + error.message);
  }
}
function markingSize(value) {
  return Number.isFinite(value) ? Math.max(50, Math.min(200, value)) : 100;
}
function outlineWidth(value) {
  return Number.isFinite(value) ? Math.max(100, Math.min(200, value)) : 100;
}
function outlineColor(value) {
  return typeof value === "string" ? value : value?.color;
}
function outlineScale(value) {
  return outlineWidth(value?.width) / 100;
}
function validOutline(value) {
  return typeof value === "string" ? /^#[0-9a-f]{6}$/i.test(value)
    : Boolean(value && /^#[0-9a-f]{6}$/i.test(value.color) && Number.isFinite(value.width) && value.width >= 25 && value.width <= 300
      && (value.group === undefined || (typeof value.group === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value.group))));
}
function stampMark(texts, sizes, outlines, id, brush) {
  if (brush.mark === undefined) return;
  if (brush.outline) outlines[id] = { color: brush.outline, width: outlineWidth(brush.outlineWidth) };
  else delete outlines[id];
  if (brush.mark) texts[id] = brush.mark;
  else delete texts[id];
  if (brush.mark && brush.size !== 100) sizes[id] = markingSize(brush.size);
  else delete sizes[id];
}
let customBrush = null;
if (!document.body.classList.contains("case-player")) {
  const panel = document.querySelector(".shared-notation, .input-panel");
  const nav = document.querySelector(".header-navigation, nav.tabs");
  const header = document.querySelector("main > header");
  const toggle = document.createElement("button");
  panel.id = "generator-input-panel";
  nav.id = "generator-navigation";
  toggle.type = "button";
  toggle.setAttribute("aria-controls", panel.id + " " + nav.id);
  function expand(on) {
    panel.hidden = nav.hidden = !on;
    toggle.textContent = on ? "상단 접기" : "상단 펼치기";
    toggle.setAttribute("aria-expanded", String(on));
  }
  toggle.onclick = () => expand(panel.hidden);
  (header.querySelector(".history-controls") || header).append(toggle);
  expand(true);

  const palette = document.querySelector("#palette, #cube-palette, #sq-palette");
  if (palette) {
    const legacyKey = "alg-note.custom-sticker-palette.v1";
    const slotPrefix = "alg-note.custom-sticker-palette.slot.";
    const row = document.createElement("div");
    row.className = "custom-palette-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "커스텀 팔레트");
    const heading = document.createElement("div");
    heading.className = "custom-palette-heading";
    const label = document.createElement("span");
    label.textContent = "커스텀 팔레트";
    const manage = document.createElement("button");
    manage.type = "button";
    manage.textContent = "수정";
    manage.setAttribute("aria-label", "커스텀 팔레트 수정");
    const options = document.querySelector("#palette-options");
    const togglePalette = document.querySelector(".palette-toggle");
    togglePalette.onclick = () => {
      options.hidden = !options.hidden;
      togglePalette.setAttribute("aria-expanded", String(!options.hidden));
    };
    heading.append(label, manage);
    palette.after(heading, row);
    let active = -1;
    let popup;
    const fileMode = location.protocol === "file:";
    const paletteOrigin = fileMode ? "null" : location.origin;
    const paletteTarget = fileMode ? "*" : paletteOrigin;
    let basicColor = sharedPalette.흰색;
    for (const [name, color] of Object.entries(sharedPalette)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.style.backgroundColor = color;
      button.title = name;
      button.setAttribute("aria-label", name);
      button.dataset.color = color;
      button.onclick = () => {
        active = -1;
        basicColor = color;
        customBrush = { color };
        refresh();
      };
      palette.append(button);
    }


    function readSlot(index) {
      const value = localStorage.getItem(slotPrefix + index);
      const brush = value === null
        ? JSON.parse(localStorage.getItem(legacyKey) || "[]")?.[index]
        : JSON.parse(value);
      return brush && (brush.color === null || /^#[0-9a-f]{6}$/i.test(brush.color)) && typeof brush.mark === "string" && brush.mark.length <= 20
        ? { color: brush.color, mark: brush.mark, size: markingSize(brush.size), outline: /^#[0-9a-f]{6}$/i.test(brush.outline) ? brush.outline : null, outlineWidth: outlineWidth(brush.outlineWidth) } : null;
    }

    function refresh() {
      for (const [index, button] of Array.from(row.children).entries()) {
        let brush;
        try { brush = readSlot(index); } catch { brush = null; }
        if (index === active) {
          customBrush = brush;
          if (!brush) active = -1;
        }
        button.style.backgroundColor = brush?.color || "";
        button.style.boxShadow = brush?.outline ? `inset 0 0 0 ${3 * outlineWidth(brush.outlineWidth) / 100}px ${brush.outline}` : "";
        button.textContent = brush ? brush.mark : "+";
        button.title = "커스텀 " + (index + 1) + (brush ? " 선택 " + [brush.color ?? "마킹만", brush.mark].join(" ").trim() : " 등록");
        button.setAttribute("aria-label", button.title);
        button.setAttribute("aria-pressed", String(active === index));
      }
      for (const button of palette.children) button.setAttribute("aria-pressed", String(active < 0 && button.dataset.color === basicColor));
      palette.classList.toggle("custom-brush-active", active >= 0);
    }

    function sendSlots(index, message = "") {
      const slots = Array.from(row.children, (_, i) => readSlot(i));
      if (index === -1) index = Math.max(0, slots.findIndex(Boolean));
      popup.postMessage({ type: "palette-slots", slots, index, message }, paletteTarget);
    }
    let pendingSlot = -1;
    function openCustomEditor() {
      const index = pendingSlot;
      if (popup && !popup.closed) {
        if (index >= 0) sendSlots(index);
        popup.focus();
        return;
      }
      const faces = sharedPalette;
      const url = new URL("./custom-palette.html", location.href);
      url.search = new URLSearchParams(faces).toString();
      url.searchParams.set("slot", index < 0 ? active : index);
      popup = window.open(url, "_blank", "popup,width=420,height=520");
      if (!popup) window.alert("커스텀 팔레트를 열려면 팝업을 허용해 주세요.");
    }
    manage.onclick = openCustomEditor;
    for (let i = 0; i < 12; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.onclick = () => {
        pendingSlot = i;
        if (!readSlot(i)) { manage.focus(); return; }
        active = i;
        refresh();
      };
      row.append(button);
    }
    refresh();
    window.addEventListener("storage", event => {
      if (!event.key || event.key === legacyKey || event.key.startsWith(slotPrefix)) refresh();
    });
    window.addEventListener("message", event => {
      if (!popup || popup.closed || event.source !== popup || event.origin !== paletteOrigin) return;
      const data = event.data;
      try {
        if (data?.type === "get-palette-slots") return sendSlots(data.index);
        if (data?.type !== "save-palette-slot" || !Number.isInteger(data.index) || data.index < 0 || data.index >= 12) return;
        const brush = data.brush;
        if (brush?.outline != null && !/^#[0-9a-f]{6}$/i.test(brush.outline)) return;
        if (brush !== null && (!brush || (brush.color !== null && !/^#[0-9a-f]{6}$/i.test(brush.color)) || typeof brush.mark !== "string" || brush.mark.length > 20)) return;
        if (JSON.stringify(readSlot(data.index)) !== JSON.stringify(data.original)) {
          return sendSlots(data.index, "다른 창에서 변경한 최신 값을 불러왔습니다.");
        }
        localStorage.setItem(slotPrefix + data.index, JSON.stringify(brush));
        refresh();
        sendSlots(data.index, brush ? "저장했습니다." : "칸을 비웠습니다.");
      } catch {
        popup.postMessage({ type: "palette-error", error: "팔레트를 읽거나 저장할 수 없습니다." }, paletteTarget);
      }
    });
    window.addEventListener("pagehide", () => popup?.close());
  }
}
function setSimulatorFaceSymbolSize(value) {
  const input = document.getElementById("sim-face-symbol-size");
  input.value = String(value);
  document.getElementById("sim-face-symbol-size-value").textContent = input.value + "%";
}
function initSimulatorDisplayOptions(prefix, redraw) {
  if (document.body.classList.contains("case-player")) return;
  const byId = id => document.getElementById(id);
  const toolbar = byId(prefix + "sim-speed").closest(".sim-toolbar");
  toolbar.classList.add("sim-speed-row");
  byId(prefix + "sim-viewpoints").append(byId(prefix + "sim-camera"));
  const options = byId("view-display-options");
  const imageSize = byId("face-symbol-size");
  const simSize = byId("sim-face-symbol-size");
  simSize.addEventListener("input", () => {
    setSimulatorFaceSymbolSize(simSize.value);
    redraw();
  });
  for (const panel of options.querySelectorAll("[popover]")) {
    panel.addEventListener("beforetoggle", event => {
      if (event.newState !== "open") return;
      const rect = panel.previousElementSibling.getBoundingClientRect();
      panel.style.left = Math.max(4, Math.min(innerWidth - 188, rect.right - 180)) + "px";
      panel.style.top = Math.max(4, rect.bottom + 74 > innerHeight ? rect.top - 70 : rect.bottom + 4) + "px";
    });
  }
  return tab => {
    for (const panel of options.querySelectorAll(":popover-open")) panel.hidePopover();
    imageSize.closest("label").hidden = tab === "simulator";
    simSize.closest("label").hidden = tab !== "simulator";
    byId("mark-orientation-option").hidden = tab !== "simulator";
    if (tab === "simulator") toolbar.after(options);
    else byId(prefix ? tab + "-view" : tab + "-view-mode").append(options);
  };
}

function mountSimulatorSpeed(stage, input, save = () => {}) {
  const values = [200, 400, 600, 800];
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.className = 'sim-speed-button';
  trigger.textContent = '배속 ▾';
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  const menu = document.createElement('div');
  menu.id = input.id + '-menu'; menu.className = 'sim-speed-menu'; menu.popover = 'auto';
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', '자동재생 회전 시간');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.popoverTargetElement = menu;
  const buttons = values.map(ms => {
    const button = document.createElement('button');
    button.type = 'button'; button.setAttribute('role', 'menuitemradio');
    button.textContent = ms + ' ms'; button.tabIndex = -1;
    button.onclick = () => {
      setValue(ms); save('speed', ms); menu.hidePopover(); trigger.focus();
    };
    menu.append(button); return button;
  });
  function setValue(value) {
    const number = Number(value);
    const nearest = Number.isFinite(number) ? values.reduce((a, b) => Math.abs(a-number) <= Math.abs(b-number) ? a : b) : 400;
    input.value = String(nearest);
    buttons.forEach((button, index) => button.setAttribute('aria-checked', String(values[index] === nearest)));
    return nearest;
  }
  function position() {
    const rect = trigger.getBoundingClientRect();
    const width = menu.offsetWidth, height = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(innerWidth-width-4, rect.right-width)) + 'px';
    menu.style.top = Math.max(4, Math.min(innerHeight-height-4, rect.bottom+4)) + 'px';
  }
  menu.addEventListener('toggle', () => {
    const open = menu.matches(':popover-open');
    trigger.setAttribute('aria-expanded', String(open));
    if (open) { position(); buttons[values.indexOf(Number(input.value))].focus(); }
  });
  trigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); menu.showPopover();
    }
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation(); menu.hidePopover(); trigger.focus(); return;
    }
    const index = buttons.indexOf(document.activeElement);
    const next = {ArrowDown:(index+1)%4, ArrowUp:(index+3)%4, Home:0, End:3}[event.key];
    if (next != null) { event.preventDefault(); event.stopPropagation(); buttons[next].focus(); }
    if (event.key === 'Tab') menu.hidePopover();
  });
  window.addEventListener('resize', () => { if (menu.matches(':popover-open')) position(); });
  document.addEventListener('scroll', () => { if (menu.matches(':popover-open')) position(); }, true);
  input.closest('label').hidden = true;
  const range = document.getElementById(input.id + '-range');
  if (range) range.hidden = true;
  input.onchange = () => setValue(input.value);
  stage.classList.add('sim-speed-stage'); stage.append(trigger, menu);
  setValue(400);
  return {setValue};
}
