// Turkey Run bootstrap: wire the canvas, keyboard and mouse to the game.
import { TurkeyGame } from './turkeyGame.js';

const canvas = document.getElementById('game');
const game = new TurkeyGame(canvas);
// Exposed for debugging and automated play-tests; the game never reads it.
window.__turkeyGame = game;

window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  game.handleKey(event.code);
});

canvas.addEventListener('pointerdown', (event) => {
  game.handleClick(event.clientX, event.clientY);
});

game.run();
