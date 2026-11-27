// HUD and screens: the score bar, hearts, farmer-proximity meter,
// stage banners, the title screen and both end screens. Buttons are
// plain rectangles hit-tested against the mouse.
export class Hud {
  constructor() {
    this.banner = '';
    this.bannerTimer = 0;
    this.flash = '';
    this.flashTimer = 0;
  }

  showBanner(text) {
    this.banner = text;
    this.bannerTimer = 2.2;
  }

  showFlash(text) {
    this.flash = text;
    this.flashTimer = 1.4;
  }

  update(dt) {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.flashTimer > 0) this.flashTimer -= dt;
  }

  drawBar(ctx, state) {
    // Top bar: score, distance, lives, mute.
    ctx.fillStyle = 'rgba(43, 26, 14, 0.72)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 940, 52, 12);
    ctx.fill();

    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 26, 44);

    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m`, 480, 38);
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#f4d35e';
    ctx.fillText(state.stageName, 480, 56);

    // Hearts.
    ctx.textAlign = 'left';
    for (let i = 0; i < 3; i += 1) {
      const hx = 700 + i * 36;
      const hy = 36;
      ctx.fillStyle = i < state.lives ? '#d62828' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 6);
      ctx.bezierCurveTo(hx - 12, hy - 6, hx - 2, hy - 14, hx, hy - 6);
      ctx.bezierCurveTo(hx + 2, hy - 14, hx + 12, hy - 6, hx, hy + 6);
      ctx.fill();
    }

    // Farmer proximity: how close the farmer is, in metres.
    const gapMeters = Math.max(0, Math.round(state.farmerGap / 12));
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`FARMER ${gapMeters}m BEHIND`, 934, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(800, 42, 134, 8);
    ctx.fillStyle = gapMeters < 5 ? '#d62828' : '#e8a93d';
    ctx.fillRect(800, 42, 134 * (state.farmerGap / 230), 8);
    ctx.textAlign = 'left';

    // Dash cooldown pip, on its own dark pill so it reads over the sky.
    if (state.dashReady) {
      ctx.fillStyle = 'rgba(43, 26, 14, 0.72)';
      ctx.beginPath();
      ctx.roundRect(10, 68, 168, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#7fd4ff';
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillText('DASH READY  [Shift]', 20, 86);
    }

    if (this.bannerTimer > 0) {
      const alpha = Math.min(1, this.bannerTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 8;
      ctx.strokeText(this.banner, 480, 180);
      ctx.fillText(this.banner, 480, 180);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    if (this.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.flashTimer);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 6;
      ctx.strokeText(this.flash, 480, 230);
      ctx.fillText(this.flash, 480, 230);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  drawButton(ctx, x, y, w, h, label, hovered) {
    ctx.fillStyle = hovered ? '#e8a93d' : '#d97b29';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
    ctx.textAlign = 'left';
    return { x, y, w, h };
  }

  drawTitle(ctx, mouse) {
    // Warm autumn backdrop with a big friendly turkey.
    const sky = ctx.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, '#f7b267');
    sky.addColorStop(0.6, '#e8833a');
    sky.addColorStop(1, '#8a5a2b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 540);

    // Sun and drifting leaves.
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(820, 80, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c1440e';
    for (let i = 0; i < 14; i += 1) {
      const lx = (i * 137) % 960;
      const ly = (i * 89) % 540;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 4, i, 0, Math.PI * 2);
      ctx.fill();
    }

    // The farm, small and far away.
    ctx.fillStyle = '#a63a2e';
    ctx.fillRect(90, 400, 150, 90);
    ctx.fillStyle = '#7a2a20';
    ctx.beginPath();
    ctx.moveTo(78, 402);
    ctx.lineTo(165, 350);
    ctx.lineTo(252, 402);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b07a3f';
    ctx.fillRect(0, 488, 960, 52);

    // Title.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = '#5b2d0e';
    ctx.lineWidth = 10;
    ctx.strokeText('GOBBLE RUN', 480, 128);
    ctx.fillText('GOBBLE RUN', 480, 128);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.strokeText('The Great Turkey Escape', 480, 172);
    ctx.fillText('The Great Turkey Escape', 480, 172);

    // The hero turkey, big and standing on the farmyard ground.
    ctx.save();
    ctx.translate(300, 488);
    ctx.scale(1.15, 1.15);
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
      ctx.restore();
    }
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a34d2d';
    ctx.beginPath();
    ctx.arc(28, -64, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4a259';
    ctx.beginPath();
    ctx.moveTo(38, -66);
    ctx.lineTo(50, -62);
    ctx.lineTo(38, -58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.ellipse(40, -54, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(30, -68, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(31.5, -68, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // The farmer, waiting at the right with his pitchfork.
    ctx.fillStyle = '#33507a';
    ctx.fillRect(836, 440, 30, 48);
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(836, 424, 30, 18);
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(851, 410, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c95a';
    ctx.beginPath();
    ctx.ellipse(851, 400, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(872, 396);
    ctx.lineTo(868, 470);
    ctx.stroke();

    // How to play.
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText('Thanksgiving is coming. The farmer wants dinner. RUN!', 480, 214);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('Jump / flap: SPACE, ↑ or CLICK   •   Duck: ↓   •   Dash: SHIFT', 480, 240);
    ctx.fillText('Grab corn, dodge fences, knives and the oven — reach the woods at 1,000 m!', 480, 266);

    const hovered = mouse.x >= 380 && mouse.x <= 580 && mouse.y >= 425 && mouse.y <= 477;
    const button = this.drawButton(ctx, 380, 425, 200, 52, '▶  START RUN', hovered);
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText('or press ENTER  •  M mutes the sound', 480, 506);
    ctx.textAlign = 'left';
    return button;
  }

  drawEnd(ctx, result, mouse) {
    ctx.fillStyle = 'rgba(43, 26, 14, 0.62)';
    ctx.fillRect(0, 0, 960, 540);
    ctx.textAlign = 'center';
    if (result.escaped) {
      ctx.fillStyle = '#7fd47f';
      ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
      ctx.strokeStyle = '#1e4d1e';
      ctx.lineWidth = 8;
      ctx.strokeText('ESCAPED!', 480, 150);
      ctx.fillText('ESCAPED!', 480, 150);
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
      ctx.fillText('You made it to the woods — no Thanksgiving dinner today!', 480, 196);
    } else {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
      ctx.strokeStyle = '#5b1a10';
      ctx.lineWidth = 8;
      ctx.strokeText('CAUGHT!', 480, 150);
      ctx.fillText('CAUGHT!', 480, 150);
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
      ctx.fillText('The farmer got you... but a brave bird always runs again.', 480, 196);
    }

    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText(`SCORE  ${result.score}`, 480, 268);
    ctx.fillStyle = '#fff8e7';
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillText(`Distance  ${Math.floor(result.distance)} m   •   Corn  ${result.corn}   •   Best stage  ${result.stageName}`, 480, 306);

    const hovered = mouse.x >= 360 && mouse.x <= 600 && mouse.y >= 360 && mouse.y <= 412;
    const button = this.drawButton(ctx, 360, 360, 240, 52, '↻  RUN AGAIN', hovered);
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText('or press R', 480, 446);
    ctx.textAlign = 'left';
    return button;
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 480, 270);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P to keep running', 480, 310);
    ctx.textAlign = 'left';
  }
}
