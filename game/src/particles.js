// Particles: clash sparks, shockwave rings, glass shards, embers, slash arcs.
// All positions come from the seeded RNG passed in, in a fixed call order,
// so a staged shot renders identically on every load.
import { createRandom } from './random.js';

export function createParticleStore() {
  return { sparks: [], rings: [], shards: [], embers: [], arcs: [] };
}

export function spawnClashSparks(store, rng, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 15 + rng() * 30;
    store.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed * 0.16,
      vy: Math.sin(angle) * speed * 0.16,
      life: 24 + Math.floor(rng() * 12),
      age: 0,
      size: 2 + rng() * 3,
      color: rng() < 0.5 ? '#FFFFFF' : '#FFD166',
    });
  }
}

export function spawnShockwaveRing(store, x, y, radius, alpha = 0.8) {
  store.rings.push({ x, y, radius, alpha, age: 0, life: 30, grow: 2.2 });
}

export function spawnGlassShards(store, rng, x, y, count) {
  const colors = ['#FFFFFF', '#FFD166', '#00F5D4'];
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 2 + rng() * 6;
    store.shards.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      life: 30 + Math.floor(rng() * 20),
      age: 0,
      size: 4 + rng() * 8,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 0.3,
      color: colors[Math.floor(rng() * colors.length)],
    });
  }
}

export function spawnEmbers(store, rng, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    store.embers.push({
      x: x + (rng() - 0.5) * 120,
      y: y + (rng() - 0.5) * 40,
      vx: (rng() - 0.5) * 0.4,
      vy: -(0.4 + rng() * 0.8),
      life: 50 + Math.floor(rng() * 30),
      age: 0,
      size: 2 + rng() * 3,
    });
  }
}

export function spawnSlashArc(store, x1, y1, x2, y2, color) {
  store.arcs.push({ x1, y1, x2, y2, color, age: 0, life: 18 });
}

export function updateParticles(store, rate = 1) {
  for (const p of store.sparks) { p.x += p.vx * rate; p.y += p.vy * rate; p.vy += 0.02 * rate; p.age += rate; }
  for (const r of store.rings) { r.radius += r.grow * rate; r.age += rate; }
  for (const s of store.shards) { s.x += s.vx * rate; s.y += s.vy * rate; s.vy += 0.12 * rate; s.rot += s.vr * rate; s.age += rate; }
  for (const e of store.embers) { e.x += e.vx * rate; e.y += e.vy * rate; e.age += rate; }
  for (const a of store.arcs) { a.age += rate; }
  store.sparks = store.sparks.filter((p) => p.age < p.life);
  store.rings = store.rings.filter((r) => r.age < r.life);
  store.shards = store.shards.filter((s) => s.age < s.life);
  store.embers = store.embers.filter((e) => e.age < e.life);
  store.arcs = store.arcs.filter((a) => a.age < a.life);
}

export function drawParticles(ctx, store) {
  for (const p of store.sparks) {
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  for (const r of store.rings) {
    const a = r.alpha * (1 - r.age / r.life);
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const s of store.shards) {
    const a = 1 - s.age / s.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.beginPath();
    ctx.moveTo(0, -s.size);
    ctx.lineTo(s.size * 0.7, s.size * 0.6);
    ctx.lineTo(-s.size * 0.7, s.size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const e of store.embers) {
    const a = 0.9 * (1 - e.age / e.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#FFB703';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of store.arcs) {
    const alpha = 1 - a.age / a.life;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(a.x1, a.y1);
    ctx.quadraticCurveTo((a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2 - 40, a.x2, a.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function seededShotParticles(kind, seed) {
  // Helper for tests: deterministic particle generation for a shot.
  const rng = createRandom(seed);
  const store = createParticleStore();
  if (kind === 'clash') {
    spawnClashSparks(store, rng, 512, 300, 28);
    spawnShockwaveRing(store, 512, 300, 35);
    spawnShockwaveRing(store, 512, 300, 70);
  }
  return store;
}
