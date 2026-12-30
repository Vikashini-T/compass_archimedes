(() => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D rendering context.");
  }

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 600;

  const menuOverlay = document.getElementById("menu-overlay");
  const victoryOverlay = document.getElementById("victory-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const loseOverlay = document.getElementById("lose-overlay");
  const gameHud = document.getElementById("game-hud");
  const hudLevel = document.getElementById("hud-level");
  const hudParcels = document.getElementById("hud-parcels");
  const hudFriction = document.getElementById("hud-friction");
  const hudStorm = document.getElementById("hud-storm");
  const hudTime = document.getElementById("hud-time");
  const victoryTitle = document.getElementById("victory-title");
  const victoryScore = document.getElementById("victory-score");
  const btnNextLevel = document.getElementById("btn-next-level");
  const screens = {
    main: document.getElementById("screen-main"),
    instructions: document.getElementById("screen-instructions"),
    levels: document.getElementById("screen-levels"),
  };

  let gameState = "menu";
  let currentLevel = 1;
  let lastTimestamp = 0;
  let elapsedTime = 0;
  let levelElapsed = 0;
  let victoryParticles = [];

  const entities = window.GameEntities
    ? {
        rigs: [
          new window.GameEntities.AzimuthRig(280, 395, 38, "RIG I"),
          new window.GameEntities.AzimuthRig(680, 395, 38, "RIG II"),
        ],
        selectedRigIndex: 0,
        pumps: [
          new window.GameEntities.ScrewPump(305, 270, 125, -Math.PI / 6),
          new window.GameEntities.ScrewPump(655, 270, 125, Math.PI / 6),
        ],
        platforms: [
          new window.GameEntities.Platform(110, 310, 200, 22),
          new window.GameEntities.Platform(650, 310, 200, 22),
          new window.GameEntities.Platform(350, 380, 260, 24),
        ],
        cisterns: [
          new window.GameEntities.UpperCistern(160, 84, 130, 54, 4),
          new window.GameEntities.UpperCistern(670, 84, 130, 54, 4),
        ],
        frictionZones: [
          new window.GameEntities.FrictionZone(200, 210, 200, 135, "ZERO FRICTION", "zero"),
          new window.GameEntities.FrictionZone(560, 210, 200, 135, "HIGH FRICTION", "high"),
        ],
        parcels: [],
        spawnTimer: 0,
        frictionTimer: 0,
        frictionInterval: 8,
        leftIsZero: true,
        stormTimer: 0,
        stormInterval: 12,
        stormActiveTimer: 0,
      }
    : null;

  function applyFrictionState() {
    if (!entities) return;
    const leftMode = entities.leftIsZero ? "zero" : "high";
    const rightMode = entities.leftIsZero ? "high" : "zero";

    entities.frictionZones[0]?.setMode(leftMode);
    entities.frictionZones[1]?.setMode(rightMode);

    if (entities.rigs[0] && entities.pumps[0]) {
      entities.rigs[0].zeroFriction = leftMode === "zero";
      entities.rigs[0].highFriction = leftMode === "high";
      entities.pumps[0].zeroFriction = leftMode === "zero";
      entities.pumps[0].highFriction = leftMode === "high";
    }
    if (entities.rigs[1] && entities.pumps[1]) {
      entities.rigs[1].zeroFriction = rightMode === "zero";
      entities.rigs[1].highFriction = rightMode === "high";
      entities.pumps[1].zeroFriction = rightMode === "zero";
      entities.pumps[1].highFriction = rightMode === "high";
    }
  }

  if (entities && entities.rigs.length >= 2) {
    entities.rigs[0].selected = true;
    entities.rigs[0].connectPump(entities.pumps[0]);
    entities.rigs[1].connectPump(entities.pumps[1]);
    applyFrictionState();
  }

  let isDraggingRig = false;

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      if (key === name) {
        el.hidden = false;
        requestAnimationFrame(() => el.classList.add("active"));
      } else {
        el.classList.remove("active");
        el.hidden = true;
      }
    });
  }

  const LEVEL_TARGETS = { 1: 4, 2: 6, 3: 8 };
  const LEVEL_TIME_LIMITS = { 1: 60, 2: 90, 3: 110 };

  function setupLevel(level) {
    if (!entities || !window.GameEntities) return;
    const target = LEVEL_TARGETS[level] || 4;
    entities.parcels = [];
    entities.spawnTimer = 0;
    entities.frictionTimer = 0;
    entities.stormTimer = 0;
    entities.stormActiveTimer = 0;
    entities.selectedRigIndex = 0;

    if (level === 1) {
      // Beginner-friendly Level 1: 1 rig, 1 screw-pump, 1 upper cistern, calm waters
      const rig = new window.GameEntities.AzimuthRig(480, 395, 40, "RIG I");
      rig.selected = true;
      const pump = new window.GameEntities.ScrewPump(480, 265, 130, -Math.PI / 2.4);
      rig.connectPump(pump);

      entities.rigs = [rig];
      entities.pumps = [pump];
      entities.platforms = [new window.GameEntities.Platform(360, 325, 240, 22)];
      entities.cisterns = [new window.GameEntities.UpperCistern(415, 84, 130, 54, target)];
      entities.frictionZones = [];
    } else {
      // Multi-rig & alternating friction for Levels 2 and 3
      const rig1 = new window.GameEntities.AzimuthRig(280, 395, 38, "RIG I");
      const rig2 = new window.GameEntities.AzimuthRig(680, 395, 38, "RIG II");
      rig1.selected = true;
      // Start RIG II facing left (reverse) so players must coordinate both needles
      rig2.angle = Math.PI;
      rig2.targetAngle = Math.PI;
      const pump1 = new window.GameEntities.ScrewPump(305, 270, 125, -Math.PI / 6);
      const pump2 = new window.GameEntities.ScrewPump(655, 270, 125, Math.PI / 6);
      rig1.connectPump(pump1);
      rig2.connectPump(pump2);

      entities.rigs = [rig1, rig2];
      entities.pumps = [pump1, pump2];
      entities.platforms = [
        new window.GameEntities.Platform(110, 310, 200, 22),
        new window.GameEntities.Platform(650, 310, 200, 22),
        new window.GameEntities.Platform(350, 380, 260, 24),
      ];
      entities.cisterns = [
        new window.GameEntities.UpperCistern(160, 84, 130, 54, target),
        new window.GameEntities.UpperCistern(670, 84, 130, 54, target),
      ];
      entities.frictionZones = [
        new window.GameEntities.FrictionZone(200, 210, 200, 135, "ZERO FRICTION", "zero"),
        new window.GameEntities.FrictionZone(560, 210, 200, 135, "HIGH FRICTION", "high"),
      ];
      entities.leftIsZero = true;
      applyFrictionState();
    }
  }

  function startGame(level = 1) {
    currentLevel = level;
    gameState = "playing";
    levelElapsed = 0;
    victoryParticles = [];
    setupLevel(level);
    menuOverlay?.classList.add("hidden");
    victoryOverlay?.classList.add("hidden");
    pauseOverlay?.classList.add("hidden");
    loseOverlay?.classList.add("hidden");
    gameHud?.classList.remove("hidden");
  }

  function pauseGame() {
    if (gameState !== "playing") return;
    gameState = "paused";
    pauseOverlay?.classList.remove("hidden");
  }

  function resumeGame() {
    if (gameState !== "paused") return;
    gameState = "playing";
    pauseOverlay?.classList.add("hidden");
  }

  function triggerLose() {
    gameState = "lose";
    window.GameAudio?.playLose();
    loseOverlay?.classList.remove("hidden");
  }

  function triggerVictory() {
    gameState = "victory";
    window.GameAudio?.playVictory();
    const totalCollected = entities
      ? entities.cisterns.reduce((sum, c) => sum + c.collected, 0)
      : 0;
    const score = totalCollected * 250 + Math.max(0, Math.round(500 - levelElapsed * 10));

    if (victoryTitle) {
      victoryTitle.textContent = `Chart ${currentLevel} Complete!`;
    }
    if (victoryScore) {
      victoryScore.textContent = `Score: ${score}`;
    }
    if (btnNextLevel) {
      const nextLevel = currentLevel < 3 ? currentLevel + 1 : 1;
      btnNextLevel.textContent =
        currentLevel < 3 ? `Proceed to Level ${nextLevel}` : "Return to Level 1";
    }
    if (victoryOverlay) {
      victoryOverlay.classList.remove("hidden");
    }

    // Spawn celebratory particles from cisterns
    if (entities) {
      for (const c of entities.cisterns) {
        for (let i = 0; i < 18; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 40 + Math.random() * 90;
          victoryParticles.push({
            x: c.x + c.width / 2,
            y: c.y + c.height / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 30,
            life: 1,
            color: i % 2 === 0 ? "#f0cf7b" : "#56cfe1",
          });
        }
      }
    }
  }

  function returnToMenu() {
    gameState = "menu";
    victoryOverlay?.classList.add("hidden");
    pauseOverlay?.classList.add("hidden");
    loseOverlay?.classList.add("hidden");
    gameHud?.classList.add("hidden");
    menuOverlay?.classList.remove("hidden");
    showScreen("main");
  }

  document.getElementById("btn-play")?.addEventListener("click", () => startGame(currentLevel));
  document.getElementById("btn-instructions")?.addEventListener("click", () => showScreen("instructions"));
  document.getElementById("btn-levels")?.addEventListener("click", () => showScreen("levels"));
  document.getElementById("btn-back-instructions")?.addEventListener("click", () => showScreen("main"));
  document.getElementById("btn-back-levels")?.addEventListener("click", () => showScreen("main"));
  document.getElementById("btn-pause")?.addEventListener("click", pauseGame);
  document.getElementById("btn-resume")?.addEventListener("click", resumeGame);
  document.getElementById("btn-restart-pause")?.addEventListener("click", () => startGame(currentLevel));
  document.getElementById("btn-menu-pause")?.addEventListener("click", returnToMenu);
  document.getElementById("btn-retry-lose")?.addEventListener("click", () => startGame(currentLevel));
  document.getElementById("btn-menu-lose")?.addEventListener("click", returnToMenu);
  btnNextLevel?.addEventListener("click", () => {
    const next = currentLevel < 3 ? currentLevel + 1 : 1;
    startGame(next);
  });
  document.getElementById("btn-replay-level")?.addEventListener("click", () => {
    startGame(currentLevel);
  });

  document.querySelectorAll(".level-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = Number(btn.getAttribute("data-level")) || 1;
      startGame(level);
    });
  });

  function getSelectedRig() {
    if (!entities || !entities.rigs.length) return null;
    return entities.rigs[entities.selectedRigIndex] || null;
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (LOGICAL_WIDTH / rect.width),
      y: (event.clientY - rect.top) * (LOGICAL_HEIGHT / rect.height),
    };
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (gameState === "playing") {
        pauseGame();
      } else if (gameState === "paused") {
        resumeGame();
      }
      return;
    }
    if ((event.key === "p" || event.key === "P") && (gameState === "playing" || gameState === "paused")) {
      if (gameState === "playing") pauseGame();
      else resumeGame();
      return;
    }
    if (gameState !== "playing" || !entities) return;

    const rig = getSelectedRig();
    if (!rig) return;

    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      rig.rotateBy(-0.15);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      rig.rotateBy(0.15);
    } else if (event.key === " " || event.key === "f" || event.key === "F") {
      event.preventDefault();
      rig.rotateBy(Math.PI);
    } else if (event.key === "1" || event.key === "2") {
      const idx = Number(event.key) - 1;
      if (entities.rigs[idx]) {
        rig.selected = false;
        entities.selectedRigIndex = idx;
        entities.rigs[idx].selected = true;
      }
    } else if (event.key === "Tab") {
      event.preventDefault();
      rig.selected = false;
      entities.selectedRigIndex = (entities.selectedRigIndex + 1) % entities.rigs.length;
      entities.rigs[entities.selectedRigIndex].selected = true;
    }
  });

  canvas.addEventListener("mousedown", (event) => {
    if (gameState !== "playing" || !entities) return;
    const { x, y } = getCanvasCoords(event);

    let clickedIndex = -1;
    entities.rigs.forEach((rig, idx) => {
      if (rig.containsPoint(x, y)) {
        clickedIndex = idx;
      }
    });

    if (clickedIndex !== -1) {
      entities.rigs.forEach((rig, idx) => {
        rig.selected = idx === clickedIndex;
      });
      entities.selectedRigIndex = clickedIndex;
      isDraggingRig = true;
    } else {
      const rig = getSelectedRig();
      if (rig) {
        rig.aimAt(x, y);
        isDraggingRig = true;
      }
    }
  });

  canvas.addEventListener("mousemove", (event) => {
    if (gameState !== "playing" || !isDraggingRig) return;
    const rig = getSelectedRig();
    if (!rig) return;
    const { x, y } = getCanvasCoords(event);
    rig.aimAt(x, y);
  });

  window.addEventListener("mouseup", () => {
    isDraggingRig = false;
  });

  function updateHud() {
    if (!entities || gameState !== "playing") return;
    const collected = entities.cisterns.reduce((s, c) => s + c.collected, 0);
    const target = entities.cisterns.reduce((s, c) => s + c.target, 0);
    const timeLimit = LEVEL_TIME_LIMITS[currentLevel] || 60;
    const timeLeft = Math.max(0, Math.ceil(timeLimit - levelElapsed));

    if (hudLevel) hudLevel.textContent = String(currentLevel);
    if (hudParcels) hudParcels.textContent = `${collected} / ${target}`;
    if (hudFriction) {
      hudFriction.textContent =
        currentLevel === 1 ? "Calm" : entities.leftIsZero ? "Zero | High" : "High | Zero";
    }
    if (hudStorm) {
      if (currentLevel === 1) {
        hudStorm.textContent = "Clear";
      } else if (entities.stormActiveTimer > 0) {
        hudStorm.textContent = "⚡ Active!";
      } else {
        const left = Math.max(0, entities.stormInterval - entities.stormTimer);
        hudStorm.textContent = left <= 3 ? `⚠ ${left.toFixed(1)}s` : "Clear";
      }
    }
    if (hudTime) hudTime.textContent = `${timeLeft}s`;
  }

  function update(dt) {
    if (gameState === "paused") return;
    elapsedTime += dt;
    if (entities) {
      entities.rigs.forEach((rig) => rig.update(dt));
      entities.cisterns.forEach((c) => c.update(dt));

      // Spawn water parcels & alternate friction rooms when playing
      if (gameState === "playing") {
        levelElapsed += dt;
        if (currentLevel > 1) {
          entities.frictionTimer += dt;
          if (entities.frictionTimer >= entities.frictionInterval) {
            entities.frictionTimer = 0;
            entities.leftIsZero = !entities.leftIsZero;
            applyFrictionState();
          }

          // Shifting declination storms
          entities.stormTimer += dt;
          if (entities.stormActiveTimer > 0) {
            entities.stormActiveTimer = Math.max(0, entities.stormActiveTimer - dt);
          }
          if (entities.stormTimer >= entities.stormInterval) {
            entities.stormTimer = 0;
            entities.stormActiveTimer = 2.5;
            const shift = (Math.random() < 0.5 ? 1 : -1) * Math.PI * 0.45;
            entities.rigs.forEach((rig) => rig.rotateBy(shift));
          }
        }

        entities.spawnTimer += dt;
        if (entities.spawnTimer >= 1.5 && entities.parcels.length < 12) {
          entities.spawnTimer = 0;
          const sx =
            currentLevel === 1
              ? 480
              : Math.random() < 0.5
              ? 250
              : 710;
          entities.parcels.push(new window.GameEntities.WaterParcel(sx, 295, 0, 20));
        }

        if (entities.cisterns.length > 0 && entities.cisterns.every((c) => c.isComplete())) {
          triggerVictory();
        } else if (levelElapsed >= (LEVEL_TIME_LIMITS[currentLevel] || 60)) {
          triggerLose();
        }
        updateHud();
      }

      // Update victory particles
      victoryParticles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 80 * dt;
        p.life -= dt * 0.7;
      });
      victoryParticles = victoryParticles.filter((p) => p.life > 0);

      entities.pumps.forEach((pump) => {
        pump.update(dt);
        pump.transportParcels(entities.parcels, dt);
      });

      entities.parcels.forEach((parcel) =>
        parcel.update(dt, entities.platforms, entities.cisterns, entities.frictionZones)
      );
      entities.parcels = entities.parcels.filter((p) => !p.expired);
    }
  }

  function render() {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (window.SeaChartEnvironment) {
      window.SeaChartEnvironment.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, elapsedTime);
    }

    if (entities) {
      entities.frictionZones.forEach((z) => z.draw(ctx));
      entities.cisterns.forEach((c) => c.draw(ctx));
      entities.pumps.forEach((pump) => pump.draw(ctx));
      entities.parcels.forEach((parcel) => parcel.draw(ctx));
      entities.rigs.forEach((rig) => rig.draw(ctx, elapsedTime));
    }

    // Victory celebration particles
    for (const p of victoryParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Chart title banner
    ctx.save();
    ctx.fillStyle = "#efe2c6";
    ctx.font = "bold 24px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("COMPASS ARCHIMEDES", LOGICAL_WIDTH / 2, 62);

    ctx.fillStyle = "rgba(239, 226, 198, 0.75)";
    ctx.font = "italic 13px Georgia, serif";
    const allComplete =
      entities && entities.cisterns.every((c) => c.isComplete());
    const subtitle =
      gameState === "playing"
        ? allComplete
          ? `Chart ${currentLevel} Complete! — Press Esc for Menu`
          : `Chart ${currentLevel} — Fill both cisterns (${LEVEL_TARGETS[currentLevel] || 4} each)`
        : "Cartographer's Hydrostatic Sea-Chart";
    ctx.fillText(subtitle, LOGICAL_WIDTH / 2, 82);

    if (gameState === "playing" && entities) {
      if (currentLevel === 1) {
        ctx.fillStyle = "#f0cf7b";
        ctx.font = "italic 12px Georgia, serif";
        ctx.fillText(
          "Tip: Drag the needle or press A / D (← / →) to point RIGHT and lift water into the cistern.",
          LOGICAL_WIDTH / 2,
          LOGICAL_HEIGHT - 42
        );
      } else {
        const remaining = Math.max(0, entities.frictionInterval - entities.frictionTimer).toFixed(1);
        ctx.fillStyle = "#f0cf7b";
        ctx.font = "bold 11px Georgia, serif";
        ctx.fillText(`Friction Shift: ${remaining}s`, LOGICAL_WIDTH / 2, 102);

        const stormTimeLeft = entities.stormInterval - entities.stormTimer;
        if (entities.stormActiveTimer > 0) {
          ctx.fillStyle = "#e76f51";
          ctx.fillText("⚡ DECLINATION STORM — REPOSITION NEEDLES!", LOGICAL_WIDTH / 2, 120);
        } else if (stormTimeLeft <= 3) {
          ctx.fillStyle = "#f59e0b";
          ctx.fillText(
            `⚠ Declination Storm in ${stormTimeLeft.toFixed(1)}s`,
            LOGICAL_WIDTH / 2,
            120
          );
        }

        ctx.fillStyle = "rgba(239, 226, 198, 0.75)";
        ctx.font = "italic 11.5px Georgia, serif";
        ctx.fillText(
          "Tip: Press 1/2 or Tab to switch rigs • Space to quick-flip needle • Adapt to Friction Shifts & Storms",
          LOGICAL_WIDTH / 2,
          LOGICAL_HEIGHT - 42
        );
      }
    }

    // Animated declination storm wind/rain streaks
    if (gameState === "playing" && entities && entities.stormActiveTimer > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 1.5;
      const offset = (elapsedTime * 380) % 60;
      for (let x = -60 + offset; x < LOGICAL_WIDTH + 60; x += 48) {
        for (let y = 40; y < LOGICAL_HEIGHT - 40; y += 72) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 18, y + 28);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function gameLoop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }

    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();
