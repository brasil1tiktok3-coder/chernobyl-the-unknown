import * as THREE from 'three';
import { getShelterAction } from './shelter';

type Place = { name: string; description: string; coords: string; position: THREE.Vector3 };
type Callbacks = {
  onSectorChange: (name: string, coords: string) => void;
  onInspect: (place: Place) => void;
};

const places: Place[] = [
  { name: 'PRYPIAT', description: 'Abandoned residential city. The first transmission was traced to this sector. Search for traces of the last radio operator.', coords: '51.4045° N / 30.0542° E', position: new THREE.Vector3(0, 0, -18) },
  { name: 'CHORNOBYL NPP', description: 'The power plant complex. This landmark will be reconstructed using verified open geographic data.', coords: '51.3890° N / 30.0990° E', position: new THREE.Vector3(65, 0, -105) },
  { name: 'RED FOREST', description: 'Forest sector west of the plant. Environmental hazards and radiation gameplay are planned for a later milestone.', coords: '51.3890° N / 30.0000° E', position: new THREE.Vector3(-65, 0, -80) },
  { name: 'KOPACHI', description: 'Former village near the plant. This area will become explorable after the geographic data pipeline is validated.', coords: '51.3750° N / 30.1300° E', position: new THREE.Vector3(105, 0, -65) },
  { name: 'DUGA', description: 'Over-the-horizon radar installation and a major destination for a future expedition.', coords: '51.3050° N / 30.0600° E', position: new THREE.Vector3(10, 0, 105) }
];

export function startWorld(container: HTMLDivElement, callbacks: Callbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x89938c);
  scene.fog = new THREE.FogExp2(0x89938c, 0.0085);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 1200);
  camera.position.set(0, 2.2, 8);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.prepend(renderer.domElement);
  renderer.domElement.className = 'world-canvas';

  scene.add(new THREE.HemisphereLight(0xc9d5cf, 0x30372e, 2));
  const sun = new THREE.DirectionalLight(0xffe6c2, 2);
  sun.position.set(-80, 120, 45);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x59644b, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);

  const seeded = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const rand = seeded(4421);
  const forest = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 2.8, 5);
  const crownGeo = new THREE.ConeGeometry(1.35, 4.8, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x39362b });
  const crownMats = [0x293d31, 0x40513a, 0x596047].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (let i = 0; i < 520; i++) {
    const x = (rand() - 0.5) * 780, z = (rand() - 0.5) * 780;
    if (Math.abs(x) < 38 && Math.abs(z) < 45) continue;
    const h = 0.65 + rand() * 0.8;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 1.4 * h, z); trunk.scale.setScalar(h);
    const crown = new THREE.Mesh(crownGeo, crownMats[Math.floor(rand() * crownMats.length)]);
    crown.position.set(x, 4.1 * h, z); crown.scale.setScalar(h);
    forest.add(trunk, crown);
  }
  scene.add(forest);

  const buildings = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x77796f, roughness: 0.95 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x303b36, roughness: 1 });
  for (let i = 0; i < 22; i++) {
    const x = (rand() - 0.5) * 58, z = -18 + (rand() - 0.5) * 68;
    const width = 5 + rand() * 7, depth = 5 + rand() * 8, floors = 2 + Math.floor(rand() * 7);
    const building = new THREE.Mesh(new THREE.BoxGeometry(width, floors * 2.4, depth), concrete);
    building.position.set(x, floors * 1.2, z); buildings.add(building);
    for (let floor = 0; floor < floors; floor++) for (let w = 0; w < Math.max(1, Math.floor(width / 1.8)); w++) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.8, 0.06), windowMat);
      pane.position.set(x - width / 2 + 1 + w * 1.5, 1.4 + floor * 2.4, z + depth / 2 + 0.04);
      buildings.add(pane);
    }
  }
  scene.add(buildings);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x424640, roughness: 1 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11, 150), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, -42); scene.add(road);
  const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(110, 8), roadMat);
  crossRoad.rotation.x = -Math.PI / 2; crossRoad.position.set(0, 0.035, -16); scene.add(crossRoad);

  // First enterable shelter: a small abandoned apartment shell beside the starting road.
  const shelter = new THREE.Group();
  shelter.position.set(0, 0, 5);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x77766b, roughness: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x514b40, roughness: 1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x171b18, roughness: 1 });
  const makePart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x,y,z); shelter.add(mesh); return mesh;
  };
  makePart(new THREE.BoxGeometry(8,0.25,8), floorMat, 0,0.125,0);
  makePart(new THREE.BoxGeometry(8,3,0.25), wallMat, 0,1.5,-4);
  makePart(new THREE.BoxGeometry(0.25,3,8), wallMat, -4,1.5,0);
  makePart(new THREE.BoxGeometry(0.25,3,8), wallMat, 4,1.5,0);
  makePart(new THREE.BoxGeometry(3,3,0.25), wallMat, -2.5,1.5,4);
  makePart(new THREE.BoxGeometry(3,3,0.25), wallMat, 2.5,1.5,4);
  const door = makePart(new THREE.BoxGeometry(2,2.5,0.18), darkMat, 0,1.25,3.92);
  makePart(new THREE.BoxGeometry(8,0.2,8), new THREE.MeshStandardMaterial({ color: 0x4b5148 }), 0,3.05,0);
  // Basic furnishing. Their visibility/state is saved locally in the browser.
  const furniture = new THREE.Group(); shelter.add(furniture);
  const bed = new THREE.Group();
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.3,0.35,2.3), new THREE.MeshStandardMaterial({ color: 0x493b31 }));
  bedBase.position.y=0.25; bed.add(bedBase);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.25,0.22,2.2), new THREE.MeshStandardMaterial({ color: 0x8c8a78 }));
  mattress.position.y=0.52; bed.add(mattress); bed.position.set(-2,0,-1.7); furniture.add(bed);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.3,0.9,0.8), new THREE.MeshStandardMaterial({ color: 0x594632 }));
  table.position.set(2,0.55,-2); furniture.add(table);
  const storage = new THREE.Mesh(new THREE.BoxGeometry(1.1,0.8,0.8), new THREE.MeshStandardMaterial({ color: 0x3e493e }));
  storage.position.set(2,0.4,1.5); furniture.add(storage);
  scene.add(shelter);
  type ShelterProgress = { bedMoved?: boolean; storageMoved?: boolean; visits?: number };
  let savedShelter: ShelterProgress = (() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem('ctu-shelter-v1') || '{}');
      return data && typeof data === 'object' ? data as ShelterProgress : {};
    } catch { return {}; }
  })();
  if (savedShelter.bedMoved) bed.position.set(-1,0,-1);
  if (savedShelter.storageMoved) storage.position.set(1.5,0.4,1.2);
  let insideShelter = false;
  const shelterLabel = container.querySelector<HTMLDivElement>('#shelter-label');
  const setShelterLabel = (text: string) => { if (shelterLabel) shelterLabel.textContent = text; };

  const markers: THREE.Mesh[] = [];
  places.forEach((place, index) => {
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(1.15), new THREE.MeshStandardMaterial({
      color: index === 0 ? 0xb7c8a4 : 0x9aab9a, emissive: index === 0 ? 0x34472b : 0x18251e
    }));
    marker.position.copy(place.position).add(new THREE.Vector3(0, 2.5, 0));
    markers.push(marker); scene.add(marker);
  });

  let yaw = 0, pitch = 0, locked = false, mobileActive = false;
  let moveX = 0, moveY = 0;
  const keys = new Set<string>();
  const clock = new THREE.Clock();
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / Math.max(h, 1); camera.updateProjectionMatrix(); renderer.setSize(w, h);
  };
  const observer = new ResizeObserver(resize); observer.observe(container); resize();

  const intro = container.querySelector<HTMLDivElement>('#intro');
  const mobileControls = container.querySelector<HTMLDivElement>('#mobile-controls');
  const stick = container.querySelector<HTMLDivElement>('#stick');
  const knob = container.querySelector<HTMLDivElement>('#stick-knob');
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const lockPointer = () => renderer.domElement.requestPointerLock();
  container.querySelector('#enter')?.addEventListener('click', () => {
    if (isTouch) {
      mobileActive = true;
      if (intro) intro.style.display = 'none';
      if (mobileControls) mobileControls.style.display = 'block';
    } else {
      lockPointer();
    }
  });
  renderer.domElement.addEventListener('click', () => { if (!isTouch && !locked) lockPointer(); });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === renderer.domElement;
    if (!locked) keys.clear();
    if (!isTouch && intro) intro.style.display = locked ? 'none' : 'grid';
  });
  document.addEventListener('mousemove', event => {
    if (!locked) return;
    yaw -= event.movementX * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.0018, -1.35, 1.35);
  });

  let stickPointer: number | null = null;
  const resetStick = () => {
    moveX = 0; moveY = 0; stickPointer = null;
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  };
  stick?.addEventListener('pointerdown', event => {
    event.preventDefault();
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    updateStick(event);
  });
  stick?.addEventListener('pointermove', event => {
    if (event.pointerId === stickPointer) updateStick(event);
  });
  stick?.addEventListener('pointerup', event => {
    if (event.pointerId === stickPointer) resetStick();
  });
  stick?.addEventListener('pointercancel', resetStick);
  function updateStick(event: PointerEvent) {
    if (!stick || !knob) return;
    const rect = stick.getBoundingClientRect();
    const radius = rect.width * 0.34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    const x = dx * scale, y = dy * scale;
    moveX = x / radius; moveY = y / radius;
    knob.style.transform = `translate(${x}px, ${y}px)`;
  }
  let lookPointer: number | null = null, lastTouchX = 0, lastTouchY = 0;
  renderer.domElement.addEventListener('pointerdown', event => {
    if (!isTouch || !mobileActive || event.pointerType !== 'touch') return;
    lookPointer = event.pointerId; lastTouchX = event.clientX; lastTouchY = event.clientY;
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (event.pointerId !== lookPointer) return;
    const dx = event.clientX - lastTouchX, dy = event.clientY - lastTouchY;
    lastTouchX = event.clientX; lastTouchY = event.clientY;
    yaw -= dx * 0.006;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.005, -1.25, 1.25);
  });
  const stopLook = (event: PointerEvent) => { if (event.pointerId === lookPointer) lookPointer = null; };
  renderer.domElement.addEventListener('pointerup', stopLook);
  renderer.domElement.addEventListener('pointercancel', stopLook);
  container.querySelector('#mobile-interact')?.addEventListener('click', inspectNearest);
  document.addEventListener('keydown', event => {
    keys.add(event.code);
    if (event.code === 'KeyE' && !event.repeat && (locked || mobileActive)) inspectNearest();
  });
  document.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function inspectNearest() {
    if (!locked && !mobileActive) return;
    const doorPoint = new THREE.Vector3(0, 2.2, 9);
    const action = getShelterAction(insideShelter, camera.position.distanceTo(doorPoint));
    if (action === 'leave') {
      insideShelter = false;
      camera.position.set(0, 2.2, 10.5);
      yaw = Math.PI; pitch = 0;
      return;
    }
    if (action === 'enter') {
      insideShelter = true;
      camera.position.set(0, 1.65, 7.2);
      yaw = 0; pitch = 0;
      const visits = typeof savedShelter.visits === 'number' && Number.isFinite(savedShelter.visits)
        ? savedShelter.visits : 0;
      savedShelter = { ...savedShelter, visits: visits + 1 };
      try {
        localStorage.setItem('ctu-shelter-v1', JSON.stringify(savedShelter));
      } catch {
        // The shelter remains usable when browser storage is unavailable.
      }
      return;
    }
    const nearest = places.map(place => ({ place, distance: camera.position.distanceTo(place.position) })).sort((a,b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < 24) callbacks.onInspect(nearest.place);
  }

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    markers.forEach((marker, i) => {
      marker.rotation.y += delta * 0.5;
      marker.position.y = 2.5 + Math.sin(clock.elapsedTime * 1.4 + i) * 0.35;
    });
    camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
    if (locked || mobileActive) {
      const speed = keys.has('ShiftLeft') ? 18 : 8;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const direction = new THREE.Vector3();
      if (keys.has('KeyW')) direction.add(forward);
      if (keys.has('KeyS')) direction.sub(forward);
      if (keys.has('KeyD')) direction.add(right);
      if (keys.has('KeyA')) direction.sub(right);
      if (mobileActive) {
        direction.addScaledVector(forward, -moveY);
        direction.addScaledVector(right, moveX);
      }
      if (direction.lengthSq()) camera.position.add(direction.normalize().multiplyScalar(speed * delta));
      if (insideShelter) {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.2, 3.2);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, 1.8, 8.2);
        camera.position.y = 1.65;
      } else {
        camera.position.y = 2.2;
      }
      const nearDoor = getShelterAction(insideShelter, camera.position.distanceTo(new THREE.Vector3(0, 2.2, 9))) === 'enter';
      setShelterLabel(insideShelter ? 'SAFEHOUSE · E TO LEAVE' : nearDoor ? 'ABANDONED APARTMENT · PRESS E TO ENTER' : 'EXPLORE THE ZONE');
      const nearest = places.map(place => ({ place, distance: camera.position.distanceTo(place.position) })).sort((a,b) => a.distance - b.distance)[0];
      if (nearest) callbacks.onSectorChange(nearest.place.name, nearest.place.coords);
    }
    renderer.render(scene, camera);
  }
  animate();
  return () => { observer.disconnect(); renderer.dispose(); };
}
