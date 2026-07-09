// One-time dev script: parses the "What birds have I seen today - <year>.csv" exports
// (wide format: species rows x day columns, letter-coded location per cell) into a
// flat JSON array the app can insert directly, with each entry's real year attached.
// Not part of the shipped app.
const fs = require('fs');
const path = require('path');

const DOCUMENTS_DIR = 'C:\\Users\\jacqu\\Documents';
const TAXONOMY_PATH = path.join(__dirname, '..', 'assets', 'data', 'ebird-taxonomy.json');
const OUTPUT_PATH = path.join(__dirname, '..', 'scratch', 'seed-all.json');

const SOURCES = [
  { file: 'What birds have I seen today - 2024.csv', year: 2024 },
  { file: 'What birds have I seen today - 2025.csv', year: 2025 },
  { file: 'What birds have I seen today - 2026 (1).csv', year: 2026 },
];

const LOCATION_CODES = {
  w: 'Window feeder',
  s: 'Suet feeder',
  f: 'Green feeder',
  m: 'Maple tree',
  g: 'Ground',
  c: 'Sky',
  y: 'Nyjer feeder',
  n: 'Somewhere else',
  a: 'Heard only',
};

const SKIP_NAMES = new Set(['Total', 'Daily average', 'Migration/rarities (audio)', '']);

// eBird taxonomy has since split/renamed/reordered these away from the plain
// names used in the log (checked after stripping any (F)/(M) sex suffix).
const NAME_ALIASES = {
  'yellow warbler': 'Northern Yellow Warbler',
  titmouse: 'Tufted Titmouse',
  pigeon: 'Rock Pigeon',
  crow: 'American Crow',
  cardinal: 'Northern Cardinal',
  goldfinch: 'American Goldfinch',
  catbird: 'Gray Catbird',
  'nuthatch (white-breasted)': 'White-breasted Nuthatch',
};

function parseCsvLine(line) {
  return line.split(',');
}

const taxonomy = JSON.parse(fs.readFileSync(TAXONOMY_PATH, 'utf8'));
const taxonomyByLowerName = new Map(taxonomy.map((entry) => [entry.comName.toLowerCase(), entry]));

function resolveSpecies(rawName) {
  const cleaned = rawName.replace(/\(\?\)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const alias = NAME_ALIASES[cleaned];
  if (alias) return taxonomyByLowerName.get(alias.toLowerCase());
  const exact = taxonomyByLowerName.get(cleaned);
  if (exact) return exact;
  for (const [name, entry] of taxonomyByLowerName) {
    if (name.startsWith(cleaned) || cleaned.startsWith(name)) return entry;
  }
  return null;
}

function parseFile(filePath, year) {
  const csvText = fs.readFileSync(filePath, 'utf8');
  const lines = csvText.split(/\r?\n/);

  // The header row's position varies between tabs (some have a "week number"
  // row above it, some don't) - find it by content instead of a hardcoded index.
  const headerLineIndex = lines.findIndex((line) => line.startsWith('Bird,'));
  if (headerLineIndex === -1) throw new Error(`Could not find header row in ${filePath}`);
  const headerCells = parseCsvLine(lines[headerLineIndex]);

  // Day columns also vary in start position (some have a Photo link/Total/
  // monthly-summary preamble, some don't) - find them by shape instead of index.
  const dayColStart = headerCells.findIndex((cell) => /^\d+\/\d+$/.test(cell.trim()));
  if (dayColStart === -1) throw new Error(`Could not find day columns in ${filePath}`);
  const dayLabels = headerCells.slice(dayColStart);

  const observations = [];
  const unmatched = new Set();

  for (let i = headerLineIndex + 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const rawBirdName = (row[0] || '').trim();
    if (SKIP_NAMES.has(rawBirdName)) continue;

    let sex = null;
    let baseName = rawBirdName;
    const sexMatch = /^(.*)\s+\((F|M)\)$/.exec(rawBirdName);
    if (sexMatch) {
      baseName = sexMatch[1].trim();
      sex = sexMatch[2] === 'F' ? 'female' : 'male';
    }

    const dayCodes = row.slice(dayColStart);
    const dayEntries = [];
    for (let d = 0; d < dayLabels.length; d++) {
      const label = dayLabels[d];
      if (!label || !/^\d+\/\d+$/.test(label)) continue;
      const code = (dayCodes[d] || '').trim().toLowerCase();
      if (!code) continue;
      const location = LOCATION_CODES[code] || 'Somewhere else';
      const [month, day] = label.split('/').map(Number);
      dayEntries.push({ month, day, location });
    }

    if (dayEntries.length === 0) continue;

    const taxonomyEntry = resolveSpecies(baseName);
    if (!taxonomyEntry) {
      unmatched.add(baseName);
      continue;
    }

    for (const entry of dayEntries) {
      observations.push({
        speciesCode: taxonomyEntry.speciesCode,
        commonName: taxonomyEntry.comName,
        sex,
        location: entry.location,
        month: entry.month,
        day: entry.day,
        year,
      });
    }
  }

  console.log(`${path.basename(filePath)}: parsed ${observations.length} observations.`);
  if (unmatched.size > 0) {
    console.log(`  Unmatched species (skipped): ${Array.from(unmatched).join(', ')}`);
  }
  return observations;
}

const all = SOURCES.flatMap(({ file, year }) => parseFile(path.join(DOCUMENTS_DIR, file), year));

console.log(`Total: ${all.length} observations across ${SOURCES.length} files.`);

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, JSON.stringify(all));
console.log(`Wrote ${path.relative(process.cwd(), OUTPUT_PATH)}`);
