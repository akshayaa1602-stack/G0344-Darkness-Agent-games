const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("main-menu");
const gameHud = document.getElementById("game-hud");
const startBtn = document.getElementById("start-btn");
const menuBtn = document.getElementById("menu-btn");
const hudVisibility = document.getElementById("hud-visibility");

const state = {
  mode: "menu", // "menu" | "playing"
  width: 0,
  height: 0,
  time: 0,
  lastFrame: 0,
  particles: [],
};

const arenaPadding = 24;
const hudTopClearance = 78;

const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  radius: 16,
  angle: -Math.PI / 2,
  speed: 270,
  crouchSpeed: 135,
  accel: 18,
  friction: 12,
  crouching: false,
  walkPhase: 0,
};

const keys = new Set();

function getBounds() {
  return {
    left: arenaPadding,
    right: state.width - arenaPadding,
    top: hudTopClearance,
    bottom: state.height - arenaPadding,
  };
}

function resetPlayerPosition() {
  const bounds = getBounds();
  player.x = (bounds.left + bounds.right) / 2;
  player.y = (bounds.top + bounds.bottom) / 2;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.crouching = false;
}

function clampPlayerToBounds() {
  const bounds = getBounds();
  const r = player.radius;

  if (player.x < bounds.left + r) {
    player.x = bounds.left + r;
    if (player.vx < 0) player.vx = 0;
  } else if (player.x > bounds.right - r) {
    player.x = bounds.right - r;
    if (player.vx > 0) player.vx = 0;
  }

  if (player.y < bounds.top + r) {
    player.y = bounds.top + r;
    if (player.vy < 0) player.vy = 0;
  } else if (player.y > bounds.bottom - r) {
    player.y = bounds.bottom - r;
    if (player.vy > 0) player.vy = 0;
  }
}

function createParticles(count) {
  state.particles = Array.from({ length: count }, () => ({
    x: Math.random() * state.width,
    y: Math.random() * state.height,
    vx: (Math.random() - 0.5) * 0.25,
    vy: -0.15 - Math.random() * 0.3,
    size: 1 + Math.random() * 1.8,
    alpha: 0.15 + Math.random() * 0.45,
  }));
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const firstInit = state.width === 0 && state.height === 0;
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (state.particles.length === 0) {
    createParticles(48);
  }

  if (firstInit) {
    resetPlayerPosition();
  } else {
    clampPlayerToBounds();
  }
}

function drawBackground() {
  const { width, height } = state;
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.4,
    width * 0.05,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, "#0c1626");
  bg.addColorStop(0.55, "#060b12");
  bg.addColorStop(1, "#020407");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
}

function drawTacticalGrid() {
  const { width, height, time } = state;
  const step = 48;
  const offsetY = (time * 10) % step;

  ctx.strokeStyle = "rgba(56, 189, 248, 0.055)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = -step + offsetY; y <= height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function drawSweepingSpotlights() {
  const { width, height, time } = state;

  const cones = [
    {
      ox: width * 0.14,
      oy: height * 0.08,
      angle: Math.PI * 0.32 + Math.sin(time * 0.45) * 0.22,
      spread: 0.24,
      len: Math.max(width, height) * 0.9,
      color: "rgba(56, 189, 248, 0.07)",
    },
    {
      ox: width * 0.86,
      oy: height * 0.08,
      angle: Math.PI * 0.68 + Math.cos(time * 0.38) * 0.22,
      spread: 0.22,
      len: Math.max(width, height) * 0.9,
      color: "rgba(45, 212, 191, 0.06)",
    },
  ];

  for (const cone of cones) {
    const endX = cone.ox + Math.cos(cone.angle) * cone.len;
    const endY = cone.oy + Math.sin(cone.angle) * cone.len;

    const grad = ctx.createLinearGradient(cone.ox, cone.oy, endX, endY);
    grad.addColorStop(0, cone.color);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cone.ox, cone.oy);
    ctx.lineTo(
      cone.ox + Math.cos(cone.angle - cone.spread) * cone.len,
      cone.oy + Math.sin(cone.angle - cone.spread) * cone.len
    );
    ctx.lineTo(
      cone.ox + Math.cos(cone.angle + cone.spread) * cone.len,
      cone.oy + Math.sin(cone.angle + cone.spread) * cone.len
    );
    ctx.closePath();
    ctx.fill();
  }
}

function drawParticles() {
  const { width, height } = state;

  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;

    if (p.y < -4) {
      p.y = height + 4;
      p.x = Math.random() * width;
    }
    if (p.x < -4) p.x = width + 4;
    if (p.x > width + 4) p.x = -4;

    ctx.fillStyle = `rgba(125, 211, 252, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function updatePlayer(dt) {
  let inputX = 0;
  let inputY = 0;

  if (keys.has("KeyW") || keys.has("ArrowUp")) inputY -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) inputY += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) inputX -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) inputX += 1;

  // Normalize diagonal input so diagonal movement isn't faster
  if (inputX !== 0 && inputY !== 0) {
    const inv = 1 / Math.SQRT2;
    inputX *= inv;
    inputY *= inv;
  }

  player.crouching = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const maxSpeed = player.crouching ? player.crouchSpeed : player.speed;
  const targetVx = inputX * maxSpeed;
  const targetVy = inputY * maxSpeed;

  const rate = inputX !== 0 || inputY !== 0 ? player.accel : player.friction;
  const blend = 1 - Math.exp(-rate * dt);

  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;

  // Snap tiny residual drift to zero
  if (Math.hypot(player.vx, player.vy) < 1 && inputX === 0 && inputY === 0) {
    player.vx = 0;
    player.vy = 0;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  clampPlayerToBounds();

  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 8) {
    const targetAngle = Math.atan2(player.vy, player.vx);
    let diff = targetAngle - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.angle += diff * Math.min(1, dt * 14);
    player.walkPhase += dt * (player.crouching ? 6 : 11);
  }

  if (hudVisibility) {
    if (player.crouching) {
      hudVisibility.textContent = "STEALTH";
    } else if (speed > 12) {
      hudVisibility.textContent = "MOVING";
    } else {
      hudVisibility.textContent = "HIDDEN";
    }
  }
}

function drawArenaBounds() {
  const b = getBounds();
  ctx.save();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);

  // Corner tactical brackets
  const c = 18;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(b.left, b.top + c);
  ctx.lineTo(b.left, b.top);
  ctx.lineTo(b.left + c, b.top);
  // Top-right
  ctx.moveTo(b.right - c, b.top);
  ctx.lineTo(b.right, b.top);
  ctx.lineTo(b.right, b.top + c);
  // Bottom-left
  ctx.moveTo(b.left, b.bottom - c);
  ctx.lineTo(b.left, b.bottom);
  ctx.lineTo(b.left + c, b.bottom);
  // Bottom-right
  ctx.moveTo(b.right - c, b.bottom);
  ctx.lineTo(b.right, b.bottom);
  ctx.lineTo(b.right, b.bottom - c);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer() {
  const { x, y, radius, angle, crouching, walkPhase } = player;
  const speed = Math.hypot(player.vx, player.vy);
  const bob = speed > 8 ? Math.sin(walkPhase) * 1.4 : 0;

  ctx.save();
  ctx.translate(x, y);

  // Subtle stealth aura around the agent
  const auraRadius = crouching ? radius * 1.9 : radius * 2.3;
  const aura = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, auraRadius);
  aura.addColorStop(0, crouching ? "rgba(45, 212, 191, 0.30)" : "rgba(56, 189, 248, 0.22)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Collision boundary ring (subtle tactical outline)
  ctx.strokeStyle = crouching ? "rgba(45, 212, 191, 0.35)" : "rgba(56, 189, 248, 0.22)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rotate sprite to face movement direction
  ctx.rotate(angle);

  // Subtle directional flashlight/vision tint
  const vision = ctx.createRadialGradient(8, 0, 4, 34, 0, 68);
  vision.addColorStop(0, "rgba(56, 189, 248, 0.14)");
  vision.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = vision;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.arc(4, 0, 68, -0.45, 0.45);
  ctx.closePath();
  ctx.fill();

  // Tactical shoulders / trenchcoat silhouette
  ctx.fillStyle = "#111b2b";
  ctx.strokeStyle = crouching ? "#2dd4bf" : "#38bdf8";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-2, bob * 0.5, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Collar / scarf highlight
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(2, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Head / hood
  ctx.fillStyle = "#0b1220";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(3, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Futuristic glowing visor goggles
  ctx.fillStyle = "#2dd4bf";
  ctx.shadowColor = "#2dd4bf";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.roundRect(7, -4.5, 3.2, 9, 1.5);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

function setMode(nextMode) {
  state.mode = nextMode;
  const isPlaying = nextMode === "playing";
  mainMenu.classList.toggle("hidden", isPlaying);
  gameHud.classList.toggle("hidden", !isPlaying);
  gameHud.setAttribute("aria-hidden", String(!isPlaying));
  if (isPlaying) {
    resetPlayerPosition();
  }
}

function render(timestamp = 0) {
  if (!state.lastFrame) state.lastFrame = timestamp;
  const dt = Math.min((timestamp - state.lastFrame) / 1000, 0.05);
  state.lastFrame = timestamp;
  state.time += dt;

  drawBackground();
  drawTacticalGrid();
  drawSweepingSpotlights();
  drawParticles();

  if (state.mode === "playing") {
    updatePlayer(dt);
    drawArenaBounds();
    drawPlayer();
  }

  requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)
  ) {
    event.preventDefault();
  }

  keys.add(event.code);

  if (event.key === "Escape" && state.mode === "playing") {
    setMode("menu");
  }
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});
window.addEventListener("blur", () => {
  keys.clear();
});

startBtn.addEventListener("click", () => setMode("playing"));
menuBtn.addEventListener("click", () => setMode("menu"));

resizeCanvas();
requestAnimationFrame(render);
