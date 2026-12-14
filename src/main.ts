import './style.css';
import { startWorld } from './world';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('App root not found');

root.innerHTML = `
<main class="shell">
  <section class="viewport" id="viewport">
    <header class="topbar">
      <div class="brand"><span class="mark">CTU</span><div><b>CHERNOBYL</b><small>THE UNKNOWN / FIELD BUILD 0.1</small></div></div>
      <div class="signal"><i></i> FIELD SIGNAL ACTIVE <span>ZONE 04</span></div>
    </header>
    <div class="crosshair"><i></i></div>
    <aside class="location"><small>CURRENT SECTOR</small><b id="sector-name">PRYPIAT OUTSKIRTS</b><span id="sector-coords">51.4045° N / 30.0542° E</span></aside>
    <aside class="objective"><small>ACTIVE OBJECTIVE</small><b>THE LAST SIGNAL</b><p>Find the source of the repeating transmission.</p><div class="progress"><i></i></div><span>INVESTIGATION · 0 / 3 CLUES</span></aside>
    <footer class="hud"><div class="radar"><i></i></div><div class="controls">W A S D&nbsp; MOVE&nbsp;&nbsp; MOUSE&nbsp; LOOK&nbsp;&nbsp; E&nbsp; INSPECT</div><div class="radiation">RADIATION <b>LOW</b><i><span></span></i></div></footer>
    <div class="intro" id="intro"><small>CHERNOBYL EXCLUSION ZONE</small><h1>THE UNKNOWN</h1><p>THE SIGNAL IS STILL THERE.</p><button id="enter">ENTER THE ZONE</button><span>CLICK TO BEGIN · WASD TO MOVE · MOUSE TO LOOK</span></div>
    <div class="inspect" id="inspect" hidden><button id="close">×</button><small>FIELD NOTE / LOCATION</small><h2 id="inspect-title"></h2><p id="inspect-description"></p><span id="inspect-coords"></span></div>
    <div class="credit">Map reference: © OpenStreetMap contributors · ODbL</div>
  </section>
</main>`;

startWorld(document.querySelector<HTMLDivElement>('#viewport')!, {
  onSectorChange(name, coords) {
    document.querySelector('#sector-name')!.textContent = name;
    document.querySelector('#sector-coords')!.textContent = coords;
  },
  onInspect(place) {
    document.querySelector('#inspect-title')!.textContent = place.name;
    document.querySelector('#inspect-description')!.textContent = place.description;
    document.querySelector('#inspect-coords')!.textContent = place.coords;
    document.querySelector<HTMLDivElement>('#inspect')!.hidden = false;
  }
});
document.querySelector('#close')?.addEventListener('click', () => {
  document.querySelector<HTMLDivElement>('#inspect')!.hidden = true;
});
