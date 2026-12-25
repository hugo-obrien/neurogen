import './style.css';
import type Phaser from 'phaser';
import { createGame } from './game/createGame';

function launchGame(): void {
  const game = createGame('game');
  // Dev-only debug handle for manual and scripted checks in the browser console.
  if (import.meta.env.DEV) {
    (window as unknown as { __KNIGHT_QUEST__?: Phaser.Game }).__KNIGHT_QUEST__ = game;
  }
}

const params = new URLSearchParams(window.location.search);
if (import.meta.env.DEV && params.has('editor')) {
  // Dev-only content editor; production builds never load this chunk.
  void import('./editor/main').then(({ startEditor }) => startEditor(launchGame));
} else {
  launchGame();
}
