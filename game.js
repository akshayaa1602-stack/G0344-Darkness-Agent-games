const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("main-menu");
const gameHud = document.getElementById("game-hud");
const startBtn = document.getElementById("start-btn");
const menuBtn = document.getElementById("menu-btn");

const state = {
  mode: "menu", // "menu" | "playing"
  width: 0,
  height: 0,
  time: 0,
  particles: [],
};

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
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (state.particles.length === 0) {
    createParticles(48);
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

function drawActivePlaceholder() {
  const cx = state.width / 2;
  const cy = state.height / 2;
  const pulse = 28 + Math.sin(state.time * 3) * 6;

  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, pulse);
  halo.addColorStop(0, "rgba(45, 212, 191, 0.4)");
  halo.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0b1220";
  ctx.strokeStyle = "#2dd4bf";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  ctx.font = "12px Consolas, Courier New, monospace";
  ctx.textAlign = "center";
  ctx.fillText("MISSION ACTIVE // GAMEPLAY PLACEHOLDER", cx, cy + 44);
}

function setMode(nextMode) {
  state.mode = nextMode;
  const isPlaying = nextMode === "playing";
  mainMenu.classList.toggle("hidden", isPlaying);
  gameHud.classList.toggle("hidden", !isPlaying);
  gameHud.setAttribute("aria-hidden", String(!isPlaying));
}

function render() {
  state.time += 0.016;

  drawBackground();
  drawTacticalGrid();
  drawSweepingSpotlights();
  drawParticles();

  if (state.mode === "playing") {
    drawActivePlaceholder();
  }

  requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.mode === "playing") {
    setMode("menu");
  }
});

startBtn.addEventListener("click", () => setMode("playing"));
menuBtn.addEventListener("click", () => setMode("menu"));

resizeCanvas();
render();
