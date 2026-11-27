// The farmer: he chases from behind, gains ground when the turkey stumbles,
// loses it when the turkey strings corn together, and corners the bird when
// the gap closes. He also searches haystacks while the turkey hides.
import { TurkeyConfig } from './turkeyConfig.js';
import { drawFarmer } from './turkeyArt.js';

export class TurkeyFarmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = TurkeyConfig.farmerStartGap;
    this.runPhase = 0;
    this.searching = false;
    this.searchTimer = 0;
    this.reach = 0;
    this.caughtFlash = 0;
  }

  get x() { return 300 - this.gap; }

  gainGround(amount) {
    this.gap = Math.max(TurkeyConfig.farmerCatchGap - 6, this.gap - amount);
  }

  loseGround(amount) {
    this.gap = Math.min(420, this.gap + amount);
  }

  update(dt, turkeyHidden, stumbling) {
    this.runPhase += dt * 11;
    if (this.caughtFlash > 0) this.caughtFlash -= dt;
    if (turkeyHidden) {
      this.searching = true;
      this.searchTimer = 0.8;
      this.gap = Math.min(this.gap + 30 * dt, 200);
    } else if (this.searching) {
      this.searchTimer -= dt;
      if (this.searchTimer <= 0) this.searching = false;
    }
    if (!turkeyHidden && !stumbling) {
      this.gap -= TurkeyConfig.farmerGainPerSecond * dt;
    }
    // He lunges when close: the reach arm stretches as the gap shrinks.
    const closeness = 1 - Math.min(1, Math.max(0, (this.gap - 42) / 220));
    this.reach = closeness * 14 + (this.searching ? 6 : 0);
  }

  get hasCaught() { return this.gap <= TurkeyConfig.farmerCatchGap; }

  onCatch() {
    this.caughtFlash = 0.6;
    this.gap = TurkeyConfig.farmerStartGap;
  }

  draw(ctx) {
    const legSwing = Math.sin(this.runPhase) * 10;
    drawFarmer(ctx, this.x, TurkeyConfig.groundY, 1, { legSwing, reach: this.reach });
    if (this.caughtFlash > 0) {
      ctx.save();
      ctx.globalAlpha = this.caughtFlash;
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOTCHA!', this.x + 20, TurkeyConfig.groundY - 190);
      ctx.restore();
    }
  }
}
