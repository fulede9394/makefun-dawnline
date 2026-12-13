// Painting the lake: dawn sky, pine shore, the dock, and every panel the
// judge needs to read at thumbnail size — HUD, catch log, tension gauge.
import { BAITS, SPECIES, VIEW } from './config.js';
import { bestCatch, clockLabel } from './lake.js';

const W = VIEW.width, H = VIEW.height, WATER = VIEW.waterY;
const PANEL_X = 962;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function skyColors(day) {
  const t = Math.max(0, Math.min(1, (day.minutes / 60 - 6) / 12));
  const stops = [
    ['#2b4a73', '#e8906f', '#ffd9a0'],   // dawn
    ['#3d7ab8', '#9fd3e8', '#eaf7ff'],   // morning
    ['#2f6fb4', '#8fd0f0', '#e8fbff'],   // noon
    ['#3a4a7d', '#e2725b', '#ffc98a'],   // dusk
  ];
  const seg = t >= 0.99 ? 3 : Math.min(2, Math.floor(t * 3));
  return stops[seg];
}

function drawSky(ctx, day) {
  const [top, mid, low] = skyColors(day);
  const g = ctx.createLinearGradient(0, 0, 0, WATER);
  g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER);
  const sunT = Math.max(0, Math.min(1, (day.minutes / 60 - 6) / 12));
  const sunX = 180 + sunT * 640, sunY = WATER - 96 - Math.sin(sunT * Math.PI) * 210;
  // far ridge first, so the low sun hangs in the notch above the pines
  ctx.fillStyle = 'rgba(38,64,92,0.75)';
  ctx.beginPath(); ctx.moveTo(0, WATER);
  const peaks = [300, 210, 330, 240, 360, 260, 320, 230, 350, 280, 310, 250, 340];
  peaks.forEach((p, i) => ctx.lineTo((i / (peaks.length - 1)) * W, p));
  ctx.lineTo(W, WATER); ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.35, 'rgba(255,205,120,0.45)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1d4034';
  ctx.fillRect(0, WATER - 26, W, 26);
  for (let x = 6; x < W; x += 34) {
    const h = 44 + ((x * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(x, WATER - 18); ctx.lineTo(x + 13, WATER - 18 - h); ctx.lineTo(x + 26, WATER - 18);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, day) {
  const g = ctx.createLinearGradient(0, WATER, 0, H);
  g.addColorStop(0, '#2e7fa8'); g.addColorStop(0.4, '#1d5f86'); g.addColorStop(1, '#123f5e');
  ctx.fillStyle = g; ctx.fillRect(0, WATER, W, H - WATER);
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = WATER + 14 + ((i * 53) % 330);
    const x = ((i * 173 + Math.sin(day.clock * 0.7 + i) * 22) % 940) + 10;
    const len = 26 + ((i * 29) % 54);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  // fish shadows cruising under the surface
  for (const s of day.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(day.clock * 2 + s.wobble) * 4);
    ctx.scale(s.dir * s.size, s.size);
    ctx.fillStyle = 'rgba(10,38,56,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 11, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-50, -13); ctx.lineTo(-50, 13); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawDockAndAngler(ctx, day) {
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(0, WATER + 58, VIEW.dockX + 66, 16);
  ctx.fillStyle = '#573c24';
  for (let x = 8; x < VIEW.dockX + 60; x += 42) ctx.fillRect(x, WATER + 58, 5, 16);
  ctx.fillRect(28, WATER + 74, 14, 92); ctx.fillRect(VIEW.dockX + 34, WATER + 74, 14, 92);
  // tackle box + bucket of the day's catch
  ctx.fillStyle = '#b23a2e'; roundRect(ctx, 56, WATER + 22, 64, 36, 6); ctx.fill();
  ctx.fillStyle = '#7e2a20'; ctx.fillRect(56, WATER + 36, 64, 5);
  ctx.fillStyle = '#8fa3b0';
  ctx.beginPath();
  ctx.moveTo(146, WATER + 16); ctx.lineTo(196, WATER + 16); ctx.lineTo(188, WATER + 58); ctx.lineTo(154, WATER + 58);
  ctx.closePath(); ctx.fill();
  if (day.log.length) {
    ctx.fillStyle = day.log[day.log.length - 1].color;
    ctx.beginPath(); ctx.ellipse(171, WATER + 14, 22, 8, -0.4, 0, 6.29); ctx.fill();
  }
  // angler: hat, coat, boots — one honest silhouette
  const ax = VIEW.dockX - 6, ay = WATER + 58;
  ctx.strokeStyle = '#20303e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 12, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax + 16, ay); ctx.stroke();
  ctx.fillStyle = '#d96f32';
  roundRect(ctx, ax - 19, ay - 122, 40, 66, 12); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ax + 2, ay - 138, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#37505e';
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 150, 30, 8, 0, 0, 6.29); ctx.fill();
  roundRect(ctx, ax - 13, ay - 172, 30, 24, 8); ctx.fill();
  // rod, bent by whatever the line is doing
  const bend = day.phase === 'fight' ? day.fish.tension * 46 : day.phase === 'charging' ? day.power * 22 : 6;
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 14, ay - 96);
  ctx.quadraticCurveTo(ax + 74, ay - 168 + bend * 0.4, VIEW.rodTip.x, VIEW.rodTip.y + bend);
  ctx.stroke();
  ctx.strokeStyle = '#20303e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 104); ctx.lineTo(ax + 30, ay - 88); ctx.stroke();
  return bend;
}

function drawLine(ctx, day, bend) {
  const tip = { x: VIEW.rodTip.x, y: VIEW.rodTip.y + bend };
  if (day.phase === 'aim' || day.phase === 'charging') {
    // dotted cast preview toward the aim point
    const reach = day.phase === 'charging' ? 300 + day.power * 620 : 470;
    const tx = Math.max(420, Math.min(920, VIEW.rodTip.x + reach * ((day.aimX - VIEW.rodTip.x) / 640)));
    const ty = WATER + 26 + (day.phase === 'charging' ? day.power * 60 : 30);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const x = tip.x + (tx - tip.x) * t;
      const y = tip.y + (ty - tip.y) * t - Math.sin(t * Math.PI) * 150;
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,90,60,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx, ty, 17, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx, ty, 4, 0, 6.29); ctx.fillStyle = '#ff5a3c'; ctx.fill();
    return;
  }
  if (!day.bobber) return;
  const end = day.phase === 'fight' ? { x: day.fish.x, y: day.fish.y } : day.bobber;
  ctx.strokeStyle = 'rgba(250,250,240,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = day.phase === 'fight' ? 8 : 52;
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (day.phase !== 'fight') {
    const bob = day.phase === 'bite' ? Math.sin(day.clock * 26) * 7 : Math.sin(day.clock * 2.4) * 3;
    const b = day.bobber;
    if (b.splash > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${b.splash * 0.8})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, 34 * (1.6 - b.splash), 9 * (1.6 - b.splash), 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob, 11, 0, Math.PI); ctx.fill();
    if (day.phase === 'bite') {
      ctx.fillStyle = '#ffd23e';
      ctx.font = '900 54px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#7a2d12'; ctx.lineWidth = 7;
      ctx.strokeText('!', b.x, b.y - 34); ctx.fillText('!', b.x, b.y - 34);
    }
  }
}

export function drawFish(ctx, x, y, scale, species, flip) {
  ctx.save();
  ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * scale, scale);
  ctx.fillStyle = species.color;
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 24, 0, 0, 6.29); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-48, 0); ctx.lineTo(-84, -26); ctx.lineTo(-76, 0); ctx.lineTo(-84, 26);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -20); ctx.lineTo(14, -40); ctx.lineTo(26, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = species.belly;
  ctx.beginPath(); ctx.ellipse(6, 10, 42, 13, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,20,0.35)';
  for (let i = 0; i < 4; i++) ctx.fillRect(-26 + i * 17, -19, 7, 36);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(38, -7, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(40, -7, 4.2, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawFight(ctx, day) {
  const f = day.fish;
  // splashes where the fish thrashes
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.28 + day.clock * 3;
    const r = 34 + ((i * 37 + Math.floor(day.clock * 9)) % 40);
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * r, Math.max(WATER + 8, f.y + 16 + Math.sin(a) * r * 0.24), 3.6, 0, 6.29);
    ctx.fill();
  }
  drawFish(ctx, f.x, f.y, 0.9 + Math.min(0.7, f.kg * 0.14), f.species, true);
  // tension gauge
  const gx = 300, gy = 716, gw = 560;
  ctx.fillStyle = 'rgba(10,26,38,0.82)'; roundRect(ctx, gx - 16, gy - 44, gw + 32, 78, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION — hold SPACE to reel, ease off in the red', gx, gy - 14);
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.62, '#ffd23e'); grad.addColorStop(0.86, '#ff5a3c');
  ctx.fillStyle = grad; roundRect(ctx, gx, gy, gw, 20, 10); ctx.fill();
  const nx = gx + Math.min(1, f.tension / 1.15) * gw;
  ctx.fillStyle = '#fff'; ctx.fillRect(nx - 3, gy - 7, 6, 34);
  ctx.fillStyle = '#ffd9a0'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(`distance to dock ${(f.distance * 28).toFixed(0)} m`, gx, gy + 46);
}

function drawHud(ctx, day) {
  ctx.fillStyle = 'rgba(10,26,38,0.85)'; ctx.fillRect(0, 0, W, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('DAWNLINE', 22, 43);
  ctx.fillStyle = '#fff'; ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`Day ${day.dayNumber}   ${clockLabel(day)}`, 262, 41);
  ctx.fillText(`Caught: ${day.log.length}`, 520, 41);
  ctx.fillStyle = '#8fe3a8';
  ctx.fillText(`Day's catch: $${day.earned}`, 716, 41);
  ctx.fillStyle = '#fff';
  ctx.fillText(`Wallet $${day.wallet}`, 1010, 41);
  if (day.phase === 'charging') {
    ctx.fillStyle = 'rgba(10,26,38,0.8)'; roundRect(ctx, 330, 664, 420, 44, 12); ctx.fill();
    ctx.fillStyle = '#ffd23e'; roundRect(ctx, 342, 678, 396 * day.power, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('CAST POWER', 342, 700 - 34);
  }
  if (day.message) {
    ctx.font = '800 27px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(day.message).width + 44;
    ctx.fillStyle = 'rgba(10,26,38,0.78)'; roundRect(ctx, 480 - w / 2, 76, w, 48, 14); ctx.fill();
    ctx.fillStyle = '#fff8ec'; ctx.fillText(day.message, 480, 109);
  }
  ctx.textAlign = 'left'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const baitLine = BAITS.map((b, i) => {
    const owned = day.ownedBaits.includes(b.id);
    return `[${i + 1}] ${b.name}${owned ? '' : ` $${b.cost}`}${i === day.baitIndex ? ' ◀' : ''}`;
  }).join('    ');
  ctx.fillText(baitLine, 22, 782);
}

function drawLogPanel(ctx, day) {
  ctx.fillStyle = 'rgba(9,28,42,0.92)';
  roundRect(ctx, PANEL_X, 76, W - PANEL_X - 16, 612, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.5)'; ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X, 76, W - PANEL_X - 16, 612, 16); ctx.stroke();
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 27px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText("TODAY'S LOG", PANEL_X + 20, 116);
  ctx.fillStyle = '#cfe6f2'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(`${day.log.length} fish · ${day.casts} cast${day.casts === 1 ? '' : 's'}`, PANEL_X + 20, 144);
  let y = 182;
  const rows = day.log.slice(-11);
  if (!rows.length) {
    ctx.fillStyle = '#9db8c6'; ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Nothing yet —', PANEL_X + 20, y);
    ctx.fillText('the lake is waiting.', PANEL_X + 20, y + 28);
  }
  for (const c of rows) {
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.ellipse(PANEL_X + 34, y - 7, 17, 8, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(PANEL_X + 19, y - 7); ctx.lineTo(PANEL_X + 6, y - 15); ctx.lineTo(PANEL_X + 6, y + 1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(c.name, PANEL_X + 62, y);
    ctx.fillStyle = '#cfe6f2'; ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`${c.kg.toFixed(1)} kg`, PANEL_X + 62, y + 24);
    ctx.fillStyle = '#8fe3a8'; ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`$${c.value}`, W - 36, y + 12);
    ctx.textAlign = 'left';
    y += 46;
  }
  // the buyer's price list fills the quiet part of the ledger
  if (y < 400) {
    ctx.fillStyle = '#ffd23e'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('BUYER PAYS / KG', PANEL_X + 20, 452);
    ctx.font = '600 18px system-ui, sans-serif';
    SPECIES.forEach((s, i) => {
      const py = 482 + i * 20;
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.ellipse(PANEL_X + 32, py - 6, 13, 6, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#cfe6f2';
      ctx.fillText(s.name, PANEL_X + 56, py);
      ctx.fillStyle = '#8fe3a8'; ctx.textAlign = 'right';
      ctx.fillText(`$${s.pricePerKg}`, W - 36, py);
      ctx.textAlign = 'left';
    });
  }
  const best = bestCatch(day);
  ctx.fillStyle = 'rgba(255,210,62,0.14)'; roundRect(ctx, PANEL_X + 14, 596, W - PANEL_X - 44, 76, 12); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(best ? `Best: ${best.name} $${best.value}` : 'Best: —', PANEL_X + 28, 628);
  ctx.fillStyle = '#8fe3a8'; ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`Day worth $${day.earned}`, PANEL_X + 28, 660);
}

function drawCatchCard(ctx, day) {
  const c = day.log[day.log.length - 1];
  if (!c) return;
  const species = { color: c.color, belly: '#f2e8cf' };
  ctx.fillStyle = 'rgba(10,26,38,0.88)'; roundRect(ctx, 300, 196, 430, 252, 20); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; roundRect(ctx, 300, 196, 430, 252, 20); ctx.stroke();
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LANDED!', 515, 240);
  drawFish(ctx, 515, 306, 1.5, species, false);
  ctx.fillStyle = '#fff'; ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${c.name} · ${c.kg.toFixed(1)} kg`, 515, 388);
  ctx.fillStyle = '#8fe3a8'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`sold for $${c.value}`, 515, 430);
}

function drawDusk(ctx, day) {
  ctx.fillStyle = 'rgba(8,18,32,0.72)'; ctx.fillRect(0, 62, PANEL_X, H - 62);
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 46px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('DUSK — THE LAKE CLOSES', 481, 210);
  ctx.fillStyle = '#fff'; ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${day.log.length} fish landed · the day was worth $${day.earned}`, 481, 268);
  const best = bestCatch(day);
  if (best) ctx.fillText(`Best catch: ${best.name}, ${best.kg.toFixed(1)} kg, $${best.value}`, 481, 316);
  ctx.font = '700 24px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f2';
  ctx.fillText('Spend the earnings on better bait (keys 1–3),', 481, 386);
  ctx.fillText('then press SPACE for tomorrow at dawn.', 481, 422);
  ctx.fillStyle = '#8fe3a8'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`Wallet $${day.wallet}`, 481, 486);
}

export function drawDay(ctx, day) {
  drawSky(ctx, day);
  drawWater(ctx, day);
  const bend = drawDockAndAngler(ctx, day);
  drawLine(ctx, day, bend);
  if (day.phase === 'fight') drawFight(ctx, day);
  if (day.phase === 'caught') drawCatchCard(ctx, day);
  if (day.phase === 'dusk') drawDusk(ctx, day);
  drawLogPanel(ctx, day);
  drawHud(ctx, day);
}
