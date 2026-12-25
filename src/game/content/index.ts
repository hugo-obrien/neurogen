import rawContent from './game.json';
import { parseContent } from '../systems/content';
import type { GameContent } from './types';

export * from './types';

/** Content shipped with the game; the editor edits a copy of this. */
export const DEFAULT_CONTENT: GameContent = parseContent(rawContent);

let activeContent: GameContent = DEFAULT_CONTENT;

/** Content the game scenes read when they are created. */
export function getContent(): GameContent {
  return activeContent;
}

/** Replaces the active content (used by the dev editor before launching a run). */
export function setContent(content: GameContent): void {
  activeContent = content;
}
