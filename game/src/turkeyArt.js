// Turkey Run art: every sprite is drawn with canvas paths (no image files),
// in one warm autumn palette, so the game reads at a glance even shrunk small.
export const Palette = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5e3a17',
  turkeyFeather: '#a06a35',
  turkeyRed: '#c0392b',
  turkeyBeak: '#e67e22',
  farmerShirt: '#3e6fb0',
  farmerSkin: '#e8b98a',
  farmerHat: '#7a4a21',
  ovenBody: '#4a4a55',
  ovenGlow: '#ff7b24',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#5b2d1e',
  cornYellow: '#f9d423',
  hayGold: '#d9a441',
  leafGreen: '#4e7a3a',
};

export function drawTurkey(ctx, x, y, scale, opts) {
  const o = opts || {};
  const bob = o.bob || 0;
  const sliding = !!o.sliding;
  const hidden = !!o.hidden;
  const blink = !!o.blink;
  if (hidden) return;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  if (blink) ctx.globalAlpha = 0.35;
  // Fanned tail feathers.
  ctx.fillStyle = Palette.turkeyFeather;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-26, -26, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = Palette.turkeyDark;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.arc(-26, -48, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = Palette.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Palette.turkeyFeather;
  ctx.beginPath();
  ctx.ellipse(-6, 8, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck + head.
  ctx.strokeStyle = Palette.turkeyBody;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(22, -14);
  ctx.quadraticCurveTo(34, -34, 30, -46);
  ctx.stroke();
  ctx.fillStyle = Palette.turkeyBody;
  ctx.beginPath();
  ctx.arc(30, -50, 13, 0, Math.PI * 2);
  ctx.fill();
  // Wattle + beak.
  ctx.fillStyle = Palette.turkeyRed;
  ctx.beginPath();
  ctx.ellipse(34, -38, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Palette.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(38, -54);
  ctx.lineTo(54, -48);
  ctx.lineTo(38, -44);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(34, -54, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(35, -55, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs (tucked when sliding).
  ctx.strokeStyle = Palette.turkeyBeak;
  ctx.lineWidth = 5;
  const legSwing = sliding ? 0 : (o.legSwing || 0);
  ctx.beginPath();
  ctx.moveTo(-8, 22);
  ctx.lineTo(-8 + legSwing, 44);
  ctx.moveTo(10, 22);
  ctx.lineTo(10 - legSwing, 44);
  ctx.stroke();
  // Wing.
  ctx.fillStyle = Palette.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, -6, 20, 11, sliding ? -0.5 : -0.15 + (o.wingFlap || 0), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, x, y, scale, opts) {
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const swing = o.legSwing || 0;
  // Legs.
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-4, -58);
  ctx.lineTo(-4 + swing, 0);
  ctx.moveTo(6, -58);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = Palette.farmerShirt;
  ctx.fillRect(-20, -108, 42, 54);
  ctx.fillStyle = '#2c4a73';
  ctx.fillRect(-18, -78, 38, 26);
  // Arms reaching forward, grabbing.
  ctx.strokeStyle = Palette.farmerShirt;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(16, -100);
  ctx.lineTo(38, -84 + (o.reach || 0));
  ctx.moveTo(16, -92);
  ctx.lineTo(36, -72 + (o.reach || 0));
  ctx.stroke();
  ctx.fillStyle = Palette.farmerSkin;
  ctx.beginPath();
  ctx.arc(40, -82 + (o.reach || 0), 6, 0, Math.PI * 2);
  ctx.arc(38, -70 + (o.reach || 0), 6, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = Palette.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -122, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Palette.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -132, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -148, 26, 17);
  // Angry moustache + eyes.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-10, -116, 20, 4);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-6, -126, 2, 0, Math.PI * 2);
  ctx.arc(6, -126, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawOven(ctx, x, groundY, w, h, glow) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = Palette.ovenBody;
  ctx.fillRect(0, -h, w, h);
  ctx.fillStyle = '#33333d';
  ctx.fillRect(0, -h, w, 10);
  // Glowing door.
  const g = glow ? 0.75 + 0.25 * Math.sin(glow) : 0.8;
  ctx.fillStyle = `rgba(255,123,36,${g})`;
  ctx.fillRect(w * 0.18, -h * 0.62, w * 0.64, h * 0.5);
  ctx.strokeStyle = '#22222a';
  ctx.lineWidth = 4;
  ctx.strokeRect(w * 0.18, -h * 0.62, w * 0.64, h * 0.5);
  // Control knobs + chimney.
  ctx.fillStyle = '#dfe6ea';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(w * (0.25 + i * 0.25), -h + 22, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(w * 0.7, -h - 26, 16, 26);
  // Warning label.
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', w / 2, -h * 0.68);
  ctx.restore();
}

export function drawKnife(ctx, x, y, angle, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = Palette.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-70, -9);
  ctx.lineTo(52, -9);
  ctx.lineTo(70, 0);
  ctx.lineTo(52, 9);
  ctx.lineTo(-70, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = Palette.knifeHandle;
  ctx.fillRect(-108, -11, 42, 22);
  ctx.fillStyle = '#3a1d12';
  ctx.beginPath();
  ctx.arc(-98, 0, 3, 0, Math.PI * 2);
  ctx.arc(-80, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCorn(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = Palette.cornYellow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 17, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -13);
    ctx.lineTo(i * 5, 13);
    ctx.stroke();
  }
  ctx.fillStyle = Palette.leafGreen;
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHaystack(ctx, x, groundY, scale) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = Palette.hayGold;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.quadraticCurveTo(-48, -66, 0, -72);
  ctx.quadraticCurveTo(48, -66, 52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b07f2a';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 16, -58 + Math.abs(i) * 8);
    ctx.lineTo(i * 16 + 8, -8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFence(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-6, -64, 10, 64);
  ctx.fillRect(34, -64, 10, 64);
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(-16, -58, 70, 10);
  ctx.fillRect(-16, -32, 70, 10);
  ctx.restore();
}

export function drawPumpkin(ctx, x, groundY, scale) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e67e22';
  ctx.beginPath();
  ctx.ellipse(0, -20, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d35400';
  ctx.beginPath();
  ctx.ellipse(-10, -20, 8, 19, 0, 0, Math.PI * 2);
  ctx.ellipse(10, -20, 8, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Palette.leafGreen;
  ctx.fillRect(-3, -46, 6, 10);
  ctx.restore();
}
