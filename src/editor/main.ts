import './editor.css';
import { loadTileSheets } from '../game/art/tileArt';
import { DEFAULT_CONTENT, setContent, type ArtKey, type GameContent } from '../game/content';
import { ROOM, TILE, VIEW } from '../game/constants';
import { parseContent } from '../game/systems/content';
import { EDITOR } from '../game/ui/strings';
import type { EditorContext, EditorState, Tab } from './context';
import { button, el } from './dom';
import {
  buildArtPanel,
  buildBalancePanel,
  buildJsonPanel,
  buildRoomsPanel,
  buildTextsPanel,
} from './panels';
import { drawStage, hitTestRoom, hitTestShowcase } from './preview';

const STORAGE_KEY = 'knight-quest-editor-draft';
const TABS: Tab[] = ['art', 'rooms', 'balance', 'texts', 'json'];

function cloneDefault(): GameContent {
  return structuredClone(DEFAULT_CONTENT);
}

function loadStoredDraft(): GameContent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseContent(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Mounts the dev-only content editor; `onPlay` is called after applying the draft. */
export async function startEditor(onPlay: () => void): Promise<void> {
  const sheets = await loadTileSheets();
  const stored = loadStoredDraft();

  const root = el('div');
  root.id = 'editor-root';
  const sidebar = el('aside', 'sidebar');
  const stage = el('main', 'stage');
  const canvas = el('canvas', 'preview');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const stageHint = el('div', 'stage-hint');
  stage.append(canvas, stageHint);
  root.append(sidebar, stage);
  document.body.appendChild(root);

  const header = el('header', 'editor-header');
  header.append(el('div', 'editor-title', EDITOR.title), el('div', 'hint', EDITOR.subtitle));
  const tabsBar = el('div', 'tabs');
  const panelHost = el('div', 'panel-host');
  const status = el('div', 'status');
  const actions = el('div', 'actions');
  sidebar.append(header, tabsBar, panelHost, status, actions);

  const state: EditorState = {
    tab: 'art',
    room: 'tavern',
    artRole: 'knight',
    roomTool: 'floor',
    hoverRole: null,
    artSheetsOpen: { kenney: true, own: true },
  };

  const saveDraft = (): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx.draft));
    } catch {
      // Storage can be full or disabled; the download button remains the source of truth.
    }
  };

  const setStatus = (message: string, error = false): void => {
    status.textContent = message;
    status.classList.toggle('error', error);
  };

  const updateStageHint = (): void => {
    if (state.tab === 'art') stageHint.textContent = EDITOR.stageHint.art;
    else if (state.tab === 'balance') stageHint.textContent = EDITOR.stageHint.balance;
    else if (state.tab === 'texts') stageHint.textContent = EDITOR.stageHint.texts;
    else if (state.tab === 'json') stageHint.textContent = EDITOR.stageHint.json;
    else if (state.roomTool === 'ratSpawn') stageHint.textContent = EDITOR.stageHint.roomsRat;
    else if (state.roomTool === 'pick') stageHint.textContent = EDITOR.stageHint.roomsPick;
    else if (state.roomTool === 'floor' || state.roomTool === 'wall') {
      stageHint.textContent = EDITOR.stageHint.roomsBrush;
    } else {
      stageHint.textContent = EDITOR.stageHint.roomsPoint;
    }
  };

  const renderTabs = (): void => {
    tabsBar.replaceChildren();
    for (const tab of TABS) {
      tabsBar.appendChild(
        button(
          EDITOR.tabs[tab],
          () => {
            state.tab = tab;
            ctx.rerender();
          },
          {
            className: `tab-btn${state.tab === tab ? ' active' : ''}`,
            testId: `tab-${tab}`,
          },
        ),
      );
    }
  };

  let renderedTab: Tab | null = null;
  const renderPanel = (): void => {
    // Keep the sidebar scroll position when a control rebuilds the same tab (tile picker, tools).
    const keepScroll = renderedTab === state.tab ? panelHost.scrollTop : 0;
    renderedTab = state.tab;
    panelHost.replaceChildren();
    switch (state.tab) {
      case 'art':
        panelHost.appendChild(buildArtPanel(ctx));
        break;
      case 'rooms':
        panelHost.appendChild(buildRoomsPanel(ctx));
        break;
      case 'balance':
        panelHost.appendChild(buildBalancePanel(ctx));
        break;
      case 'texts':
        panelHost.appendChild(buildTextsPanel(ctx));
        break;
      case 'json':
        panelHost.appendChild(buildJsonPanel(ctx));
        break;
    }
    panelHost.scrollTop = keepScroll;
    canvas.style.cursor =
      state.tab === 'rooms' && state.roomTool !== 'pick' ? 'crosshair' : 'default';
  };

  const ctx: EditorContext = {
    draft: stored ?? cloneDefault(),
    state,
    sheets,
    changed() {
      saveDraft();
      setStatus(EDITOR.status.draftSaved);
      drawStage(canvas, ctx);
    },
    rerender() {
      saveDraft();
      state.hoverRole = null;
      renderTabs();
      renderPanel();
      updateStageHint();
      drawStage(canvas, ctx);
    },
    setStatus,
    replaceDraft(content) {
      ctx.draft = content;
      ctx.rerender();
      setStatus(EDITOR.status.appliedJson);
    },
  };

  const parseDraftOrReport = (): GameContent | null => {
    try {
      return parseContent(ctx.draft);
    } catch (error) {
      setStatus(`${EDITOR.status.errorPrefix}${errorMessage(error)}`, true);
      return null;
    }
  };

  const downloadJson = (): void => {
    const parsed = parseDraftOrReport();
    if (!parsed) return;
    const blob = new Blob([`${JSON.stringify(parsed, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = el('a');
    link.href = url;
    link.download = 'game.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus(EDITOR.status.downloaded);
  };

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  fileInput.dataset.testid = 'upload-input';
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    void file.text().then(
      (text) => {
        try {
          ctx.replaceDraft(parseContent(JSON.parse(text) as unknown));
          setStatus(EDITOR.status.appliedJson);
        } catch (error) {
          setStatus(`${EDITOR.status.errorPrefix}${errorMessage(error)}`, true);
        }
      },
      (error: unknown) => setStatus(`${EDITOR.status.errorPrefix}${errorMessage(error)}`, true),
    );
  });

  actions.append(
    button(
      EDITOR.actions.play,
      () => {
        const parsed = parseDraftOrReport();
        if (!parsed) return;
        saveDraft();
        setContent(parsed);
        cleanup();
        onPlay();
      },
      { className: 'btn primary', testId: 'play' },
    ),
    button(EDITOR.actions.download, downloadJson, { testId: 'download' }),
    button(EDITOR.actions.upload, () => fileInput.click(), { testId: 'upload' }),
    button(
      EDITOR.actions.reset,
      () => {
        ctx.draft = cloneDefault();
        ctx.rerender();
        localStorage.removeItem(STORAGE_KEY);
        setStatus(EDITOR.status.reset);
      },
      { testId: 'reset' },
    ),
    fileInput,
  );

  // ---------------------------------------------------------------------------
  // Room preview pointer tools
  // ---------------------------------------------------------------------------

  let painting = false;

  const toWorld = (event: PointerEvent): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * VIEW.width) / rect.width,
      y: ((event.clientY - rect.top) * VIEW.height) / rect.height,
    };
  };

  const paintCell = (x: number, y: number): void => {
    const room = state.room === 'tavern' ? ctx.draft.rooms.tavern : ctx.draft.rooms.basement;
    const col = Math.floor((x - ROOM.originX) / TILE);
    const row = Math.floor((y - ROOM.originY) / TILE);
    if (col < 0 || col >= ROOM.cols || row < 0 || row >= ROOM.rows) return;
    const next = state.roomTool === 'wall' ? '#' : '.';
    if (room.grid[row][col] === next) return;
    room.grid[row] = room.grid[row].slice(0, col) + next + room.grid[row].slice(col + 1);
    ctx.changed();
  };

  const placePoint = (x: number, y: number): void => {
    const snap = (value: number, max: number): number =>
      Math.min(max, Math.max(0, Math.round(value / 12) * 12));
    const point = { x: snap(x, VIEW.width), y: snap(y, VIEW.height) };
    const tavern = ctx.draft.rooms.tavern;
    const basement = ctx.draft.rooms.basement;

    switch (state.roomTool) {
      case 'spawn':
        if (state.room === 'tavern') tavern.spawn = point;
        break;
      case 'spawnFromOther':
        if (state.room === 'tavern') tavern.spawnFromOther = point;
        else basement.spawnFromOther = point;
        break;
      case 'keeper':
        if (state.room === 'tavern') tavern.keeper = point;
        break;
      case 'keeperTalk':
        if (state.room === 'tavern') tavern.keeperTalkPoint = point;
        break;
      case 'counter':
        if (state.room === 'tavern') {
          tavern.counter.x = point.x;
          tavern.counter.y = point.y;
        }
        break;
      case 'door':
        if (state.room === 'tavern') tavern.door = point;
        break;
      case 'doorPoint':
        if (state.room === 'tavern') tavern.doorPoint = point;
        break;
      case 'exit':
        if (state.room === 'basement') basement.exit = point;
        break;
      case 'exitPoint':
        if (state.room === 'basement') basement.exitPoint = point;
        break;
      case 'ratSpawn':
        basement.ratSpawns.push(point);
        ctx.rerender();
        return;
      default:
        break;
    }
    ctx.changed();
  };

  /** Selects a role from the preview and opens it in the sprites tab (scrolls the list to it). */
  const selectRole = (role: ArtKey): void => {
    state.artRole = role;
    state.tab = 'art';
    if (state.roomTool === 'pick') state.roomTool = 'floor';
    state.hoverRole = null;
    ctx.rerender();
    canvas.style.cursor = 'default';
    window.requestAnimationFrame(() => {
      document
        .querySelector('#editor-root .role-item.active')
        ?.scrollIntoView({ block: 'nearest' });
    });
  };

  canvas.addEventListener('pointerdown', (event) => {
    const world = toWorld(event);
    if (state.tab === 'art') {
      const role = hitTestShowcase(world.x, world.y);
      if (role) selectRole(role);
      return;
    }
    if (state.tab !== 'rooms') {
      const role = hitTestRoom(ctx, world.x, world.y);
      if (role) selectRole(role);
      return;
    }
    if (state.roomTool === 'floor' || state.roomTool === 'wall') {
      painting = true;
      paintCell(world.x, world.y);
    } else if (state.roomTool === 'pick') {
      const role = hitTestRoom(ctx, world.x, world.y);
      if (role) selectRole(role);
    } else {
      placePoint(world.x, world.y);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const world = toWorld(event);
    if (painting) {
      paintCell(world.x, world.y);
      return;
    }
    if (state.tab === 'art') {
      const role = hitTestShowcase(world.x, world.y);
      if (role !== state.hoverRole) {
        state.hoverRole = role;
        drawStage(canvas, ctx);
      }
      canvas.style.cursor = role ? 'pointer' : 'default';
      return;
    }
    if (state.tab === 'rooms' && state.roomTool !== 'pick') return;
    const role = hitTestRoom(ctx, world.x, world.y);
    canvas.style.cursor = role ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    canvas.style.cursor =
      state.tab === 'rooms' && state.roomTool !== 'pick' ? 'crosshair' : 'default';
    if (state.tab === 'art' && state.hoverRole !== null) {
      state.hoverRole = null;
      drawStage(canvas, ctx);
    }
  });
  const stopPainting = (): void => {
    painting = false;
  };
  window.addEventListener('pointerup', stopPainting);
  window.addEventListener('pointercancel', stopPainting);

  const debugWindow = window as unknown as { __EDITOR__?: EditorContext };
  debugWindow.__EDITOR__ = ctx;

  const cleanup = (): void => {
    window.removeEventListener('pointerup', stopPainting);
    window.removeEventListener('pointercancel', stopPainting);
    delete debugWindow.__EDITOR__;
    root.remove();
  };

  renderTabs();
  renderPanel();
  updateStageHint();
  drawStage(canvas, ctx);
  setStatus(stored ? EDITOR.status.loadedDraft : EDITOR.status.loadedDefault);
}
