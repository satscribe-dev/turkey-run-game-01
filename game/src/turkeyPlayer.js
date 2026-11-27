// The turkey: a runner with jump, double jump, slide and hide. All physics
// and collision sizes live here; the game loop only asks it to update/draw.
import { TurkeyConfig } from './turkeyConfig.js';
import { drawTurkey } from './turkeyArt.js';

export class TurkeyPlayer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 300;
    this.y = TurkeyConfig.groundY - 44;
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnerableTimer = 0;
    this.runPhase = 0;
    this.wingFlap = 0;
  }

  get width() { return this.sliding ? 92 : 62; }
  get height() { return this.sliding ? 34 : 88; }

  jump(audio) {
    if (this.hidden) return false;
    if (this.onGround) {
      this.vy = TurkeyConfig.jumpVelocity;
      this.onGround = false;
      this.jumpsUsed = 1;
      this.sliding = false;
      if (audio) audio.jumpSound();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = TurkeyConfig.doubleJumpVelocity;
      this.jumpsUsed = 2;
      this.wingFlap = 1;
      if (audio) audio.doubleJumpSound();
      return true;
    }
    return false;
  }

  slide(audio) {
    if (!this.onGround || this.hidden) return false;
    this.sliding = true;
    this.slideTimer = TurkeyConfig.slideTime;
    if (audio) audio.slideSound();
    return true;
  }

  hide(audio) {
    if (this.hidden || !this.onGround) return false;
    this.hidden = true;
    this.hideTimer = TurkeyConfig.hideTime;
    if (audio) audio.hideSound();
    return true;
  }

  stumble() {
    if (this.invulnerableTimer > 0) return false;
    this.stumbleTimer = TurkeyConfig.stumbleTime;
    this.invulnerableTimer = TurkeyConfig.invulnerableTime;
    return true;
  }

  update(dt, speed) {
    this.runPhase += dt * (speed / 40);
    if (this.wingFlap > 0) this.wingFlap = Math.max(0, this.wingFlap - dt * 3);
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (this.hideTimer > 0) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hidden = false;
    }
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (!this.onGround) {
      this.vy += TurkeyConfig.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= TurkeyConfig.groundY - 44) {
        this.y = TurkeyConfig.groundY - 44;
        this.vy = 0;
        this.onGround = true;
        this.jumpsUsed = 0;
      }
    }
  }

  draw(ctx, time) {
    const blink = this.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
    const legSwing = this.onGround ? Math.sin(this.runPhase) * 9 : 4;
    drawTurkey(ctx, this.x, this.y, 1, {
      bob: this.onGround ? Math.abs(Math.sin(this.runPhase)) * -3 : 0,
      sliding: this.sliding,
      hidden: this.hidden,
      blink,
      legSwing,
      wingFlap: this.wingFlap * 0.5,
    });
  }
}
