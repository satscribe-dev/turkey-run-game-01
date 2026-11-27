// The world: stages (farmyard -> kitchen -> forest), obstacle spawning,
// corn, haystacks, collisions and the scrolling scenery behind the run.
import { TurkeyConfig } from './turkeyConfig.js';
import { drawOven, drawKnife, drawCorn, drawHaystack, drawFence, drawPumpkin, Palette } from './turkeyArt.js';

// A small seeded RNG so screenshot presets reproduce the same scene.
export function makeSeededRng(seed) {
  let a = seed >>> 0;
  return function seededRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBSTACLE_KINDS = ['fence', 'oven', 'knife', 'pumpkin', 'haybale'];

export class TurkeyWorld {
  constructor(seed) {
    this.rng = makeSeededRng(seed || 20261127);
    this.reset();
  }

  reset() {
    this.distancePx = 0;
    this.obstacles = [];
    this.corns = [];
    this.haystacks = [];
    this.nextSpawnX = 900;
    this.time = 0;
    this.knives = [];
  }

  get distanceM() { return this.distancePx / TurkeyConfig.pixelsPerMeter; }

  stageFor(distanceM) {
    for (const s of TurkeyConfig.stages) if (distanceM < s.untilM) return s;
    return TurkeyConfig.stages[TurkeyConfig.stages.length - 1];
  }

  speedFor(distanceM) {
    return Math.min(
      TurkeyConfig.maxSpeed,
      TurkeyConfig.baseSpeed + distanceM * TurkeyConfig.speedPerMeter,
    );
  }

  pickObstacleKind(stageName) {
    const pool = stageName === 'KITCHEN'
      ? ['oven', 'oven', 'knife', 'knife', 'fence']
      : stageName === 'FOREST FREEDOM'
        ? ['fence', 'pumpkin', 'haybale', 'knife']
        : ['fence', 'pumpkin', 'haybale', 'oven', 'knife'];
    return pool[Math.floor(this.rng() * pool.length)];
  }

  spawnAhead(stage) {
    const kind = this.pickObstacleKind(stage.name);
    const x = this.nextSpawnX;
    if (kind === 'oven') {
      this.obstacles.push({ kind, x, w: 110, h: 120, passed: false });
    } else if (kind === 'knife') {
      this.knives.push({ x, y: -40, vy: 0, falling: false, triggered: false, landed: false });
      this.obstacles.push({ kind: 'knifeMarker', x, w: 30, h: 10, passed: false });
    } else if (kind === 'fence') {
      this.obstacles.push({ kind, x, w: 56, h: 64, passed: false });
    } else if (kind === 'pumpkin') {
      this.obstacles.push({ kind, x, w: 52, h: 42, passed: false });
    } else {
      this.obstacles.push({ kind, x, w: 96, h: 52, passed: false });
    }
    // Corn arcs over jumpable obstacles, lines of corn on open ground.
    if (kind === 'fence' || kind === 'pumpkin' || kind === 'haybale') {
      for (let i = -1; i <= 1; i++) {
        this.corns.push({ x: x + 28 + i * 34, y: TurkeyConfig.groundY - 190 + Math.abs(i) * 26, taken: false });
      }
    } else if (this.rng() < 0.6) {
      for (let i = 0; i < 3; i++) this.corns.push({ x: x + 180 + i * 40, y: TurkeyConfig.groundY - 90, taken: false });
    }
    if (this.rng() < 0.35) {
      this.haystacks.push({ x: x + 320 + this.rng() * 160, used: false });
    }
    const gap = TurkeyConfig.spawnGapMin + this.rng() * (TurkeyConfig.spawnGapMax - TurkeyConfig.spawnGapMin);
    this.nextSpawnX = x + gap + 260;
  }

  update(dt, speed, turkey) {
    this.time += dt;
    const move = speed * dt;
    this.distancePx += move;
    const stage = this.stageFor(this.distanceM);
    while (this.nextSpawnX < 1400 + this.distancePx * 0 + 1400) {
      // Spawn in screen space: keep a queue ahead of the turkey.
      if (this.nextSpawnX - this.distancePx > 1500) break;
      this.spawnAhead(stage);
      if (this.obstacles.length > 40) break;
    }
    for (const o of this.obstacles) o.x -= move;
    for (const c of this.corns) c.x -= move;
    for (const h of this.haystacks) h.x -= move;
    for (const k of this.knives) {
      k.x -= move;
      if (!k.triggered && k.x - turkey.x < 260 && k.x > turkey.x) {
        k.triggered = true;
        k.falling = true;
        k.vy = 60;
      }
      if (k.falling) {
        k.vy += 2600 * dt;
        k.y += k.vy * dt;
        if (k.y >= TurkeyConfig.groundY - 96) {
          k.y = TurkeyConfig.groundY - 96;
          k.falling = false;
          k.landed = true;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -220);
    this.corns = this.corns.filter((c) => c.x > -60);
    this.haystacks = this.haystacks.filter((h) => h.x > -140);
    this.knives = this.knives.filter((k) => k.x > -220);
    this.nextSpawnX -= move;
  }

  turkeyHitsObstacle(turkey) {
    const top = turkey.y - turkey.height / 2 + 8;
    const bottom = turkey.y + turkey.height / 2 - 4;
    const left = turkey.x - turkey.width / 2 + 6;
    const right = turkey.x + turkey.width / 2 - 6;
    for (const o of this.obstacles) {
      if (o.passed) continue;
      const oTop = TurkeyConfig.groundY - o.h;
      const oBottom = TurkeyConfig.groundY;
      if (right > o.x && left < o.x + o.w && bottom > oTop + 6 && top < oBottom) {
        o.passed = true;
        return o;
      }
      if (o.x + o.w < left) o.passed = true;
    }
    for (const k of this.knives) {
      if (!k.landed && !k.falling) continue;
      const kx0 = k.x - 108;
      const kx1 = k.x + 70;
      const ky0 = k.y - 12;
      const ky1 = k.y + 12;
      if (right > kx0 && left < kx1 && bottom > ky0 && top < ky1) {
        k.landed = false;
        k.x = -9999;
        return { kind: 'knife', x: k.x, w: 178, h: 24, passed: true };
      }
    }
    return null;
  }

  collectCorn(turkey) {
    let got = 0;
    for (const c of this.corns) {
      if (c.taken) continue;
      const dx = c.x - turkey.x;
      const dy = c.y - turkey.y;
      if (Math.abs(dx) < 46 && Math.abs(dy) < 52) {
        c.taken = true;
        got++;
      }
    }
    return got;
  }

  haystackNear(turkey) {
    for (const h of this.haystacks) {
      if (!h.used && Math.abs(h.x - turkey.x) < 90) return h;
    }
    return null;
  }

  drawBackground(ctx, stage, distancePx) {
    const W = TurkeyConfig.canvasWidth;
    const H = TurkeyConfig.canvasHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(0.62, stage.sky);
    grad.addColorStop(0.62, '#caa06a');
    grad.addColorStop(1, '#8a5a2b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sun + clouds.
    ctx.fillStyle = 'rgba(255,236,170,0.95)';
    ctx.beginPath();
    ctx.arc(1080, 96, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const cx of [220, 520, 840]) {
      const off = (distancePx * 0.08 + cx * 3) % 1500;
      ctx.beginPath();
      ctx.ellipse(1400 - off, 90 + (cx % 3) * 22, 70, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Parallax hills / barn / trees per stage.
    const off1 = distancePx * 0.25 % 1280;
    const off2 = distancePx * 0.5 % 1280;
    ctx.fillStyle = stage.name === 'FOREST FREEDOM' ? '#3f6b34' : '#9c6b3f';
    for (let i = -1; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 1280 - off1 + 640, 640, 700, 120, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage.name === 'FARMYARD') {
      ctx.fillStyle = '#a03d2d';
      const bx = 900 - off2;
      ctx.fillRect(bx, 430, 220, 170);
      ctx.fillStyle = '#7a2c1e';
      ctx.beginPath();
      ctx.moveTo(bx - 16, 432);
      ctx.lineTo(bx + 110, 360);
      ctx.lineTo(bx + 236, 432);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f7e8c8';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('BARN', bx + 110, 500);
    } else if (stage.name === 'KITCHEN') {
      ctx.fillStyle = '#6b4a2f';
      for (const tx of [200 - off2, 700 - off2, 1150 - off2]) {
        ctx.fillRect(tx, 380, 130, 220);
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(tx, 380, 130, 14);
        ctx.fillStyle = '#6b4a2f';
      }
      ctx.fillStyle = '#e8dcc0';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('~ THE KITCHEN ~', 640, 205);
    } else {
      ctx.fillStyle = '#2f5230';
      for (let i = 0; i < 9; i++) {
        const tx = ((i * 173 - off2) % 1400 + 1400) % 1400 - 60;
        ctx.fillRect(tx + 22, 470, 14, 130);
        ctx.beginPath();
        ctx.moveTo(tx - 30, 480);
        ctx.lineTo(tx + 29, 380);
        ctx.lineTo(tx + 88, 480);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#f7e8c8';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM IS CLOSE — KEEP RUNNING!', 640, 205);
    }
    // Ground.
    ctx.fillStyle = stage.name === 'KITCHEN' ? '#7a5a3a' : '#7c9a4d';
    ctx.fillRect(0, TurkeyConfig.groundY, W, H - TurkeyConfig.groundY);
    ctx.fillStyle = stage.name === 'KITCHEN' ? '#8a6a44' : '#8fb45a';
    ctx.fillRect(0, TurkeyConfig.groundY, W, 8);
    // Speed lines on the ground.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const gx = ((i * 173 - distancePx) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(gx, TurkeyConfig.groundY + 30 + (i % 4) * 22);
      ctx.lineTo(gx + 44, TurkeyConfig.groundY + 30 + (i % 4) * 22);
      ctx.stroke();
    }
  }

  drawObstacles(ctx) {
    for (const h of this.haystacks) drawHaystack(ctx, h.x, TurkeyConfig.groundY, 1);
    for (const o of this.obstacles) {
      if (o.kind === 'oven') drawOven(ctx, o.x, TurkeyConfig.groundY, o.w, o.h, this.time * 6);
      else if (o.kind === 'fence') drawFence(ctx, o.x, TurkeyConfig.groundY);
      else if (o.kind === 'pumpkin') drawPumpkin(ctx, o.x, TurkeyConfig.groundY, 1);
      else if (o.kind === 'haybale') {
        ctx.save();
        ctx.translate(o.x, TurkeyConfig.groundY);
        ctx.fillStyle = Palette.hayGold;
        ctx.beginPath();
        ctx.ellipse(48, -26, 48, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b07f2a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(48, -26, 34, 17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (o.kind === 'knifeMarker') {
        ctx.fillStyle = 'rgba(192,57,43,0.9)';
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('! KNIFE ABOVE !', o.x + 15, TurkeyConfig.groundY - 150);
      }
    }
    for (const k of this.knives) {
      if (k.y > -30) drawKnife(ctx, k.x, k.y, k.falling ? 0.5 : 0.12, 1);
    }
    for (const c of this.corns) {
      if (!c.taken) drawCorn(ctx, c.x, c.y, Math.sin(this.time * 4 + c.x * 0.05) * 4);
    }
  }
}
