// fish-art.js — every fish is drawn from vectors, no images. One painter,
// eight patterns. `dir` is +1 facing right, -1 facing left; `t` animates the
// tail wag; `flash` (0..1) whitens the fish as a surge telegraph.

function bodyPath(ctx, s) {
  // s = half-length. A plump teardrop: nose at +s, tail joint at -0.72s.
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.bezierCurveTo(s * 0.55, -s * 0.52, -s * 0.25, -s * 0.5, -s * 0.72, -s * 0.14);
  ctx.lineTo(-s * 0.72, s * 0.14);
  ctx.bezierCurveTo(-s * 0.25, s * 0.5, s * 0.55, s * 0.52, s, 0);
  ctx.closePath();
}

export function drawFish(ctx, sp, x, y, size, dir, t, flash = 0, alpha = 1) {
  const s = size / 2;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wag * 0.35);

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-s * 0.7, 0);
  ctx.rotate(wag);
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-s * 0.62, -s * 0.52);
  ctx.quadraticCurveTo(-s * 0.34, 0, -s * 0.62, s * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(s * 0.25, -s * 0.42);
  ctx.quadraticCurveTo(-s * 0.1, -s * 0.78, -s * 0.45, -s * 0.38);
  ctx.quadraticCurveTo(-s * 0.05, -s * 0.3, s * 0.25, -s * 0.42);
  ctx.fill();

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.72, sp.body);
  grad.addColorStop(1, sp.belly);
  bodyPath(ctx, s);
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  bodyPath(ctx, s);
  ctx.clip();
  drawPattern(ctx, sp, s, t);
  ctx.restore();

  // Pectoral fin.
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.ellipse(s * 0.18, s * 0.22, s * 0.3, s * 0.13, 0.7 + wag, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Gill curve + eye + mouth.
  ctx.strokeStyle = 'rgba(20,30,50,0.35)';
  ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.beginPath();
  ctx.arc(s * 0.42, 0, s * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(s * 0.66, -s * 0.14, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.14, s * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,50,0.55)';
  ctx.beginPath(); ctx.arc(s * 0.92, s * 0.08, s * 0.12, 0.4, 2.2); ctx.stroke();

  if (flash > 0) {
    bodyPath(ctx, s);
    ctx.fillStyle = `rgba(255,255,255,${flash * 0.75})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, s, t) {
  ctx.fillStyle = sp.fin;
  ctx.strokeStyle = sp.fin;
  if (sp.pattern === 'stripe') {
    ctx.globalAlpha *= 0.8;
    ctx.fillRect(-s, -s * 0.09, s * 2, s * 0.18);
  } else if (sp.pattern === 'bars') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 4; i++) {
      const bx = s * 0.45 - i * s * 0.34;
      ctx.beginPath();
      ctx.ellipse(bx, 0, s * 0.09, s * 0.55, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha *= 0.7;
    const spots = [[0.3, -0.2], [0.05, 0.12], [-0.25, -0.15], [-0.45, 0.18], [0.5, 0.15], [-0.05, -0.32]];
    for (const [px, py] of spots) {
      ctx.beginPath(); ctx.arc(px * s, py * s, s * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth = Math.max(1.2, s * 0.04);
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(s * 0.5 - i * s * 0.28, row * s * 0.3, s * 0.17, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    // The crown: three points on the head.
    ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 2);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(s * 0.38, -s * 0.44);
    ctx.lineTo(s * 0.44, -s * 0.72); ctx.lineTo(s * 0.56, -s * 0.5);
    ctx.lineTo(s * 0.68, -s * 0.76); ctx.lineTo(s * 0.78, -s * 0.42);
    ctx.closePath(); ctx.fill();
  } else if (sp.pattern === 'glow') {
    // Lantern dots along the flank, pulsing.
    const pulse = 0.65 + 0.35 * Math.sin(t * 4);
    for (let i = 0; i < 5; i++) {
      const gx = s * 0.45 - i * s * 0.26;
      const r = s * 0.11 * pulse;
      const g = ctx.createRadialGradient(gx, s * 0.05, 0, gx, s * 0.05, r * 2.4);
      g.addColorStop(0, 'rgba(190,255,240,0.95)');
      g.addColorStop(1, 'rgba(120,255,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, s * 0.05, r * 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'eel') {
    ctx.globalAlpha *= 0.45;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(s * 0.55 - i * s * 0.24, 0, s * 0.05, s * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'ray') {
    ctx.globalAlpha *= 0.65;
    ctx.fillStyle = '#e6dcff';
    const dots = [[0.2, -0.25], [-0.1, 0.05], [-0.4, -0.2], [0.45, 0.1], [-0.25, 0.3]];
    for (const [px, py] of dots) {
      ctx.beginPath(); ctx.arc(px * s, py * s, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'koi') {
    // White-and-gold patches plus whiskers: the legend reads at a glance.
    ctx.fillStyle = 'rgba(255,250,230,0.9)';
    const patches = [[0.35, -0.18, 0.3], [-0.15, 0.15, 0.36], [-0.5, -0.1, 0.24]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath(); ctx.ellipse(px * s, py * s, pr * s, pr * s * 0.62, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#f08c1e';
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    ctx.beginPath(); ctx.moveTo(s * 0.95, s * 0.12); ctx.quadraticCurveTo(s * 1.2, s * 0.3, s * 1.12, s * 0.48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.95, -s * 0.05); ctx.quadraticCurveTo(s * 1.22, -s * 0.14, s * 1.18, -s * 0.34); ctx.stroke();
  }
}

// A dark silhouette for undiscovered log entries.
export function drawSilhouette(ctx, sp, x, y, size, dir = 1) {
  const ghost = { ...sp, body: '#2a3a5c', belly: '#2a3a5c', fin: '#22304e', pattern: 'none' };
  drawFish(ctx, ghost, x, y, size, dir, 0, 0, 0.9);
}
