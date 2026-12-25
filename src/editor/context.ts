import type { ArtSheet } from '../game/art/tileArt';
import type { ArtKey, GameContent } from '../game/content';

export type Tab = 'art' | 'rooms' | 'balance' | 'texts' | 'json';
export type RoomKey = 'tavern' | 'basement';
export type RoomTool =
  | 'floor'
  | 'wall'
  | 'pick'
  | 'spawn'
  | 'spawnFromOther'
  | 'keeper'
  | 'keeperTalk'
  | 'counter'
  | 'door'
  | 'doorPoint'
  | 'exit'
  | 'exitPoint'
  | 'ratSpawn';

export interface EditorState {
  tab: Tab;
  room: RoomKey;
  artRole: ArtKey;
  roomTool: RoomTool;
  /** Role under the pointer on the sprites showcase (hover highlight). */
  hoverRole: ArtKey | null;
}

export interface EditorContext {
  draft: GameContent;
  state: EditorState;
  sheets: Record<ArtSheet, HTMLImageElement>;
  /** Saves the draft, redraws the stage and reports the change. */
  changed(): void;
  /** Saves the draft and rebuilds both the panel and the stage. */
  rerender(): void;
  setStatus(message: string, error?: boolean): void;
  replaceDraft(content: GameContent): void;
}
