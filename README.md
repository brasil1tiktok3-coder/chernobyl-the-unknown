# CHERNOBYL: THE UNKNOWN

A browser-based 3D exploration prototype inspired by the Chornobyl Exclusion Zone.

## Prototype milestone
- First-person 3D exploration with Three.js.
- Geographic reference sectors: Prypiat, Chornobyl NPP, Red Forest, Kopachi and Duga.
- Optional OpenStreetMap GeoJSON import for roads, buildings, land use and waterways.
- Procedural placeholder scenery while real map data is not yet downloaded.

This is an early prototype, not a complete or survey-accurate reconstruction. Building interiors, terrain detail, vegetation and landmarks will be developed in later milestones.

## Run locally
Requires Node.js 20+.
```bash
npm install
npm run dev
```

Run the interaction tests and production build with
```bash
npm test
npm run build
```

## Download OSM data
```bash
npm run fetch:osm
```
The script downloads a development-area extract from a public Overpass API instance. Its bounding box is not an official legal boundary and public servers may throttle requests.

## Controls
- WASD: move
- Mouse: look (click the scene to capture pointer)
- Shift: sprint
- E: inspect a nearby landmark or enter and leave the shelter
- Esc: release pointer

## Attribution
OpenStreetMap data © OpenStreetMap contributors, licensed under the Open Database License (ODbL): https://www.openstreetmap.org/copyright

Keep attribution visible and comply with ODbL when distributing adapted OSM databases. This prototype is not a navigation or safety tool.

## Roadmap
1. Validate real OSM geometry in the scene.
2. Add open terrain and land-cover datasets with compatible licenses.
3. Reconstruct landmark buildings and explorable interiors.
4. Add investigation objectives and evidence.
5. Add cooperative multiplayer after the single-player vertical slice.
