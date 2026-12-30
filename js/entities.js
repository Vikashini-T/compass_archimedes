(() => {
  class AzimuthRig {
    constructor(x, y, radius = 42, label = "RIG I") {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.label = label;
      this.angle = -Math.PI / 2;
      this.targetAngle = this.angle;
      this.selected = false;
      this.locked = false;
      this.rotationFeedback = 0;
      this.connectedPumps = [];
    }

    connectPump(pump) {
      if (pump && !this.connectedPumps.includes(pump)) {
        this.connectedPumps.push(pump);
      }
    }

    setMode(mode) {
      this.mode = mode === "zero" ? "zero" : "high";
      this.label = this.mode === "zero" ? "ZERO FRICTION" : "HIGH FRICTION";
    }

    containsPoint(px, py) {
      if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= (this.radius + 10) * (this.radius + 10);
    }

    aimAt(px, py) {
      if (this.locked || !Number.isFinite(px) || !Number.isFinite(py)) return;
      const dx = px - this.x;
      const dy = py - this.y;
      if (dx * dx + dy * dy < 16) return; // Prevent jitter when pointer is on center pivot
      this.targetAngle = Math.atan2(dy, dx);
      this.rotationFeedback = 1;
    }

    rotateBy(delta) {
      if (this.locked || !Number.isFinite(delta)) return;
      this.targetAngle += delta;
      this.rotationFeedback = 1;
      window.GameAudio?.playRotate();
    }

    update(dt) {
      let diff = this.targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 0.002) {
        this.rotationFeedback = Math.max(this.rotationFeedback, 0.75);
      }
      const interpSpeed = this.highFriction ? 4 : this.zeroFriction ? 16 : 10;
      this.angle += diff * Math.min(1, dt * interpSpeed);
      this.rotationFeedback = Math.max(0, this.rotationFeedback - dt * 2.4);

      // Drive connected screw-pumps based on needle orientation
      const pumpDir = Math.cos(this.angle) >= 0 ? 1 : -1;
      for (const pump of this.connectedPumps) {
        pump.setDirection(pumpDir);
      }
    }

    getDegrees() {
      const deg = Math.round(((this.angle * 180) / Math.PI + 450) % 360);
      return String(deg).padStart(3, "0") + "°";
    }

    draw(ctx, time = 0) {
      // Draw connection lines to linked screw-pumps
      for (const pump of this.connectedPumps) {
        ctx.save();
        ctx.strokeStyle = this.selected
          ? "rgba(86, 207, 225, 0.55)"
          : "rgba(200, 155, 60, 0.35)";
        ctx.lineWidth = this.selected ? 2.5 : 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(pump.x, pump.y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(this.x, this.y);

      // Selection halo
      if (this.selected) {
        const pulse = 1 + Math.sin(time * 5) * 0.05;
        ctx.save();
        ctx.strokeStyle = "rgba(86, 207, 225, 0.85)";
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, (this.radius + 10) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rotation change feedback arc
      if (this.rotationFeedback > 0.02) {
        ctx.save();
        ctx.strokeStyle = `rgba(240, 207, 123, ${this.rotationFeedback * 0.85})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 4, this.angle - 0.55, this.angle + 0.55);
        ctx.stroke();
        ctx.restore();
      }

      // Outer brass azimuth ring
      ctx.fillStyle = "rgba(14, 41, 59, 0.85)";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.selected ? "#56cfe1" : "#f0cf7b";
      ctx.lineWidth = this.selected ? 3.5 : 3;
      ctx.stroke();

      // Degree ticks
      ctx.strokeStyle = "rgba(240, 207, 123, 0.6)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        const inner = i % 2 === 0 ? this.radius - 9 : this.radius - 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * this.radius, Math.sin(a) * this.radius);
        ctx.stroke();
      }

      // Rotating azimuth needle
      ctx.rotate(this.angle);
      ctx.fillStyle = "#e76f51";
      ctx.beginPath();
      ctx.moveTo(this.radius + 10, 0);
      ctx.lineTo(4, -7);
      ctx.lineTo(4, 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(-this.radius + 10, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();

      // Center brass pivot
      ctx.fillStyle = "#f0cf7b";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Azimuth degree readout & selection label
      if (this.selected || this.rotationFeedback > 0.05) {
        ctx.save();
        ctx.translate(this.x, this.y + this.radius + 20);
        ctx.fillStyle = "rgba(14, 41, 59, 0.9)";
        ctx.strokeStyle = this.selected ? "#56cfe1" : "#c89b3c";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-34, -10, 68, 20);
        ctx.strokeRect(-34, -10, 68, 20);

        ctx.fillStyle = this.rotationFeedback > 0.1 ? "#f0cf7b" : "#efe2c6";
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.getDegrees(), 0, 0);
        ctx.restore();
      }
    }
  }

  class ScrewPump {
    constructor(x, y, length = 120, angle = -Math.PI / 6) {
      this.x = x;
      this.y = y;
      this.length = length;
      this.angle = angle;
      this.phase = 0;
      this.direction = 1; // 1 = forward, -1 = reverse
      this.active = true;
    }

    setDirection(dir) {
      const next = dir >= 0 ? 1 : -1;
      if (next !== this.direction && next > 0) {
        window.GameAudio?.playPumpActivate();
      }
      this.direction = next;
    }

    getEndpoints() {
      const halfLen = this.length / 2;
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const p1 = { x: this.x - cos * halfLen, y: this.y - sin * halfLen };
      const p2 = { x: this.x + cos * halfLen, y: this.y + sin * halfLen };
      // Lower endpoint is intake, higher endpoint (smaller y) is outlet
      return p1.y >= p2.y ? { intake: p1, outlet: p2 } : { intake: p2, outlet: p1 };
    }

    transportParcels(parcels, dt) {
      if (!this.active || this.direction <= 0) return;

      const { intake, outlet } = this.getEndpoints();
      const dx = outlet.x - intake.x;
      const dy = outlet.y - intake.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      for (const parcel of parcels) {
        const px = parcel.x - intake.x;
        const py = parcel.y - intake.y;
        const proj = px * ux + py * uy;
        const perp = Math.abs(px * -uy + py * ux);

        // If parcel is within the pump's intake/tube corridor, carry it upward
        if (proj >= -18 && proj <= len + 8 && perp <= 26) {
          const speed = this.highFriction ? 38 : this.zeroFriction ? 120 : 75;
          parcel.x += ux * speed * dt;
          parcel.y += uy * speed * dt;
          parcel.inPump = true;
        }
      }
    }

    update(dt) {
      if (this.active) {
        const rate = this.highFriction ? 3.2 : this.zeroFriction ? 11 : 6;
        this.phase += dt * rate * this.direction;
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      const halfLen = this.length / 2;
      const radius = 14;

      // Glass/iron casing
      ctx.fillStyle = "rgba(21, 61, 86, 0.85)";
      ctx.fillRect(-halfLen, -radius, this.length, radius * 2);

      // Helical screw blades & internal water pockets
      ctx.save();
      ctx.beginPath();
      ctx.rect(-halfLen, -radius, this.length, radius * 2);
      ctx.clip();

      const pitch = 22;
      const shift = ((this.phase * 6) % pitch + pitch) % pitch;

      // Internal water pockets moving through the screw chambers
      if (this.active) {
        ctx.fillStyle = this.direction > 0 ? "rgba(86, 207, 225, 0.55)" : "rgba(245, 158, 11, 0.35)";
        for (let sx = -halfLen - pitch + shift; sx < halfLen + pitch; sx += pitch) {
          ctx.beginPath();
          ctx.arc(sx + pitch * 0.3, 0, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = "#f0cf7b";
      ctx.lineWidth = 3;
      for (let sx = -halfLen - pitch + shift; sx < halfLen + pitch; sx += pitch) {
        ctx.beginPath();
        ctx.moveTo(sx, -radius);
        ctx.lineTo(sx + pitch * 0.6, radius);
        ctx.stroke();
      }
      ctx.restore();

      // Casing border & brass flanges
      ctx.strokeStyle = "#c89b3c";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-halfLen, -radius, this.length, radius * 2);

      ctx.fillStyle = "#c89b3c";
      ctx.fillRect(-halfLen - 4, -radius - 3, 8, radius * 2 + 6);
      ctx.fillRect(halfLen - 4, -radius - 3, 8, radius * 2 + 6);

      // Flow direction indicator arrow
      ctx.fillStyle = this.direction > 0 ? "#56cfe1" : "#f59e0b";
      ctx.beginPath();
      const tipX = this.direction > 0 ? 10 : -10;
      const baseX = -tipX;
      ctx.moveTo(tipX, 0);
      ctx.lineTo(baseX, -6);
      ctx.lineTo(baseX, 6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  class WaterParcel {
    constructor(x, y, vx = 0, vy = 45, radius = 9) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.radius = radius;
      this.age = 0;
    }

    update(dt, platforms = [], cisterns = [], frictionZones = []) {
      this.age += dt;
      const inHigh = frictionZones.some((z) => z.mode === "high" && z.containsPoint(this.x, this.y));
      const inZero = frictionZones.some((z) => z.mode === "zero" && z.containsPoint(this.x, this.y));
      const damp = inHigh ? 0.45 : inZero ? 1.65 : 1;

      if (!this.inPump) {
        // Gravity when not inside a screw-pump
        this.vy = Math.min(this.vy + 140 * dt * damp, 160 * damp);
        this.x += this.vx * dt * damp;
        this.y += this.vy * dt * damp;
      } else {
        this.vy = 0;
      }
      this.inPump = false;

      // Platform collision detection
      for (const p of platforms) {
        if (
          this.x + this.radius > p.x &&
          this.x - this.radius < p.x + p.width &&
          this.y + this.radius >= p.y &&
          this.y - this.radius < p.y + p.height &&
          this.vy >= 0
        ) {
          this.y = p.y - this.radius;
          this.vy = 0;
          // Gently guide toward center/pumps
          this.vx = this.x < 480 ? 28 : -28;
        }
      }

      // Sea-chart boundary restrictions
      this.x = Math.max(36, Math.min(924, this.x));
      if (this.y > 555) {
        this.expired = true;
      }

      // Check destination: UpperCisterns
      for (const c of cisterns) {
        if (
          this.x >= c.x &&
          this.x <= c.x + c.width &&
          this.y >= c.y &&
          this.y <= c.y + c.height + 10
        ) {
          c.receiveWater(0.08);
          this.reachedDestination = true;
          this.expired = true;
          break;
        }
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Outer glow
      ctx.fillStyle = "rgba(86, 207, 225, 0.28)";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      // Main water parcel
      ctx.fillStyle = "#56cfe1";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#e0fbfc";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Specular highlight
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-this.radius * 0.32, -this.radius * 0.32, this.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  class Platform {
    constructor(x, y, width, height = 22) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
    }

    draw(ctx) {
      ctx.save();
      ctx.fillStyle = "#7a4f2b";
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeStyle = "#4e3018";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      ctx.fillStyle = "#c89b3c";
      ctx.beginPath();
      ctx.arc(this.x + 8, this.y + this.height / 2, 2.5, 0, Math.PI * 2);
      ctx.arc(this.x + this.width - 8, this.y + this.height / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class UpperCistern {
    constructor(x, y, width = 130, height = 54, target = 5) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.target = target;
      this.collected = 0;
      this.fillRatio = 0;
      this.displayFill = 0;
      this.splashFeedback = 0;
    }

    setTarget(target) {
      this.target = Math.max(1, target);
      this.collected = 0;
      this.fillRatio = 0;
      this.displayFill = 0;
    }

    isComplete() {
      return this.collected >= this.target;
    }

    receiveWater() {
      if (this.collected < this.target) {
        this.collected += 1;
        this.fillRatio = this.collected / this.target;
        window.GameAudio?.playCisternCollect();
      }
      this.splashFeedback = 1;
    }

    update(dt) {
      this.displayFill += (this.fillRatio - this.displayFill) * Math.min(1, dt * 6);
      this.splashFeedback = Math.max(0, this.splashFeedback - dt * 2.2);
    }

    draw(ctx) {
      ctx.save();
      ctx.fillStyle = "#475561";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      const waterH = (this.height - 12) * this.displayFill;
      ctx.fillStyle = this.isComplete() ? "#56cfe1" : "#2a9d8f";
      ctx.fillRect(this.x + 6, this.y + this.height - 6 - waterH, this.width - 12, waterH);

      if (this.splashFeedback > 0.02) {
        ctx.strokeStyle = `rgba(86, 207, 225, ${this.splashFeedback})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(this.x - 4, this.y - 4, this.width + 8, this.height + 8);
      }

      ctx.strokeStyle = this.isComplete() ? "#f0cf7b" : "#c89b3c";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      // Collection target counter
      ctx.fillStyle = "#efe2c6";
      ctx.font = "bold 12px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const text = this.isComplete()
        ? `${this.collected} / ${this.target} ★`
        : `${this.collected} / ${this.target}`;
      ctx.fillText(text, this.x + this.width / 2, this.y + this.height / 2);

      ctx.restore();
    }
  }

  class FrictionZone {
    constructor(x, y, width, height, label = "HIGH FRICTION", mode = "high") {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.label = label;
      this.mode = mode;
    }

    setMode(mode) {
      this.mode = mode === "zero" ? "zero" : "high";
      this.label = this.mode === "zero" ? "ZERO FRICTION" : "HIGH FRICTION";
    }

    containsPoint(px, py) {
      return (
        px >= this.x &&
        px <= this.x + this.width &&
        py >= this.y &&
        py <= this.y + this.height
      );
    }

    draw(ctx) {
      const isZero = this.mode === "zero";
      ctx.save();
      ctx.fillStyle = isZero ? "rgba(56, 189, 248, 0.14)" : "rgba(180, 83, 9, 0.18)";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      ctx.beginPath();
      ctx.rect(this.x, this.y, this.width, this.height);
      ctx.clip();
      ctx.strokeStyle = isZero ? "rgba(125, 211, 252, 0.25)" : "rgba(245, 158, 11, 0.22)";
      ctx.lineWidth = 1.5;
      if (isZero) {
        for (let y = this.y + 18; y < this.y + this.height; y += 18) {
          ctx.beginPath();
          ctx.moveTo(this.x, y);
          ctx.lineTo(this.x + this.width, y);
          ctx.stroke();
        }
      } else {
        for (let x = this.x - this.height; x < this.x + this.width; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, this.y);
          ctx.lineTo(x + this.height, this.y + this.height);
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = isZero ? "rgba(56, 189, 248, 0.75)" : "rgba(245, 158, 11, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      ctx.fillStyle = isZero ? "rgba(125, 211, 252, 0.95)" : "rgba(245, 158, 11, 0.9)";
      ctx.font = "bold 9px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(this.label, this.x + 6, this.y + 12);
      ctx.restore();
    }
  }

  window.GameEntities = {
    AzimuthRig,
    ScrewPump,
    WaterParcel,
    Platform,
    UpperCistern,
    FrictionZone,
  };
})();
