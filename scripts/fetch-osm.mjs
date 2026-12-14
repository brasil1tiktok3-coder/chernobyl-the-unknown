import fs from 'node:fs/promises';
import path from 'node:path';
import osmtogeojson from 'osmtogeojson';

const outputDir = path.resolve('public/data');
const outputFile = path.join(outputDir, 'chernobyl-zone.geojson');

// Development bbox around the Chornobyl region; not an official exclusion-zone boundary.
const bbox = '51.15,29.70,51.65,30.50';
const query = `[out:json][timeout:180];
(
  way["building"](${bbox});
  way["highway"](${bbox});
  way["landuse"](${bbox});
  way["natural"](${bbox});
  way["waterway"](${bbox});
  relation["building"](${bbox});
  relation["landuse"](${bbox});
);
out body;
>;
out skel qt;`;

const endpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

let payload;
let lastError;
for (const endpoint of endpoints) {
  try {
    console.log('Requesting OSM extract:', endpoint);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(210000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
    break;
  } catch (error) {
    lastError = error;
    console.warn('Endpoint failed:', error.message);
  }
}
if (!payload) throw lastError ?? new Error('No Overpass endpoint available');

const geojson = osmtogeojson(payload);
await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(outputFile, JSON.stringify(geojson));
console.log(`Saved ${geojson.features.length} features to ${outputFile}`);
console.log('OpenStreetMap contributors — ODbL 1.0');
