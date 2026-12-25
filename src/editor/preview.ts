import { buildFireballCanvas } from '../game/art/fireballArt';
import { ART_RULES, buildRoleCanvas } from '../game/art/tileArt';
import {
  ROLE_KEYS,
  type ArtContent,
  type ArtKey,
  type BasementRoomDef,
  type GameContent,
  type RoomBase,
  type TavernRoomDef,
} from '../game/content';
import { COLORS, KNIGHT, RAT, ROOM, TILE, VIEW } from '../game/constants';
import { EDITOR } from '../game/ui/strings';
import type { EditorContext, RoomKey } from './context';

const roleCaches = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
const tintCaches = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
let fireballCanvas: HTMLCanvasElement | null = null;

export function roleCanvas(
  sheet: HTMLImageElement,
  art: ArtContent,
  role: ArtKey,
): HTMLCanvasElement {
  if (role === 'fireball') {
    fireballCanvas ??= buildFireballCanvas();
    return fireballCanvas;
  }

  let cache = roleCaches.get(sheet);
  if (!cache) {
    cache = new Map();
    roleCaches.set(sheet, cache);
  }
  const spec = art[role];
  const id = `${role}|${spec.tile.col},${spec.tile.row}|${spec.tint ?? ''}|${spec.tintAlpha ?? ''}`;
  const cached = cache.get(id);
  if (cached) return cached;
  const canvas = buildRoleCanvas(sheet, ART_RULES[role], spec);
  cache.set(id, canvas);
  return canvas;
}

function tinted(source: HTMLCanvasElement, tint: string): HTMLCanvasElement {
  let cache = tintCaches.get(source);
  if (!cache) {
    cache = new Map();
    tintCaches.set(source, cache);
  }
  const cached = cache.get(tint);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Keep the source alpha shape after the multiply pass.
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  cache.set(tint, canvas);
  return canvas;
}

function label(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
): void {
  ctx.font = 'bold 20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineWidth = 5;
  ctx.strokeStyle = COLORS.background;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function marker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  text: string,
): void {
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.background;
  ctx.stroke();
  label(ctx, x + 12, y - 14, text, color);
}

function drawRoomBase(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  content: GameContent,
  room: RoomBase,
): void {
  const { cols, rows, originX, originY } = ROOM;
  const floor = roleCanvas(sheet, content.art, room.floorRole);
  const wall = roleCanvas(sheet, content.art, room.wallRole);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = originX + col * TILE;
      const y = originY + row * TILE;
      if (room.grid[row][col] === '#') {
        // Wall texture is 72 px tall and anchored at the bottom of its cell.
        ctx.drawImage(wall, x, y + TILE - wall.height);
      } else {
        const tile =
          room.floorTintAlt && (row + col) % 2 === 1 ? tinted(floor, room.floorTintAlt) : floor;
        ctx.drawImage(tile, x, y);
      }
    }
  }
}

function drawSpriteAtBottom(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  bottom: number,
  originY = 1,
): void {
  ctx.drawImage(image, x - image.width / 2, bottom - originY * image.height);
}

function drawTavern(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  content: GameContent,
  tavern: TavernRoomDef,
  showMarkers: boolean,
): void {
  const art = content.art;
  const counter = roleCanvas(sheet, art, 'bar-counter');
  const counterBottom = tavern.counter.y + tavern.counter.height / 2;
  drawSpriteAtBottom(ctx, counter, tavern.counter.x, counterBottom);
  drawSpriteAtBottom(
    ctx,
    roleCanvas(sheet, art, 'keeper'),
    tavern.keeper.x,
    tavern.keeper.y,
    KNIGHT.originY,
  );
  drawSpriteAtBottom(
    ctx,
    roleCanvas(sheet, art, 'knight'),
    tavern.spawn.x,
    tavern.spawn.y,
    KNIGHT.originY,
  );
  drawSpriteAtBottom(ctx, roleCanvas(sheet, art, 'door-closed'), tavern.door.x, tavern.door.y, 1);

  if (!showMarkers) return;

  ctx.save();
  const { counter: rect } = tavern;
  ctx.fillStyle = 'rgba(240, 192, 74, 0.12)';
  ctx.fillRect(rect.x - rect.width / 2, rect.y - rect.height / 2, rect.width, rect.height);
  ctx.strokeStyle = '#f0c04a';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(rect.x - rect.width / 2, rect.y - rect.height / 2, rect.width, rect.height);
  ctx.restore();
  label(
    ctx,
    rect.x - rect.width / 2,
    rect.y - rect.height / 2 - 12,
    EDITOR.rooms.markerCounter,
    '#f0c04a',
  );

  const colors = {
    spawn: '#4fc36b',
    from: '#57c7e8',
    keeper: '#ffd84a',
    talk: '#f0c04a',
    door: '#ff9f43',
    doorPoint: '#ff9f43',
  };
  marker(ctx, tavern.spawn.x, tavern.spawn.y, colors.spawn, EDITOR.rooms.markerSpawn);
  marker(
    ctx,
    tavern.spawnFromOther.x,
    tavern.spawnFromOther.y,
    colors.from,
    EDITOR.rooms.markerSpawnFromOther,
  );
  marker(ctx, tavern.keeper.x, tavern.keeper.y - 12, colors.keeper, EDITOR.rooms.markerKeeper);
  marker(
    ctx,
    tavern.keeperTalkPoint.x,
    tavern.keeperTalkPoint.y,
    colors.talk,
    EDITOR.rooms.markerTalk,
  );
  marker(ctx, tavern.door.x, tavern.door.y - 10, colors.door, EDITOR.rooms.markerDoor);
  marker(
    ctx,
    tavern.doorPoint.x,
    tavern.doorPoint.y,
    colors.doorPoint,
    EDITOR.rooms.markerDoorPoint,
  );
}

function drawBasement(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  content: GameContent,
  basement: BasementRoomDef,
  showMarkers: boolean,
): void {
  const art = content.art;
  const rat = roleCanvas(sheet, art, 'rat');
  drawSpriteAtBottom(
    ctx,
    roleCanvas(sheet, art, 'knight'),
    basement.spawnFromOther.x,
    basement.spawnFromOther.y,
    KNIGHT.originY,
  );
  drawSpriteAtBottom(ctx, roleCanvas(sheet, art, 'stairs-up'), basement.exit.x, basement.exit.y, 1);
  basement.ratSpawns.forEach((spawn, index) => {
    drawSpriteAtBottom(ctx, rat, spawn.x, spawn.y, RAT.originY);
    if (showMarkers) {
      marker(ctx, spawn.x, spawn.y - 8, '#e05252', `${EDITOR.rooms.markerRat} ${index + 1}`);
    }
  });

  if (!showMarkers) return;

  marker(
    ctx,
    basement.spawnFromOther.x,
    basement.spawnFromOther.y,
    '#57c7e8',
    EDITOR.rooms.markerSpawnFromOther,
  );
  marker(ctx, basement.exit.x, basement.exit.y - 10, '#ff9f43', EDITOR.rooms.markerExit);
  marker(ctx, basement.exitPoint.x, basement.exitPoint.y, '#ff9f43', EDITOR.rooms.markerExitPoint);
}

function drawStageRoom(canvas: HTMLCanvasElement, ctx: EditorContext): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = COLORS.background;
  c.fillRect(0, 0, VIEW.width, VIEW.height);

  const { draft, sheet, state } = ctx;
  const roomKey: RoomKey = state.room;
  const showMarkers = state.tab === 'rooms';
  if (roomKey === 'tavern') {
    const room = draft.rooms.tavern;
    drawRoomBase(c, sheet, draft, room);
    drawTavern(c, sheet, draft, room, showMarkers);
  } else {
    const room = draft.rooms.basement;
    drawRoomBase(c, sheet, draft, room);
    drawBasement(c, sheet, draft, room, showMarkers);
  }
}

const SHOWCASE = {
  startX: 160,
  startY: 112,
  colWidth: 320,
  rowHeight: 172,
  cols: 4,
  cellHalfWidth: 150,
  cellTop: 72,
  cellBottom: 84,
} as const;

function drawShowcase(canvas: HTMLCanvasElement, ctx: EditorContext): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = COLORS.background;
  c.fillRect(0, 0, VIEW.width, VIEW.height);

  const { draft, sheet, state } = ctx;
  ROLE_KEYS.forEach((role, index) => {
    const col = index % SHOWCASE.cols;
    const row = Math.floor(index / SHOWCASE.cols);
    const cx = SHOWCASE.startX + col * SHOWCASE.colWidth;
    const cy = SHOWCASE.startY + row * SHOWCASE.rowHeight;
    const image = roleCanvas(sheet, draft.art, role);
    const selected = role === state.artRole;
    const hovered = !selected && role === state.hoverRole;
    if (selected || hovered) {
      c.strokeStyle = selected ? '#f0c04a' : 'rgba(240, 192, 74, 0.6)';
      c.lineWidth = selected ? 3 : 2;
      c.strokeRect(
        cx - SHOWCASE.cellHalfWidth,
        cy - SHOWCASE.cellTop,
        SHOWCASE.cellHalfWidth * 2,
        SHOWCASE.cellTop + SHOWCASE.cellBottom,
      );
    }
    c.drawImage(image, Math.round(cx - image.width / 2), Math.round(cy - image.height / 2));
    const spec = role === 'fireball' ? null : draft.art[role];
    const title = spec
      ? `${EDITOR.art.roleLabels[role]} · r${spec.tile.row}c${spec.tile.col}`
      : `${EDITOR.art.roleLabels[role]} · ${EDITOR.art.ownArtBadge}`;
    c.font = 'bold 16px "Trebuchet MS", "Segoe UI", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = selected ? '#f0c04a' : hovered ? '#ffd166' : '#f2f5fa';
    c.fillText(title, cx, cy + 68);
    c.textAlign = 'left';
  });
}

/** Returns the role whose showcase cell contains the world point. */
export function hitTestShowcase(x: number, y: number): ArtKey | null {
  for (let index = 0; index < ROLE_KEYS.length; index++) {
    const cx = SHOWCASE.startX + (index % SHOWCASE.cols) * SHOWCASE.colWidth;
    const cy = SHOWCASE.startY + Math.floor(index / SHOWCASE.cols) * SHOWCASE.rowHeight;
    if (
      x >= cx - SHOWCASE.cellHalfWidth &&
      x <= cx + SHOWCASE.cellHalfWidth &&
      y >= cy - SHOWCASE.cellTop &&
      y <= cy + SHOWCASE.cellBottom
    ) {
      return ROLE_KEYS[index];
    }
  }
  return null;
}

function inside(
  x: number,
  y: number,
  left: number,
  top: number,
  width: number,
  height: number,
): boolean {
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

/** Returns the role of the room sprite (or floor/wall cell) under the world point. */
export function hitTestRoom(ctx: EditorContext, x: number, y: number): ArtKey | null {
  const { draft, sheet, state } = ctx;
  const art = draft.art;

  if (state.room === 'tavern') {
    const room = draft.rooms.tavern;
    const door = roleCanvas(sheet, art, 'door-closed');
    const knight = roleCanvas(sheet, art, 'knight');
    const keeper = roleCanvas(sheet, art, 'keeper');
    const counter = roleCanvas(sheet, art, 'bar-counter');
    if (
      inside(x, y, room.door.x - door.width / 2, room.door.y - door.height, door.width, door.height)
    ) {
      return 'door-closed';
    }
    if (
      inside(
        x,
        y,
        room.spawn.x - knight.width / 2,
        room.spawn.y - KNIGHT.originY * knight.height,
        knight.width,
        knight.height,
      )
    ) {
      return 'knight';
    }
    if (
      inside(
        x,
        y,
        room.keeper.x - keeper.width / 2,
        room.keeper.y - KNIGHT.originY * keeper.height,
        keeper.width,
        keeper.height,
      )
    ) {
      return 'keeper';
    }
    const counterBottom = room.counter.y + room.counter.height / 2;
    if (
      inside(
        x,
        y,
        room.counter.x - counter.width / 2,
        counterBottom - counter.height,
        counter.width,
        counter.height,
      )
    ) {
      return 'bar-counter';
    }
  } else {
    const room = draft.rooms.basement;
    const rat = roleCanvas(sheet, art, 'rat');
    const stairs = roleCanvas(sheet, art, 'stairs-up');
    const knight = roleCanvas(sheet, art, 'knight');
    for (const spawn of room.ratSpawns) {
      if (
        inside(
          x,
          y,
          spawn.x - rat.width / 2,
          spawn.y - RAT.originY * rat.height,
          rat.width,
          rat.height,
        )
      ) {
        return 'rat';
      }
    }
    if (
      inside(
        x,
        y,
        room.exit.x - stairs.width / 2,
        room.exit.y - stairs.height,
        stairs.width,
        stairs.height,
      )
    ) {
      return 'stairs-up';
    }
    if (
      inside(
        x,
        y,
        room.spawnFromOther.x - knight.width / 2,
        room.spawnFromOther.y - KNIGHT.originY * knight.height,
        knight.width,
        knight.height,
      )
    ) {
      return 'knight';
    }
  }

  const col = Math.floor((x - ROOM.originX) / TILE);
  const row = Math.floor((y - ROOM.originY) / TILE);
  if (col < 0 || col >= ROOM.cols || row < 0 || row >= ROOM.rows) return null;
  const room = state.room === 'tavern' ? draft.rooms.tavern : draft.rooms.basement;
  return room.grid[row][col] === '#' ? room.wallRole : room.floorRole;
}

export function drawStage(canvas: HTMLCanvasElement, ctx: EditorContext): void {
  if (ctx.state.tab === 'art') drawShowcase(canvas, ctx);
  else drawStageRoom(canvas, ctx);
}
