const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const startOverlay = document.getElementById("start-overlay");
const startBtn = document.getElementById("start-btn");
const statusText = document.getElementById("status-text");

const state = {
  started: false,
  width: canvas.width,
  height: canvas.height,
  pulse: 0,
};

function drawGrid() {
  const step = 40;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= state.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, state.height);
    ctx.stroke();
  }

  for (let y = 0; y <= state.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(state.width, y);
    ctx.stroke();
  }
}

function drawVignette() {
  const gradient = ctx.createRadialGradient(
    state.width / 2,
    state.height / 2,
    state.width * 0.12,
    state.width / 2,
    state.height / 2,
    state.width * 0.62
  );
  gradient.addColorStop(0, "rgba(5, 7, 10, 0)");
  gradient.addColorStop(1, "rgba(2, 3, 5, 0.88)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, state.width, state.height);
}

function drawPlaceholderAgent() {
  const cx = state.width / 2;
  const cy = state.height / 2;
  const radius = 14;
  const glowRadius = 26 + Math.sin(state.pulse) * 6;

  // Subtle stealth halo
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowRadius);
  halo.addColorStop(0, "rgba(45, 212, 191, 0.35)");
  halo.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Agent marker
  ctx.fillStyle = "#0f172a";
  ctx.strokeStyle = "#2dd4bf";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (state.started) {
    ctx.fillStyle = "rgba(226, 232, 240, 0.7)";
    ctx.font = "12px Consolas, Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText("CANVAS ACTIVE // GAMEPLAY PLACEHOLDER", cx, cy + 44);
  }
}

function render() {
  state.pulse += 0.04;

  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, state.width, state.height);

  drawGrid();
  drawPlaceholderAgent();
  drawVignette();

  requestAnimationFrame(render);
}

startBtn.addEventListener("click", () => {
  state.started = true;
  startOverlay.classList.add("hidden");
  statusText.textContent = "SECTOR 01 // STEALTH PROTOCOL ENGAGED";
});

render();
