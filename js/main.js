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

  let lastTimestamp = 0;
  let elapsedTime = 0;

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
    ctx.fillText("Cartographer's Hydrostatic Sea-Chart", LOGICAL_WIDTH / 2, 82);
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
