// main.js — LAST LIGHT LAGOON. One sharp mechanic: line tension.
// Cast far for deep fish, wait for the bite, then HOLD to reel while tension
// climbs and RELEASE before it snaps — the fish surges, and reeling through
// a surge is how lines break. Every catch is counted in the log at right,
// priced in coins, and the day ends at the shop.

import { SPECIES, ZONES, pickBiter, rollWeight, priceFor } from './species.js';
import { drawFish, drawSilhouette } from './fish-art.js';
import { W, H, PANEL_X, WATER_Y, drawSky, drawWater, drawDock, drawAngler } from './scene.js';
import { initSound, toggleMute, isMuted, sfx } from './sound.js';
import { stageShot } from './shot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

const DAY_SECONDS = 150;
const ZONE_Y = [[348, 438], [468, 578], [606, 728]];

export const G = {
  state: 'title', // title | aim | cast | wait | reel | card | shop
  t: 0, frozen: false,
  day: 1, dayLeft: DAY_SECONDS, dayBonus: 0,
  coins: 0, dayCoins: 0, catches: 0, lost: 0,
  log: Object.fromEntries(SPECIES.map((s) => [s.id, { n: 0, best: 0 }])),
  upgrades: { line: 0, lure: 0, dusk: 0 },
  power: 0.35, powerDir: 1,
  castT: 0, lureX: 700, lureY: 520, zone: 1,
  waitPhase: 'approach', waitT: 0, nibbles: 0,
  biter: null, biterX: 0, biterY: 0,
  fish: null, fishX: 0, fishY: 0, tension: 0, stamina: 1,
  surgePhase: 'calm', surgeT: 2, holding: false, reelClickT: 0,
  card: null, message: '', messageT: 0,
  ambient: [], particles: [], ripples: [], shopRects: [],
};
window.__lagoon = G;

function spawnAmbient() {
  G.ambient = [];
  for (let i = 0; i < 15; i++) {
    // The Golden Koi never idles in the background — it is the legend you
    // hook, not scenery. Everyone else swims their own depth.
    const pool = SPECIES.filter((s) => s.id !== 'koi');
    const sp = pool[Math.floor(rng() * pool.length)];
    const [y0, y1] = ZONE_Y[sp.zone];
    G.ambient.push({
      sp, x: 290 + rng() * 700, y: y0 + rng() * (y1 - y0),
      dir: rng() < 0.5 ? 1 : -1, speed: 14 + rng() * 26, phase: rng() * 9,
    });
  }
}
spawnAmbient();

function say(text, seconds = 2.2) { G.message = text; G.messageT = seconds; }

function splash(x, y, n = 16, color = 'rgba(230,250,255,') {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 190,
      life: 0.55 + rng() * 0.4, age: 0, r: 1.6 + rng() * 2.6, color,
    });
  }
  G.ripples.push({ x, y: WATER_Y + 3, r: 6, age: 0 });
}

function bubbles(x, y, n = 5) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + (rng() - 0.5) * 30, y, vx: (rng() - 0.5) * 14, vy: -26 - rng() * 30,
      life: 1.1 + rng(), age: 0, r: 1.4 + rng() * 2.4, color: 'rgba(200,240,255,', bubble: true,
    });
  }
}

// ---------- flow ----------

function startDay() {
  G.dayLeft = DAY_SECONDS + G.upgrades.dusk * 30 + G.dayBonus;
  G.dayBonus = 0;
  G.dayCoins = 0;
  G.state = 'aim';
  say(`Day ${G.day} — cast far for the deep fish`, 2.6);
}

function castTarget() {
  const x = 400 + G.power * 560;
  const y = 385 + G.power * 300;
  const zone = y < 452 ? 0 : y < 592 ? 1 : 2;
  return { x, y, zone };
}

function doCast() {
  const target = castTarget();
  G.lureX = target.x; G.lureY = target.y; G.zone = target.zone;
  G.state = 'cast'; G.castT = 0;
  sfx.cast();
}

function beginWait() {
  G.state = 'wait';
  G.waitPhase = 'approach';
  G.waitT = 0;
  G.nibbles = 2 + Math.floor(rng() * 2);
  G.biter = pickBiter(G.zone, rng, G.upgrades.lure > 0);
  G.biterX = G.lureX + (rng() < 0.5 ? -260 : 260);
  G.biterX = Math.max(320, Math.min(980, G.biterX));
  G.biterY = G.lureY + (rng() - 0.5) * 40;
  say(`${ZONES[G.zone].name} — wait for the bite…`, 2);
}

function hookAttempt() {
  if (G.waitPhase === 'bite') {
    G.fish = G.biter;
    G.fishX = G.lureX; G.fishY = G.lureY;
    G.tension = 32; G.stamina = 1;
    G.surgePhase = 'calm'; G.surgeT = 1.8 + rng() * 1.2;
    G.state = 'reel';
    sfx.hook(); sfx.splash();
    splash(G.lureX, WATER_Y, 22);
    say('HOOKED! Hold to reel — release before it snaps', 2.4);
  } else {
    sfx.plop();
    splash(G.lureX, WATER_Y, 8);
    say('Too soon — you spooked it!', 1.8);
    G.state = 'aim';
  }
}

function landFish() {
  const sp = G.fish;
  const kg = rollWeight(sp, rng);
  const coins = priceFor(sp, kg);
  const entry = G.log[sp.id];
  const isNew = entry.n === 0;
  entry.n += 1;
  entry.best = Math.max(entry.best, kg);
  G.catches += 1;
  G.coins += coins;
  G.dayCoins += coins;
  G.card = { sp, kg, coins, isNew, n: G.catches };
  G.state = 'card';
  sfx.splash(); sfx.catchJingle(sp.rarity <= 1);
  splash(300, WATER_Y, 30);
  for (let i = 0; i < 22; i++) {
    G.particles.push({
      x: 300 + (rng() - 0.5) * 160, y: WATER_Y - 40 - rng() * 90,
      vx: (rng() - 0.5) * 60, vy: 12 + rng() * 30,
      life: 1 + rng() * 0.7, age: 0, r: 2 + rng() * 2.6,
      color: sp.id === 'koi' ? 'rgba(255,210,62,' : 'rgba(255,240,190,',
    });
  }
}

function snapLine() {
  G.lost += 1;
  G.state = 'aim';
  sfx.snap(); sfx.splash();
  splash(G.fishX, WATER_Y, 18);
  say(`SNAP! The ${G.fish.name} broke the line`, 2.4);
  G.fish = null; G.tension = 0;
}

const SHOP = [
  { id: 'line', name: 'Braided Line', desc: 'tension climbs 18% slower', max: 3,
    price: (lvl) => [150, 260, 420][lvl] },
  { id: 'lure', name: 'Glow Lure', desc: 'rare fish bite far more often', max: 1,
    price: () => 140 },
  { id: 'dusk', name: 'Long Dusk', desc: '+30 seconds every day', max: 3,
    price: (lvl) => [110, 190, 300][lvl] },
];

function buy(item) {
  const lvl = G.upgrades[item.id];
  if (lvl >= item.max) { sfx.denied(); return; }
  const price = item.price(lvl);
  if (G.coins < price) { sfx.denied(); say('Not enough coins', 1.6); return; }
  G.coins -= price;
  G.upgrades[item.id] += 1;
  sfx.buy(); sfx.coin();
}

// ---------- update ----------

function update(dt) {
  G.t += dt;
  if (G.messageT > 0) G.messageT -= dt;

  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(G.t * 1.4 + f.phase) * 7 * dt;
    if (f.x > 1000) f.dir = -1;
    if (f.x < 285) f.dir = 1;
  }
  G.particles = G.particles.filter((p) => {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.bubble) p.vy += 520 * dt;
    return p.age < p.life;
  });
  G.ripples = G.ripples.filter((r) => { r.age += dt; r.r += 46 * dt; return r.age < 1.1; });

  const fishing = ['aim', 'cast', 'wait', 'reel'].includes(G.state);
  if (fishing) {
    G.dayLeft -= dt;
    if (G.dayLeft <= 0 && G.state !== 'reel') {
      G.dayLeft = 0;
      G.state = 'shop';
      say('Dusk. The lagoon closes.', 2.4);
      return;
    }
    if (G.dayLeft < 0) G.dayLeft = 0; // a hooked fish may finish after dusk
  }

  if (G.state === 'aim') {
    G.power += G.powerDir * dt * 0.85;
    if (G.power > 1) { G.power = 1; G.powerDir = -1; }
    if (G.power < 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.state === 'cast') {
    G.castT += dt / 0.75;
    if (G.castT >= 1) { sfx.plop(); splash(G.lureX, WATER_Y, 12); beginWait(); }
  } else if (G.state === 'wait') {
    G.waitT += dt;
    // The biter swims in, circles the lure, nibbles, then commits.
    const approach = Math.min(1, G.waitT / 1.3);
    const circle = Math.sin(G.t * 2.1) * 34;
    G.biterX += ((G.lureX + circle) - G.biterX) * Math.min(1, dt * 2.2);
    G.biterY += ((G.lureY + Math.cos(G.t * 2.1) * 12) - G.biterY) * Math.min(1, dt * 2.2);
    if (approach >= 1 && G.waitPhase === 'approach') {
      G.waitPhase = 'nibble'; G.waitT = 0;
    } else if (G.waitPhase === 'nibble') {
      if (G.waitT > 0.55) {
        G.waitT = 0; G.nibbles -= 1;
        sfx.nibble();
        G.ripples.push({ x: G.lureX, y: WATER_Y + 3, r: 4, age: 0 });
        if (G.nibbles <= 0) { G.waitPhase = 'bite'; sfx.bite(); splash(G.lureX, WATER_Y, 14); }
      }
    } else if (G.waitPhase === 'bite' && G.waitT > 0.95) {
      say('It slipped the hook…', 1.8);
      G.state = 'aim';
    }
  } else if (G.state === 'reel') {
    updateReel(dt);
  }
}

function updateReel(dt) {
  const sp = G.fish;
  // Surge cycle: calm → warn (flash) → surge (tension rockets if you hold).
  G.surgeT -= dt;
  if (G.surgeT <= 0) {
    if (G.surgePhase === 'calm') { G.surgePhase = 'warn'; G.surgeT = 0.55; }
    else if (G.surgePhase === 'warn') { G.surgePhase = 'surge'; G.surgeT = 0.95; sfx.surge(); bubbles(G.fishX, G.fishY, 7); }
    else { G.surgePhase = 'calm'; G.surgeT = 1.7 + rng() * 1.4; }
  }
  const tired = 0.5 + 0.5 * G.stamina;
  const strength = sp.strength * tired;
  const lineFactor = Math.pow(0.82, G.upgrades.line);

  if (G.holding) {
    const surgeBoost = G.surgePhase === 'surge' ? 30 : 0;
    G.tension += (13 + strength * 17 + surgeBoost) * lineFactor * dt;
    G.fishX -= (118 - strength * 34) * dt;
    G.stamina = Math.max(0, G.stamina - dt * 0.14);
    G.reelClickT -= dt;
    if (G.reelClickT <= 0) { G.reelClickT = 0.09; sfx.reelClick(); }
  } else {
    G.tension -= 38 * dt;
    const pull = G.surgePhase === 'surge' ? 74 : 30;
    G.fishX += strength * pull * dt;
    G.stamina = Math.min(1, G.stamina + dt * 0.03);
  }
  G.tension = Math.max(0, G.tension);
  G.fishX = Math.min(985, G.fishX);
  G.fishY += Math.sin(G.t * 5.2) * 26 * dt + (G.lureY - G.fishY) * dt * 0.7;
  if (rng() < dt * 2.2) bubbles(G.fishX - 20, G.fishY, 2);
  if (G.tension >= 100) snapLine();
  else if (G.fishX <= 302) landFish();
}

// ---------- drawing ----------

function panel(x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawLineAndLure(tip) {
  const t = G.t;
  let endX = null, endY = null, bobberDip = 0;
  if (G.state === 'cast') {
    const k = Math.min(1, G.castT);
    endX = tip.x + (G.lureX - tip.x) * k;
    endY = tip.y + (WATER_Y - tip.y) * k - Math.sin(k * Math.PI) * 130;
  } else if (G.state === 'wait') {
    endX = G.lureX; endY = G.lureY;
    bobberDip = G.waitPhase === 'bite' ? 9 : G.waitPhase === 'nibble' ? Math.max(0, Math.sin(t * 9)) * 4 : 0;
  } else if (G.state === 'reel') {
    endX = G.fishX - G.fish.size * 0.42; endY = G.fishY;
  }
  if (endX === null) return;

  // Sagging line when slack, straight and trembling when taut.
  const taut = G.state === 'reel' ? G.tension / 100 : 0.25;
  const sag = (1 - taut) * 46;
  const tremble = G.state === 'reel' && G.tension > 78 ? Math.sin(t * 55) * 2.2 : 0;
  ctx.strokeStyle = 'rgba(240,248,255,0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (G.state === 'wait') {
    // Rod to bobber on the surface, then straight down to the lure.
    ctx.quadraticCurveTo((tip.x + G.lureX) / 2, Math.min(tip.y, WATER_Y) + sag, G.lureX, WATER_Y - 4 + bobberDip);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.lureX, WATER_Y + bobberDip);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  } else {
    ctx.quadraticCurveTo((tip.x + endX) / 2 + tremble, (tip.y + endY) / 2 + sag, endX, endY);
    ctx.stroke();
  }

  if (G.state === 'wait' || G.state === 'cast') {
    const bx = G.state === 'cast' ? endX : G.lureX;
    const by = G.state === 'cast' ? endY : WATER_Y - 4 + bobberDip + Math.sin(t * 2.2 + bx * 0.045) * 2.4;
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.arc(bx, by, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff6ea';
    ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c2c54';
    ctx.fillRect(bx - 1.5, by - 15, 3, 8);
  }
  if (G.state === 'wait') {
    // The lure: a glowing grub the biter is circling.
    const glow = ctx.createRadialGradient(endX, endY, 1, endX, endY, 26);
    glow.addColorStop(0, 'rgba(255,230,150,0.95)');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(endX, endY, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(endX, endY, 7, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawAimGuide(tip) {
  if (G.state !== 'aim') return;
  const target = castTarget();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 1; i <= 11; i++) {
    const k = i / 12;
    const x = tip.x + (target.x - tip.x) * k;
    const y = tip.y + (WATER_Y - tip.y) * k - Math.sin(k * Math.PI) * (60 + G.power * 110);
    ctx.beginPath(); ctx.arc(x, y, 3.2 - k * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // Landing ring + depth tag: where you cast is who you meet.
  ctx.strokeStyle = 'rgba(255,230,150,0.95)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(target.x, WATER_Y + 4, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,150,0.4)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(target.x, WATER_Y + 8); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffe696';
  ctx.beginPath(); ctx.ellipse(target.x, target.y, 7, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,24,48,0.72)';
  const label = ZONES[target.zone].name;
  const w = ctx.measureText(label).width + 22;
  panel(target.x - w / 2, WATER_Y - 46, w, 27, 13); ctx.fill();
  ctx.fillStyle = '#ffe696';
  ctx.fillText(label, target.x, WATER_Y - 27);
  ctx.textAlign = 'left';
}

function drawHUD() {
  // Top-left: day, sun timer, catch count, coins.
  ctx.fillStyle = 'rgba(10,24,48,0.66)';
  panel(16, 14, 330, 86, 14); ctx.fill();
  ctx.fillStyle = '#ffe696';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('LAST LIGHT LAGOON', 32, 46);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#d8ecff';
  const mins = Math.max(0, Math.ceil(G.dayLeft));
  ctx.fillText(`Day ${G.day} · dusk in ${mins}s`, 32, 72);
  ctx.textAlign = 'right';
  ctx.fillText(`${G.catches} caught · 🪙 ${G.coins}`, 330, 72);
  ctx.textAlign = 'left';
  // Sun timer bar.
  const total = DAY_SECONDS + G.upgrades.dusk * 30;
  const frac = Math.max(0, Math.min(1, G.dayLeft / total));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  panel(32, 80, 298, 9, 5); ctx.fill();
  ctx.fillStyle = frac < 0.18 ? '#ff7e67' : '#ffd76e';
  if (frac > 0) { panel(32, 80, 298 * frac, 9, 5); ctx.fill(); }

  if (G.state === 'reel') drawTensionBar();
  if (G.state === 'aim') drawPowerMeter();
  if (G.state === 'wait' && G.waitPhase === 'bite') {
    const pop = 1 + Math.sin(G.t * 18) * 0.12;
    ctx.save();
    ctx.translate(G.lureX, WATER_Y - 64);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 15);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  // Context prompt, bottom centre of the water.
  const prompt = {
    title: '', aim: 'CLICK / SPACE to cast — farther is deeper',
    cast: '', wait: G.waitPhase === 'bite' ? 'NOW! CLICK / SPACE to hook!' : 'Wait for the ! — striking early spooks it',
    reel: G.tension > 76 ? 'RELEASE! The line is about to snap!' : G.surgePhase === 'surge' ? 'SURGE! Let go!' : 'HOLD mouse / SPACE to reel · release to ease tension',
    card: 'CLICK to cast again', shop: '',
  }[G.state];
  if (prompt) {
    ctx.font = '800 19px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 36;
    ctx.fillStyle = G.state === 'reel' && G.tension > 76 ? 'rgba(160,30,30,0.85)' : 'rgba(10,24,48,0.72)';
    panel(512 - w / 2, H - 52, w, 36, 18); ctx.fill();
    ctx.fillStyle = '#fff6ea';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, 512, H - 28);
    ctx.textAlign = 'left';
  }
  if (G.messageT > 0 && G.message) {
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,24,48,0.55)';
    const w = ctx.measureText(G.message).width + 40;
    panel(512 - w / 2, 118, w, 44, 14); ctx.fill();
    ctx.fillStyle = '#fff6ea';
    ctx.fillText(G.message, 512, 149);
    ctx.textAlign = 'left';
  }
  if (isMuted()) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('muted (M)', 20, H - 18);
  }
}

function drawTensionBar() {
  const x = 392, y = 22, w = 340, h = 30;
  ctx.fillStyle = 'rgba(10,24,48,0.72)';
  panel(x - 14, y - 12, w + 28, h + 58, 14); ctx.fill();
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillStyle = '#fff6ea';
  ctx.fillText(`LINE TENSION — ${G.fish.name}`, x, y + 4);
  const barY = y + 14;
  // Zones: green safe, amber straining, red snap.
  ctx.fillStyle = '#2fae6b'; panel(x, barY, w * 0.55, h, 8); ctx.fill();
  ctx.fillStyle = '#f2b63c'; ctx.fillRect(x + w * 0.55, barY, w * 0.25, h);
  ctx.fillStyle = '#e23b3b'; panel(x + w * 0.8, barY, w * 0.2, h, 8); ctx.fill();
  ctx.fillStyle = 'rgba(10,24,48,0.55)';
  const fillW = w * Math.min(1, G.tension / 100);
  if (fillW < w) ctx.fillRect(x + fillW, barY, w - fillW, h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + fillW, barY - 4); ctx.lineTo(x + fillW, barY + h + 4); ctx.stroke();
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('SAFE', x + 10, barY + 20);
  ctx.fillText('SNAP!', x + w - 52, barY + 20);
  // Fish stamina under the bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  panel(x, barY + h + 8, w, 8, 4); ctx.fill();
  ctx.fillStyle = '#57c7e3';
  if (G.stamina > 0) { panel(x, barY + h + 8, w * G.stamina, 8, 4); ctx.fill(); }
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText('fish stamina', x + w + 8, barY + h + 16);
}

function drawPowerMeter() {
  const x = 362, y = H - 108, w = 300, h = 22;
  ctx.fillStyle = 'rgba(10,24,48,0.72)';
  panel(x - 14, y - 30, w + 28, h + 48, 14); ctx.fill();
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillStyle = '#fff6ea';
  ctx.fillText('CAST POWER', x, y - 10);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2fae6b'); grad.addColorStop(0.55, '#f2b63c'); grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  panel(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = 'rgba(10,24,48,0.55)';
  const fillW = w * G.power;
  if (fillW < w) ctx.fillRect(x + fillW, y, w - fillW, h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + fillW, y - 4); ctx.lineTo(x + fillW, y + h + 4); ctx.stroke();
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText('shallows', x, y + h + 15);
  ctx.textAlign = 'right';
  ctx.fillText('THE DEEP →', x + w, y + h + 15);
  ctx.textAlign = 'left';
}

function drawLogPanel() {
  ctx.fillStyle = '#101f3d';
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(PANEL_X, 0, 4, H);
  const px = PANEL_X + 20;
  ctx.fillStyle = '#ffe696';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('CATCH LOG', px, 42);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#bfe6ff';
  const found = SPECIES.filter((s) => G.log[s.id].n > 0).length;
  ctx.fillText(`${G.catches} caught · ${found}/8 species`, px, 66);
  ctx.fillText(`🪙 ${G.coins} coins · today +${G.dayCoins}`, px, 88);

  let y = 112;
  for (const sp of SPECIES) {
    const entry = G.log[sp.id];
    const known = entry.n > 0;
    ctx.fillStyle = known ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    panel(px - 6, y - 6, 224, 62, 10); ctx.fill();
    if (known) drawFish(ctx, sp, px + 34, y + 25, 58, 1, G.t, 0);
    else drawSilhouette(ctx, sp, px + 34, y + 25, 58, 1);
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = known ? '#fff6ea' : '#5b6a84';
    ctx.fillText(known ? sp.name : '??? undiscovered', px + 72, y + 18);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = known ? '#bfe6ff' : '#46536e';
    ctx.fillText(known
      ? `×${entry.n} · best ${entry.best.toFixed(1)} kg · ~${sp.coins}🪙`
      : `${ZONES[sp.zone].name.toLowerCase()} · ~${sp.coins}🪙`, px + 72, y + 40);
    y += 70;
  }
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#7f93b8';
  ctx.fillText('Farther cast = deeper water', px, y + 12);
  ctx.fillText('= rarer, stronger fish.', px, y + 32);
  ctx.fillText('Hold to reel. Release to live.', px, y + 58);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(8,18,40,0.45)';
  ctx.fillRect(0, 0, PANEL_X, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe696';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText('LAST LIGHT', 512, 168);
  ctx.fillText('LAGOON', 512, 244);
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillStyle = '#fff6ea';
  ctx.fillText('Hold the tension. Land the legend.', 512, 292);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = '#d8ecff';
  const lines = [
    'Cast far to reach deep water — that is where the Golden Koi lives.',
    'Wait for the !, strike, then HOLD to reel while tension climbs.',
    'RELEASE before the bar hits SNAP, especially when the fish surges.',
    'Fill the catch log: 8 species, one dusk at a time.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 512, 470 + i * 32));
  const pulse = 0.75 + 0.25 * Math.sin(G.t * 4);
  ctx.fillStyle = `rgba(255,215,110,${pulse})`;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('CLICK TO FISH', 512, 648);
  ctx.textAlign = 'left';
}

function drawCard() {
  const { sp, kg, coins, isNew, n } = G.card;
  ctx.fillStyle = 'rgba(8,18,40,0.5)';
  ctx.fillRect(0, 0, PANEL_X, H);
  const x = 272, y = 190, w = 480, h = 380;
  ctx.fillStyle = '#fff6ea';
  panel(x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = sp.id === 'koi' ? '#ffd23e' : '#e07b2a';
  ctx.lineWidth = 6;
  panel(x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b8433a';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText(isNew ? '★ NEW SPECIES! ★' : `CATCH #${n}`, 512, y + 48);
  // A little tank of water for the portrait.
  const tank = ctx.createLinearGradient(0, y + 70, 0, y + 240);
  tank.addColorStop(0, '#2e9db8'); tank.addColorStop(1, '#14557f');
  ctx.fillStyle = tank;
  panel(x + 40, y + 70, w - 80, 170, 14); ctx.fill();
  drawFish(ctx, sp, 512, y + 155, Math.min(248, sp.size * 3.4), 1, G.t, 0);
  ctx.fillStyle = '#24304d';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(sp.name, 512, y + 292);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = '#5b6a84';
  ctx.fillText(`${kg.toFixed(1)} kg · from ${ZONES[sp.zone].name.toLowerCase()}`, 512, y + 326);
  ctx.fillStyle = '#c98a1b';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`+${coins} 🪙   ·   log ×${G.log[sp.id].n}`, 512, y + 362);
  ctx.textAlign = 'left';
}

function drawShop() {
  ctx.fillStyle = 'rgba(8,18,40,0.62)';
  ctx.fillRect(0, 0, PANEL_X, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe696';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(`DAY ${G.day} — THE TAKE`, 512, 108);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = '#fff6ea';
  const found = SPECIES.filter((s) => G.log[s.id].n > 0).length;
  ctx.fillText(`${G.catches} fish landed · ${G.lost} lines snapped · ${found}/8 species · today +${G.dayCoins}🪙 · purse ${G.coins}🪙`, 512, 146);
  ctx.textAlign = 'left';

  G.shopRects = [];
  SHOP.forEach((item, i) => {
    const x = 152 + i * 248, y = 196, w = 224, h = 252;
    const lvl = G.upgrades[item.id];
    const maxed = lvl >= item.max;
    const price = maxed ? null : item.price(lvl);
    const afford = !maxed && G.coins >= price;
    ctx.fillStyle = afford ? '#fff6ea' : 'rgba(240,235,225,0.82)';
    panel(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = afford ? '#ffd23e' : '#8a93a8';
    ctx.lineWidth = 4;
    panel(x, y, w, h, 16); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillStyle = '#24304d';
    ctx.fillText(item.name, x + w / 2, y + 46);
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#5b6a84';
    wrapText(item.desc, x + w / 2, y + 82, w - 34, 22);
    // Level pips.
    for (let p = 0; p < item.max; p++) {
      ctx.fillStyle = p < lvl ? '#2fae6b' : 'rgba(36,48,77,0.18)';
      ctx.beginPath(); ctx.arc(x + w / 2 + (p - (item.max - 1) / 2) * 30, y + 148, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillStyle = maxed ? '#2fae6b' : afford ? '#c98a1b' : '#b8433a';
    ctx.fillText(maxed ? 'OWNED ✓' : `${price} 🪙`, x + w / 2, y + 200);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#8a93a8';
    ctx.fillText(maxed ? '' : `click or press ${i + 1}`, x + w / 2, y + 228);
    ctx.textAlign = 'left';
    G.shopRects.push({ x, y, w, h, item });
  });

  const bx = 372, by = 500, bw = 280, bh = 62;
  ctx.fillStyle = '#2fae6b';
  panel(bx, by, bw, bh, 16); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`FISH DAY ${G.day + 1} →`, 512, by + 41);
  ctx.textAlign = 'left';
  G.shopRects.push({ x: bx, y: by, w: bw, h: bh, nextDay: true });
}

function wrapText(text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, cx, y); y += lineH; line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, y);
}

function render() {
  const dayFrac = 1 - Math.max(0, Math.min(1, G.dayLeft / (DAY_SECONDS + G.upgrades.dusk * 30)));
  drawSky(ctx, G.t, G.state === 'title' ? 0.35 : dayFrac);
  drawWater(ctx, G.t);
  for (const f of G.ambient) {
    drawFish(ctx, f.sp, f.x, f.y, f.sp.size * 0.82, f.dir, G.t + f.phase, 0, 0.92);
  }
  if (G.state === 'wait' && G.biter) {
    const dir = G.lureX >= G.biterX ? 1 : -1;
    drawFish(ctx, G.biter, G.biterX, G.biterY, G.biter.size, dir, G.t, 0);
  }
  drawDock(ctx, G.t);
  const tension = G.state === 'reel' ? G.tension : 0;
  const tip = drawAngler(ctx, G.t, tension, G.holding && G.state === 'reel');
  drawAimGuide(tip);
  drawLineAndLure(tip);
  if (G.state === 'reel' && G.fish) {
    const flash = G.surgePhase === 'warn' ? 0.22 + 0.18 * Math.sin(G.t * 26) : 0;
    drawFish(ctx, G.fish, G.fishX, G.fishY, G.fish.size * 1.25, -1, G.t * 1.7, flash);
    if (G.surgePhase === 'warn') {
      ctx.fillStyle = '#ffd23e';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SURGE!', G.fishX, G.fishY - G.fish.size * 0.85);
      ctx.textAlign = 'left';
    }
  }
  // Ripples and particles.
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${0.55 * (1 - r.age / 1.1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.fillStyle = p.color + (0.9 * (1 - p.age / p.life)) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  drawLogPanel();
  drawHUD();
  if (G.state === 'title') drawTitle();
  if (G.state === 'card') drawCard();
  if (G.state === 'shop') drawShop();
}

// ---------- input ----------

function press(x, y) {
  initSound();
  if (G.frozen) return;
  if (G.state === 'title') { startDay(); return; }
  if (G.state === 'aim') { doCast(); return; }
  if (G.state === 'wait') { hookAttempt(); return; }
  if (G.state === 'reel') { G.holding = true; return; }
  if (G.state === 'card') {
    G.state = G.dayLeft > 0 ? 'aim' : 'shop';
    return;
  }
  if (G.state === 'shop') {
    for (const r of G.shopRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.nextDay) { G.day += 1; startDay(); }
        else buy(r.item);
        return;
      }
    }
  }
}
function release() { G.holding = false; }

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  press((e.clientX - rect.left) * W / rect.width, (e.clientY - rect.top) * H / rect.height);
});
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(512, 400); }
  else if (e.code === 'KeyM') toggleMute();
  else if (G.state === 'shop' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    buy(SHOP[parseInt(e.code.slice(-1), 10) - 1]);
  } else if (e.code === 'Enter' && G.state === 'shop') { G.day += 1; startDay(); }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

// Screenshot staging (?shot=cover|bite|catch|shop) freezes a composed moment.
const shot = params.get('shot');
if (shot) stageShot(G, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
