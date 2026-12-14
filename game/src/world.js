// Game state and rules: casting, bites, the reel fight, the log and the shop.
import { SPOTS, PHASES, pickSpecies, rollCatch } from './species.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;
export const ROD_TIP = { x: 318, y: 300 };

export const GEAR = [
  { id: 'rod', name: 'Carbon Rod', tiers: ['Bamboo Rod', 'Carbon Rod', 'Tournament Rod'],
    prices: [90, 260], note: 'Reel faster, tension climbs slower.' },
  { id: 'line', name: 'Braided Line', tiers: ['Nylon Line', 'Braided Line', 'Titanium Leader'],
    prices: [70, 220], note: 'The line survives far more tension.' },
  { id: 'bait', name: 'Shrimp Bait', tiers: ['Bread Crust', 'Shrimp Bait', 'Live Prawns'],
    prices: [50, 160], note: 'Bites come sooner and hook windows widen.' },
  { id: 'lure', name: 'Glow Lure', tiers: ['Plain Hook', 'Glow Lure', 'Moonlight Lure'],
    prices: [110, 300], note: 'Rare fish find you at dusk and night.' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 7) {
    this.rng = mulberry32(seed);
    this.time = 0;
    this.spot = SPOTS[0];
    this.phaseIndex = 3; // start at dusk: the estuary at its prettiest
    this.castsInPhase = 0;
    this.state = 'idle'; // idle | charging | casting | waiting | bite | reeling | caught | escaped
    this.power = 0;
    this.powerDir = 1;
    this.bobber = null; // {x, y, vx, vy, landed}
    this.biteTimer = 0;
    this.biteWindow = 0;
    this.fish = null; // the hooked catch being fought
    this.fight = null; // {progress, tension, surge, surgeTimer, stamina}
    this.coins = 25;
    this.gear = { rod: 0, line: 0, bait: 0, lure: 0 };
    this.log = []; // every catch, newest last
    this.soldValue = 0;
    this.message = 'Hold SPACE or mouse to charge a cast. Keys 1-3 change spot.';
    this.messageUntil = 6;
    this.overlay = null; // 'log' | 'shop' | null
    this.ripples = [];
    this.splashes = [];
    this.shadows = [];
    for (let i = 0; i < 7; i++) this.shadows.push(this.newShadow(true));
    this.lastEvent = null;
  }

  get phase() { return PHASES[this.phaseIndex]; }
  get caughtCount() { return this.log.length; }
  get basketValue() { return this.log.filter((c) => !c.sold).reduce((s, c) => s + c.coins, 0); }
  get dayWorth() { return this.soldValue + this.basketValue; }
  get best() { return this.log.reduce((b, c) => (!b || c.kg > b.kg ? c : b), null); }

  say(text, seconds = 3.5) {
    this.message = text;
    this.messageUntil = this.time + seconds;
  }

  newShadow(anywhere = false) {
    const dir = this.rng() < 0.5 ? 1 : -1;
    return {
      x: anywhere ? 380 + this.rng() * 840 : (dir > 0 ? 350 : 1250),
      y: WATER_Y + 46 + this.rng() * 190,
      dir, speed: 14 + this.rng() * 30, size: 0.5 + this.rng() * 1.1,
      wobble: this.rng() * Math.PI * 2,
    };
  }

  setSpot(index) {
    if (this.state !== 'idle') return;
    this.spot = SPOTS[index];
    this.say(`${this.spot.name} — ${this.spot.note}`, 4.5);
    this.lastEvent = 'spot';
  }

  startCharge() {
    if (this.state !== 'idle' || this.overlay) return;
    this.state = 'charging';
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (this.state !== 'charging') return;
    const reach = 300 + this.power * 640; // px from the pier
    const targetX = Math.min(1210, 360 + reach);
    this.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, t: 0, fromX: ROD_TIP.x, fromY: ROD_TIP.y, targetX, landed: false };
    this.state = 'casting';
    this.lastEvent = 'cast';
    this.castsInPhase++;
    if (this.castsInPhase >= 4) {
      this.castsInPhase = 0;
      this.phaseIndex = (this.phaseIndex + 1) % PHASES.length;
      this.say(`The light changes: ${this.phase.name}. Different fish feed now.`, 4);
    }
  }

  landBobber() {
    const b = this.bobber;
    b.landed = true;
    b.y = WATER_Y + 6;
    this.addRipple(b.x, b.y, 26);
    this.addSplash(b.x, b.y, 10);
    this.state = 'waiting';
    const baitSpeed = [1, 0.72, 0.5][this.gear.bait];
    const depthWait = this.spot.depth === 'deep' ? 1.5 : this.spot.depth === 'mid' ? 1.15 : 0.85;
    this.biteTimer = (2.2 + this.rng() * 4.5) * baitSpeed * depthWait;
    this.nibbles = 0;
    this.lastEvent = 'splash';
  }

  addRipple(x, y, r) { this.ripples.push({ x, y, r: 4, max: r, alpha: 0.75 }); }
  addSplash(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.splashes.push({
        x, y, vx: (this.rng() - 0.5) * 130, vy: -(60 + this.rng() * 150), life: 0.55,
      });
    }
  }

  // The one button does everything: charge, hook, reel.
  pressDown() {
    if (this.overlay) { this.overlay = null; return; }
    if (this.state === 'idle') this.startCharge();
    else if (this.state === 'bite') this.hookFish();
    else if (this.state === 'waiting') {
      this.say('Too soon — wait for the bobber to dive and the ! to show.', 2.5);
      this.biteTimer += 1.2;
      this.lastEvent = 'early';
    } else if (this.state === 'caught' || this.state === 'escaped') {
      this.state = 'idle';
      this.fish = null;
      this.bobber = null;
    }
    this.holding = true;
  }

  pressUp() {
    this.holding = false;
    if (this.state === 'charging') this.releaseCast();
  }

  hookFish() {
    const species = pickSpecies(this.rng, this.spot.id, this.phase.id, this.gear.lure > 0);
    this.fish = rollCatch(this.rng, species);
    const fight = species.fight * (0.7 + Math.min(0.6, this.fish.kg / 14));
    this.fight = {
      progress: 8, tension: 22, surge: false, surgeTimer: 1.4 + this.rng() * 1.6,
      strength: fight, fishX: this.bobber.x, fishY: WATER_Y + 70, leap: 0, tick: 0,
    };
    this.state = 'reeling';
    this.lastEvent = 'hook';
    this.addSplash(this.bobber.x, WATER_Y + 4, 18);
    this.say(`Hooked! Hold to reel — but let go when it runs.`, 3);
  }

  landFish() {
    const catchEntry = { ...this.fish, spot: this.spot.name, phase: this.phase.name, sold: false };
    this.log.push(catchEntry);
    this.state = 'caught';
    this.lastEvent = this.fish.trophy ? 'trophy' : 'caught';
    this.addSplash(360, WATER_Y, 26);
  }

  loseFish(reason) {
    this.state = 'escaped';
    this.lastEvent = reason === 'snap' ? 'snap' : 'escaped';
    this.say(reason === 'snap'
      ? 'The line snapped! Ease off while the fish surges — or buy stronger line (B).'
      : 'It shook the hook. Keep some tension on, but never max it out.', 4.5);
    this.fish = null;
    this.fight = null;
    this.bobber = null;
  }

  sellAll() {
    const value = this.basketValue;
    if (value <= 0) { this.say('Nothing in the basket to sell yet.', 2.5); return 0; }
    this.log.forEach((c) => { c.sold = true; });
    this.coins += value;
    this.soldValue += value;
    this.lastEvent = 'coin';
    this.say(`Sold the basket for ${value} coins.`, 3);
    return value;
  }

  buyGear(id) {
    const item = GEAR.find((g) => g.id === id);
    const tier = this.gear[id];
    if (tier >= 2) { this.say(`${item.tiers[2]} is the best there is.`, 2.5); return false; }
    const price = item.prices[tier];
    if (this.coins < price) {
      this.say(`Need ${price} coins for ${item.tiers[tier + 1]} — sell fish first (S).`, 3);
      this.lastEvent = 'denied';
      return false;
    }
    this.coins -= price;
    this.gear[id]++;
    this.lastEvent = 'coin';
    this.say(`Bought ${item.tiers[tier + 1]}. ${item.note}`, 3.5);
    return true;
  }

  update(dt) {
    this.time += dt;
    for (const s of this.shadows) {
      s.x += s.dir * s.speed * dt;
      s.wobble += dt * 3;
      if (s.x < 330 || s.x > 1270) Object.assign(s, this.newShadow());
    }
    this.ripples = this.ripples.filter((r) => {
      r.r += dt * 42; r.alpha -= dt * 0.7;
      return r.alpha > 0 && r.r < r.max + 30;
    });
    this.splashes = this.splashes.filter((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
      return p.life > 0;
    });

    if (this.state === 'charging') {
      this.power += this.powerDir * dt * 0.85;
      if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    } else if (this.state === 'casting' && this.bobber) {
      const b = this.bobber;
      b.t += dt / 0.85;
      if (b.t >= 1) { b.x = b.targetX; this.landBobber(); }
      else {
        b.x = b.fromX + (b.targetX - b.fromX) * b.t;
        b.y = b.fromY + (WATER_Y + 6 - b.fromY) * b.t - Math.sin(b.t * Math.PI) * 190;
      }
    } else if (this.state === 'waiting' && this.bobber) {
      this.bobber.y = WATER_Y + 6 + Math.sin(this.time * 2.4) * 2.5;
      this.biteTimer -= dt;
      // teasing nibbles before the real bite
      if (this.biteTimer < 1.6 && this.nibbles === 0) {
        this.nibbles = 1; this.addRipple(this.bobber.x, WATER_Y + 8, 20); this.lastEvent = 'plip';
      }
      if (this.biteTimer < 0.7 && this.nibbles === 1) {
        this.nibbles = 2; this.addRipple(this.bobber.x, WATER_Y + 8, 26); this.lastEvent = 'plip';
      }
      if (this.biteTimer <= 0) {
        this.state = 'bite';
        this.biteWindow = 0.85 + this.gear.bait * 0.22;
        this.bobber.y = WATER_Y + 16;
        this.addRipple(this.bobber.x, WATER_Y + 8, 44);
        this.addSplash(this.bobber.x, WATER_Y + 4, 8);
        this.lastEvent = 'bite';
      }
    } else if (this.state === 'bite') {
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) {
        this.state = 'idle';
        this.bobber = null;
        this.say('It stole the bait. Strike the moment the ! appears.', 3);
        this.lastEvent = 'escaped';
      }
    } else if (this.state === 'reeling' && this.fight) {
      this.updateFight(dt);
    }
  }

  updateFight(dt) {
    const f = this.fight;
    const rodBonus = [0, 0.35, 0.7][this.gear.rod];
    const lineBonus = [0, 28, 55][this.gear.line];
    f.surgeTimer -= dt;
    if (!f.surge && f.surgeTimer <= 0) {
      f.surge = true;
      f.surgeTimer = 0.8 + this.rng() * 0.9;
      this.lastEvent = 'surge';
      this.addSplash(f.fishX, WATER_Y + 4, 14);
    } else if (f.surge && f.surgeTimer <= 0) {
      f.surge = false;
      f.surgeTimer = (1.6 + this.rng() * 2.2) * (1.15 - f.strength * 0.55);
    }
    if (this.holding) {
      const reelRate = (11 + rodBonus * 8) * (1.12 - f.strength * 0.45) * (f.surge ? 0.18 : 1);
      f.progress += reelRate * dt;
      const tensionRate = (f.surge ? 78 : 30) * (0.6 + f.strength) * (1 - rodBonus * 0.35);
      f.tension += tensionRate * dt;
      f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.09; this.lastEvent = 'reelTick'; }
    } else {
      f.tension -= 46 * dt;
      f.progress -= (f.surge ? 7.5 : 1.6) * dt;
    }
    f.tension = Math.max(0, f.tension);
    f.progress = Math.max(0, Math.min(100, f.progress));
    // the fish swims toward the pier as progress grows, leaping when it surges
    const startX = this.bobber ? this.bobber.x : 900;
    f.fishX = startX - (startX - 400) * (f.progress / 100) + Math.sin(this.time * 5) * 14;
    f.leap = f.surge ? Math.max(0, Math.sin(this.time * 6)) : Math.max(0, f.leap - dt * 2);
    f.fishY = WATER_Y + 64 - f.leap * 120;
    if (f.tension >= 100 + lineBonus) this.loseFish('snap');
    else if (f.progress >= 100) this.landFish();
    else if (f.progress <= 0 && f.tension <= 1 && !this.holding) {
      f.slack = (f.slack ?? 0) + dt;
      if (f.slack > 2.2) this.loseFish('slack');
    } else f.slack = 0;
  }
}
