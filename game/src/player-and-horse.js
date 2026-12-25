// Hooded lantern-bearer character & chestnut horse "Briar": smooth weighted movement,
// sprinting with shared stamina, shallow water wading, obstacle collision sliding,
// mounting/dismounting, dust puffs, water ripples, and swinging aimed brass lantern.

import { WORLD_W, WORLD_H, POINTS_OF_INTEREST, sampleTerrain } from './world-layout.js';

export class PlayerAndHorse {
  constructor() {
    this.x = 2310;
    this.y = 2470;
    this.vx = 0;
    this.vy = 0;
    this.facing = 'down'; // 'up' | 'down' | 'left' | 'right'
    this.facingAngle = Math.PI * 0.5;
    this.lanternAngle = Math.PI * 0.5;
    this.walkPhase = 0;
    this.moving = false;
    this.inShallows = false;

    this.stamina = 100;
    this.maxStamina = 100;
    this.exhausted = false;

    // Horse "Briar" starts at Emberhearth stable
    this.mounted = false;
    this.horse = {
      name: 'Briar',
      x: POINTS_OF_INTEREST.stable.x,
      y: POINTS_OF_INTEREST.stable.y,
      angle: 0.4,
      stride: 0,
    };

    // Waypoint pin set by left-clicking in world or on map
    this.waypoint = null;

    // Visual dust puffs & water ripples
    this.particles = [];
    this._dustTimer = 0;
  }

  canMountHorse() {
    return !this.mounted && Math.hypot(this.x - this.horse.x, this.y - this.horse.y) < 72;
  }

  toggleMount() {
    if (this.mounted) {
      this.mounted = false;
      this.horse.x = this.x;
      this.horse.y = this.y;
      this.horse.angle = this.facingAngle;
      // Step gently aside
      this.x += Math.cos(this.facingAngle + Math.PI / 2) * 26;
      this.y += Math.sin(this.facingAngle + Math.PI / 2) * 26;
      return 'dismounted';
    }
    if (this.canMountHorse()) {
      this.mounted = true;
      this.x = this.horse.x;
      this.y = this.horse.y;
      return 'mounted';
    }
    return null;
  }

  update(dt, moveVec, wantsSprint, mouseWorldX, mouseWorldY, colliders) {
    // Aim lantern toward mouse cursor
    this.lanternAngle = Math.atan2(mouseWorldY - this.y, mouseWorldX - this.x);

    const terrain = sampleTerrain(this.x, this.y);
    this.inShallows = terrain === 'shallow_water';

    const hasInput = Math.hypot(moveVec.x, moveVec.y) > 0.05;
    const canSprint = wantsSprint && hasInput && !this.exhausted && !this.inShallows;

    if (canSprint) {
      const drain = this.mounted ? 21 : 25;
      this.stamina = Math.max(0, this.stamina - drain * dt);
      if (this.stamina <= 0.5) this.exhausted = true;
    } else {
      const regen = hasInput ? 16 : 28;
      this.stamina = Math.min(this.maxStamina, this.stamina + regen * dt);
      if (this.stamina >= 24) this.exhausted = false;
    }

    // Speeds with movement weight & road bonus
    let maxSpeed = this.mounted ? 255 : 148;
    if (canSprint) maxSpeed = this.mounted ? 375 : 228;
    if (terrain === 'road' || terrain === 'bridge') maxSpeed *= 1.12;
    if (this.inShallows) maxSpeed *= 0.52;

    const accel = this.mounted ? 7.5 : 12.0;
    const targetVx = moveVec.x * maxSpeed;
    const targetVy = moveVec.y * maxSpeed;
    const blend = Math.min(1, accel * dt);
    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    const speed = Math.hypot(this.vx, this.vy);
    this.moving = speed > 16;

    if (this.moving) {
      this.facingAngle = Math.atan2(this.vy, this.vx);
      if (Math.abs(this.vx) > Math.abs(this.vy)) {
        this.facing = this.vx > 0 ? 'right' : 'left';
      } else {
        this.facing = this.vy > 0 ? 'down' : 'up';
      }
      this.walkPhase += dt * (this.mounted ? speed * 0.048 : speed * 0.068);
    }

    // Axis-separated movement + collision sliding
    const radius = this.mounted ? 18 : 13;
    const nextX = Math.max(105, Math.min(WORLD_W - 105, this.x + this.vx * dt));
    if (!this._isBlocked(nextX, this.y, radius, colliders)) {
      this.x = nextX;
    } else {
      this.vx *= 0.2;
    }

    const nextY = Math.max(105, Math.min(WORLD_H - 105, this.y + this.vy * dt));
    if (!this._isBlocked(this.x, nextY, radius, colliders)) {
      this.y = nextY;
    } else {
      this.vy *= 0.2;
    }

    if (this.mounted) {
      this.horse.x = this.x;
      this.horse.y = this.y;
      this.horse.angle = this.facingAngle;
      this.horse.stride = this.walkPhase;
    }

    // Spawn dust puffs when galloping or sprinting; ripples in shallows
    this._dustTimer -= dt;
    if (this.moving && this._dustTimer <= 0) {
      if (this.inShallows) {
        this._dustTimer = 0.2;
        this.particles.push({ kind: 'ripple', x: this.x, y: this.y + 8, r: 5, life: 0.75, maxLife: 0.75 });
      } else if (this.mounted || canSprint) {
        this._dustTimer = this.mounted ? (canSprint ? 0.065 : 0.11) : 0.14;
        const backX = this.x - Math.cos(this.facingAngle) * (this.mounted ? 18 : 8);
        const backY = this.y - Math.sin(this.facingAngle) * (this.mounted ? 14 : 6) + 10;
        this.particles.push({
          kind: 'dust',
          x: backX + (Math.random() - 0.5) * 10,
          y: backY + (Math.random() - 0.5) * 6,
          vx: -this.vx * 0.12 + (Math.random() - 0.5) * 18,
          vy: -10 - Math.random() * 14,
          r: this.mounted ? 6 + Math.random() * 5 : 4 + Math.random() * 3,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 10 * dt;
      } else {
        p.r += 24 * dt;
      }
    }
  }

  _isBlocked(x, y, radius, colliders) {
    const t = sampleTerrain(x, y);
    if (t === 'deep_water' || t === 'cliff') return true;
    for (const c of colliders) {
      if (c.kind === 'circle') {
        if (Math.hypot(x - c.x, y - c.y) < radius + c.r) return true;
      } else if (c.kind === 'rect') {
        const cx = Math.max(c.x, Math.min(x, c.x + c.w));
        const cy = Math.max(c.y, Math.min(y, c.y + c.h));
        if (Math.hypot(x - cx, y - cy) < radius) return true;
      }
    }
    return false;
  }

  /** World position of the glowing brass lantern tip for dynamic lighting. */
  getLanternPosition() {
    const reach = this.mounted ? 20 : 15;
    return {
      x: this.x + Math.cos(this.lanternAngle) * reach,
      y: this.y + Math.sin(this.lanternAngle) * reach - (this.mounted ? 20 : 8),
    };
  }

  drawParticles(ctx, camX, camY) {
    ctx.save();
    ctx.translate(-camX, -camY);
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'dust') {
        ctx.fillStyle = `rgba(218, 198, 162, ${(a * 0.52).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(220, 245, 255, ${(a * 0.65).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Draw Briar when parked/unmounted. */
  drawParkedHorse(ctx, timeSec) {
    if (this.mounted) return;
    this._drawHorseSprite(ctx, this.horse.x, this.horse.y, this.horse.angle, 0, timeSec, false);
  }

  /** Draw the lantern-bearer (on foot or astride Briar). */
  drawPlayer(ctx, timeSec) {
    if (this.mounted) {
      this._drawHorseSprite(ctx, this.x, this.y, this.facingAngle, this.walkPhase, timeSec, true);
      this._drawRiderSprite(ctx, this.x, this.y - 16, this.walkPhase, timeSec, true);
    } else {
      this._drawRiderSprite(ctx, this.x, this.y, this.walkPhase, timeSec, false);
    }
  }

  _drawHorseSprite(ctx, x, y, angle, stride, timeSec, isMoving) {
    const dir = Math.cos(angle) >= 0 ? 1 : -1;
    const bounce = isMoving ? Math.abs(Math.sin(stride)) * 4 : Math.sin(timeSec * 2.2) * 0.8;
    const legSwing = isMoving ? Math.sin(stride) * 9 : 0;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(14, 18, 22, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir, 1);
    ctx.translate(0, -bounce);

    // Flowing dark tail
    const tailWave = Math.sin(timeSec * 8 + stride) * (isMoving ? 6 : 2);
    ctx.strokeStyle = '#332017';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, -4);
    ctx.quadraticCurveTo(-30, 0 + tailWave * 0.4, -34, 6 + tailWave);
    ctx.stroke();

    // Animated legs
    ctx.strokeStyle = '#6c3921';
    ctx.lineWidth = 4.5;
    const legs = [
      [-13, 3, -15 - legSwing, 14],
      [-7, 3, -6 + legSwing * 0.7, 14],
      [9, 3, 10 + legSwing, 14],
      [15, 3, 17 - legSwing * 0.7, 14],
    ];
    for (const [x1, y1, x2, y2] of legs) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Chestnut horse body
    ctx.fillStyle = '#8f4d2c';
    ctx.beginPath();
    ctx.ellipse(0, -3, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Leather saddle & blanket
    ctx.fillStyle = '#365863';
    ctx.fillRect(-9, -12, 17, 11);
    ctx.fillStyle = '#5a361d';
    ctx.fillRect(-6, -13, 12, 7);

    // Neck & head
    ctx.fillStyle = '#8f4d2c';
    ctx.beginPath();
    ctx.moveTo(13, -7);
    ctx.lineTo(24, -22);
    ctx.lineTo(32, -16);
    ctx.lineTo(27, -10);
    ctx.lineTo(18, 2);
    ctx.closePath();
    ctx.fill();

    // Dark mane
    ctx.strokeStyle = '#2f1c14';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(13, -11);
    ctx.lineTo(22, -23);
    ctx.stroke();

    // Ear & bridle
    ctx.fillStyle = '#6c3921';
    ctx.beginPath();
    ctx.moveTo(22, -22);
    ctx.lineTo(25, -28);
    ctx.lineTo(27, -21);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawRiderSprite(ctx, x, y, walkPhase, timeSec, mounted) {
    const bob = this.moving ? Math.abs(Math.sin(walkPhase)) * (mounted ? 2.2 : 3.2) : Math.sin(timeSec * 2.5) * 0.7;
    const step = !mounted && this.moving ? Math.sin(walkPhase) * 5 : 0;

    ctx.save();
    ctx.translate(x, y);

    if (!mounted) {
      // Ground shadow
      ctx.fillStyle = 'rgba(14, 18, 24, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boots
      ctx.fillStyle = '#3c291c';
      ctx.beginPath();
      ctx.arc(-4, 7 + step * 0.5, 3.3, 0, Math.PI * 2);
      ctx.arc(4, 7 - step * 0.5, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -bob);

    // Flowing hooded teal cloak with warm gold hem
    ctx.fillStyle = '#25525e';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.quadraticCurveTo(-11, -7, -6, -13);
    ctx.lineTo(6, -13);
    ctx.quadraticCurveTo(11, -7, 10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9a94e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9.5, 5);
    ctx.lineTo(9.5, 5);
    ctx.stroke();

    // Leather satchel across shoulder
    ctx.fillStyle = '#7e4e2a';
    ctx.fillRect(3, -4, 7, 7);

    // Hooded head
    ctx.fillStyle = '#1f4550';
    ctx.beginPath();
    ctx.arc(0, -15, 8.2, 0, Math.PI * 2);
    ctx.fill();

    // Face glimpse when not facing up
    if (this.facing !== 'up') {
      const fx = this.facing === 'left' ? -2.5 : this.facing === 'right' ? 2.5 : 0;
      ctx.fillStyle = '#f0cba6';
      ctx.beginPath();
      ctx.arc(fx, -13.5, 4.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swinging brass lantern held toward aim angle
    const lx = Math.cos(this.lanternAngle) * 14;
    const ly = Math.sin(this.lanternAngle) * 10 - 5;
    const swing = Math.sin(walkPhase * 0.7 + timeSec * 3) * 2;

    // Warm halo around lantern
    const halo = ctx.createRadialGradient(lx + swing * 0.3, ly + 4, 2, lx, ly + 4, 24);
    halo.addColorStop(0, 'rgba(255, 224, 128, 0.72)');
    halo.addColorStop(1, 'rgba(255, 175, 65, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 24, 0, Math.PI * 2);
    ctx.fill();

    // Lantern handle & amber glass
    ctx.strokeStyle = '#533c20';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx * 0.45, -6);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.fillStyle = '#ffe58c';
    ctx.fillRect(lx - 3.2 + swing * 0.2, ly, 6.4, 8);
    ctx.strokeStyle = '#7d5b28';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(lx - 3.2 + swing * 0.2, ly, 6.4, 8);

    ctx.restore();
  }
}
