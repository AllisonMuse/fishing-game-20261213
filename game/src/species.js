// species.js — the lagoon's eight fish. Depth zone decides who can bite:
// 0 = shallows (short cast), 1 = midwater, 2 = the deep (long cast).
// strength drives how fast line tension climbs while you reel and how hard
// the fish pulls back when you let go. coins is the base price at the log.

export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', zone: 0, strength: 0.25, coins: 8,
    kg: [0.1, 0.4], size: 34, body: '#9fd8c9', belly: '#e8fff4', fin: '#4fae97',
    pattern: 'stripe', rarity: 5 },
  { id: 'perch', name: 'Sun Perch', zone: 0, strength: 0.45, coins: 14,
    kg: [0.3, 0.9], size: 46, body: '#ffb347', belly: '#ffe9b8', fin: '#e07b2a',
    pattern: 'bars', rarity: 4 },
  { id: 'trout', name: 'Coral Trout', zone: 1, strength: 0.7, coins: 30,
    kg: [0.8, 2.2], size: 58, body: '#ff7e67', belly: '#ffd9c9', fin: '#c94f42',
    pattern: 'spots', rarity: 4 },
  { id: 'carp', name: 'Crown Carp', zone: 1, strength: 0.9, coins: 48,
    kg: [1.5, 4.0], size: 68, body: '#c98bd9', belly: '#f3ddff', fin: '#8e5bb5',
    pattern: 'scales', rarity: 3 },
  { id: 'pike', name: 'Lantern Pike', zone: 1, strength: 1.05, coins: 62,
    kg: [1.2, 3.4], size: 76, body: '#57c7e3', belly: '#d8f6ff', fin: '#2b7fa3',
    pattern: 'glow', rarity: 2 },
  { id: 'eel', name: 'Abyss Eel', zone: 2, strength: 1.2, coins: 85,
    kg: [2.0, 5.5], size: 88, body: '#3d5a99', belly: '#9db8e8', fin: '#24365e',
    pattern: 'eel', rarity: 3 },
  { id: 'ray', name: 'Velvet Ray', zone: 2, strength: 1.35, coins: 130,
    kg: [3.0, 8.0], size: 96, body: '#7a5fd0', belly: '#cfc2ff', fin: '#543d99',
    pattern: 'ray', rarity: 2 },
  { id: 'koi', name: 'Golden Koi', zone: 2, strength: 1.6, coins: 300,
    kg: [2.5, 6.0], size: 84, body: '#ffd23e', belly: '#fff3b0', fin: '#f08c1e',
    pattern: 'koi', rarity: 1 },
];

export const ZONES = [
  { name: 'SHALLOWS', hint: 'minnows & perch · easy tension' },
  { name: 'MIDWATER', hint: 'trout, carp & pike · real fights' },
  { name: 'THE DEEP', hint: 'eel, ray… and the Golden Koi' },
];

// Pick who bites at a depth zone. Rarity is the weight; a glow lure
// (shop upgrade) doubles the weight of the rarest fish in the zone.
export function pickBiter(zone, rng, glowLure) {
  const pool = SPECIES.filter((s) => s.zone === zone);
  let total = 0;
  const weights = pool.map((s) => {
    let w = s.rarity;
    if (glowLure && s.rarity <= 2) w *= 2.2;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(sp, rng) {
  const [lo, hi] = sp.kg;
  // Skew small: most fish are ordinary, a few are the story you tell.
  const t = Math.pow(rng(), 1.6);
  return lo + (hi - lo) * t;
}

export function priceFor(sp, kg) {
  const [lo, hi] = sp.kg;
  const frac = (kg - lo) / (hi - lo);
  return Math.round(sp.coins * (0.7 + frac * 0.9));
}
