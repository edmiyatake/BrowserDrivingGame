import * as THREE from 'https://unpkg.com/three@0.165.0/build/three.module.js';

const canvas = document.getElementById('canvas');
const wrapper = document.getElementById('wrapper');
const scoreVal = document.getElementById('score-val');
const speedVal = document.getElementById('speed-val');
const boostBar = document.getElementById('boost-bar');
const titleScreen = document.getElementById('title-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreVal = document.getElementById('final-score-val');
const stars = document.querySelectorAll('.star');

const TILE = 40;
const BASE_W = 800;
const BASE_H = 600;
const WORLD_SCALE = 2;
const WORLD_W = BASE_W * WORLD_SCALE;
const WORLD_H = BASE_H * WORLD_SCALE;
const COLS = BASE_W / TILE;
const ROWS = BASE_H / TILE;
const WORLD_COLS = WORLD_W / TILE;
const WORLD_ROWS = WORLD_H / TILE;

const MAP = [
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,3,3,3,0,1,0,0,0,3,0,1,0,0,0,0],
  [1,1,1,2,1,1,1,1,1,2,1,1,1,1,1,2,1,1,1,1],
  [0,0,0,1,0,3,3,3,0,1,0,0,0,3,0,1,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [1,1,1,2,1,1,1,1,1,2,1,1,1,1,1,2,1,1,1,1],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,3,3,3,0,1,0,3,3,0,0,1,0,0,0,0],
  [0,0,0,1,0,3,3,3,0,1,0,3,3,0,0,1,0,0,0,0],
  [1,1,1,2,1,1,1,1,1,2,1,1,1,1,1,2,1,1,1,1],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0],
];

const BUILDING_COLORS = [0x20283d, 0x25253a, 0x2d2338, 0x1f3428, 0x3a2424, 0x22293d, 0x352929];
const TRAFFIC_COLORS = [0xe74c3c, 0x3498db, 0x2ecc71, 0x9b59b6, 0xe67e22, 0x1abc9c, 0xe91e63];

let scene;
let camera;
let renderer;
let playerMesh;
let boostFlame;
let cityGroup;
let coinMeshes = [];
let trafficCars = [];
let coins = [];
let animationId = 0;
let lastTime = 0;
let gameRunning = false;
let score = 0;
let wanted = 0;
let boostFuel = 100;
let boostRecharging = false;

const keys = {};

const player = {
  x: WORLD_W / 2,
  y: WORLD_H / 2,
  angle: 0,
  speed: 0,
  width: 22,
  height: 38,
  accel: 0.18,
  friction: 0.93,
  brakeForce: 0.88,
  turnSpeed: 0.045,
  maxSpeed: 5.5,
  boosting: false,
};

function getWorldTile(row, col) {
  return MAP[row % ROWS][col % COLS];
}

function toWorld(x, y, height = 0) {
  return new THREE.Vector3(x - WORLD_W / 2, height, y - WORLD_H / 2);
}

function tileCenter(row, col, height = 0) {
  return toWorld(col * TILE + TILE / 2, row * TILE + TILE / 2, height);
}

function isRoadTile(row, col) {
  if (col < 0 || col >= WORLD_COLS || row < 0 || row >= WORLD_ROWS) return false;
  const tile = getWorldTile(row, col);
  return tile === 1 || tile === 2;
}

function isOnRoad(x, y) {
  const c = Math.floor(x / TILE);
  const r = Math.floor(y / TILE);
  return isRoadTile(r, c);
}

function rectCollide(ax, ay, aw, bx, by, bw) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx, dy) < (aw / 2 + bw / 2) * 0.75;
}

function makeMaterial(color, roughness = 0.72, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createCar(color, isPlayer = false) {
  const group = new THREE.Group();
  const bodyMat = makeMaterial(color, 0.46, 0.18);
  const cabinMat = makeMaterial(isPlayer ? 0x2a2a2a : 0x24394d, 0.36, 0.08);
  const glassMat = makeMaterial(0x6fd1ff, 0.16, 0.05);
  const tireMat = makeMaterial(0x090909, 0.8, 0.05);

  const body = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 34), bodyMat);
  body.position.y = 6;
  body.castShadow = true;
  group.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 15), cabinMat);
  cabin.position.set(0, 13, -2);
  cabin.castShadow = true;
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(12, 3, 6), glassMat);
  windshield.position.set(0, 17, -9);
  group.add(windshield);

  const wheelGeometry = new THREE.BoxGeometry(5, 5, 9);
  [[-12, 4, -10], [12, 4, -10], [-12, 4, 11], [12, 4, 11]].forEach(([x, y, z]) => {
    const wheel = new THREE.Mesh(wheelGeometry, tireMat);
    wheel.position.set(x, y, z);
    group.add(wheel);
  });

  const headlightMat = makeMaterial(0xfff4ad, 0.24, 0);
  [-6, 6].forEach(x => {
    const light = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1.5), headlightMat);
    light.position.set(x, 8, -17.4);
    group.add(light);
  });

  if (isPlayer) {
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.72 });
    boostFlame = new THREE.Mesh(new THREE.ConeGeometry(6, 24, 12), flameMat);
    boostFlame.rotation.x = Math.PI / 2;
    boostFlame.position.set(0, 4, 28);
    boostFlame.visible = false;
    group.add(boostFlame);
  }

  return group;
}

function buildCity() {
  cityGroup = new THREE.Group();
  scene.add(cityGroup);

  const roadMat = makeMaterial(0x292a2e, 0.88, 0);
  const intersectionMat = makeMaterial(0x222226, 0.9, 0);
  const parkMat = makeMaterial(0x173c24, 0.86, 0);
  const curbMat = makeMaterial(0x4b4d55, 0.74, 0);
  const stripeMat = makeMaterial(0xf5c518, 0.48, 0);
  const sidewalkMat = makeMaterial(0x17191e, 0.86, 0);

  const tilePlane = new THREE.BoxGeometry(TILE, 1, TILE);
  const curbLong = new THREE.BoxGeometry(TILE, 2, 2);
  const curbShort = new THREE.BoxGeometry(2, 2, TILE);
  const laneLong = new THREE.BoxGeometry(2, 1.2, 15);
  const laneWide = new THREE.BoxGeometry(15, 1.2, 2);

  const ground = new THREE.Mesh(new THREE.BoxGeometry(WORLD_W, 2, WORLD_H), sidewalkMat);
  ground.position.y = -1.4;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      const tile = getWorldTile(r, c);
      const center = tileCenter(r, c, 0);

      if (tile === 0) {
        const height = 34 + ((r * 17 + c * 23) % 78);
        const material = makeMaterial(BUILDING_COLORS[(r * 3 + c * 7) % BUILDING_COLORS.length], 0.68, 0.03);
        const building = new THREE.Mesh(new THREE.BoxGeometry(TILE - 5, height, TILE - 5), material);
        building.position.copy(center);
        building.position.y = height / 2;
        building.castShadow = true;
        building.receiveShadow = true;
        cityGroup.add(building);
      } else if (tile === 3) {
        const park = new THREE.Mesh(tilePlane, parkMat);
        park.position.copy(center);
        park.receiveShadow = true;
        cityGroup.add(park);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 11, 7), makeMaterial(0x4a2d19, 0.9, 0));
        trunk.position.copy(center);
        trunk.position.y = 6;
        cityGroup.add(trunk);

        const crown = new THREE.Mesh(new THREE.ConeGeometry(11, 22, 9), makeMaterial(0x136f35, 0.74, 0));
        crown.position.copy(center);
        crown.position.y = 24;
        crown.castShadow = true;
        cityGroup.add(crown);
      } else {
        const road = new THREE.Mesh(tilePlane, tile === 2 ? intersectionMat : roadMat);
        road.position.copy(center);
        road.receiveShadow = true;
        cityGroup.add(road);

        const up = isRoadTile(r - 1, c);
        const down = isRoadTile(r + 1, c);
        const left = isRoadTile(r, c - 1);
        const right = isRoadTile(r, c + 1);

        if (!up) addCurb(curbLong, curbMat, center.x, 1.5, center.z - TILE / 2);
        if (!down) addCurb(curbLong, curbMat, center.x, 1.5, center.z + TILE / 2);
        if (!left) addCurb(curbShort, curbMat, center.x - TILE / 2, 1.5, center.z);
        if (!right) addCurb(curbShort, curbMat, center.x + TILE / 2, 1.5, center.z);

        if (tile === 1 && (up || down)) addCurb(laneLong, stripeMat, center.x, 1.1, center.z);
        if (tile === 1 && (left || right)) addCurb(laneWide, stripeMat, center.x, 1.1, center.z);
      }
    }
  }

  function addCurb(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    cityGroup.add(mesh);
  }
}

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  scene.fog = new THREE.Fog(0x07090d, 520, 1200);

  camera = new THREE.PerspectiveCamera(58, 4 / 3, 1, 2200);
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const hemi = new THREE.HemisphereLight(0x9fb7ff, 0x111018, 1.6);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(260, 430, 180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -550;
  sun.shadow.camera.right = 550;
  sun.shadow.camera.top = 550;
  sun.shadow.camera.bottom = -550;
  scene.add(sun);

  buildCity();
  playerMesh = createCar(0xf5c518, true);
  scene.add(playerMesh);
  resizeRenderer();
}

function resizeRenderer() {
  const rect = wrapper.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(240, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function spawnTraffic() {
  trafficCars.forEach(car => scene.remove(car.mesh));
  trafficCars = [];
  const roadTiles = [];

  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      if (isRoadTile(r, c)) roadTiles.push({ r, c });
    }
  }

  for (let i = 0; i < 18; i++) {
    const tile = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    const mesh = createCar(TRAFFIC_COLORS[i % TRAFFIC_COLORS.length]);
    scene.add(mesh);
    trafficCars.push({
      x: tile.c * TILE + TILE / 2,
      y: tile.r * TILE + TILE / 2,
      angle: Math.random() < 0.5 ? 0 : Math.PI / 2,
      speed: 0.6 + Math.random() * 0.8,
      width: 18,
      mesh,
    });
  }
}

function spawnCoins() {
  coinMeshes.forEach(mesh => scene.remove(mesh));
  coinMeshes = [];
  coins = [];

  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xf5c518,
    emissive: 0x6b4f00,
    roughness: 0.3,
    metalness: 0.35,
  });

  for (let i = 0; i < 25; i++) {
    let placed = false;
    while (!placed) {
      const c = Math.floor(Math.random() * WORLD_COLS);
      const r = Math.floor(Math.random() * WORLD_ROWS);
      if (isRoadTile(r, c)) {
        const coin = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, collected: false };
        const mesh = new THREE.Mesh(new THREE.TorusGeometry(7, 2, 8, 20), coinMat);
        mesh.position.copy(toWorld(coin.x, coin.y, 12));
        mesh.rotation.x = Math.PI / 2;
        mesh.castShadow = true;
        scene.add(mesh);
        coins.push(coin);
        coinMeshes.push(mesh);
        placed = true;
      }
    }
  }
}

function updateInput() {
  if (keys.Space && boostFuel > 0 && !boostRecharging) {
    player.boosting = true;
    boostFuel = Math.max(0, boostFuel - 1.2);
    if (boostFuel === 0) boostRecharging = true;
  } else {
    player.boosting = false;
    if (boostRecharging) {
      boostFuel = Math.min(100, boostFuel + 0.3);
      if (boostFuel >= 100) boostRecharging = false;
    } else {
      boostFuel = Math.min(100, boostFuel + 0.15);
    }
  }

  const boostMult = player.boosting ? 1.9 : 1;
  const effectiveMax = player.maxSpeed * boostMult;

  if (keys.KeyW) {
    player.speed = Math.min(player.speed + player.accel * boostMult, effectiveMax);
  } else if (keys.KeyS) {
    player.speed *= player.brakeForce;
    player.speed = Math.max(player.speed - 0.08, 0);
  } else {
    player.speed *= player.friction;
    if (Math.abs(player.speed) < 0.01) player.speed = 0;
  }

  if (Math.abs(player.speed) > 0.1) {
    const turnAmount = player.turnSpeed * (player.speed / player.maxSpeed);
    if (keys.KeyA) player.angle -= turnAmount;
    if (keys.KeyD) player.angle += turnAmount;
  }
}

function updateGame(delta) {
  updateInput();

  const frameScale = Math.min(delta * 60, 2);
  const nx = player.x + Math.cos(player.angle) * player.speed * frameScale;
  const ny = player.y + Math.sin(player.angle) * player.speed * frameScale;

  if (!isOnRoad(nx, ny)) player.speed *= 0.82;

  player.x = Math.max(TILE / 2, Math.min(WORLD_W - TILE / 2, nx));
  player.y = Math.max(TILE / 2, Math.min(WORLD_H - TILE / 2, ny));

  trafficCars.forEach(car => {
    car.x += Math.cos(car.angle) * car.speed * frameScale;
    car.y += Math.sin(car.angle) * car.speed * frameScale;

    const outOfBounds = car.x < TILE || car.x > WORLD_W - TILE || car.y < TILE || car.y > WORLD_H - TILE;
    if (!isOnRoad(car.x, car.y) || outOfBounds) {
      car.angle = (car.angle + Math.PI + (Math.random() - 0.5) * 0.8) % (Math.PI * 2);
    }

    if (rectCollide(player.x, player.y, player.width, car.x, car.y, car.width)) {
      player.speed *= -0.3;
      wanted = Math.min(5, wanted + 1);
      score = Math.max(0, score - 20);
      if (wanted >= 5) endGame();
    }
  });

  coins.forEach((coin, index) => {
    if (coin.collected) return;
    if (Math.hypot(player.x - coin.x, player.y - coin.y) < 18) {
      coin.collected = true;
      coinMeshes[index].visible = false;
      score += 10;
    }
  });

  if (coins.length && coins.every(coin => coin.collected)) spawnCoins();
  score += frameScale;
}

function updateMeshes(time) {
  const playerPos = toWorld(player.x, player.y, 0);
  playerMesh.position.copy(playerPos);
  playerMesh.rotation.y = -player.angle - Math.PI / 2;
  boostFlame.visible = player.boosting;
  if (boostFlame.visible) {
    boostFlame.scale.setScalar(0.85 + Math.sin(time * 18) * 0.18);
  }

  trafficCars.forEach(car => {
    car.mesh.position.copy(toWorld(car.x, car.y, 0));
    car.mesh.rotation.y = -car.angle - Math.PI / 2;
  });

  coinMeshes.forEach((mesh, index) => {
    if (!mesh.visible) return;
    mesh.rotation.z += 0.04;
    mesh.position.y = 13 + Math.sin(time * 3 + index) * 2;
  });

  const cameraDistance = 170;
  const cameraHeight = 125;
  const lookAhead = 58;
  const behind = toWorld(
    player.x - Math.cos(player.angle) * cameraDistance,
    player.y - Math.sin(player.angle) * cameraDistance,
    cameraHeight
  );
  const lookAt = toWorld(
    player.x + Math.cos(player.angle) * lookAhead,
    player.y + Math.sin(player.angle) * lookAhead,
    20
  );

  camera.position.lerp(behind, 0.12);
  camera.lookAt(lookAt);
}

function updateHud() {
  speedVal.textContent = Math.round(Math.abs(player.speed) * 18);
  boostBar.style.width = `${boostFuel}%`;
  scoreVal.textContent = Math.floor(score / 2);
  stars.forEach((star, index) => star.classList.toggle('lit', index < wanted));
}

function loop(now = 0) {
  if (!gameRunning) return;
  const delta = lastTime ? (now - lastTime) / 1000 : 1 / 60;
  lastTime = now;

  updateGame(delta);
  updateMeshes(now / 1000);
  updateHud();
  renderer.render(scene, camera);
  animationId = requestAnimationFrame(loop);
}

function startGame() {
  titleScreen.style.display = 'none';
  gameOverScreen.style.display = 'none';

  cancelAnimationFrame(animationId);
  player.x = WORLD_W / 2;
  player.y = WORLD_H / 2;
  player.angle = 0;
  player.speed = 0;
  score = 0;
  wanted = 0;
  boostFuel = 100;
  boostRecharging = false;

  spawnTraffic();
  spawnCoins();
  updateHud();
  lastTime = 0;
  gameRunning = true;
  animationId = requestAnimationFrame(loop);
}

function endGame() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  finalScoreVal.textContent = Math.floor(score / 2);
  gameOverScreen.style.display = 'flex';
}

document.addEventListener('keydown', event => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(event.code)) {
    keys[event.code] = true;
    event.preventDefault();
  }
});

document.addEventListener('keyup', event => {
  keys[event.code] = false;
});

window.addEventListener('resize', resizeRenderer);
window.startGame = startGame;

initScene();
updateMeshes(0);
renderer.render(scene, camera);
