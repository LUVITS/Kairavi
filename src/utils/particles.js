/**
 * Nocturne Emerald & Champagne Velvet Canvas Particle & Physics Helpers
 */

export const PARTY_PALETTE = [
  '#F4CE86', // Champagne Gold
  '#F29F9E', // Rose Blush
  '#F49C74', // Warm Apricot Coral
  '#7CE0C3', // Seafoam Mist
  '#F7E7CE', // Pearl Cream
  '#FFF8F0', // Warm Ivory
];

export const GOLD_PALETTE = ['#FFF8F0', '#FAE3B4', '#F4CE86', '#F49C74', '#F29F9E'];

export function createStars(width, height, count) {
  const stars = [];
  const tints = ['#FFF8F0', '#F4CE86', '#7CE0C3', '#F29F9E', '#F7E7CE', '#F49C74'];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.65 + Math.random() * 1.85,
      baseAlpha: 0.32 + Math.random() * 0.68,
      twinkleSpeed: 0.7 + Math.random() * 2.2,
      twinklePhase: Math.random() * Math.PI * 2,
      tint: tints[i % tints.length],
    });
  }
  return stars;
}

export function createConfettiBurst(x, y, count = 48, palette = PARTY_PALETTE) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.6 + Math.random() * 7.2;
    const isRibbon = i % 3 === 0;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.8,
      size: isRibbon ? 7 + Math.random() * 5.5 : 3.2 + Math.random() * 3.8,
      isRibbon,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      gravity: 0.14 + Math.random() * 0.06,
      drag: 0.982,
      alpha: 1,
      decay: 0.011 + Math.random() * 0.009,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  }
  return particles;
}

export function createHeartBurst(x, y, count = 20) {
  const hearts = [];
  const colors = ['#F29F9E', '#F49C74', '#F4CE86', '#7CE0C3', '#FFF8F0'];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const speed = 1.7 + Math.random() * 4.0;
    hearts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.3,
      size: 6.5 + Math.random() * 8.5,
      alpha: 1,
      decay: 0.01 + Math.random() * 0.008,
      color: colors[i % colors.length],
      wobble: Math.random() * Math.PI * 2,
    });
  }
  return hearts;
}

export function drawHeartShape(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(0, topCurveHeight);
  ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurveHeight);
  ctx.bezierCurveTo(-size / 2, (size + topCurveHeight) / 2, 0, size * 0.85, 0, size);
  ctx.bezierCurveTo(0, size * 0.85, size / 2, (size + topCurveHeight) / 2, size / 2, topCurveHeight);
  ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFourPointStar(ctx, x, y, outerRadius, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  const inner = outerRadius * 0.28;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerRadius : inner;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createFireworkBurst(x, y, palette = PARTY_PALETTE, count = 68) {
  const sparks = [];
  const mainColor = palette[Math.floor(Math.random() * palette.length)];
  const secondaryColor = palette[Math.floor(Math.random() * palette.length)];
  const accentColor = palette[Math.floor(Math.random() * palette.length)];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const speed = 1.8 + Math.random() * 5.0;
    sparks.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 0.048,
      drag: 0.968,
      alpha: 1,
      decay: 0.011 + Math.random() * 0.012,
      color: i % 3 === 0 ? mainColor : i % 3 === 1 ? secondaryColor : accentColor,
      size: 1.7 + Math.random() * 1.9,
    });
  }
  return sparks;
}

export function setupHiDPICanvas(canvas, maxDpr = 2) {
  if (!canvas) return { width: 0, height: 0, dpr: 1 };
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { width: w, height: h, dpr, ctx };
}
