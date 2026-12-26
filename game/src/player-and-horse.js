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
        // Soft layered gallop dust puff with warm sunlit rim
        ctx.fillStyle = `rgba(222, 198, 156, ${(a * 0.44).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(246, 230, 196, ${(a * 0.36).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.22, p.y - p.r * 0.22, p.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(220, 245, 255, ${(a * 0.68).toFixed(3)})`;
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
      this._drawRiderSprite(ctx, this.x, this.y - 20, this.walkPhase, timeSec, true);
    } else {
      this._drawRiderSprite(ctx, this.x, this.y, this.walkPhase, timeSec, false);
    }
  }

  _drawHorseSprite(ctx, x, y, angle, stride, timeSec, isMoving) {
    const dir = Math.cos(angle) >= 0 ? 1 : -1;
    const bounce = isMoving ? Math.abs(Math.sin(stride)) * 4.2 : Math.sin(timeSec * 2.2) * 0.8;
    const legSwing = isMoving ? Math.sin(stride) * 9.5 : 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.24, 1.24);

    // Soft two-layer ground shadow
    ctx.fillStyle = 'rgba(12, 16, 22, 0.26)';
    ctx.beginPath();
    ctx.ellipse(2, 13, 29, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 14, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1, 12, 21, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir, 1);
    ctx.translate(0, -bounce);

    // Flowing multi-strand dark tail
    const tailWave = Math.sin(timeSec * 8 + stride) * (isMoving ? 6.5 : 2.2);
    ctx.strokeStyle = '#261710';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, -4);
    ctx.quadraticCurveTo(-30, 0 + tailWave * 0.4, -36, 7 + tailWave);
    ctx.stroke();
    ctx.strokeStyle = '#472c1e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, -5);
    ctx.quadraticCurveTo(-29, -1 + tailWave * 0.35, -34, 4 + tailWave * 0.85);
    ctx.stroke();

    // Far-side animated legs (slightly darker for depth)
    const farLegs = [
      [-13, 3, -15 - legSwing, 14.5],
      [9, 3, 10 + legSwing, 14.5],
    ];
    for (const [x1, y1, x2, y2] of farLegs) {
      ctx.strokeStyle = '#572c18';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#241710';
      ctx.beginPath();
      ctx.arc(x2, y2 + 0.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chestnut horse body with sunlit dorsal highlight & deeper belly
    const bodyGrad = ctx.createLinearGradient(0, -14, 0, 10);
    bodyGrad.addColorStop(0, '#b0643b');
    bodyGrad.addColorStop(0.55, '#8f4d2c');
    bodyGrad.addColorStop(1, '#68351c');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -3, 23, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Near-side animated legs with subtle cream fetlocks & dark hooves
    const nearLegs = [
      [-7, 3, -6 + legSwing * 0.78, 15],
      [15, 3, 17 - legSwing * 0.78, 15],
    ];
    for (const [x1, y1, x2, y2] of nearLegs) {
      ctx.strokeStyle = '#794024';
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // Subtle light ankle sock & dark hoof
      ctx.fillStyle = '#dfd0b8';
      ctx.beginPath();
      ctx.arc(x2 - (x2 - x1) * 0.14, y2 - 2.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241710';
      ctx.beginPath();
      ctx.arc(x2, y2 + 0.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embroidered teal saddle blanket with gold trim & rolled saddlebag
    ctx.fillStyle = '#2b4f5a';
    ctx.beginPath();
    ctx.roundRect(-10, -13, 19, 12.5, 3);
    ctx.fill();
    ctx.strokeStyle = '#e0b452';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-9, -11.5, 17, 9.5);
    // Leather saddle & travel bedroll behind cantle
    ctx.fillStyle = '#5a361d';
    ctx.beginPath();
    ctx.roundRect(-6.5, -14, 13, 7.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#a88a5e';
    ctx.beginPath();
    ctx.ellipse(-10.5, -10.5, 4.2, 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Muscular neck & chestnut head
    ctx.fillStyle = '#995431';
    ctx.beginPath();
    ctx.moveTo(13, -7);
    ctx.lineTo(24, -23);
    ctx.lineTo(33.5, -16.5);
    ctx.lineTo(28.5, -9.5);
    ctx.lineTo(18.5, 2.5);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit ridge along neck & white forehead blaze
    ctx.strokeStyle = '#be7348';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, -8);
    ctx.lineTo(25, -19);
    ctx.stroke();
    ctx.fillStyle = '#f2e8d8';
    ctx.beginPath();
    ctx.ellipse(29.5, -15.5, 2.8, 1.3, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Dark mane
    ctx.strokeStyle = '#2a1810';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(13, -11);
    ctx.lineTo(22.5, -24);
    ctx.stroke();

    // Ears, eye & leather bridle/reins
    ctx.fillStyle = '#6c3921';
    ctx.beginPath();
    ctx.moveTo(22, -23);
    ctx.lineTo(25.5, -29.5);
    ctx.lineTo(27.5, -21.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.arc(27, -17.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#472a16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(30.5, -13);
    ctx.lineTo(24, -20);
    ctx.moveTo(29.5, -12);
    ctx.quadraticCurveTo(18, -10, 6, -13);
    ctx.stroke();

    ctx.restore();
  }

  _drawRiderSprite(ctx, x, y, walkPhase, timeSec, mounted) {
    const bob = this.moving ? Math.abs(Math.sin(walkPhase)) * (mounted ? 2.2 : 3.4) : Math.sin(timeSec * 2.5) * 0.7;
    const step = !mounted && this.moving ? Math.sin(walkPhase) * 5.2 : 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.22, 1.22);

    if (!mounted) {
      // Soft two-layer ground shadow
      ctx.fillStyle = 'rgba(12, 18, 24, 0.24)';
      ctx.beginPath();
      ctx.ellipse(1, 11, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(10, 14, 20, 0.20)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 9.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sturdy travel boots
      ctx.fillStyle = '#3b2618';
      ctx.beginPath();
      ctx.arc(-4, 7.5 + step * 0.5, 3.5, 0, Math.PI * 2);
      ctx.arc(4, 7.5 - step * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -bob);

    // Trailing warm-ochre scarf fluttering opposite to facing/motion
    const trailDir = Math.cos(this.facingAngle) >= 0 ? -1 : 1;
    const flutter = Math.sin(timeSec * 7 + walkPhase) * (this.moving ? 3.5 : 1.2);
    ctx.strokeStyle = '#d48d3b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trailDir * 3, -9.5);
    ctx.quadraticCurveTo(trailDir * 10, -7 + flutter * 0.5, trailDir * 14.5, -2.5 + flutter);
    ctx.stroke();

    // Flowing hooded teal cloak with sunlit fold & gold-embroidered hem
    const cloakGrad = ctx.createLinearGradient(-11, -13, 11, 7);
    cloakGrad.addColorStop(0, '#326a78');
    cloakGrad.addColorStop(0.55, '#25525e');
    cloakGrad.addColorStop(1, '#193a44');
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(-11, 6.5);
    ctx.quadraticCurveTo(-12, -7, -6.5, -13.5);
    ctx.lineTo(6.5, -13.5);
    ctx.quadraticCurveTo(12, -7, 11, 6.5);
    ctx.closePath();
    ctx.fill();

    // Shoulder mantle fold
    ctx.fillStyle = '#2d606d';
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.quadraticCurveTo(0, -1, 9, -4);
    ctx.lineTo(7, -12.5);
    ctx.lineTo(-7, -12.5);
    ctx.closePath();
    ctx.fill();

    // Gold embroidered cloak hem
    ctx.strokeStyle = '#e5b756';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-10.2, 5.2);
    ctx.lineTo(10.2, 5.2);
    ctx.stroke();

    // Leather satchel & strap
    ctx.strokeStyle = '#633c1f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5, -11);
    ctx.lineTo(6, -1);
    ctx.stroke();
    ctx.fillStyle = '#85522c';
    ctx.beginPath();
    ctx.roundRect(3, -4, 7.5, 7.5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#e0b85c';
    ctx.fillRect(5.8, -1.5, 2, 2);

    // Hooded head with crisp rim highlight
    ctx.fillStyle = '#1f4550';
    ctx.beginPath();
    ctx.arc(0, -15.5, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 198, 206, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-1, -16, 7.4, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();

    // Warm face glimpse when not facing directly north
    if (this.facing !== 'up') {
      const fx = this.facing === 'left' ? -2.6 : this.facing === 'right' ? 2.6 : 0;
      ctx.fillStyle = '#f2cca8';
      ctx.beginPath();
      ctx.arc(fx, -14, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swinging brass lantern held toward aim angle
    const lx = Math.cos(this.lanternAngle) * 15;
    const ly = Math.sin(this.lanternAngle) * 10.5 - 5;
    const swing = Math.sin(walkPhase * 0.7 + timeSec * 3) * 2;

    // Rich warm glow halo around swinging lantern
    const halo = ctx.createRadialGradient(lx + swing * 0.3, ly + 4, 2, lx, ly + 4, 30);
    halo.addColorStop(0, 'rgba(255, 238, 158, 0.85)');
    halo.addColorStop(0.42, 'rgba(255, 196, 86, 0.40)');
    halo.addColorStop(1, 'rgba(255, 165, 55, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 30, 0, Math.PI * 2);
    ctx.fill();

    // Arm & brass lantern cage
    ctx.strokeStyle = '#533c20';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx * 0.42, -6);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const bx = lx - 3.6 + swing * 0.2;
    ctx.fillStyle = '#ffe896';
    ctx.fillRect(bx, ly, 7.2, 8.6);
    ctx.fillStyle = '#fffce0';
    ctx.fillRect(bx + 1.6, ly + 1.8, 4.0, 4.8);
    ctx.strokeStyle = '#755322';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, ly, 7.2, 8.6);
    // Tiny lantern cap & base
    ctx.fillStyle = '#4c3416';
    ctx.fillRect(bx - 1, ly - 1.8, 9.2, 2.2);
    ctx.fillRect(bx - 0.5, ly + 8.2, 8.2, 1.8);

    ctx.restore();
  }
}
