/**
 * All player-facing text lives here, so the game can be localised later
 * without touching gameplay code. UI language for the prototype: Russian.
 */
export const UI = {
  fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  hp: 'Здоровье',
  enemiesLeft: 'Врагов осталось',
  hint: 'WASD — движение · мышь — прицел · ЛКМ — удар мечом · R — заново',
  victory: 'Победа!',
  defeat: 'Вы пали...',
  restart: 'R или клик — сыграть ещё раз',
} as const;
