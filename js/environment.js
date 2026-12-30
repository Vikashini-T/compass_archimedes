(() => {
  const PALETTE = {
    oceanDeep: "#0e293b",
    oceanMid: "#153d56",
    oceanShallow: "#1c5270",
    parchmentLight: "#efe2c6",
    parchmentDark: "#dcc59a",
    ink: "#3b2a1a",
    inkMuted: "rgba(59, 42, 26, 0.28)",
    brass: "#c89b3c",
    brassHighlight: "#f0cf7b",
    woodLight: "#9c6b3f",
    woodMid: "#7a4f2b",
    woodDark: "#4e3018",
    stoneLight: "#7c8b95",
    stoneDark: "#475561",
    waterBright: "#56cfe1",
    waterMid: "#2a9d8f",
  };

  const CISTERNS = [
    { x: 160, y: 84, width: 130, height: 54, label: "CISTERN I" },
    { x: 670, y: 84, width: 130, height: 54, label: "CISTERN II" },
  ];

  const CHANNELS = [
    // Left cistern channel
    { x: 213, y: 138, width: 24, height: 96, flow: "down" },
    { x: 213, y: 216, width: 170, height: 22, flow: "right" },
    // Right cistern channel
    { x: 723, y: 138, width: 24, height: 96, flow: "down" },
    { x: 577, y: 216, width: 170, height: 22, flow: "left" },
    // Central basin channel
    { x: 468, y: 238, width: 24, height: 112, flow: "down" },
  ];

  const PLATFORMS = [
    { x: 110, y: 310, width: 200, height: 22 },
    { x: 650, y: 310, width: 200, height: 22 },
    { x: 350, y: 380, width: 260, height: 24 },
    { x: 175, y: 465, width: 210, height: 22 },
    { x: 575, y: 465, width: 210, height: 22 },
  ];

  function drawOceanBackground(ctx, width, height, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, PALETTE.oceanDeep);
    grad.addColorStop(0.55, PALETTE.oceanMid);
    grad.addColorStop(1, PALETTE.oceanShallow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle bathymetric contours
    ctx.save();
    ctx.strokeStyle = "rgba(173, 216, 230, 0.08)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const baseY = 170 + i * 105;
      for (let x = 0; x <= width; x += 24) {
        const wave = Math.sin(x * 0.014 + i * 1.4 + time * 0.45) * 10;
        if (x === 0) ctx.moveTo(x, baseY + wave);
        else ctx.lineTo(x, baseY + wave);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSeaChartFrame(ctx, width, height) {
    const margin = 22;
    const innerW = width - margin * 2;
    const innerH = height - margin * 2;

    // Parchment border strip
    ctx.save();
    ctx.strokeStyle = PALETTE.parchmentDark;
    ctx.lineWidth = 14;
    ctx.strokeRect(margin, margin, innerW, innerH);

    // Outer & inner ink rules
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(margin - 7, margin - 7, innerW + 14, innerH + 14);
    ctx.strokeRect(margin + 7, margin + 7, innerW - 14, innerH - 14);

    // Latitude / longitude tick marks
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "600 10px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let x = margin + 40; x < width - margin - 20; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, margin - 7);
      ctx.lineTo(x, margin + 7);
      ctx.moveTo(x, height - margin - 7);
      ctx.lineTo(x, height - margin + 7);
      ctx.stroke();
      const deg = Math.round(((x - margin) / innerW) * 60) + "°E";
      ctx.fillText(deg, x, margin);
    }

    for (let y = margin + 50; y < height - margin - 20; y += 80) {
      ctx.beginPath();
      ctx.moveTo(margin - 7, y);
      ctx.lineTo(margin + 7, y);
      ctx.moveTo(width - margin - 7, y);
      ctx.lineTo(width - margin + 7, y);
      ctx.stroke();
    }

    // Rhumb lines radiating from chart center
    const cx = width / 2;
    const cy = height / 2 + 20;
    ctx.strokeStyle = "rgba(239, 226, 198, 0.09)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 620, cy + Math.sin(angle) * 620);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCompassRose(ctx, cx, cy, radius, time) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer brass degree ring
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(200, 155, 60, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 8, 0, Math.PI * 2);
    ctx.stroke();

    // Degree ticks
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const inner = i % 3 === 0 ? radius - 9 : radius - 5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    // 8-point star
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? radius - 12 : radius * 0.56;
      ctx.save();
      ctx.rotate(angle);

      ctx.fillStyle = PALETTE.brassHighlight;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-6, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    // Subtle oscillating needle
    ctx.save();
    ctx.rotate(Math.sin(time * 0.9) * 0.08);
    ctx.fillStyle = "#e76f51";
    ctx.beginPath();
    ctx.moveTo(0, -(radius - 16));
    ctx.lineTo(3.5, 0);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Center cap
    ctx.fillStyle = PALETTE.brassHighlight;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Cardinal labels
    ctx.fillStyle = PALETTE.parchmentLight;
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", 0, -radius - 10);
    ctx.fillText("S", 0, radius + 10);
    ctx.fillText("E", radius + 11, 0);
    ctx.fillText("W", -radius - 11, 0);

    ctx.restore();
  }

  function drawWaterChannels(ctx, time) {
    for (const ch of CHANNELS) {
      ctx.save();

      // Stone channel bed
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(ch.x - 4, ch.y - 4, ch.width + 8, ch.height + 8);
      ctx.strokeStyle = PALETTE.stoneLight;
      ctx.lineWidth = 2;
      ctx.strokeRect(ch.x - 4, ch.y - 4, ch.width + 8, ch.height + 8);

      // Water fill
      ctx.fillStyle = PALETTE.waterMid;
      ctx.fillRect(ch.x, ch.y, ch.width, ch.height);

      // Animated flow streaks
      ctx.beginPath();
      ctx.rect(ch.x, ch.y, ch.width, ch.height);
      ctx.clip();

      ctx.strokeStyle = PALETTE.waterBright;
      ctx.lineWidth = 2;
      const offset = (time * 48) % 24;

      if (ch.flow === "down") {
        for (let y = ch.y - 24 + offset; y < ch.y + ch.height; y += 24) {
          ctx.beginPath();
          ctx.moveTo(ch.x + ch.width * 0.3, y);
          ctx.lineTo(ch.x + ch.width * 0.3, y + 10);
          ctx.moveTo(ch.x + ch.width * 0.7, y + 8);
          ctx.lineTo(ch.x + ch.width * 0.7, y + 18);
          ctx.stroke();
        }
      } else {
        const dir = ch.flow === "right" ? 1 : -1;
        const shift = dir * offset;
        for (let x = ch.x - 24; x < ch.x + ch.width + 24; x += 24) {
          const sx = x + shift;
          ctx.beginPath();
          ctx.moveTo(sx, ch.y + ch.height * 0.35);
          ctx.lineTo(sx + 10, ch.y + ch.height * 0.35);
          ctx.moveTo(sx + 8, ch.y + ch.height * 0.68);
          ctx.lineTo(sx + 18, ch.y + ch.height * 0.68);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  function drawUpperCisterns(ctx, time) {
    for (const c of CISTERNS) {
      ctx.save();

      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(c.x + 4, c.y + 6, c.width, c.height);

      // Stone reservoir body
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(c.x, c.y, c.width, c.height);

      // Water inside cistern
      const waterTop = c.y + 14 + Math.sin(time * 2) * 1.5;
      ctx.fillStyle = PALETTE.waterMid;
      ctx.fillRect(c.x + 6, waterTop, c.width - 12, c.y + c.height - waterTop - 6);

      // Water surface highlight
      ctx.strokeStyle = PALETTE.waterBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x + 6, waterTop);
      ctx.lineTo(c.x + c.width - 6, waterTop);
      ctx.stroke();

      // Brass rim
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 3;
      ctx.strokeRect(c.x, c.y, c.width, c.height);

      // Label
      ctx.fillStyle = PALETTE.parchmentLight;
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(c.label, c.x + c.width / 2, c.y - 8);

      ctx.restore();
    }
  }

  function drawWoodenPlatforms(ctx) {
    for (const p of PLATFORMS) {
      ctx.save();

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.fillRect(p.x + 4, p.y + 6, p.width, p.height);

      // Main timber body
      const woodGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height);
      woodGrad.addColorStop(0, PALETTE.woodLight);
      woodGrad.addColorStop(0.5, PALETTE.woodMid);
      woodGrad.addColorStop(1, PALETTE.woodDark);
      ctx.fillStyle = woodGrad;
      ctx.fillRect(p.x, p.y, p.width, p.height);

      // Plank seams
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.width, p.height);

      for (let x = p.x + 42; x < p.x + p.width - 10; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, p.y);
        ctx.lineTo(x, p.y + p.height);
        ctx.stroke();
      }

      // Brass corner brackets / rivets
      ctx.fillStyle = PALETTE.brass;
      const rivets = [
        [p.x + 7, p.y + 7],
        [p.x + p.width - 7, p.y + 7],
        [p.x + 7, p.y + p.height - 7],
        [p.x + p.width - 7, p.y + p.height - 7],
      ];
      for (const [rx, ry] of rivets) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function render(ctx, width, height, time) {
    drawOceanBackground(ctx, width, height, time);
    drawSeaChartFrame(ctx, width, height);
    drawWaterChannels(ctx, time);
    drawUpperCisterns(ctx, time);
    drawWoodenPlatforms(ctx);
    drawCompassRose(ctx, 92, 506, 36, time);
  }

  window.SeaChartEnvironment = {
    render,
  };
})();
