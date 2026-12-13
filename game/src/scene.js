// scene.js — the lagoon at last light: sunset sky, layered hills, a wooden
// dock, the angler, and the cross-section water the fish swim in. Everything
// is painted each frame from gradients and shapes; `t` is seconds.

export const W = 1280;
export const H = 800;
export const PANEL_X = 1024;      // the catch log lives right of this line
export const WATER_Y = 302;       // the surface
export const DOCK_END = 258;      // where the planks stop
export const ANGLER_X = 188;

export function drawSky(ctx, t, dayFrac) {
  // dayFrac 0 = late afternoon, 1 = dusk. The sky deepens as the day runs out.
  const top = mix([64, 110, 190], [38, 42, 96], dayFrac);
  const mid = mix([255, 166, 88], [214, 92, 110], dayFrac);
  const low = mix([255, 214, 140], [255, 150, 105], dayFrac);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, css(top));
  g.addColorStop(0.62, css(mid));
  g.addColorStop(1, css(low));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_X, WATER_Y);

  // Sun sinking toward the water, with a halo.
  const sunX = 760, sunY = 120 + dayFrac * 140, sunR = 46;
  const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 4.2);
  halo.addColorStop(0, 'rgba(255,220,150,0.55)');
  halo.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.82, 0, Math.PI * 2); ctx.fill();

  // Clouds: flat rounded bands drifting slowly.
  ctx.fillStyle = 'rgba(255,235,220,0.75)';
  cloud(ctx, 180 + (t * 4) % 40, 74, 1.1);
  cloud(ctx, 520 - (t * 3) % 30, 52, 0.8);
  cloud(ctx, 905 + (t * 5) % 36, 96, 0.95);
  ctx.fillStyle = 'rgba(120,70,110,0.35)';
  cloud(ctx, 340, 132, 0.7);
  cloud(ctx, 660, 158, 0.6);

  // Birds, far off.
  ctx.strokeStyle = 'rgba(40,36,70,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = 420 + i * 56 + Math.sin(t * 0.4 + i) * 8;
    const by = 92 + (i % 3) * 22 + Math.cos(t * 0.7 + i * 1.7) * 4;
    const flap = Math.sin(t * 6 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }

  // Hills: two silhouettes, the far one hazier.
  hill(ctx, 'rgba(96,74,140,0.55)', 238, [[0, 30], [180, -38], [360, 6], [560, -52], [760, -8], [1024, -30]]);
  hill(ctx, 'rgba(52,52,102,0.85)', 292, [[0, 6], [220, -34], [430, 2], [640, -26], [850, 4], [1024, -16]]);

  // A lighthouse on the far point, lamp blinking on as dusk falls.
  const lx = 968, ly = 262;
  ctx.fillStyle = '#e8e2f2';
  ctx.beginPath();
  ctx.moveTo(lx - 9, ly); ctx.lineTo(lx - 6, ly - 52); ctx.lineTo(lx + 6, ly - 52); ctx.lineTo(lx + 9, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.fillRect(lx - 7.5, ly - 40, 15, 9);
  ctx.fillRect(lx - 8.5, ly - 20, 17, 9);
  ctx.fillStyle = '#2c2c54';
  ctx.fillRect(lx - 7, ly - 62, 14, 10);
  if (dayFrac > 0.35 && Math.sin(t * 1.6) > -0.2) {
    const beam = ctx.createRadialGradient(lx, ly - 57, 2, lx, ly - 57, 60);
    beam.addColorStop(0, 'rgba(255,240,170,0.95)');
    beam.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.arc(lx, ly - 57, 60, 0, Math.PI * 2); ctx.fill();
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 38 * s, y + 5 * s, 40 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 42 * s, y + 6 * s, 44 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hill(ctx, color, baseY, pts) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (const [x, dy] of pts) ctx.lineTo(x, baseY + dy);
  ctx.lineTo(PANEL_X, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, t) {
  // Cross-section: bright at the surface, abyssal at the bottom.
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#2e9db8');
  g.addColorStop(0.28, '#1d7fa8');
  g.addColorStop(0.62, '#14557f');
  g.addColorStop(1, '#0a2c52');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);

  // Sun glitter path under the sun.
  const glitter = ctx.createLinearGradient(640, WATER_Y, 880, WATER_Y);
  glitter.addColorStop(0, 'rgba(255,200,110,0)');
  glitter.addColorStop(0.5, 'rgba(255,200,110,0.20)');
  glitter.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = glitter;
  ctx.fillRect(640, WATER_Y, 240, 190);

  // God rays slanting down.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#cfeeff';
  for (let i = 0; i < 6; i++) {
    const rx = 300 + i * 130 + Math.sin(t * 0.3 + i * 2) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 34, WATER_Y);
    ctx.lineTo(rx - 60, H);
    ctx.lineTo(rx - 130, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Depth zone bands, faintly labelled at the right edge of the water.
  zoneBand(ctx, 452, 'MIDWATER');
  zoneBand(ctx, 592, 'THE DEEP');

  // Sandy floor with rocks and shells.
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(260, H - 34, 520, H - 22);
  ctx.quadraticCurveTo(780, H - 38, PANEL_X, H - 18);
  ctx.lineTo(PANEL_X, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,70,40,0.35)';
  for (const [rx, ry, rr] of [[120, 782, 16], [430, 788, 12], [700, 780, 19], [920, 786, 13]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Kelp and reeds swaying from the floor.
  for (let i = 0; i < 9; i++) {
    const kx = 60 + i * 118 + (i % 3) * 22;
    kelp(ctx, kx, H - 16, 90 + (i % 4) * 34, t + i * 1.7, i % 2 ? '#1e7a5e' : '#27a06b');
  }

  // Surface: a bright wavy line with foam flecks.
  ctx.strokeStyle = 'rgba(230,250,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_X; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.045 + t * 2.2) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const fx = ((i * 173 + t * 26) % PANEL_X);
    const fy = WATER_Y + 6 + (i % 4) * 5;
    ctx.fillRect(fx, fy, 14 + (i % 3) * 7, 2);
  }
}

function zoneBand(ctx, y, label) {
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 9]);
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PANEL_X, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(220,245,255,0.4)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(label, PANEL_X - 12, y - 7);
  ctx.textAlign = 'left';
}

function kelp(ctx, x, baseY, height, t, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  const sway = Math.sin(t * 1.3) * 16;
  ctx.quadraticCurveTo(x + sway * 0.4, baseY - height * 0.55, x + sway, baseY - height);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x + 9, baseY);
  ctx.quadraticCurveTo(x + 9 - sway * 0.3, baseY - height * 0.4, x + 9 - sway * 0.7, baseY - height * 0.72);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function drawDock(ctx, t) {
  // Posts going into the water.
  ctx.fillStyle = '#5d4028';
  for (const px of [36, 128, 222]) {
    ctx.fillRect(px, WATER_Y - 6, 15, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px, WATER_Y + 2, 15, 5);
    ctx.fillStyle = '#5d4028';
  }
  // Planks.
  for (let i = 0; i < 7; i++) {
    const px = i * 38;
    ctx.fillStyle = i % 2 ? '#8a5f36' : '#96693c';
    ctx.fillRect(px, WATER_Y - 16, 36, 13);
    ctx.fillStyle = 'rgba(60,38,18,0.5)';
    ctx.fillRect(px + 4, WATER_Y - 12, 3, 3);
    ctx.fillRect(px + 28, WATER_Y - 12, 3, 3);
  }
  ctx.fillStyle = '#6e4a29';
  ctx.fillRect(0, WATER_Y - 3, DOCK_END, 6);

  // A bucket, a lantern, and a coiled rope: the angler's kit.
  ctx.fillStyle = '#b8433a';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 16); ctx.lineTo(102, WATER_Y - 46); ctx.lineTo(132, WATER_Y - 46); ctx.lineTo(138, WATER_Y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f322b';
  ctx.fillRect(100, WATER_Y - 50, 34, 6);
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(52, WATER_Y - 20, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(52, WATER_Y - 25, 12, 4.5, 0, 0, Math.PI * 2); ctx.stroke();

  const flicker = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
  const lg = ctx.createRadialGradient(238, WATER_Y - 44, 3, 238, WATER_Y - 44, 52);
  lg.addColorStop(0, `rgba(255,214,120,${0.75 * flicker})`);
  lg.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(238, WATER_Y - 44, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2c54';
  ctx.fillRect(231, WATER_Y - 58, 14, 30);
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(234, WATER_Y - 53, 8, 19);
}

// The angler: hat, coat, and a rod that bends with line tension.
// Returns the rod tip position, where the line begins.
export function drawAngler(ctx, t, tension, holding) {
  const x = ANGLER_X, feet = WATER_Y - 16;
  const lean = tension / 100 * 9 + (holding ? 3 : 0);
  const bob = Math.sin(t * 1.8) * 1.6;

  // Legs and boots.
  ctx.strokeStyle = '#31456e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 2, feet - 52); ctx.lineTo(x - 13, feet - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, feet - 52); ctx.lineTo(x + 16, feet - 2); ctx.stroke();
  ctx.fillStyle = '#24304d';
  ctx.fillRect(x - 22, feet - 6, 17, 7);
  ctx.fillRect(x + 9, feet - 6, 17, 7);

  // Coat.
  ctx.fillStyle = '#e07b2a';
  ctx.beginPath();
  ctx.moveTo(x - 17, feet - 46);
  ctx.quadraticCurveTo(x - 20 + lean * 0.4, feet - 96 + bob, x - 6 + lean, feet - 108 + bob);
  ctx.lineTo(x + 15 + lean, feet - 104 + bob);
  ctx.quadraticCurveTo(x + 21, feet - 70, x + 17, feet - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9641f';
  ctx.fillRect(x - 17, feet - 52, 34, 7);

  // Head, scarf, wide hat.
  const hx = x + 4 + lean, hy = feet - 122 + bob;
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31456e';
  ctx.beginPath(); ctx.arc(hx + 6, hy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8433a';
  ctx.fillRect(hx - 13, hy + 10, 26, 8);
  ctx.beginPath();
  ctx.moveTo(hx - 13, hy + 14); ctx.lineTo(hx - 24 - Math.sin(t * 3) * 3, hy + 30); ctx.lineTo(hx - 8, hy + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(hx, hy - 9, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 1, hy - 16, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8433a';
  ctx.fillRect(hx - 15, hy - 13, 29, 4);

  // Arms to the rod grip; rod bends toward the water as tension climbs.
  const gripX = x + 30 + lean, gripY = feet - 84 + bob;
  ctx.strokeStyle = '#e07b2a';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 12 + lean, feet - 98 + bob); ctx.lineTo(gripX - 6, gripY + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 + lean, feet - 92 + bob); ctx.lineTo(gripX + 12, gripY - 8); ctx.stroke();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();

  const bend = tension / 100;
  const tipX = gripX + 118 - bend * 34;
  const tipY = gripY - 96 + bend * 58;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 14);
  ctx.quadraticCurveTo(gripX + 62, gripY - 62 + bend * 16, tipX, tipY);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#9aa7bd';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 10, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b6a84';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 10, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'butt';
  return { x: tipX, y: tipY };
}

function mix(a, b, f) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * f));
}
function css([r, g, b]) { return `rgb(${r},${g},${b})`; }
