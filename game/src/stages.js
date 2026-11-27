// Stages: the run's three acts — the farmyard, the cornfield, and the
// farmhouse kitchen — each with its own palette, scenery and banner.
// The turkey escapes through all three to reach the woods.
import { mulberry32, rangeFloat } from './rng.js';

export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    sun: '#ffd23e',
    ground: '#b07a3f',
    groundTop: '#8a5a2b',
    hills: '#a06a35',
  },
  {
    name: 'THE CORNFIELD',
    from: 300,
    skyTop: '#e8833a',
    skyBottom: '#c1440e',
    sun: '#ff9e3d',
    ground: '#9c6b30',
    groundTop: '#7a4a21',
    hills: '#8a5a2b',
  },
  {
    name: 'THE KITCHEN',
    from: 700,
    skyTop: '#6b4226',
    skyBottom: '#3d2b1f',
    sun: '#ffb347',
    ground: '#c9a86a',
    groundTop: '#8a6d3b',
    hills: '#5b3a1a',
  },
];

export function stageFor(distanceMeters) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distanceMeters >= STAGES[i].from) index = i;
  }
  return { stage: STAGES[index], index };
}

export class Scenery {
  constructor(seed) {
    this.rng = mulberry32(seed);
    this.leaves = [];
    for (let i = 0; i < 26; i += 1) {
      this.leaves.push({
        x: this.rng() * 960,
        y: this.rng() * 540,
        size: rangeFloat(this.rng, 4, 9),
        speed: rangeFloat(this.rng, 18, 46),
        sway: rangeFloat(this.rng, 0.5, 2),
        phase: this.rng() * Math.PI * 2,
        color: ['#c1440e', '#d97b29', '#e8a93d', '#b03a2e'][Math.floor(this.rng() * 4)],
      });
    }
    this.clouds = [];
    for (let i = 0; i < 5; i += 1) {
      this.clouds.push({
        x: this.rng() * 960,
        y: 40 + this.rng() * 90,
        speed: rangeFloat(this.rng, 6, 14),
        scale: rangeFloat(this.rng, 0.7, 1.4),
      });
    }
  }

  update(dt, speed) {
    for (const leaf of this.leaves) {
      leaf.y += leaf.speed * dt;
      leaf.x += Math.sin(leaf.phase + leaf.y * 0.02) * leaf.sway + speed * dt * 0.08;
      leaf.phase += dt;
      if (leaf.y > 545) {
        leaf.y = -10;
        leaf.x = this.rng() * 960;
      }
      if (leaf.x > 970) leaf.x = -10;
    }
    for (const cloud of this.clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -140) {
        cloud.x = 1000;
        cloud.y = 40 + this.rng() * 90;
      }
    }
  }

  drawBackground(ctx, stage, distanceMeters, time) {
    const width = 960;
    const height = 540;
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Sun.
    ctx.fillStyle = stage.sun;
    ctx.beginPath();
    ctx.arc(830, 84, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 62, 0.35)';
    ctx.beginPath();
    ctx.arc(830, 84, 58 + Math.sin(time * 0.8) * 4, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds (not in the kitchen).
    if (stage.name !== 'THE KITCHEN') {
      ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
      for (const cloud of this.clouds) {
        ctx.beginPath();
        ctx.ellipse(cloud.x, cloud.y, 52 * cloud.scale, 18 * cloud.scale, 0, 0, Math.PI * 2);
        ctx.ellipse(cloud.x + 30 * cloud.scale, cloud.y + 6, 34 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rolling hills, parallaxed by distance.
    ctx.fillStyle = stage.hills;
    const hillOffset = (distanceMeters * 12) % 480;
    for (let i = -1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(i * 480 + 240 - hillOffset, 470, 190, Math.PI, 0);
      ctx.fill();
    }

    if (stage.name === 'THE FARMYARD') this.drawFarmyard(ctx, distanceMeters);
    else if (stage.name === 'THE CORNFIELD') this.drawCornfield(ctx, distanceMeters);
    else this.drawKitchen(ctx, distanceMeters, time);

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, 470, width, 70);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, 470, width, 8);

    // Falling autumn leaves.
    for (const leaf of this.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(leaf.phase) * 0.8);
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFarmyard(ctx, distanceMeters) {
    // A red barn, parallaxed slowly past.
    const barnX = 700 - ((distanceMeters * 12) % 1600);
    if (barnX > -260 && barnX < 1000) {
      ctx.fillStyle = '#a63a2e';
      ctx.fillRect(barnX, 330, 220, 140);
      ctx.fillStyle = '#7a2a20';
      ctx.beginPath();
      ctx.moveTo(barnX - 14, 332);
      ctx.lineTo(barnX + 110, 268);
      ctx.lineTo(barnX + 234, 332);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4d35e';
      ctx.beginPath();
      ctx.arc(barnX + 110, 380, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a2a20';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(barnX + 110, 380, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(barnX + 110, 354);
      ctx.lineTo(barnX + 110, 406);
      ctx.moveTo(barnX + 84, 380);
      ctx.lineTo(barnX + 136, 380);
      ctx.stroke();
      ctx.fillStyle = '#5b2d0e';
      ctx.fillRect(barnX + 86, 420, 48, 50);
    }
    // Fence posts marching past.
    ctx.fillStyle = '#7a4a21';
    const offset = (distanceMeters * 12) % 120;
    for (let x = -offset; x < 960; x += 120) {
      ctx.fillRect(x, 438, 8, 32);
      ctx.fillRect(x + 8, 446, 104, 6);
    }
  }

  drawCornfield(ctx, distanceMeters) {
    // Rows of tall cornstalks.
    const offset = (distanceMeters * 12) % 90;
    for (let x = -offset; x < 960; x += 90) {
      ctx.strokeStyle = '#5a9e3f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, 470);
      ctx.lineTo(x + 6, 360);
      ctx.stroke();
      ctx.fillStyle = '#f4d35e';
      ctx.beginPath();
      ctx.ellipse(x + 14, 400, 8, 14, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f7a2e';
      ctx.beginPath();
      ctx.ellipse(x - 8, 400, 14, 5, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // A scarecrow keeping watch.
    const scareX = 520 - ((distanceMeters * 12) % 1900);
    if (scareX > -80 && scareX < 1000) {
      ctx.strokeStyle = '#6b4226';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(scareX, 470);
      ctx.lineTo(scareX, 350);
      ctx.moveTo(scareX - 34, 380);
      ctx.lineTo(scareX + 34, 380);
      ctx.stroke();
      ctx.fillStyle = '#c1440e';
      ctx.beginPath();
      ctx.arc(scareX, 338, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c95a';
      ctx.beginPath();
      ctx.ellipse(scareX, 326, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawKitchen(ctx, distanceMeters, time) {
    // Warm wallpaper, a window, hanging pots, and the dreaded oven
    // glow on the wall — the turkey is inside the house now.
    ctx.fillStyle = '#d9b380';
    ctx.fillRect(0, 90, 960, 380);
    ctx.fillStyle = '#e8cfa0';
    for (let y = 110; y < 460; y += 56) {
      for (let x = 20; x < 960; x += 112) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Window with the woods outside — freedom, visible at last.
    ctx.fillStyle = '#7fb3d5';
    ctx.fillRect(80, 130, 150, 120);
    ctx.fillStyle = '#5a9e3f';
    ctx.beginPath();
    ctx.arc(120, 240, 34, Math.PI, 0);
    ctx.arc(190, 240, 30, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 130, 150, 120);
    ctx.beginPath();
    ctx.moveTo(155, 130);
    ctx.lineTo(155, 250);
    ctx.moveTo(80, 190);
    ctx.lineTo(230, 190);
    ctx.stroke();
    // Hanging pots.
    ctx.strokeStyle = '#3d3d3d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      const px = 480 + i * 110;
      ctx.beginPath();
      ctx.moveTo(px, 90);
      ctx.lineTo(px, 130);
      ctx.stroke();
      ctx.fillStyle = '#565656';
      ctx.beginPath();
      ctx.arc(px, 150, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    // Checkered kitchen floor.
    for (let x = 0; x < 960; x += 60) {
      ctx.fillStyle = (x / 60) % 2 === 0 ? '#b98a5a' : '#8a6d3b';
      ctx.fillRect(x, 470, 60, 70);
    }
    // Oven glow pulsing on the far wall.
    const glow = 0.12 + 0.06 * Math.sin(time * 2);
    ctx.fillStyle = `rgba(255, 123, 36, ${glow})`;
    ctx.fillRect(0, 90, 960, 380);
  }
}
