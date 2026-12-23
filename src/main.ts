import './style.css';
import type Phaser from 'phaser';
import { createGame } from './game/createGame';

const game = createGame('game');

// Dev-only debug handle for manual and scripted checks in the browser console.
if (import.meta.env.DEV) {
  (window as unknown as { __KNIGHT_QUEST__?: Phaser.Game }).__KNIGHT_QUEST__ = game;
}
