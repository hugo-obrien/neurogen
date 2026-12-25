import { getContent, type TextsContent } from '../content';

/** Font stack shared by all game text objects. */
export const FONT_FAMILY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/**
 * All player-facing text lives in `content/game.json` (`texts`) and is editable
 * in the dev editor. `getUi()` adds formatting helpers and the font family.
 */
export interface UiStrings extends Omit<TextsContent, 'select'> {
  fontFamily: string;
  select: TextsContent['select'] & {
    damageValue: (damage: number, multiplier: number) => string;
    attackSpeedValue: (multiplier: number) => string;
  };
}

export function getUi(): UiStrings {
  const texts = getContent().texts;
  return {
    ...texts,
    fontFamily: FONT_FAMILY,
    select: {
      ...texts.select,
      damageValue: (damage: number, multiplier: number): string =>
        `${damage} (×${String(multiplier).replace('.', ',')})`,
      attackSpeedValue: (multiplier: number): string =>
        multiplier === 1 ? 'обычная' : `×${String(multiplier).replace('.', ',')}`,
    },
  };
}

/** Dev-only editor UI labels and hints (Russian, like the game UI). */
export const EDITOR = {
  title: 'Редактор Knight Quest',
  subtitle: 'dev-режим · ?editor',
  tabs: {
    art: 'Спрайты',
    rooms: 'Комнаты',
    balance: 'Баланс',
    texts: 'Тексты',
    json: 'JSON',
  },
  actions: {
    play: 'Играть',
    download: 'Скачать game.json',
    upload: 'Загрузить JSON',
    reset: 'Сбросить',
    applyJson: 'Применить JSON',
    remove: '×',
  },
  status: {
    loadedDefault: 'Загружен game.json из репозитория.',
    loadedDraft: 'Загружен черновик из браузера.',
    draftSaved:
      'Черновик сохранён в браузере. Скачайте game.json и положите его в src/game/content/game.json.',
    downloaded: 'game.json скачан — положите его в src/game/content/game.json и закоммитьте.',
    reset: 'Черновик сброшен к game.json.',
    appliedJson: 'JSON применён.',
    errorPrefix: 'Ошибка: ',
  },
  art: {
    rolesTitle: 'Роли и спрайты',
    sheetKenney: 'Kenney Tiny Dungeon (12×11)',
    sheetOwn: 'Свой own-tiles.png (4×4)',
    sheetCurrent: 'выбран',
    tintTitle: 'Тонирование',
    tintEnable: 'Тонировать',
    tintColor: 'Цвет',
    tintAlpha: 'Прозрачность',
    ownArtBadge: 'свой',
    ownArtHint:
      'Свой тайлшит public/assets/art/own-tiles.png: 4×4 ячейки 16×16, r0c0 — фаербол, остальные ячейки прозрачные для будущих собственных тайлов. Кликните тайл, чтобы роль брала спрайт из этого листа; оба листа можно держать раскрытыми одновременно.',
    roleLabels: {
      floor: 'Пол подвала',
      wall: 'Стена подвала',
      'tavern-floor': 'Пол таверны',
      'tavern-wall': 'Стена таверны',
      knight: 'Рыцарь',
      greatsword: 'Двуручник',
      rogue: 'Плут',
      wizard: 'Маг',
      keeper: 'Тавернщик',
      rat: 'Крыса',
      fireball: 'Огненный шар',
      'bar-counter': 'Стойка',
      'door-closed': 'Дверь закрытая',
      'door-open': 'Дверь открытая',
      'stairs-up': 'Лестница',
    } satisfies Record<string, string>,
  },
  rooms: {
    title: 'Комната',
    tavern: 'Таверна',
    basement: 'Подвал',
    tools: {
      floor: 'Кисть: пол',
      wall: 'Кисть: стена',
      pick: 'Выбрать спрайт (роль)',
      spawn: 'Точка старта',
      spawnFromOther: 'Точка прихода',
      keeper: 'Тавернщик',
      keeperTalk: 'Точка разговора',
      counter: 'Стойка (центр)',
      door: 'Дверь',
      doorPoint: 'Точка у двери',
      exit: 'Лестница',
      exitPoint: 'Точка у лестницы',
      ratSpawn: 'Добавить крысу',
    },
    floorRole: 'Пол (роль спрайта)',
    wallRole: 'Стена (роль спрайта)',
    floorTint: 'Оттенок шахматных клеток',
    noTint: 'Без оттенка',
    keeperMarker: 'Высота маркера над тавернщиком',
    counterWidth: 'Ширина стойки',
    counterHeight: 'Высота стойки',
    ratList: 'Точки спавна крыс',
    ratCountHint: (count: number): string =>
      `Крыс в подвале: ${count}. Не забудьте поправить текст диалога, если изменили число.`,
    hintBrush: 'Кликните или протяните по комнате, чтобы закрасить клетки.',
    hintPoint: 'Кликните по комнате, чтобы поставить точку (шаг 12 px).',
    hintRat: 'Кликните по комнате, чтобы добавить крысу.',
    hintPick: 'Кликните по спрайту в комнате, чтобы открыть его роль во вкладке «Спрайты».',
    markerSpawn: 'Старт',
    markerSpawnFromOther: 'Приход',
    markerKeeper: 'Тавернщик',
    markerTalk: 'Разговор',
    markerCounter: 'Стойка',
    markerDoor: 'Дверь',
    markerDoorPoint: 'Вход',
    markerExit: 'Лестница',
    markerExitPoint: 'Выход',
    markerRat: 'Крыса',
  },
  balance: {
    hero: 'Герой (общее)',
    characters: 'Герои',
    rat: 'Крыса',
    fireball: 'Огненный шар',
    derived: (damage: number, cooldown: number): string =>
      `Урон: ${damage} · кулдаун: ${cooldown} мс`,
    fields: {
      interactRadius: 'Радиус взаимодействия',
      speed: 'Скорость',
      attackDamage: 'Базовый урон',
      attackRange: 'Дальность удара',
      attackHalfAngleDeg: 'Полуугол удара (°)',
      attackCooldownMs: 'Базовый кулдаун (мс)',
      invulnerableMs: 'Неуязвимость после урона (мс)',
      maxHp: 'Здоровье',
      damageMultiplier: 'Множитель урона',
      attackSpeedMultiplier: 'Множитель скорости атаки',
      attackKind: 'Тип атаки',
      contactDamage: 'Контактный урон',
      hitStunMs: 'Оглушение от удара (мс)',
      knockback: 'Отбрасывание',
      lifetimeMs: 'Время жизни (мс)',
      spawnOffset: 'Смещение спавна',
      chestOffset: 'Высота груди',
      hitRadius: 'Радиус попадания',
      melee: 'Ближний бой',
      fireballKind: 'Огненный шар',
    },
  },
  texts: {
    groups: {
      hud: 'HUD и общие',
      items: 'Предметы и подсказки',
      world: 'Локации и цели',
      select: 'Экран выбора героя',
      characters: 'Имена и описания героев',
      dialogues: 'Диалоги тавернщика',
    },
    labels: {
      hp: 'Здоровье (HUD)',
      hint: 'Подсказка управления',
      defeat: 'Поражение',
      restart: 'Рестарт',
      changeHero: 'Смена героя',
      questComplete: 'Баннер квеста',
      doorLocked: 'Дверь заперта',
      keyReceived: 'Получено: ключ',
      aleReceived: 'Получено: эль',
      itemKey: 'Предмет: ключ',
      itemAle: 'Предмет: эль',
      promptTalk: 'Подсказка: поговорить',
      promptOpenDoor: 'Подсказка: открыть дверь',
      promptExit: 'Подсказка: выйти наверх',
      mobileMove: 'Мобильные: движение (озвучка)',
      mobileAttack: 'Мобильные: кнопка удара',
      mobileAction: 'Мобильные: кнопка действия',
      mobileRestart: 'Мобильные: кнопка «Заново»',
      mobileHeroes: 'Мобильные: кнопка «Герои»',
      locTavern: 'Локация: таверна',
      locBasement: 'Локация: подвал',
      objTalk: 'Цель: поговорить',
      objBasement: 'Цель: спуститься',
      objRats: 'Цель: крыс осталось',
      objReturn: 'Цель: вернуться',
      objDone: 'Цель: готово',
      selectTitle: 'Заголовок',
      selectSubtitle: 'Подзаголовок',
      selectHint: 'Подсказка',
      selectHp: 'Здоровье',
      selectDamage: 'Урон',
      selectAttackSpeed: 'Скорость атаки',
      selectAttack: 'Атака',
      selectMelee: 'Тип: ближний бой',
      selectFireball: 'Тип: огненный шар',
      charKnight: 'Рыцарь',
      charGreatsword: 'Двуручник',
      charRogue: 'Плут',
      charWizard: 'Маг',
      name: 'Имя',
      tagline: 'Описание',
      speakerKeeper: 'Имя говорящего',
      dialogueNext: 'Подсказка диалога',
      offer: 'Оффер (по строке)',
      waiting: 'Ожидание',
      reward: 'Награда',
      thanks: 'Благодарность',
    },
  },
  stageHint: {
    art: 'Превью всех ролей из текущего маппинга тайлов. Кликните по роли в превью или в списке слева.',
    balance:
      'Превью комнаты обновляется сразу; изменения вступят в игру после «Играть». Клик по спрайту откроет его роль в «Спрайтах».',
    texts:
      'Превью комнаты обновляется сразу; изменения вступят в игру после «Играть». Клик по спрайту откроет его роль в «Спрайтах».',
    json: 'Полный JSON черновика. Можно править вручную и нажать «Применить JSON». Клик по спрайту в превью откроет его роль в «Спрайтах».',
    roomsBrush: 'Кликните или протяните по комнате, чтобы закрасить клетки.',
    roomsPoint: 'Кликните по комнате, чтобы поставить точку (шаг 12 px).',
    roomsRat: 'Кликните по комнате, чтобы добавить крысу.',
    roomsPick: 'Кликните по спрайту в комнате, чтобы открыть его роль во вкладке «Спрайты».',
  },
  common: {
    jsonTitle: 'game.json',
  },
} as const;
