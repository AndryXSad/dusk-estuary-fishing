// Boot, input, the frame loop, and staged scenes for screenshots (?shot=...).
import { World, WATER_Y } from './world.js';
import { drawScene } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { SPECIES } from './species.js';

const canvas = document.getElementById('water');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7);
const world = new World(seed);

function playEvent() {
  const event = world.lastEvent;
  if (!event) return;
  world.lastEvent = null;
  if (sfx[event]) sfx[event]();
  else if (event === 'caught') sfx.caught(false);
  else if (event === 'trophy') sfx.caught(true);
  else if (event === 'escaped' || event === 'early') sfx.plip();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.update(dt);
  playEvent();
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}

// ---- staged screenshot scenes: real game state, posed for the camera ----
function seedLog(entries) {
  for (const [speciesId, cm, kg, coins, trophy, spot, phase] of entries) {
    world.log.push({
      species: SPECIES.find((s) => s.id === speciesId),
      cm, kg, coins, trophy, spot, phase, sold: false,
    });
  }
}

function stageShot(name) {
  world.time = 12;
  if (name === 'cover') {
    // mid-fight: a barramundi leaping on a tight line at dusk
    seedLog([
      ['dace', 22, 0.14, 1, false, 'Mangrove Shallows', 'Dusk'],
      ['perch', 31, 0.42, 4, false, 'Mangrove Shallows', 'Dusk'],
      ['snapper', 47, 1.55, 25, false, 'Mangrove Shallows', 'Dusk'],
      ['trevally', 55, 2.3, 41, false, 'Rocky Point', 'Dusk'],
    ]);
    world.coins = 86;
    world.spot = { id: 'channel', name: 'Deep Channel', key: '2', depth: 'deep', tint: '#1d5f86', note: '' };
    world.bobber = { x: 980, y: WATER_Y + 6, landed: true };
    world.fish = { species: SPECIES.find((s) => s.id === 'barramundi'), cm: 92, kg: 8.4, coins: 218, trophy: true };
    world.fight = {
      progress: 58, tension: 71, surge: true, surgeTimer: 0.9, strength: 0.85,
      fishX: 760, fishY: WATER_Y - 58, leap: 1, tick: 0,
    };
    world.state = 'reeling';
    world.holding = false;
    world.say('An Old Barramundi runs — ease off the line!', 30);
    world.addRipple(760, WATER_Y + 8, 60);
    world.addSplash(760, WATER_Y, 16);
  } else if (name === 'bite') {
    seedLog([['perch', 28, 0.35, 3, false, 'Mangrove Shallows', 'Dusk']]);
    world.bobber = { x: 860, y: WATER_Y + 16, landed: true };
    world.state = 'bite';
    world.biteWindow = 0.8;
    world.say('The bobber dives — strike now!', 30);
    world.addRipple(860, WATER_Y + 8, 48);
    world.addSplash(860, WATER_Y + 4, 10);
  } else if (name === 'caught') {
    seedLog([
      ['dace', 22, 0.14, 1, false, 'Mangrove Shallows', 'Dusk'],
      ['snapper', 44, 1.3, 21, false, 'Mangrove Shallows', 'Dusk'],
      ['koi', 51, 1.9, 114, true, 'Mangrove Shallows', 'Dusk'],
    ]);
    world.coins = 64;
    world.fish = { species: SPECIES.find((s) => s.id === 'koi'), cm: 51, kg: 1.9, coins: 114, trophy: true };
    world.state = 'caught';
    world.say('An Ember Koi! Mira will pay well for that one.', 30);
  } else if (name === 'shop') {
    seedLog([
      ['dace', 22, 0.14, 1, false, 'Mangrove Shallows', 'Morning'],
      ['perch', 31, 0.42, 4, false, 'Mangrove Shallows', 'Morning'],
      ['snapper', 47, 1.55, 25, false, 'Mangrove Shallows', 'Dusk'],
      ['trevally', 55, 2.3, 41, false, 'Rocky Point', 'Dawn'],
      ['catfish', 72, 4.6, 60, false, 'Deep Channel', 'Night'],
      ['barramundi', 88, 7.9, 205, true, 'Deep Channel', 'Dusk'],
    ]);
    world.coins = 148;
    world.gear = { rod: 1, line: 0, bait: 1, lure: 0 };
    world.overlay = 'shop';
    world.say('Sell the basket, then upgrade the line before the King wakes.', 30);
  } else if (name === 'log') {
    stageShot('shop');
    world.overlay = 'log';
  }
  // settle ripples/splashes into a lively frame
  for (let i = 0; i < 14; i++) world.update(1 / 30);
  if (name === 'cover') { world.fight.fishY = WATER_Y - 58; world.fight.leap = 1; world.fight.surge = true; world.fight.tension = 74; world.fight.progress = 58; world.fight.fishX = 760; }
  if (name === 'bite') { world.state = 'bite'; world.bobber.y = WATER_Y + 16; }
}

const shot = params.get('shot');
if (shot) stageShot(shot);

// ---- input ----
function down() { world.pressDown(); playEvent(); }
function up() { world.pressUp(); playEvent(); }

canvas.addEventListener('mousedown', (e) => { e.preventDefault(); down(); });
window.addEventListener('mouseup', up);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); down(); }, { passive: false });
window.addEventListener('touchend', up);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'enter') { e.preventDefault(); down(); }
  else if (key >= '1' && key <= '3' && !world.overlay) world.setSpot(Number(key) - 1);
  else if (key >= '4' && key <= '7' && world.overlay === 'shop') {
    world.buyGear(['rod', 'line', 'bait', 'lure'][Number(key) - 4]);
  } else if (key === 'l') world.overlay = world.overlay === 'log' ? null : 'log';
  else if (key === 'b') world.overlay = world.overlay === 'shop' ? null : 'shop';
  else if (key === 's') world.sellAll();
  else if (key === 'm') { setMuted(!isMuted()); world.say(isMuted() ? 'Sound off.' : 'Sound on.', 1.6); }
  else if (key === 'escape') world.overlay = null;
  playEvent();
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') up();
});

requestAnimationFrame(frame);
