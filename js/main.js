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

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && gameState === "playing") {
      returnToMenu();
    }
  });

  function update(dt) {
    elapsedTime += dt;
  }

  function render() {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (window.SeaChartEnvironment) {
      window.SeaChartEnvironment.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, elapsedTime);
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
