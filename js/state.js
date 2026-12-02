export function createInitialState(config = {}) {
  const {
    canvasWidth = 1280,
    canvasHeight = 720,
    snowParticleCount = 34,
    snowFallSpeed = 28,
    snowDriftSpeed = 8,
  } = config;

  return {
    gameStarted: false,
    gameOver: false,
    gameWon: false,
    score: 0,
    pressure: 0,
    maxPressure: 100,
    timeRemaining: 180,
    ions: [],
    rigs: [],
    icebergs: [],
    snowParticles: Array.from({ length: snowParticleCount }, (_, index) => {
      const variation = ((index * 37) % 101) / 100;
      return {
        x: (index * 197 + 83) % canvasWidth,
        y: (index * 131 + 37) % canvasHeight,
        radius: index % 5 === 0 ? 2 : 1,
        fallSpeed: 8 + variation * snowFallSpeed,
        driftSpeed: (((index * 29) % 7) - 3) * snowDriftSpeed / 3,
      };
    }),
  };
}
