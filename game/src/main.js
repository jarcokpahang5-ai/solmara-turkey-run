// Gobble Run — the game itself: state machine, main loop, collisions
// and the deterministic screenshot mode (?shot=title|play|caught|
// escaped&seed=N) that stages one frozen frame for the entry's
// screenshots. The game runs from its own files, offline, with
// keyboard and mouse.
import { SoundBank } from './audio.js';
import { Farmer } from './farmer.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { ObstacleField, FREEDOM_DISTANCE } from './obstacles.js';
import { mulberry32 } from './rng.js';
import { Scenery, stageFor } from './stages.js';
import { Turkey } from './turkey.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

export class Game {
  constructor() {
    this.sound = new SoundBank();
    this.input = new Input(canvas);
    this.input.onFirstGesture = () => this.sound.unlock();
    this.hud = new Hud();
    this.rng = mulberry32(seed);
    this.scenery = new Scenery(seed);
    this.state = 'title';
    this.frozen = false;
    this.time = 0;
    this.distance = 0;
    this.bonus = 0;
    this.corn = 0;
    this.lives = 3;
    this.paused = false;
    this.titleButton = null;
    this.endButton = null;
    this.mouse = { x: 0, y: 0 };
    this.resetRun();
    this.prepareShotMode();
  }

  get score() {
    return Math.floor(this.distance) + this.bonus;
  }

  get speed() {
    const base = 260 + Math.min(180, this.distance * 0.35);
    return base + this.turkey.speedBonus;
  }

  resetRun() {
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.field = new ObstacleField(this.rng);
    this.distance = 0;
    this.bonus = 0;
    this.corn = 0;
    this.lives = 3;
    this.stageIndex = 0;
    this.inPuddle = false;
    this.state = 'playing';
  }

  startFromTitle() {
    this.rng = mulberry32((Math.random() * 1e9) | 0);
    this.scenery = new Scenery((Math.random() * 1e9) | 0);
    this.resetRun();
    this.hud.showBanner('THE FARMYARD');
    this.sound.gobble();
  }

  // Screenshot mode: stage one frozen, fully rendered frame.
  prepareShotMode() {
    if (!shotMode) return;
    if (shotMode === 'title') {
      this.state = 'title';
      this.frozen = true;
      return;
    }
    this.resetRun();
    if (shotMode === 'caught') {
      // One fence, one life, the farmer already breathing down the
      // bird's neck: the run ends caught, on purpose.
      this.lives = 1;
      this.farmer.gap = 40;
      this.field.items.push(
        { kind: 'fence', x: 420, w: 26, h: 62, y: 470, passed: false, hit: false },
      );
      this.field.nextSpawnAt = 99999;
      this.simulate(4, () => {});
      this.finishShot();
      return;
    }
    if (shotMode === 'escaped') {
      this.distance = FREEDOM_DISTANCE - 8;
      this.field.nextSpawnAt = 99999;
      this.simulate(4, () => {});
      this.finishShot();
      return;
    }
    // play: a lively mid-run frame, two jumps in, corn collected.
    this.field.nextSpawnAt = 99999;
    this.field.items.push(
      { kind: 'corn', x: 520, y: 470 - 40, w: 22, h: 26, passed: false, hit: false, bob: 0 },
      { kind: 'corn', x: 564, y: 470 - 40, w: 22, h: 26, passed: false, hit: false, bob: 1 },
      { kind: 'fence', x: 820, w: 26, h: 62, y: 470, passed: false, hit: false },
      { kind: 'bale', x: 1120, w: 58, h: 52, y: 470, passed: false, hit: false },
    );
    const jumps = [2.0, 2.5];
    this.simulate(3.2, (t) => {
      // Fire each scheduled jump exactly once.
      while (jumps.length > 0 && t >= jumps[0]) {
        this.turkey.jump(this.sound);
        jumps.shift();
      }
    });
    this.finishShot();
  }

  // Freeze the frame for a screenshot: no blink, no transient flash
  // or banner over the end screens.
  finishShot() {
    this.turkey.invulnerable = 0;
    this.hud.flashTimer = 0;
    this.hud.bannerTimer = 0;
    this.frozen = true;
  }

  // Run the game forward in fixed steps without rendering, used by
  // the screenshot mode (and handy for tests).
  simulate(seconds, atTime) {
    const dt = 1 / 60;
    let t = 0;
    while (t < seconds && this.state === 'playing') {
      atTime(t);
      this.update(dt);
      t += dt;
    }
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    if (escaped) this.sound.escaped();
    else this.sound.caught();
    this.result = {
      escaped,
      score: this.score,
      distance: this.distance,
      corn: this.corn,
      stageName: stageFor(this.distance).stage.name,
    };
  }

  update(dt) {
    this.time += dt;
    const { stage, index } = stageFor(this.distance);
    if (index !== this.stageIndex) {
      this.stageIndex = index;
      this.hud.showBanner(stage.name);
      this.bonus += 100;
      this.sound.stageClear();
    }

    const input = this.input;
    if (input.jumpPressed()) this.turkey.jump(this.sound);
    if (input.dashPressed()) this.turkey.startDash(this.sound);
    if (input.mutePressed()) this.sound.toggleMute();

    let speed = this.speed;
    this.turkey.update(dt, speed, input.duckHeld());

    // Puddles slow the bird while it wades through one.
    const box = this.turkey.hitbox();
    const probe = this.field.hitTest(box);
    this.inPuddle = probe !== null && probe.kind === 'puddle';
    if (this.inPuddle) speed *= 0.55;

    this.distance += (speed * dt) / 12;
    this.farmer.update(dt, speed, !this.inPuddle);
    this.field.update(dt, speed, this.distance, this.stageIndex);
    this.scenery.update(dt, speed);
    this.hud.update(dt);

    const hit = this.field.hitTest(this.turkey.hitbox());
    if (hit && hit.kind !== 'puddle' && this.turkey.invulnerable <= 0) {
      this.lives -= 1;
      this.turkey.invulnerable = 1.5;
      this.farmer.stumblePenalty();
      this.sound.thud();
      this.hud.showFlash(this.lives > 0 ? 'OUCH! The farmer is closer!' : '');
      if (this.lives <= 0) {
        this.endRun(false);
        return;
      }
    }

    for (const kind of this.field.pickupTest(this.turkey.hitbox())) {
      if (kind === 'corn') {
        this.corn += 1;
        this.bonus += 10;
        this.farmer.cornBonus();
        this.sound.corn();
      } else if (kind === 'pumpkin') {
        this.bonus += 25;
        this.lives = Math.min(3, this.lives + 1);
        this.sound.pumpkin();
        this.hud.showFlash('PUMPKIN! +1 ❤');
      } else if (kind === 'feather') {
        this.bonus += 50;
        this.sound.pumpkin();
        this.hud.showFlash('GOLDEN FEATHER! +50');
      }
    }

    if (this.farmer.gap <= 0) {
      this.endRun(false);
      return;
    }
    if (this.field.gateReached(this.turkey.hitbox())) {
      this.bonus += 200;
      this.endRun(true);
    }
  }

  handleClicks() {
    const input = this.input;
    this.mouse.x = input.mouse.x;
    this.mouse.y = input.mouse.y;
    if (!input.mouse.clicked) return;
    if (this.state === 'title' && this.titleButton) {
      const b = this.titleButton;
      if (this.mouse.x >= b.x && this.mouse.x <= b.x + b.w &&
          this.mouse.y >= b.y && this.mouse.y <= b.y + b.h) {
        this.startFromTitle();
      }
    }
    if ((this.state === 'caught' || this.state === 'escaped') && this.endButton) {
      const b = this.endButton;
      if (this.mouse.x >= b.x && this.mouse.x <= b.x + b.w &&
          this.mouse.y >= b.y && this.mouse.y <= b.y + b.h) {
        this.state = 'title';
      }
    }
  }

  frame(dt) {
    if (this.frozen) {
      this.render();
      this.input.endFrame();
      return;
    }
    const input = this.input;
    if (input.pausePressed() && this.state === 'playing') this.paused = !this.paused;

    if (this.state === 'title') {
      if (input.confirmPressed() || input.mouse.clicked) this.startFromTitle();
      this.scenery.update(dt, 30);
      this.time += dt;
    } else if (this.state === 'playing') {
      if (!this.paused) this.update(dt);
    } else if (this.state === 'caught' || this.state === 'escaped') {
      if (input.restartPressed()) this.state = 'title';
      this.scenery.update(dt, 20);
      this.time += dt;
    }
    this.handleClicks();
    this.render();
    input.endFrame();
  }

  render() {
    const { stage } = stageFor(this.distance);
    if (this.state === 'title') {
      this.titleButton = this.hud.drawTitle(ctx, this.mouse);
      return;
    }
    this.scenery.drawBackground(ctx, stage, this.distance, this.time);
    this.field.draw(ctx, this.time);
    this.farmer.draw(ctx);
    this.turkey.draw(ctx);
    this.hud.drawBar(ctx, {
      score: this.score,
      distance: this.distance,
      lives: this.lives,
      stageName: stage.name,
      farmerGap: this.farmer.gap,
      dashReady: this.turkey.dashCooldown <= 0,
    });
    if (this.state === 'caught' || this.state === 'escaped') {
      this.endButton = this.hud.drawEnd(ctx, this.result, this.mouse);
    }
    if (this.paused && this.state === 'playing') {
      this.hud.drawPaused(ctx);
    }
  }
}

const game = new Game();
window.__game = game;
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
