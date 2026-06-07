// ============================================================
//  City Racer - game.js
//  Controls: W=accelerate, S=brake, A/D=steer, SPACE=boost
// ============================================================

// ---- Canvas setup ----
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

// ---- Game state ----
let gameRunning = false;
let score = 0;
let wanted = 0;
let boostFuel = 100;
let boostRecharging = false;

// ============================================================
//  CITY MAP
//  Tile types: 0=building, 1=road, 2=intersection, 3=park
// ============================================================

const TILE = 40;
const COLS = W / TILE;  // 20
const ROWS = H / TILE;  // 15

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

// Building colors
const BLDG_COLORS = ['#1a2035','#1e1e2e','#231a2e','#1a2820','#2e1a1a','#1a1e2e','#2a2020'];
const BLDG_ACCENT = ['#2a3555','#2e2e4e','#33284e','#2a3830','#4e2a2a','#2a2e4e','#403030'];

// Pre-generate building style per tile (randomized once at load)
const bldgStyle = [];
for (let r = 0; r < ROWS; r++) {
  bldgStyle.push([]);
  for (let c = 0; c < COLS; c++) {
    const ci = (r * 3 + c * 7) % BLDG_COLORS.length;
    const windows = Math.floor(Math.random() * 3) + 1;
    bldgStyle[r].push({ base: BLDG_COLORS[ci], accent: BLDG_ACCENT[ci], windows });
  }
}

// ============================================================
//  WORLD (2x canvas size, tiled from MAP)
// ============================================================

const WORLD_SCALE = 2;
const WORLD_W = W * WORLD_SCALE;
const WORLD_H = H * WORLD_SCALE;
const WORLD_COLS = WORLD_W / TILE;
const WORLD_ROWS = WORLD_H / TILE;

function getWorldTile(row, col) {
  return MAP[row % ROWS][col % COLS];
}

// Camera offset (top-left corner of the viewport in world coords)
let camX = 0;
let camY = 0;

// ============================================================
//  PLAYER
// ============================================================

const player = {
  x: WORLD_W / 2,
  y: WORLD_H / 2,
  angle: 0,        // radians; 0 = facing right
  speed: 0,
  width: 22,
  height: 38,
  color: '#f5c518',
  accel: 0.18,
  friction: 0.93,
  brakeForce: 0.88,
  turnSpeed: 0.045,
  maxSpeed: 5.5,
  boosting: false,
};

// ============================================================
//  TRAFFIC
// ============================================================

let trafficCars = [];

function spawnTraffic() {
  trafficCars = [];
  const roadTiles = [];

  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      const t = getWorldTile(r, c);
      if (t === 1 || t === 2) roadTiles.push({ r, c });
    }
  }

  const TRAFFIC_COLORS = ['#e74c3c','#3498db','#2ecc71','#9b59b6','#e67e22','#1abc9c','#e91e63'];

  for (let i = 0; i < 18; i++) {
    const tile = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    const dir = Math.random() < 0.5 ? 0 : Math.PI / 2;
    trafficCars.push({
      x: tile.c * TILE + TILE / 2,
      y: tile.r * TILE + TILE / 2,
      angle: dir,
      speed: 0.6 + Math.random() * 0.8,
      width: 18,
      height: 30,
      color: TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
    });
  }
}

// ============================================================
//  COINS (collectibles)
// ============================================================

let coins = [];

function spawnCoins() {
  coins = [];
  for (let i = 0; i < 25; i++) {
    let placed = false;
    while (!placed) {
      const c = Math.floor(Math.random() * WORLD_COLS);
      const r = Math.floor(Math.random() * WORLD_ROWS);
      if (getWorldTile(r, c) === 1 || getWorldTile(r, c) === 2) {
        coins.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, collected: false });
        placed = true;
      }
    }
  }
}

// ============================================================
//  INPUT
// ============================================================

const keys = {};
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  e.preventDefault();
});
document.addEventListener('keyup', e => {
  keys[e.code] = false;
});

// ============================================================
//  HELPERS
// ============================================================

function rectCollide(ax, ay, aw, ah, aa, bx, by, bw, bh, ba) {
  const dx = ax - bx;
  const dy = ay - by;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < (aw / 2 + bw / 2) * 0.75;
}

function isOnRoad(x, y) {
  const c = Math.floor(x / TILE);
  const r = Math.floor(y / TILE);
  if (c < 0 || c >= WORLD_COLS || r < 0 || r >= WORLD_ROWS) return false;
  const t = getWorldTile(r, c);
  return t === 1 || t === 2;
}

function shadeColor(hex, amt) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ============================================================
//  UPDATE
// ============================================================

function update() {
  if (!gameRunning) return;

  // --- Boost ---
  if (keys['Space'] && boostFuel > 0 && !boostRecharging) {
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

  // --- Acceleration / Braking ---
  if (keys['KeyW']) {
    player.speed = Math.min(player.speed + player.accel * boostMult, effectiveMax);
  } else if (keys['KeyS']) {
    player.speed *= player.brakeForce;
    player.speed = Math.max(player.speed - 0.08, 0);
  } else {
    player.speed *= player.friction;
    if (Math.abs(player.speed) < 0.01) player.speed = 0;
  }

  // --- Steering (speed-proportional) ---
  if (Math.abs(player.speed) > 0.1) {
    const turnAmt = player.turnSpeed * (player.speed / player.maxSpeed);
    if (keys['KeyA']) player.angle -= turnAmt;
    if (keys['KeyD']) player.angle += turnAmt;
  }

  // --- Movement ---
  const nx = player.x + Math.cos(player.angle) * player.speed;
  const ny = player.y + Math.sin(player.angle) * player.speed;

  if (!isOnRoad(nx, ny)) {
    player.speed *= 0.82; // slow down off-road
  }

  player.x = Math.max(TILE / 2, Math.min(WORLD_W - TILE / 2, nx));
  player.y = Math.max(TILE / 2, Math.min(WORLD_H - TILE / 2, ny));

  // --- Traffic ---
  trafficCars.forEach(car => {
    car.x += Math.cos(car.angle) * car.speed;
    car.y += Math.sin(car.angle) * car.speed;

    const offRoad = !isOnRoad(car.x, car.y);
    const outOfBounds = car.x < TILE || car.x > WORLD_W - TILE || car.y < TILE || car.y > WORLD_H - TILE;
    if (offRoad || outOfBounds) {
      car.angle = (car.angle + Math.PI + (Math.random() - 0.5) * 0.8) % (Math.PI * 2);
    }

    if (rectCollide(player.x, player.y, player.width, player.height, player.angle,
                    car.x, car.y, car.width, car.height, car.angle)) {
      player.speed *= -0.3;
      wanted = Math.min(5, wanted + 1);
      score = Math.max(0, score - 20);
    }
  });

  // --- Coins ---
  coins.forEach(coin => {
    if (!coin.collected) {
      const dx = player.x - coin.x;
      const dy = player.y - coin.y;
      if (Math.sqrt(dx * dx + dy * dy) < 18) {
        coin.collected = true;
        score += 10;
      }
    }
  });

  if (coins.every(c => c.collected)) spawnCoins();

  score++;

  // --- Camera ---
  camX = Math.max(0, Math.min(WORLD_W - W, player.x - W / 2));
  camY = Math.max(0, Math.min(WORLD_H - H, player.y - H / 2));

  // --- HUD ---
  document.getElementById('speed-val').textContent = Math.round(Math.abs(player.speed) * 18);
  document.getElementById('boost-bar').style.width = boostFuel + '%';
  document.getElementById('score-val').textContent = Math.floor(score / 2);

  document.querySelectorAll('.star').forEach((s, i) => {
    s.classList.toggle('lit', i < wanted);
  });
}

// ============================================================
//  DRAW
// ============================================================

function drawTile(r, c, screenX, screenY) {
  const t = getWorldTile(r, c);
  const x = screenX;
  const y = screenY;
  const s = bldgStyle[r % ROWS][c % COLS];

  if (t === 0) {
    // Building
    ctx.fillStyle = s.base;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = s.accent;
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

    const wRows = s.windows + 1;
    const wCols = s.windows + 1;
    const wx = (TILE - 4) / (wCols + 1);
    const wy = (TILE - 4) / (wRows + 1);
    for (let wr = 1; wr <= wRows; wr++) {
      for (let wc = 1; wc <= wCols; wc++) {
        const lit = (r * wc + c * wr + wc) % 4 !== 0;
        ctx.fillStyle = lit ? 'rgba(255,240,160,0.35)' : 'rgba(30,40,80,0.5)';
        ctx.fillRect(x + 2 + wc * wx, y + 2 + wr * wy, wx * 0.6, wy * 0.5);
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x, y + TILE - 4, TILE, 4);
    ctx.fillRect(x + TILE - 4, y, 4, TILE);

  } else if (t === 1) {
    // Road
    ctx.fillStyle = '#2a2a2e';
    ctx.fillRect(x, y, TILE, TILE);

    const up    = r > 0 ? (getWorldTile(r - 1, c) === 1 || getWorldTile(r - 1, c) === 2) : false;
    const down  = r < WORLD_ROWS - 1 ? (getWorldTile(r + 1, c) === 1 || getWorldTile(r + 1, c) === 2) : false;
    const left  = c > 0 ? (getWorldTile(r, c - 1) === 1 || getWorldTile(r, c - 1) === 2) : false;
    const right = c < WORLD_COLS - 1 ? (getWorldTile(r, c + 1) === 1 || getWorldTile(r, c + 1) === 2) : false;

    ctx.strokeStyle = '#f5c51840';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    if (up || down) {
      ctx.beginPath();
      ctx.moveTo(x + TILE / 2, y);
      ctx.lineTo(x + TILE / 2, y + TILE);
      ctx.stroke();
    }
    if (left || right) {
      ctx.beginPath();
      ctx.moveTo(x, y + TILE / 2);
      ctx.lineTo(x + TILE, y + TILE / 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = '#3a3a40';
    if (!up)    ctx.fillRect(x, y, TILE, 2);
    if (!down)  ctx.fillRect(x, y + TILE - 2, TILE, 2);
    if (!left)  ctx.fillRect(x, y, 2, TILE);
    if (!right) ctx.fillRect(x + TILE - 2, y, 2, TILE);

  } else if (t === 2) {
    // Intersection
    ctx.fillStyle = '#222226';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#3a3a3e';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + 4 + i * 9, y, 5, TILE);
      ctx.fillRect(x, y + 4 + i * 9, TILE, 5);
    }

  } else if (t === 3) {
    // Park
    ctx.fillStyle = '#1a3020';
    ctx.fillRect(x, y, TILE, TILE);
    const tx = x + (c * 7 % 22) + 5;
    const ty = y + (r * 11 % 22) + 5;
    ctx.fillStyle = '#0d5c2a';
    ctx.beginPath();
    ctx.arc(tx, ty, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a4020';
    ctx.beginPath();
    ctx.arc(tx + 1, ty + 1, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCar(car, isPlayer) {
  ctx.save();
  ctx.translate(car.x - camX, car.y - camY);
  ctx.rotate(car.angle + Math.PI / 2);

  const w = car.width;
  const h = car.height;

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);

  ctx.fillStyle = car.color;
  ctx.fillRect(-w / 2, -h / 2, w, h);

  ctx.fillStyle = isPlayer ? '#b89010' : shadeColor(car.color, -30);
  ctx.fillRect(-w / 2 + 3, -h / 2 + 6, w - 6, h - 14);

  ctx.fillStyle = 'rgba(150,230,255,0.5)';
  ctx.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 8);

  ctx.fillStyle = 'rgba(100,180,220,0.4)';
  ctx.fillRect(-w / 2 + 4, h / 2 - 12, w - 8, 7);

  ctx.fillStyle = isPlayer ? '#fffde0' : '#ffee88';
  ctx.fillRect(-w / 2 + 2, -h / 2, 5, 4);
  ctx.fillRect(w / 2 - 7, -h / 2, 5, 4);

  ctx.fillStyle = '#ff2200';
  ctx.fillRect(-w / 2 + 2, h / 2 - 4, 5, 4);
  ctx.fillRect(w / 2 - 7, h / 2 - 4, 5, 4);

  if (isPlayer && player.boosting) {
    ctx.fillStyle = 'rgba(255,120,20,0.85)';
    ctx.fillRect(-w / 2 + 4, h / 2, w - 8, 10);
    ctx.fillStyle = 'rgba(255,200,50,0.5)';
    ctx.fillRect(-w / 2 + 7, h / 2 + 4, w - 14, 8);
  }

  ctx.restore();
}

function drawCoin(coin) {
  if (coin.collected) return;
  const sx = coin.x - camX;
  const sy = coin.y - camY;
  if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) return;

  const bob = Math.sin(Date.now() / 600 + coin.x) * 2;
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.fillStyle = '#f5c518';
  ctx.shadowColor = '#f5c518';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8a0';
  ctx.beginPath();
  ctx.arc(-2, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawMinimap() {
  const mw = 120, mh = 90;
  const mx = W - mw - 10;
  const my = 60;

  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(mx - 1, my - 1, mw + 2, mh + 2);
  ctx.strokeStyle = '#f5c51888';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx - 1, my - 1, mw + 2, mh + 2);

  const scaleX = mw / WORLD_W;
  const scaleY = mh / WORLD_H;

  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      const t = getWorldTile(r, c);
      if (t === 1 || t === 2) {
        ctx.fillStyle = '#555';
        ctx.fillRect(mx + c * TILE * scaleX, my + r * TILE * scaleY, TILE * scaleX + 0.5, TILE * scaleY + 0.5);
      }
    }
  }

  coins.forEach(coin => {
    if (!coin.collected) {
      ctx.fillStyle = '#f5c518';
      ctx.fillRect(mx + coin.x * scaleX - 1, my + coin.y * scaleY - 1, 2, 2);
    }
  });

  ctx.fillStyle = '#f5c518';
  ctx.beginPath();
  ctx.arc(mx + player.x * scaleX, my + player.y * scaleY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(mx + camX * scaleX, my + camY * scaleY, W * scaleX, H * scaleY);
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  const startC = Math.floor(camX / TILE);
  const startR = Math.floor(camY / TILE);
  const endC = Math.min(WORLD_COLS, startC + Math.ceil(W / TILE) + 1);
  const endR = Math.min(WORLD_ROWS, startR + Math.ceil(H / TILE) + 1);

  for (let r = Math.max(0, startR); r < endR; r++) {
    for (let c = Math.max(0, startC); c < endC; c++) {
      drawTile(r, c, c * TILE - camX, r * TILE - camY);
    }
  }

  coins.forEach(drawCoin);
  trafficCars.forEach(car => drawCar(car, false));
  drawCar(player, true);

  if (player.boosting) {
    ctx.save();
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 8; i++) {
      const lx = (player.x - camX) + (Math.random() - 0.5) * 80;
      const ly = (player.y - camY) + (Math.random() - 0.5) * 80;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(player.angle) * 30, ly + Math.sin(player.angle) * 30);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMinimap();
}

// ============================================================
//  GAME LOOP
// ============================================================

function loop() {
  if (!gameRunning) return;
  update();
  draw();
  requestAnimationFrame(loop);
}

// ============================================================
//  START / RESET
// ============================================================

function startGame() {
  document.getElementById('title-screen').style.display = 'none';
  document.getElementById('game-over-screen').style.display = 'none';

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

  gameRunning = true;
  requestAnimationFrame(loop);
}