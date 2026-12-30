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
  const screens = {
    main: document.getElementById("screen-main"),
    instructions: document.getElementById("screen-instructions"),
    levels: document.getElementById("screen-levels"),
  };

  let gameState = "menu";
  let currentLevel = 1;
  let lastTimestamp = 0;
  let elapsedTime = 0;

  const entities = window.GameEntities
    ? {
        rigs: [
          new window.GameEntities.AzimuthRig(480, 325, 42, "RIG I"),
        ],
        selectedRigIndex: 0,
        pumps: [
          new window.GameEntities.ScrewPump(305, 270, 125, -Math.PI / 6),
          new window.GameEntities.ScrewPump(655, 270, 125, Math.PI / 6),
        ],
        parcels: [
          new window.GameEntities.WaterParcel(225, 165, 0, 52),
          new window.GameEntities.WaterParcel(735, 220, 0, 52),
          new window.GameEntities.WaterParcel(480, 260, 0, 48),
        ],
      }
    : null;

  if (entities && entities.rigs[0]) {
    entities.rigs[0].selected = true;
    entities.pumps.forEach((pump) => entities.rigs[0].connectPump(pump));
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

  function startGame(level = 1) {
    currentLevel = level;
    gameState = "playing";
    if (menuOverlay) {
      menuOverlay.classList.add("hidden");
    }
  }

  function returnToMenu() {
    gameState = "menu";
    if (menuOverlay) {
      menuOverlay.classList.remove("hidden");
    }
    showScreen("main");
  }

  document.getElementById("btn-play")?.addEventListener("click", () => startGame(currentLevel));
  document.getElementById("btn-instructions")?.addEventListener("click", () => showScreen("instructions"));
  document.getElementById("btn-levels")?.addEventListener("click", () => showScreen("levels"));
  document.getElementById("btn-back-instructions")?.addEventListener("click", () => showScreen("main"));
  document.getElementById("btn-back-levels")?.addEventListener("click", () => showScreen("main"));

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
    if (event.key === "Escape" && gameState === "playing") {
      returnToMenu();
      return;
    }
    if (gameState !== "playing" || !entities) return;

    const rig = getSelectedRig();
    if (!rig) return;

    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      rig.rotateBy(-0.15);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      rig.rotateBy(0.15);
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

  function update(dt) {
    elapsedTime += dt;
    if (entities) {
      entities.rigs.forEach((rig) => rig.update(dt));
      entities.pumps.forEach((pump) => {
        pump.update(dt);
        pump.transportParcels(entities.parcels, dt);
      });
      entities.parcels.forEach((parcel) => parcel.update(dt));
    }
  }

  function render() {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (window.SeaChartEnvironment) {
      window.SeaChartEnvironment.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, elapsedTime);
    }

    if (entities) {
      entities.pumps.forEach((pump) => pump.draw(ctx));
      entities.parcels.forEach((parcel) => parcel.draw(ctx));
      entities.rigs.forEach((rig) => rig.draw(ctx, elapsedTime));
    }

    // Chart title banner
    ctx.save();
    ctx.fillStyle = "#efe2c6";
    ctx.font = "bold 24px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("COMPASS ARCHIMEDES", LOGICAL_WIDTH / 2, 62);

    ctx.fillStyle = "rgba(239, 226, 198, 0.75)";
    ctx.font = "italic 13px Georgia, serif";
    const subtitle =
      gameState === "playing"
        ? `Chart ${currentLevel} — Press Esc for Menu`
        : "Cartographer's Hydrostatic Sea-Chart";
    ctx.fillText(subtitle, LOGICAL_WIDTH / 2, 82);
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
