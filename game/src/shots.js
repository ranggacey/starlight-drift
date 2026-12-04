// shots.js — one job: stage the four screenshot scenes.
// Each shot sets up a real, playable game state (no fake pixels): the same
// loop renders them, so every screenshot is an honest render of the code.

import { GOAL } from './config.js';

function logLine(state, text) {
  state.log.push({ t: state.clock, text });
}

function chart(state, index) {
  const p = state.sector.planets[index];
  p.charted = true;
  p.scanProgress = 1;
  state.ship.data += 12;
  state.ship.credits += 40;
  logLine(state, `Charted ${p.name} — ${p.kind}.`);
}

export function stageShot(state, name) {
  const ship = state.ship;
  const sector = state.sector;

  // All shots share a lived-in log so the panel reads as a real survey.
  state.clock = 312;
  state.log = [];
  logLine(state, 'Launched from VELA GATE. Survey of Vela Reach begins.');
  logLine(state, 'Waypoint set — burning toward the belt.');

  if (name === 'start') {
    state.phase = 'title';
    state.clock = 0;
    state.log = [];
    ship.x = sector.spawn.x;
    ship.y = sector.spawn.y;
    ship.angle = -Math.PI / 2;
    state.camera.x = ship.x - 640;
    state.camera.y = ship.y - 360;
    return;
  }

  if (name === 'play') {
    state.phase = 'playing';
    chart(state, 0);
    chart(state, 2);
    ship.ore = 35;
    ship.credits += 35 * 3;
    ship.fuel = 78;
    ship.hull = 92;
    const rock = sector.asteroids[3];
    ship.x = rock.x - 190;
    ship.y = rock.y + 120;
    ship.vx = 120;
    ship.vy = -40;
    ship.angle = Math.atan2(-40, 120);
    ship.thrusting = true;
    ship.waypoint = { x: rock.x, y: rock.y };
    logLine(state, 'Mined 35 ore from the belt. Hull scratched on a rock.');
    state.camera.x = ship.x - 640;
    state.camera.y = ship.y - 360;
    return;
  }

  if (name === 'scan') {
    state.phase = 'playing';
    chart(state, 0);
    chart(state, 1);
    chart(state, 2);
    chart(state, 4);
    ship.ore = 60;
    ship.credits += 60 * 3;
    ship.fuel = 61;
    ship.hull = 84;
    const p = sector.planets[3]; // PYRALIS, the storm world
    p.scanProgress = 0.62;
    // Park on the far side of PYRALIS from SOLENNE, so the hint names PYRALIS.
    const sol = sector.planets[5];
    const dx = p.x - sol.x;
    const dy = p.y - sol.y;
    const len = Math.hypot(dx, dy) || 1;
    ship.x = p.x + (dx / len) * (p.r + 170);
    ship.y = p.y + (dy / len) * (p.r + 170);
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.atan2(p.y - ship.y, p.x - ship.x);
    ship.thrusting = false;
    logLine(state, 'Scanning PYRALIS — storm bands resolving.');
    state.camera.x = ship.x - 640;
    state.camera.y = ship.y - 360;
    return;
  }

  if (name === 'end') {
    state.phase = 'won';
    state.sector.planets.forEach((p) => {
      p.charted = true;
      p.scanProgress = 1;
    });
    state.ship.data = 72;
    state.ship.credits = 480;
    ship.ore = GOAL.ore;
    ship.fuel = 44;
    ship.hull = 71;
    ship.x = sector.station.x;
    ship.y = sector.station.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.thrusting = false;
    logLine(state, 'Final planet charted. 100 ore in the hold.');
    logLine(state, 'Docked at VELA GATE. Mission complete.');
    state.objective = 'Survey complete — docked safe at VELA GATE';
    state.clock = 1180;
    state.camera.x = ship.x - 640;
    state.camera.y = ship.y - 360;
    return;
  }
}
