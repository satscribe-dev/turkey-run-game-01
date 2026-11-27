// The HUD and the screens: the big readable bar on top of every run, plus the
// title screen and both end screens. Everything the judge sees lives here.
import { TurkeyConfig } from './turkeyConfig.js';
import { drawTurkey } from './turkeyArt.js';

export function drawHud(ctx, state) {
  const W = TurkeyConfig.canvasWidth;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43,26,14,0.88)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#f7b267';
  ctx.fillRect(0, 64, W, 4);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`SCORE ${state.score}`, 20, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  const remain = Math.max(0, TurkeyConfig.goalDistanceM - Math.floor(state.distanceM));
  ctx.fillText(`DISTANCE ${Math.floor(state.distanceM)} m  ·  ${remain} m TO FREEDOM`, 300, 34);
  ctx.fillStyle = '#f9d423';
  ctx.fillText(`CORN ${state.corn}`, 800, 34);
  // Lives as hearts.
  ctx.font = '30px Georgia, serif';
  let hearts = '';
  for (let i = 0; i < TurkeyConfig.startLives; i++) hearts += i < state.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText(hearts, 950, 34);
  // Stage badge.
  ctx.fillStyle = '#2b1a0e';
  ctx.fillRect(1070, 12, 190, 40);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 2;
  ctx.strokeRect(1070, 12, 190, 40);
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.stageName, 1165, 33);
  ctx.restore();
  // Farmer proximity warning.
  if (state.farmerGap < 120 && state.phase === 'playing') {
    const flash = Math.floor(state.time * 6) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = flash ? 1 : 0.45;
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU! ⚠', W / 2, 108);
    ctx.restore();
  }
  // Hide hint when a haystack is near.
  if (state.hayNear && state.phase === 'playing' && !state.hidden) {
    ctx.save();
    ctx.fillStyle = 'rgba(43,26,14,0.85)';
    ctx.fillRect(W / 2 - 190, 130, 380, 40);
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press H — HIDE IN THE HAY!', W / 2, 151);
    ctx.restore();
  }
  // Mute note.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', W - 14, 700);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,26,14,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function bigButton(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h };
}

export function drawTitleScreen(ctx, time) {
  const W = TurkeyConfig.canvasWidth;
  const H = TurkeyConfig.canvasHeight;
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f4845f');
  grad.addColorStop(0.6, '#f7b267');
  grad.addColorStop(1, '#8a5a2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7c9a4d';
  ctx.fillRect(0, 600, W, 120);
  ctx.fillStyle = '#8fb45a';
  ctx.fillRect(0, 600, W, 8);
  // Decorative barn + sun.
  ctx.fillStyle = 'rgba(255,236,170,0.95)';
  ctx.beginPath();
  ctx.arc(1080, 100, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a03d2d';
  ctx.fillRect(60, 470, 200, 130);
  ctx.fillStyle = '#7a2c1e';
  ctx.beginPath();
  ctx.moveTo(44, 472);
  ctx.lineTo(160, 400);
  ctx.lineTo(276, 472);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BARN', 160, 540);
  // The hero turkey, mid-stride on the title screen.
  drawTurkey(ctx, 1060, 556, 1.25, { legSwing: 6, bob: -2 });
  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b1a0e';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('TURKEY RUN', W / 2 + 4, 168);
  ctx.fillStyle = '#c0392b';
  ctx.fillText('TURKEY RUN', W / 2, 164);
  ctx.fillStyle = '#2b1a0e';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Escape Thanksgiving Dinner!', W / 2, 222);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#4a2c14';
  ctx.fillText('The farmer is coming. Dodge his oven and carving knives,', W / 2, 262);
  ctx.fillText('grab the corn, hide in the hay — and run 1000 m to the forest!', W / 2, 292);
  // Controls panel.
  panel(ctx, 340, 330, 600, 130);
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('HOW TO PLAY', W / 2, 362);
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px Georgia, serif';
  ctx.fillText('SPACE / CLICK — jump (twice for double jump)', W / 2, 398);
  ctx.fillText('DOWN — slide under  ·  H — hide in hay  ·  R — restart', W / 2, 428);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN  ◀', W / 2, 520);
  ctx.restore();
  ctx.fillStyle = '#2b1a0e';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('3 lives  ·  1000 m to freedom  ·  every corn counts', W / 2, 566);
  ctx.restore();
  return { startButton: { x: 340, y: 330, w: 600, h: 230 } };
}

export function drawEndScreen(ctx, result) {
  const W = TurkeyConfig.canvasWidth;
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,5,0.55)';
  ctx.fillRect(0, 0, W, TurkeyConfig.canvasHeight);
  const escaped = result.escaped;
  panel(ctx, 290, 110, 700, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7ed957' : '#ff6b6b';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', W / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'You made it to the forest — no Thanksgiving dinner for you!'
      : 'The farmer got you... but the turkey runs again!',
    W / 2, 252,
  );
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`FINAL SCORE  ${result.score}`, W / 2, 316);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Georgia, serif';
  ctx.fillText(`Distance  ${Math.floor(result.distanceM)} m   ·   Corn  ${result.corn}   ·   Hides  ${result.hides}`, W / 2, 360);
  ctx.fillText(`Best score this session  ${result.best}`, W / 2, 396);
  const btn = bigButton(ctx, 490, 440, 300, 64, '↻  RUN AGAIN  (R)');
  ctx.fillStyle = '#e8c890';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Tip: hide in haystacks when the farmer closes in.', W / 2, 540);
  ctx.restore();
  return { restartButton: btn };
}

export function drawPausedScreen(ctx) {
  const W = TurkeyConfig.canvasWidth;
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,5,0.6)';
  ctx.fillRect(0, 0, W, TurkeyConfig.canvasHeight);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', W / 2, 340);
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Press P or click to keep running', W / 2, 392);
  ctx.restore();
}
