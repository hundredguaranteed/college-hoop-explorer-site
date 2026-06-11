import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SOURCE_DIR = path.resolve(ROOT_DIR, "..", "hoop_explorer_players_all_2018plus", "enrichedPlayers");
const OUT_DIR = path.resolve(ROOT_DIR, "data", "vendor");
const DATA_OUT = path.join(OUT_DIR, "college_hoop_players_manifest.js");
const CONFIG_OUT = path.join(OUT_DIR, "college_hoop_config.js");
const PARTS_DIR = path.join(OUT_DIR, "college_hoop_players_parts");
const PART_ROW_LIMIT = 5000;

const FILE_RE = /^players_(all|t100)_Men_(2018|2019|2020|2021|2022|2023|2024|2025)_(High|Medium|Low)\.json$/;
const POSITION_SORT = ["PG", "G", "SG", "G/F", "SF", "F", "PF", "PF/C", "C"];
const IDENTITY_COLUMNS = [
  "rank",
  "source_year",
  "season_label",
  "source_view",
  "confidence",
  "player_name",
  "team_name",
  "conference",
  "pos",
  "pos_class",
  "roster_pos",
  "height",
  "height_in",
  "class_year",
  "gp",
  "doc_count",
  "origin",
  "ncaa_id",
  "source_file",
  "player_search_text",
  "team_search_text",
];

const DEFAULT_VISIBLE = [
  "rank",
  "source_year",
  "source_view",
  "confidence",
  "player_name",
  "team_name",
  "conference",
  "pos",
  "height_in",
  "class_year",
  "gp",
  "rapm",
  "orapm",
  "drapm",
  "net_pts_o",
  "net_pts_o_ast3",
  "net_pts_o_ast2",
  "net_pts_o_orb",
  "net_pts_o_rim",
  "net_pts_o3p",
  "net_pts_o_mid",
  "net_pts_o_ft",
  "net_pts_o_to",
  "net_pts_d",
  "off_adj_rtg",
  "def_adj_rtg",
  "off_rtg",
  "def_rtg",
  "off_usage",
  "off_efg",
  "off_3p",
  "off_2p",
  "off_to",
  "off_assist",
  "def_to",
  "def_orb",
];

const LABELS = {
  rank: "",
  source_year: "Year",
  season_label: "Season",
  source_view: "View",
  confidence: "Band",
  player_name: "Player",
  team_name: "Team",
  conference: "Conf",
  pos: "Pos",
  pos_class: "Pos Class",
  roster_pos: "Roster Pos",
  height: "HT",
  height_in: "HT",
  class_year: "Class",
  gp: "GP",
  doc_count: "Docs",
  origin: "Origin",
  ncaa_id: "NCAA ID",
  source_file: "File",
  rapm: "RAPM",
  orapm: "oRAPM",
  drapm: "dRAPM",
  orapm_prod: "oRAPM Prod",
  drapm_prod: "dRAPM Prod",
  net_pts_o: "Net Pts O",
  net_pts_d: "Net Pts D",
  net_pts_o_ast2: "Net Pts oAst2",
  net_pts_o_ast3: "Net Pts oAst3",
  net_pts_o_orb: "Net Pts oOrb",
  net_pts_o_rim: "Net Pts oRim",
  net_pts_o3p: "Net Pts o3P",
  net_pts_o_mid: "Net Pts oMid",
  net_pts_o_ft: "Net Pts oFT",
  net_pts_o_to: "Net Pts oTO",
  net_pts_o_volume: "Net Pts oVolume",
  net_pts_o_wowy: "Net Pts oWOWY",
  net_pts_o_sos: "Net Pts oSOS",
  net_pts_d_wowy: "Net Pts dWOWY",
  net_pts_d_sos: "Net Pts dSOS",
  net_pts_d_stl: "Net Pts dStl",
  net_pts_d_blk: "Net Pts dBlk",
  net_pts_d_reb: "Net Pts dReb",
  net_pts_d_team: "Net Pts dTeam",
  net_pts_d_indiv: "Net Pts dIndiv",
};

const STYLE_NAME_ORDER = [
  "rim_attack",
  "attack_kick",
  "perimeter_sniper",
  "dribble_jumper",
  "mid_range",
  "hits_cutter",
  "backdoor_cut",
  "pnr_passer",
  "big_cut_roll",
  "post_up",
  "post_kick",
  "pick_pop",
  "high_low",
  "put_back",
  "transition",
];

const GROUP_SPECS = [
  { id: "rapm", label: "RAPM", match: (c) => c === "rapm" || c === "orapm" || c === "drapm" || c === "orapm_prod" || c === "drapm_prod" || c.startsWith("rapm_") || c === "off_adj_rapm" || c === "def_adj_rapm" || c === "off_adj_rapm_prod" || c === "def_adj_rapm_prod" },
  { id: "net_pts", label: "Net Pts", match: (c) => c.startsWith("net_pts_") },
  { id: "position", label: "Position", match: (c) => c.startsWith("pos_freq_") || c.startsWith("pos_freqs_") || c.startsWith("pos_conf_") || c.startsWith("pos_confidences_") || c === "off_team_poss_pct" || c === "def_team_poss_pct" },
  { id: "style", label: "Style", match: (c) => c.startsWith("style_") },
  { id: "offense", label: "Offense", match: (c) => (c.startsWith("off_") || c.startsWith("total_off_")) && !c.startsWith("off_off_") && !c.startsWith("off_def_") && !c.includes("rapm") },
  { id: "defense", label: "Defense", match: (c) => c.startsWith("def_") && !c.startsWith("def_adj_rapm") },
  { id: "on_court", label: "On Court", match: (c) => c.startsWith("on_") },
  { id: "off_court", label: "Off Court", match: (c) => c.startsWith("off_off_") || c.startsWith("off_def_") },
  { id: "shot_info", label: "Shot Info", match: (c) => c.startsWith("shot_info_") },
  { id: "audit", label: "Audit", match: (c) => c.endsWith("_old_value") || c.endsWith("_override") || c.endsWith("_extra_info") },
  { id: "misc", label: "Misc", match: () => true },
];

function isScalar(value) {
  return value == null || ["string", "number", "boolean"].includes(typeof value);
}

function cleanSegment(segment) {
  return String(segment)
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ")
    .replace(/3P/g, "3p")
    .replace(/2P/g, "2p")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function columnName(parts) {
  const rawParts = parts.map((part) => String(part));
  if (rawParts.at(-1) === "value") rawParts.pop();
  const suffixMap = {
    old_value: "old_value",
    override: "override",
    extraInfo: "extra_info",
  };
  const last = rawParts.at(-1);
  let suffix = "";
  if (suffixMap[last]) {
    suffix = suffixMap[last];
    rawParts.pop();
  }
  const base = rawParts.map(cleanSegment).filter(Boolean).join("_");
  return suffix ? `${base}_${suffix}` : base;
}

function scalarFromValueObject(value) {
  if (value && typeof value === "object" && !Array.isArray(value) && Object.prototype.hasOwnProperty.call(value, "value")) {
    return value.value;
  }
  return value;
}

function flattenScalars(input, parts = [], out = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) continue;
    const nextParts = [...parts, key];
    if (isScalar(value)) {
      const col = columnName(nextParts);
      if (col) out[col] = value ?? "";
      continue;
    }
    if (value && typeof value === "object") {
      flattenScalars(value, nextParts, out);
    }
  }
  return out;
}

function parseHeightInches(height) {
  const text = String(height || "").trim();
  const match = text.match(/^(\d+)\s*[-']\s*(\d{1,2})/);
  if (!match) return "";
  const feet = Number(match[1]);
  const inches = Number(match[2]);
  if (!Number.isFinite(feet) || !Number.isFinite(inches)) return "";
  return feet * 12 + inches;
}

function displayNameFromKey(key) {
  const text = String(key || "").trim();
  const match = text.match(/^([^,]+),\s*(.+)$/);
  if (!match) return text;
  return `${match[2]} ${match[1]}`.replace(/\s+/g, " ").trim();
}

function normalizePosClass(value, rosterPos = "") {
  const raw = String(value || "").trim();
  const stripped = raw.replace(/^s-/i, "").replace(/^S-/, "");
  const map = {
    CG: "G",
    WG: "G/F",
    WF: "F",
    PG: "PG",
    "PF/C": "PF/C",
    C: "C",
    PF: "PF",
  };
  if (map[stripped]) return map[stripped];
  const roster = String(rosterPos || "").trim().toUpperCase();
  if (["PG", "SG", "SF", "PF", "C", "G", "F"].includes(roster)) return roster;
  return stripped || roster;
}

function buildSearchText(values) {
  return Array.from(new Set(values.map((value) => String(value || "").trim()).filter(Boolean))).join(" ");
}

function roundDerived(value) {
  return Number.isFinite(value) ? Number(value.toFixed(4)) : "";
}

function normalizeRow(player, sourceFile, sourceView, sourceYear, confidence, rank) {
  const row = flattenScalars(player);
  const roster = player.roster || {};
  const rawName = player.key || row.key || "";
  const playerName = displayNameFromKey(rawName);
  const sourceViewLabel = sourceView === "t100" ? "vs T100" : "All";
  const rosterHeight = roster.height || row.roster_height || "";
  const posClass = player.posClass || row.pos_class || "";
  const rosterPos = roster.pos || row.roster_pos || "";
  const offRapm = Number(scalarFromValueObject(player.off_adj_rapm));
  const defRapm = Number(scalarFromValueObject(player.def_adj_rapm));
  const offRapmProd = Number(scalarFromValueObject(player.off_adj_rapm_prod));
  const defRapmProd = Number(scalarFromValueObject(player.def_adj_rapm_prod));

  row.rank = rank;
  row.source_year = Number(sourceYear);
  row.season_label = player.year || "";
  row.source_view = sourceViewLabel;
  row.confidence = confidence;
  row.player_name = playerName;
  row.raw_player_key = rawName;
  row.team_name = player.team || "";
  row.conference = player.conf || "";
  row.pos_class = posClass;
  row.pos = normalizePosClass(posClass, rosterPos);
  row.roster_pos = rosterPos;
  row.height = rosterHeight;
  row.height_in = parseHeightInches(rosterHeight);
  row.class_year = roster.year_class || "";
  row.origin = roster.origin || "";
  row.ncaa_id = roster.ncaa_id || "";
  row.gp = player.gp ?? row.gp ?? "";
  row.source_file = sourceFile;
  row.orapm = Number.isFinite(offRapm) ? offRapm : "";
  row.drapm = Number.isFinite(defRapm) ? defRapm : "";
  row.rapm = Number.isFinite(offRapm) && Number.isFinite(defRapm) ? roundDerived(offRapm - defRapm) : "";
  row.orapm_prod = Number.isFinite(offRapmProd) ? offRapmProd : "";
  row.drapm_prod = Number.isFinite(defRapmProd) ? defRapmProd : "";
  row.player_search_text = buildSearchText([playerName, rawName, row.ncaa_id, row.pos, row.pos_class, row.class_year, row.origin]);
  row.team_search_text = buildSearchText([row.team_name, row.conference]);
  return row;
}

function csvEscape(value) {
  if (value == null) return "";
  if (typeof value === "number" && !Number.isFinite(value)) return "";
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function compareColumns(left, right) {
  const leftIndex = IDENTITY_COLUMNS.indexOf(left);
  const rightIndex = IDENTITY_COLUMNS.indexOf(right);
  if (leftIndex !== -1 || rightIndex !== -1) {
    if (leftIndex === -1) return 1;
    if (rightIndex === -1) return -1;
    return leftIndex - rightIndex;
  }
  const groupIndex = (column) => {
    const idx = GROUP_SPECS.findIndex((group) => group.match(column));
    return idx === -1 ? GROUP_SPECS.length : idx;
  };
  const leftGroup = groupIndex(left);
  const rightGroup = groupIndex(right);
  if (leftGroup !== rightGroup) return leftGroup - rightGroup;
  return left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
}

function defaultColumnsForGroup(groupId, columns) {
  const wanted = {
    rapm: ["rapm", "orapm", "drapm", "orapm_prod", "drapm_prod", "rapm_off_adj_ppp", "rapm_def_adj_ppp", "rapm_off_assist", "rapm_def_assist"],
    net_pts: ["net_pts_o", "net_pts_o_ast3", "net_pts_o_ast2", "net_pts_o_orb", "net_pts_o_rim", "net_pts_o3p", "net_pts_o_mid", "net_pts_o_ft", "net_pts_o_to", "net_pts_d"],
    position: ["pos_freqs_pg", "pos_freqs_sg", "pos_freqs_sf", "pos_freqs_pf", "pos_freqs_c", "pos_confidences_pg", "pos_confidences_sg", "pos_confidences_sf", "pos_confidences_pf", "pos_confidences_c"],
    style: STYLE_NAME_ORDER.flatMap((style) => [`style_${style}_poss_pct`, `style_${style}_pts`, `style_${style}_adj_pts`]),
    offense: ["off_adj_rtg", "off_adj_prod", "off_rtg", "off_usage", "off_poss", "off_efg", "off_2p", "off_3p", "off_ftr", "off_to", "off_orb", "off_assist"],
    defense: ["def_adj_rtg", "def_adj_prod", "def_rtg", "def_team_poss", "def_to", "def_orb", "def_ftr", "def_2prim"],
    on_court: ["on_off_adj_ppp", "on_def_adj_ppp", "on_off_net", "on_off_raw_net", "on_off_efg", "on_def_efg", "on_off_to", "on_def_to", "on_off_assist", "on_def_assist"],
    off_court: ["off_off_adj_ppp", "off_def_adj_ppp", "off_off_net", "off_off_raw_net", "off_off_efg", "off_def_efg", "off_off_to", "off_def_to", "off_off_assist", "off_def_assist"],
    shot_info: ["shot_info_total_freq", "shot_info_data_doc_count"],
  }[groupId] || [];
  const set = new Set(columns);
  return wanted.filter((column) => set.has(column));
}

function buildGroups(columns) {
  const assigned = new Set();
  const groups = [];
  for (const spec of GROUP_SPECS) {
    const groupColumns = columns.filter((column) => !assigned.has(column) && !IDENTITY_COLUMNS.includes(column) && spec.match(column));
    if (!groupColumns.length) continue;
    groupColumns.forEach((column) => assigned.add(column));
    groups.push({
      id: spec.id,
      label: spec.label,
      columns: groupColumns,
      defaultColumns: defaultColumnsForGroup(spec.id, groupColumns),
      hiddenInLegend: spec.id === "audit",
    });
  }
  return groups;
}

function buildLabels(columns) {
  const labels = { ...LABELS };
  for (const column of columns) {
    if (labels[column]) continue;
    labels[column] = column
      .replace(/^style_/, "Style ")
      .replace(/^pos_freq_/, "Pos Freq ")
      .replace(/^pos_freqs_/, "Pos Freq ")
      .replace(/^pos_conf_/, "Pos Conf ")
      .replace(/^pos_confidences_/, "Pos Conf ")
      .replace(/^net_pts_/, "Net Pts ")
      .replace(/^rapm_/, "RAPM ")
      .replace(/_old_value$/, " old")
      .replace(/_extra_info$/, " info")
      .replace(/_/g, " ")
      .replace(/\b3p\b/gi, "3P")
      .replace(/\b2p\b/gi, "2P")
      .replace(/\bppp\b/gi, "PPP")
      .replace(/\befg\b/gi, "eFG")
      .replace(/\bftr\b/gi, "FTr")
      .replace(/\bto\b/gi, "TO")
      .replace(/\borb\b/gi, "ORB")
      .replace(/\bast\b/gi, "AST")
      .replace(/\brtg\b/gi, "Rtg")
      .replace(/\bprod\b/gi, "Prod")
      .replace(/\bpct\b/gi, "%")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  return labels;
}

function writeChunkedCsv(rows, columns) {
  fs.mkdirSync(PARTS_DIR, { recursive: true });
  for (const entry of fs.readdirSync(PARTS_DIR)) {
    if (/^part-\d+\.js$/i.test(entry)) fs.unlinkSync(path.join(PARTS_DIR, entry));
  }
  const header = columns.map(csvEscape).join(",");
  const partNames = [];
  for (let start = 0; start < rows.length; start += PART_ROW_LIMIT) {
    const index = partNames.length + 1;
    const partName = `part-${String(index).padStart(3, "0")}`;
    partNames.push(partName);
    const body = rows
      .slice(start, start + PART_ROW_LIMIT)
      .map((row) => columns.map((column) => csvEscape(row[column])).join(","))
      .join("\n");
    const csv = start === 0 ? `${header}\n${body}\n` : `${body}\n`;
    const outPath = path.join(PARTS_DIR, `${partName}.js`);
    fs.writeFileSync(outPath, `window.COLLEGE_HOOP_PLAYERS_CSV = window.COLLEGE_HOOP_PLAYERS_CSV || [];\nwindow.COLLEGE_HOOP_PLAYERS_CSV.push(${JSON.stringify(csv)});\n`, "utf8");
  }
  fs.writeFileSync(DATA_OUT, `window.COLLEGE_HOOP_PLAYERS_MANIFEST = ${JSON.stringify({ parts: partNames })};\nwindow.COLLEGE_HOOP_PLAYERS_CSV = [];\n`, "utf8");
  const legacySingle = path.join(OUT_DIR, "college_hoop_players.js");
  if (fs.existsSync(legacySingle)) fs.unlinkSync(legacySingle);
  return partNames;
}

function main() {
  const files = fs.readdirSync(SOURCE_DIR)
    .filter((file) => FILE_RE.test(file))
    .sort((left, right) => {
      const l = left.match(FILE_RE);
      const r = right.match(FILE_RE);
      if (l[2] !== r[2]) return Number(r[2]) - Number(l[2]);
      if (l[1] !== r[1]) return l[1] === "t100" ? -1 : 1;
      const bandOrder = { High: 0, Medium: 1, Low: 2 };
      return bandOrder[l[3]] - bandOrder[r[3]];
    });

  const rows = [];
  for (const file of files) {
    const [, sourceView, sourceYear, confidence] = file.match(FILE_RE);
    const fullPath = path.join(SOURCE_DIR, file);
    const data = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    const players = Array.isArray(data.players) ? data.players : [];
    players.forEach((player, index) => {
      rows.push(normalizeRow(player, file, sourceView, sourceYear, confidence, index + 1));
    });
  }

  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row)))).sort(compareColumns);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const partNames = writeChunkedCsv(rows, columns);
  const config = {
    sourceFiles: files,
    dataParts: partNames,
    rowCount: rows.length,
    columns,
    groups: buildGroups(columns),
    labels: buildLabels(columns),
    defaultVisible: DEFAULT_VISIBLE.filter((column) => columns.includes(column)),
    demoColumns: IDENTITY_COLUMNS.filter((column) => columns.includes(column) && !["rank", "player_search_text", "team_search_text"].includes(column)),
    demoFilterColumns: ["height_in", "gp", "doc_count"].filter((column) => columns.includes(column)),
  };
  fs.writeFileSync(CONFIG_OUT, `window.COLLEGE_HOOP_CONFIG_META = ${JSON.stringify(config)};\n`, "utf8");
  console.log(`Wrote ${rows.length} rows across ${files.length} files.`);
  console.log(`Columns: ${columns.length}`);
  console.log(`Data manifest: ${path.relative(ROOT_DIR, DATA_OUT)}`);
  console.log(`Data parts: ${partNames.length} files`);
  console.log(`Config: ${path.relative(ROOT_DIR, CONFIG_OUT)}`);
}

main();
