(() => {
  let audioCtx = null;

  function getContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
    const ctx = getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    }

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  window.GameAudio = {
    playRotate() {
      playTone(420, 0.045, "triangle", 0.05, 520);
    },
    playPumpActivate() {
      playTone(180, 0.14, "sawtooth", 0.04, 240);
    },
    playWaterMove() {
      playTone(540, 0.07, "sine", 0.035, 680);
    },
    playCisternCollect() {
      playTone(587.33, 0.18, "sine", 0.09, 880);
    },
    playVictory() {
      playTone(523.25, 0.22, "triangle", 0.09);
      setTimeout(() => playTone(659.25, 0.22, "triangle", 0.09), 110);
      setTimeout(() => playTone(783.99, 0.35, "triangle", 0.1), 220);
    },
    playLose() {
      playTone(320, 0.25, "sawtooth", 0.07, 220);
      setTimeout(() => playTone(210, 0.35, "sawtooth", 0.07, 140), 200);
    },
  };
})();
