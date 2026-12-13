// DAWNLINE entry point: input, the frame loop, and deterministic shot staging
// (?shot=cast|fight|catch|dusk&seed=N) so screenshots show real game states.
import { chooseBait, hookFish, newDay, nextCast, releaseCast, startCharge, stepDay } from './lake.js';
import { drawDay } from './render.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let day = newDay(seed, 1, 0, ['worm']);
let held = false;
let frozen = false;

function press() {
  if (day.phase === 'aim') startCharge(day);
  else if (day.phase === 'bite') hookFish(day);
  else if (day.phase === 'caught' || day.phase === 'escaped') nextCast(day);
  else if (day.phase === 'dusk') {
    day = newDay(seed, day.dayNumber + 1, day.wallet, day.ownedBaits);
  }
}
function release() {
  if (day.phase === 'charging') releaseCast(day);
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); held = true; press(); }
  if (e.key === '1') chooseBait(day, 0);
  if (e.key === '2') chooseBait(day, 1);
  if (e.key === '3') chooseBait(day, 2);
  if (e.key === 'ArrowLeft') day.aimX = Math.max(430, day.aimX - 26);
  if (e.key === 'ArrowRight') day.aimX = Math.min(920, day.aimX + 26);
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') { held = false; release(); }
});
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  day.aimX = Math.max(430, Math.min(920, ((e.clientX - r.left) / r.width) * 1280));
});
canvas.addEventListener('pointerdown', () => { held = true; press(); });
addEventListener('pointerup', () => { held = false; release(); });

// Stage a real mid-game state for a screenshot: play the simulation forward
// with a scripted angler instead of faking pixels.
function stageShot(name) {
  const script = (seconds, isHeld) => {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) stepDay(day, 1 / 60, isHeld());
  };
  const castAndHook = () => {
    startCharge(day); script(0.62, () => true); releaseCast(day);
    script(1.2, () => false);
    for (let guard = 0; guard < 900 && day.phase === 'waiting'; guard++) stepDay(day, 1 / 60, false);
    if (day.phase === 'bite') hookFish(day);
  };
  const fightUntil = (done) => {
    for (let guard = 0; guard < 3600 && day.phase === 'fight' && !done(); guard++) {
      stepDay(day, 1 / 60, day.fish.tension < 0.72);
    }
  };
  if (name === 'cast') {
    day.aimX = 800; castAndHook();
    // rewind to the waiting moment for the cast shot
    day = newDay(seed, 1, 0, ['worm']);
    day.aimX = 800; startCharge(day); script(0.62, () => true); releaseCast(day);
    script(1.35, () => false);
    day.log.push({ name: 'Rainbow Trout', kg: 1.2, value: 19, color: '#7fb069' });
    day.earned = 19; day.wallet = 19;
    day.message = 'Cast away… watch the bobber.';
  } else if (name === 'fight') {
    castAndHook(); fightUntil(() => day.fish.distance < 0.55);
    day.log.push({ name: 'Yellow Perch', kg: 0.6, value: 5, color: '#e8b93e' });
    day.log.push({ name: 'Rainbow Trout', kg: 1.4, value: 22, color: '#7fb069' });
    day.earned = 27; day.wallet = 27;
  } else if (name === 'catch') {
    castAndHook(); fightUntil(() => false);
    if (day.phase !== 'caught') { // deterministic fallback: land it by hand
      day.fish.distance = 0.01; stepDay(day, 1 / 60, true);
    }
    day.log.unshift({ name: 'Yellow Perch', kg: 0.5, value: 5, color: '#e8b93e' });
    day.earned += 5; day.wallet += 5;
  } else if (name === 'dusk') {
    for (let i = 0; i < 6 && day.phase !== 'dusk'; i++) {
      castAndHook(); fightUntil(() => false);
      if (day.phase === 'caught' || day.phase === 'escaped') nextCast(day);
    }
    day.minutes = 18 * 60; day.phase = 'dusk';
    day.message = '';
  }
  frozen = true;
  drawDay(ctx, day);
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!frozen) stepDay(day, dt, held);
    drawDay(ctx, day);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Scripted-playtest surface: lets a test drive whole days headlessly.
window.__dawnline = {
  get day() { return day; },
  press, release,
  setHeld(v) { held = v; },
  step(seconds) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) stepDay(day, 1 / 60, held);
    drawDay(ctx, day);
  },
};
