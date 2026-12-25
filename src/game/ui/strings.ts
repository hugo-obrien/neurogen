import type { KeeperDialogueId } from '../systems/quest';

/**
 * All player-facing text lives here, so the game can be localised later
 * without touching gameplay code. UI language for the prototype: Russian.
 */
export const UI = {
  fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  hp: 'Здоровье',
  hint: 'WASD — движение · мышь — прицел · ЛКМ — удар · E — действие · R — заново · Esc — выбор героя',
  defeat: 'Вы пали...',
  restart: 'R или клик — сыграть ещё раз',
  changeHero: 'Esc — выбрать другого героя',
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
  select: {
    title: 'Выберите героя',
    subtitle: 'Четыре героя — четыре способа рубить крыс',
    hint: 'Клик по карточке или клавиши 1–4 — начать',
    hp: 'Здоровье',
    damage: 'Урон',
    attackSpeed: 'Скорость атаки',
    attack: 'Атака',
    attackKinds: {
      melee: 'Ближний бой',
      fireball: 'Огненный шар',
    },
    damageValue: (damage: number, multiplier: number): string =>
      `${damage} (×${String(multiplier).replace('.', ',')})`,
    attackSpeedValue: (multiplier: number): string =>
      multiplier === 1 ? 'обычная' : `×${String(multiplier).replace('.', ',')}`,
  },
  characters: {
    knight: {
      name: 'Рыцарь',
      tagline: 'Меч и щит: ровный боец ближнего боя.',
    },
    greatsword: {
      name: 'Двуручник',
      tagline: 'Тяжёлый двуручный меч: бьёт сильнее, но здоровья меньше.',
    },
    rogue: {
      name: 'Плут',
      tagline: 'Два кинжала: молниеносные удары, но хрупкое здоровье.',
    },
    wizard: {
      name: 'Маг',
      tagline: 'Посох и огненный шар в сторону курсора.',
    },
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
