import type { ArtKey, GameContent } from '../game/content';

export type Tab = 'art' | 'rooms' | 'balance' | 'texts' | 'json';
export type RoomKey = 'tavern' | 'basement';
export type RoomTool =
  | 'floor'
  | 'wall'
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
}

export interface EditorContext {
  draft: GameContent;
  state: EditorState;
  sheet: HTMLImageElement;
  /** Saves the draft, redraws the stage and reports the change. */
  changed(): void;
  /** Saves the draft and rebuilds both the panel and the stage. */
  rerender(): void;
  setStatus(message: string, error?: boolean): void;
  replaceDraft(content: GameContent): void;
}
