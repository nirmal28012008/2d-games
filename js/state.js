export function createInitialState() {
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
  };
}
