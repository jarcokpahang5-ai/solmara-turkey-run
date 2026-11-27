// Obstacles and pickups for Gobble Run: fences to jump, hay bales to
// clear, puddles that slow the bird, carving knives that drop from the
// sky, ovens and swinging knives in the kitchen, and the corn,
// pumpkins and golden feathers worth chasing. The freedom gate ends
// the run at 1,000 metres.
import { GROUND_Y } from './turkey.js';
import { pickFrom, rangeFloat, rangeInt } from './rng.js';

export const FREEDOM_DISTANCE = 1000;

function obstacleForStage(rng, stageIndex) {
  const pool = ['fence', 'bale', 'puddle', 'corn', 'corn'];
  if (stageIndex >= 1) pool.push('bale', 'knife', 'corn', 'pumpkin');
  if (stageIndex >= 2) pool.push('oven', 'swing', 'knife', 'feather');
  return pickFrom(rng, pool);
}

export class ObstacleField {
  constructor(rng) {
    this.rng = rng;
    this.items = [];
    this.nextSpawnAt = 260;
    this.gateSpawned = false;
  }

  reset() {
    this.items = [];
    this.nextSpawnAt = 260;
    this.gateSpawned = false;
  }

  spawn(distanceMeters, stageIndex, speed) {
    const x = 1000;
    const kind = obstacleForStage(this.rng, stageIndex);
    const base = { kind, x, passed: false, hit: false };
    if (kind === 'fence') {
      this.items.push({ ...base, w: 26, h: 62, y: GROUND_Y });
    } else if (kind === 'bale') {
      this.items.push({ ...base, w: 58, h: 52, y: GROUND_Y });
    } else if (kind === 'puddle') {
      this.items.push({ ...base, w: 84, h: 14, y: GROUND_Y });
    } else if (kind === 'knife') {
      // A falling carving knife: a shadow warns where it will land.
      this.items.push({
        ...base, w: 18, h: 66, y: -80, vy: 0, state: 'telegraph', timer: 0.55,
        landX: x + rangeFloat(this.rng, -30, 30),
      });
    } else if (kind === 'oven') {
      this.items.push({ ...base, w: 96, h: 118, y: GROUND_Y });
    } else if (kind === 'swing') {
      this.items.push({
        ...base, w: 20, h: 90, y: 60, anchorX: x, angle: rangeFloat(this.rng, -0.5, 0.5),
        angularVelocity: rangeFloat(this.rng, 1.4, 2.0) * (this.rng() < 0.5 ? -1 : 1),
      });
    } else if (kind === 'corn') {
      const count = rangeInt(this.rng, 2, 4);
      for (let i = 0; i < count; i += 1) {
        this.items.push({
          kind: 'corn', x: x + i * 44, y: GROUND_Y - rangeInt(this.rng, 60, 120),
          w: 22, h: 26, passed: false, hit: false, bob: this.rng() * Math.PI * 2,
        });
      }
    } else if (kind === 'pumpkin') {
      this.items.push({ ...base, w: 34, h: 30, y: GROUND_Y - 92 });
    } else if (kind === 'feather') {
      this.items.push({ ...base, w: 26, h: 30, y: GROUND_Y - 150 });
    }
  }

  update(dt, speed, distanceMeters, stageIndex) {
    if (!this.gateSpawned && distanceMeters >= FREEDOM_DISTANCE - 40) {
      this.items.push({
        kind: 'gate', x: 1000, y: GROUND_Y, w: 30, h: 190, passed: false, hit: false,
      });
      this.gateSpawned = true;
    }
    if (distanceMeters >= this.nextSpawnAt) {
      this.spawn(distanceMeters, stageIndex, speed);
      const gap = rangeFloat(this.rng, 190, 330) + speed * 0.35;
      this.nextSpawnAt = distanceMeters + gap / 12;
    }
    for (const item of this.items) {
      item.x -= speed * dt;
      if (item.kind === 'knife') {
        if (item.state === 'telegraph') {
          item.timer -= dt;
          if (item.timer <= 0) {
            item.state = 'falling';
            item.vy = 0;
          }
        } else if (item.state === 'falling') {
          item.vy += 2600 * dt;
          item.y += item.vy * dt;
          if (item.y >= GROUND_Y - item.h) {
            item.y = GROUND_Y - item.h;
            item.state = 'stuck';
            item.timer = 0.9;
          }
        } else if (item.state === 'stuck') {
          item.timer -= dt;
        }
      }
      if (item.kind === 'swing') {
        item.angularVelocity += -Math.sin(item.angle) * 6 * dt;
        item.angle += item.angularVelocity * dt;
        item.anchorX -= speed * dt;
      }
      if (item.kind === 'corn' || item.kind === 'pumpkin' || item.kind === 'feather') {
        item.bob += dt * 4;
      }
    }
    this.items = this.items.filter((item) => {
      if (item.kind === 'knife' && item.state === 'stuck' && item.timer <= 0) return false;
      return item.x > -160;
    });
  }

  // Test the turkey's hitbox against every hazard. Returns the first
  // obstacle hit, or null. Pickups are handled separately.
  hitTest(box) {
    for (const item of this.items) {
      if (item.hit || item.passed) continue;
      if (item.kind === 'corn' || item.kind === 'pumpkin' || item.kind === 'feather') continue;
      if (item.kind === 'gate') continue;
      let ix;
      let iy;
      let iw;
      let ih;
      if (item.kind === 'knife') {
        if (item.state !== 'falling' && item.state !== 'stuck') continue;
        ix = item.landX - 9;
        iy = item.y;
        iw = 18;
        ih = item.h;
      } else if (item.kind === 'swing') {
        const px = item.anchorX + Math.sin(item.angle) * 120;
        const py = item.y + Math.cos(item.angle) * 120;
        ix = px - 12;
        iy = py - 45;
        iw = 24;
        ih = 90;
      } else {
        ix = item.x - item.w / 2;
        iy = item.y - item.h;
        iw = item.w;
        ih = item.h;
      }
      if (item.kind === 'puddle') {
        // A puddle does not hurt; it only slows the bird down.
        if (box.x < ix + iw && box.x + box.w > ix && box.y + box.h > iy && box.y < iy + ih) {
          return { kind: 'puddle', item };
        }
        continue;
      }
      if (box.x + 6 < ix + iw && box.x + box.w - 6 > ix &&
          box.y + 4 < iy + ih && box.y + box.h > iy + 6) {
        return { kind: item.kind, item };
      }
    }
    return null;
  }

  pickupTest(box) {
    const got = [];
    for (const item of this.items) {
      if (item.hit) continue;
      if (item.kind !== 'corn' && item.kind !== 'pumpkin' && item.kind !== 'feather') continue;
      const ix = item.x - item.w / 2;
      const iy = item.y - item.h / 2;
      if (box.x < ix + item.w && box.x + box.w > ix &&
          box.y < iy + item.h && box.y + box.h > iy) {
        item.hit = true;
        got.push(item.kind);
      }
    }
    return got;
  }

  gateReached(box) {
    for (const item of this.items) {
      if (item.kind === 'gate' && !item.passed) {
        if (box.x + box.w > item.x - 15) return true;
      }
    }
    return false;
  }

  draw(ctx, time) {
    for (const item of this.items) {
      if (item.kind === 'fence') this.drawFence(ctx, item);
      else if (item.kind === 'bale') this.drawBale(ctx, item);
      else if (item.kind === 'puddle') this.drawPuddle(ctx, item);
      else if (item.kind === 'knife') this.drawKnife(ctx, item);
      else if (item.kind === 'oven') this.drawOven(ctx, item, time);
      else if (item.kind === 'swing') this.drawSwingKnife(ctx, item);
      else if (item.kind === 'corn') this.drawCorn(ctx, item);
      else if (item.kind === 'pumpkin') this.drawPumpkin(ctx, item);
      else if (item.kind === 'feather') this.drawFeather(ctx, item);
      else if (item.kind === 'gate') this.drawGate(ctx, item);
    }
  }

  drawFence(ctx, item) {
    const x = item.x - item.w / 2;
    const y = item.y - item.h;
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, y, 8, item.h);
    ctx.fillRect(x + item.w - 8, y, 8, item.h);
    ctx.fillStyle = '#a06a35';
    ctx.fillRect(x - 4, y + 8, item.w + 8, 9);
    ctx.fillRect(x - 4, y + 30, item.w + 8, 9);
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 8);
    ctx.lineTo(x + item.w + 4, y + 8);
    ctx.lineTo(x + item.w + 4, y + 17);
    ctx.lineTo(x - 4, y + 17);
    ctx.closePath();
    ctx.fill();
  }

  drawBale(ctx, item) {
    const x = item.x - item.w / 2;
    const y = item.y - item.h;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + item.w / 2, y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07f24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + item.w / 2, y + item.h / 2, item.w / 2 - 8, item.h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + item.w / 2, y + item.h / 2, item.w / 2 - 17, item.h / 2 - 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPuddle(ctx, item) {
    const x = item.x - item.w / 2;
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath();
    ctx.ellipse(x + item.w / 2, item.y - 5, item.w / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + item.w / 2 - 12, item.y - 7, 16, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKnife(ctx, item) {
    if (item.state === 'telegraph') {
      // A red warning X marks the landing spot.
      const pulse = 0.5 + 0.5 * Math.sin(item.timer * 24);
      ctx.strokeStyle = `rgba(214, 40, 40, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 5;
      const cx = item.landX;
      ctx.beginPath();
      ctx.moveTo(cx - 14, GROUND_Y - 14);
      ctx.lineTo(cx + 14, GROUND_Y + 2);
      ctx.moveTo(cx + 14, GROUND_Y - 14);
      ctx.lineTo(cx - 14, GROUND_Y + 2);
      ctx.stroke();
      return;
    }
    const x = item.landX;
    ctx.save();
    ctx.translate(x, item.y + item.h / 2);
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(0, -item.h / 2);
    ctx.lineTo(9, item.h / 2 - 14);
    ctx.lineTo(-9, item.h / 2 - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e2e18';
    ctx.fillRect(-6, item.h / 2 - 16, 12, 16);
    ctx.restore();
  }

  drawOven(ctx, item, time) {
    const x = item.x - item.w / 2;
    const y = item.y - item.h;
    // Heat shimmer: wavy orange lines above the oven.
    ctx.strokeStyle = 'rgba(255, 120, 40, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const hx = x + 16 + i * 32;
      const wobble = Math.sin(time * 6 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(hx + wobble, y - 6);
      ctx.quadraticCurveTo(hx - wobble, y - 26, hx + wobble, y - 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(x, y, item.w, item.h);
    ctx.fillStyle = '#565656';
    ctx.fillRect(x + 6, y + 6, item.w - 12, 26);
    // The glowing oven window: dinner is cooking in there.
    ctx.fillStyle = '#ff7b24';
    ctx.fillRect(x + 12, y + 44, item.w - 24, 34);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(x + item.w / 2, y + 61, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(x + 8, y + 88, item.w - 16, 6);
    ctx.fillStyle = '#e8e8e8';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText('HOT!', x + item.w / 2 - 14, y + 20);
  }

  drawSwingKnife(ctx, item) {
    const px = item.anchorX + Math.sin(item.angle) * 120;
    const py = item.y + Math.cos(item.angle) * 120;
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(item.anchorX, item.y);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-item.angle);
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(0, -45);
    ctx.lineTo(10, 30);
    ctx.lineTo(-10, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e2e18';
    ctx.fillRect(-6, 28, 12, 16);
    ctx.restore();
  }

  drawCorn(ctx, item) {
    const bobY = Math.sin(item.bob) * 4;
    const x = item.x;
    const y = item.y + bobY;
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + i * 4, y, 2, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5a9e3f';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 10);
    ctx.lineTo(x, y + 20);
    ctx.lineTo(x + 8, y + 10);
    ctx.closePath();
    ctx.fill();
  }

  drawPumpkin(ctx, item) {
    const bobY = Math.sin(item.bob) * 4;
    const x = item.x;
    const y = item.y + bobY;
    ctx.fillStyle = '#e86f2a';
    ctx.beginPath();
    ctx.ellipse(x, y, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c1440e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5a9e3f';
    ctx.fillRect(x - 2, y - 18, 4, 8);
  }

  drawFeather(ctx, item) {
    const bobY = Math.sin(item.bob) * 4;
    const x = item.x;
    const y = item.y + bobY;
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c1440e';
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 4, 8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGate(ctx, item) {
    const x = item.x - item.w / 2;
    const y = item.y - item.h;
    ctx.fillStyle = '#5a9e3f';
    ctx.fillRect(x, y, 12, item.h);
    ctx.fillRect(x + item.w - 12, y, 12, item.h);
    ctx.fillStyle = '#f4d35e';
    ctx.fillRect(x, y, item.w, 26);
    ctx.fillStyle = '#5b2d0e';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText('FREEDOM', x + item.w / 2 - 34, y - 8);
    ctx.fillStyle = 'rgba(90, 158, 63, 0.25)';
    ctx.fillRect(x + 12, y + 26, item.w - 24, item.h - 26);
  }
}
