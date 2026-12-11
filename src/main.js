import * as THREE from 'three';

const worldEl = document.querySelector('#world');
const intro = document.querySelector('#intro');
const startButton = document.querySelector('#start-button');
const hud = document.querySelector('#hud');
const crosshair = document.querySelector('#crosshair');
const pausePanel = document.querySelector('#pause');
const resumeButton = document.querySelector('#resume-button');
const exitButton = document.querySelector('#exit-button');
const loading = document.querySelector('#loading');
const coordsEl = document.querySelector('#coords');
const selectedNameEl = document.querySelector('#selected-name');
const toastEl = document.querySelector('#toast');
const mobileControls = document.querySelector('#mobile-controls');
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cc5d8);
scene.fog = new THREE.Fog(0x9cc5d8, 28, 76);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 120);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
worldEl.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x69734c, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 2.2);
sun.position.set(-22, 38, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
scene.add(sun);

const blockMaterials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x79ad50, roughness: 1 }),
  dirt: new THREE.MeshStandardMaterial({ color: 0x93613f, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x92999d, roughness: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: 0xa97945, roughness: 1 }),
  sand: new THREE.MeshStandardMaterial({ color: 0xd8c583, roughness: 1 })
};
const blockNames = { grass: 'Трава', dirt: 'Земля', stone: 'Камень', wood: 'Дерево', sand: 'Песок' };
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
const blocks = new Map();
const meshes = new Map();
const raycaster = new THREE.Raycaster();
raycaster.far = 6;
const center = new THREE.Vector2(0, 0);
const tempMatrix = new THREE.Matrix4();
const tempPosition = new THREE.Vector3();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3(1, 1, 1);

const keyOf = (x, y, z) => `${x},${y},${z}`;
const heightAt = (x, z) => {
  const distance = Math.sqrt(x * x + z * z);
  const island = Math.max(0, 1 - Math.pow(distance / 22, 2));
  return Math.floor(2 + Math.sin(x * 0.32) * 0.8 + Math.cos(z * 0.27) * 0.65 + island * 1.2);
};

function addBlock(x, y, z, type, rebuild = true) {
  const key = keyOf(x, y, z);
  if (blocks.has(key)) return false;
  blocks.set(key, { x, y, z, type });
  if (rebuild) rebuildMeshes();
  return true;
}

function removeBlock(x, y, z) {
  if (y <= 0 || !blocks.delete(keyOf(x, y, z))) return false;
  rebuildMeshes();
  return true;
}

function rebuildMeshes() {
  for (const mesh of meshes.values()) {
    scene.remove(mesh);
    mesh.dispose?.();
  }
  meshes.clear();
  const grouped = new Map(Object.keys(blockMaterials).map(type => [type, []]));
  for (const block of blocks.values()) grouped.get(block.type).push(block);
  for (const [type, list] of grouped) {
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(blockGeometry, blockMaterials[type], list.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.blocks = list;
    list.forEach((block, index) => {
      tempPosition.set(block.x, block.y, block.z);
      tempMatrix.compose(tempPosition, tempQuaternion, tempScale);
      mesh.setMatrixAt(index, tempMatrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    meshes.set(type, mesh);
  }
}

function createWorld() {
  for (let x = -19; x <= 19; x++) {
    for (let z = -19; z <= 19; z++) {
      const h = heightAt(x, z);
      const edge = Math.sqrt(x * x + z * z);
      if (edge > 20.5) continue;
      for (let y = 0; y <= h; y++) {
        let type = y === h ? 'grass' : y >= h - 2 ? 'dirt' : 'stone';
        if (h <= 2 && y === h) type = 'sand';
        addBlock(x, y, z, type, false);
      }
    }
  }

  // A few simple wooden landmarks make the first world feel less empty.
  const trees = [[-7, -5], [8, -8], [5, 7], [-10, 8]];
  for (const [x, z] of trees) {
    const base = heightAt(x, z);
    for (let y = 1; y <= 3; y++) addBlock(x, base + y, z, 'wood', false);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dy = 2; dy <= 3; dy++) {
          if (Math.abs(dx) + Math.abs(dz) < 3) addBlock(x + dx, base + dy, z + dz, 'grass', false);
        }
      }
    }
  }
  rebuildMeshes();

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.MeshStandardMaterial({ color: 0x4d91aa, roughness: 0.35, metalness: 0.05 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.1;
  scene.add(water);
}

createWorld();

const player = { x: 0, y: heightAt(0, 9) + 2.1, z: 9, vy: 0, yaw: 0, pitch: -0.08, grounded: false };
const keys = new Set();
let selectedBlock = 'grass';
let active = false;
let toastTimer = 0;

function updateCamera() {
  camera.position.set(player.x, player.y, player.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.add('hidden'), 1500);
}

function setSelected(type) {
  selectedBlock = type;
  selectedNameEl.textContent = blockNames[type];
  document.querySelectorAll('.slot').forEach(slot => slot.classList.toggle('selected', slot.dataset.block === type));
}

function targetBlock() {
  raycaster.setFromCamera(center, camera);
  const hits = raycaster.intersectObjects([...meshes.values()], false);
  return hits[0] || null;
}

function editBlock(place) {
  const hit = targetBlock();
  if (!hit || hit.instanceId === undefined) return;
  const list = hit.object.userData.blocks;
  const block = list[hit.instanceId];
  if (!block) return;
  if (place) {
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const x = block.x + Math.round(normal.x);
    const y = block.y + Math.round(normal.y);
    const z = block.z + Math.round(normal.z);
    const nearPlayer = Math.abs(x - player.x) < 0.8 && Math.abs(z - player.z) < 0.8 && Math.abs(y - player.y) < 2;
    if (nearPlayer) return showToast('Здесь нельзя поставить блок');
    if (addBlock(x, y, z, selectedBlock)) showToast('Блок установлен');
  } else {
    if (removeBlock(block.x, block.y, block.z)) showToast('Блок сломан');
  }
}

function enterWorld() {
  intro.classList.add('hidden');
  pausePanel.classList.add('hidden');
  hud.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  if (isTouchDevice) mobileControls.classList.remove('hidden');
  active = true;
  renderer.domElement.requestPointerLock?.();
  updateCamera();
}

function leaveWorld() {
  active = false;
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  crosshair.classList.add('hidden');
  mobileControls.classList.add('hidden');
  pausePanel.classList.add('hidden');
  intro.classList.remove('hidden');
}

startButton.addEventListener('click', enterWorld);
resumeButton.addEventListener('click', enterWorld);
exitButton.addEventListener('click', leaveWorld);

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer.domElement) {
    active = true;
    pausePanel.classList.add('hidden');
    hud.classList.remove('hidden');
    crosshair.classList.remove('hidden');
  } else if (active && !isTouchDevice) {
    active = false;
    pausePanel.classList.remove('hidden');
    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
  }
});

document.addEventListener('mousemove', event => {
  if (!active || document.pointerLockElement !== renderer.domElement) return;
  player.yaw -= event.movementX * 0.0022;
  player.pitch -= event.movementY * 0.0022;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.48, 1.48);
});

document.addEventListener('keydown', event => {
  keys.add(event.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.code.startsWith('Digit') && Number(event.code.slice(5)) >= 1 && Number(event.code.slice(5)) <= 5) {
    const types = ['grass', 'dirt', 'stone', 'wood', 'sand'];
    setSelected(types[Number(event.code.slice(5)) - 1]);
  }
  if (event.code === 'Space' && player.grounded && active) {
    player.vy = 7.2;
    player.grounded = false;
  }
  if (event.code === 'Escape' && active && document.pointerLockElement !== renderer.domElement) {
    pausePanel.classList.remove('hidden');
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));

let lastTouch = null;
renderer.domElement.addEventListener('touchstart', event => {
  if (!active || !isTouchDevice || event.target.closest('button')) return;
  const touch = event.changedTouches[0];
  lastTouch = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
renderer.domElement.addEventListener('touchmove', event => {
  if (!active || !isTouchDevice || !lastTouch) return;
  const touch = event.changedTouches[0];
  player.yaw -= (touch.clientX - lastTouch.x) * 0.004;
  player.pitch = THREE.MathUtils.clamp(player.pitch - (touch.clientY - lastTouch.y) * 0.004, -1.48, 1.48);
  lastTouch = { x: touch.clientX, y: touch.clientY };
  event.preventDefault();
}, { passive: false });
renderer.domElement.addEventListener('touchend', () => { lastTouch = null; });

function holdMove(button, code) {
  const down = event => { event.preventDefault(); if (active) keys.add(code); };
  const up = () => keys.delete(code);
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('pointerleave', up);
}
document.querySelectorAll('[data-move]').forEach(button => {
  const code = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD' }[button.dataset.move];
  holdMove(button, code);
});
document.querySelector('#touch-jump').addEventListener('pointerdown', event => {
  event.preventDefault();
  if (active && player.grounded) { player.vy = 7.2; player.grounded = false; }
});
document.querySelector('#touch-break').addEventListener('pointerdown', event => { event.preventDefault(); if (active) editBlock(false); });
document.querySelector('#touch-place').addEventListener('pointerdown', event => { event.preventDefault(); if (active) editBlock(true); });
document.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('mousedown', event => {
  if (!active || document.pointerLockElement !== renderer.domElement) return;
  if (event.button === 0) editBlock(false);
  if (event.button === 2) editBlock(true);
});

document.querySelectorAll('.slot').forEach(slot => {
  slot.addEventListener('click', () => setSelected(slot.dataset.block));
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);
  if (active) {
    const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const speed = keys.has('ShiftLeft') ? 7.2 : 4.8;
    const length = Math.hypot(forward, side) || 1;
    const f = forward / length, s = side / length;
    player.x += (Math.sin(player.yaw) * f + Math.cos(player.yaw) * s) * speed * dt;
    player.z += (-Math.cos(player.yaw) * f + Math.sin(player.yaw) * s) * speed * dt;
    player.x = THREE.MathUtils.clamp(player.x, -21, 21);
    player.z = THREE.MathUtils.clamp(player.z, -21, 21);

    const floor = heightAt(Math.round(player.x), Math.round(player.z)) + 1.72;
    player.vy -= 19 * dt;
    player.y += player.vy * dt;
    if (player.y <= floor) {
      player.y = floor;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }
    updateCamera();
    coordsEl.textContent = `X: ${Math.round(player.x)}   Y: ${Math.round(player.y)}   Z: ${Math.round(player.z)}`;
  }
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('load', () => {
  loading.style.opacity = '0';
  window.setTimeout(() => loading.remove(), 400);
});
