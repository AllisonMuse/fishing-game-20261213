// shot-staging.js — composed, frozen moments for the entry screenshots
// (?shot=cover|bite|catch|shop). Each stages real game state and freezes
// the simulation so the render is stable; nothing here runs in normal play.
//
// The cover carries the whole brief in one frame: water, the line, a Golden
// Koi on the end of it mid-fight, the tension bar, the catch count, and the
// priced catch log — a judge should read the game at a glance.

import { SPECIES } from './species.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function seedLog(G, rows) {
  for (const [id, n, best] of rows) G.log[id] = { n, best };
}

export function stageShot(G, name) {
  G.frozen = true;
  G.t = 12.3;
  G.day = 2;
  G.dayLeft = 96;

  if (name === 'cover') {
    // Mid-fight with the Golden Koi: line taut, tension in the amber,
    // surge telegraphed, log already worth real coins.
    seedLog(G, [['minnow', 3, 0.4], ['perch', 2, 0.8], ['trout', 2, 2.1],
      ['carp', 1, 3.6], ['pike', 1, 2.9], ['eel', 1, 4.8]]);
    G.catches = 10; G.coins = 412; G.dayCoins = 188;
    G.state = 'reel';
    G.fish = byId('koi');
    G.fishX = 688; G.fishY = 618; G.lureY = 618;
    G.tension = 68; G.stamina = 0.55;
    G.surgePhase = 'warn'; G.holding = true;
    G.message = 'The Golden Koi — hold… release…';
    G.messageT = 99;
  } else if (name === 'bite') {
    // The strike moment: bobber dunked, ! up, Coral Trout on the lure.
    seedLog(G, [['minnow', 2, 0.3], ['perch', 1, 0.7], ['trout', 1, 1.8]]);
    G.catches = 4; G.coins = 96; G.dayCoins = 96;
    G.state = 'wait';
    G.waitPhase = 'bite';
    G.zone = 1;
    G.lureX = 724; G.lureY = 522;
    G.biter = byId('trout');
    G.biterX = 724; G.biterY = 528;
    G.message = '';
    G.messageT = 0;
    for (let i = 0; i < 14; i++) {
      G.particles.push({
        x: 724 + (i - 7) * 7, y: 300 - Math.abs(i - 7) * 3,
        vx: (i - 7) * 9, vy: -40 - (i % 4) * 22,
        life: 1, age: 0.25, r: 2.4, color: 'rgba(230,250,255,',
      });
    }
    G.ripples.push({ x: 724, y: 305, r: 30, age: 0.3 });
    G.ripples.push({ x: 724, y: 305, r: 52, age: 0.55 });
  } else if (name === 'catch') {
    // The counted catch: species card, weight, coins, log updated.
    seedLog(G, [['minnow', 3, 0.4], ['perch', 2, 0.8], ['trout', 2, 2.1],
      ['carp', 1, 3.6], ['pike', 1, 2.9], ['eel', 1, 4.8], ['ray', 1, 6.4]]);
    G.catches = 11; G.coins = 545; G.dayCoins = 321;
    G.state = 'card';
    G.card = { sp: byId('ray'), kg: 6.4, coins: 133, isNew: true, n: 11 };
    G.message = ''; G.messageT = 0;
  } else if (name === 'shop') {
    // Dusk: the day's take priced, and the shop that spends it.
    seedLog(G, [['minnow', 4, 0.4], ['perch', 3, 0.9], ['trout', 3, 2.2],
      ['carp', 2, 3.9], ['pike', 2, 3.1], ['eel', 1, 4.8], ['ray', 1, 6.4]]);
    G.catches = 16; G.lost = 3; G.coins = 640; G.dayCoins = 438;
    G.upgrades = { line: 1, lure: 0, dusk: 1 };
    G.dayLeft = 0;
    G.state = 'shop';
    G.message = ''; G.messageT = 0;
  }
}
