// All drawing: sky, water, pier, angler, fish, and the interface panels.
import { W, H, WATER_Y, ROD_TIP, GEAR } from './world.js';
import { SPOTS } from './species.js';

const INK = '#17222e';
const PAPER = '#faf3e1';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,18,28,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(90,64,38,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawSky(ctx, world) {
  const phase = world.phase;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, phase.sky[0]);
  grad.addColorStop(0.62, phase.sky[1]);
  grad.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // stars fade in at night
  if (phase.id === 'night' || phase.id === 'dusk') {
    ctx.fillStyle = phase.id === 'night' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 300;
      const tw = 0.6 + 0.4 * Math.sin(world.time * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }

  // sun or moon travelling its arc
  const sunX = 180 + phase.sun * 920;
  const sunY = WATER_Y - 60 - Math.sin(phase.sun * Math.PI) * 300;
  if (phase.id === 'night') {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.arc(1050, 105, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(1032, 94, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff0c2';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  }

  // clouds drifting
  ctx.fillStyle = phase.id === 'night' ? 'rgba(40,55,85,0.8)' : 'rgba(255,248,238,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + world.time * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 62 + i * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // layered hills and mangrove silhouettes
  hill(ctx, WATER_Y, 120, 'rgba(58,80,96,0.55)', 0.004, 40);
  hill(ctx, WATER_Y, 74, 'rgba(38,66,66,0.75)', 0.007, 90);
  drawMangroves(ctx, world);
  // birds
  ctx.strokeStyle = 'rgba(23,34,46,0.7)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 290 + world.time * 22) % (W + 120)) - 60;
    const by = 110 + i * 34 + Math.sin(world.time * 3 + i * 2) * 6;
    const flap = Math.sin(world.time * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function hill(ctx, baseY, height, color, freq, phase) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(x, baseY - height * (0.55 + 0.45 * Math.sin(x * freq + phase)));
  }
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawMangroves(ctx, world) {
  const dark = world.phase.id === 'night' ? '#12241f' : '#1e4638';
  const leaf = world.phase.id === 'night' ? '#1a352b' : '#2e6b4f';
  const clusters = world.spot.id === 'mangrove' ? [70, 180, 1090, 1200] : [60, 1160];
  for (const cx of clusters) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 16, WATER_Y + 16);
      ctx.quadraticCurveTo(cx + i * 22, WATER_Y - 40, cx + i * 10, WATER_Y - 92);
      ctx.stroke();
    }
    ctx.fillStyle = leaf;
    for (const [dx, dy, r] of [[-46, -108, 42], [0, -132, 52], [48, -106, 44], [-14, -88, 38], [26, -86, 34]]) {
      ctx.beginPath(); ctx.arc(cx + dx, WATER_Y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (world.spot.id === 'rocks') {
    ctx.fillStyle = '#5a6570';
    for (const [x, y, w, h] of [[880, WATER_Y - 26, 150, 44], [1040, WATER_Y - 14, 110, 32], [700, WATER_Y - 10, 84, 24]]) {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w * 0.2, y);
      ctx.lineTo(x + w * 0.62, y - h * 0.35);
      ctx.lineTo(x + w, y + h * 0.4);
      ctx.lineTo(x + w, y + h);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y); ctx.lineTo(x + w * 0.62, y - h * 0.35); ctx.lineTo(x + w * 0.5, y + h * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a6570';
    }
  }
}

export function drawWater(ctx, world) {
  const phase = world.phase;
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  const deep = world.spot.id === 'channel' ? '#0d3550' : world.spot.id === 'rocks' ? '#17486b' : '#14524c';
  grad.addColorStop(0, world.spot.tint);
  grad.addColorStop(0.25, deep);
  grad.addColorStop(1, '#081c2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  if (phase.id !== 'night') {
    const sunX = 180 + phase.sun * 920;
    for (let i = 0; i < 46; i++) {
      const y = WATER_Y + 8 + i * 5.6;
      const spread = 26 + i * 3.4;
      const x = sunX + Math.sin(i * 12.9898 + world.time * 2.2) * spread;
      ctx.fillStyle = `rgba(255,214,140,${0.5 - i * 0.009})`;
      ctx.fillRect(x - 14 - i * 0.5, y, 28 + i, 2.6);
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const y = WATER_Y + 10 + i * 7;
      const x = 1050 + Math.sin(i * 9.7 + world.time * 1.6) * (20 + i * 2.6);
      ctx.fillStyle = `rgba(220,232,255,${0.4 - i * 0.01})`;
      ctx.fillRect(x - 12, y, 24 + i * 0.7, 2.4);
    }
  }

  // moving wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 18 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.8 + row * 1.4) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // surface highlight line
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WATER_Y, W, 2.5);

  // underwater plants and stones
  ctx.strokeStyle = 'rgba(46,120,90,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 16; i++) {
    const x = 360 + i * 58 + ((i * 37) % 23);
    const sway = Math.sin(world.time * 1.4 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 44, x + sway * 1.6, H - 74 - (i % 3) * 16);
    ctx.stroke();
  }

  // fish shadows cruising under the surface
  for (const s of world.shadows) {
    drawFishShape(ctx, s.x, s.y + Math.sin(s.wobble) * 5, 54 * s.size, s.dir,
      { body: 'rgba(8,30,44,0.5)', belly: 'rgba(8,30,44,0.5)', fin: 'rgba(8,30,44,0.5)', stripe: 'rgba(8,30,44,0.5)' },
      Math.sin(world.time * 6 + s.wobble) * 0.24, true);
  }

  // ripples
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// A fish drawn from species colours: body, belly, stripe, fins, tail, eye.
export function drawFishShape(ctx, x, y, len, dir, colors, tailSwing = 0, silhouette = false) {
  const hgt = len * (colors.eel ? 0.2 : 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // tail
  ctx.fillStyle = colors.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -hgt * 0.72 + tailSwing * len * 0.2, -len * 0.62, tailSwing * len * 0.24);
  ctx.quadraticCurveTo(-len * 0.66, hgt * 0.72 + tailSwing * len * 0.2, -len * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, colors.body);
  grad.addColorStop(0.62, colors.body);
  grad.addColorStop(1, colors.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.14, len * 0.28, hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.6, -len * 0.46, 0);
  ctx.fill();
  if (!silhouette) {
    // stripe / patches
    ctx.save();
    ctx.clip();
    if (colors.patches) {
      ctx.fillStyle = colors.stripe;
      for (const [px, py, pr] of [[-0.18, -0.14, 0.17], [0.14, 0.1, 0.2], [0.34, -0.16, 0.13]]) {
        ctx.beginPath(); ctx.arc(len * px, hgt * py, len * pr, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = colors.stripe;
      ctx.lineWidth = Math.max(2, len * 0.05);
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, hgt * 0.04);
      ctx.quadraticCurveTo(0, -hgt * 0.1, len * 0.48, 0);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.4, len * 0.03);
      for (const fx of [-0.22, -0.02, 0.18]) {
        ctx.beginPath();
        ctx.moveTo(len * fx, -hgt * 0.44);
        ctx.quadraticCurveTo(len * (fx + 0.05), 0, len * fx, hgt * 0.44);
        ctx.stroke();
      }
    }
    // scales shimmer
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(len * (-0.3 + i * 0.15), -hgt * 0.18, len * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // dorsal + pectoral fins
    ctx.fillStyle = colors.fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.2, -hgt * 0.42);
    ctx.quadraticCurveTo(0, -hgt * 0.95, len * 0.2, -hgt * 0.4);
    ctx.quadraticCurveTo(0, -hgt * 0.52, -len * 0.2, -hgt * 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len * 0.16, hgt * 0.16);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.08, hgt * 0.5);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.24, len * 0.16, hgt * 0.16);
    ctx.fill();
    if (colors.whiskers) {
      ctx.strokeStyle = colors.body;
      ctx.lineWidth = Math.max(1.6, len * 0.02);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.48, hgt * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.72, hgt * 0.3 * s, len * 0.8, hgt * 0.06 * s);
        ctx.stroke();
      }
    }
    // gill + eye + mouth
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1.6, len * 0.022);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.36, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.12, len * 0.034, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(len * 0.39, -hgt * 0.12, len * 0.019, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.arc(len * 0.5, hgt * 0.1, len * 0.045, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPierAndAngler(ctx, world) {
  // pier planks
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(0, WATER_Y - 6, 372, 16);
  ctx.fillStyle = '#7d5a3d';
  for (let x = 6; x < 366; x += 46) ctx.fillRect(x, WATER_Y - 6, 40, 7);
  ctx.fillStyle = '#54382a';
  for (const x of [36, 150, 262, 348]) ctx.fillRect(x, WATER_Y + 8, 15, 130);
  // bucket + tackle box
  ctx.fillStyle = '#b34a1f';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 6); ctx.lineTo(104, WATER_Y - 40); ctx.lineTo(140, WATER_Y - 40); ctx.lineTo(148, WATER_Y - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c2d30'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(122, WATER_Y - 40, 19, Math.PI, 0); ctx.stroke();
  if (world.caughtCount > 0) {
    drawFishShape(ctx, 122, WATER_Y - 42, 44, 1,
      world.log[world.log.length - 1].species, Math.sin(world.time * 7) * 0.3);
  }
  ctx.fillStyle = '#38604f';
  roundRect(ctx, 168, WATER_Y - 34, 58, 28, 5); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(190, WATER_Y - 28, 14, 7);
  // lantern on a post (glows at dusk/night)
  ctx.fillStyle = '#54382a';
  ctx.fillRect(24, WATER_Y - 118, 9, 114);
  const lit = world.phase.id === 'dusk' || world.phase.id === 'night' || world.phase.id === 'dawn';
  if (lit) {
    const glow = ctx.createRadialGradient(28, WATER_Y - 128, 4, 28, WATER_Y - 128, 92);
    glow.addColorStop(0, 'rgba(255,190,90,0.75)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-70, WATER_Y - 226, 200, 200);
  }
  ctx.fillStyle = lit ? '#ffcf7d' : '#c9d4dc';
  roundRect(ctx, 15, WATER_Y - 146, 27, 34, 6); ctx.fill();
  ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 3;
  roundRect(ctx, 15, WATER_Y - 146, 27, 34, 6); ctx.stroke();

  drawAngler(ctx, world);
}

function drawAngler(ctx, world) {
  const x = 268;
  const feetY = WATER_Y - 6;
  const lean = world.state === 'charging' ? -world.power * 10
    : world.state === 'reeling' ? 7 + Math.sin(world.time * 6) * 2 : 2;
  // legs + boots
  ctx.strokeStyle = '#33526b';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 78); ctx.lineTo(x - 16, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feetY - 78); ctx.lineTo(x + 24, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#263238';
  ctx.fillRect(x - 30, feetY - 10, 30, 10);
  ctx.fillRect(x + 12, feetY - 10, 32, 10);
  // torso (rain jacket)
  ctx.strokeStyle = '#d1495b';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(x, feetY - 82);
  ctx.lineTo(x + lean, feetY - 142);
  ctx.stroke();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + lean * 0.6, feetY - 104); ctx.lineTo(x + lean * 0.6 + 14, feetY - 104); ctx.stroke();
  // head + hat
  const headX = x + lean + 3;
  const headY = feetY - 166;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(headX, headY - 10, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 12, 17, Math.PI, 0); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(headX + 9, headY + 1, 2.4, 0, Math.PI * 2); ctx.fill();
  // arms to the rod grip
  const gripX = x + 44 + lean;
  const gripY = feetY - 118;
  ctx.strokeStyle = '#d1495b';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + lean, feetY - 136); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + lean - 4, feetY - 128); ctx.lineTo(gripX - 16, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();

  // rod, bending with tension / charge
  const bend = world.state === 'charging' ? world.power * 46
    : world.state === 'reeling' && world.fight ? Math.min(58, world.fight.tension * 0.55) : 6;
  const tipX = ROD_TIP.x + 58;
  const tipY = ROD_TIP.y - 34 + bend * 0.55;
  ctx.strokeStyle = '#4a3320';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 22);
  ctx.quadraticCurveTo(gripX + 96, gripY - 88 + bend * 0.35, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 20);
  ctx.quadraticCurveTo(gripX + 96, gripY - 90 + bend * 0.35, tipX, tipY - 2);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 14, 10, 0, Math.PI * 2); ctx.stroke();
  world._tip = { x: tipX, y: tipY };
}

export function drawLineAndBobber(ctx, world) {
  const tip = world._tip ?? ROD_TIP;
  const b = world.bobber;
  if (world.state === 'reeling' && world.fight && world.fish) {
    const f = world.fight;
    const tension = f.tension;
    ctx.strokeStyle = tension > 78 ? '#e63946' : tension > 52 ? '#f2a541' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = tension > 78 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = Math.max(2, 46 - tension * 0.5);
    ctx.quadraticCurveTo((tip.x + f.fishX) / 2, Math.max(tip.y, f.fishY) + sag, f.fishX + 30, f.fishY - 6);
    ctx.stroke();
    // the hooked fish, leaping clear when it surges
    const len = 70 + Math.min(120, world.fish.cm * 1.15);
    const angle = f.leap > 0.15 ? -0.5 + Math.sin(world.time * 6) * 0.25 : Math.sin(world.time * 5) * 0.12;
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(angle);
    ctx.translate(-f.fishX, -f.fishY);
    drawFishShape(ctx, f.fishX, f.fishY, len, -1, world.fish.species, Math.sin(world.time * 11) * 0.5);
    ctx.restore();
    if (f.leap > 0.3) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(f.fishX - 40 + i * 12, WATER_Y + 2 + Math.sin(world.time * 9 + i) * 4, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  if (!b) {
    // idle line dangling from the tip
    ctx.strokeStyle = 'rgba(245,250,255,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 26, tip.y + 70, tip.x + 14, tip.y + 128);
    ctx.stroke();
    drawBobber(ctx, tip.x + 14, tip.y + 134);
    return;
  }
  ctx.strokeStyle = 'rgba(245,250,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = world.state === 'casting' ? 10 : 60;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(WATER_Y, Math.max(tip.y, b.y) + sag), b.x, b.y - 8);
  ctx.stroke();
  drawBobber(ctx, b.x, b.y);
  if (world.state === 'bite') {
    const pulse = 1 + Math.sin(world.time * 14) * 0.16;
    ctx.save();
    ctx.translate(b.x, b.y - 74);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, '!', 0, 2, 40, '#fff', 'center');
    ctx.restore();
    text(ctx, 'STRIKE!', b.x, b.y - 122, 30, '#fff', 'center');
  }
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff8ee';
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(23,34,46,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 20); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y - 22, 4, 0, Math.PI * 2); ctx.fill();
}

export function drawSplashes(ctx, world) {
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of world.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, world) {
  // title plate
  panel(ctx, 18, 16, 330, 74);
  text(ctx, 'DUSK ESTUARY', 36, 42, 30, '#7c2d30');
  text(ctx, `${world.phase.name} · ${world.spot.name}`, 36, 70, 18, '#5a4632', 'left', 'normal');

  // day tally
  panel(ctx, 902, 16, 360, 74);
  text(ctx, `Caught ${world.caughtCount}`, 922, 40, 23);
  text(ctx, `${world.coins} coins`, 1242, 40, 23, '#8a6d1f', 'right');
  text(ctx, `Basket ${world.basketValue}c · Day worth ${world.dayWorth}c`, 922, 68, 17, '#5a4632', 'left', 'normal');
  if (world.best) {
    text(ctx, `Best ${world.best.kg.toFixed(2)} kg`, 1242, 68, 17, '#38604f', 'right', 'normal');
  }

  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 392 + i * 166;
    const active = world.spot.id === spot.id;
    roundRect(ctx, x, 16, 156, 44, 12);
    ctx.fillStyle = active ? '#7c2d30' : 'rgba(250,243,225,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,38,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${spot.key} ${spot.name.split(' ')[0]}`, x + 78, 39, 18, active ? '#fff3d6' : INK, 'center');
  });

  // message banner
  if (!world.overlay && world.time < world.messageUntil && world.message) {
    ctx.font = "bold 21px Georgia, serif";
    const w = Math.min(1060, ctx.measureText(world.message).width + 44);
    panel(ctx, (W - w) / 2, 104, w, 44);
    text(ctx, world.message, W / 2, 127, 21, INK, 'center');
  }

  // controls footer
  roundRect(ctx, 18, H - 46, 760, 34, 10);
  ctx.fillStyle = 'rgba(16,26,38,0.72)';
  ctx.fill();
  text(ctx, 'SPACE / mouse: cast · hook · reel      1-3 spot      L log      B shop      S sell      M mute',
    34, H - 28, 17, '#f4ecd8', 'left', 'normal');

  if (world.state === 'charging') drawPowerMeter(ctx, world);
  if (world.state === 'reeling' && world.fight) drawFightMeters(ctx, world);
  if (world.state === 'waiting') {
    text(ctx, 'Watch the bobber… nibbles first, then it dives.', W / 2, 168, 20, 'rgba(255,248,238,0.95)', 'center');
  }
}

function drawPowerMeter(ctx, world) {
  const x = 430; const y = 196; const w = 420;
  panel(ctx, x - 18, y - 40, w + 36, 86);
  text(ctx, 'CAST POWER — release to throw', W / 2, y - 18, 19, INK, 'center');
  roundRect(ctx, x, y, w, 24, 12);
  ctx.fillStyle = '#e3d5b8'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57a773');
  grad.addColorStop(0.65, '#f2c14e');
  grad.addColorStop(1, '#e63946');
  roundRect(ctx, x, y, Math.max(24, w * world.power), 24, 12);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, world.power < 0.4 ? 'near the roots' : world.power < 0.75 ? 'mid-water' : 'far channel!',
    W / 2, y + 38, 17, '#5a4632', 'center', 'normal');
}

function drawFightMeters(ctx, world) {
  const f = world.fight;
  const x = 360; const w = 560;
  panel(ctx, x - 20, 150, w + 40, 118);
  text(ctx, f.surge ? 'IT RUNS — LET GO!' : 'HOLD TO REEL', W / 2, 176, 26,
    f.surge ? '#c1121f' : '#38604f', 'center');
  // progress
  text(ctx, 'Landing', x, 206, 17, INK, 'left', 'normal');
  roundRect(ctx, x + 86, 194, w - 86, 20, 10);
  ctx.fillStyle = '#e3d5b8'; ctx.fill();
  roundRect(ctx, x + 86, 194, Math.max(20, (w - 86) * f.progress / 100), 20, 10);
  ctx.fillStyle = '#57a773'; ctx.fill();
  // tension with danger zone
  text(ctx, 'Tension', x, 240, 17, INK, 'left', 'normal');
  const lineCap = 100 + [0, 28, 55][world.gear.line];
  roundRect(ctx, x + 86, 228, w - 86, 20, 10);
  ctx.fillStyle = '#e3d5b8'; ctx.fill();
  const dangerX = x + 86 + (w - 86) * (100 / lineCap);
  ctx.fillStyle = 'rgba(230,57,70,0.35)';
  ctx.fillRect(dangerX, 228, x + w - dangerX, 20);
  const tGrad = ctx.createLinearGradient(x, 0, x + w, 0);
  tGrad.addColorStop(0, '#57a773');
  tGrad.addColorStop(0.6, '#f2c14e');
  tGrad.addColorStop(1, '#e63946');
  roundRect(ctx, x + 86, 228, Math.max(20, (w - 86) * Math.min(1, f.tension / lineCap)), 20, 10);
  ctx.fillStyle = tGrad; ctx.fill();
  text(ctx, `${Math.round(f.tension)}`, x + w, 240, 17, f.tension > 78 ? '#c1121f' : INK, 'right');
}

export function drawCaughtCard(ctx, world) {
  if (world.state !== 'caught' || !world.fish) return;
  const f = world.fish;
  const x = 690; const y = 150; const w = 500; const h = 330;
  panel(ctx, x, y, w, h);
  text(ctx, f.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', x + w / 2, y + 38, 34,
    f.trophy ? '#b8860b' : '#38604f', 'center');
  // water tank backdrop for the fish portrait
  const grad = ctx.createLinearGradient(0, y + 64, 0, y + 210);
  grad.addColorStop(0, '#3a8ea5');
  grad.addColorStop(1, '#17486b');
  roundRect(ctx, x + 26, y + 64, w - 52, 146, 12);
  ctx.fillStyle = grad; ctx.fill();
  ctx.save();
  roundRect(ctx, x + 26, y + 64, w - 52, 146, 12);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 92 + i * 32);
    ctx.bezierCurveTo(x + 160, y + 80 + i * 32, x + 320, y + 104 + i * 32, x + w - 26, y + 92 + i * 32);
    ctx.stroke();
  }
  drawFishShape(ctx, x + w / 2, y + 140, 300, 1, f.species, Math.sin(world.time * 6) * 0.35);
  ctx.restore();
  text(ctx, f.species.name, x + w / 2, y + 240, 32, INK, 'center');
  text(ctx, `${f.cm} cm · ${f.kg.toFixed(2)} kg · worth ${f.coins} coins`, x + w / 2, y + 276, 21, '#5a4632', 'center', 'normal');
  text(ctx, `Catch #${world.caughtCount} of the day — press SPACE to cast again`,
    x + w / 2, y + 306, 17, '#38604f', 'center', 'normal');
}

export function drawLogOverlay(ctx, world) {
  if (world.overlay !== 'log') return;
  const x = 300; const y = 92; const w = 680; const h = 520;
  panel(ctx, x, y, w, h);
  text(ctx, "THE DAY'S LOG", x + w / 2, y + 42, 34, '#7c2d30', 'center');
  text(ctx, `${world.caughtCount} fish caught · basket ${world.basketValue}c · sold ${world.soldValue}c · day worth ${world.dayWorth}c`,
    x + w / 2, y + 80, 19, '#5a4632', 'center', 'normal');
  const rows = world.log.slice(-9).reverse();
  if (rows.length === 0) {
    text(ctx, 'No fish yet. The estuary is waiting.', x + w / 2, y + 180, 22, INK, 'center', 'normal');
  }
  rows.forEach((c, i) => {
    const ry = y + 126 + i * 40;
    if (i % 2 === 0) {
      roundRect(ctx, x + 28, ry - 17, w - 56, 36, 8);
      ctx.fillStyle = 'rgba(227,213,184,0.55)';
      ctx.fill();
    }
    drawFishShape(ctx, x + 78, ry, 62, 1, c.species, 0);
    text(ctx, `${c.trophy ? '★ ' : ''}${c.species.name}`, x + 128, ry, 20);
    text(ctx, `${c.cm} cm · ${c.kg.toFixed(2)} kg`, x + 392, ry, 18, '#5a4632', 'left', 'normal');
    text(ctx, `${c.spot.split(' ')[0]} · ${c.phase}`, x + 540, ry, 16, '#5a4632', 'left', 'normal');
    text(ctx, c.sold ? 'sold' : `${c.coins}c`, x + w - 40, ry, 19, c.sold ? '#8a8a8a' : '#8a6d1f', 'right');
  });
  text(ctx, 'S sell the basket · L or SPACE to close', x + w / 2, y + h - 30, 18, '#38604f', 'center', 'normal');
}

export function drawShopOverlay(ctx, world) {
  if (world.overlay !== 'shop') return;
  const x = 250; const y = 84; const w = 780; const h = 536;
  panel(ctx, x, y, w, h);
  text(ctx, "MIRA'S TACKLE SHOP", x + w / 2, y + 42, 34, '#7c2d30', 'center');
  text(ctx, `You have ${world.coins} coins · basket worth ${world.basketValue}c (S to sell) · day worth ${world.dayWorth}c`,
    x + w / 2, y + 80, 19, '#5a4632', 'center', 'normal');
  GEAR.forEach((item, i) => {
    const ry = y + 128 + i * 92;
    const tier = world.gear[item.id];
    roundRect(ctx, x + 30, ry - 38, w - 60, 82, 12);
    ctx.fillStyle = 'rgba(227,213,184,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,38,0.4)';
    ctx.stroke();
    text(ctx, `${i + 4}`, x + 62, ry, 30, '#7c2d30', 'center');
    text(ctx, item.tiers[tier], x + 96, ry - 16, 24);
    text(ctx, item.note, x + 96, ry + 18, 17, '#5a4632', 'left', 'normal');
    // tier pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#f2c14e' : '#cbbd9d';
      ctx.beginPath(); ctx.arc(x + 430 + p * 26, ry - 16, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,64,38,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    if (tier >= 2) {
      text(ctx, 'BEST OWNED', x + w - 52, ry, 20, '#38604f', 'right');
    } else {
      const price = item.prices[tier];
      const afford = world.coins >= price;
      text(ctx, `→ ${item.tiers[tier + 1]}`, x + w - 52, ry - 16, 20, afford ? INK : '#9a8a72', 'right');
      text(ctx, `${price} coins  [${i + 4}]`, x + w - 52, ry + 18, 19, afford ? '#8a6d1f' : '#b04a4a', 'right');
    }
  });
  text(ctx, 'Keys 4-7 buy · S sell fish · B or SPACE to close', x + w / 2, y + h - 28, 18, '#38604f', 'center', 'normal');
}

export function drawScene(ctx, world) {
  drawSky(ctx, world);
  drawWater(ctx, world);
  drawPierAndAngler(ctx, world);
  drawLineAndBobber(ctx, world);
  drawSplashes(ctx, world);
  drawHud(ctx, world);
  drawCaughtCard(ctx, world);
  drawLogOverlay(ctx, world);
  drawShopOverlay(ctx, world);
}
