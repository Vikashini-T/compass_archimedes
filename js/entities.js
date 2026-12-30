(() => {
  class AzimuthRig {
    constructor(x, y, radius = 42) {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.angle = -Math.PI / 2;
      this.targetAngle = this.angle;
    }

    aimAt(px, py) {
      this.targetAngle = Math.atan2(py - this.y, px - this.x);
    }

    rotateBy(delta) {
      this.targetAngle += delta;
    }

    update(dt) {
      let diff = this.targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 10);
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Outer brass azimuth ring
      ctx.fillStyle = "rgba(14, 41, 59, 0.85)";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#f0cf7b";
      ctx.lineWidth = 3;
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
    }
  }

  class ScrewPump {
    constructor(x, y, length = 120, angle = -Math.PI / 6) {
      this.x = x;
      this.y = y;
      this.length = length;
      this.angle = angle;
      this.phase = 0;
      this.active = true;
    }

    update(dt) {
      if (this.active) {
        this.phase += dt * 6;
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

      // Helical screw blades
      ctx.save();
      ctx.beginPath();
      ctx.rect(-halfLen, -radius, this.length, radius * 2);
      ctx.clip();

      ctx.strokeStyle = "#f0cf7b";
      ctx.lineWidth = 3;
      const pitch = 22;
      const shift = (this.phase * 6) % pitch;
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

    update(dt) {
      this.age += dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Wrap around vertically for continuous demo flow
      if (this.y > 540) {
        this.y = 148;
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
    constructor(x, y, width = 130, height = 54, fillRatio = 0.72) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.fillRatio = fillRatio;
    }

    draw(ctx) {
      ctx.save();
      ctx.fillStyle = "#475561";
      ctx.fillRect(this.x, this.y, this.width, this.height);

      const waterH = (this.height - 12) * this.fillRatio;
      ctx.fillStyle = "#2a9d8f";
      ctx.fillRect(this.x + 6, this.y + this.height - 6 - waterH, this.width - 12, waterH);

      ctx.strokeStyle = "#c89b3c";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
      ctx.restore();
    }
  }

  window.GameEntities = {
    AzimuthRig,
    ScrewPump,
    WaterParcel,
    Platform,
    UpperCistern,
  };
})();
