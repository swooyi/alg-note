const params = new URLSearchParams(location.search);
const fileMode = location.protocol === "file:";
const paletteOrigin = fileMode ? "null" : location.origin;
const paletteTarget = fileMode ? "*" : paletteOrigin;
const statusText = document.querySelector("#status");
const colorInput = document.querySelector("#color");
const faceColors = document.querySelector("#face-colors");
const colorToggle = document.querySelector("#color-toggle");
let markOnly = false;
for (const [face, color] of params) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) continue;
  const button = document.createElement("button");
  const chip = document.createElement("span");
  chip.className = "chip";
  button.type = "button";
  button.style.setProperty("--chip", color);
  button.dataset.color = color.toLowerCase();
  button.append(chip);
  button.title = face;
  button.setAttribute("aria-label", face);
  button.onclick = () => {
    markOnly = false;
    colorInput.value = color;
    syncColor();
    previewSlot();
    document.querySelector("#picker").hidePopover();
    colorToggle.focus();
  };
  faceColors.append(button);
}
document.querySelector("#face-heading").hidden = !faceColors.childElementCount;

const onlyButton = document.querySelector("#mark-only");
onlyButton.onclick = () => {
  markOnly = true;
  syncColor();
  previewSlot();
  document.querySelector("#picker").hidePopover();
  colorToggle.focus();
};
function syncColor() {
  colorToggle.style.setProperty("--chip", colorInput.value);
  colorToggle.classList.toggle("mark-only", markOnly);
  colorToggle.title = markOnly ? "마킹만" : colorInput.value;
  onlyButton.setAttribute("aria-pressed", String(markOnly));
  for (const button of faceColors.children) {
    button.setAttribute("aria-pressed", String(!markOnly && button.dataset.color === colorInput.value));
  }
}
colorInput.addEventListener("input", () => { markOnly = false; syncColor(); });
const markInput = document.querySelector("#mark");
const remove = document.querySelector("#remove");
const slots = document.querySelector("#slots");
const size = document.querySelector("#mark-size");
const sizeLabel = document.querySelector("#size-label");
function showSize() { sizeLabel.textContent = size.value + "%"; }
size.oninput = () => { showSize(); previewSlot(); };
const outlineEnabled = document.querySelector("#outline-enabled");
const outlineColor = document.querySelector("#outline-color");
const outlineWidth = document.querySelector("#outline-width");
const outlineWidthLabel = document.querySelector("#outline-width-label");
function showOutlineWidth() { outlineWidthLabel.textContent = outlineWidth.value + "%"; }
outlineWidth.oninput = () => { showOutlineWidth(); previewSlot(); };
outlineEnabled.onchange = () => { outlineColor.disabled = outlineWidth.disabled = !outlineEnabled.checked; previewSlot(); };
outlineColor.oninput = previewSlot;
markInput.oninput = previewSlot;
colorInput.addEventListener("input", previewSlot);
let brushes = [];
let index = 0;
function previewSlot() {
  const button = slots.children[index];
  if (!button) return;
  button.style.backgroundColor = markOnly ? "" : colorInput.value;
  button.style.boxShadow = outlineEnabled.checked ? `inset 0 0 0 ${3 * Number(outlineWidth.value) / 100}px ${outlineColor.value}` : "";
  button.style.fontSize = 16 * Number(size.value) / 100 + "px";
  button.textContent = markInput.value.trim();
}

function choose(i) {
  index = i;
  const brush = brushes[i];
  markOnly = brush?.color === null;
  colorInput.value = brush?.color || colorInput.defaultValue;
  markInput.value = brush?.mark || "";
  outlineEnabled.checked = Boolean(brush?.outline);
  outlineColor.disabled = outlineWidth.disabled = !outlineEnabled.checked;
  outlineColor.value = brush?.outline || outlineColor.defaultValue;
  outlineWidth.value = brush?.outlineWidth ?? 100;
  showOutlineWidth();
  size.value = brush?.size || 100;
  showSize();
  syncColor();
  remove.hidden = !brush;
  document.querySelector("#save").textContent = brush ? "변경 저장" : "등록";
  for (const [n, button] of Array.from(slots.children).entries()) {
    const item = brushes[n];
    button.style.backgroundColor = item?.color || "";
    button.style.boxShadow = item?.outline ? `inset 0 0 0 ${3 * (item.outlineWidth ?? 100) / 100}px ${item.outline}` : "";
    button.style.fontSize = 16 * (item?.size ?? 100) / 100 + "px";
    button.textContent = item ? item.mark : "+";
    button.title = (n + 1) + "번 칸 " + (item ? (item.color ?? "마킹만") + " " + item.mark : "등록");
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", String(i === n));
  }
}
for (let i = 0; i < 12; i++) {
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => { choose(i); statusText.textContent = ""; };
  slots.append(button);
}
function send(data) {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage(data, paletteTarget);
  } else statusText.textContent = "생성기에서 관리 창을 다시 열어 주세요.";
}
function save(brush) {
  if (brushes.length === 12) send({ type: "save-palette-slot", index, original: brushes[index], brush });
}
document.querySelector("form").onsubmit = event => {
  event.preventDefault();
  save({ color: markOnly ? null : colorInput.value, mark: markInput.value.trim(), size: Number(size.value), outline: outlineEnabled.checked ? outlineColor.value : null, outlineWidth: Number(outlineWidth.value) });
};
remove.onclick = () => save(null);
document.querySelector("#cancel-edit").onclick = () => window.close();
window.addEventListener("message", event => {
  if (event.source !== window.opener || event.origin !== paletteOrigin) return;
  const data = event.data;
  if (data?.type === "palette-error") statusText.textContent = data.error;
  if (data?.type !== "palette-slots" || data.slots.length !== 12) return;
  brushes = data.slots;
  choose(Number.isInteger(data.index) && data.index >= 0 && data.index < 12 ? data.index : 0);
  statusText.textContent = data.message || "";
});
send({ type: "get-palette-slots", index: Number(params.get("slot")) });
