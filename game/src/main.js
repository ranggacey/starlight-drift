// main.js — one job: run the game.
// The loop, the physics, and every interaction (thrust, scan, mine, dock,
// win and lose) live here. Drawing lives in render.js, input in controls.js.

import { VIEW, WORLD, SHIP, FUEL, HULL, GOAL, PAYOUT } from './config.js';
import { buildSector, respawnRock } from './sector.js';
import { mulberry32 } from './rng.js';
import { createControls } from './controls.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '11', 10) || 11;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const controls = createControls(canvas);
const audio = createAudio();
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function fmtClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function freshState() {
  const sector = buildSector(seed);
  return {
    phase: 'title',
    time: 0,
    clock: 0,
    seed,
    sector,
    ship: {
      x: sector.spawn.x,
      y: sector.spawn.y,
      vx: 0,
      vy: 0,
      angle: sector.spawn.angle,
      waypoint: null,
      fuel: FUEL.max,
      hull: HULL.max,
      ore: 0,
      data: 0,
      credits: 0,
      thrusting: false,
      boosting: false,
    },
    scanning: null,
    mining: null,
    docked: false,
    dockAnnounced: false,
    stranded: 0,
    log: [],
    particles: [],
    camera: { x: 0, y: 0 },
    toast: null,
    objective: 'Chart 6 planets · mine 100 ore · then dock at VELA GATE',
    nearHint: null,
    loseReason: '',
    scanTickAt: 0,
  };
}

let state = freshState();

function log(text) {
  state.log.push({ t: state.clock, text });
  if (state.log.length > 40) state.log.shift();
  statusEl.textContent = text;
}

function toast(text, seconds) {
  state.toast = { text, until: state.time + (seconds || 3) };
}

function addParticles(x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 60) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
      size: 1.5 + Math.random() * 2,
    });
  }
  if (state.particles.length > 400) state.particles.splice(0, state.particles.length - 400);
}

function surveyDone() {
  const scanned = state.sector.planets.filter((p) => p.charted).length;
  return scanned >= GOAL.planets && state.ship.ore >= GOAL.ore;
}

function refreshObjective() {
  const scanned = state.sector.planets.filter((p) => p.charted).length;
  if (surveyDone()) {
    state.objective = 'Survey complete — dock at VELA GATE to come home';
  } else {
    state.objective = `Chart ${scanned}/${GOAL.planets} planets · mine ${state.ship.ore}/${GOAL.ore} ore · then dock at VELA GATE`;
  }
}

function nearestPlanet() {
  let best = null;
  let bestD = Infinity;
  for (const p of state.sector.planets) {
    const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.r;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, dist: bestD };
}

function nearestRock() {
  let best = null;
  let bestD = Infinity;
  for (const a of state.sector.asteroids) {
    const d = Math.hypot(state.ship.x - a.x, state.ship.y - a.y);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return { rock: best, dist: bestD };
}

function launch() {
  state.phase = 'playing';
  audio.unlock();
  log('Launched from VELA GATE. Survey of Vela Reach begins.');
  toast('Survey the sector — chart 6 planets, mine 100 ore');
  refreshObjective();
}

function restart() {
  state = freshState();
  launch();
}

function winGame() {
  state.phase = 'won';
  state.ship.credits += 150;
  audio.win();
  log('Docked at VELA GATE. Mission complete.');
}

function loseGame(reason) {
  state.phase = 'lost';
  state.loseReason = reason;
  audio.lose();
  log(reason);
}

function turnToward(angle, target, rate, dt) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-rate * dt, Math.min(rate * dt, diff));
  return angle + step;
}

function update(dt) {
  const ship = state.ship;
  const sector = state.sector;

  // --- global keys -------------------------------------------------------
  if (controls.wasPressed('m')) {
    const muted = audio.toggleMute();
    toast(muted ? 'Sound muted' : 'Sound on');
  }
  if (controls.wasPressed('p') || controls.wasPressed('Escape')) {
    if (state.phase === 'playing') {
      state.phase = 'paused';
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
    }
  }
  if (controls.wasPressed(' ') || controls.wasPressed('Enter')) {
    audio.unlock();
    if (state.phase === 'title') launch();
    else if (state.phase === 'won' || state.phase === 'lost') restart();
  }

  if (state.phase === 'title') {
    // Gentle drift so the title backdrop lives.
    ship.x = sector.spawn.x + Math.sin(state.time * 0.2) * 8;
    ship.y = sector.spawn.y + Math.cos(state.time * 0.16) * 8;
    ship.angle = -Math.PI / 2 + Math.sin(state.time * 0.2) * 0.06;
    state.camera.x = Math.max(0, Math.min(WORLD.w - VIEW.w, ship.x - VIEW.w / 2));
    state.camera.y = Math.max(0, Math.min(WORLD.h - VIEW.h, ship.y - VIEW.h / 2));
    return;
  }
  if (state.phase !== 'playing') return;

  state.clock += dt;

  // --- steering ----------------------------------------------------------
  const left = controls.held('a', 'ArrowLeft');
  const right = controls.held('d', 'ArrowRight');
  const thrustKey = controls.held('w', 'ArrowUp');
  const brakeKey = controls.held('s', 'ArrowDown');
  const boostKey = controls.held('Shift');
  if (left) ship.angle -= SHIP.turnRate * dt;
  if (right) ship.angle += SHIP.turnRate * dt;

  // Click sets a course waypoint; any manual key cancels it.
  const click = controls.takeClick();
  if (click) {
    const scale = canvas.getBoundingClientRect().width / VIEW.w;
    ship.waypoint = {
      x: state.camera.x + click.x / scale,
      y: state.camera.y + click.y / scale,
    };
    audio.click();
    log('Course set — autopilot engaged.');
  }
  if (left || right || thrustKey || brakeKey) ship.waypoint = null;

  // Autopilot: turn toward the waypoint and burn when roughly aligned.
  let autoThrust = false;
  if (ship.waypoint && !thrustKey) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 46) {
      ship.waypoint = null;
      log('Waypoint reached.');
    } else {
      const target = Math.atan2(dy, dx);
      ship.angle = turnToward(ship.angle, target, SHIP.turnRate, dt);
      let diff = target - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      autoThrust = Math.abs(diff) < 0.55;
    }
  }

  // --- thrust, fuel, motion ----------------------------------------------
  const wantThrust = (thrustKey || autoThrust) && ship.fuel > 0;
  ship.boosting = wantThrust && boostKey && ship.fuel > 0;
  ship.thrusting = wantThrust;
  if (wantThrust) {
    const accel = SHIP.accel * (ship.boosting ? SHIP.boostMul : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel -= (FUEL.thrustDrain + (ship.boosting ? FUEL.boostDrain : 0)) * dt;
    if (Math.random() < 0.7) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 14,
        y: ship.y - Math.sin(ship.angle) * 14,
        vx: -Math.cos(ship.angle) * 40 + (Math.random() - 0.5) * 20,
        vy: -Math.sin(ship.angle) * 40 + (Math.random() - 0.5) * 20,
        life: 0.45,
        maxLife: 0.45,
        color: ship.boosting ? '#ff9d5c' : '#ffd166',
        size: 2,
      });
    }
  } else {
    ship.fuel -= FUEL.idleDrain * dt;
  }
  if (brakeKey && ship.fuel > 0) {
    // Braking burns retro-thrust and grips the drift, so stopping is practical.
    ship.vx -= Math.cos(ship.angle) * SHIP.accel * 1.2 * dt;
    ship.vy -= Math.sin(ship.angle) * SHIP.accel * 1.2 * dt;
    const grip = Math.exp(-2.5 * dt);
    ship.vx *= grip;
    ship.vy *= grip;
    ship.fuel -= FUEL.thrustDrain * 0.5 * dt;
  }
  ship.fuel = Math.max(0, ship.fuel);

  // Drag + speed cap + move + world bounds.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(WORLD.w - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD.h - 20, ship.y));

  // Out of fuel: a ship drifting fast may still coast into the gate, so
  // only a ship dead in space (slow, unfuelled, undocked) is stranded.
  const driftSpeed = Math.hypot(ship.vx, ship.vy);
  if (ship.fuel <= 0 && !state.docked && driftSpeed < 25) {
    state.stranded += dt;
    if (state.stranded > 15) {
      loseGame('Out of fuel — the SS AURORA drifts cold and dark.');
      return;
    }
  } else {
    state.stranded = 0;
  }

  // --- asteroid collisions ------------------------------------------------
  for (const a of sector.asteroids) {
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    const d = Math.hypot(dx, dy);
    const min = a.r + SHIP.radius;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = a.x + nx * min;
      ship.y = a.y + ny * min;
      const impact = Math.abs(ship.vx * nx + ship.vy * ny);
      ship.vx = ship.vx - 2 * (ship.vx * nx + ship.vy * ny) * nx;
      ship.vy = ship.vy - 2 * (ship.vx * nx + ship.vy * ny) * ny;
      ship.vx *= 0.6;
      ship.vy *= 0.6;
      const damage = Math.min(12, impact * 0.05);
      if (damage > 1) {
        ship.hull -= damage;
        audio.hit();
        addParticles(ship.x, ship.y, 10, '#ff6b6b', 90);
        if (damage > 4) log(`Hull hit on a rock — ${Math.round(damage)} damage.`);
        if (ship.hull <= 0) {
          ship.hull = 0;
          loseGame('Hull breached on the rocks — the SS AURORA is lost.');
          return;
        }
      }
    }
  }

  // --- scan / mine (hold E) ----------------------------------------------
  const eHeld = controls.held('e');
  const { planet, dist: planetDist } = nearestPlanet();
  const { rock, dist: rockDist } = nearestRock();
  state.nearHint = null;
  state.scanning = null;
  state.mining = null;

  if (planet && !planet.charted && planetDist < SHIP.scanRange) {
    state.nearHint = `Hold E to scan ${planet.name} — ${planet.kind}`;
    if (eHeld) {
      state.scanning = planet;
      planet.scanProgress += dt / 2.5;
      if (state.time - state.scanTickAt > 0.45) {
        state.scanTickAt = state.time;
        audio.scanTick();
      }
      if (planet.scanProgress >= 1) {
        planet.scanProgress = 1;
        planet.charted = true;
        ship.data += PAYOUT.scanData;
        ship.credits += PAYOUT.scanCredits;
        audio.scanDone();
        addParticles(planet.x, planet.y, 18, '#6fd3ff', 120);
        log(`Charted ${planet.name} — ${planet.blurb}`);
        toast(`${planet.name} charted · +${PAYOUT.scanCredits}₡ · +${PAYOUT.scanData} data`);
        refreshObjective();
      }
    }
  } else if (rock && rock.ore > 0 && rockDist < SHIP.mineRange + rock.r) {
    state.nearHint = 'Hold E to mine this rock';
    if (eHeld) {
      state.mining = rock;
      rock.mineProgress = (rock.mineProgress || 0) + dt / 1.1;
      if (Math.random() < 0.5) addParticles(rock.x, rock.y, 2, '#e8b64c', 70);
      if (rock.mineProgress >= 1) {
        rock.mineProgress = 0;
        rock.ore -= 5;
        ship.ore = Math.min(GOAL.ore, ship.ore + 5);
        ship.credits += PAYOUT.oreCredits * 5;
        audio.mine();
        addParticles(ship.x, ship.y, 8, '#e8b64c', 80);
        if (rock.ore <= 0) {
          log('Rock mined dry — a fresh one drifts in from the belt.');
          const rng = mulberry32((seed * 7919 + Math.floor(state.clock * 1000)) >>> 0);
          Object.assign(rock, respawnRock(sector, rng));
        } else {
          log(`Mined 5 ore. Hold: ${ship.ore}/${GOAL.ore}.`);
        }
        refreshObjective();
      }
    }
  } else if (planet && planet.charted && planetDist < SHIP.scanRange) {
    state.nearHint = `${planet.name} already charted`;
  }

  // --- docking ---------------------------------------------------------------
  const st = sector.station;
  const dockDist = Math.hypot(ship.x - st.x, ship.y - st.y);
  const spd = Math.hypot(ship.vx, ship.vy);
  state.docked = dockDist < SHIP.dockRange && spd < SHIP.dockSpeed;
  if (state.docked) {
    if (!state.dockAnnounced) {
      state.dockAnnounced = true;
      audio.dock();
      log('Docked at VELA GATE — refuelling and repairs underway.');
    }
    ship.fuel = Math.min(FUEL.max, ship.fuel + 34 * dt);
    ship.hull = Math.min(HULL.max, ship.hull + 14 * dt);
    state.nearHint = surveyDone()
      ? 'Survey complete — welcome home, Captain'
      : 'Docked — refuelling · repairing';
    if (surveyDone()) {
      winGame();
      return;
    }
  } else {
    state.dockAnnounced = false;
    if (dockDist < SHIP.dockRange + 120 && !state.nearHint) {
      state.nearHint = spd < SHIP.dockSpeed
        ? 'In the dock ring — hold still to dock'
        : 'Slow down below 60 to dock at VELA GATE';
    }
  }

  // --- camera + particles ------------------------------------------------------
  state.camera.x = Math.max(0, Math.min(WORLD.w - VIEW.w, ship.x - VIEW.w / 2));
  state.camera.y = Math.max(0, Math.min(WORLD.h - VIEW.h, ship.y - VIEW.h / 2));
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const a of sector.asteroids) a.rot += a.spin * dt;
}

// Screenshot staging: a fixed, playable state, rendered by the same loop.
if (shotName) {
  state.clock = 0;
  stageShot(state, shotName);
  state.time = 0;
}

// Debug handle for automated play-testing (read-only state access).
window.__starlightDrift = { getState: () => state };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  update(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
