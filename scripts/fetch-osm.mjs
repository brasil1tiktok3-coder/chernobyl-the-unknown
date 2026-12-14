import fs from 'node:fs/promises';
import path from 'node:path';

const outputDir = path.resolve('public/data');
const outputFile = path.join(outputDir, 'chernobyl-zone.geojson');

// Development bounding box around the Chornobyl region; not an official boundary.
const bbox = '51.15,29.70,51.65,30.50';
const query = `[out:json][timeout:180];
(
  way["building"](${bbox});
  way["highway"](${bbox});
  way["landuse"](${bbox});
  way["natural"](${bbox});
  way["waterway"](${bbox});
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

const nodes = new Map(
  payload.elements.filter(item => item.type === 'node')
    .map(node => [node.id, [node.lon, node.lat]])
);
const features = [];
for (const way of payload.elements.filter(item => item.type === 'way')) {
  const coordinates = (way.nodes ?? []).map(id => nodes.get(id)).filter(Boolean);
  if (coordinates.length < 2) continue;
  const tags = way.tags ?? {};
  const isClosed = coordinates.length > 3 &&
    coordinates[0][0] === coordinates.at(-1)[0] &&
    coordinates[0][1] === coordinates.at(-1)[1];
  const isArea = isClosed && (
    tags.building || tags.landuse || tags.natural === 'water' ||
    tags.natural === 'wood' || tags.leisure
  );
  features.push({
    type: 'Feature',
    id: `way/${way.id}`,
    properties: { ...tags, osm_id: way.id, osm_type: 'way' },
    geometry: isArea
      ? { type: 'Polygon', coordinates: [coordinates] }
      : { type: 'LineString', coordinates }
  });
}
const geojson = {
  type: 'FeatureCollection',
  features,
  attribution: '© OpenStreetMap contributors, ODbL 1.0'
};
await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(outputFile, JSON.stringify(geojson));
console.log(`Saved ${features.length} OSM features to ${outputFile}`);
console.log('OpenStreetMap contributors — ODbL 1.0');
