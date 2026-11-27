// Every pixel of Sky Courier: dawn sky, sea, islands, the courier plane,
// target rings, storms and the instrument HUD. One style throughout — warm
// dawn light, teal sea, green islands, cream-and-orange plane.
import { VIEW, WORLD } from './config.js';
import { planeAltitudeFt, planeSpeedKts, planeHeadingDeg } from './physics.js';
import { groundHeightAt } from './world.js';

const SKY_TOP = '#1d2f66';
const SKY_MID = '#4a6fae';
const SKY_HORIZON = '#f7b267';
const SEA_DEEP = '#0e4d6b';
const SEA_LIGHT = '#2a8aa8';
const SAND = '#e8d29a';
const GRASS = '#3f8f4f';
const GRASS_DARK = '#2f7038';
const PLANE_BODY = '#f5efe0';
const PLANE_STRIPE = '#e8641c';
const PLANE_TAIL = '#14506e';
const HUD_BG = 'rgba(8, 20, 38, 0.72)';
const HUD_CYAN = '#7fe7ff';
const HUD_AMBER = '#ffc357';
const HUD_GREEN = '#8dff9a';
const HUD_RED = '#ff6b5e';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, camX, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.55, SKY_MID);
  g.addColorStop(0.85, SKY_HORIZON);
  g.addColorStop(1, '#f2a35e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low sun with a warm glow, fixed to the sky (not the world).
  const sunX = 1020;
  const sunY = 190 + Math.sin(time * 0.08) * 4;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 196, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Distant mountain silhouettes, parallaxed against the camera. Peak
  // heights vary per ridge segment (a deterministic hash of the segment
  // index), so the range reads as real terrain instead of one triangle
  // stamped four times.
  const ridgeHash = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  ctx.fillStyle = 'rgba(38, 58, 110, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  const base = -((camX * 0.25) % 640);
  const period0 = Math.floor((camX * 0.25) / 640);
  for (let i = -1; i < 4; i++) {
    const x = base + i * 640;
    const p = period0 + i;
    ctx.lineTo(x + 120, 300 + ridgeHash(p) * 70);
    ctx.lineTo(x + 260, 430 - ridgeHash(p + 7) * 50);
    ctx.lineTo(x + 380, 320 + ridgeHash(p + 13) * 60);
    ctx.lineTo(x + 520, 470);
  }
  ctx.lineTo(VIEW.width, 470);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  // A nearer ridge, darker and lower, for depth between the far range
  // and the sea.
  ctx.fillStyle = 'rgba(28, 44, 88, 0.7)';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  const base2 = -((camX * 0.4) % 430);
  const period1 = Math.floor((camX * 0.4) / 430);
  for (let i = -1; i < 5; i++) {
    const x = base2 + i * 430;
    const p = period1 + i;
    ctx.lineTo(x + 90, 400 + ridgeHash(p + 21) * 45);
    ctx.lineTo(x + 210, 460 - ridgeHash(p + 29) * 30);
    ctx.lineTo(x + 330, 520);
  }
  ctx.lineTo(VIEW.width, 520);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

function drawSea(ctx, camX, time) {
  const g = ctx.createLinearGradient(0, WORLD.seaLevel, 0, VIEW.height);
  g.addColorStop(0, SEA_LIGHT);
  g.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = g;
  ctx.fillRect(0, WORLD.seaLevel, VIEW.width, VIEW.height - WORLD.seaLevel);
  // Sun glitter on the water.
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = WORLD.seaLevel + 12 + i * 10;
    const wob = Math.sin(time * 1.4 + i * 1.7) * 14;
    const cx = 1020 + wob - camX * 0.05;
    const w = 26 + i * 9;
    ctx.beginPath();
    ctx.moveTo(cx - w, y);
    ctx.lineTo(cx + w, y);
    ctx.stroke();
  }
  // Wave lines drifting with the world.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    const wx = ((i * 317 + camX * 0.6) % (VIEW.width + 120)) - 60;
    const wy = WORLD.seaLevel + 8 + ((i * 53) % 88);
    const ph = time * 0.9 + i;
    ctx.beginPath();
    ctx.moveTo(wx - 26, wy + Math.sin(ph) * 2);
    ctx.quadraticCurveTo(wx, wy - 4 + Math.sin(ph) * 2, wx + 26, wy + Math.sin(ph) * 2);
    ctx.stroke();
  }
}

function drawPalm(ctx, x, y, h, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -h * 0.6, 0, -h);
  ctx.stroke();
  ctx.strokeStyle = '#2f8f46';
  ctx.lineWidth = 3;
  for (let f = 0; f < 5; f++) {
    const a = -Math.PI * (0.15 + f * 0.18);
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(Math.cos(a) * 16, -h + Math.sin(a) * 14, Math.cos(a) * 26, -h + Math.sin(a) * 22 + 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.arc(-4, -h + 2, 3, 0, Math.PI * 2);
  ctx.arc(4, -h + 3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIslands(ctx, world, camX) {
  for (const island of world.islands) {
    const x0 = island.cx - island.halfWidth - camX;
    const x1 = island.cx + island.halfWidth - camX;
    if (x1 < -50 || x0 > VIEW.width + 50) continue;
    // Sand beach, then grass hill.
    ctx.fillStyle = SAND;
    ctx.beginPath();
    ctx.moveTo(x0, WORLD.seaLevel);
    for (let x = island.cx - island.halfWidth; x <= island.cx + island.halfWidth; x += 24) {
      ctx.lineTo(x - camX, groundHeightAt(world, x) + 4);
    }
    ctx.lineTo(x1, WORLD.seaLevel);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = GRASS;
    ctx.beginPath();
    ctx.moveTo(x0 + 14, WORLD.seaLevel);
    for (let x = island.cx - island.halfWidth + 14; x <= island.cx + island.halfWidth - 14; x += 24) {
      ctx.lineTo(x - camX, groundHeightAt(world, x));
    }
    ctx.lineTo(x1 - 14, WORLD.seaLevel);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = GRASS_DARK;
    ctx.beginPath();
    ctx.moveTo(x0 + 40, WORLD.seaLevel);
    for (let x = island.cx - island.halfWidth + 40; x <= island.cx + island.halfWidth - 40; x += 30) {
      const gy = groundHeightAt(world, x);
      ctx.lineTo(x - camX, gy + 10);
    }
    ctx.lineTo(x1 - 40, WORLD.seaLevel);
    ctx.closePath();
    ctx.fill();
    // Palm trees.
    for (const tree of island.trees) {
      const ty = groundHeightAt(world, tree.x);
      drawPalm(ctx, tree.x - camX, ty, tree.h, tree.lean);
    }
    // A couple of island huts for scale.
    const hutX = island.cx + island.halfWidth * 0.55 - camX;
    const hutY = groundHeightAt(world, island.cx + island.halfWidth * 0.55);
    ctx.fillStyle = '#c96f3f';
    ctx.fillRect(hutX - 16, hutY - 18, 32, 18);
    ctx.fillStyle = '#8a4a26';
    ctx.beginPath();
    ctx.moveTo(hutX - 20, hutY - 18);
    ctx.lineTo(hutX, hutY - 32);
    ctx.lineTo(hutX + 20, hutY - 18);
    ctx.closePath();
    ctx.fill();
  }
  // Lighthouse on the last island.
  const last = world.islands[world.islands.length - 1];
  const lx = last.cx + 300 - camX;
  const ly = groundHeightAt(world, last.cx + 300);
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(lx - 10, ly - 74, 20, 74);
  ctx.fillStyle = '#d23c2e';
  ctx.fillRect(lx - 10, ly - 58, 20, 12);
  ctx.fillRect(lx - 10, ly - 30, 20, 12);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(lx - 12, ly - 86, 24, 12);
  ctx.fillStyle = 'rgba(255, 240, 150, 0.35)';
  ctx.beginPath();
  ctx.moveTo(lx, ly - 80);
  ctx.lineTo(lx - 150, ly - 108);
  ctx.lineTo(lx - 150, ly - 52);
  ctx.closePath();
  ctx.fill();
}

function drawRunways(ctx, world, camX) {
  for (const runway of world.runways) {
    const x0 = runway.x0 - camX;
    const x1 = runway.x1 - camX;
    if (x1 < 0 || x0 > VIEW.width) continue;
    ctx.fillStyle = '#4a4a55';
    ctx.fillRect(x0, runway.y - 4, x1 - x0, 8);
    ctx.fillStyle = '#f5efe0';
    for (let x = x0 + 24; x < x1 - 24; x += 56) {
      ctx.fillRect(x, runway.y - 2, 28, 3);
    }
    // Threshold bars.
    ctx.fillRect(x0 + 6, runway.y - 4, 10, 8);
    ctx.fillRect(x1 - 16, runway.y - 4, 10, 8);
    // Runway name plate.
    ctx.fillStyle = 'rgba(8, 20, 38, 0.8)';
    ctx.fillRect((x0 + x1) / 2 - 62, runway.y - 34, 124, 20);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(runway.name, (x0 + x1) / 2, runway.y - 24);
    // Windsock.
    const wx = x1 - 40;
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, runway.y - 4);
    ctx.lineTo(wx, runway.y - 42);
    ctx.stroke();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(wx, runway.y - 42);
    ctx.lineTo(wx + 26, runway.y - 38);
    ctx.lineTo(wx, runway.y - 33);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRings(ctx, world, camX, time) {
  for (const ring of world.rings) {
    if (ring.taken) continue;
    const x = ring.x - camX;
    if (x < -80 || x > VIEW.width + 80) continue;
    const pulse = 1 + Math.sin(time * 3 + ring.x * 0.01) * 0.06;
    // Drawn a touch larger than the collision radius, so a ring ahead
    // reads clearly at a glance; the hit test in main.js still uses
    // ring.radius, so gameplay is unchanged.
    const r = ring.radius * pulse * 1.15;
    const glow = ctx.createRadialGradient(x, ring.y, r * 0.4, x, ring.y, r * 1.5);
    glow.addColorStop(0, 'rgba(255, 195, 87, 0.35)');
    glow.addColorStop(1, 'rgba(255, 195, 87, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 1.6, ring.y - r * 1.6, r * 3.2, r * 3.2);
    ctx.strokeStyle = '#ffc357';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, ring.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, ring.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffc357';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+100', x, ring.y);
  }
}

function drawClouds(ctx, world, camX, time) {
  for (const cloud of world.clouds) {
    const x = ((cloud.x + time * cloud.speed - camX * 0.55) % (WORLD.length + 400)) - 200;
    const y = cloud.y;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(x, y, 46 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 26 * cloud.scale, y + 5, 28 * cloud.scale, 12 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 28 * cloud.scale, y + 5, 30 * cloud.scale, 13 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Storm cells: dark, bruised, with a flicker of lightning.
  for (const storm of world.storms) {
    const x = storm.x - camX;
    if (x < -220 || x > VIEW.width + 220) continue;
    ctx.fillStyle = 'rgba(52, 58, 82, 0.92)';
    ctx.beginPath();
    ctx.ellipse(x, storm.y, 120, 52, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 70, storm.y + 14, 70, 36, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 72, storm.y + 12, 74, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(90, 98, 130, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x, storm.y - 18, 80, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    if (Math.sin(time * 2.1 + storm.x) > 0.86) {
      ctx.strokeStyle = 'rgba(255, 246, 150, 0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 20, storm.y + 40);
      ctx.lineTo(x - 6, storm.y + 78);
      ctx.lineTo(x - 18, storm.y + 78);
      ctx.lineTo(x + 2, storm.y + 118);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('! STORM !', x, storm.y - 62);
  }
  // Seabirds.
  ctx.strokeStyle = 'rgba(30, 40, 60, 0.85)';
  ctx.lineWidth = 2;
  for (const bird of world.birds) {
    const bx = bird.x - camX + Math.sin(time * 0.5 + bird.phase) * 20;
    const by = bird.y + Math.sin(time * 2 + bird.phase) * 8;
    const flap = Math.sin(time * 9 + bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx, by - 3, bx, by);
    ctx.quadraticCurveTo(bx, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function drawPlane(ctx, plane, camX, time) {
  const x = plane.x - camX;
  const y = plane.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-plane.pitch);
  // Drawn 1.6x larger than the world scale: the courier must read as the
  // hero of the frame at a glance, not a speck over the sea. The HUD is
  // drawn in screen space afterwards, so it is not affected.
  ctx.scale(1.6, 1.6);
  // Shadow on the water/ground below, for depth.
  ctx.restore();
  const ground = plane._groundY !== undefined ? plane._groundY : WORLD.seaLevel;
  const heightAbove = Math.max(0, ground - plane.y);
  if (heightAbove < 260) {
    const alpha = 0.28 * (1 - heightAbove / 260);
    ctx.fillStyle = `rgba(10, 30, 50, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, ground + 6, 54 * (1 - heightAbove / 520), 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-plane.pitch);
  ctx.scale(1.6, 1.6);
  // Tail.
  ctx.fillStyle = PLANE_TAIL;
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.lineTo(-38, -22);
  ctx.lineTo(-28, -22);
  ctx.lineTo(-16, -4);
  ctx.closePath();
  ctx.fill();
  // Fuselage.
  ctx.fillStyle = PLANE_BODY;
  ctx.beginPath();
  ctx.moveTo(-34, 2);
  ctx.quadraticCurveTo(-30, -10, -8, -11);
  ctx.lineTo(18, -9);
  ctx.quadraticCurveTo(34, -6, 36, 0);
  ctx.quadraticCurveTo(34, 6, 20, 8);
  ctx.lineTo(-20, 9);
  ctx.quadraticCurveTo(-34, 8, -34, 2);
  ctx.closePath();
  ctx.fill();
  // Orange cheatline.
  ctx.fillStyle = PLANE_STRIPE;
  ctx.fillRect(-30, 1, 62, 4);
  // Cockpit windows, lit.
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(24, -7);
  ctx.lineTo(26, -2);
  ctx.lineTo(14, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -9);
  ctx.lineTo(11, -8);
  ctx.lineTo(11, -3);
  ctx.lineTo(4, -3);
  ctx.closePath();
  ctx.fill();
  // Wing (side view: the near wing sweeping back).
  ctx.fillStyle = '#e8ddc2';
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.lineTo(-26, 22);
  ctx.lineTo(-14, 24);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PLANE_STRIPE;
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-24, 21);
  ctx.lineTo(-19, 22);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  // Landing gear.
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-14, 16);
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 15);
  ctx.stroke();
  ctx.fillStyle = '#22222a';
  ctx.beginPath();
  ctx.arc(-14, 17, 3.5, 0, Math.PI * 2);
  ctx.arc(16, 16, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Spinning prop.
  const propAngle = time * 34;
  ctx.strokeStyle = 'rgba(40, 40, 50, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(38, -1, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(38 - Math.cos(propAngle) * 13, -1 - Math.sin(propAngle) * 13);
  ctx.lineTo(38 + Math.cos(propAngle) * 13, -1 + Math.sin(propAngle) * 13);
  ctx.moveTo(38 - Math.cos(propAngle + Math.PI / 2) * 13, -1 - Math.sin(propAngle + Math.PI / 2) * 13);
  ctx.lineTo(38 + Math.cos(propAngle + Math.PI / 2) * 13, -1 + Math.sin(propAngle + Math.PI / 2) * 13);
  ctx.stroke();
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.arc(38, -1, 4, 0, Math.PI * 2);
  ctx.fill();
  // Registration on the tail.
  ctx.fillStyle = '#f5efe0';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SK-01', -27, -10);
  ctx.restore();
}

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = HUD_BG;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawHUD(ctx, game) {
  const plane = game.plane;
  const alt = planeAltitudeFt(plane);
  const spd = planeSpeedKts(plane);
  const hdg = planeHeadingDeg(plane);
  ctx.textBaseline = 'alphabetic';
  // Left: the three flight instruments, lit.
  hudPanel(ctx, 16, 14, 300, 64);
  const instruments = [
    { label: 'ALT', value: String(alt).padStart(4, '0'), unit: 'FT', color: HUD_CYAN },
    { label: 'SPD', value: String(spd).padStart(3, '0'), unit: 'KT', color: HUD_CYAN },
    { label: 'HDG', value: String(hdg).padStart(3, '0'), unit: '°', color: HUD_AMBER },
  ];
  instruments.forEach((ins, i) => {
    const x = 30 + i * 100;
    ctx.fillStyle = '#9fb4cc';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(ins.label, x, 34);
    ctx.fillStyle = ins.color;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(ins.value, x, 62);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(ins.unit, x + 62, 62);
  });
  // Centre: stage and objective.
  const stage = game.stages[game.stageIndex];
  hudPanel(ctx, 440, 14, 400, 64);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(stage.name.toUpperCase(), 640, 38);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '13px monospace';
  ctx.fillText(game.objective, 640, 60);
  // Right: score, fuel, hull, lives.
  hudPanel(ctx, 964, 14, 300, 64);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 978, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(game.score).padStart(5, '0'), 978, 62);
  // Fuel bar.
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('FUEL', 1090, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 1090, 38, 110, 10, 4);
  ctx.fill();
  const fuelW = 110 * Math.max(0, plane.fuel / 100);
  ctx.fillStyle = plane.fuel < 25 ? HUD_RED : HUD_GREEN;
  if (fuelW > 0) {
    roundRect(ctx, 1090, 38, fuelW, 10, 4);
    ctx.fill();
  }
  // Hull bar.
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('HULL', 1210, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 1210, 38, 40, 10, 4);
  ctx.fill();
  ctx.fillStyle = plane.hull < 30 ? HUD_RED : HUD_AMBER;
  const hullW = 40 * Math.max(0, plane.hull / 100);
  if (hullW > 0) {
    roundRect(ctx, 1210, 38, hullW, 10, 4);
    ctx.fill();
  }
  // Lives as plain text (a glyph would depend on the viewer's fonts).
  ctx.fillStyle = plane.fuel < 25 ? HUD_RED : '#dfe9f5';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES ' + Math.max(0, game.lives), 1250, 70);
  ctx.textAlign = 'left';
  // Bottom-left: throttle bar + flaps.
  hudPanel(ctx, 16, 636, 150, 70);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('THROTTLE', 28, 656);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 28, 662, 126, 12, 5);
  ctx.fill();
  ctx.fillStyle = plane.throttle > 0.85 ? HUD_AMBER : HUD_CYAN;
  const thrW = 126 * plane.throttle;
  if (thrW > 0) {
    roundRect(ctx, 28, 662, thrW, 12, 5);
    ctx.fill();
  }
  ctx.fillStyle = plane.flaps ? HUD_GREEN : '#9fb4cc';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(plane.flaps ? 'FLAPS DOWN' : 'FLAPS UP', 28, 696);
  // Bottom-right: wind + artificial horizon.
  hudPanel(ctx, 1096, 636, 168, 70);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('WIND', 1110, 656);
  ctx.fillStyle = HUD_CYAN;
  ctx.font = 'bold 14px monospace';
  const windDir = game.wind >= 0 ? '→' : '←';
  ctx.fillText(`${windDir} ${Math.abs(Math.round(game.wind))} kt`, 1110, 676);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('RINGS ' + game.ringsTaken + '/' + game.ringsTotal, 1110, 696);
  // Artificial horizon.
  const hx = 1228;
  const hy = 671;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 24, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#3a6ea8';
  ctx.fillRect(hx - 24, hy - 24, 48, 48);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-plane.pitch);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-24, 0, 48, 24);
  ctx.fillStyle = '#cfe8ff';
  ctx.fillRect(-24, -2, 48, 2);
  ctx.restore();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx - 12, hy);
  ctx.lineTo(hx + 12, hy);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hx, hy, 24, 0, Math.PI * 2);
  ctx.stroke();
  // Route progress bar, bottom centre.
  const barX = 400;
  const barW = 480;
  ctx.fillStyle = HUD_BG;
  roundRect(ctx, barX, 684, barW, 16, 8);
  ctx.fill();
  const progress = Math.max(0, Math.min(1, plane.x / WORLD.length));
  ctx.fillStyle = HUD_AMBER;
  roundRect(ctx, barX, 684, barW * progress, 16, 8);
  ctx.fill();
  for (const runway of game.world.runways) {
    const rx = barX + (runway.x0 / WORLD.length) * barW;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, 682, 3, 20);
  }
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ROUTE', barX + barW / 2, 678);
  ctx.textAlign = 'left';
  // Warnings.
  let warnY = 120;
  const warnings = [];
  if (plane.fuel < 25 && plane.fuel > 0) warnings.push(['LOW FUEL', HUD_RED]);
  if (plane.fuel <= 0) warnings.push(['OUT OF FUEL — GLIDE!', HUD_RED]);
  if (game.stalled) warnings.push(['STALL — NOSE DOWN, POWER UP', HUD_AMBER]);
  if (game.inStorm) warnings.push(['STORM — GET OUT!', HUD_RED]);
  for (const [text, color] of warnings) {
    ctx.fillStyle = color;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW.width / 2, warnY);
    warnY += 28;
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10, 18, 40, 0.38)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('SKY COURIER', VIEW.width / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('— ISLAND RUN —', VIEW.width / 2, 248);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '17px monospace';
  ctx.fillText('Fly the mail plane across the archipelago. Thread the rings,', VIEW.width / 2, 300);
  ctx.fillText('mind your fuel, and land her gentle on every island strip.', VIEW.width / 2, 324);
  ctx.fillStyle = HUD_CYAN;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS ENTER TO FLY', VIEW.width / 2, 392);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '15px monospace';
  ctx.fillText('↑/W throttle up    ↓/S throttle down    ←/→ pitch    SPACE flaps', VIEW.width / 2, 440);
  ctx.fillText('Mouse: steer with the pointer, hold click to boost    P pause    R restart', VIEW.width / 2, 464);
  if (game.best > 0) {
    ctx.fillStyle = HUD_AMBER;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('BEST SCORE  ' + game.best, VIEW.width / 2, 510);
  }
}

function drawBanner(ctx, title, lines, color) {
  ctx.fillStyle = 'rgba(10, 18, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 52px monospace';
  ctx.fillText(title, VIEW.width / 2, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 330 + i * 32);
  });
}

export function draw(ctx, game) {
  const camX = game.camera.x;
  const time = game.time;
  drawSky(ctx, camX, time);
  drawClouds(ctx, game.world, camX, time);
  drawSea(ctx, camX, time);
  drawIslands(ctx, game.world, camX);
  drawRunways(ctx, game.world, camX);
  drawRings(ctx, game.world, camX, time);
  if (game.state === 'title') {
    // Parked on the home strip for the title shot.
    const parked = { ...game.plane, x: game.world.runways[0].x0 + 90, y: game.world.runways[0].y - 14, pitch: 0, throttle: 0 };
    parked._groundY = game.world.runways[0].y;
    drawPlane(ctx, parked, camX, time);
  } else {
    drawPlane(ctx, game.plane, camX, time);
  }
  drawHUD(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'paused') drawBanner(ctx, 'PAUSED', ['Press P to keep flying'], HUD_CYAN);
  if (game.state === 'crashed') {
    drawBanner(ctx, 'CRASHED', [game.crashReason, 'Press R to fly the hop again — ' + game.lives + ' lives left'], HUD_RED);
  }
  if (game.state === 'landed') {
    drawBanner(ctx, 'DELIVERED!', ['+' + game.lastLanding + ' points for the landing', 'Press ENTER for the next hop'], HUD_GREEN);
  }
  if (game.state === 'over') {
    drawBanner(ctx, 'OUT OF PLANES', ['Final score: ' + game.score, 'Best: ' + game.best, 'Press R to start over'], HUD_RED);
  }
  if (game.state === 'complete') {
    drawBanner(ctx, 'ALL DELIVERIES COMPLETE!', ['Final score: ' + game.score, 'Best: ' + game.best, 'Press R to fly again'], HUD_GREEN);
  }
}
