const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(process.argv[2] || "app/js/app.js", "utf8");
const context = vm.createContext({
  state: { dataset: { puzzle: "FTO" }, drill: { aufMode: "none", viewpoints: ["none"] } },
  randomItem: (values) => values[0],
  randomLeadingAufMove: () => "",
  DRILL_AUF_FIXED_MOVES: { u: "U", up: "U'", u2: "U2" },
  t: (key) => key,
});
for (const name of ["DRILL_AUF_MODES", "FTO_VIEWPOINTS", "DRILL_VIEWPOINTS"]) {
  vm.runInContext(source.match(new RegExp(`const ${name} = [^;]+;`))[0], context);
}
for (const name of ["isZbll", "isFtoDrill", "supportsDrillViewpoints", "normalizeDrillViewpoints",
  "normalizeDrillAufMode", "drillAufMoves", "supportsDrillAuf", "makeFtoDrillSetup", "makeDrillSetup"]) {
  const match = source.match(new RegExp(`function ${name}\\([^]*?\\n\\}`));
  assert.ok(match, name);
  vm.runInContext(match[0], context);
}
const drill = context.state.drill;
const make = (scramble) => context.makeDrillSetup({ scramble });
const original = "U L F R' BR B BL' D' U'";
drill.viewpoints = ["+120"];
assert.equal(make(original), "U R BR B' BL L F' D' U'");
assert.equal(make("Br' Bl B Rw"), "BL' F L Bw");
drill.viewpoints = ["-120"];
assert.equal(make(original), "U B BL L' F R BR' D' U'");
assert.equal(make("Br' Bl B Rw"), "F' BR R Lw");
drill.viewpoints = ["y2"];
assert.equal(make(original), original);
assert.equal(context.normalizeDrillAufMode("up"), "random");

let checked = 0;
for (const set of ["1l3t", "lbt"]) {
  for (const item of JSON.parse(fs.readFileSync(`alg/fto/${set}/cases.json`, "utf8")).cases) {
    drill.viewpoints = ["none"];
    assert.equal(make(item.scramble), item.scramble);
    drill.viewpoints = ["+120"];
    const rotated = make(item.scramble);
    assert.equal(make(make(rotated)), item.scramble);
    drill.viewpoints = ["-120"];
    assert.equal(make(rotated), item.scramble);
    checked++;
  }
}

drill.viewpoints = ["+120"];
drill.aufMode = "random";
for (const front of ["", "U", "U'"]) {
  context.randomLeadingAufMove = () => front;
  for (const leading of ["", "U", "U'"]) {
    const turns = ["", "U", "U'"];
    const expected = turns[(turns.indexOf(front) + turns.indexOf(leading)) % 3];
    for (const tail of ["", " U", " U'", " U U"]) {
      assert.equal(make(leading + " L U B" + tail), (expected + " R U L" + tail).trim());
    }
  }
}
context.randomLeadingAufMove = () => "";
drill.aufMode = "u";
context.state.dataset.puzzle = "3x3";
assert.equal(make("R U"), "R U U");
assert.equal(make(""), "noSetup");
console.log(`PASS: ${checked} FTO scrambles, both viewpoints, leading AUF, preserved endings and 3x3`);
