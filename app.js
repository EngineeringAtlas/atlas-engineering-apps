/* ===== CORE: settings store, packing engine, packing list, results rendering ===== */
// ============================================================================
// CORE ENGINE CONFIGURATION & CONSTANTS
// ============================================================================
// ---- Central settings store used by Admin Tools (defaults live next to the code that uses them) ----
const CFG = (() => {
  const KEY = "tpp_admin_cfg_v1", defs = [], by = {};
  let ov = {};
  try { ov = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { ov = {}; }
  return {
    defs, by,
    reg(list) { list.forEach(d => { if (!by[d.k]) { by[d.k] = d; defs.push(d); } }); },
    get(k) { const d = by[k]; return ov[k] !== undefined ? ov[k] : d ? d.v : undefined; },
    isMod(k) { return ov[k] !== undefined; },
    set(k, v) { if (v === by[k].v) delete ov[k]; else ov[k] = v; },
    reset(k) { delete ov[k]; },
    resetMod(m) { defs.filter(d => d.m === m).forEach(d => delete ov[d.k]); },
    save() { try { localStorage.setItem(KEY, JSON.stringify(ov)); } catch (e) {} },
    applyAll() { defs.forEach(d => { if (d.a) d.a(this.get(d.k)); }); }
  };
})();

(() => {
  // ----- Truck plan settings (applied straight to the packing engine constants) -----
  CFG.reg([
    { m: "t", g: "Truck sizes", k: "t.L10", n: "10 Wheeler - length", u: "m", v: 9.3, min: 0.1, d: "Loaded into Truck length when 10 Wheeler is selected" },
    { m: "t", g: "Truck sizes", k: "t.W10", n: "10 Wheeler - width", u: "m", v: 2.3, min: 0.1, d: "Loaded into Truck width when 10 Wheeler is selected" },
    { m: "t", g: "Truck sizes", k: "t.H10", n: "10 Wheeler - height", u: "m", v: 2.3, min: 0.1, d: "Loaded into Truck height when 10 Wheeler is selected" },
    { m: "t", g: "Truck sizes", k: "t.L6", n: "6 Wheeler - length", u: "m", v: 6.2, min: 0.1, d: "Loaded into Truck length when 6 Wheeler is selected" },
    { m: "t", g: "Truck sizes", k: "t.W6", n: "6 Wheeler - width", u: "m", v: 2.3, min: 0.1, d: "Loaded into Truck width when 6 Wheeler is selected" },
    { m: "t", g: "Truck sizes", k: "t.H6", n: "6 Wheeler - height", u: "m", v: 2.3, min: 0.1, d: "Loaded into Truck height when 6 Wheeler is selected" },
    { m: "t", g: "Packing rules", k: "t.sixLen", n: "Single-row truck length limit", u: "m", v: 6.2, min: 0.1, d: "Trucks shorter than this carry only ONE row of stacks", a: v => { SIX_WHEELER_LENGTH = v; } },
    { m: "t", g: "Packing rules", k: "t.sixEmpty", n: "Last 6-wheeler empty gap threshold", u: "m", v: 3.1, min: 0, d: "Empty space needed on each side before the last truck is reduced to a 6 Wheeler", a: v => { LAST_TRUCK_6WHEELER_EMPTY_THRESHOLD = v; } },
    { m: "t", g: "Packing rules", k: "t.slabTol", n: "Slab balance tolerance", u: "m", v: 0.5, min: 0, d: "Allowed left/right length imbalance when balancing slab stacks", a: v => { SLAB_BALANCE_TOLERANCE_M = v; } },
    { m: "t", g: "Packing rules", k: "t.lastTol", n: "Last truck balance tolerance", u: "m", v: 0.5, min: 0, d: "Allowed left/right length imbalance when balancing the last truck", a: v => { LAST_TRUCK_BALANCE_TOLERANCE_M = v; } },
    { m: "t", g: "Appearance", k: "t.slabLight", n: "Slab colour lightening", u: "ratio 0-1", v: 0.5, min: 0, max: 1, d: "How much lighter slab (APS) stacks are drawn than normal panels", a: v => { SLAB_LIGHTEN_RATIO = v; } }
  ]);
  const Q = (k, n, u, v, d, g, min) => ({ m: "q", g, k, n, u, v, d, min: min ?? 0 });
  CFG.reg([
    Q("q.riv300", "Blind rivets per bended piece (3.00 m)", "pcs", 30, "Wall / ceiling bended pieces", "Wall & ceiling hardware per bended piece"),
    Q("q.riv244", "Blind rivets per bended piece (2.44 m)", "pcs", 24, "Wall / ceiling bended pieces", "Wall & ceiling hardware per bended piece"),
    Q("q.dyn300", "Dynabolts per C-Capping (dynabolt) (3.00 m)", "pcs", 6, "Wall only", "Wall & ceiling hardware per bended piece"),
    Q("q.dyn244", "Dynabolts per C-Capping (dynabolt) (2.44 m)", "pcs", 5, "Wall only", "Wall & ceiling hardware per bended piece"),
    Q("q.tek300", "Tekscrews per C-Capping (tekscrew) (3.00 m)", "pcs", 6, "Wall only", "Wall & ceiling hardware per bended piece"),
    Q("q.tek244", "Tekscrews per C-Capping (tekscrew) (2.44 m)", "pcs", 5, "Wall only", "Wall & ceiling hardware per bended piece"),
    Q("q.silWall", "Silicone sealant per bended piece", "tube", 0.25, "Wall / ceiling bended pieces", "Wall & ceiling hardware per bended piece"),
    Q("q.csr", "Meters of joint per sealant tube (default)", "m / tube", 20, "Default for the Cold storage option", "Sealant & installation materials", 0.001),
    Q("q.effWall", "Wall / ceiling panel effective width", "mm", 1150, "Shown in the panel description", "Panel descriptions", 1),
    Q("q.effRoof", "Roof panel effective width", "mm", 1000, "Shown in the panel description", "Panel descriptions", 1),
    Q("q.tekAllow", "Roof tekscrew allowance factor", "factor", 1.01, "Multiplier on the computed roof tekscrew count", "Roof fasteners & paint", 0.001),
    Q("q.tekRound", "Roof tekscrew round-up step", "pcs", 10, "Roof tekscrews are rounded up to this step", "Roof fasteners & paint", 1),
    Q("q.paintLm", "Linear meters covered per touch-up paint", "m", 500, "Touch-up paint = roof linear meter / this value", "Roof fasteners & paint", 1),
    Q("q.rndRivet", "Round-up: Blind rivet", "pcs", 100, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.rndTek", "Round-up: Tekscrew", "pcs", 1, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.rndTox", "Round-up: Tox with metal screw", "pcs", 5, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.rndTypeS", "Round-up: Type S screw", "pcs", 10, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.rndSil", "Round-up: Silicon sealant", "tube", 1, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.rndDyn", "Round-up: Dynabolt", "pcs", 1, "Summary total rounded up to a multiple of this", "Material Summary round-up allowances", 1),
    Q("q.trLen", "T-Runner length", "m", 6, "Length of one T-Runner piece", "T-Runner / other accessories", 0.1),
    Q("q.trBrk", "Brackets per full T-Runner length", "pcs", 5, "Turn buckle count per full piece", "T-Runner / other accessories"),
    Q("q.uPer", "U-Bolts per turn buckle", "pcs", 4, "", "T-Runner / other accessories"),
    Q("q.ropeAllow", "Steel rope allowance factor", "factor", 1.2, "Multiplier on the rope length", "T-Runner / other accessories", 0.001),
    Q("q.ropeRound", "Steel rope round-up step", "m", 25, "Rope length rounded up to this step", "T-Runner / other accessories", 1),
    Q("q.rope", "Default rope per bracket", "m", 3.5, "Default for new quotations", "T-Runner / other accessories"),
    Q("q.mush", "Default mushroom bolts", "pcs", 12, "Default for new quotations", "T-Runner / other accessories"),
    Q("q.trT", "Default T-Runner thickness", "mm", 50, "Default for new quotations", "T-Runner / other accessories", 1)
  ]);
  const D = (k, n, v, d) => ({ m: "d", g: "Door material summary (per door)", k, n, u: "pcs", v, d, min: 0 });
  CFG.reg([
    D("d.frame", "Aluminum door frame (6 m)", 1, "Pieces per sweep door"),
    D("d.ppgi", "PPGI cappings (3.00 m)", 3, "Pieces per sweep door"),
    D("d.bolt", "Plastic bolts", 10, "Pieces per sweep door"),
    D("d.washer", "Plastic washers", 10, "Pieces per sweep door"),
    D("d.nail", "Nail screws", 10, "Pieces per sweep door (each thickness)"),
    D("d.capH", "Stainless cappings per door height", 2, "Pieces for each door height"),
    D("d.capW", "Stainless cappings per door width", 1, "Pieces for each door width")
  ]);
})();

const MAX_TRUCKS = 100;
const MAX_STACKS = 1000;
let DRAW_COLUMNS = 64;
const EPS = 0.000001;
const TRUCK_ROWS_PER_UNIT = 24;
const TRUCK_FIRST_DRAW_COL = 2;
const TRUCK_FRONT_COL = 1;

// Trucks shorter than this length (in meters) can only carry ONE row of stacks.
let SIX_WHEELER_LENGTH = 6.2;
let LAST_TRUCK_6WHEELER_EMPTY_THRESHOLD = 3.1;

// Thickness metadata (mm)
const THICKNESS_COLUMN = 6;
const THICKNESS_FIRST_ROW = 4;
const KNOWN_THICKNESSES_MM = [25, 50, 75, 100, 150];

// Muted fill colors by thickness (mm)
const THICKNESS_COLORS = {
  25: "#F4B183",
  50: "#EFA3A0",
  75: "#9EC5EE",
  100: "#A8D5A2",
  150: "#E1A3D6"
};

let STACKING_COUNT = 1;
let ACTIVE_PANEL_TYPE = "";
let ACTIVE_TRUCK_HEIGHT = 2.3;

function isDoubleRow(stacking) {
  return Number(stacking) === 2;
}

function getLaneNames(doubleRow) {
  return doubleRow ? ["RIGHT", "LEFT"] : ["SINGLE"];
}

function getLastDrawCol() {
  return TRUCK_FIRST_DRAW_COL + DRAW_COLUMNS - 1;
}

function getRearCol() {
  return getLastDrawCol() + 1;
}

// Stack cell geometry constants
const STACK_COLUMN_WIDTH_PX = 28;
const STACK_MIN_DRAW_COLS = 2;
const STACK_CHAR_WIDTH_PX = 6.3;
const STACK_LINE_HEIGHT_PX = 13;
const STACK_CELL_H_PADDING_PX = 15;
const STACK_CELL_V_PADDING_PX = 10;
const STACK_ROW_HEIGHT_MIN = 144;
// ============================================================================
// PANEL CAPACITY, SORTING, THICKNESS & SLAB RULES
// ============================================================================
function getPanelCapacity(thickness, totalPCS, panelType, truckHeight) {
  const mm = Number(thickness) * 1000;
  const H = Number(truckHeight) > 0 ? Number(truckHeight) : 2.3;
  const isARP = String(panelType || "").toUpperCase().split(/[^A-Z]+/).includes("ARP");
  let levelPCS = 0;

  if (isARP && mm >= 24.9 && mm <= 25.1) levelPCS = 23;
  else if (isARP && mm >= 49.9 && mm <= 50.1) levelPCS = 14;
  else if (mm >= 49.9 && mm <= 50.1) levelPCS = 20;
  else if (mm >= 74.9 && mm <= 75.1) levelPCS = 15;
  else if (mm >= 99.9 && mm <= 100.1) levelPCS = 10;
  else if (mm >= 149.9 && mm <= 150.1) levelPCS = 7;

  if (levelPCS <= 0) {
    return { levelPCS: 0, totalPCS: 0, maxLevels: 0, maxVertical: 0 };
  }

  const baseVertical = levelPCS * 2;
  const maxVertical = Math.max(0, Math.floor(baseVertical + (H - 2.3) * 10 + 1e-9));
  return {
    levelPCS,
    totalPCS: maxVertical,
    maxLevels: Math.ceil(maxVertical / levelPCS),
    maxVertical
  };
}

function parsePanelText(text) {
  const regex = /([0-9]+(?:\.[0-9]+)?)\s*M.*?([0-9]+(?:\.[0-9]+)?)\s*M.*?=\s*([0-9]+)\s*PCS/i;
  const match = text.match(regex);
  if (!match) return null;
  return {
    panelLength: Number(match[1]),
    panelWidth: Number(match[2]),
    quantity: Number(match[3])
  };
}

function sortPanels(panels) {
  panels.sort((a, b) => {
    if (Math.abs(b.panelLength - a.panelLength) > EPS) {
      return b.panelLength - a.panelLength;
    }
    return b.quantity - a.quantity;
  });
}

function parseThicknessMM(value) {
  if (value === null || value === undefined) return 0;
  if (String(value).trim() === "") return 0;
  let n = getNumber(String(value).replace(/slab|aps/gi, ""));
  if (!isFinite(n) || n <= 0) return 0;
  if (n <= 1) n *= 1000;
  for (let i = 0; i < KNOWN_THICKNESSES_MM.length; i++) {
    if (Math.abs(n - KNOWN_THICKNESSES_MM[i]) <= 0.1) {
      return KNOWN_THICKNESSES_MM[i];
    }
  }
  return 0;
}

function isThicknessCompatible(a, b) {
  const x = Number(a) || 0;
  const y = Number(b) || 0;
  return x <= 0 || y <= 0 || Math.abs(x - y) < EPS;
}

function mergeThickness(a, b) {
  const x = Number(a) || 0;
  return x > 0 ? x : (Number(b) || 0);
}

function getStackThickness(stack) {
  if (!stack || !stack.levels) return 0;
  for (let i = 0; i < stack.levels.length; i++) {
    const level = stack.levels[i];
    const t1 = Number(level.thickness1) || 0;
    if (t1 > 0) return t1;
    const t2 = Number(level.thickness2) || 0;
    if (t2 > 0) return t2;
  }
  return 0;
}

// Panel type checkbox is now APS (was SLAB). Truck plan / stack layout still show SLAB; "SLAB" or "APS" typed in a thickness cell both work.
function ptTokens(v) {
  return String(v || "").toUpperCase().split(/[^A-Z]+/).filter(Boolean).map(x => (x === "SLAB" ? "APS" : x));
}

const SLAB_TAG = " (SLAB)"; // truck plan / stack layout keep the word SLAB

function parseSlabFlag(value) {
  if (value === null || value === undefined) return false;
  return /slab|aps/i.test(String(value));
}

function getStackSlabInfo(stack) {
  let slab = 0;
  let regular = 0;
  if (stack && stack.levels) {
    stack.levels.forEach(level => {
      if (Number(level.length1) > EPS && Number(level.qty1) > 0) {
        if (level.slab1) slab++;
        else regular++;
      }
      if (Number(level.length2) > EPS && Number(level.qty2) > 0) {
        if (level.slab2) slab++;
        else regular++;
      }
    });
  }
  return {
    slab,
    regular,
    hasSlab: slab > 0,
    allSlab: slab > 0 && regular === 0
  };
}

function getStackTitle(stack) {
  return "STACK " + stack.stackNo + (getStackSlabInfo(stack).allSlab ? SLAB_TAG : "");
}

function isStackMixed(stack) {
  const info = getStackSlabInfo(stack);
  return info.slab > 0 && info.regular > 0;
}

function isSlabOrderValid(levelsInOrder) {
  let changes = 0;
  let prev = null;
  for (let i = 0; i < levelsInOrder.length; i++) {
    const l = levelsInOrder[i];
    const has1 = Number(l.length1) > EPS && Number(l.qty1) > 0;
    const has2 = Number(l.length2) > EPS && Number(l.qty2) > 0;
    if (has1 && has2 && !!l.slab1 !== !!l.slab2) return false;
    if (!has1 && !has2) continue;
    const kind = has1 ? !!l.slab1 : !!l.slab2;
    if (prev !== null && kind !== prev) changes++;
    prev = kind;
  }
  return changes <= 1;
}

function getStackCapacity(thickness, baseLevelPCS, baseTotalPCS) {
  const t = Number(thickness) || 0;
  if (t <= 0) return { levelPCS: baseLevelPCS, maxVertical: baseTotalPCS };
  const table = getPanelCapacity(t / 1000, baseTotalPCS, ACTIVE_PANEL_TYPE, ACTIVE_TRUCK_HEIGHT);
  if (table.levelPCS <= 0) return { levelPCS: baseLevelPCS, maxVertical: baseTotalPCS };
  return { levelPCS: table.levelPCS, maxVertical: table.maxVertical };
}

let SLAB_LIGHTEN_RATIO = 0.5;

function lightenColor(hex, ratio) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex));
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => Math.round(c + (255 - c) * ratio));
  return "#" + channels.map(c => ("0" + c.toString(16)).slice(-2)).join("").toUpperCase();
}

function getThicknessColor(thickness, slab) {
  const key = Number(thickness) || 0;
  const color = THICKNESS_COLORS[key] || "";
  if (color && slab) return lightenColor(color, SLAB_LIGHTEN_RATIO);
  return color;
}
// ============================================================================
// STACK BUILDER & REAR-STACK BALANCING
// ============================================================================
function buildStacks(panels, remaining, maxLevelPCS, maxTotalPCS, pairedPanelAllowed) {
  const stacks = [];
  while (hasRemaining(remaining)) {
    if (stacks.length >= MAX_STACKS) {
      throw new Error("Maximum stack count reached.");
    }
    const baseIndex = getLongestRemaining(panels, remaining);
    if (baseIndex < 0) break;
    const stack = buildOneStack(panels, remaining, maxLevelPCS, maxTotalPCS, baseIndex, pairedPanelAllowed);
    stacks.push(stack);
  }

  updateStackMeasurements(stacks);
  stacks.sort(compareStacks);

  balanceTwoRearStacks(stacks, maxLevelPCS, maxTotalPCS, pairedPanelAllowed);

  updateStackMeasurements(stacks);
  stacks.sort(compareStacks);

  stacks.forEach((s, index) => {
    s.stackNo = index + 1;
  });
  return stacks;
}

function updateStackMeasurements(stacks) {
  stacks.forEach(stack => {
    let maxLen = 0;
    let hasPair = false;
    stack.levels.forEach(level => {
      const l1 = Number(level.length1) || 0;
      const l2 = Number(level.length2) || 0;
      const levelMax = Math.max(l1, l2);
      if (levelMax > maxLen) maxLen = levelMax;
      if (l2 > EPS) hasPair = true;
    });
    stack.occupiedLength = maxLen;
    stack.isSingle = !hasPair;
    stack.actualPCS = stack.levels.reduce(
      (sum, level) => sum + Number(level.qty1 || 0) + Number(level.qty2 || 0),
      0
    );
    stack.heightPCSUsed = stack.levels.reduce(
      (sum, level) => sum + Number(level.heightPCS || 0),
      0
    );
    stack.levelsUsed = stack.levels.length;
    stack.thickness = getStackThickness(stack);
    if (stack.levels.length > 0) {
      stack.baseLength = Number(stack.levels[0].length1) || stack.baseLength;
    }
  });
}

function compareStacks(a, b) {
  if (Math.abs(b.occupiedLength - a.occupiedLength) > EPS) {
    return b.occupiedLength - a.occupiedLength;
  }
  if (a.isSingle && !b.isSingle) return -1;
  if (!a.isSingle && b.isSingle) return 1;
  return 0;
}

function balanceTwoRearStacks(stacks, maxLevelPCS, maxTotalPCS, pairedPanelAllowed) {
  const slabStacks = stacks.filter(s => getStackSlabInfo(s).allSlab);
  const otherStacks = stacks.filter(s => !getStackSlabInfo(s).allSlab);
  [otherStacks, slabStacks].forEach(group => {
    if (group.length < 2) return;
    balanceStackPair(group[group.length - 2], group[group.length - 1], maxLevelPCS, maxTotalPCS, pairedPanelAllowed);
  });
}

function balanceStackPair(a, b, maxLevelPCS, maxTotalPCS, pairedPanelAllowed) {
  if (!a || !b || !a.levels || !b.levels) return;
  if (Math.abs(getStackThickness(a) - getStackThickness(b)) > EPS) return;

  maxLevelPCS = Number(a.maxLevelPCS) || maxLevelPCS;
  maxTotalPCS = Number(a.maxVerticalPCS) || maxTotalPCS;

  const panelMap = {};
  function addPanel(length, qty, thickness, slab) {
    length = Number(length);
    qty = Math.floor(Number(qty));
    thickness = Number(thickness) || 0;
    slab = !!slab;
    if (!isFinite(length) || length <= EPS || qty <= 0) return;

    const key = length.toFixed(6) + "|" + thickness + "|" + (slab ? "S" : "R");
    if (!panelMap[key]) {
      panelMap[key] = { length, qty: 0, thickness, slab };
    }
    panelMap[key].qty += qty;
  }

  [a, b].forEach(stack => {
    stack.levels.forEach(level => {
      addPanel(level.length1, level.qty1, level.thickness1, level.slab1);
      if (Number(level.length2) > EPS) {
        addPanel(level.length2, level.qty2, level.thickness2, level.slab2);
      }
    });
  });

  const panelTypes = Object.keys(panelMap)
    .map(key => panelMap[key])
    .sort((x, y) => (y.length - x.length) || ((y.slab ? 1 : 0) - (x.slab ? 1 : 0)));
  if (panelTypes.length === 0) return;

  const totalPCS = panelTypes.reduce((sum, p) => sum + p.qty, 0);
  if (totalPCS <= 0) return;

  const originalDifference = Math.abs(a.actualPCS - b.actualPCS);
  if (originalDifference <= 1) return;

  const targetA = Math.floor(totalPCS / 2);
  const candidateTargets = [];
  for (let delta = 0; delta <= maxLevelPCS; delta++) {
    const x1 = targetA - delta;
    const y1 = totalPCS - x1;
    if (x1 >= 0 && y1 >= 0 && x1 <= maxTotalPCS && y1 <= maxTotalPCS) {
      candidateTargets.push({ a: x1, b: y1 });
    }
    const x2 = targetA + delta;
    const y2 = totalPCS - x2;
    if (x2 >= 0 && y2 >= 0 && x2 <= maxTotalPCS && y2 <= maxTotalPCS) {
      candidateTargets.push({ a: x2, b: y2 });
    }
  }

  const seenTargets = {};
  const uniqueTargets = candidateTargets.filter(target => {
    const key = target.a + "|" + target.b;
    if (seenTargets[key]) return false;
    seenTargets[key] = true;
    return true;
  });

  const mixedBefore = (isStackMixed(a) ? 1 : 0) + (isStackMixed(b) ? 1 : 0);
  let bestPlan = null;
  let bestScore = Number.POSITIVE_INFINITY;

  uniqueTargets.forEach(target => {
    const plan = createBalancedTwoStackPlan(panelTypes, target.a, target.b, maxLevelPCS, maxTotalPCS, pairedPanelAllowed);
    if (!plan) return;
    const diff = Math.abs(plan.stackA.pcs - plan.stackB.pcs);
    if (diff >= originalDifference) return;
    if ((isStackMixed(plan.stackA) ? 1 : 0) + (isStackMixed(plan.stackB) ? 1 : 0) > mixedBefore) return;
    const score = diff * 100000 + plan.stackA.levels.length * 10 + plan.stackB.levels.length * 10 + plan.penalty;
    if (score < bestScore) {
      bestScore = score;
      bestPlan = plan;
    }
  });

  if (!bestPlan) return;

  a.levels = bestPlan.stackA.levels.filter(level => Number(level.heightPCS) > 0);
  b.levels = bestPlan.stackB.levels.filter(level => Number(level.heightPCS) > 0);
  a.baseLength = bestPlan.stackA.baseLength;
  b.baseLength = bestPlan.stackB.baseLength;
  a.actualPCS = bestPlan.stackA.pcs;
  b.actualPCS = bestPlan.stackB.pcs;
  a.heightPCSUsed = bestPlan.stackA.verticalPCS;
  b.heightPCSUsed = bestPlan.stackB.verticalPCS;
  a.levelsUsed = a.levels.length;
  b.levelsUsed = b.levels.length;
}

function createBalancedTwoStackPlan(panelTypes, targetA, targetB, maxLevelPCS, maxTotalPCS, pairedPanelAllowed) {
  if (targetA > maxTotalPCS || targetB > maxTotalPCS) return null;

  let remainingA = targetA;
  const allocation = panelTypes.map(p => {
    const preferred = Math.round(p.qty * (targetA / Math.max(1, targetA + targetB)));
    const qA = Math.min(p.qty, Math.max(0, Math.min(remainingA, preferred)));
    remainingA -= qA;
    return {
      length: p.length,
      thickness: p.thickness,
      slab: !!p.slab,
      qtyA: qA,
      qtyB: p.qty - qA
    };
  });

  if (remainingA !== 0) {
    for (let i = allocation.length - 1; i >= 0 && remainingA !== 0; i--) {
      const p = panelTypes[i];
      if (remainingA > 0) {
        const available = p.qty - allocation[i].qtyA;
        const add = Math.min(available, remainingA);
        allocation[i].qtyA += add;
        remainingA -= add;
      } else {
        const remove = Math.min(allocation[i].qtyA, -remainingA);
        allocation[i].qtyA -= remove;
        remainingA += remove;
      }
    }
  }

  if (remainingA !== 0) return null;

  const stackA = buildLevelsFromAllocation(allocation, "A", maxLevelPCS, maxTotalPCS, pairedPanelAllowed);
  const stackB = buildLevelsFromAllocation(allocation, "B", maxLevelPCS, maxTotalPCS, pairedPanelAllowed);
  if (!stackA || !stackB) return null;
  if (stackA.pcs !== targetA || stackB.pcs !== targetB) return null;

  stackA.baseLength = getLargestPanelLength(allocation, "A");
  stackB.baseLength = getLargestPanelLength(allocation, "B");
  return {
    stackA,
    stackB,
    penalty: Math.abs(stackA.baseLength - stackB.baseLength) * 100
  };
}

function buildLevelsFromAllocation(allocation, side, maxLevelPCS, maxTotalPCS, pairedPanelAllowed) {
  const panels = allocation
    .map(p => ({
      length: Number(p.length),
      thickness: Number(p.thickness) || 0,
      slab: !!p.slab,
      qty: side === "A" ? Number(p.qtyA) : Number(p.qtyB)
    }))
    .filter(p => p.qty > 0)
    .sort((a, b) => b.length - a.length);

  const totalPCS = panels.reduce((sum, p) => sum + p.qty, 0);
  if (totalPCS > maxTotalPCS) return null;

  const levels = [];
  let guard = 0;
  while (panels.some(p => p.qty > 0) && guard < 100) {
    guard++;
    let baseIndex = -1;
    for (let i = 0; i < panels.length; i++) {
      if (panels[i].qty > 0) {
        baseIndex = i;
        break;
      }
    }
    if (baseIndex < 0) break;
    const base = panels[baseIndex];
    const singleQty = Math.min(maxLevelPCS, base.qty);
    if (singleQty > 0) {
      levels.push({
        length1: base.length,
        qty1: singleQty,
        length2: 0,
        qty2: 0,
        heightPCS: singleQty,
        thickness1: base.thickness,
        thickness2: 0,
        slab1: !!base.slab,
        slab2: false
      });
      base.qty -= singleQty;
    }
  }

  if (pairedPanelAllowed) {
    panels.forEach(p => {
      const source = allocation.find(
        x => Math.abs(x.length - p.length) < EPS &&
          (Number(x.thickness) || 0) === p.thickness &&
          !!x.slab === !!p.slab
      );
      p.qty = Number(side === "A" ? source.qtyA : source.qtyB);
    });
    levels.length = 0;
    while (panels.some(p => p.qty > 0)) {
      let baseIndex = -1;
      for (let i = 0; i < panels.length; i++) {
        if (panels[i].qty > 0) {
          baseIndex = i;
          break;
        }
      }
      if (baseIndex < 0) break;
      const base = panels[baseIndex];
      const baseQty = Math.min(maxLevelPCS, base.qty);
      if (baseQty > 0) {
        levels.push({
          length1: base.length,
          qty1: baseQty,
          length2: 0,
          qty2: 0,
          heightPCS: baseQty,
          thickness1: base.thickness,
          thickness2: 0,
          slab1: !!base.slab,
          slab2: false
        });
        base.qty -= baseQty;
      }
    }
  }

  levels.sort((a, b) => {
    const aLen = Math.max(Number(a.length1) || 0, Number(a.length2) || 0);
    const bLen = Math.max(Number(b.length1) || 0, Number(b.length2) || 0);
    return bLen - aLen;
  });

  if (!isSlabOrderValid(levels)) return null;

  const verticalPCS = levels.reduce((sum, level) => sum + Number(level.heightPCS || 0), 0);
  const pcs = levels.reduce((sum, level) => sum + Number(level.qty1 || 0) + Number(level.qty2 || 0), 0);
  if (verticalPCS > maxTotalPCS) return null;

  return {
    levels,
    pcs,
    verticalPCS,
    baseLength: levels.length > 0 ? Number(levels[0].length1) : 0
  };
}

function getLargestPanelLength(allocation, side) {
  let longest = 0;
  allocation.forEach(p => {
    const qty = side === "A" ? Number(p.qtyA) : Number(p.qtyB);
    if (qty > 0 && Number(p.length) > longest) {
      longest = Number(p.length);
    }
  });
  return longest;
}

function compareStackLevels(a, b) {
  const aLen = a.length1 + (a.length2 || 0);
  const bLen = b.length1 + (b.length2 || 0);
  if (Math.abs(bLen - aLen) > EPS) return bLen - aLen;
  const aIsSingle = !a.length2;
  const bIsSingle = !b.length2;
  if (aIsSingle && !bIsSingle) return -1;
  if (!aIsSingle && bIsSingle) return 1;
  return 0;
}

function buildOneStack(panels, remaining, maxLevelPCS, maxTotalPCS, baseIndex, pairedPanelAllowed) {
  const baseLength = panels[baseIndex].panelLength;
  const stack = {
    stackNo: 0,
    baseLength,
    levelsUsed: 0,
    heightPCSUsed: 0,
    actualPCS: 0,
    levels: [],
    truckNo: 0,
    rowSide: "",
    floorPosition: 0,
    occupiedLength: baseLength,
    isSingle: true,
    thickness: 0,
    maxLevelPCS,
    maxVerticalPCS: maxTotalPCS
  };

  let verticalUsed = 0;
  let levelNo = 0;
  let stackThickness = Number(panels[baseIndex].thickness) || 0;
  const stackSlab = !!panels[baseIndex].slab;

  const slabOrderOk = (length1, length2, slab1, slab2) => {
    if (length2 > 0 && !!slab1 !== !!slab2) return false;
    const test = stack.levels.concat([{
      length1,
      length2,
      qty1: 1,
      qty2: length2 > 0 ? 1 : 0,
      slab1: !!slab1,
      slab2: !!slab2
    }]);
    test.sort(compareStackLevels);
    return isSlabOrderValid(test);
  };

  const capFor = t => getStackCapacity(mergeThickness(stackThickness, t), maxLevelPCS, maxTotalPCS);

  const canAdopt = t => {
    const known = Number(t) || 0;
    if (known <= 0 || stackThickness > 0) return true;
    const c = getStackCapacity(known, maxLevelPCS, maxTotalPCS);
    return verticalUsed < c.maxVertical && stack.levels.every(l => Number(l.heightPCS) <= c.levelPCS);
  };

  levelLoop:
  while (levelNo < 50) {
    const current = capFor(0);
    if (verticalUsed >= current.maxVertical) break;
    levelNo++;

    for (let pass = 0; pass < 2; pass++) {
      const kindFilter = pass === 0 ? stackSlab : undefined;

      if (
        remaining[baseIndex] > 0 &&
        isThicknessCompatible(stackThickness, panels[baseIndex].thickness) &&
        slabOrderOk(panels[baseIndex].panelLength, 0, panels[baseIndex].slab, false)
      ) {
        const cap = capFor(panels[baseIndex].thickness);
        const q = minimumLong(cap.levelPCS, remaining[baseIndex], cap.maxVertical - verticalUsed);
        if (q > 0) {
          stack.levels.push({
            length1: panels[baseIndex].panelLength,
            qty1: q,
            length2: 0,
            qty2: 0,
            heightPCS: q,
            thickness1: Number(panels[baseIndex].thickness) || 0,
            thickness2: 0,
            slab1: !!panels[baseIndex].slab,
            slab2: false
          });
          remaining[baseIndex] -= q;
          verticalUsed += q;
          stack.actualPCS += q;
          stackThickness = mergeThickness(stackThickness, panels[baseIndex].thickness);
          continue levelLoop;
        }
      }

      const pair = pairedPanelAllowed
        ? findBestPair(panels, remaining, baseLength, current.levelPCS, stackThickness, canAdopt, kindFilter, slabOrderOk)
        : { i: -1, j: -1, q: 0 };

      if (pair.i >= 0 && pair.j >= 0 && pair.q > 0) {
        const pairCap = capFor(mergeThickness(panels[pair.i].thickness, panels[pair.j].thickness));
        if (pair.i === pair.j) {
          const q = minimumLong(pair.q, pairCap.levelPCS, Math.floor(remaining[pair.i] / 2), pairCap.maxVertical - verticalUsed);
          if (q > 0) {
            stack.levels.push({
              length1: panels[pair.i].panelLength,
              qty1: q,
              length2: panels[pair.j].panelLength,
              qty2: q,
              heightPCS: q,
              thickness1: Number(panels[pair.i].thickness) || 0,
              thickness2: Number(panels[pair.j].thickness) || 0,
              slab1: !!panels[pair.i].slab,
              slab2: !!panels[pair.j].slab
            });
            remaining[pair.i] -= q * 2;
            verticalUsed += q;
            stack.actualPCS += q * 2;
            stackThickness = mergeThickness(stackThickness, panels[pair.i].thickness);
            continue levelLoop;
          }
        } else {
          const q = minimumLong(pair.q, pairCap.levelPCS, remaining[pair.i], remaining[pair.j], pairCap.maxVertical - verticalUsed);
          if (q > 0) {
            stack.levels.push({
              length1: panels[pair.i].panelLength,
              qty1: q,
              length2: panels[pair.j].panelLength,
              qty2: q,
              heightPCS: q,
              thickness1: Number(panels[pair.i].thickness) || 0,
              thickness2: Number(panels[pair.j].thickness) || 0,
              slab1: !!panels[pair.i].slab,
              slab2: !!panels[pair.j].slab
            });
            remaining[pair.i] -= q;
            remaining[pair.j] -= q;
            verticalUsed += q;
            stack.actualPCS += q * 2;
            stackThickness = mergeThickness(mergeThickness(stackThickness, panels[pair.i].thickness), panels[pair.j].thickness);
            continue levelLoop;
          }
        }
      }

      const singleIndex = getLongestRemainingThatFits(panels, remaining, baseLength, stackThickness, canAdopt, kindFilter, slabOrderOk);
      if (singleIndex >= 0) {
        const cap = capFor(panels[singleIndex].thickness);
        const q = minimumLong(cap.levelPCS, remaining[singleIndex], cap.maxVertical - verticalUsed);
        if (q > 0) {
          stack.levels.push({
            length1: panels[singleIndex].panelLength,
            qty1: q,
            length2: 0,
            qty2: 0,
            heightPCS: q,
            thickness1: Number(panels[singleIndex].thickness) || 0,
            thickness2: 0,
            slab1: !!panels[singleIndex].slab,
            slab2: false
          });
          remaining[singleIndex] -= q;
          verticalUsed += q;
          stack.actualPCS += q;
          stackThickness = mergeThickness(stackThickness, panels[singleIndex].thickness);
          continue levelLoop;
        }
      }
    }
    break;
  }

  stack.levelsUsed = stack.levels.length;
  stack.heightPCSUsed = verticalUsed;
  stack.thickness = stackThickness;

  const finalCap = getStackCapacity(stackThickness, maxLevelPCS, maxTotalPCS);
  stack.maxLevelPCS = finalCap.levelPCS;
  stack.maxVerticalPCS = finalCap.maxVertical;
  stack.levels.sort(compareStackLevels);
  return stack;
}

function findBestPair(panels, remaining, baseLength, availablePCS, stackThickness, canAdopt, stackSlab, slabOrderOk) {
  let bestI = -1;
  let bestJ = -1;
  let bestQ = 0;
  let bestScore = -1;

  if (availablePCS <= 0) return { i: -1, j: -1, q: 0 };

  for (let i = 0; i < panels.length; i++) {
    if (remaining[i] <= 0) continue;
    if ((stackSlab === true || stackSlab === false) && !!panels[i].slab !== stackSlab) continue;
    if (panels[i].panelLength > baseLength + EPS) continue;
    if (!isThicknessCompatible(stackThickness, panels[i].thickness)) continue;
    if (canAdopt && !canAdopt(panels[i].thickness)) continue;

    for (let j = i; j < panels.length; j++) {
      if (remaining[j] <= 0) continue;
      if ((stackSlab === true || stackSlab === false) && !!panels[j].slab !== stackSlab) continue;
      if (panels[j].panelLength > baseLength + EPS) continue;
      if (!isThicknessCompatible(stackThickness, panels[j].thickness)) continue;
      if (canAdopt && !canAdopt(panels[j].thickness)) continue;
      if (!isThicknessCompatible(panels[i].thickness, panels[j].thickness)) continue;
      if (!!panels[i].slab !== !!panels[j].slab) continue;
      if (i === j && remaining[i] < 2) continue;

      const sumLength = panels[i].panelLength + panels[j].panelLength;
      if (sumLength > baseLength + EPS) continue;
      if (slabOrderOk && !slabOrderOk(panels[i].panelLength, panels[j].panelLength, panels[i].slab, panels[j].slab)) continue;

      const q = i === j
        ? minimumLong(availablePCS, Math.floor(remaining[i] / 2))
        : minimumLong(availablePCS, remaining[i], remaining[j]);
      if (q <= 0) continue;

      const utilization = sumLength / baseLength;
      const score = utilization * 100000 + q * 1000;
      if (score > bestScore) {
        bestScore = score;
        bestI = i;
        bestJ = j;
        bestQ = q;
      }
    }
  }

  return { i: bestI, j: bestJ, q: bestQ };
}

function getLongestRemaining(panels, remaining) {
  let best = -1;
  let bestLength = -1;
  for (let i = 0; i < panels.length; i++) {
    if (remaining[i] <= 0) continue;
    if (panels[i].panelLength > bestLength) {
      bestLength = panels[i].panelLength;
      best = i;
    }
  }
  return best;
}

function getLongestRemainingThatFits(panels, remaining, baseLength, stackThickness, canAdopt, stackSlab, slabOrderOk) {
  let best = -1;
  let bestLength = -1;
  for (let i = 0; i < panels.length; i++) {
    if (remaining[i] <= 0) continue;
    if ((stackSlab === true || stackSlab === false) && !!panels[i].slab !== stackSlab) continue;
    if (panels[i].panelLength > baseLength + EPS) continue;
    if (!isThicknessCompatible(stackThickness, panels[i].thickness)) continue;
    if (canAdopt && !canAdopt(panels[i].thickness)) continue;
    if (slabOrderOk && !slabOrderOk(panels[i].panelLength, 0, panels[i].slab, false)) continue;
    if (panels[i].panelLength > bestLength) {
      bestLength = panels[i].panelLength;
      best = i;
    }
  }
  return best;
}

function hasRemaining(remaining) {
  for (let i = 0; i < remaining.length; i++) {
    if (remaining[i] > 0) return true;
  }
  return false;
}
// ============================================================================
// SUBSET PACKING, LANE BALANCING & TRUCK ASSIGNMENT
// ============================================================================
function pickBestSubset(list, capacity) {
  const cap = Math.floor((capacity + EPS) * 1000);
  const mm = list.map(item => Math.max(1, Math.round(item.length * 1000)));
  const reachedBy = new Int32Array(cap + 1).fill(-1);
  reachedBy[0] = list.length;
  let best = 0;

  for (let i = 0; i < list.length; i++) {
    if (best === cap) break;
    for (let s = cap; s >= mm[i]; s--) {
      if (reachedBy[s] === -1 && reachedBy[s - mm[i]] !== -1) {
        reachedBy[s] = i;
        if (s > best) best = s;
      }
    }
  }

  const picked = [];
  for (let s = best; s > 0; s -= mm[reachedBy[s]]) {
    picked.push(reachedBy[s]);
  }
  return picked;
}

function takeBestSubset(list, capacity) {
  const picked = new Set(pickBestSubset(list, capacity));
  return {
    chosen: list.filter((_, i) => picked.has(i)),
    rest: list.filter((_, i) => !picked.has(i))
  };
}

let SLAB_BALANCE_TOLERANCE_M = 0.5;

function getSlabRank(stack) {
  const info = getStackSlabInfo(stack);
  if (info.allSlab) return 2;
  return info.hasSlab ? 1 : 0;
}

function balanceSlabStacksAcrossLanes(truck, truckLength) {
  const weight = lane => lane.reduce((s, it) => s + getSlabRank(it.stack), 0);
  const used = lane => lane.reduce((s, it) => s + it.length, 0);

  for (let guard = 0; guard < 200; guard++) {
    const wR = weight(truck.right);
    const wL = weight(truck.left);
    if (wR === wL) break;

    const fromSide = wR > wL ? "right" : "left";
    const toSide = fromSide === "right" ? "left" : "right";
    const from = truck[fromSide];
    const to = truck[toSide];
    const fromW = Math.max(wR, wL);
    const toW = Math.min(wR, wL);
    const fromUsed = used(from);
    const toUsed = used(to);
    const oldImbalance = Math.abs(fromUsed - toUsed);
    let best = null;

    from.forEach((x, xi) => {
      const rx = getSlabRank(x.stack);
      if (rx <= 0) return;

      const options = [-1];
      to.forEach((y, yi) => {
        if (getSlabRank(y.stack) < rx) options.push(yi);
      });

      options.forEach(yi => {
        const y = yi >= 0 ? to[yi] : null;
        const ry = y ? getSlabRank(y.stack) : 0;
        const yLen = y ? y.length : 0;
        const newFromUsed = fromUsed - x.length + yLen;
        const newToUsed = toUsed + x.length - yLen;
        if (newFromUsed > Math.max(truckLength, fromUsed) + EPS || newToUsed > Math.max(truckLength, toUsed) + EPS) {
          return;
        }
        const newScore = Math.abs((fromW - rx + ry) - (toW + rx - ry));
        if (newScore >= fromW - toW) return;
        const newImbalance = Math.abs(newFromUsed - newToUsed);
        if (newImbalance > Math.max(oldImbalance, SLAB_BALANCE_TOLERANCE_M) + EPS) return;
        if (!best || newScore < best.score || (newScore === best.score && newImbalance < best.imbalance - EPS)) {
          best = { xi, yi, score: newScore, imbalance: newImbalance };
        }
      });
    });

    if (!best) break;
    const moved = from.splice(best.xi, 1)[0];
    const swapped = best.yi >= 0 ? to.splice(best.yi, 1)[0] : null;
    to.push(moved);
    if (swapped) from.push(swapped);
  }

  truck.rightUsed = used(truck.right);
  truck.leftUsed = used(truck.left);
}

let LAST_TRUCK_BALANCE_TOLERANCE_M = 0.5;

function compareLaneItems(a, b) {
  const ra = getSlabRank(a.stack);
  const rb = getSlabRank(b.stack);
  if (ra !== rb) return ra - rb;
  if (Math.abs(b.length - a.length) > EPS) return b.length - a.length;
  return a.stack.stackNo - b.stack.stackNo;
}

function balanceLastTruckRearStacks(truck, truckLength) {
  const used = lane => lane.reduce((s, it) => s + it.length, 0);
  const weight = lane => lane.reduce((s, it) => s + getSlabRank(it.stack), 0);

  const entries = [];
  [["right", truck.right], ["left", truck.left]].forEach(pair => {
    let pos = 0;
    pair[1].slice().sort(compareLaneItems).forEach(item => {
      pos += item.length;
      entries.push({ item, side: pair[0], end: pos });
    });
  });

  if (entries.length < 2) return;

  entries.sort((a, b) =>
    (b.end - a.end) ||
    (getSlabRank(b.item.stack) - getSlabRank(a.item.stack)) ||
    (b.item.stack.stackNo - a.item.stack.stackNo)
  );

  const first = entries[0];
  const second = entries[1];
  if (first.side !== second.side) return;

  const fromSide = first.side;
  const toSide = fromSide === "right" ? "left" : "right";
  const from = truck[fromSide];
  const to = truck[toSide];
  const fromUsed = used(from);
  const toUsed = used(to);
  const fromW = weight(from);
  const toW = weight(to);
  const oldImbalance = Math.abs(fromUsed - toUsed);
  const oldSlabGap = Math.abs(fromW - toW);
  let best = null;

  [first, second].forEach(e => {
    const len = e.item.length;
    const rank = getSlabRank(e.item.stack);
    if (toUsed + len > truckLength + EPS) return;
    const newImbalance = Math.abs((fromUsed - len) - (toUsed + len));
    if (newImbalance > Math.max(oldImbalance, LAST_TRUCK_BALANCE_TOLERANCE_M) + EPS) return;
    if (Math.abs((fromW - rank) - (toW + rank)) > oldSlabGap) return;
    if (!best || newImbalance < best.imbalance - EPS) {
      best = { item: e.item, imbalance: newImbalance };
    }
  });

  if (!best) return;

  from.splice(from.indexOf(best.item), 1);
  to.push(best.item);
  truck.rightUsed = used(truck.right);
  truck.leftUsed = used(truck.left);
}

function getStackLength(stack) {
  const len = Number(stack.occupiedLength);
  if (isFinite(len) && len > EPS) return len;
  return Number(stack.baseLength) || 0;
}

function assignStacksToTrucks(stacks, truckLength, doubleRow, selectedTruckType) {
  const sides = doubleRow ? ["right", "left"] : ["right"];
  const laneNames = getLaneNames(doubleRow);

  const items = stacks
    .map((stack, index) => ({
      stack,
      index,
      length: getStackLength(stack),
      pieces: stack.actualPCS || 0
    }))
    .filter(item => item.length > EPS);

  const createAssignmentMap = () => ({ trucks: [] });

  const tryPlaceOnTruck = (item, assignment, maxLen) => {
    for (let t = 0; t < assignment.trucks.length; t++) {
      const trk = assignment.trucks[t];
      const orderedSides = sides.slice().sort((a, b) => trk[a + "Used"] - trk[b + "Used"]);
      for (const side of orderedSides) {
        if (trk[side + "Used"] + item.length <= maxLen + EPS) {
          trk[side].push(item);
          trk[side + "Used"] += item.length;
          return;
        }
      }
    }
    assignment.trucks.push({
      right: [item],
      left: [],
      rightUsed: item.length,
      leftUsed: 0
    });
  };

  const generateSymmetricGroupedCandidate = () => {
    const assignment = createAssignmentMap();
    const groups = {};
    items.forEach(item => {
      const key = item.length.toFixed(3);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    const sortedKeys = Object.keys(groups).sort((a, b) => Number(b) - Number(a));
    sortedKeys.forEach(key => {
      groups[key].forEach(item => tryPlaceOnTruck(item, assignment, truckLength));
    });
    return assignment;
  };

  const packItemsIntoAssignment = (itemList, assignment, maxLen) => {
    itemList.forEach(item => {
      let bestTruck = -1;
      let bestSide = null;
      let minRemainder = Number.MAX_VALUE;
      for (let t = 0; t < assignment.trucks.length; t++) {
        const trk = assignment.trucks[t];
        sides.forEach(side => {
          const used = trk[side + "Used"];
          if (used + item.length <= maxLen + EPS) {
            const remainder = maxLen - (used + item.length);
            if (remainder < minRemainder) {
              minRemainder = remainder;
              bestTruck = t;
              bestSide = side;
            }
          }
        });
      }
      if (bestTruck >= 0 && bestSide) {
        const trk = assignment.trucks[bestTruck];
        trk[bestSide].push(item);
        trk[bestSide + "Used"] += item.length;
      } else {
        assignment.trucks.push({
          right: [item],
          left: [],
          rightUsed: item.length,
          leftUsed: 0
        });
      }
    });
  };

  const generateDecreasingCandidate = () => {
    const assignment = createAssignmentMap();
    const sorted = [...items].sort((a, b) => b.length - a.length || a.index - b.index);
    packItemsIntoAssignment(sorted, assignment, truckLength);
    return assignment;
  };

  const generateBalancedCandidate = () => {
    const assignment = createAssignmentMap();
    const sorted = [...items].sort((a, b) => b.length - a.length);
    sorted.forEach(item => tryPlaceOnTruck(item, assignment, truckLength));
    return assignment;
  };

  const generateFillFirstCandidate = () => {
    const assignment = createAssignmentMap();
    let pool = [...items].sort((a, b) => b.length - a.length || a.index - b.index);
    const sumLength = list => list.reduce((sum, item) => sum + item.length, 0);

    while (pool.length > 0) {
      let chosen = [];
      sides.forEach(() => {
        const lane = takeBestSubset(pool, truckLength);
        chosen = chosen.concat(lane.chosen);
        pool = lane.rest;
      });

      if (chosen.length === 0) chosen.push(pool.shift());

      let right = chosen;
      let left = [];
      if (doubleRow) {
        const half = takeBestSubset(chosen, sumLength(chosen) / 2);
        right = half.rest;
        left = half.chosen;
      }
      right.sort((a, b) => b.length - a.length);
      left.sort((a, b) => b.length - a.length);
      assignment.trucks.push({
        right,
        left,
        rightUsed: sumLength(right),
        leftUsed: sumLength(left)
      });
    }
    return assignment;
  };

  const evaluateLayoutScore = assignment => {
    const totalTrucks = assignment.trucks.length;
    if (totalTrucks === 0) return Number.NEGATIVE_INFINITY;

    let totalSpaceUtilization = 0;
    let totalImbalancePenalty = 0;
    let totalGroupingBonus = 0;
    let totalGapsPenalty = 0;

    assignment.trucks.forEach(trk => {
      const rightUsed = trk.rightUsed;
      const leftUsed = trk.leftUsed;
      const truckUsedTotal = rightUsed + leftUsed;
      const truckCapacity = truckLength * sides.length;
      totalSpaceUtilization += truckUsedTotal / truckCapacity;

      if (doubleRow) {
        totalImbalancePenalty += Math.abs(rightUsed - leftUsed) / truckLength;
        const minLengthLanes = Math.min(trk.right.length, trk.left.length);
        for (let i = 0; i < minLengthLanes; i++) {
          if (Math.abs(trk.right[i].length - trk.left[i].length) < EPS) {
            totalGroupingBonus += 1.5;
          }
        }
      }

      sides.forEach(side => {
        const gap = truckLength - trk[side + "Used"];
        if (gap > EPS && gap < 1.0) {
          totalGapsPenalty += 1.0 - gap;
        }
      });
    });

    const avgUtilization = totalSpaceUtilization / totalTrucks;
    const avgImbalance = totalImbalancePenalty / totalTrucks;
    return (
      (100000 / totalTrucks) +
      (avgUtilization * 5000) -
      (avgImbalance * 5000) +
      (totalGroupingBonus * 500) -
      (totalGapsPenalty * 300)
    );
  };

  const candidates = [
    generateSymmetricGroupedCandidate(),
    generateDecreasingCandidate(),
    generateBalancedCandidate()
  ];
  let bestAssignment = candidates[0];
  let maxScore = evaluateLayoutScore(candidates[0]);

  for (let c = 1; c < candidates.length; c++) {
    const score = evaluateLayoutScore(candidates[c]);
    if (score > maxScore) {
      maxScore = score;
      bestAssignment = candidates[c];
    }
  }

  const fillFirst = generateFillFirstCandidate();
  if (fillFirst.trucks.length <= bestAssignment.trucks.length) {
    bestAssignment = fillFirst;
  }

  if (doubleRow) {
    bestAssignment.trucks.forEach(trk => balanceSlabStacksAcrossLanes(trk, truckLength));
  }

  if (doubleRow && bestAssignment.trucks.length > 0) {
    balanceLastTruckRearStacks(bestAssignment.trucks[bestAssignment.trucks.length - 1], truckLength);
  }

  bestAssignment.trucks.forEach((trk, tIndex) => {
    const truckNo = tIndex + 1;
    trk.right.forEach(item => {
      item.stack.truckNo = truckNo;
      item.stack.rowSide = laneNames[0];
    });
    trk.left.forEach(item => {
      item.stack.truckNo = truckNo;
      item.stack.rowSide = "LEFT";
    });
  });

  const finalTruckCount = bestAssignment.trucks.length;

  if (doubleRow && selectedTruckType === "10 Wheeler" && bestAssignment.trucks.length > 0) {
    bestAssignment.trucks.forEach(trk => {
      const rightGap = truckLength - trk.rightUsed;
      const leftGap = truckLength - trk.leftUsed;
      if (rightGap + EPS >= LAST_TRUCK_6WHEELER_EMPTY_THRESHOLD && leftGap + EPS >= LAST_TRUCK_6WHEELER_EMPTY_THRESHOLD) {
        trk.truckLength = SIX_WHEELER_LENGTH;
        trk.truckType = "6 Wheeler (reduced)";
      }
    });
  }

  bestAssignment.trucks.forEach(trk => {
    if (!trk.truckLength) trk.truckLength = truckLength;
    if (!trk.truckType) trk.truckType = selectedTruckType || "Custom";
  });

  for (let t = 1; t <= finalTruckCount; t++) {
    laneNames.forEach(sideName => {
      const lane = stacks
        .filter(s => Number(s.truckNo) === t && s.rowSide === sideName)
        .sort((a, b) => {
          const ra = getSlabRank(a);
          const rb = getSlabRank(b);
          if (ra !== rb) return ra - rb;
          const la = getStackLength(a);
          const lb = getStackLength(b);
          if (Math.abs(lb - la) > EPS) return lb - la;
          return a.stackNo - b.stackNo;
        });

      let pos = 0;
      lane.forEach(s => {
        s.floorPosition = pos;
        pos += getStackLength(s);
      });
    });
  }

  assignStacksToTrucks.lastTruckDetails = bestAssignment.trucks.map((trk, index) => ({
    truckNo: index + 1,
    truckLength: trk.truckLength,
    truckType: trk.truckType,
    rightUsed: trk.rightUsed,
    leftUsed: trk.leftUsed,
    rightEmpty: Math.max(0, trk.truckLength - trk.rightUsed),
    leftEmpty: Math.max(0, trk.truckLength - trk.leftUsed)
  }));

  return finalTruckCount;
}
// ============================================================================
// STACK CELL FORMATTING & PROPORTIONAL WIDTH HELPERS
// ============================================================================
function buildStackCellText(stack, maxTotalPCS) {
  const slabInfo = getStackSlabInfo(stack);
  const markPanels = slabInfo.hasSlab && !slabInfo.allSlab;
  let text = getStackTitle(stack) + "\n";
  const displayLevels = stack.levels.slice().reverse();

  for (let i = 0; i < displayLevels.length; i++) {
    const level = displayLevels[i];
    const levelNum = stack.levels.length - i;
    text += "L" + levelNum + ": ";

    if (Array.isArray(level.segments)) {
      text += level.segments
        .map(seg => format3(seg.length) + "m × " + seg.qty + " PCS" + (markPanels && seg.slab ? SLAB_TAG : ""))
        .join(" + ");
    } else {
      text += format3(level.length1) + "m × " + level.qty1 + " PCS" + (markPanels && level.slab1 ? SLAB_TAG : "");
      if (level.length2 > 0) {
        text += " + " + format3(level.length2) + "m × " + level.qty2 + " PCS" + (markPanels && level.slab2 ? SLAB_TAG : "");
      }
    }

    if (i < displayLevels.length - 1) text += "\n";
  }

  const stackMaxVertical = Number(stack.maxVerticalPCS) || maxTotalPCS;
  text += "\n\nTOTAL: " + stack.actualPCS + " PCS\nVERTICAL: " + stack.heightPCSUsed + " / " + stackMaxVertical;
  if (stack.heightPCSUsed > stackMaxVertical) {
    text = "CAPACITY ERROR\n\nSTACK " + stack.stackNo;
  }
  return text;
}

function estimateStackCellHeightPx(text, widthPx) {
  const usableWidthPx = Math.max(10, widthPx - STACK_CELL_H_PADDING_PX);
  const lines = text.split("\n");
  let wrappedLines = 0;

  lines.forEach(line => {
    if (line.length === 0) {
      wrappedLines += 1;
      return;
    }
    wrappedLines += Math.max(1, Math.ceil((line.length * STACK_CHAR_WIDTH_PX) / usableWidthPx));
  });

  return Math.ceil(wrappedLines * STACK_LINE_HEIGHT_PX + STACK_CELL_V_PADDING_PX);
}

function computeRequiredDrawColumns(stacks, truckCount, defaultCols) {
  let required = defaultCols;
  for (let t = 1; t <= truckCount; t++) {
    ["RIGHT", "LEFT", "SINGLE"].forEach(side => {
      const count = stacks.filter(s => Number(s.truckNo) === t && s.rowSide === side).length;
      required = Math.max(required, count * STACK_MIN_DRAW_COLS);
    });
  }
  return required;
}

function computeSideOccupiedLength(sideStacks) {
  let total = 0;
  sideStacks.forEach(s => {
    const len = Number(s.occupiedLength);
    total += (isFinite(len) && len > EPS) ? len : (Number(s.baseLength) || 0);
  });
  return total;
}

function computeProportionalStackWidths(sideStacks, truckLength) {
  const totalLength = computeSideOccupiedLength(sideStacks);
  let targetCols = Math.floor((totalLength / truckLength) * DRAW_COLUMNS);
  if (truckLength - totalLength > EPS) {
    targetCols = Math.min(targetCols, DRAW_COLUMNS - 1);
  }
  const minRequiredCols = sideStacks.length * STACK_MIN_DRAW_COLS;
  targetCols = Math.max(minRequiredCols, targetCols);

  const weights = sideStacks.map(s => {
    const len = Number(s.occupiedLength);
    return (isFinite(len) && len > EPS) ? len : (Number(s.baseLength) || 0);
  });
  return distributeWidthsByRatio(weights, targetCols, STACK_MIN_DRAW_COLS);
}

function distributeWidthsByRatio(weights, totalCols, minCols) {
  const n = weights.length;
  if (n === 0) return [];
  if (n === 1) return [Math.max(minCols, totalCols)];

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const widths = [];
  let allocated = 0;

  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      widths.push(Math.max(minCols, totalCols - allocated));
    } else {
      const w = Math.max(minCols, Math.floor(totalWeight > 0 ? (weights[i] / totalWeight) * totalCols : totalCols / n));
      widths.push(w);
      allocated += w;
    }
  }
  return widths;
}

function getStackShade(baseLength, stacks) {
  const colors = [
    "#F2FDF5", "#EAFBF0", "#E2F8EA", "#D9F7E1", "#CFF4D9",
    "#C5F1D1", "#BDF0CB", "#AFECC1", "#9DE7B2", "#8AE2A4",
    "#7BDC97", "#6AD78A", "#59CF7C", "#4ACB75", "#3FD879",
    "#38D273", "#34CF6D", "#30CA68", "#2DC563", "#2ECC71"
  ];
  const length = Number(baseLength);
  if (!isFinite(length)) return colors[0];

  const lengths = (stacks || []).map(s => Number(s.baseLength)).filter(v => isFinite(v));
  if (lengths.length === 0) return colors[0];

  const longest = Math.max(...lengths);
  const shortest = Math.min(...lengths);
  if (Math.abs(longest - shortest) < EPS) {
    return colors[Math.floor(colors.length / 2)];
  }

  let ratio = (longest - length) / (longest - shortest);
  ratio = Math.max(0, Math.min(1, ratio));
  const index = Math.max(0, Math.min(colors.length - 1, Math.round(ratio * (colors.length - 1))));
  return colors[index];
}

// ============================================================================
// NUMERIC & FORMATTING UTILITIES
// ============================================================================
function getNumber(value) {
  if (value === null || value === undefined) return 0;
  const text = String(value).trim().replace(/MM/gi, "").replace(/M/gi, "").replace(/,/g, "").trim();
  if (text === "") return 0;
  const n = Number(text);
  return isNaN(n) ? 0 : n;
}

function isYes(value) {
  const text = String(value).trim().toUpperCase();
  return text === "YES" || text === "Y" || text === "TRUE" || text === "1";
}

function minimumLong() {
  if (arguments.length === 0) return 0;
  let result = Number(arguments[0]);
  for (let i = 1; i < arguments.length; i++) {
    result = Math.min(result, Number(arguments[i]));
  }
  return Math.floor(result);
}

function format2(value) {
  return Number(value).toFixed(2);
}

function format3(value) {
  return Number(value).toFixed(3);
}

function formatInteger(value) {
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 });
}
// ============================================================================
// PACKING LIST LAYOUT PLANNER (UNIFORM FONT CONFIGURATION)
// ============================================================================
const PL_SHEET_PREFIX = "TRUCK PACKING LIST";
const PL_LAYOUT_SUFFIX = " LAYOUT";
const PL_GRID_COLS = 12;
const PL_GRID_COL_PX = 50;
const PL_SIDE_COL_PX = 40;
const PL_FRONT_COL = 1;
const PL_FIRST_GRID_COL = 2;
const PL_LAST_GRID_COL = PL_GRID_COLS + 1;
const PL_REAR_COL = PL_GRID_COLS + 2;
const PL_TOTAL_COLS = PL_GRID_COLS + 2;
const PL_PAGE_HEIGHT_PX = 940;
const PL_STACKS_PER_ROW_OPTIONS = [4, 3, 2, 1];
const PL_TWO_COL_GAP = 4;
const PL_MONO_FONT = "Courier New";
const PL_MONO_CHAR_EM = 0.82;
const PL_FONTS_ONE_PAGE = [11];
const PL_FONTS_OWN_PAGE = [12, 11];
const PL_FALLBACK_FONT = 11;
const PL_TABLE_MIN_ROWS = 5;
const PL_ROW_PX = 25;
const PL_LANE_LABEL_PX = 20;
const PL_EMPTY_LANE_PX = 36;
const PL_STACK_ROW_MIN_PX = 64;
const PL_PAGE_WIDTH_PX = PL_GRID_COLS * PL_GRID_COL_PX + 2 * PL_SIDE_COL_PX;
const PL_H = { title: 28, gap: 6, tableHead: 27, total: 22, stackHead: 25 };
const PL_DEFAULT_SIZE = 12;
const PL_BLACK = { bg: "#000000", color: "#FFA500", bold: true, align: "center", border: true };

const PL_HEADER_FIRST_ROW = 11;
const PL_HEADER_LAST_ROW = 15;
const PL_HEADER_FIRST_COL = 8;
const PL_HEADER_LAST_COL = 14;
const PL_HEADER_MIN_PX = 40;
const PL_HEADER_MAX_PX = 130;
const PL_HEADER_FALLBACK_PX = 28;

function formatPanelWidthMM(value) {
  const text = String(value).trim();
  const n = getNumber(text);
  if (n <= 0) return text;
  return Math.round(n * 1000) + "mm";
}

function getPackingListData(truckStacks) {
  const map = {};
  const thicknessSet = {};

  truckStacks.forEach(stack => {
    const thickness = getStackThickness(stack);
    if (thickness > 0) thicknessSet[thickness] = true;

    const add = (length, qty, slab) => {
      length = Number(length);
      qty = Number(qty);
      if (!(length > EPS) || !(qty > 0)) return;
      const key = length.toFixed(6) + "|" + thickness + (slab ? "|S" : "");
      if (!map[key]) {
        map[key] = { length, thickness, slab: !!slab, qty: 0 };
      }
      map[key].qty += qty;
    };

    stack.levels.forEach(level => {
      add(level.length1, level.qty1, level.slab1);
      add(level.length2, level.qty2, level.slab2);
    });
  });

  const rows = Object.keys(map)
    .map(k => map[k])
    .sort((a, b) => b.length - a.length || a.thickness - b.thickness || (a.slab ? 1 : 0) - (b.slab ? 1 : 0));

  let totalQty = 0;
  let totalLinear = 0;
  rows.forEach(r => {
    totalQty += r.qty;
    totalLinear += r.qty * r.length;
  });

  return {
    rows,
    thicknesses: Object.keys(thicknessSet).map(Number).sort((a, b) => a - b),
    totalQty,
    totalLinear
  };
}

function getPackingListRemark(row, showRemarks) {
  const parts = [];
  if (showRemarks && row.thickness > 0) parts.push(row.thickness + "mm");
  if (row.slab) parts.push("SLAB");
  return parts.join(" ");
}

function splitIntoBalancedRows(list, maxPerRow) {
  const rowCount = Math.ceil(list.length / maxPerRow);
  const out = [];
  let index = 0;

  for (let i = 0; i < rowCount; i++) {
    const size = Math.floor(list.length / rowCount) + (i < list.length % rowCount ? 1 : 0);
    out.push(list.slice(index, index + size));
    index += size;
  }
  return out;
}

function distributeGridCols(n, totalCols) {
  const widths = [];
  for (let i = 0; i < n; i++) {
    widths.push(Math.floor(totalCols / n) + (i < totalCols % n ? 1 : 0));
  }
  return widths;
}

function getStackFillColor(stack, maxTotalPCS, allStacks) {
  const slab = getStackSlabInfo(stack).allSlab;
  const thicknessColor = getThicknessColor(getStackThickness(stack), slab);
  if (thicknessColor) return thicknessColor;

  const stackMaxVertical = Number(stack.maxVerticalPCS) || maxTotalPCS;
  if (stack.heightPCSUsed > stackMaxVertical) return "#FF6666";

  const shade = getStackShade(stack.baseLength, allStacks);
  return slab ? lightenColor(shade, SLAB_LIGHTEN_RATIO) : shade;
}

function estimateTextHeightPx(text, widthPx, fontSize) {
  const charW = fontSize * 0.8;
  const lineH = fontSize * 1.55;
  const maxChars = Math.max(1, Math.floor(Math.max(10, widthPx - 10) / charW));
  let lines = 0;

  text.split("\n").forEach(line => {
    if (line.length === 0) {
      lines += 1;
      return;
    }
    let count = 1;
    let cur = 0;
    line.split(" ").forEach(word => {
      const w = word.length;
      if (cur === 0) {
        cur = w;
      } else if (cur + 1 + w <= maxChars) {
        cur += 1 + w;
      } else {
        count++;
        cur = w;
      }
      while (cur > maxChars) {
        count++;
        cur -= maxChars;
      }
    });
    lines += count;
  });

  return Math.ceil(lines * lineH + 8);
}

function buildStackLevelLabel(level, levelNum, markPanels) {
  let text = "L" + levelNum + ": ";
  if (Array.isArray(level.segments)) {
    text += level.segments
      .map(seg => format3(seg.length) + "m × " + seg.qty + " PCS" + (markPanels && seg.slab ? SLAB_TAG : ""))
      .join(" + ");
  } else {
    text += format3(level.length1) + "m × " + level.qty1 + " PCS" + (markPanels && level.slab1 ? SLAB_TAG : "");
    if (level.length2 > 0) {
      text += " + " + format3(level.length2) + "m × " + level.qty2 + " PCS" + (markPanels && level.slab2 ? SLAB_TAG : "");
    }
  }
  return text;
}

function buildTwoColumnStackText(stack, maxTotalPCS, maxChars) {
  const stackMaxVertical = Number(stack.maxVerticalPCS) || maxTotalPCS;
  const n = stack.levels.length;
  if (n < 2 || stack.heightPCSUsed > stackMaxVertical) return null;

  const slabInfo = getStackSlabInfo(stack);
  const markPanels = slabInfo.hasSlab && !slabInfo.allSlab;
  const labels = stack.levels.map((level, i) => buildStackLevelLabel(level, i + 1, markPanels));
  const leftCount = Math.ceil(n / 2);
  const left = labels.slice(0, leftCount).reverse();
  const right = labels.slice(leftCount).reverse();
  const leftWidth = Math.max.apply(null, left.map(t => t.length));
  const rightWidth = Math.max.apply(null, right.map(t => t.length));
  const blockWidth = leftWidth + PL_TWO_COL_GAP + rightWidth;
  const title = getStackTitle(stack);
  const total = "TOTAL: " + stack.actualPCS + " PCS";
  const vertical = "VERTICAL: " + stack.heightPCSUsed + " / " + stackMaxVertical;

  if (Math.max(blockWidth, title.length, total.length, vertical.length) > maxChars) return null;

  const indent = " ".repeat(Math.max(0, Math.floor((maxChars - blockWidth) / 2)));
  const lines = [indent + title, ""];
  for (let i = 0; i < leftCount; i++) {
    const rightIndex = i - (leftCount - right.length);
    lines.push(
      indent +
      (rightIndex >= 0
        ? left[i] + " ".repeat(leftWidth - left[i].length + PL_TWO_COL_GAP) + right[rightIndex]
        : left[i])
    );
  }
  lines.push("", indent + total, indent + vertical);
  return lines.join("\n");
}

function buildStackLayoutPlan(truckStacks, stacking, maxTotalPCS, perRow, font, twoCol) {
  const layout = [];
  let height = 0;

  getLaneNames(isDoubleRow(stacking)).forEach(name => {
    const laneStacks = truckStacks
      .filter(s => s.rowSide === name)
      .sort((a, b) => (a.floorPosition - b.floorPosition) || (a.stackNo - b.stackNo));

    layout.push({
      type: "label",
      lane: name,
      used: computeSideOccupiedLength(laneStacks),
      px: PL_LANE_LABEL_PX
    });
    height += PL_LANE_LABEL_PX;

    if (laneStacks.length === 0) {
      layout.push({ type: "empty", px: PL_EMPTY_LANE_PX });
      height += PL_EMPTY_LANE_PX;
      return;
    }

    splitIntoBalancedRows(laneStacks, perRow).forEach(rowStacks => {
      const widths = distributeGridCols(rowStacks.length, PL_GRID_COLS);
      const texts = rowStacks.map(s => buildStackCellText(s, maxTotalPCS));
      const families = rowStacks.map(() => "");
      const heights = texts.map((text, i) => estimateTextHeightPx(text, widths[i] * PL_GRID_COL_PX, font));

      if (twoCol) {
        const converted = rowStacks.map(() => false);
        for (;;) {
          let tallest = 0;
          heights.forEach((h, i) => {
            if (h > heights[tallest]) tallest = i;
          });
          if (converted[tallest]) break;
          const widthPx = widths[tallest] * PL_GRID_COL_PX;
          const maxChars = Math.floor(Math.max(10, widthPx - 10) / (font * PL_MONO_CHAR_EM));
          const text2 = buildTwoColumnStackText(rowStacks[tallest], maxTotalPCS, maxChars);
          if (!text2) break;
          const height2 = estimateTextHeightPx(text2, widthPx, font);
          if (height2 >= heights[tallest]) break;
          texts[tallest] = text2;
          families[tallest] = PL_MONO_FONT;
          heights[tallest] = height2;
          converted[tallest] = true;
        }
      }

      const px = Math.max(PL_STACK_ROW_MIN_PX, Math.max.apply(null, heights));
      layout.push({ type: "stacks", stacks: rowStacks, widths, texts, families, px });
      height += px;
    });
  });

  return { layout, height, font, perRow };
}

function chooseStackLayout(truckStacks, stacking, maxTotalPCS, fonts, availablePx) {
  let fallback = null;
  for (let f = 0; f < fonts.length; f++) {
    for (let p = 0; p < PL_STACKS_PER_ROW_OPTIONS.length; p++) {
      for (let c = 0; c < 2; c++) {
        const plan = buildStackLayoutPlan(truckStacks, stacking, maxTotalPCS, PL_STACKS_PER_ROW_OPTIONS[p], fonts[f], c === 1);
        if (plan.height <= availablePx) {
          return { plan, fits: true };
        }
        if (fonts[f] === PL_FALLBACK_FONT && (!fallback || plan.height < fallback.height)) {
          fallback = plan;
        }
      }
    }
  }
  if (!fallback) {
    fallback = buildStackLayoutPlan(truckStacks, stacking, maxTotalPCS, PL_STACKS_PER_ROW_OPTIONS[0], PL_FALLBACK_FONT, false);
  }
  return { plan: fallback, fits: false };
}
// Default logo (embedded image) used by packing lists / PDF unless another logo is uploaded.
const DEFAULT_LOGO = "data:image/png;base64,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";
// ============================================================================
// APPLICATION CONTROLLER & RENDERERS
// ============================================================================
const LOGO_PX = 70;
// Built-in header logo (Atlas Manufacturing Corporation), used unless another logo is uploaded.
// DEFAULT_LOGO lives in logo-data.js
const INFO_PX = 28;

function isARPType(type) {
  return String(type || "").toUpperCase().split(/[^A-Z]+/).includes("ARP");
}

function autoVertical(p) {
  const t = getNumber(p.T);
  if (t <= 0) return 0;
  const cap = getPanelCapacity(t / 1000, 1, p.ptype, p.H);
  return cap.levelPCS > 0 ? cap.maxVertical : 0;
}

function panelWidths(p) {
  const on = ptTokens(p.ptype);
  const w = [];
  if (on.includes("AWP") || on.includes("ACP")) w.push(1.15);
  if (on.includes("ARP") || on.includes("APS")) w.push(1.0);
  return w.length ? w : [1.15];
}

function skinWidths(p) {
  const on = ptTokens(p.ptype);
  const w = [];
  if (on.includes("AWP") || on.includes("ACP")) w.push(1.15);
  if (on.includes("ARP")) w.push(1.0);
  return w.length ? w : (on.includes("APS") ? [] : [1.15]);
}

function skinsApply(p) {
  const on = ptTokens(p.ptype);
  return !(on.includes("APS") && !on.includes("AWP") && !on.includes("ACP") && !on.includes("ARP"));
}

function skinWidth(pw) {
  pw = Number(pw);
  return pw === 1.15 ? 1219 : pw === 1 ? 1070 : pw * 1000;
}

function runPacking(p, rows) {
  const L = getNumber(p.L);
  const W = getNumber(p.W);
  const H = getNumber(p.H);
  let t = getNumber(p.T);
  const paired = isYes(p.paired);

  STACKING_COUNT = Math.max(1, Math.min(2, Number(p.stacking) || 1));
  ACTIVE_PANEL_TYPE = p.ptype || "";
  ACTIVE_TRUCK_HEIGHT = H;

  if (L <= 0) throw new Error("Truck length (L) is required.");
  if (W <= 0) throw new Error("Truck width (W) is required.");
  if (H <= 0) throw new Error("Truck height (H) is required.");
  if (t > 1) t /= 1000;
  if (isARPType(p.ptype) && t > 0 && ![25, 50].includes(Math.round(t * 1000))) {
    throw new Error("ARP supports only 25MM and 50MM thickness.");
  }

  const panels = [];
  let totalQty = 0;

  rows.forEach(r => {
    if (String(r.l).trim() === "" || String(r.q).trim() === "") return;
    const q = Number(r.q);
    if (!isFinite(q) || q < 0 || q % 1) return;
    const rowThickness = parseThicknessMM(r.t) || (t > 0 ? Math.round(t * 1000) : 0);
    panels.push({
      panelLength: Number((getNumber(r.l) / 1000).toFixed(3)),
      panelWidth: panelWidths(p)[0],
      quantity: q,
      thickness: rowThickness,
      slab: parseSlabFlag(r.t)
    });
    totalQty += q;
  });

  if (panels.length === 0) throw new Error("No valid panel rows found (qty and length are needed).");
  if (panels.some(x => !x.thickness)) {
    throw new Error("Select a default thickness or enter a thickness for every panel row.");
  }
  if (isARPType(p.ptype) && panels.some(x => ![25, 50].includes(x.thickness))) {
    throw new Error("ARP supports only 25MM and 50MM thickness.");
  }

  sortPanels(panels);
  const remaining = panels.map(x => x.quantity);
  const baseThickness = panels[0].thickness;
  const cap = getPanelCapacity(baseThickness / 1000, 1, p.ptype, H);

  if (cap.levelPCS <= 0) {
    throw new Error(
      isARPType(p.ptype)
        ? "ARP supports 25MM and 50MM thickness. Select ARP as the panel type to use 25MM."
        : "Supported panel thicknesses are 50MM, 75MM, 100MM and 150MM. 25MM is supported only when the panel type is ARP."
    );
  }

  cap.totalPCS = cap.maxVertical;
  DRAW_COLUMNS = 64;
  const stacks = buildStacks(panels, remaining, cap.levelPCS, cap.totalPCS, paired);
  const truckCount = assignStacksToTrucks(stacks, L, isDoubleRow(STACKING_COUNT), p.truckType || "Custom");
  const trucks = assignStacksToTrucks.lastTruckDetails || [];

  let packed = 0;
  stacks.forEach(s => {
    packed += s.actualPCS;
  });

  return {
    truckType: p.truckType || "10 Wheeler",
    truckLength: L,
    truckWidth: W,
    truckHeight: H,
    stacking: STACKING_COUNT,
    maxLevelPCS: cap.levelPCS,
    maxTotalPCS: cap.totalPCS,
    thicknessMM: t > 0 ? Math.round(t * 1000) : baseThickness,
    inputPCS: totalQty,
    packed,
    stacks,
    truckCount,
    trucks
  };
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
}[c]));

function planHTML(R) {
  DRAW_COLUMNS = computeRequiredDrawColumns(R.stacks, R.truckCount, DRAW_COLUMNS);
  const N = DRAW_COLUMNS;
  const lanes = getLaneNames(isDoubleRow(R.stacking));
  let h = "";

  for (let t = 1; t <= R.truckCount; t++) {
    const truck = R.trucks && R.trucks[t - 1]
      ? R.trucks[t - 1]
      : { truckLength: R.truckLength, truckType: R.truckType };
    const truckLength = truck.truckLength || R.truckLength;
    let body = "";

    lanes.forEach(ln => {
      const ls = R.stacks
        .filter(s => Number(s.truckNo) === t && s.rowSide === ln)
        .sort((a, b) => (a.floorPosition - b.floorPosition) || (a.stackNo - b.stackNo));

      let cells = "";
      let col = 1;
      if (ls.length) {
        const w = computeProportionalStackWidths(ls, truckLength);
        ls.forEach((s, i) => {
          const aw = Math.min(w[i], N - col + 1);
          if (aw > 0) {
            cells += `<div class="st" style="grid-column:span ${aw};background:${getStackFillColor(s, R.maxTotalPCS, R.stacks)}">${esc(buildStackCellText(s, R.maxTotalPCS))}</div>`;
            col += aw;
          }
        });
        if (col <= N) {
          const emptyM = format2(Math.max(0, truckLength - computeSideOccupiedLength(ls)));
          cells += `<div class="es" style="grid-column:span ${N - col + 1}">${esc("EMPTY SPACE\n" + emptyM + "m")}</div>`;
        }
      }
      body += `<div class="lane" style="grid-template-columns:repeat(${N},28px)">${cells}</div>`;
    });

    h += `<div class="truck"><div style="width:${N * 28 + 144}px"><div class="tt">TRUCK ${t} (${esc(truck.truckType || R.truckType || "CUSTOM")})   |   ${format2(truckLength)}m LENGTH   ×   ${format2(R.truckWidth)}m WIDTH   ×   ${format2(R.truckHeight)}m HEIGHT</div>
<div class="fl"><div class="fb">FRONT</div><div style="width:${N * 28}px">${body}</div><div class="fb">REAR</div></div>
<div class="info">LEVEL CAPACITY: ${R.maxLevelPCS} PCS    |    STACKING: ${R.stacking}    |    MAX VERTICAL: ${R.maxTotalPCS} PCS    |    BOTTOM WEDGE: 75MM</div></div></div>`;
  }

  return h;
}

function layoutHTML(plan, R) {
  let rows = "";
  plan.layout.forEach(e => {
    if (e.type === "label") {
      rows += `<div class="ll ${e.lane === "LEFT" ? "lf" : "rt"}" style="height:${e.px}px"><span data-ed="txt">${e.lane} ROW   |   ${format2(e.used)}m / ${format2(R.truckLength)}m USED</span></div>`;
    } else if (e.type === "empty") {
      rows += `<div class="ll em" style="height:${e.px}px"><span data-ed="txt">NO STACKS</span></div>`;
    } else {
      rows += `<div class="sr" style="min-height:${e.px}px">` +
        e.stacks.map((s, i) => `<div class="sc${e.families[i] ? " mono" : ""}" style="width:${e.widths[i] * PL_GRID_COL_PX}px;font-size:${plan.font}px;background:${getStackFillColor(s, R.maxTotalPCS, R.stacks)}"><span data-ed="stack">${esc(e.texts[i])}</span></div>`).join("") +
        `</div>`;
    }
  });

  return `<div class="slh"><span data-ed="txt">STACK LAYOUT  (NOT TO SCALE)</span></div><div class="sl"><div class="sd">FRONT</div><div style="width:${PL_GRID_COLS * PL_GRID_COL_PX}px">${rows}</div><div class="sd">REAR</div></div>`;
}

function getStaffName(p, key) {
  return p && p[key] === "Custom" ? (p[key + "Custom"] || "") : (p && p[key] || "");
}

function listHTML(R, p, logo, t) {
  const truck = R.trucks && R.trucks[t - 1]
    ? R.trucks[t - 1]
    : { truckLength: R.truckLength, truckType: R.truckType };
  R = Object.assign({}, R, {
    truckLength: truck.truckLength || R.truckLength,
    truckType: truck.truckType || R.truckType
  });

  const ts = R.stacks.filter(s => Number(s.truckNo) === t);
  const d = getPackingListData(ts);
  const th = d.thicknesses.length ? d.thicknesses : (R.thicknessMM > 0 ? [R.thicknessMM] : []);
  const show = d.thicknesses.length > 1;
  const thText = th.map(x => x + "mm").join(" & ");
  const type = (R.truckType || "Truck") + "\n" + format2(R.truckLength) + "m × " + format2(R.truckWidth) + "m × " + format2(R.truckHeight) + "m";
  const n = Math.max(PL_TABLE_MIN_ROWS, d.rows.length);
  const img = logo ? LOGO_PX : 0;
  const ws = panelWidths(p);
  const skin = pre => skinWidths(p).map(w => pre + skinWidth(w) + "mm").join(" & ");
  const hasSkin = skinsApply(p);
  const inner = hasSkin ? skin(p.inSkin === "A" ? "Alu. Kraft x " : p.inSkin + "mm x ") : "";
  const outer = hasSkin ? skin(p.outSkin + "mm x ") : "";

  const fixed = img + PL_H.title + PL_H.gap + 3 * INFO_PX + PL_H.gap + 4 * PL_ROW_PX + PL_H.gap +
    PL_H.tableHead + n * PL_ROW_PX + PL_H.gap + 2 * PL_H.total + PL_H.gap + PL_H.stackHead;
  const sh = chooseStackLayout(ts, R.stacking, R.maxTotalPCS, PL_FONTS_ONE_PAGE, PL_PAGE_HEIGHT_PX - fixed);

  const head = title =>
    (logo ? `<img class="logo" style="height:${LOGO_PX}px" src="${logo}">` : "") +
    `<div class="plt">${title}</div>`;

  const il = (a, b, c, e, col, big, edL, edR) =>
    `<div class="il${big ? " big" : ""}"><b>${a}</b><span${edL ? ` data-ed="${edL}"` : ""}>${esc(b)}</span><b class="r">${c}</b><span${edR ? ` data-ed="${edR}"` : ""}${col ? ` style="color:${col};font-weight:700"` : ""}>${esc(e)}</span></div>`;

  const gap = '<div style="height:6px"></div>';
  const info =
    il("Customer:", p.customer, "Truck No.:", t, null, true, "txt", "txt") +
    il("Project:", p.project, "Truck Type:", type, null, true, "txt", "txt") +
    il("Location:", p.location, "Prod. Order No.:", p.po, "#c00000", true, "txt", "txt") +
    gap;

  let tr = "";
  let q = 0;
  let lm = 0;

  for (let i = 0; i < n; i++) {
    const r = d.rows[i];
    if (r) {
      q += r.qty;
      lm += r.qty * r.length;
    }
    const bg = r && show ? getThicknessColor(r.thickness, r.slab) : "";
    tr += r
      ? `<div data-ed="qty" data-row="${i}">${r.qty}</div><div data-ed="len" data-row="${i}">${Math.round(r.length * 1000)}</div><div data-ed="lm" data-row="${i}">${(r.qty * r.length).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div><div data-ed="rem" data-row="${i}"${bg ? ` style="background:${bg}"` : ""}>${esc(getPackingListRemark(r, show))}</div>`
      : `<div data-ed="qty" data-row="${i}"></div><div data-ed="len" data-row="${i}"></div><div data-ed="lm" data-row="${i}"></div><div data-ed="rem" data-row="${i}"></div>`;
  }

  const specs =
    `<div style="font-weight:700;color:#2FA77F;height:22px;line-height:22px;font-size:12px">Panel Specifications:</div><div>` +
    il("Thickness:", thText, "Panel Type:", ptTokens(p.ptype).join(" & "), "#CC0000", false, "txt", "txt") +
    il("Width:", ws.map(w => formatPanelWidthMM(String(w))).join(" & "), "Outer Skin:", outer, null, false, "txt", "txt") +
    il("", "", "Inner Skin:", inner, null, false, null, "txt") +
    `</div>` + gap;

  const table =
    `<div class="t4 h"><div>QUANTITY</div><div>LENGTH (mm)</div><div>LINEAR METER (m)</div><div>REMARKS</div></div>` +
    `<div class="t4">${tr}</div>` + gap +
    il("Prepared by:", getStaffName(p, "prep"), "Total Quantity:", q + " pcs.", "#CC0000", false, "txt", "tot-q") +
    il("Checked by:", getStaffName(p, "chk"), "Total Linear Length:", lm.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " lm", "#CC0000", false, "txt", "tot-lm") +
    gap;

  let out = `<section class="pg" data-truck="${t}">${head("TRUCK PACKING LIST")}${info}${specs}${table}${sh.fits ? layoutHTML(sh.plan, R) : ""}</section>`;
  if (!sh.fits) {
    const own = chooseStackLayout(
      ts,
      R.stacking,
      R.maxTotalPCS,
      PL_FONTS_OWN_PAGE,
      PL_PAGE_HEIGHT_PX - (img + PL_H.title + PL_H.gap + 3 * INFO_PX + PL_H.gap + PL_H.stackHead)
    );
    out += `<section class="pg" data-truck="${t}">${head("TRUCK PACKING LIST - STACK LAYOUT")}${info}${layoutHTML(own.plan, R)}</section>`;
  }
  return out;
}

function formatCutDate(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(v || "");
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// Cutting list: groups panel rows by length (longest first); independent of the truck packing result.
function cutHTML(p, rows, logo) {
  // One page per (slab / non-slab) x thickness: non-slab pages first, then slab pages, thinnest first.
  const seen = {};
  (rows || []).forEach(r => {
    if (!(getNumber(r.q) > 0) || !(getNumber(r.l) > 0)) return;
    const slab = !!parseSlabFlag(r.t);
    const t = parseThicknessMM(r.t) || parseThicknessMM(p.T) || 0;
    seen[(slab ? "S" : "R") + "|" + t] = { slab, t };
  });
  const pages = Object.keys(seen).map(k => seen[k]).sort((a, b) => (a.slab ? 1 : 0) - (b.slab ? 1 : 0) || a.t - b.t);
  if (!pages.length) pages.push({ slab: false, t: 0 });
  return pages.map(x => cutPage(p, rows, logo, x.slab, x.t)).join("");
}

function cutPage(p, rows, logo, slabPage, thick) {
  // Page 1 lists only the non-APS panel types (AWP / ACP / ARP); the APS page is APS only.
  p = Object.assign({}, p, {
    ptype: slabPage ? "APS" : ptTokens(p.ptype).filter(x => x !== "APS").join(" & ")
  });
  const map = {};
  const ths = {};
  (rows || []).forEach(r => {
    const q = getNumber(r.q);
    const l = getNumber(r.l);
    if (!(q > 0) || !(l > 0)) return;
    if (!!parseSlabFlag(r.t) !== slabPage) return;
    const len = Math.round(l);
    const t = parseThicknessMM(r.t) || parseThicknessMM(p.T);
    if (thick !== undefined && (t || 0) !== thick) return;
    if (t > 0) ths[t] = true;
    const k = len + "|" + t;
    if (!map[k]) map[k] = { len, t, q: 0 };
    map[k].q += q;
  });
  const lens = Object.keys(map).map(k => map[k])
    .sort((a, b) => b.len - a.len || a.t - b.t);
  const n = Math.max(PL_TABLE_MIN_ROWS, lens.length);
  const f2 = v => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const il = (a, b, c, e, col, big) =>
    `<div class="il${big ? " big" : ""}"><b>${a}</b><span${a ? "" : ' style="border:0"'}>${esc(b ?? "")}</span><b class="r">${c}</b><span${!c ? ' style="border:0"' : col ? ` style="color:${col};font-weight:700"` : ""}>${esc(e ?? "")}</span></div>`;
  const gap = '<div style="height:6px"></div>';
  const skin = pre => skinWidths(p).map(w => pre + skinWidth(w) + "mm").join(" & ");
  const hasSkin = skinsApply(p);
  const inner = slabPage ? "PAPER KRAFT" : hasSkin ? skin(p.inSkin === "A" ? "Alu. Kraft x " : p.inSkin + "mm x ") : "";
  const outer = slabPage ? "PAPER KRAFT" : hasSkin ? skin(p.outSkin + "mm x ") : "";
  const thText = Object.keys(ths).map(Number).sort((a, b) => a - b).map(x => x + "mm").join(" & ");

  let tr = "";
  let tq = 0;
  let tlm = 0;
  for (let i = 0; i < n; i++) {
    const r = lens[i];
    if (r) {
      const q = r.q;
      const len = r.len;
      const lm = q * len / 1000;
      tq += q;
      tlm += lm;
      tr += `<div>${q}</div><div>${len}</div><div>${f2(lm)}</div>`;
    } else {
      tr += "<div></div><div></div><div></div>";
    }
  }

  return `<section class="pg">` +
    (logo ? `<img class="logo" style="height:${LOGO_PX}px" src="${logo}">` : "") +
    `<div class="plt">CUTTING LIST</div>` +
    il("Customer:", p.customer, "Date:", formatCutDate(p.date), null, true) +
    il("Project:", p.project, "", "", null, true) +
    il("Location:", p.location, "", "", null, true) + gap +
    `<div style="font-weight:700;color:#2FA77F;height:22px;line-height:22px;font-size:12px">Panel Specifications:</div>` +
    il("Thickness:", thText, "Panel Type:", slabPage ? "APS" : p.ptype, "#CC0000") +
    il("Width:", panelWidths(p).map(w => formatPanelWidthMM(String(w))).join(" & "), "Outer Skin:", outer) +
    il("", "", "Inner Skin:", inner) + gap +
    `<div class="t3 h"><div>QUANTITY</div><div>LENGTH (mm)</div><div>LINEAR METER (m)</div></div>` +
    `<div class="t3">${tr}</div>` + gap +
    il("", "", "Quantity:", tq + " pcs.", "#CC0000") +
    il("", "", "Total Linear Length:", f2(tlm) + " lm", "#CC0000") +
    `<div class="sig"><div><b>Prepared by:</b><span>${esc(getStaffName(p, "prep"))}</span><i>Draftsman</i></div>` +
    `<div><b>Received by:</b><span>${esc(p.customer || "")}</span><i>Customer</i></div></div>` +
    `</section>`;
}

/* ===== APP: screens, save / open project, print / PDF ===== */
// ============================================================================
// UI BINDINGS, STATE PERSISTENCE & EXPORT / PRINT CONTROLS
// ============================================================================
// (this UI code used to sit inside an `if (typeof document !== "undefined")` block; it now loads as plain browser scripts)
  const $ = id => document.getElementById(id);

  const applyTheme = dark => {
    document.body.classList.toggle("dark", !!dark);
    const btn = $("dm");
    if (btn) {
      btn.innerHTML = dark ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
  };

  (() => {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem("tpp_theme");
    } catch (e) {}
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme ? savedTheme === "dark" : prefersDark);

    const btn = $("dm");
    if (btn) {
      btn.onclick = () => {
        const next = !document.body.classList.contains("dark");
        applyTheme(next);
        try {
          localStorage.setItem("tpp_theme", next ? "dark" : "light");
        } catch (e) {}
      };
    }
  })();

  const SET = [
    ["truckType", "Truck type", ["10 Wheeler", "6 Wheeler", "Custom"]],
    ["L", "Truck length (m)"],
    ["W", "Truck width (m)"],
    ["H", "Truck height (m)"],
    ["T", "Default thickness (mm)", [25, 50, 75, 100, 150]],
    ["stacking", "Width stacking (rows)", ["1", "2"]],
    ["paired", "Paired panel", ["NO", "YES"]]
  ];

  const INF = [
    ["customer", "Customer"],
    ["project", "Project"],
    ["location", "Location"],
    ["date", "Date"],
    ["ptype", "Panel type"],
    ["prep", "Prepared by", ["E.C.", "A.K.M.", "B.N.D.B.", "Custom"]],
    ["chk", "Checked by", ["E.C.", "A.K.M.", "B.N.D.B.", "Custom"]],
    ["po", "PO no."],
    ["outSkin", "Outer skin (mm)", [["0.4", "0.40"], ["0.5", "0.50"], ["0.6", "0.60"]]],
    ["inSkin", "Inner skin (mm / Alu. Kraft)", [["0.4", "0.40"], ["0.5", "0.50"], ["0.6", "0.60"], ["A", "Alu. Kraft"]]]
  ];

  const SAMPLE = [[80, 3000, "100"], [60, 3000, "75"]];
  const textMM = line => {
    const m = line.match(/×[^×=]*×\s*([\d.]+)\s*MM/i) || line.match(/([\d.]+)\s*MM/i);
    return m ? String(Number(m[1])) + (/slab|aps/i.test(line) ? " SLAB" : "") : "";
  };
  const toRows = a => a.map(x => ({ q: x[0], l: x[1], t: x[2] }));

  let S = {
    p: {
      truckType: "10 Wheeler",
      L: 9.3,
      W: 2.3,
      H: 2.3,
      T: "",
      stacking: "2",
      paired: "NO",
      vert: "",
      pw: 1.15,
      customer: "",
      project: "",
      location: "",
      ptype: "",
      prep: "",
      chk: "",
      prepCustom: "",
      chkCustom: "",
      po: "",
      inSkin: "0.4",
      outSkin: "0.4"
    },
    rows: [{ q: "", l: "", t: "" }],
    logo: ""
  };

  const PH = {
    customer: "Customer Name",
    project: "Project Name",
    location: "Location",
    po: "26-001"
  };

  let R = null;

  let hookDoor = null; // set by the Door summary module so its page follows Project info changes
  const save = () => {
    // Intentionally not stored in the browser: every time the page is opened it starts from the defaults.
    renderCut();
    if (hookDoor) hookDoor();
  };

  // The header logo is fixed: always the built-in Atlas logo.
  const currentLogo = () => DEFAULT_LOGO;

  // Re-render the cutting list from current panel rows / project info (only while its tab is open).
  const renderCut = () => {
    const el = $("cut");
    if (el && el.style.display !== "none") el.innerHTML = cutHTML(S.p, S.rows, currentLogo());
  };

  S.logo = "";
  if (!S.p.date) {
    const d = new Date();
    S.p.date = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  Object.keys(PH).forEach(k => {
    if (S.p[k] === PH[k]) S.p[k] = "";
  });
  if (!S.p.truckType) S.p.truckType = "10 Wheeler";
  if (Number(S.p.T) === 100) S.p.T = "";
  if (!S.p.stacking) S.p.stacking = "2";
  if (!S.p.paired) S.p.paired = "NO";
  if (S.p.prep === "E.C.") S.p.prep = "";
  if (S.p.chk === "A.K.M.") S.p.chk = "";
  if (S.p.prep && S.p.prep !== "Custom" && !["E.C.", "A.K.M.", "B.N.D.B."].includes(S.p.prep)) {
    S.p.prepCustom = S.p.prep;
    S.p.prep = "Custom";
  }
  if (S.p.chk && S.p.chk !== "Custom" && !["E.C.", "A.K.M.", "B.N.D.B."].includes(S.p.chk)) {
    S.p.chkCustom = S.p.chk;
    S.p.chk = "Custom";
  }

  const PTYPES = ["AWP", "ACP", "ARP", "APS"];
  const ptHTML = () => {
    const on = ptTokens(S.p.ptype);
    return `<div class="pt" style="grid-column:1/-1">Panel type<div class="cb">${PTYPES.map(t => `<label class="ck"><input type="checkbox" data-pt="${t}"${on.includes(t) ? " checked" : ""}>${t}</label>`).join("")}<span id="pwv" style="color:var(--muted);font-size:12px;margin-left:8px">Panel width: ${panelWidths(S.p).map(w => Math.round(w * 1000) + "mm").join(" & ")}</span></div></div>`;
  };

  const skinState = () => {
    const off = !skinsApply(S.p);
    ["inSkin", "outSkin"].forEach(k => {
      const el = document.querySelector(`[data-k="${k}"]`);
      if (el) el.disabled = off;
    });
  };

  function applyTruckPreset(type) {
    S.p.truckType = type;
    const g = CFG.get;
    if (type === "10 Wheeler") Object.assign(S.p, { L: g("t.L10"), W: g("t.W10"), H: g("t.H10") });
    if (type === "6 Wheeler") Object.assign(S.p, { L: g("t.L6"), W: g("t.W6"), H: g("t.H6") });
  }

  function updateTruckControls() {
    const custom = S.p.truckType === "Custom";
    ["L", "W", "H"].forEach(k => {
      const el = document.querySelector(`[data-k="${k}"]`);
      if (el) el.disabled = !custom;
    });
  }

  function fields(box, list) {
    $(box).innerHTML = list.map(f => {
      if (f[0] === "ptype") return ptHTML();
      if (f[0] === "date") return `<label>${f[1]}<input type="date" data-k="date" value="${esc(S.p.date || "")}"></label>`;
      if (f[0] === "inSkin" || f[0] === "outSkin") {
        const cur = String(S.p[f[0]] ?? "");
        const opts = f[2].slice();
        if (cur !== "" && !opts.some(o => o[0] === cur)) opts.unshift([cur, cur]);
        return `<label>${f[1]}<select data-k="${f[0]}">${opts.map(o => `<option value="${esc(o[0])}"${cur === o[0] ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>`;
      }
      if (["truckType", "T", "stacking", "paired", "prep", "chk"].includes(f[0])) {
        const opts = (f[0] === "T" || f[0] === "prep" || f[0] === "chk") ? ["", ...f[2]] : f[2];
        const customField = (f[0] === "prep" || f[0] === "chk") && S.p[f[0]] === "Custom";
        const customKey = f[0] === "prep" ? "prepCustom" : "chkCustom";
        return `<label>${f[1]}<select data-k="${f[0]}">${opts.map(o => `<option value="${o}"${String(S.p[f[0]] ?? "") === String(o) ? " selected" : ""}>${o === "" ? "-Select-" : o}</option>`).join("")}</select>${(f[0] === "prep" || f[0] === "chk") ? `<input data-k="${customKey}" ${customField ? "" : "style=\"display:none\""} placeholder="Enter name / initials" value="${esc(S.p[customKey] || "")}">` : ""}</label>`;
      }
      return `<label>${f[1]}<input data-k="${f[0]}" placeholder="${PH[f[0]] || ""}" value="${esc(S.p[f[0]])}"></label>`;
    }).join("");

    if (box === "fi") setTimeout(skinState, 0);
    if (box === "fs") updateTruckControls();

    $(box).oninput = e => {
      const t = e.target;
      if (t.dataset.pt) {
        const checks = [...$(box).querySelectorAll("[data-pt]")];
        const selected = t.dataset.pt;
        if (t.checked && selected === "ARP") {
          checks.forEach(x => {
            if (x.dataset.pt !== "ARP") x.checked = false;
          });
        } else if (t.checked && selected !== "ARP") {
          const arp = checks.find(x => x.dataset.pt === "ARP");
          if (arp) arp.checked = false;
        }
        S.p.ptype = checks.filter(x => x.checked).map(x => x.dataset.pt).join(" & ");
        skinState();
        hint();
        $("pwv").textContent = "Panel width: " + panelWidths(S.p).map(w => Math.round(w * 1000) + "mm").join(" & ");
        save();
        return;
      }
      if (!t.dataset.k) return;
      if (t.dataset.k === "truckType") {
        applyTruckPreset(t.value);
        fields("fs", SET);
        hint();
        save();
        return;
      }
      S.p[t.dataset.k] = t.value;
      if (t.dataset.k === "prep" || t.dataset.k === "chk") {
        fields("fi", INF);
        save();
        return;
      }
      if (box === "fs") hint();
      save();
    };
  }

  function hint() {
    // Vertical capacity is derived from panel thickness and truck height; width stacking selects 1 or 2 rows.
  }

  // ---- Excel-like selection in the Panels table ----
  // click a column title / row number to select it, Shift+click or drag to extend, Delete clears,
  // Ctrl+C / Ctrl+X copy, Ctrl+V pastes at the selection. Typing in the last row adds a new row.
  const PK = ["q", "l", "t"];
  let SEL = null;
  let ANCHOR = null;
  let DRAG = false;
  const panelCard = () => $("rows").closest(".card");
  panelCard().tabIndex = -1;
  const isField = el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  const focusSurface = () => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    panelCard().focus({ preventScroll: true });
  };
  const setSel = (ar, ac, br, bc) => {
    SEL = { r1: Math.min(ar, br), r2: Math.max(ar, br), c1: Math.min(ac, bc), c2: Math.max(ac, bc) };
    paintSel();
  };
  const clearSel = () => { SEL = null; paintSel(); };
  const forSel = fn => {
    if (!SEL) return;
    for (let r = SEL.r1; r <= Math.min(SEL.r2, S.rows.length - 1); r++) for (let c = SEL.c1; c <= SEL.c2; c++) fn(r, c);
  };
  function paintSel() {
    const tb = $("rows");
    const head = tb.closest("table").tHead;
    tb.querySelectorAll(".sel, .selh").forEach(el => el.classList.remove("sel", "selh"));
    head.querySelectorAll(".selh").forEach(el => el.classList.remove("selh"));
    if (!SEL) return;
    const n = S.rows.length;
    if (SEL.r1 >= n) { SEL = null; return; }
    if (SEL.r2 >= n) SEL.r2 = n - 1;
    Array.from(tb.rows).forEach((tr, r) => {
      if (r < SEL.r1 || r > SEL.r2) return;
      if (SEL.c1 === 0 && SEL.c2 === 2) tr.cells[0].classList.add("selh");
      for (let c = SEL.c1; c <= SEL.c2; c++) tr.cells[c + 1].classList.add("sel");
    });
    if (SEL.r1 === 0 && SEL.r2 === n - 1) {
      for (let c = SEL.c1; c <= SEL.c2; c++) head.querySelector(`[data-hc="${c}"]`).classList.add("selh");
    }
  }
  const selTSV = () => {
    const lines = [];
    for (let r = SEL.r1; r <= Math.min(SEL.r2, S.rows.length - 1); r++) {
      const cells = [];
      for (let c = SEL.c1; c <= SEL.c2; c++) cells.push(String(S.rows[r][PK[c]] ?? ""));
      lines.push(cells.join("\t"));
    }
    while (lines.length > 1 && /^\t*$/.test(lines[lines.length - 1])) lines.pop();
    return lines.join("\n");
  };
  const clearCells = () => { forSel((r, c) => { S.rows[r][PK[c]] = ""; }); rowsUI(); save(); };

  $("rows").closest("table").tHead.addEventListener("click", e => {
    const th = e.target.closest("[data-hc]");
    if (!th) return;
    const last = S.rows.length - 1;
    if (th.dataset.hc === "all") {
      setSel(0, 0, last, 2);
    } else {
      const c = Number(th.dataset.hc);
      if (e.shiftKey && ANCHOR && SEL && SEL.r1 === 0 && SEL.r2 === last) setSel(0, ANCHOR.c, last, c);
      else { setSel(0, c, last, c); ANCHOR = { r: 0, c }; }
    }
    focusSurface();
  });

  $("rows").addEventListener("click", e => {
    const h = e.target.closest("[data-rh]");
    if (!h) return;
    const r = Number(h.dataset.rh);
    if (e.shiftKey && ANCHOR) setSel(ANCHOR.r, 0, r, 2);
    else { setSel(r, 0, r, 2); ANCHOR = { r, c: 0 }; }
    focusSurface();
  });

  $("rows").addEventListener("mousedown", e => {
    const d = e.target.dataset;
    if (d.r == null) return;
    const r = Number(d.r);
    const c = PK.indexOf(d.c);
    if (e.shiftKey && ANCHOR) {
      e.preventDefault();
      setSel(ANCHOR.r, ANCHOR.c, r, c);
      focusSurface();
      return;
    }
    ANCHOR = { r, c };
    DRAG = true;
    if (SEL) clearSel();
  });

  $("rows").addEventListener("mouseover", e => {
    if (!DRAG || !ANCHOR) return;
    const d = e.target.dataset;
    if (d.r == null) return;
    const r = Number(d.r);
    const c = PK.indexOf(d.c);
    if (!SEL && r === ANCHOR.r && c === ANCHOR.c) return;
    setSel(ANCHOR.r, ANCHOR.c, r, c);
    window.getSelection().removeAllRanges();
    focusSurface();
  });

  document.addEventListener("mouseup", () => { DRAG = false; });
  document.addEventListener("mousedown", e => {
    if (SEL && !panelCard().contains(e.target)) clearSel();
  });

  panelCard().addEventListener("keydown", e => {
    if (!SEL || isField(e.target)) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); clearCells(); }
    else if (e.key === "Escape") clearSel();
  });

  ["copy", "cut"].forEach(ev => panelCard().addEventListener(ev, e => {
    if (!SEL || isField(e.target)) return;
    e.clipboardData.setData("text/plain", selTSV());
    e.preventDefault();
    if (ev === "cut") clearCells();
  }));

  $("dsel").onclick = () => {
    if (!SEL || SEL.c1 !== 0 || SEL.c2 !== 2) return;
    S.rows.splice(SEL.r1, SEL.r2 - SEL.r1 + 1);
    SEL = null;
    rowsUI();
    save();
  };

  function rowsUI() {
    // always keep one empty row at the bottom (auto-add row)
    const filled = r => r && (String(r.q ?? "").trim() !== "" || String(r.l ?? "").trim() !== "" || String(r.t ?? "").trim() !== "");
    if (!S.rows.length || filled(S.rows[S.rows.length - 1])) S.rows.push({ q: "", l: "", t: "" });
    $("rows").innerHTML = S.rows
      .map((r, i) => `<tr><td class="rh" data-rh="${i}" title="Click to select the whole row">${i + 1}</td><td><input data-r="${i}" data-c="q" value="${esc(r.q)}"></td><td><input data-r="${i}" data-c="l" value="${esc(r.l)}"></td><td><input data-r="${i}" data-c="t" list="dlt" value="${esc(r.t)}"></td><td><button data-del="${i}" type="button" style="border:0">✕</button></td></tr>`)
      .join("") +
      `<datalist id="dlt">${["25", "50", "75", "100", "150", "25 SLAB", "50 SLAB", "75 SLAB", "100 SLAB", "150 SLAB"].map(o => `<option value="${o}">`).join("")}</datalist>`;
    totals();
    paintSel();
  }

  function totals() {
    let q = 0;
    let lm = 0;
    S.rows.forEach(r => {
      const a = Number(r.q) || 0;
      const l = Number(r.l) || 0;
      q += a;
      lm += a * l;
    });
    $("tot").textContent = "Total PCS: " + q + "   |   Total LM: " + (lm / 1000).toFixed(2);
  }

  $("rows").oninput = e => {
    const d = e.target.dataset;
    if (d.r != null) {
      S.rows[d.r][d.c] = e.target.value;
      totals();
      save();
      // typing in the last row opens a new empty row below it
      if (Number(d.r) === S.rows.length - 1 && String(e.target.value).trim() !== "") {
        const pos = e.target.selectionStart;
        rowsUI();
        const inp = $("rows").querySelector(`input[data-r="${d.r}"][data-c="${d.c}"]`);
        if (inp) {
          inp.focus();
          try { inp.setSelectionRange(pos, pos); } catch (x) {}
        }
      }
    }
  };

  $("rows").onclick = e => {
    const i = e.target.dataset.del;
    if (i != null) {
      S.rows.splice(i, 1);
      rowsUI();
      save();
    }
  };

  $("add").onclick = () => {
    S.rows.push({ q: "", l: "", t: "" });
    rowsUI();
    save();
  };

  $("clr").onclick = () => {
    S.rows = [{ q: "", l: "", t: "" }];
    rowsUI();
    save();
  };

  $("smp").onclick = () => {
    S.rows = toRows(SAMPLE);
    rowsUI();
    save();
  };

  $("pst").onclick = () => {
    $("pbox").style.display = $("pbox").style.display === "none" ? "block" : "none";
  };

  $("rows").closest(".card").onpaste = e => {
    if (e.target.tagName === "TEXTAREA") return;
    const tx = (e.clipboardData || window.clipboardData).getData("text");
    if (SEL && e.target.dataset.r == null && !/\t|\n/.test(tx.trim()) && !/PCS/i.test(tx)) {
      e.preventDefault();
      forSel((r, c) => { S.rows[r][PK[c]] = tx.trim().replace(/,/g, ""); });
      rowsUI();
      save();
      return;
    }
    if (!/\t|\n/.test(tx.trim()) && !/PCS/i.test(tx)) return;
    e.preventDefault();
    const d = e.target.dataset;
    const K = ["q", "l", "t"];
    const r0 = d.r != null ? Number(d.r) : (SEL ? SEL.r1 : S.rows.length);
    const c0 = d.r != null ? K.indexOf(d.c) : (SEL ? SEL.c1 : 0);
    let i = 0;

    tx.replace(/\r/g, "").split("\n").filter(x => x.trim() !== "").forEach(line => {
      const cells = line.split("\t");
      if (c0 === 0 && /^\s*(qty|quantity)/i.test(cells[0])) return;
      while (S.rows.length <= r0 + i) S.rows.push({ q: "", l: "", t: "" });
      const row = S.rows[r0 + i++];
      const a = line.match(/^\s*([\d.]+)/);
      const b = line.match(/(\d+)\s*PCS/i);
      if (b && a && /m/i.test(line)) {
        row.q = b[1];
        row.l = String(Math.round(Number(a[1]) * 1000));
        row.t = textMM(line);
        return;
      }
      cells.forEach((c, j) => {
        if (K[c0 + j]) row[K[c0 + j]] = c.trim().replace(/,/g, "");
      });
    });

    SEL = null;
    rowsUI();
    save();
  };

  $("pgo").onclick = () => {
    $("pta").value.split("\n").forEach(line => {
      line = line.trim();
      if (!line) return;
      const a = line.match(/^([\d.]+)/);
      const b = line.match(/(\d+)\s*PCS/i);
      if (b && a && /m/i.test(line)) {
        S.rows.push({ q: b[1], l: String(Math.round(Number(a[1]) * 1000)), t: textMM(line) });
        return;
      }
      const c = line.split(/[\t,;]/).map(x => x.trim());
      if (c.length >= 2) S.rows.push({ q: c[0], l: c[1], t: c[2] || "" });
    });
    S.rows = S.rows.filter(r => String(r.q).trim() !== "" || String(r.l).trim() !== "" || String(r.t).trim() !== "");
    $("pta").value = "";
    rowsUI();
    save();
  };

  $("cpi").onclick = () => {
    Object.assign(S.p, {
      customer: "",
      project: "",
      location: "",
      po: "",
      prep: "",
      chk: "",
      prepCustom: "",
      chkCustom: "",
      ptype: "",
      inSkin: "0.4",
      outSkin: "0.4"
    });
    fields("fi", INF);
    save();
  };

  // Three kinds of project file:  truck plan only  |  quotation only  |  whole project (both)
  const INFO_KEYS = ["customer", "project", "location", "po", "prep", "chk", "prepCustom", "chkCustom", "ptype", "inSkin", "outSkin", "date"];
  const datePrefix = () => { const d = new Date(); const mm = String(d.getMonth() + 1).padStart(2, "0"); const dd = String(d.getDate()).padStart(2, "0"); const yy = String(d.getFullYear()).slice(-2); return `${mm}.${dd}.${yy}`; };
  const fileBase = () => `${datePrefix()} ${String(S.p.project || "").replace(/[\\/:*?"<>|]/g, "-").trim() || "Project"}`;

  const saveJSON = async (obj, name, desc) => {
    const blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: desc, accept: { "application/json": [".json"] } }]
        });
        const w = await h.createWritable();
        await w.write(blob);
        await w.close();
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
  };

  $("sv").onclick = () => {
    const o = Object.assign({}, S);
    delete o.q;
    delete o.d;
    saveJSON(Object.assign({ kind: "truck-plan" }, o), fileBase() + " Truck Plan.json", "Truck plan");
  };

  $("svq").onclick = () => {
    const info = {};
    INFO_KEYS.forEach(k => { info[k] = S.p[k]; });
    saveJSON({ kind: "quotation", p: info, q: S.q }, fileBase() + " Quotation.json", "Quotation");
  };

  $("svw").onclick = () => {
    saveJSON(Object.assign({ kind: "project" }, S), fileBase() + ".json", "Whole project (truck plan, quotation & door summary)");
  };

  const openProject = e => {
    const f = e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const o = JSON.parse(fr.result);
        const kind = o.kind;
        delete o.kind;
        if (kind === "quotation") {
          if (!o.q) throw new Error("no quotation data");
          Object.assign(S.p, o.p || {});
          S.q = o.q;
        } else if (kind === "doors") {
          if (!o.d) throw new Error("no door data");
          Object.assign(S.p, o.p || {});
          S.d = o.d;
        } else {
          S = Object.assign(S, o);
        }
        Qt.fix();
        Qt.render();
        Dr.fix();
        Dr.render();
        fields("fs", SET);
        fields("fi", INF);
        rowsUI();
        hint();
        save();

        // A whole-project file contains all modules. Rebuild their visible
        // summaries immediately so the user does not need to press Create.
        if (kind === "project") {
          $("go").click();
          $("qgo").click();
          $("dgo").click();
        }
      } catch (x) {
        $("msg").innerHTML = '<div class="err">Could not open that project file.</div>';
      }
    };
    fr.readAsText(f);
    e.target.value = "";
  };
  $("ld").onchange = openProject;
  $("ldq").onchange = openProject;
  $("ldw").onchange = openProject;
  $("opw").onclick = () => $("ldw").click();

  let editingList = false;

  function setListEditMode(on) {
    editingList = !!on;
    $("edl").textContent = editingList ? "Edit list: ON" : "Edit list: OFF";
    $("edl").className = editingList ? "on" : "";
    document.querySelectorAll("#lists .pg").forEach(pg => {
      pg.classList.toggle("editing", editingList);
      pg.querySelectorAll("[data-ed]").forEach(el => {
        if (editingList) el.setAttribute("contenteditable", "true");
        else el.removeAttribute("contenteditable");
      });
    });
  }

  function recalcPackingListPage(pg) {
    const rows = pg.querySelectorAll(".t4:not(.h) > div");
    let sumQ = 0;
    let sumLM = 0;

    for (let i = 0; i + 3 < rows.length; i += 4) {
      const qEl = rows[i];
      const lEl = rows[i + 1];
      const lmEl = rows[i + 2];
      const qVal = parseFloat(String(qEl.textContent || "").replace(/,/g, ""));
      const lMM = parseFloat(String(lEl.textContent || "").replace(/,/g, ""));

      if (!isNaN(qVal) && !isNaN(lMM) && qVal > 0 && lMM > 0) {
        const rowLM = qVal * (lMM / 1000);
        lmEl.textContent = rowLM.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        sumQ += qVal;
        sumLM += rowLM;
      } else if (String(qEl.textContent || "").trim() === "" && String(lEl.textContent || "").trim() === "") {
        lmEl.textContent = "";
      }
    }

    const totQ = pg.querySelector('[data-ed="tot-q"]');
    const totLM = pg.querySelector('[data-ed="tot-lm"]');
    if (totQ) totQ.textContent = sumQ + " pcs.";
    if (totLM) totLM.textContent = sumLM.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " lm";
  }

  $("lists").addEventListener("input", e => {
    const ed = e.target && e.target.dataset ? e.target.dataset.ed : "";
    if (!ed) return;
    if (ed === "qty" || ed === "len") {
      const pg = e.target.closest(".pg");
      if (pg) recalcPackingListPage(pg);
    }
  });

  $("edl").onclick = () => setListEditMode(!editingList);

  const tab = n => {
    $("plan").style.display = n === 1 ? "" : "none";
    $("lists").style.display = n === 2 ? "" : "none";
    $("cut").style.display = n === 3 ? "" : "none";
    $("t3").className = n === 3 ? "on" : "";
    if (n === 3) renderCut();
    $("edl").style.display = n === 2 ? "" : "none";
    $("t1").className = n === 1 ? "on" : "";
    $("t2").className = n === 2 ? "on" : "";
    if (n !== 2 && editingList) setListEditMode(false);
  };

  $("t1").onclick = () => tab(1);
  $("t2").onclick = () => tab(2);
  $("t3").onclick = () => tab(3);

  $("pr").onclick = () => {
    const plan = $("plan").style.display !== "none";
    let ps = document.getElementById("pgs");
    if (!ps) {
      ps = document.createElement("style");
      ps.id = "pgs";
      document.head.appendChild(ps);
    }
    ps.textContent = "@page{size:letter " + (plan ? "landscape" : "portrait") + ";margin:.25in}";

    // Truck plan: two trucks per Letter page (landscape), each fitted to the full printable width
    // and half the printable height (not to scale). The lanes are made taller to use the space, text is
    // enlarged to keep a readable printed size, and every EMPTY SPACE block is kept wide enough to see.
    // A lone last truck gets the whole page. Temporary inline styles are undone after printing.
    const undo = [];
    const setStyle = (el, prop, val) => {
      undo.push([el, prop, el.style[prop]]);
      el.style[prop] = val;
    };
    const trucks = Array.from(document.querySelectorAll(".truck"));
    trucks.forEach((t, i) => {
      const d = t.firstElementChild;
      const w = d.offsetWidth;
      if (!w) return;
      const PW = 1000;
      const PH = 764;
      const GAP = 80;
      const hasPartner = i % 2 === 1 || i + 1 < trucks.length;
      const slot = hasPartner ? Math.floor((PH - GAP) / 2) : PH;
      const z = Math.min(PW / w, 2);
      t.style.setProperty("--pz", String(z));
      t.style.setProperty("--ph", slot + "px");
      if (i % 2 === 1 && i < trucks.length - 1) setStyle(t, "pageBreakAfter", "always");
      if (i % 2 === 0 && i + 1 < trucks.length) setStyle(t, "marginBottom", (GAP / z) + "px");
      const px = size => Math.min(size / z, 26);

      d.querySelectorAll(".tt, .info").forEach(el => setStyle(el, "fontSize", px(13) + "px"));
      d.querySelectorAll(".fb").forEach(el => setStyle(el, "fontSize", Math.min(px(12), 16) + "px"));

      const lanes = Array.from(d.querySelectorAll(".lane"));
      if (lanes.length) {
        const fixed = d.offsetHeight - lanes.reduce((a, l) => a + l.offsetHeight, 0);
        const lh = Math.max(60, Math.floor((slot / z - fixed) / lanes.length) - 2);
        lanes.forEach(l => {
          setStyle(l, "minHeight", "0px");
          setStyle(l, "height", lh + "px");
          setStyle(l, "gridTemplateRows", lh + "px");
        });
      }

      // Keep EMPTY SPACE clearly visible: at least MIN_ES_COLS grid columns, borrowed from the
      // widest stacks in that lane (the lane's total width is unchanged; the drawing is not to scale).
      const MIN_ES_COLS = 5;
      const spanOf = el => parseInt((el.style.gridColumn.match(/span\s*(\d+)/) || [])[1], 10) || 1;
      d.querySelectorAll(".lane").forEach(l => {
        const es = l.querySelector(".es");
        if (!es) return;
        const sts = Array.from(l.querySelectorAll(".st"));
        let need = MIN_ES_COLS - spanOf(es);
        while (need > 0) {
          const widest = sts.reduce((a, b) => (spanOf(b) > spanOf(a) ? b : a), sts[0]);
          if (!widest || spanOf(widest) <= STACK_MIN_DRAW_COLS * 4) break;
          setStyle(widest, "gridColumn", "span " + (spanOf(widest) - 1));
          setStyle(es, "gridColumn", "span " + (spanOf(es) + 1));
          need--;
        }
      });

      d.querySelectorAll(".st, .es").forEach(el => {
        undo.push([el, "fontSize", el.style.fontSize]);
        // extra padding = breathing room, so the text never touches or crosses the cell border in print
        setStyle(el, "padding", "8px");
        let fz = px(14);
        // keep the longest word inside the cell width (narrow cells such as EMPTY SPACE)
        const longest = Math.max(...el.textContent.split(/\s+/).map(x => x.length), 1);
        fz = Math.max(6, Math.min(fz, (el.clientWidth - 20) / (longest * 0.72)));
        el.style.fontSize = fz + "px";
        // shrink until the whole text fits inside the cell (width and height)
        while (fz > 5 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
          fz *= 0.93;
          el.style.fontSize = Math.max(fz, 5) + "px";
        }
      });
    });
    const restore = () => {
      undo.splice(0).reverse().forEach(u => {
        u[0].style[u[1]] = u[2];
      });
    };

    const old = document.title;
    document.title = fileBase() + ($("cut").style.display !== "none" ? " CUTTING LIST" : " TRUCK PLAN");
    window.onafterprint = () => {
      document.title = old;
      restore();
    };
    window.print();
    setTimeout(() => {
      document.title = old;
      restore();
    }, 1500);
  };

  $("go").onclick = () => {
    $("msg").innerHTML = "";
    $("sum").innerHTML = "";
    $("res").style.display = "none";

    try {
      R = runPacking(S.p, S.rows);
      const rem = R.inputPCS - R.packed;
      $("sum").innerHTML = [
        ["INPUT PCS", formatInteger(R.inputPCS)],
        ["PACKED PCS", formatInteger(R.packed)],
        ["REMAINING PCS", formatInteger(rem)],
        ["TRUCKS USED", R.truckCount],
        ["STACKS", R.stacks.length],
        ["PANEL THICKNESS", formatInteger(R.thicknessMM) + " MM"]
      ].map(x => `<div>${x[0]}<b>${x[1]}</b></div>`).join("");

      $("plan").innerHTML = planHTML(R);
      try {
        let h = "";
        for (let t = 1; t <= R.truckCount; t++) {
          h += listHTML(R, S.p, currentLogo(), t);
        }
        $("lists").innerHTML = h;
      } catch (err) {
        $("lists").innerHTML = "";
        $("msg").innerHTML = `<div class="err">PACKING LIST ERROR: ${esc(err.message)}</div>`;
      }

      setListEditMode(false);
      $("res").style.display = "";
      tab(1);
    } catch (err) {
      $("msg").innerHTML = `<div class="err">TRUCK PACKING ERROR\n\n${esc(err.message)}</div>`;
    }
  };

/* ===== MODULES: Quotation, Door Summary, Admin Tools ===== */
  // ==========================================================================
  // QUOTATION - uses the same Project info (S.p) as the truck plan; its own data is stored in S.q,
  // so "Save project" / "Open" keep both together.
  // ==========================================================================
  const Qt = (() => {
    const A = k => CFG.get(k);
    const x = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
    const en = v => { const n = parseFloat(String(v).toLowerCase().trim().replace(/mm/g, "").replace(/m/g, "").replace(/"/g, "").replace(/ /g, "")); return isNaN(n) ? 0 : n; };
    const ru = (v, m) => (v <= 0 ? 0 : Math.ceil(v / m) * m);
    const il = (a, b, c, e, col, big) =>
      `<div class="il${big ? " big" : ""}"><b>${a}</b><span${a ? "" : ' style="border:0"'}>${esc(b ?? "")}</span><b class="r">${c}</b><span${!c ? ' style="border:0"' : col ? ` style="color:${col};font-weight:700"` : ""}>${esc(e ?? "")}</span></div>`;
    const cc = { 150: "(50mm x 152mm x 50mm)", 100: "(50mm x 102mm x 50mm)", 75: "(50mm x 77mm x 50mm)", 50: "(50mm x 52mm x 50mm)" };
    const WALL = {
      "C-Capping (dynabolt)": { s: cc, h: [30, 0, 0, .25, 6, 0] },
      "Outside Capping": { s: { 150: "(176mm x 76mm)", 100: "(126mm x 76mm)", 75: "(101mm x 51mm)", 50: "(76mm x 51mm)" }, h: [30, 0, 0, .25, 0, 0] },
      "Inside Capping": { s: "(52mm x 52mm)", h: [30, 0, 0, .25, 0, 0] },
      "C-Capping (tekscrew)": { s: cc, h: [30, 0, 0, .25, 0, 6] },
      "Suspension Capping": { s: "(89mm x 100mm x 89mm)", h: [30, 0, 0, .25, 0, 0] }
    };
    const g1 = { 75: 1.22, 50: .915, 25: .61 };
    const ROOF = {
      "Ridge Roll": { s: g1, h: [27, 0, 20, .5] }, "Fascia Flashing": { s: g1, h: [25, 0, 12, .5] },
      "Box Gutter": { s: g1, h: [40, 0, 0, 1] }, "Inside Gutter": { s: g1, h: [40, 0, 0, 1] },
      "Wall Flashing": { s: { 100: 1.22, 75: .915, 50: .61, 25: .457 }, h: [25, 20, 12, .5] },
      "End Cap": { s: { 75: .152, 50: .152, 25: .152 }, h: [20, 0, 0, .25] },
      "Valley Gutter": { s: { 50: .122, 25: .122 }, h: [27, 0, 0, .5] },
      "Capping": { s: { 150: 1.22, 100: .915, 75: .61, 50: .457, 25: .406 }, h: [30, 20, 0, .5] }
    };
    const db = s => (s.t === "Roof" ? ROOF : WALL);
    const szTxt = v => (typeof v === "number" ? v.toFixed(3) : v);
    // Wall / Ceiling bended sizes (m) when the bended piece length is 2.44 m; the 3.00 m sizes above are unchanged
    const c244 = { 150: .277, 100: .227, 75: .202, 50: .177 };
    const W244 = {
      "C-Capping (dynabolt)": c244,
      "Outside Capping": { 150: .129, 100: .227, 75: .129, 50: .152 },
      "Inside Capping": .129,
      "C-Capping (tekscrew)": c244
    };
    const wk = n => (/^c-capping/i.test(n) ? "C-Capping" : n);
    const fm = v => "(" + Number(v).toFixed(3) + "m)";
    const size = (s, n) => {
      const d = db(s)[n]; if (!d) return "";
      if (s.t === "Roof") return typeof d.s === "object" ? (d.s[s.thk] !== undefined ? A("q.rs|" + n + "|" + s.thk) : "") : d.s;
      const w = String(S.q.len) === "2.44" ? W244[n] : undefined;
      if (w !== undefined) return typeof w === "object" ? (w[s.thk] !== undefined ? fm(A("q.w|" + wk(n) + "|" + s.thk)) : "") : fm(A("q.w|" + wk(n)));
      return typeof d.s === "object" ? (d.s[s.thk] ?? "") : d.s;
    };
    // Admin Tools: bended size tables are editable settings too
    CFG.reg(Object.entries(ROOF).flatMap(([n, d]) => (typeof d.s === "object" ? Object.entries(d.s).map(([t, v]) => ({ m: "q", g: "Roof bended sizes", k: "q.rs|" + n + "|" + t, n: n + " - " + t + "mm panel", u: "m", v, min: 0.001, d: "Developed width of the bended piece" })) : [])));
    CFG.reg(Object.entries(W244).flatMap(([n, w]) => (wk(n) === n || !CFG.by["q.w|" + wk(n) + "|150"]) ? (typeof w === "object" ? Object.entries(w).map(([t, v]) => ({ m: "q", g: "Wall & ceiling bended sizes (2.44 m pieces)", k: "q.w|" + wk(n) + "|" + t, n: wk(n) + " - " + t + "mm panel", u: "m", v, min: 0.001, d: "Size shown for 2.44 m bended pieces" })) : [{ m: "q", g: "Wall & ceiling bended sizes (2.44 m pieces)", k: "q.w|" + wk(n), n: n + " (all thicknesses)", u: "m", v: w, min: 0.001, d: "Size shown for 2.44 m bended pieces" }]) : []));
    const hwOf = (s, n) => {
      const d = db(s)[n];
      if (!d || (s.t === "Ceiling" && !/^(Outside|Inside) Capping$/.test(n))) return [0, 0, 0, 0, 0, 0];
      const h = d.h.concat([0, 0]).slice(0, 6);
      if (s.t !== "Wall") h[4] = h[5] = 0;
      // Hardware per bended piece depends on the piece length: 3.00 m = 30 blind rivets / 6 dynabolts / 6 tekscrews, 2.44 m = 24 / 5 / 5.
      if (s.t !== "Roof") {
        const m = String(S.q.len) === "2.44" ? "244" : "300";
        if (h[0] === 30) h[0] = A("q.riv" + m);
        if (h[4] === 6) h[4] = A("q.dyn" + m);
        if (h[5] === 6) h[5] = A("q.tek" + m);
        if (h[3] === .25) h[3] = A("q.silWall");
      }
      return h;
    };
    const HD = { "BLIND RIVET": "Blind Rivet 5/32 x 3/8", "TOX #6": "Tox with metal screw #6", "TYPE S": "Type S screw 10x20m", "SILICON": "Silicon Sealant (tube)", "DYNABOLT": 'Dynabolt 5/16 x 2 1/2"', "TOUCH-UP PAINT": "Touch-Up paint (can)" };
    const RND = {
      get "BLIND RIVET"() { return A("q.rndRivet"); }, get "TEKSCREW"() { return A("q.rndTek"); }, get "TOX #6"() { return A("q.rndTox"); },
      get "TYPE S"() { return A("q.rndTypeS"); }, get "SILICON"() { return A("q.rndSil"); }, get "DYNABOLT"() { return A("q.rndDyn"); }
    };

    const skin = (v, roof) => (v === "A" ? (roof ? "Alu. Kraft" : "0.4mm") : v ? v + "mm" : "0.4mm");
    const DEFROWS = {
      Wall: ["C-Capping (dynabolt)", "Inside Capping", "Outside Capping"],
      Ceiling: ["Inside Capping", "Outside Capping"],
      Roof: ["End Cap", "Box Gutter", "Fascia Flashing"]
    };
    const mk = t => {
      const R = t === "Roof";
      return { t, on: true, thk: R ? 25 : 100, out: skin(S.p.outSkin, R), inn: R ? "Alu. Kraft" : skin(S.p.inSkin, R), bt: 0.5, lm: "", ps: 0.6, ew: 1, spl: 3, rows: (DEFROWS[t] || DEFROWS.Wall).map(n => ({ n, q: "" })) };
    };
    const fresh = () => ({ len: "3.00", lenR: "2.44", cs: false, csr: A("q.csr"), tr: false, trT: A("q.trT"), rope: A("q.rope"), mush: A("q.mush"), runs: ["", "", "", "", ""], secs: [mk("Wall")] });
    const fix = () => {
      const q = Object.assign(fresh(), S.q || {});
      if (S.q && !S.q.lenR) q.lenR = q.len; // older files: roof used the single length
      q.secs = (Array.isArray(q.secs) ? q.secs : []).map(s => Object.assign(mk(s.t || "Wall"), s, { rows: s.rows && s.rows.length ? s.rows : mk(s.t || "Wall").rows }));
      q.secs.forEach(s => { ["out", "inn"].forEach(k => { if (/^alu/i.test(String(s[k] || ""))) s[k] = "Alu. Kraft"; }); });
      if (!Array.isArray(q.runs)) q.runs = String(q.runs || "").split(/[\s,;]+/).filter(Boolean);
      while (q.runs.length < 5) q.runs.push("");
      S.q = q;
    };

    function calc() {
      const q = S.q, P = [], B = new Map(), H = new Map();
      // Cold storage: extra silicon sealant tubes = total linear meter of all included walls, ceilings and roofs / meters per tube (rounded up)
      const lmAll = q.secs.reduce((t, s) => t + (s.on ? x(s.lm) : 0), 0);
      const csn = q.cs && x(q.csr) > 0 && lmAll > 0 ? Math.ceil(lmAll / x(q.csr)) : 0;
      const add = (k, v) => { if (v > 0) H.set(k, (H.get(k) || 0) + v); };
      q.secs.forEach(s => {
        if (!s.on) return;
        const e = A(s.t === "Roof" ? "q.effRoof" : "q.effWall") + "mm", t = en(s.thk) > 0 ? String(en(s.thk)) : String(s.thk);
        P.push({ s, t, e, d: `${s.t} - PIR sandwich panel, ${t}mm thick PIR core, ${s.out} outer skin / ${s.inn} inner skin - ${e} effective width` });
        const tot = [0, 0, 0, 0, 0, 0];
        s.rows.forEach(r => {
          const n = x(r.q);
          if (!r.n || n <= 0) return;
          const nm = /^c-capping/i.test(r.n.trim()) ? "C-CAPPING" : r.n.trim();
          const k = [nm.toUpperCase(), String(size(s, r.n)).trim().toUpperCase(), String(s.bt).trim().toUpperCase(), String(s.t === "Roof" ? q.lenR : q.len)].join("|");
          B.set(k, (B.get(k) || 0) + n);
          hwOf(s, r.n).forEach((v, i) => { tot[i] += v * n; });
        });
        add("BLIND RIVET", tot[0]); add("TOX #6", tot[1]); add("TYPE S", tot[2]); add("SILICON", tot[3]); add("DYNABOLT", tot[4]);
        if (s.t === "Wall") add("TEKSCREW|Tekscrew steel", tot[5]);
        if (s.t === "Roof") {
          const n = Math.ceil(x(s.lm) / (x(s.ps) * 1) * x(s.spl) * A("q.tekAllow") / A("q.tekRound")) * A("q.tekRound");
          if (isFinite(n)) add("TEKSCREW|Tekscrew steel" + (en(s.thk) === 25 ? " (12x90)" : en(s.thk) === 50 ? " (12x120)" : ""), n);
          add("TOUCH-UP PAINT", Math.ceil(x(s.lm) / A("q.paintLm")));
        }
      });
      if (csn > 0) add("SILICON", csn); // cold storage sealant joins the normal Silicon Sealant (tube) line
      const bl = [...B].map(([k, n]) => {
        const [nm, sz, th, ln] = k.split("|");
        const multi = /^\(.*\)$/.test(sz) || /\d\s*(mm|m)?\s*x\s*\d/i.test(sz);
        const st = multi ? sz.toLowerCase() : en(sz).toFixed(3) + "m";
        const nn = nm === "C-CAPPING" ? "C - Capping" : nm.toLowerCase().replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1));
        return { q: n, d: `${nn} ${en(th) > 0 ? en(th).toFixed(2) : th}mm x ${st} x ${x(ln).toFixed(2)}m` };
      }).sort((a, b) => b.q - a.q);
      const hl = [...H].map(([k, v]) => {
        const u = k.toUpperCase(), m = Object.keys(RND).find(z => u.includes(z));
        if (m) v = ru(v, RND[m]);
        return { q: v, d: u.includes("TEKSCREW|") ? k.slice(k.indexOf("|") + 1) : (HD[k] || k) };
      }).sort((a, b) => b.q - a.q);
      let ot = [];
      if (q.tr) {
        let pcs = 0, bk = 0;
        q.runs.map(parseFloat).filter(n => n > 0).forEach(v => {
          const L = A("q.trLen");
          pcs += Math.ceil(v / L);
          const r = v % L;
          bk += Math.floor(v / L) * A("q.trBrk") + (r === 0 ? 0 : r <= 2 ? 2 : r <= 4 ? Math.ceil(r) : 5);
        });
        const mu = x(q.mush), g4 = bk + mu;
        ot = [[pcs, "T-Runner (6m)"], [g4, "Turn Buckle"], [g4 * A("q.uPer"), "U-Bolts"], [Math.ceil(x(q.rope) * (bk + mu) * A("q.ropeAllow") / A("q.ropeRound")) * A("q.ropeRound") + " m", "Steel Rope"], [mu, `Mushroom Bolts (${q.trT} mm)`]]
          .filter(i => parseFloat(i[0]) > 0).map(i => ({ q: i[0], d: i[1] }));
      }
      return { P, bl, hl, ot };
    }

    function sumHTML() {
      const { P, bl, hl, ot } = calc();
      const cols = "grid-template-columns:90px 1fr 120px";
      const cell = (t, st) => `<div style="height:auto;min-height:25px;line-height:1.35;padding:4px 6px;overflow:visible;${st || ""}">${t}</div>`;
      const line = (a, b, c, st) => `<div class="t3" style="${cols}">${cell(a, st)}${cell(b, "text-align:left;" + (st || ""))}${cell(c, st)}</div>`;
      const sec = t => line("", t, "", "background:#d9d9d9;font-weight:700;");
      const list = a => a.map(i => line(esc(i.q), esc(i.d), "")).join("");
      let h = `<div class="t3 h" style="${cols}"><div>Item / Quantity</div><div>Product Description</div><div>Total Linear Meter</div></div>` + sec("Panel:");
      P.forEach(p => {
        let d = esc(p.d);
        [p.s.t, p.t + "mm", p.e].forEach(w => { d = d.replace(w, "<b>" + w + "</b>"); });
        h += line("1 LOT", d, x(p.s.lm).toFixed(3));
      });
      h += sec("Bended Materials:") + list(bl) + sec("Hardware Accessories:") + list(hl);
      if (S.q.tr) h += sec("Other Accessories:") + list(ot);
      return `<section class="pg" style="min-height:0">` +
        (DEFAULT_LOGO ? `<img class="logo" style="height:${LOGO_PX}px" src="${DEFAULT_LOGO}">` : "") +
        `<div class="plt">MATERIAL SUMMARY</div>` +
        il("Customer:", S.p.customer, "Date:", formatCutDate(S.p.date), null, true) +
        il("Project:", S.p.project, "", "", null, true) +
        il("Location:", S.p.location, "", "", null, true) +
        `<div style="height:8px"></div>` + h + `</section>`;
    }

    const opt = (a, v) => a.map(o => `<option${String(o) === String(v) ? " selected" : ""}>${esc(o)}</option>`).join("");
    const inp = (p, v, ty, extra) => `<input data-p="${p}" type="${ty || "text"}" value="${esc(v)}" ${extra || ""}>`;
    const live = () => { if ($("qres").style.display !== "none") $("qsum").innerHTML = sumHTML(); };

    function render() {
      const q = S.q;
      $("qset").innerHTML = `<label>Wall / Ceiling bended piece length (m)<select data-p="len">${opt(["3.00", "2.44"], q.len)}</select></label>
        <label>Roof bended piece length (m)<select data-p="lenR">${opt(["3.00", "2.44"], q.lenR)}</select></label>
        <label>T-Runner / other accessories<select data-p="tr" data-b="1">${opt(["No", "Yes"], q.tr ? "Yes" : "No")}</select></label>
        <label>Cold storage<select data-p="cs" data-b="1">${opt(["No", "Yes"], q.cs ? "Yes" : "No")}</select></label>
        ${q.cs ? `<label>Linear meter per sealant tube${inp("csr", q.csr, "number", 'step="any" min="0"')}</label>` : ""}`;
      $("qsecs").innerHTML = q.secs.map((s, i) => {
        const k = `secs.${i}.`, R = s.t === "Roof", skins = ["0.4mm", "0.5mm", "0.6mm"].concat(R ? ["Alu. Kraft"] : []);
        return `<div class="card np"><h3 style="display:flex;justify-content:space-between;align-items:center">${s.t} ${i + 1}
          <span style="text-transform:none;font-weight:400;display:flex;gap:10px;align-items:center">
          <label style="flex-direction:row;align-items:center;gap:4px">${inp(k + "on", s.on, "checkbox", (s.on ? "checked " : "") + 'data-b="1" style="width:auto"')} Include</label>
          <button type="button" data-a="del:${i}">Remove</button></span></h3>
          <div class="g"><label>Panel thickness (mm)<select data-p="${k}thk">${opt(R ? [25, 50] : [50, 75, 100, 150], s.thk)}</select></label>
          <label>Outer skin<select data-p="${k}out">${opt(skins, s.out)}</select></label>
          <label>Inner skin<select data-p="${k}inn">${opt(skins, s.inn)}</select></label>
          <label>Bended sheet thickness (mm)${inp(k + "bt", s.bt, "number", 'step="0.05"')}</label>
          <label>Linear meter${inp(k + "lm", s.lm, "number", 'step="any"')}</label>
          ${R ? `<label>Purlin spacing (m)${inp(k + "ps", s.ps, "number", 'step="any"')}</label><label>Screws per line${inp(k + "spl", s.spl, "number")}</label>` : ""}</div>
          <div class="g bw"><table class="bt"><thead><tr><th>Bended / accessory</th><th class="szh">Size</th><th>Quantity</th></tr></thead><tbody>
          ${s.rows.map((r, j) => `<tr><td><select data-p="${k}rows.${j}.n" data-b="1"><option value=""></option>${opt(Object.keys(db(s)), r.n)}</select></td><td class="sz">${esc(r.n ? szTxt(size(s, r.n)) : "")}</td><td>${inp(k + "rows." + j + ".q", r.q, "number", 'step="any"')}</td></tr>`).join("")}</tbody></table>
          <div class="bar"><button type="button" data-a="row:${i}">+ Add row</button></div></div></div>`;
      }).join("");
      $("qtr").style.display = q.tr ? "" : "none";
      $("qtr").innerHTML = `<h3>T-Runner</h3><div class="g"><label>Thickness (mm)<select data-p="trT">${opt([50, 75, 100, 150], q.trT)}</select></label>
        <label>Steel rope per unit${inp("rope", q.rope, "number", 'step="any"')}</label><label>Mushroom bolts (pcs)${inp("mush", q.mush, "number")}</label></div>
        <table style="margin-top:8px"><thead><tr><th>Description</th><th>Length (m)</th><th style="width:80px">Qty</th><th style="width:60px">Unit</th></tr></thead><tbody>
        ${q.runs.map((v, j) => `<tr><td>T-Runner</td><td>${inp("runs." + j, v, "number", 'step="any" data-ri="' + j + '"')}</td><td class="c" id="rq${j}"></td><td class="c">pcs</td></tr>`).join("")}
        <tr><th>Total</th><th id="rtl"></th><th id="rtq"></th><th>pcs</th></tr></tbody></table>
        <div class="bar"><button type="button" data-a="runadd">+ Add row</button><button type="button" data-a="runclr">Clear lengths</button>
        <span class="sz">Tip: copy a column of lengths from Excel or Google Sheets and paste it into a Length cell.</span></div>`;
      runTotals();
      live();
    }

    function runTotals() {
      let tl = 0, tq = 0;
      S.q.runs.forEach((v, j) => {
        const n = x(v), c = $("rq" + j);
        if (c) c.textContent = n > 0 ? Math.ceil(n / 6) : "";
        if (n > 0) { tl += n; tq += Math.ceil(n / 6); }
      });
      if ($("rtl")) { $("rtl").textContent = tl ? tl.toFixed(3) : ""; $("rtq").textContent = tq || ""; }
    }

    const setp = (p, v) => { const a = p.split("."); let o = S.q; for (let i = 0; i < a.length - 1; i++) o = o[a[i]]; o[a[a.length - 1]] = v; };
    const root = $("qt");
    const onev = e => {
      const t = e.target, p = t.dataset && t.dataset.p;
      if (!p) return;
      let v = t.type === "checkbox" ? t.checked : t.value;
      if (p === "tr" || p === "cs") v = v === "Yes";
      if (/\.thk$|^trT$/.test(p)) v = Number(v);
      setp(p, v);
      if (e.type === "change" && (t.dataset.b || t.tagName === "SELECT")) render();
      else { runTotals(); live(); }
    };
    root.addEventListener("input", onev);
    root.addEventListener("change", onev);
    root.addEventListener("click", e => {
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const [a, i] = b.dataset.a.split(":");
      if (a === "del") S.q.secs.splice(+i, 1);
      else if (a === "row") S.q.secs[+i].rows.push({ n: "", q: "" });
      else if (a === "runadd") S.q.runs.push("");
      else if (a === "runclr") S.q.runs = ["", "", "", "", ""];
      render();
    });
    root.addEventListener("paste", e => {
      const t = e.target;
      if (!t.dataset || t.dataset.ri === undefined) return;
      const v = (e.clipboardData || window.clipboardData).getData("text").split(/\r?\n|\t/).map(a => a.trim()).filter(a => a !== "");
      if (v.length < 2) return;
      e.preventDefault();
      const j = +t.dataset.ri;
      v.forEach((a, k) => { S.q.runs[j + k] = a; });
      for (let k = 0; k < S.q.runs.length; k++) if (S.q.runs[k] === undefined) S.q.runs[k] = "";
      render();
    });
    $("qaw").onclick = () => { S.q.secs.push(mk("Wall")); render(); };
    $("qac").onclick = () => { S.q.secs.push(mk("Ceiling")); render(); };
    $("qar").onclick = () => { S.q.secs.push(mk("Roof")); render(); };
    $("qgo").onclick = () => { $("qres").style.display = ""; $("qsum").innerHTML = sumHTML(); };
    $("qpr").onclick = () => {
      let ps = document.getElementById("pgs");
      if (!ps) { ps = document.createElement("style"); ps.id = "pgs"; document.head.appendChild(ps); }
      ps.textContent = "@page{size:letter portrait;margin:.25in}";
      const old = document.title;
      document.title = fileBase() + " QUOTATION";
      window.onafterprint = () => { document.title = old; };
      window.print();
      setTimeout(() => { document.title = old; }, 1500);
    };

    // Mode switch (Truck plan / Quotation)
    const setMode = m => {
      document.body.classList.toggle("qm", m === 2);
      document.body.classList.toggle("dm", m === 3);
      $("m1").className = m === 1 ? "on" : "";
      $("m2").className = m === 2 ? "on" : "";
      $("m3").className = m === 3 ? "on" : "";
      if (m === 2) live();
      if (m === 3) Dr.live();
    };
    $("m1").onclick = () => setMode(1);
    $("m2").onclick = () => setMode(2);
    $("m3").onclick = () => setMode(3);

    fix();
    render();
    return { fix, render };
  })();
  // ==========================================================================
  // DOOR SUMMARY - text summary per door group + door material summary
  // (same rules as the CreateDoorTextSummary Apps Script)
  // ==========================================================================
  const Dr = (() => {
    const K = ["n", "th", "w", "h", "t", "lr"];
    const THS = ["50", "75", "100", "150"];
    const blank = () => ({ n: "", th: "", w: "", h: "", t: "", lr: "" });
    const fresh = () => ({ s: { heater: "100mm", dens: "40-kg/m³", inc: true }, rows: [blank()] });
    const SAMPLE = [
      ["GENERAL FREEZER", 100, 1000, 2100, "SWEEP", "R"],
      ["MEAT FREEZER", 100, 1000, 2100, "SLIDING", "L"],
      ["MEAT CHILLER", 75, 1000, 2100, "SWEEP", "R"],
      ["POULTRY CHILLER", 75, 1000, 2100, "SWEEP", "L"]
    ];
    const filled = r => K.some(k => String(r[k] ?? "").trim() !== "");

    const fix = () => {
      const d = S.d || {};
      const base = fresh();
      S.d = {
        s: Object.assign(base.s, d.s || {}),
        rows: Array.isArray(d.rows) && d.rows.length ? d.rows.map(r => Object.assign(blank(), r)) : [blank()]
      };
    };

    // ---- helpers (ported 1:1 from the script) ----
    const isNum = v => String(v ?? "").trim() !== "" && !isNaN(Number(v));
    const toNum = v => { if (typeof v === "number") return v; const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; };
    const toMm = v => { const n = toNum(v); return n <= 0 ? 0 : Math.round(n <= 10 ? n * 1000 : n); };
    const isSliding = t => /SLID/i.test(String(t ?? ""));
    const pad = n => { const t = Number(n).toFixed(2); return ("000000000" + t).slice(-Math.max(9, t.length)); };
    const padNum = (num, len) => { let t = String(Math.round(num)); while (t.length < len) t = "0" + t; return t; };
    const metersText = mm => String(parseFloat((mm / 1000).toFixed(3)));
    const fmtMeters = (v, trim) => {
      if (v > 10) v = v / 1000;
      let t = v.toFixed(2);
      if (trim && t.indexOf(".") >= 0) t = t.replace(/0+$/, "").replace(/\.$/, "");
      return t;
    };
    const numOr = (v, d) => (String(v ?? "").trim() === "" || isNaN(Number(v)) ? d : Number(v));

    function calc() {
      const st = S.d.s, rows = S.d.rows;
      const groups = {};
      let skipped = 0;

      // 1. Group the door rows by width | height | type
      rows.forEach(r => {
        if (!isNum(r.w) || !isNum(r.h)) return;
        const t = String(r.t ?? "").trim().toUpperCase();
        const lr = String(r.lr ?? "").trim().toUpperCase();
        if (t === "" || lr === "") { skipped++; return; }
        const w = Number(r.w), h = Number(r.h);
        const gk = pad(w) + "|" + pad(h) + "|" + t;
        const g = groups[gk] || (groups[gk] = { w, h, t, r: 0, l: 0, o: 0 });
        const side = lr.charAt(0);
        if (side === "R") g.r++; else if (side === "L") g.l++; else g.o++;
      });

      // Sliding groups first, then the others (each sorted by width, height, type)
      const all = Object.keys(groups).sort((a, b) => {
        const ga = groups[a], gb = groups[b];
        if (ga.w !== gb.w) return ga.w - gb.w;
        if (ga.h !== gb.h) return ga.h - gb.h;
        return ga.t < gb.t ? -1 : (ga.t > gb.t ? 1 : 0);
      });
      const keys = all.filter(k => isSliding(groups[k].t)).concat(all.filter(k => !isSliding(groups[k].t)));

      const blocks = keys.map(k => {
        const g = groups[k], total = g.r + g.l + g.o;
        let label;
        if (isSliding(g.t)) label = "Sliding Door";
        else if (g.t.indexOf("SWING") >= 0) label = "Sweep Door";
        else label = g.t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + " Door";
        const heaterLine = String(st.heater ?? "").trim() + (st.inc ? " w/Heater" : "") + " = " + String(st.dens ?? "").trim();
        const opening = "Opening: " + fmtMeters(g.w, true) + "mW x " + fmtMeters(g.h, false) + " mH";
        const parts = [];
        if (g.r > 0) parts.push(g.r + " to the right");
        if (g.l > 0) parts.push(g.l + " to left");
        if (g.o > 0) parts.push(g.o + " unspecified");
        const countLine = parts.join(" & ") + " = " + total + (total === 1 ? "pc" : "pcs");
        const lines = ["Door", label, heaterLine, opening, countLine];
        return { lines, text: lines.join("\n") };
      });

      // 2. Door material summary (sweep doors only, needs a thickness)
      const dT = {}, dH = {}, dW = {}, dO = {};
      let doors = 0;
      rows.forEach(r => {
        if (isSliding(r.t)) return;
        const t = toNum(r.th);
        if (t <= 0) return;
        const w = toMm(r.w), h = toMm(r.h);
        doors++;
        const kT = padNum(t, 4);
        dT[kT] = (dT[kT] || 0) + 1;
        const kO = kT + "|" + padNum(h, 5) + "|" + padNum(w, 5);
        dO[kO] = (dO[kO] || 0) + 1;
        if (h > 0) { const kH = kT + "|" + padNum(h, 5); dH[kH] = (dH[kH] || 0) + 1; }
        if (w > 0) { const kW = kT + "|" + padNum(w, 5); dW[kW] = (dW[kW] || 0) + 1; }
      });

      const mat = [];
      if (doors > 0) {
        const tKeys = Object.keys(dT).sort();
        mat.push(["Aluminum Door Frame (6m)", doors * CFG.get("d.frame")]);
        mat.push(["PPGI Cappings ( 7mm x 27mm 10mm) x 3.00m", doors * CFG.get("d.ppgi")]);
        mat.push(["Plastic Bolts", doors * CFG.get("d.bolt")]);
        mat.push(["Plastic Washer", doors * CFG.get("d.washer")]);
        tKeys.forEach(tk => mat.push(["Nail Screw " + parseInt(tk, 10) + "mm", dT[tk] * CFG.get("d.nail")]));
        tKeys.forEach(tk => {
          const label = "Stainless Cappings ( 20mm x " + (parseInt(tk, 10) + 2) + "mm x 20mm) x ";
          const usedH = {}, usedW = {};
          Object.keys(dO).filter(k => k.substring(0, 4) === tk).sort().reverse().forEach(k => {
            const h = parseInt(k.substring(5, 10), 10), w = parseInt(k.substring(11, 16), 10);
            if (h > 0 && !usedH[h]) { usedH[h] = true; mat.push([label + metersText(h) + "m", dH[tk + "|" + padNum(h, 5)] * CFG.get("d.capH")]); }
            if (w > 0 && !usedW[w]) { usedW[w] = true; mat.push([label + metersText(w) + "m", dW[tk + "|" + padNum(w, 5)] * CFG.get("d.capW")]); }
          });
        });
      }
      const missTh = rows.filter(r => filled(r) && toNum(r.th) <= 0).length;
      return { blocks, mat, skipped, doors, missTh };
    }

    const il = (a, b, c, e) =>
      `<div class="il big"><b>${a}</b><span${a ? "" : ' style="border:0"'}>${esc(b ?? "")}</span><b class="r">${c}</b><span${!c ? ' style="border:0"' : ""}>${esc(e ?? "")}</span></div>`;

    function sumHTML() {
      const { blocks, mat, skipped, missTh } = calc();
      let note = "";
      if (missTh > 0) note += `<div class="dnote np">${missTh} door row${missTh === 1 ? "" : "s"} ${missTh === 1 ? "has" : "have"} no Wall thickness (marked red). Sweep doors without it are left out of the Door Material Summary.</div>`;
      if (skipped > 0) note += `<div class="dnote np">${skipped} door row${skipped === 1 ? "" : "s"} with a width and height but no Type or L/R ${skipped === 1 ? "was" : "were"} left out of the text summary.</div>`;
      if (!blocks.length) return note + `<div class="dnote np">No door rows found. Fill in Width, Height, Type and L/R for at least one door.</div>`;

      const grid = blocks.map(b => `<div class="dblk"><div class="dbar"></div><div class="dtx">${b.lines.map((l, i) =>
        `<div${i === 0 ? ' class="dh"' : i === 1 ? ' class="dtt"' : ""}>${esc(l)}</div>`).join("")}</div></div>`).join("");

      const cols = "grid-template-columns:1fr 90px";
      const cell = (t, st) => `<div style="height:auto;min-height:25px;line-height:1.35;padding:4px 6px;overflow:visible;${st || ""}">${t}</div>`;
      let mt = "";
      if (mat.length) {
        mt = `<div style="break-inside:avoid;page-break-inside:avoid"><div class="plt" style="margin-top:14px">DOOR MATERIAL SUMMARY</div>` +
          `<div class="t3 h" style="${cols}"><div>PRODUCT DESCRIPTION</div><div>PCS</div></div>` +
          mat.map(m => `<div class="t3" style="${cols}">${cell(esc(m[0]), "text-align:left;")}${cell(esc(m[1]))}</div>`).join("") +
          `<div class="np dnote" style="margin:8px 0 0">Material summary covers sweep doors with a thickness; sliding doors are not included.</div></div>`;
      } else {
        mt = `<div class="dnote np">No door material summary: it needs sweep doors with a Thickness value.</div>`;
      }

      // Door list: every door row of the table above, in the same order
      const dl = S.d.rows.filter(filled);
      let lt = "";
      if (dl.length) {
        const lc = (t, st) => `<div style="height:auto;min-height:20px;line-height:1.3;padding:2px 6px;overflow:visible;${st || ""}">${t}</div>`;
        const lcols = "grid-template-columns:34px 1fr 120px 70px 70px 80px 50px";
        lt = `<div class="plt" style="margin-top:6px">Door List</div>` +
          `<div class="t3 h" style="${lcols}"><div>#</div><div>NAME</div><div>WALL THICKNESS</div><div>WIDTH</div><div>HEIGHT</div><div>TYPE</div><div>L/R</div></div>` +
          dl.map((r, i) => `<div class="t3" style="${lcols}">${lc(i + 1)}${lc(esc(r.n), "text-align:left;")}${lc(esc(r.th))}${lc(esc(r.w))}${lc(esc(r.h))}${lc(esc(r.t))}${lc(esc(r.lr))}</div>`).join("") +
          `<div style="height:10px"></div>`;
      }

      return note + `<section class="pg" style="min-height:0">` +
        (DEFAULT_LOGO ? `<img class="logo" style="height:${LOGO_PX}px" src="${DEFAULT_LOGO}">` : "") +
        `<div class="plt">DOOR SUMMARY</div>` +
        il("Customer:", S.p.customer, "Date:", formatCutDate(S.p.date)) +
        il("Project:", S.p.project, "", "") +
        il("Location:", S.p.location, "", "") +
        `<div style="height:8px"></div>` +
        lt + `<div class="dgrid">${grid}</div>` + mt + `</section>`;
    }

    const live = () => { if ($("dres").style.display !== "none") $("dsum").innerHTML = sumHTML(); };

    // ---- door rows ----
    function totals() {
      let sw = 0, sl = 0;
      S.d.rows.forEach(r => {
        if (!isNum(r.w) || !isNum(r.h) || String(r.t ?? "").trim() === "") return;
        if (isSliding(r.t)) sl++; else sw++;
      });
      $("dtot").textContent = "Doors: " + (sw + sl) + "   |   Sweep: " + sw + "   |   Sliding: " + sl;
    }

    // a row that has data but no wall thickness gets a red outline
    function markMissing() {
      $("drows").querySelectorAll('input[data-c="th"]').forEach(inp => {
        const r = S.d.rows[inp.dataset.r];
        inp.classList.toggle("miss", !!r && String(r.th ?? "").trim() === "" && K.some(k => k !== "th" && String(r[k] ?? "").trim() !== ""));
      });
    }

    function renderRows() {
      const d = S.d;
      if (!d.rows.length || filled(d.rows[d.rows.length - 1])) d.rows.push(blank());
      $("drows").innerHTML = d.rows.map((r, i) =>
        `<tr><td class="rh" data-rh="${i}" title="Click to select the whole row">${i + 1}</td>` +
        K.map(k => `<td><input data-r="${i}" data-c="${k}"${k === "th" ? ' list="dth"' : k === "t" ? ' list="dtyp"' : k === "lr" ? ' list="dlr"' : ""} value="${esc(r[k])}"></td>`).join("") +
        `<td><button data-del="${i}" type="button" style="border:0">✕</button></td></tr>`).join("") +
        `<datalist id="dth">${THS.map(o => `<option value="${o}">`).join("")}</datalist><datalist id="dtyp"><option value="SWEEP"><option value="SWING"><option value="SLIDING"></datalist><datalist id="dlr"><option value="L"><option value="R"></datalist>`;
      totals();
      paintSel();
      markMissing();
    }

    function render() { renderRows(); live(); }

    $("drows").addEventListener("input", e => {
      const d = e.target.dataset;
      if (d.r == null) return;
      S.d.rows[d.r][d.c] = e.target.value;
      totals();
      markMissing();
      live();
      // typing in the last row opens a new empty row below it
      if (Number(d.r) === S.d.rows.length - 1 && String(e.target.value).trim() !== "") {
        const pos = e.target.selectionStart;
        renderRows();
        const inp = $("drows").querySelector(`input[data-r="${d.r}"][data-c="${d.c}"]`);
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (x) {} }
      }
    });
    $("drows").addEventListener("click", e => {
      const i = e.target.dataset.del;
      if (i == null) return;
      S.d.rows.splice(i, 1);
      renderRows();
      live();
    });
    // Paste a block of cells copied from Excel / Google Sheets (starts at the clicked cell, or at the selection)
    const pasteBlock = (txt, r0, c0) => {
      const lines = txt.replace(/\r/g, "").split("\n");
      while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
      lines.forEach(line => {
        const cells = line.split("\t").map(v => v.trim());
        const up = cells.map(v => v.toUpperCase());
        if (cells.every(v => v === "") || (up.includes("WIDTH") && up.includes("HEIGHT"))) return; // blank / header row
        while (S.d.rows.length <= r0) S.d.rows.push(blank());
        cells.forEach((v, i) => { const k = K[c0 + i]; if (k) S.d.rows[r0][k] = v; });
        r0++;
      });
    };
    const isMulti = txt => /[\t\r\n]/.test(txt.replace(/[\r\n]+$/, ""));
    $("drows").addEventListener("paste", e => {
      const t = e.target;
      if (t.dataset.r == null) return;
      const txt = (e.clipboardData || window.clipboardData).getData("text");
      if (!isMulti(txt)) return; // single value: normal paste
      e.preventDefault();
      pasteBlock(txt, Number(t.dataset.r), K.indexOf(t.dataset.c));
      renderRows();
      live();
    });

    // ---- Excel-like selection (same behaviour as the Panels table of the truck plan) ----
    // click a column title / row number to select it, Shift+click or drag to extend, Delete clears,
    // Ctrl+C / Ctrl+X copy, Ctrl+V pastes at the selection.
    let SEL = null;
    let ANCHOR = null;
    let DRAG = false;
    const card = $("drows").closest(".card");
    card.tabIndex = -1;
    const LASTC = K.length - 1;
    const isField = el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const focusSurface = () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      card.focus({ preventScroll: true });
    };
    const setSel = (ar, ac, br, bc) => {
      SEL = { r1: Math.min(ar, br), r2: Math.max(ar, br), c1: Math.min(ac, bc), c2: Math.max(ac, bc) };
      paintSel();
    };
    const clearSel = () => { SEL = null; paintSel(); };
    const forSel = fn => {
      if (!SEL) return;
      for (let r = SEL.r1; r <= Math.min(SEL.r2, S.d.rows.length - 1); r++) for (let c = SEL.c1; c <= SEL.c2; c++) fn(r, c);
    };
    function paintSel() {
      const tb = $("drows");
      const head = tb.closest("table").tHead;
      tb.querySelectorAll(".sel, .selh").forEach(el => el.classList.remove("sel", "selh"));
      head.querySelectorAll(".selh").forEach(el => el.classList.remove("selh"));
      if (!SEL) return;
      const n = S.d.rows.length;
      if (SEL.r1 >= n) { SEL = null; return; }
      if (SEL.r2 >= n) SEL.r2 = n - 1;
      Array.from(tb.rows).forEach((tr, r) => {
        if (r < SEL.r1 || r > SEL.r2) return;
        if (SEL.c1 === 0 && SEL.c2 === LASTC) tr.cells[0].classList.add("selh");
        for (let c = SEL.c1; c <= SEL.c2; c++) tr.cells[c + 1].classList.add("sel");
      });
      if (SEL.r1 === 0 && SEL.r2 === n - 1) {
        for (let c = SEL.c1; c <= SEL.c2; c++) head.querySelector(`[data-hc="${c}"]`).classList.add("selh");
      }
    }
    const selTSV = () => {
      const lines = [];
      for (let r = SEL.r1; r <= Math.min(SEL.r2, S.d.rows.length - 1); r++) {
        const cells = [];
        for (let c = SEL.c1; c <= SEL.c2; c++) cells.push(String(S.d.rows[r][K[c]] ?? ""));
        lines.push(cells.join("\t"));
      }
      while (lines.length > 1 && /^\t*$/.test(lines[lines.length - 1])) lines.pop();
      return lines.join("\n");
    };
    const clearCells = () => { forSel((r, c) => { S.d.rows[r][K[c]] = ""; }); renderRows(); live(); };

    $("drows").closest("table").tHead.addEventListener("click", e => {
      const th = e.target.closest("[data-hc]");
      if (!th) return;
      const last = S.d.rows.length - 1;
      if (th.dataset.hc === "all") {
        setSel(0, 0, last, LASTC);
      } else {
        const c = Number(th.dataset.hc);
        if (e.shiftKey && ANCHOR && SEL && SEL.r1 === 0 && SEL.r2 === last) setSel(0, ANCHOR.c, last, c);
        else { setSel(0, c, last, c); ANCHOR = { r: 0, c }; }
      }
      focusSurface();
    });
    $("drows").addEventListener("click", e => {
      const h = e.target.closest("[data-rh]");
      if (!h) return;
      const r = Number(h.dataset.rh);
      if (e.shiftKey && ANCHOR) setSel(ANCHOR.r, 0, r, LASTC);
      else { setSel(r, 0, r, LASTC); ANCHOR = { r, c: 0 }; }
      focusSurface();
    });
    $("drows").addEventListener("mousedown", e => {
      const d = e.target.dataset;
      if (d.r == null) return;
      const r = Number(d.r);
      const c = K.indexOf(d.c);
      if (e.shiftKey && ANCHOR) {
        e.preventDefault();
        setSel(ANCHOR.r, ANCHOR.c, r, c);
        focusSurface();
        return;
      }
      ANCHOR = { r, c };
      DRAG = true;
      if (SEL) clearSel();
    });
    $("drows").addEventListener("mouseover", e => {
      if (!DRAG || !ANCHOR) return;
      const d = e.target.dataset;
      if (d.r == null) return;
      const r = Number(d.r);
      const c = K.indexOf(d.c);
      if (!SEL && r === ANCHOR.r && c === ANCHOR.c) return;
      setSel(ANCHOR.r, ANCHOR.c, r, c);
      window.getSelection().removeAllRanges();
      focusSurface();
    });
    document.addEventListener("mouseup", () => { DRAG = false; });
    document.addEventListener("mousedown", e => { if (SEL && !card.contains(e.target)) clearSel(); });

    card.addEventListener("keydown", e => {
      if (!SEL || isField(e.target)) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); clearCells(); }
      else if (e.key === "Escape") clearSel();
    });
    ["copy", "cut"].forEach(ev => card.addEventListener(ev, e => {
      if (!SEL || isField(e.target)) return;
      e.clipboardData.setData("text/plain", selTSV());
      e.preventDefault();
      if (ev === "cut") clearCells();
    }));
    // paste while cells are selected: a single value fills the selection, a block starts at its top-left cell
    card.addEventListener("paste", e => {
      if (!SEL || isField(e.target)) return;
      const txt = (e.clipboardData || window.clipboardData).getData("text");
      e.preventDefault();
      if (!isMulti(txt)) forSel((r, c) => { S.d.rows[r][K[c]] = txt.trim(); });
      else pasteBlock(txt, SEL.r1, SEL.c1);
      SEL = null;
      renderRows();
      live();
    });
    $("ddel").onclick = () => {
      if (!SEL || SEL.c1 !== 0 || SEL.c2 !== LASTC) return;
      S.d.rows.splice(SEL.r1, SEL.r2 - SEL.r1 + 1);
      SEL = null;
      renderRows();
      live();
    };
    $("dadd").onclick = () => { S.d.rows.push(blank()); renderRows(); };
    $("dclr").onclick = () => { S.d.rows = [blank()]; renderRows(); live(); };
    $("dsmp").onclick = () => {
      S.d.rows = SAMPLE.map(a => ({ n: String(a[0]), th: String(a[1]), w: String(a[2]), h: String(a[3]), t: a[4], lr: a[5] }));
      renderRows();
      live();
    };

    // ---- output ----
    $("dgo").onclick = () => { $("dres").style.display = ""; $("dsum").innerHTML = sumHTML(); };

    $("dcp").onclick = async () => {
      const { blocks, mat } = calc();
      let txt = blocks.map(b => b.text).join("\n\n");
      if (mat.length) txt += "\n\nPRODUCT DESCRIPTION\tPCS\n" + mat.map(m => m[0] + "\t" + m[1]).join("\n");
      const done = () => { const b = $("dcp"); b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy text"; }, 1400); };
      try { await navigator.clipboard.writeText(txt); done(); }
      catch (x) {
        const ta = document.createElement("textarea");
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (y) {}
        ta.remove();
      }
    };

    $("dpr").onclick = () => {
      let ps = document.getElementById("pgs");
      if (!ps) { ps = document.createElement("style"); ps.id = "pgs"; document.head.appendChild(ps); }
      ps.textContent = "@page{size:letter portrait;margin:.25in}";
      const old = document.title;
      document.title = fileBase() + " DOOR SUMMARY";
      // shrink the page (only if needed) so the whole Door Summary fits on one Letter page
      const pg = $("dsum").querySelector(".pg");
      const undo = () => { document.title = old; if (pg) { pg.style.zoom = ""; pg.style.pageBreakAfter = ""; } };
      if (pg) {
        const z = Math.min(1.05, 985 / pg.offsetHeight, 760 / pg.offsetWidth);
        pg.style.zoom = String(z);
        pg.style.pageBreakAfter = "auto";
      }
      window.onafterprint = undo;
      window.print();
      setTimeout(undo, 1500);
    };

    $("svd").onclick = () => {
      const info = {};
      INFO_KEYS.forEach(k => { info[k] = S.p[k]; });
      saveJSON({ kind: "doors", p: info, d: S.d }, fileBase() + " Doors.json", "Door summary");
    };
    $("ldd").onchange = openProject;

    hookDoor = live;
    fix();
    render();
    return { fix, render, live };
  })();

  fields("fs", SET);
  fields("fi", INF);
  rowsUI();
  hint();

  // ---------------------------------------------------------------------------
  // PDF export. Pick the sections and the format:
  //   - One multi-page PDF: every selected page together in a single file.
  //   - Separate single-page PDFs: one file per page, all named the same way
  //     ("<date> <project> - <section> - Page n").
  // A browser can only write a PDF through its own print dialog, so the single-page
  // mode opens that dialog once per page with the file name already filled in
  // (the page title is the default file name).
  // ---------------------------------------------------------------------------
  const pdfDialog = $("pdf-dialog");
  const pdfChecks = [$("pdf-inc-packing"), $("pdf-inc-material"), $("pdf-inc-doors"), $("pdf-inc-cutting"), $("pdf-inc-truck-plan")];
  const pdfSeq = $("pdf-seq");
  const closePdfDialog = () => { pdfDialog.classList.remove("open"); pdfDialog.setAttribute("aria-hidden", "true"); };
  $("pdfw").onclick = () => { pdfDialog.classList.add("open"); pdfDialog.setAttribute("aria-hidden", "false"); };
  pdfDialog.querySelectorAll("[data-pdf-close]").forEach(b => b.addEventListener("click", closePdfDialog));
  $("pdf-select-all").onclick = () => { const all = pdfChecks.every(c => c.checked); pdfChecks.forEach(c => c.checked = !all); $("pdf-select-all").textContent = all ? "Select all" : "Clear all"; };

  // Sections in the order they appear in the PDF. get() returns the generated content
  // (a DOM element or an HTML string), or null when it has not been generated yet.
  const PDF_SECTIONS = [
    { name: "Truck Packing List", empty: "Truck packing list has not been generated yet.", get: () => ($("res").style.display !== "none" && $("lists").innerHTML.trim() ? $("lists") : null) },
    { name: "Material Summary", empty: "Material summary has not been generated yet.", get: () => ($("qres").style.display !== "none" && $("qsum").innerHTML.trim() ? $("qsum") : null) },
    { name: "Door Summary", empty: "Door summary has not been generated yet.", get: () => ($("dres").style.display !== "none" && $("dsum").innerHTML.trim() ? $("dsum") : null) },
    { name: "Cutting List", empty: "Cutting list has not been generated yet.", get: () => cutHTML(S.p, S.rows, currentLogo()) },
    { name: "Truck Plan", empty: "Truck plan has not been generated yet.", get: () => ($("res").style.display !== "none" && $("plan").innerHTML.trim() ? $("plan") : null) }
  ];

  // A fresh, detached copy of a section (works for DOM elements and for HTML strings such as the cutting list).
  const pdfClone = src => {
    if (!src) return null;
    if (typeof src === "string") {
      if (!src.trim()) return null;
      const d = document.createElement("div");
      d.innerHTML = src;
      return d;
    }
    const c = src.cloneNode(true);
    c.removeAttribute("id");
    c.style.display = "block";
    return c;
  };

  // The printable pages of a section: every .pg sheet; for the truck plan, as many truck drawings
  // per Letter page as fit (the same packing the multi-page PDF gets); otherwise the whole section.
  const PDF_PAGE_H = 1008; // printable height of a Letter page in CSS px (11in minus 2 x 0.25in margins)
  const pdfPages = node => {
    const sheets = [...node.querySelectorAll(".pg")];
    if (sheets.length) return sheets;
    const trucks = [...node.querySelectorAll(".truck")];
    if (!trucks.length) return [node];
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;left:-12000px;top:0;width:8in;";
    probe.appendChild(node);
    document.body.appendChild(probe);
    const heights = trucks.map(t => {
      const inner = t.firstElementChild;
      if (!inner) return t.offsetHeight + 12;
      return inner.offsetHeight * Math.min(1, 720 / (inner.offsetWidth || 1000)) + 12;
    });
    document.body.removeChild(probe);
    const pages = [];
    let cur = null, used = 0;
    trucks.forEach((t, k) => {
      if (!cur || used + heights[k] > PDF_PAGE_H) { cur = document.createElement("div"); pages.push(cur); used = 0; }
      cur.appendChild(t);
      used += heights[k];
    });
    return pages;
  };

  // Prints the given nodes (one print section each) with `title` as the document title,
  // which browsers use as the default PDF file name. onDone runs once printing has finished.
  const pdfPrint = (nodes, title, onDone) => {
    const root = document.createElement("div");
    root.id = "pdf-print-root";
    root.style.cssText = "position:fixed;left:-12000px;top:0;width:8in;display:block;background:#fff;color:#000;padding:0;box-sizing:border-box;";
    nodes.forEach(n => {
      const section = document.createElement("section");
      section.className = "pdf-print-section";
      section.appendChild(n);
      root.appendChild(section);
    });
    document.body.appendChild(root);
    // Keep the truck drawing readable while fitting the printable page width.
    root.querySelectorAll(".truck").forEach(t => {
      const inner = t.firstElementChild;
      const w = inner ? (inner.offsetWidth || 1000) : 1000;
      // Scale the truck drawing itself, not its full-width wrapper. This keeps
      // the left/right print margins symmetrical on every Letter page.
      t.style.setProperty("--pdf-truck-zoom", String(Math.min(1, 720 / w)));
    });
    const oldTitle = document.title;
    document.title = title;
    document.body.classList.add("pdf-export");
    let finished = false;
    const cleanup = () => {
      if (finished) return;
      finished = true;
      document.body.classList.remove("pdf-export");
      if (root.parentNode) root.parentNode.removeChild(root);
      document.title = oldTitle;
      window.onafterprint = null;
      if (onDone) onDone();
    };
    window.onafterprint = cleanup;
    window.print();
    setTimeout(cleanup, 1800);
  };

  // Single-page mode: walks through the pages one at a time. The first page starts straight away;
  // after each one the panel offers the next page (Save / Skip / Stop).
  const runPdfSequence = (units, skipped) => {
    let i = 0;
    const total = units.length;
    const fileName = u => fileBase() + " - " + u.label;
    const finish = () => { pdfSeq.hidden = true; };
    const show = () => {
      $("pdf-seq-count").textContent = "Page " + (i + 1) + " of " + total;
      $("pdf-seq-name").textContent = fileName(units[i]) + ".pdf";
      $("pdf-seq-fill").style.width = Math.round(i / total * 100) + "%";
      $("pdf-seq-note").textContent = skipped.length ? "Not generated yet, so not included: " + skipped.join(", ") + "." : "";
      $("pdf-seq-next").textContent = "Save page " + (i + 1);
      $("pdf-seq-skip").style.display = i < total - 1 ? "" : "none";
      pdfSeq.hidden = false;
    };
    const advance = () => { i++; if (i >= total) finish(); else show(); };
    const saveCurrent = () => {
      pdfSeq.hidden = true;
      pdfPrint([units[i].node.cloneNode(true)], fileName(units[i]), advance);
    };
    $("pdf-seq-next").onclick = saveCurrent;
    $("pdf-seq-skip").onclick = advance;
    $("pdf-seq-stop").onclick = finish;
    show();
    saveCurrent();
  };

  $("pdf-confirm").onclick = () => {
    const chosen = pdfChecks.map(c => c.checked);
    if (!chosen.some(Boolean)) { alert("Select at least one section to include."); return; }
    closePdfDialog();

    if ($("pdf-mode-single").checked) {
      const units = [], skipped = [];
      PDF_SECTIONS.forEach((sec, k) => {
        if (!chosen[k]) return;
        const node = pdfClone(sec.get());
        if (!node) { skipped.push(sec.name); return; }
        const pages = pdfPages(node);
        pages.forEach((el, n) => units.push({ node: el, label: sec.name + (pages.length > 1 ? " - Page " + (n + 1) : "") }));
      });
      if (!units.length) { alert("Nothing has been generated yet for the selected sections."); return; }
      runPdfSequence(units, skipped);
      return;
    }

    // One multi-page PDF
    const nodes = [];
    PDF_SECTIONS.forEach((sec, k) => {
      if (!chosen[k]) return;
      const node = pdfClone(sec.get());
      if (node) { nodes.push(node); return; }
      const note = document.createElement("p");
      note.className = "pdf-empty";
      note.textContent = sec.empty;
      nodes.push(note);
    });
    pdfPrint(nodes, fileBase() + " PDF");
  };
// ============================================================================
// ADMIN TOOLS - password protected editor for the calculation settings (CFG)
// ============================================================================
(function () {
  const HASH = "9dfa7cf4b9df5b10a262bc73ca2c6c1dbdd41e9332eb4c42a58d16d0d6b49b0b"; // SHA-256 of the admin password (the password itself is not stored in this file)
  const $a = id => document.getElementById(id);
  const MODS = [["t", "Truck Plan"], ["q", "Quotation"], ["d", "Door Summary"]];
  const dlg = $a("admDlg");
  let cur = "t";

  CFG.applyAll();

  // ----- Admin screen -----
  const hex = async t => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); };
  const msg = (t, c) => { const e = $a("admMsg"); if (e) { e.textContent = t; e.className = "adm-msg " + (c || ""); } };
  const lock = () => { dlg.hidden = true; dlg.innerHTML = ""; };
  const head = () => `<div class="adm-h"><b>ADMIN TOOLS · ENGINEERING SETTINGS</b><button type="button" id="admLock">Lock &amp; Exit</button></div>`;

  function gate() {
    dlg.innerHTML = `<div class="adm">${head()}<form class="adm-gate" id="admForm" autocomplete="off"><b>Enter the admin password</b><input type="password" id="admPw" autocomplete="off" placeholder="Password"><div class="adm-msg" id="admMsg" style="padding:0"></div><button type="submit" class="p">UNLOCK</button></form></div>`;
    $a("admLock").onclick = lock;
    $a("admPw").focus();
    $a("admForm").onsubmit = async e => {
      e.preventDefault();
      try {
        if ((await hex($a("admPw").value)) === HASH) { screen(); return; }
        msg("Incorrect password. Access denied.", "err");
      } catch (err) { msg("This browser cannot verify the password securely. Please use Chrome, Edge or Firefox.", "err"); }
      $a("admPw").value = "";
    };
  }

  function screen() {
    const list = CFG.defs.filter(d => d.m === cur);
    let g = "", rows = "";
    list.forEach(d => {
      if (d.g !== g) { g = d.g; rows += `<tr class="g"><td colspan="5">${esc(g)}</td></tr>`; }
      const v = CFG.get(d.k);
      rows += `<tr data-k="${esc(d.k)}" class="${CFG.isMod(d.k) ? "mod" : ""}"><td>${esc(d.n)}<br><small>Default: ${d.v}</small></td>
        <td><input type="number" step="any" value="${v}" data-k="${esc(d.k)}"></td><td>${esc(d.u)}</td>
        <td><small>${esc(d.d || "")}</small><br><span class="tag m" ${CFG.isMod(d.k) ? "" : "hidden"}>MODIFIED</span><span class="tag u" hidden>UNSAVED</span></td>
        <td><button type="button" data-r="${esc(d.k)}">Restore</button></td></tr>`;
    });
    dlg.innerHTML = `<div class="adm">${head()}<div class="adm-tabs">${MODS.map(m => `<button type="button" data-t="${m[0]}" class="${m[0] === cur ? "on" : ""}">${m[1]}</button>`).join("")}</div>
      <div class="adm-msg" id="admMsg"></div><div class="adm-scroll"><table><thead><tr><th style="width:30%">Setting</th><th style="width:14%">Value</th><th style="width:9%">Unit</th><th>Description</th><th style="width:88px"></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="adm-f"><button type="button" class="p" id="admSave">SAVE CHANGES</button><button type="button" id="admResetMod">Reset ${MODS.find(m => m[0] === cur)[1]} to Default</button><span class="sp"></span><small>Each module keeps its own settings. Saved in this browser.</small></div></div>`;
    $a("admLock").onclick = lock;
    dlg.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { cur = b.dataset.t; screen(); });
    const mark = i => {
      const tr = i.closest("tr"), d = CFG.by[i.dataset.k], n = Number(i.value);
      tr.querySelector(".tag.u").hidden = !(i.value.trim() === "" || n !== CFG.get(d.k));
      i.classList.remove("bad");
    };
    dlg.querySelectorAll("input[data-k]").forEach(i => i.oninput = () => mark(i));
    dlg.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      const i = dlg.querySelector(`input[data-k="${CSS.escape(b.dataset.r)}"]`);
      i.value = CFG.by[b.dataset.r].v; mark(i); msg("Default restored in the field. Press Save Changes to apply.", "");
    });
    $a("admSave").onclick = () => {
      const inputs = [...dlg.querySelectorAll("input[data-k]")];
      let bad = 0;
      inputs.forEach(i => {
        const d = CFG.by[i.dataset.k], t = i.value.trim(), n = Number(t);
        const ok = t !== "" && isFinite(n) && n >= (d.min ?? 0) && (d.max === undefined || n <= d.max);
        i.classList.toggle("bad", !ok); if (!ok) bad++;
      });
      if (bad) { msg(bad + " invalid value(s): values cannot be empty, non-numeric or below the allowed minimum. Nothing was saved.", "err"); return; }
      inputs.forEach(i => CFG.set(i.dataset.k, Number(i.value)));
      CFG.save(); CFG.applyAll(); refresh(); screen(); msg("Saved. The new values are now used by the calculations.", "ok");
    };
    $a("admResetMod").onclick = () => {
      if (!confirm("Reset ALL " + MODS.find(m => m[0] === cur)[1] + " settings to their original defaults?")) return;
      CFG.resetMod(cur); CFG.save(); CFG.applyAll(); refresh(); screen(); msg("Module restored to defaults.", "ok");
    };
  }

  // re-draw the quotation inputs so size columns follow the new values (other results update on the next Generate)
  function refresh() {
    try { const e = document.querySelector('#qt select[data-p="len"]'); if (e) e.dispatchEvent(new Event("change", { bubbles: true })); } catch (err) {}
  }

  $a("adm").onclick = () => { dlg.hidden = false; gate(); };
  window.addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.hidden) lock(); });
})();
