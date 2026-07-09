// One-time dev script: parses the "What birds have I seen today - 2025.csv" export
// (wide format: species rows x day columns, letter-coded location per cell) into a
// flat JSON array the app can insert directly. Not part of the shipped app.
const fs = require('fs');
const path = require('path');

const CSV_PATH = 'C:\\Users\\jacqu\\Documents\\What birds have I seen today - 2025.csv';
const TAXONOMY_PATH = path.join(__dirname, '..', 'assets', 'data', 'ebird-taxonomy.json');
const OUTPUT_PATH = path.join(__dirname, '..', 'scratch', 'seed-2025.json');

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
const DAY_COL_START = 15;

// eBird taxonomy has since split/renamed these away from the plain names used in the log.
const NAME_ALIASES = {
  'yellow warbler': 'Northern Yellow Warbler',
};

function parseCsvLine(line) {
  return line.split(',');
}

const csvText = fs.readFileSync(CSV_PATH, 'utf8');
const lines = csvText.split(/\r?\n/);

const headerCells = parseCsvLine(lines[1]);
const dayLabels = headerCells.slice(DAY_COL_START);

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

const observations = [];
const unmatched = new Set();

for (let i = 2; i < lines.length; i++) {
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

  const dayCodes = row.slice(DAY_COL_START);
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
    });
  }
}

console.log(`Parsed ${observations.length} observations across ${lines.length - 2} rows.`);
if (unmatched.size > 0) {
  console.log('Unmatched species (skipped):', Array.from(unmatched));
}

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, JSON.stringify(observations));
console.log(`Wrote ${path.relative(process.cwd(), OUTPUT_PATH)}`);
