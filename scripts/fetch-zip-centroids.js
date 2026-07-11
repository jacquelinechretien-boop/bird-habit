// One-time (essentially never-changing) dev script: pulls the public-domain
// GeoNames US postal code dataset and bakes zip -> [lat, lon] centroids into a
// bundled JSON asset, so looking up a home zip code for solar time-of-day
// calculations never needs a network call at runtime. Re-run with
// `npm run fetch:zip-centroids` if GeoNames ever revises their data.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const SOURCE_URL = 'https://download.geonames.org/export/zip/US.zip';
const OUTPUT_PATH = path.join(__dirname, '..', 'assets', 'data', 'zip-centroids.json');

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-centroids-'));
  const zipPath = path.join(tmpDir, 'US.zip');

  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`GeoNames request failed: ${response.status} ${response.statusText}`);
  }
  fs.writeFileSync(zipPath, Buffer.from(await response.arrayBuffer()));

  execFileSync('unzip', ['-o', zipPath, 'US.txt', '-d', tmpDir]);

  const lines = fs.readFileSync(path.join(tmpDir, 'US.txt'), 'utf8').split('\n');
  // Columns: country, postal code, place name, admin1 name, admin1 code,
  // admin2 name, admin2 code, admin3 name, admin3 code, latitude, longitude, accuracy
  const centroids = {};
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    const zip = cols[1];
    const lat = Number(cols[9]);
    const lon = Number(cols[10]);
    if (zip && Number.isFinite(lat) && Number.isFinite(lon)) {
      centroids[zip] = [Math.round(lat * 10000) / 10000, Math.round(lon * 10000) / 10000];
    }
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(centroids));
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log(`Wrote ${Object.keys(centroids).length} zip centroids to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
