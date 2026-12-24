import type { KeeperDialogueId } from '../systems/quest';

/**
 * All player-facing text lives here, so the game can be localised later
 * without touching gameplay code. UI language for the prototype: Russian.
 */
export const UI = {
  fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  hp: 'Здоровье',
  hint: 'WASD — движение · мышь — прицел · ЛКМ — удар · E — действие · R — заново',
  defeat: 'Вы пали...',
  restart: 'R или клик — сыграть ещё раз',
  questComplete: 'Квест выполнен',
  doorLocked: 'Дверь заперта',
  keyReceived: 'Получен ключ от подвала',
  aleReceived: 'Получена кружка эля',
  items: {
    key: 'Ключ от подвала',
    ale: 'Кружка эля',
  },
  prompts: {
    talk: 'Поговорить',
    openDoor: 'Открыть дверь',
    exitBasement: 'Выйти наверх',
  },
  locations: {
    tavern: 'Таверна',
    basement: 'Подвал',
  },
  objectives: {
    talkToKeeper: 'Поговорите с тавернщиком',
    goToBasement: 'Спуститесь в подвал',
    ratsLeft: 'Крыс осталось',
    returnToKeeper: 'Вернитесь к тавернщику',
    done: 'Приключение удалось',
  },
  speakerKeeper: 'Тавернщик',
  dialogueNext: 'E / ЛКМ — далее',
} as const;

/** Tavernkeeper dialogue lines, keyed by the dialogue picked from the quest stage. */
export const KEEPER_DIALOGUES: Record<KeeperDialogueId, readonly string[]> = {
  offer: [
    'Доброго вечера, странник! Беда у меня: в подвале завелись крысы, спасу нет.',
    'Убей трёх крыс и возвращайся — я щедро отблагодарю. Вот ключ от двери в подвал, держи.',
  ],
  waiting: ['Крысы всё ещё шумят в подвале? Дверь внизу, ключ у тебя — ступай, герой.'],
  reward: [
    'Вот это работа! Крыс как не бывало — спасибо тебе, герой!',
    'Держи кружку эля, лучшего в округе. Пей на здоровье!',
  ],
  thanks: ['Приятного вечера, герой! Кружка эля всегда к твоим услугам.'],
};
