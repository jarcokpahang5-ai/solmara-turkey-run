// Turkey: the player. A plucky bird with a run cycle, a jump, a
// second flap in mid-air, a duck, and a short dash. All of the bird is
// drawn with canvas shapes — no image files.
export const GROUND_Y = 470;
export const TURKEY_X = 190;

const GRAVITY = 2300;
const JUMP_VELOCITY = -820;
const FLAP_VELOCITY = -700;

export class Turkey {
  constructor() {
    this.x = TURKEY_X;
    this.y = GROUND_Y;
    this.vy = 0;
    this.width = 62;
    this.height = 58;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.ducking = false;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.runPhase = 0;
    this.hidden = false;
    this.gobbleTimer = 4;
    this.sayGobble = false;
  }

  get speedBonus() {
    return this.dashTime > 0 ? 260 : 0;
  }

  jump(sound) {
    if (this.onGround) {
      this.vy = JUMP_VELOCITY;
      this.onGround = false;
      this.jumpsUsed = 1;
      this.ducking = false;
      sound.jump();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = FLAP_VELOCITY;
      this.jumpsUsed = 2;
      sound.flap();
      return true;
    }
    return false;
  }

  startDash(sound) {
    if (this.dashCooldown <= 0 && this.dashTime <= 0) {
      this.dashTime = 0.35;
      this.dashCooldown = 2.2;
      sound.dash();
      return true;
    }
    return false;
  }

  update(dt, speed, duckHeld) {
    this.ducking = duckHeld && this.onGround;
    if (this.dashTime > 0) this.dashTime -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;
    this.gobbleTimer -= dt;
    if (this.gobbleTimer <= 0) {
      this.sayGobble = true;
      this.gobbleTimer = 5 + Math.random() * 4;
    }

    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;
    }
    this.runPhase += dt * (speed / 28);
  }

  // The hitbox the obstacles test against; ducking shrinks it.
  hitbox() {
    const height = this.ducking ? 34 : this.height;
    return {
      x: this.x - 24,
      y: this.y - height,
      w: 48,
      h: height,
    };
  }

  draw(ctx) {
    if (this.invulnerable > 0 && Math.floor(this.invulnerable * 12) % 2 === 0) return;
    const x = this.x;
    const y = this.y;
    const bob = this.onGround ? Math.sin(this.runPhase) * 3 : 0;
    const squash = this.ducking ? 0.62 : 1;

    ctx.save();
    ctx.translate(x, y + bob);
    if (this.dashTime > 0) {
      // Speed lines while dashing.
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.8)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const ly = -20 - i * 12;
        ctx.beginPath();
        ctx.moveTo(-34, ly);
        ctx.lineTo(-62 - i * 8, ly);
        ctx.stroke();
      }
    }
    ctx.scale(1, squash);

    // Tail fan: five autumn feathers.
    const featherColors = ['#c1440e', '#d97b29', '#e8a93d', '#8a5a2b', '#b03a2e'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.translate(-16, -30);
      ctx.rotate(angle);
      ctx.fillStyle = featherColors[i];
      ctx.beginPath();
      ctx.ellipse(0, -22, 7, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4d35e';
      ctx.beginPath();
      ctx.ellipse(0, -30, 3.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body: a plump brown oval.
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(4, -22, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping with the run.
    const wingSwing = this.onGround ? Math.sin(this.runPhase) * 0.35 : -0.9;
    ctx.save();
    ctx.translate(-4, -28);
    ctx.rotate(wingSwing);
    ctx.fillStyle = '#4e2e18';
    ctx.beginPath();
    ctx.ellipse(-8, 0, 16, 9, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Legs, scissoring while running, tucked while airborne.
    ctx.strokeStyle = '#e8a93d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legSwing = this.onGround ? Math.sin(this.runPhase) * 10 : 6;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -6);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Neck and head.
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.ellipse(22, -52, 9, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#a34d2d';
    ctx.beginPath();
    ctx.arc(28, -64, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f4a259';
    ctx.beginPath();
    ctx.moveTo(38, -66);
    ctx.lineTo(50, -62);
    ctx.lineTo(38, -58);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.ellipse(40, -54, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye: wide, worried, very much alive.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(30, -68, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(31.5, -68, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (this.sayGobble) {
      ctx.save();
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff8e7';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 4;
      const text = 'GOBBLE!';
      ctx.strokeText(text, x + 34, y - 96);
      ctx.fillText(text, x + 34, y - 96);
      ctx.restore();
      this.sayGobble = false;
    }
  }
}
