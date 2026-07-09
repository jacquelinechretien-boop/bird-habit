// One-time (well, roughly annual) dev script: pulls the eBird taxonomy down
// and bakes it into a bundled JSON asset so the app never needs the API key
// or a network call at runtime. Re-run this after eBird's yearly taxonomy
// update (usually around August) by running `npm run fetch:taxonomy`.
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const API_KEY = process.env.EBIRD_API_KEY;
const OUTPUT_PATH = path.join(__dirname, '..', 'assets', 'data', 'ebird-taxonomy.json');

if (!API_KEY) {
  console.error('Missing EBIRD_API_KEY. Add it to .env.local as EBIRD_API_KEY=your_key_here');
  process.exit(1);
}

async function main() {
  const url = 'https://api.ebird.org/v2/ref/taxonomy/ebird?fmt=json';
  const response = await fetch(url, { headers: { 'X-eBirdApiToken': API_KEY } });

  if (!response.ok) {
    throw new Error(`eBird API request failed: ${response.status} ${response.statusText}`);
  }

  const taxonomy = await response.json();

  // Restrict to the "species" category (excludes subspecies, hybrids, spuhs,
  // slashes, forms, domestics) - that's the right scope for a casual backyard
  // logging app and cuts the bundle from ~40k rows down to ~11k.
  const species = taxonomy
    .filter((entry) => entry.category === 'species')
    .map((entry) => ({
      speciesCode: entry.speciesCode,
      comName: entry.comName,
      sciName: entry.sciName,
    }));

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(species));

  console.log(`Wrote ${species.length} species to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
