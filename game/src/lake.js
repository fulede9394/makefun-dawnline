// The day itself: casting, waiting, the bite, the fight, and the ledger.
// Pure state + step functions; rendering and input live elsewhere.
import { BAITS, DAY, SPECIES, VIEW } from './config.js';
import { makeRandom, pickWeighted } from './random.js';

export function newDay(seed, dayNumber, wallet, ownedBaits) {
  return {
    rng: makeRandom(seed * 7919 + dayNumber * 104729),
    dayNumber, wallet, ownedBaits,
    minutes: DAY.startHour * 60,
    phase: 'aim',            // aim | charging | flying | waiting | bite | fight | caught | escaped | dusk
    aimX: 760, power: 0, powerDir: 1,
    bobber: null,            // {x, y, vx, vy, splash}
    shadows: [],             // fish silhouettes drifting under the surface
    biteTimer: 0, biteWindow: 0,
    fish: null,              // the hooked one: species, kg, value, distance, tension, surge
    log: [],                 // every catch, in order
    earned: 0, casts: 0,
    baitIndex: 0,
    message: 'Aim with the mouse, hold SPACE to charge your cast.',
    messageTimer: 0,
    clock: 0,
  };
}

export function clockLabel(day) {
  const h = Math.floor(day.minutes / 60), m = Math.floor(day.minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function say(day, text) { day.message = text; day.messageTimer = 4; }

function spawnShadows(day) {
  day.shadows = [];
  for (let i = 0; i < 7; i++) {
    day.shadows.push({
      x: 380 + day.rng() * 560, y: VIEW.waterY + 46 + day.rng() * 240,
      dir: day.rng() < 0.5 ? -1 : 1, speed: 9 + day.rng() * 16,
      size: 0.6 + day.rng() * 0.9, wobble: day.rng() * 6.28,
    });
  }
}

export function startCharge(day) {
  if (day.phase !== 'aim') return;
  day.phase = 'charging'; day.power = 0; day.powerDir = 1;
}

export function releaseCast(day) {
  if (day.phase !== 'charging') return;
  const reach = 300 + day.power * 620;
  const targetX = Math.max(420, Math.min(920, VIEW.rodTip.x + reach * ((day.aimX - VIEW.rodTip.x) / 640)));
  day.bobber = { x: VIEW.rodTip.x, y: VIEW.rodTip.y, tx: targetX, ty: VIEW.waterY + 26 + day.power * 60, t: 0, splash: 0 };
  day.phase = 'flying'; day.casts += 1;
  day.minutes += DAY.castMinutes;
  spawnShadows(day);
  say(day, 'Cast away… watch the bobber.');
}

function landBobber(day) {
  day.bobber.x = day.bobber.tx; day.bobber.y = day.bobber.ty; day.bobber.splash = 1;
  day.phase = 'waiting';
  const bait = BAITS[day.baitIndex];
  day.biteTimer = (2.2 + day.rng() * 4.5) / bait.lure;
}

export function hookFish(day) {
  if (day.phase !== 'bite') return false;
  const bait = BAITS[day.baitIndex];
  const table = SPECIES.map((s) => ({
    ...s, weight: s.weight * (s.pricePerKg >= 19 ? bait.rareBoost : 1),
  }));
  const species = pickWeighted(day.rng, table);
  const kg = species.kg[0] + day.rng() * (species.kg[1] - species.kg[0]);
  day.fish = {
    species, kg, value: Math.round(kg * species.pricePerKg),
    distance: 1, tension: 0.35, surge: 0, surgeTimer: 1 + day.rng() * 1.6,
    x: day.bobber.x, y: day.bobber.y + 30, leap: 0,
  };
  day.phase = 'fight';
  say(day, `Hooked! Hold SPACE to reel, ease off when the line screams.`);
  return true;
}

function landFish(day) {
  const f = day.fish;
  day.log.push({ name: f.species.name, kg: f.kg, value: f.value, color: f.species.color });
  day.earned += f.value; day.wallet += f.value;
  day.phase = 'caught';
  say(day, `${f.species.name}, ${f.kg.toFixed(1)} kg — sold for $${f.value}. SPACE to cast again.`);
}

function loseFish(day, why) {
  day.phase = 'escaped';
  say(day, why + ' SPACE to cast again.');
}

export function nextCast(day) {
  if (day.minutes >= DAY.endHour * 60) { day.phase = 'dusk'; return; }
  day.phase = 'aim'; day.bobber = null; day.fish = null; day.power = 0;
  say(day, 'Aim with the mouse, hold SPACE to charge your cast.');
}

export function chooseBait(day, index) {
  const bait = BAITS[index];
  if (!bait) return;
  if (!day.ownedBaits.includes(bait.id)) {
    if (day.wallet < bait.cost) { say(day, `${bait.name} costs $${bait.cost} — the lake has not paid you that much yet.`); return; }
    day.wallet -= bait.cost; day.ownedBaits.push(bait.id);
    say(day, `Bought ${bait.name} for $${bait.cost}.`);
  } else {
    say(day, `Bait: ${bait.name}.`);
  }
  day.baitIndex = index;
}

// One simulation step. `held` is whether the reel/cast button is down.
export function stepDay(day, dt, held) {
  day.clock += dt;
  if (day.messageTimer > 0) day.messageTimer -= dt;
  for (const s of day.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x < 360) s.dir = 1;
    if (s.x > 950) s.dir = -1;
    if (day.bobber && day.phase === 'waiting') {
      const pull = Math.sign(day.bobber.x - s.x);
      if (Math.abs(day.bobber.x - s.x) > 60) s.x += pull * 14 * dt;
    }
  }
  if (day.bobber && day.bobber.splash > 0) day.bobber.splash = Math.max(0, day.bobber.splash - dt * 1.4);

  switch (day.phase) {
    case 'charging':
      day.power += day.powerDir * dt * 0.85;
      if (day.power >= 1) { day.power = 1; day.powerDir = -1; }
      if (day.power <= 0) { day.power = 0; day.powerDir = 1; }
      break;
    case 'flying': {
      const b = day.bobber;
      b.t += dt * 1.5;
      const t = Math.min(1, b.t);
      b.x = VIEW.rodTip.x + (b.tx - VIEW.rodTip.x) * t;
      b.y = VIEW.rodTip.y + (b.ty - VIEW.rodTip.y) * t - Math.sin(t * Math.PI) * 150;
      if (t >= 1) landBobber(day);
      break;
    }
    case 'waiting':
      day.biteTimer -= dt;
      if (day.biteTimer <= 0) { day.phase = 'bite'; day.biteWindow = 0.85; say(day, 'BITE! Press SPACE!'); }
      break;
    case 'bite':
      day.biteWindow -= dt;
      if (day.biteWindow <= 0) loseFish(day, 'Too slow — it spat the hook.');
      break;
    case 'fight': {
      const f = day.fish;
      f.surgeTimer -= dt;
      if (f.surgeTimer <= 0) { f.surge = 0.7 + day.rng() * 0.8; f.surgeTimer = 1.1 + day.rng() * 1.8; f.leap = 1; }
      f.surge = Math.max(0, f.surge - dt * 0.9);
      f.leap = Math.max(0, f.leap - dt * 1.6);
      const pull = f.species.fight * (0.32 + f.surge * 0.55);
      if (held) {
        f.distance -= dt * (0.19 - f.surge * 0.06);
        f.tension += dt * pull * 0.8;
      } else {
        f.distance += dt * 0.03 * f.species.fight;
        f.tension -= dt * 0.6;
      }
      f.tension = Math.max(0, Math.min(1.15, f.tension));
      f.distance = Math.max(0, Math.min(1.05, f.distance));
      f.x = VIEW.dockX + 90 + f.distance * (day.bobber.x - VIEW.dockX - 90);
      f.y = VIEW.waterY + 34 + Math.sin(day.clock * 7) * 7 - f.leap * 46;
      if (f.tension >= 1.15) loseFish(day, 'SNAP! The line parted.');
      else if (f.distance >= 1.05) loseFish(day, 'It ran for the reeds and was gone.');
      else if (f.distance <= 0.02) landFish(day);
      break;
    }
  }
}

export function bestCatch(day) {
  return day.log.reduce((best, c) => (!best || c.value > best.value ? c : best), null);
}
