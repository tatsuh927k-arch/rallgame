const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');

const hud = {
  speed: document.querySelector('#speed'),
  time: document.querySelector('#time'),
  sector: document.querySelector('#sector'),
  stageName: document.querySelector('#stageName'),
};

const keys = new Set();
const stage = {
  name: 'Monte Snow',
  length: 5400,
  sectors: [1800, 3600, 5400],
  surfaces: [
    { from: 0, to: 1700, name: 'snow', grip: 0.034, color: '#dbefff' },
    { from: 1700, to: 3400, name: 'gravel', grip: 0.046, color: '#9b6b41' },
    { from: 3400, to: 5400, name: 'tarmac', grip: 0.064, color: '#2d3640' },
  ],
};

const car = {
  x: canvas.width * 0.5,
  y: canvas.height * 0.74,
  angle: -Math.PI / 2,
  speed: 0,
  distance: 0,
  lateral: 0,
  startedAt: performance.now(),
  bestSplit: 0,
};

function activeSurface() {
  return stage.surfaces.find((surface) => car.distance >= surface.from && car.distance < surface.to) ?? stage.surfaces.at(-1);
}

function resetStage() {
  car.x = canvas.width * 0.5;
  car.y = canvas.height * 0.74;
  car.angle = -Math.PI / 2;
  car.speed = 0;
  car.distance = 0;
  car.lateral = 0;
  car.startedAt = performance.now();
  car.bestSplit = 0;
}

function update(dt) {
  const surface = activeSurface();
  const accelerating = keys.has('ArrowUp') || keys.has('KeyW');
  const braking = keys.has('ArrowDown') || keys.has('KeyS');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const handbrake = keys.has('Space');
  const maxSpeed = surface.name === 'tarmac' ? 228 : surface.name === 'gravel' ? 192 : 165;

  if (accelerating) car.speed += 94 * dt;
  if (braking) car.speed -= 138 * dt;
  car.speed -= car.speed * (handbrake ? 0.95 : 0.24) * dt;
  car.speed = Math.max(-32, Math.min(maxSpeed, car.speed));

  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  const driftFactor = handbrake ? 2.65 : 1;
  car.angle += steer * surface.grip * driftFactor * Math.max(24, Math.abs(car.speed)) * dt;
  car.lateral += Math.sin(car.angle + Math.PI / 2) * car.speed * 0.004;
  car.lateral += steer * car.speed * 0.018 * dt;
  car.lateral *= handbrake ? 0.986 : 0.965;
  car.lateral = Math.max(-180, Math.min(180, car.lateral));

  const roadPenalty = Math.abs(car.lateral) > 132 ? 0.58 : 1;
  car.distance += Math.max(0, car.speed) * dt * 5.2 * roadPenalty;
  if (car.distance >= stage.length) {
    car.distance = stage.length;
    car.speed *= 0.98;
  }
}

function roadCenter(progressY) {
  const distance = car.distance + progressY * 9;
  return canvas.width * 0.5 + Math.sin(distance * 0.006) * 120 + Math.sin(distance * 0.014) * 42;
}

function drawRoad() {
  const surface = activeSurface();
  ctx.fillStyle = surface.color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-car.lateral, 0);
  ctx.beginPath();
  for (let y = -30; y <= canvas.height + 40; y += 18) {
    const width = 290 + Math.sin((car.distance + y) * 0.01) * 34;
    const x = roadCenter(y);
    if (y === -30) ctx.moveTo(x - width, y);
    else ctx.lineTo(x - width, y);
  }
  for (let y = canvas.height + 40; y >= -30; y -= 18) {
    const width = 290 + Math.sin((car.distance + y) * 0.01) * 34;
    const x = roadCenter(y);
    ctx.lineTo(x + width, y);
  }
  ctx.closePath();
  ctx.fillStyle = surface.name === 'snow' ? '#eef8ff' : surface.name === 'gravel' ? '#6d4d32' : '#1f252d';
  ctx.fill();

  ctx.setLineDash([28, 26]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = surface.name === 'snow' ? '#7da4c5' : '#f5f7fb';
  ctx.beginPath();
  for (let y = -30; y <= canvas.height + 40; y += 14) {
    const x = roadCenter(y);
    if (y === -30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  for (let y = -10; y < canvas.height; y += 86) {
    const x = roadCenter(y) + 210;
    ctx.fillStyle = '#ff3535';
    ctx.fillRect(x, y, 12, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 21, 12, 21);
  }
  ctx.restore();
}

function drawCar() {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle + Math.PI / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-28, -18, 56, 42);
  ctx.fillStyle = '#f32626';
  ctx.fillRect(-24, -38, 48, 76);
  ctx.fillStyle = '#f7f7f7';
  ctx.fillRect(-18, -28, 36, 20);
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(-18, 6, 36, 20);
  ctx.fillStyle = '#ffcf33';
  ctx.fillRect(-26, -42, 52, 8);
  ctx.fillStyle = '#111';
  ctx.fillRect(-32, -28, 8, 18);
  ctx.fillRect(24, -28, 8, 18);
  ctx.fillRect(-32, 14, 8, 18);
  ctx.fillRect(24, 14, 8, 18);
  ctx.restore();
}

function drawPacenotes() {
  const notes = ['6 Left opens', 'Jump maybe', '3 Right tightens', 'Crest into 5 Left'];
  const index = Math.floor(car.distance / 420) % notes.length;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(24, 24, 274, 64);
  ctx.fillStyle = '#ffcf33';
  ctx.font = '700 18px system-ui';
  ctx.fillText('CO-DRIVER', 44, 50);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui';
  ctx.fillText(notes[index], 44, 78);
}

function updateHud(now) {
  const sectorIndex = stage.sectors.findIndex((sectorEnd) => car.distance < sectorEnd);
  hud.stageName.textContent = stage.name;
  hud.speed.textContent = `${Math.round(Math.abs(car.speed))} km/h`;
  hud.time.textContent = `${((now - car.startedAt) / 1000).toFixed(1)}s`;
  hud.sector.textContent = `${sectorIndex === -1 ? 3 : sectorIndex + 1} / 3`;
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  drawRoad();
  drawPacenotes();
  drawCar();
  updateHud(now);
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR') resetStage();
  keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

resetStage();
requestAnimationFrame(loop);
