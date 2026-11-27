// Turkey Run: the game loop. States: title -> playing -> paused / escaped /
// caught. Scoring: distance + corn + hides, with an escape bonus. A `?shot=`
// URL preset stages a real frame of the game (title, chase, oven danger,
// escaped, caught) so screenshots are true renders of the game's own code.
import { TurkeyConfig } from './turkeyConfig.js';
import { TurkeyPlayer } from './turkeyPlayer.js';
import { TurkeyFarmer } from './turkeyFarmer.js';
import { TurkeyWorld, makeSeededRng } from './turkeyWorld.js';
import { TurkeyAudio } from './turkeyAudio.js';
import { drawHud, drawTitleScreen, drawEndScreen, drawPausedScreen } from './turkeyHud.js';

export class TurkeyGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new TurkeyAudio();
    this.player = new TurkeyPlayer();
    this.farmer = new TurkeyFarmer();
    this.world = new TurkeyWorld(20261127);
    this.phase = 'title';
    this.score = 0;
    this.corn = 0;
    this.hides = 0;
    this.cornStreak = 0;
    this.lives = TurkeyConfig.startLives;
    this.best = 0;
    this.time = 0;
    this.lastTick = 0;
    this.shake = 0;
    this.result = null;
    this.buttons = {};
    this.flashMessage = '';
    this.flashTimer = 0;
    this.shotPreset = null;
    this.frozen = false;
  }

  get stage() { return this.world.stageFor(this.world.distanceM); }

  get distanceM() { return this.world.distanceM; }

  resetRun(seed) {
    this.player.reset();
    this.farmer.reset();
    this.world = new TurkeyWorld(seed || (Date.now() % 2147483647));
    this.score = 0;
    this.corn = 0;
    this.hides = 0;
    this.cornStreak = 0;
    this.lives = TurkeyConfig.startLives;
    this.result = null;
    this.shake = 0;
    this.flashTimer = 0;
  }

  startRun() {
    this.audio.ensureContext();
    this.resetRun();
    this.phase = 'playing';
    this.audio.gobbleSound();
  }

  endRun(escaped) {
    this.phase = escaped ? 'escaped' : 'caught';
    if (escaped) {
      this.score += TurkeyConfig.scoreEscapeBonus;
      this.audio.escapeSound();
    } else {
      this.audio.caughtSound();
    }
    this.best = Math.max(this.best, this.score);
    this.result = {
      escaped,
      score: this.score,
      distanceM: this.distanceM,
      corn: this.corn,
      hides: this.hides,
      best: this.best,
    };
  }

  loseLife(reason) {
    this.lives -= 1;
    this.cornStreak = 0;
    this.shake = 10;
    this.flashMessage = reason;
    this.flashTimer = 1.2;
    if (this.lives <= 0) {
      this.endRun(false);
    } else {
      this.audio.stumbleSound();
    }
  }

  onStumble(obstacle) {
    if (!this.player.stumble()) return;
    this.farmer.gainGround(TurkeyConfig.farmerGainOnStumble);
    const label = obstacle.kind === 'oven' ? 'BURNED BY THE OVEN! -1 LIFE'
      : obstacle.kind === 'knife' ? 'SLICED BY THE CARVING KNIFE! -1 LIFE'
      : obstacle.kind === 'haybale' ? 'TRIPPED ON A HAY BALE! -1 LIFE'
      : 'TRIPPED! -1 LIFE';
    this.loseLife(label);
  }

  update(dt) {
    if (this.phase !== 'playing') return;
    const speed = this.world.speedFor(this.distanceM);
    this.player.update(dt, speed);
    this.farmer.update(dt, this.player.hidden, this.player.stumbleTimer > 0);
    this.world.update(dt, speed, this.player);
    this.score += speed * dt * TurkeyConfig.scorePerMeter / TurkeyConfig.pixelsPerMeter * 10;
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    // Corn pickups push the farmer back on a streak.
    const got = this.world.collectCorn(this.player);
    if (got > 0) {
      this.corn += got;
      this.cornStreak += got;
      this.score += got * TurkeyConfig.scorePerCorn;
      this.audio.cornSound();
      if (this.cornStreak >= TurkeyConfig.cornStreakForPushback) {
        this.farmer.loseGround(TurkeyConfig.farmerLossOnCornStreak);
        this.cornStreak = 0;
      }
    }
    // Hiding: only inside a haystack, and it costs the farmer his trail.
    const hay = this.world.haystackNear(this.player);
    this.hayNear = !!hay && !this.player.hidden;
    if (this.player.hidden && hay) {
      hay.used = true;
    }
    // Obstacle hits.
    const hit = this.world.turkeyHitsObstacle(this.player);
    if (hit && this.player.invulnerableTimer <= 0) this.onStumble(hit);
    // The farmer catches the turkey.
    if (this.farmer.hasCaught && !this.player.hidden) {
      this.farmer.onCatch();
      this.loseLife('THE FARMER CAUGHT YOU! -1 LIFE');
    }
    // Escape!
    if (this.distanceM >= TurkeyConfig.goalDistanceM) {
      this.score = Math.floor(this.score);
      this.endRun(true);
    }
    this.score = Math.floor(this.score);
  }

  handleKey(code) {
    this.audio.ensureContext();
    if (code === 'KeyM') {
      this.audio.toggleMute();
      return;
    }
    if (this.phase === 'title') {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') this.startRun();
      return;
    }
    if (this.phase === 'playing') {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') this.player.jump(this.audio);
      else if (code === 'ArrowDown' || code === 'KeyS') this.player.slide(this.audio);
      else if (code === 'KeyH') {
        if (this.world.haystackNear(this.player)) {
          if (this.player.hide(this.audio)) {
            this.hides += 1;
            this.score += TurkeyConfig.scorePerHide;
            this.farmer.loseGround(60);
          }
        }
      } else if (code === 'KeyP' || code === 'Escape') this.phase = 'paused';
      else if (code === 'KeyR') this.startRun();
      return;
    }
    if (this.phase === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Space') this.phase = 'playing';
      else if (code === 'KeyR') this.startRun();
      return;
    }
    if (this.phase === 'escaped' || this.phase === 'caught') {
      if (code === 'KeyR' || code === 'Space' || code === 'Enter') this.startRun();
    }
  }

  handleClick(px, py) {
    this.audio.ensureContext();
    const rect = this.canvas.getBoundingClientRect();
    const x = (px - rect.left) * (TurkeyConfig.canvasWidth / rect.width);
    const y = (py - rect.top) * (TurkeyConfig.canvasHeight / rect.height);
    if (this.phase === 'title') {
      this.startRun();
      return;
    }
    if (this.phase === 'playing') {
      const b = this.buttons.pause;
      if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.phase = 'paused';
        return;
      }
      this.player.jump(this.audio);
      return;
    }
    if (this.phase === 'paused') {
      this.phase = 'playing';
      return;
    }
    if (this.phase === 'escaped' || this.phase === 'caught') {
      const b = this.buttons.restart;
      if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) this.startRun();
      else this.startRun();
    }
  }

  draw() {
    const ctx = this.ctx;
    const W = TurkeyConfig.canvasWidth;
    const H = TurkeyConfig.canvasHeight;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    if (this.phase === 'title') {
      this.buttons = drawTitleScreen(ctx, this.time);
      ctx.restore();
      return;
    }
    this.world.drawBackground(ctx, this.stage, this.world.distancePx);
    this.world.drawObstacles(ctx);
    this.farmer.draw(ctx);
    this.player.draw(ctx, this.time);
    drawHud(ctx, {
      score: this.score,
      distanceM: this.distanceM,
      corn: this.corn,
      lives: this.lives,
      stageName: this.stage.name,
      farmerGap: this.farmer.gap,
      phase: this.phase,
      time: this.time,
      hayNear: this.hayNear,
      hidden: this.player.hidden,
      muted: this.audio.muted,
    });
    if (this.flashTimer > 0 && this.flashMessage) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.flashTimer);
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.flashMessage, W / 2, 170);
      ctx.restore();
    }
    if (this.phase === 'paused') drawPausedScreen(ctx);
    if ((this.phase === 'escaped' || this.phase === 'caught') && this.result) {
      this.buttons = drawEndScreen(ctx, this.result);
    }
    ctx.restore();
  }

  // Stage a deterministic frame for screenshots. Still the real game code,
  // only the starting state is scripted (seeded RNG, fixed distance/lives).
  applyShotPreset(name) {
    this.shotPreset = name;
    // Staged frames hold still: the screenshot is the exact frame scripted
    // here, not a frame the loop drifted to seconds later.
    this.frozen = true;
    const rng = makeSeededRng(777);
    void rng;
    if (name === 'title') {
      this.phase = 'title';
      return;
    }
    if (name === 'chase') {
      this.resetRun(4242);
      this.phase = 'playing';
      this.world.distancePx = 210 * TurkeyConfig.pixelsPerMeter;
      this.score = 2480;
      this.corn = 14;
      this.lives = 3;
      this.farmer.gap = 96;
      this.world.obstacles = [
        { kind: 'fence', x: 640, w: 56, h: 64, passed: false },
        { kind: 'pumpkin', x: 980, w: 52, h: 42, passed: false },
      ];
      this.world.corns = [
        { x: 620, y: 430, taken: false }, { x: 654, y: 404, taken: false }, { x: 688, y: 430, taken: false },
        { x: 860, y: 510, taken: false }, { x: 900, y: 510, taken: false },
      ];
      this.world.haystacks = [{ x: 1120, used: false }];
      this.world.nextSpawnX = 1500;
      this.player.y = TurkeyConfig.groundY - 44;
      return;
    }
    if (name === 'oven') {
      this.resetRun(9911);
      this.phase = 'playing';
      this.world.distancePx = 400 * TurkeyConfig.pixelsPerMeter;
      this.score = 5310;
      this.corn = 23;
      this.lives = 1;
      this.farmer.gap = 160;
      this.world.obstacles = [
        { kind: 'oven', x: 430, w: 110, h: 120, passed: false },
        { kind: 'fence', x: 1050, w: 56, h: 64, passed: false },
      ];
      this.world.knives = [{ x: 600, y: 150, vy: 0, falling: true, triggered: true, landed: false }];
      this.world.corns = [{ x: 600, y: 420, taken: false }, { x: 880, y: 510, taken: false }];
      this.world.nextSpawnX = 1500;
      this.player.y = TurkeyConfig.groundY - 190;
      this.player.vy = 200;
      this.player.onGround = false;
      this.player.jumpsUsed = 1;
      this.flashMessage = 'THE OVEN IS HOT — JUMP IT!';
      this.flashTimer = 99;
      return;
    }
    if (name === 'escaped') {
      this.resetRun(31337);
      this.phase = 'playing';
      this.world.distancePx = TurkeyConfig.goalDistanceM * TurkeyConfig.pixelsPerMeter;
      this.score = 9840;
      this.corn = 31;
      this.lives = 2;
      this.endRun(true);
      return;
    }
    if (name === 'caught') {
      this.resetRun(5150);
      this.phase = 'playing';
      this.world.distancePx = 620 * TurkeyConfig.pixelsPerMeter;
      this.score = 6120;
      this.corn = 19;
      this.lives = 0;
      this.endRun(false);
    }
  }

  tick(now) {
    const dt = Math.min(0.05, (now - this.lastTick) / 1000 || 0.016);
    this.lastTick = now;
    this.time += dt;
    if (!this.frozen) this.update(dt);
    this.draw();
  }

  run() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) this.applyShotPreset(shot);
    const loop = (now) => {
      this.tick(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
