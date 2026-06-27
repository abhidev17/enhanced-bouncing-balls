/* ═══════════════════════════════════════════════════════════════════
   BOUNCING BALLS — script.js
   Enhanced MDN-style simulation using OOP (Classes + Inheritance)
   ═══════════════════════════════════════════════════════════════════
   Concepts used:
     • Classes, Inheritance, Constructors, Methods
     • Arrays, Loops, Closures
     • Canvas API, requestAnimationFrame
     • Event Listeners, DOM Manipulation
     • Web Audio API (sound effects)
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────
   0. GRAB DOM REFERENCES
   ───────────────────────────────────────────── */
const canvas      = document.getElementById('canvas');
const ctx         = canvas.getContext('2d');

// HUD elements
const elRemaining = document.getElementById('stat-remaining');
const elRemoved   = document.getElementById('stat-removed');
const elFps       = document.getElementById('stat-fps');
const elTimer     = document.getElementById('stat-timer');

// Buttons
const btnToggle   = document.getElementById('btn-toggle');
const btnRestart  = document.getElementById('btn-restart');
const btnInfo     = document.getElementById('btn-info');
const btnCloseInfo= document.getElementById('btn-close-info');

// Sliders
const sliderSpeed = document.getElementById('slider-speed');
const speedVal    = document.getElementById('speed-val');
const sliderCount = document.getElementById('slider-count');
const countVal    = document.getElementById('count-val');

// Toggles
const toggleGravity = document.getElementById('toggle-gravity');
const toggleTheme   = document.getElementById('toggle-theme');
const toggleSound   = document.getElementById('toggle-sound');

// Info overlay
const infoOverlay   = document.getElementById('info-overlay');
const infoSettings  = document.getElementById('info-settings');


/* ─────────────────────────────────────────────
   1. SIMULATION STATE
   ───────────────────────────────────────────── */
let balls      = [];         // array of Ball instances
let particles  = [];         // array of Particle instances for explosions
let evilCircle = null;       // single EvilCircle instance

let running    = false;      // is the simulation running?
let started    = false;      // has Start been pressed at least once?
let animId     = null;       // requestAnimationFrame handle

// Stats
let removedCount = 0;
let startTime    = 0;
let elapsed      = 0;
let lastFpsTime  = 0;
let frameCount   = 0;
let currentFps   = 0;

// Settings (read from sliders/toggles)
const settings = {
  get speed()      { return parseFloat(sliderSpeed.value); },
  get ballCount()  { return parseInt(sliderCount.value);   },
  get gravity()    { return toggleGravity.checked;          },
  get soundOn()    { return toggleSound.checked;            },
};

// Keys currently held down (for EvilCircle movement)
const keys = {};


/* ─────────────────────────────────────────────
   2. WEB AUDIO — Sound Effects
   ───────────────────────────────────────────── */
// We create sounds programmatically so no external files are needed.
let audioCtx = null;  // AudioContext created lazily on first use

/** Lazily create/resume the AudioContext (browsers require user gesture) */
function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

/**
 * Play a short synthesised tone.
 * @param {number} freq   - frequency in Hz
 * @param {string} type   - oscillator wave type ('sine', 'square', etc.)
 * @param {number} duration - length in seconds
 * @param {number} vol    - volume 0–1
 */
function playTone(freq, type = 'sine', duration = 0.08, vol = 0.12) {
  if (!settings.soundOn) return;
  try {
    const ac  = getAudio();
    const osc = ac.createOscillator();
    const gain= ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + duration);
  } catch (_) { /* audio can fail silently */ }
}

// Convenience wrappers
const sfx = {
  collision: () => playTone(300, 'sine',   0.06, 0.08),
  removed:   () => playTone(120, 'square', 0.18, 0.15),
  button:    () => playTone(600, 'sine',   0.05, 0.10),
};


/* ─────────────────────────────────────────────
   3. UTILITY HELPERS
   ───────────────────────────────────────────── */

/** Generate a random integer between min and max (inclusive) */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Generate a random HSL colour string */
function randColor() {
  return `hsl(${randInt(0, 360)}, ${randInt(60, 90)}%, ${randInt(45, 70)}%)`;
}

/** Resize the canvas to fill the viewport */
function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}


/* ─────────────────────────────────────────────
   4. BASE CLASS — Shape
   ─────────────────────────────────────────────
   Every object on the canvas shares these properties.
   Ball and EvilCircle both EXTEND this class.
   ───────────────────────────────────────────── */
class Shape {
  /**
   * @param {number} x        - horizontal position
   * @param {number} y        - vertical position
   * @param {number} velocityX - horizontal speed
   * @param {number} velocityY - vertical speed
   */
  constructor(x, y, velocityX, velocityY) {
    this.x         = x;
    this.y         = y;
    this.velocityX = velocityX;
    this.velocityY = velocityY;
    this.exists    = true;   // set to false when a ball is eaten
  }
}


/* ─────────────────────────────────────────────
   5. BALL CLASS  (extends Shape)
   ─────────────────────────────────────────────
   Each ball knows how to draw itself, move itself,
   and check for collisions with other balls.
   ───────────────────────────────────────────── */
class Ball extends Shape {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} velocityX
   * @param {number} velocityY
   * @param {string} color  - CSS colour string
   * @param {number} size   - radius in pixels
   */
  constructor(x, y, velocityX, velocityY, color, size) {
    super(x, y, velocityX, velocityY); // call the parent constructor
    this.color = color;
    this.size  = size;
  }

  /* ── 5a. draw() ── */
  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur  = 8;
    ctx.fill();
    ctx.shadowBlur = 0;     // reset so other shapes aren't blurred
  }

  /* ── 5b. update() ── */
  update() {
    const W = canvas.width;
    const H = canvas.height;

    // ── Gravity (optional) ──
    // When gravity is ON we add a small downward acceleration each frame.
    if (settings.gravity) {
      this.velocityY += 0.18;  // gravity constant
    }

    // ── Wall bounce ──
    // If the ball hits a horizontal wall, flip x-velocity
    if (this.x + this.size >= W) {
      this.velocityX = -Math.abs(this.velocityX);
    } else if (this.x - this.size <= 0) {
      this.velocityX = Math.abs(this.velocityX);
    }

    // If the ball hits a vertical wall, flip y-velocity
    if (this.y + this.size >= H) {
      this.velocityY = -Math.abs(this.velocityY);   // bounce up from floor
    } else if (this.y - this.size <= 0) {
      this.velocityY = Math.abs(this.velocityY);    // bounce down from ceiling
    }

    // ── Move ──
    this.x += this.velocityX;
    this.y += this.velocityY;
  }

  /* ── 5c. collisionDetect() ──
     Check distance to every other ball.
     If two balls overlap, both change colour.
  ── */
  collisionDetect() {
    for (const other of balls) {
      if (other === this || !other.exists) continue;

      // Distance formula: √( (x2-x1)² + (y2-y1)² )
      const dx   = this.x - other.x;
      const dy   = this.y - other.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < this.size + other.size) {
        // Colour change on collision
        this.color  = randColor();
        other.color = randColor();
        sfx.collision();
      }
    }
  }
}


/* ─────────────────────────────────────────────
   6. EVIL CIRCLE CLASS  (extends Shape)
   ─────────────────────────────────────────────
   Controlled by WASD. Eats any ball it touches.
   ───────────────────────────────────────────── */
class EvilCircle extends Shape {
  constructor(x, y) {
    // EvilCircle has no random velocity — it's keyboard-driven
    super(x, y, 0, 0);
    this.color = '#ff3860';
    this.size  = 22;
    this.speed = 5;    // pixels per frame
  }

  /* ── 6a. draw() ── */
  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 3;
    ctx.shadowColor = this.color;
    ctx.shadowBlur  = 14;
    ctx.stroke();
    ctx.shadowBlur  = 0;

    // Inner pulsing dot
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }

  /* ── 6b. update() — read held keys and move ── */
  update() {
    // WASD movement
    if (keys['w'] || keys['W'] || keys['ArrowUp'])    this.y -= this.speed;
    if (keys['s'] || keys['S'] || keys['ArrowDown'])  this.y += this.speed;
    if (keys['a'] || keys['A'] || keys['ArrowLeft'])  this.x -= this.speed;
    if (keys['d'] || keys['D'] || keys['ArrowRight']) this.x += this.speed;

    // Clamp to canvas boundaries
    this.x = Math.max(this.size, Math.min(canvas.width  - this.size, this.x));
    this.y = Math.max(this.size, Math.min(canvas.height - this.size, this.y));
  }

  /* ── 6c. collisionDetect() — eat balls ── */
  collisionDetect() {
    for (const ball of balls) {
      if (!ball.exists) continue;

      const dx   = this.x - ball.x;
      const dy   = this.y - ball.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < this.size + ball.size) {
        ball.exists = false;   // mark for removal
        removedCount++;
        spawnParticles(ball.x, ball.y, ball.color);
        sfx.removed();
      }
    }
  }
}


/* ─────────────────────────────────────────────
   7. PARTICLE CLASS
   ─────────────────────────────────────────────
   Tiny dots that fly outward when a ball is eaten.
   ───────────────────────────────────────────── */
class Particle {
  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   */
  constructor(x, y, color) {
    this.x       = x;
    this.y       = y;
    this.color   = color;
    this.size    = randInt(2, 5);
    // Random direction and speed
    const angle  = Math.random() * Math.PI * 2;
    const speed  = randInt(2, 6);
    this.vx      = Math.cos(angle) * speed;
    this.vy      = Math.sin(angle) * speed;
    this.alpha   = 1;          // start fully opaque
    this.decay   = 0.025 + Math.random() * 0.02;  // fade speed
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }

  update() {
    this.x     += this.vx;
    this.y     += this.vy;
    this.vy    += 0.1;          // particles fall slightly
    this.alpha -= this.decay;   // fade out
  }

  get alive() { return this.alpha > 0.02; }
}

/** Spawn a burst of particles at (x, y) */
function spawnParticles(x, y, color) {
  const count = randInt(12, 20);
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color));
  }
}


/* ─────────────────────────────────────────────
   8. SIMULATION INITIALISATION
   ───────────────────────────────────────────── */

/** Create all balls and the evil circle, reset counters */
function initSimulation() {
  balls.length     = 0;
  particles.length = 0;
  removedCount     = 0;
  elapsed          = 0;
  startTime        = performance.now();

  const W = canvas.width;
  const H = canvas.height;
  const spd = settings.speed;

  // Create N balls at random positions with random colours & sizes
  for (let i = 0; i < settings.ballCount; i++) {
    const size = randInt(12, 28);
    const x    = randInt(size, W - size);
    const y    = randInt(size, H - size);
    // Random velocity between -spd and +spd (but not 0)
    const vx   = (Math.random() * spd * 2 - spd) || spd;
    const vy   = (Math.random() * spd * 2 - spd) || spd;
    balls.push(new Ball(x, y, vx, vy, randColor(), size));
  }

  // Place EvilCircle at canvas centre
  evilCircle = new EvilCircle(W / 2, H / 2);

  updateHUD();
}

/** Called when speed changes — rescale all existing ball velocities */
function rescaleBallSpeeds(newSpeed) {
  for (const ball of balls) {
    // Preserve direction but rescale magnitude
    const mag = Math.sqrt(ball.velocityX ** 2 + ball.velocityY ** 2) || 1;
    ball.velocityX = (ball.velocityX / mag) * newSpeed;
    ball.velocityY = (ball.velocityY / mag) * newSpeed;
  }
}


/* ─────────────────────────────────────────────
   9. ANIMATION LOOP
   ───────────────────────────────────────────── */

/** Called every frame via requestAnimationFrame */
function loop(timestamp) {
  // ── FPS calculation ──
  frameCount++;
  if (timestamp - lastFpsTime >= 500) {  // update every 500 ms
    currentFps  = Math.round(frameCount / ((timestamp - lastFpsTime) / 1000));
    frameCount  = 0;
    lastFpsTime = timestamp;
  }

  // ── Elapsed time ──
  elapsed = Math.floor((timestamp - startTime) / 1000);

  // ── Clear the canvas ──
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // ── Update & draw all live balls ──
  for (const ball of balls) {
    if (!ball.exists) continue;
    ball.update();
    ball.draw();
    ball.collisionDetect();
  }

  // ── Remove dead balls (exists === false) from the array ──
  // We keep them if particles haven't finished yet; ball.exists is false but we've
  // already recorded the removal above. Filter permanently:
  balls = balls.filter(b => b.exists);

  // ── Update & draw EvilCircle ──
  evilCircle.update();
  evilCircle.draw();
  evilCircle.collisionDetect();

  // ── Update & draw particles ──
  for (const p of particles) { p.update(); p.draw(); }
  particles = particles.filter(p => p.alive);

  // ── Update HUD every frame ──
  updateHUD();

  // ── Schedule next frame ──
  animId = requestAnimationFrame(loop);
}

/** Update all HUD stat elements */
function updateHUD() {
  elRemaining.textContent = balls.length;
  elRemoved.textContent   = removedCount;
  elFps.textContent       = currentFps;
  elTimer.textContent     = elapsed + 's';
}


/* ─────────────────────────────────────────────
   10. START / PAUSE / RESUME LOGIC
   ───────────────────────────────────────────── */

function startSim() {
  if (!started) {
    // First press: initialise then start
    initSimulation();
    started = true;
  }
  running     = true;
  startTime   = performance.now() - elapsed * 1000;  // keep elapsed time on resume
  lastFpsTime = performance.now();
  frameCount  = 0;
  animId      = requestAnimationFrame(loop);
  btnToggle.textContent = '⏸ Pause';
}

function pauseSim() {
  running = false;
  cancelAnimationFrame(animId);
  animId = null;
  btnToggle.textContent = '▶ Resume';
}

function toggleSim() {
  sfx.button();
  if (!running) startSim();
  else          pauseSim();
}

function restartSim() {
  sfx.button();
  cancelAnimationFrame(animId);
  animId   = null;
  running  = false;
  started  = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  btnToggle.textContent = '▶ Start';
  // Auto-start immediately after restart
  startSim();
}


/* ─────────────────────────────────────────────
   11. EVENT LISTENERS
   ───────────────────────────────────────────── */

// ── Canvas resize ──
window.addEventListener('resize', () => {
  resizeCanvas();
  // Reposition evil circle so it doesn't fall off-screen
  if (evilCircle) {
    evilCircle.x = Math.min(evilCircle.x, canvas.width  - evilCircle.size);
    evilCircle.y = Math.min(evilCircle.y, canvas.height - evilCircle.size);
  }
});

// ── Keyboard input ──
window.addEventListener('keydown', e => {
  keys[e.key] = true;

  // Shortcuts
  if (e.key === ' ') { e.preventDefault(); toggleSim(); }
  if (e.key === 'r' || e.key === 'R') restartSim();
  if (e.key === 'g' || e.key === 'G') {
    toggleGravity.checked = !toggleGravity.checked;
    sfx.button();
  }
});

window.addEventListener('keyup', e => { keys[e.key] = false; });

// ── Buttons ──
btnToggle.addEventListener('click',  toggleSim);
btnRestart.addEventListener('click', restartSim);

btnInfo.addEventListener('click', () => {
  sfx.button();
  refreshInfoSettings();
  infoOverlay.classList.remove('hidden');
});

btnCloseInfo.addEventListener('click', () => {
  infoOverlay.classList.add('hidden');
});

// ── Speed slider ──
sliderSpeed.addEventListener('input', () => {
  speedVal.textContent = sliderSpeed.value;
  if (started) rescaleBallSpeeds(settings.speed);
});

// ── Ball count slider ──
sliderCount.addEventListener('input', () => {
  countVal.textContent = sliderCount.value;
  // We DON'T auto-restart here; new count takes effect on next Restart.
});

// ── Gravity toggle ──
toggleGravity.addEventListener('change', () => {
  // When gravity turned OFF, reset vertical velocities so balls don't stay slow
  if (!toggleGravity.checked) {
    const spd = settings.speed;
    for (const ball of balls) {
      if (Math.abs(ball.velocityY) < 1) {
        ball.velocityY = (Math.random() > 0.5 ? 1 : -1) * spd;
      }
    }
  }
});

// ── Theme toggle ──
toggleTheme.addEventListener('change', () => {
  document.documentElement.setAttribute(
    'data-theme',
    toggleTheme.checked ? 'dark' : 'light'
  );
  sfx.button();
});

// ── Sound toggle ──
toggleSound.addEventListener('change', () => {
  // Play a test tone when turning sound back on
  if (toggleSound.checked) setTimeout(() => sfx.button(), 50);
});


/* ─────────────────────────────────────────────
   12. INFO PANEL — populate current settings
   ───────────────────────────────────────────── */
function refreshInfoSettings() {
  infoSettings.innerHTML = `
    <li>Speed: <b>${settings.speed}</b></li>
    <li>Balls: <b>${settings.ballCount}</b></li>
    <li>Gravity: <b>${settings.gravity ? 'ON' : 'OFF'}</b></li>
    <li>Sound: <b>${settings.soundOn ? 'ON' : 'OFF'}</b></li>
    <li>Theme: <b>${toggleTheme.checked ? 'Dark' : 'Light'}</b></li>
    <li>Running: <b>${running ? 'Yes' : 'No'}</b></li>
    <li>Removed: <b>${removedCount}</b></li>
    <li>Time: <b>${elapsed}s</b></li>
  `;
}


/* ─────────────────────────────────────────────
   13. BOOTSTRAP — run on page load
   ───────────────────────────────────────────── */
(function init() {
  // Size the canvas to fill the window
  resizeCanvas();

  // Sync badge labels with default slider values
  speedVal.textContent = sliderSpeed.value;
  countVal.textContent = sliderCount.value;

  // The simulation waits for the user to press Start.
  // The canvas starts blank — ready and waiting.
  console.log('%c🎱 Bouncing Balls loaded. Press Start!', 'color:#7c6fff;font-size:14px;');
})();