// Farmer: the chaser. He never leaves the screen — he hangs off the
// left edge, and the gap between him and the turkey is the real
// health bar. Stumble and he closes in; run clean and he falls back.
// He shouts comic threats as he runs.
import { GROUND_Y } from './turkey.js';

const SHOUTS = [
  'Come back here, dinner!',
  "You can't outrun Thanksgiving!",
  'My oven is preheated!',
  'Get back in the barn!',
  'That bird is MINE!',
  'Gravy waits for no turkey!',
];

export class Farmer {
  constructor() {
    // Gap in pixels between the farmer's hands and the turkey.
    this.gap = 150;
    this.maxGap = 230;
    this.runPhase = 0;
    this.shout = '';
    this.shoutTimer = 3;
    this.shoutShown = 0;
    this.caughtPose = false;
  }

  get x() {
    return 190 - this.gap - 46;
  }

  update(dt, turkeySpeed, cleanRunning) {
    this.runPhase += dt * (turkeySpeed / 24);
    if (cleanRunning) this.gap = Math.min(this.maxGap, this.gap + dt * 3);
    this.shoutTimer -= dt;
    if (this.shoutTimer <= 0) {
      this.shout = SHOUTS[Math.floor(Math.random() * SHOUTS.length)];
      this.shoutShown = 2.2;
      this.shoutTimer = 5 + Math.random() * 3;
    }
    if (this.shoutShown > 0) this.shoutShown -= dt;
  }

  stumblePenalty() {
    this.gap = Math.max(0, this.gap - 58);
  }

  cornBonus() {
    this.gap = Math.min(this.maxGap, this.gap + 9);
  }

  draw(ctx) {
    const x = this.x;
    const y = GROUND_Y;
    if (x < -160) return; // Fully off-screen; the turkey is safe for now.
    const bob = Math.sin(this.runPhase) * 3;

    ctx.save();
    ctx.translate(x, y + bob);

    // Legs, pumping hard.
    const swing = Math.sin(this.runPhase) * 12;
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - swing, 0);
    ctx.stroke();

    // Overalls.
    ctx.fillStyle = '#33507a';
    ctx.fillRect(-16, -96, 32, 48);
    ctx.fillStyle = '#2a4266';
    ctx.fillRect(-16, -96, 7, 48);
    ctx.fillRect(9, -96, 7, 48);
    // Shirt.
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(-16, -112, 32, 20);

    // Arms reaching forward, one gripping the pitchfork.
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(10, -106);
    ctx.lineTo(34, -88);
    ctx.moveTo(-10, -106);
    ctx.lineTo(-30, -92);
    ctx.stroke();

    // Pitchfork.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, -128);
    ctx.lineTo(30, -72);
    ctx.stroke();
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(34 + i * 6, -128);
      ctx.lineTo(34 + i * 6, -142);
      ctx.stroke();
    }

    // Head and straw hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -126, 13, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(-9, -120, 18, 4);
    // Angry eyes.
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(-5, -130, 2, 0, Math.PI * 2);
    ctx.arc(5, -130, 2, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c95a';
    ctx.beginPath();
    ctx.ellipse(0, -136, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, -150, 22, 14);
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(-11, -140, 22, 4);

    ctx.restore();

    if (this.shoutShown > 0 && this.shout) {
      ctx.save();
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      const width = ctx.measureText(this.shout).width + 22;
      const bx = Math.max(8, x - 10);
      const by = y - 196;
      ctx.fillStyle = 'rgba(255, 248, 231, 0.95)';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, width, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5b2d0e';
      ctx.fillText(this.shout, bx + 11, by + 21);
      // Speech tail.
      ctx.beginPath();
      ctx.moveTo(bx + 18, by + 30);
      ctx.lineTo(bx + 30, by + 44);
      ctx.lineTo(bx + 34, by + 30);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 248, 231, 0.95)';
      ctx.fill();
      ctx.restore();
    }
  }
}
