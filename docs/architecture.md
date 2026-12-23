# Архитектура

- **Версия:** 0.3 (2026-12-23)
- **Статус:** описывает фактическое состояние M0 и целевую структуру M1 (явно помечена как план).

## 1. Обзор

Knight Quest — статическое браузерное приложение без бэкенда. Сборка — Vite, рантайм — Phaser 3.90 (WebGL с автоматическим откатом на Canvas), физика — Arcade Physics без гравитации.

```
index.html
  └─ src/main.ts                  импорт стилей + createGame('game')
       └─ src/game/createGame.ts  Phaser.Types.Core.GameConfig → new Phaser.Game(...)
            └─ ArenaScene         единственная сцена (пока)
                 ├─ art/placeholders.ts   createPlaceholderTextures(scene)
                 ├─ entities/Knight.ts    игрок
                 ├─ entities/Slime.ts     враг
                 ├─ systems/combat.ts     чистые функции (без Phaser)
                 └─ ui/strings.ts         все тексты интерфейса
```

### Принципы

1. **Чистая логика отдельно от движка.** Всё, что можно посчитать без Phaser (векторы, сектор удара), живёт в `src/game/systems/` и покрывается Vitest без браузера.
2. **Один источник настроек.** Числа баланса, размеры и раскладка — в `src/game/constants.ts`. Магические числа в сценах и сущностях не приветствуются.
3. **Текстуры по строковым ключам.** `TEXTURES` из `art/placeholders.ts`; замена плейсхолдеров на ассеты не меняет геймплейный код.
4. **Тексты — только из `ui/strings.ts`.** В коде сцены нет литералов, видимых игроку.
5. **Сцена — композитор.** `ArenaScene` создаёт комнату, сущностей, HUD и связывает их коллайдерами и обработчиками; сущности не знают о сцене больше необходимого.
6. **Минимум зависимостей.** В рантайме только `phaser`; всё остальное — dev-инструменты.

## 2. Структура каталогов (M0)

```
src/
  main.ts                     точка входа
  style.css                   полноэкранный контейнер, pixelated-канвас
  vite-env.d.ts               типы Vite
  game/
    constants.ts              VIEW, PIXEL_SCALE, TILE, ROOM, COLORS, DEPTHS, KNIGHT, SLIME, точки спавна
    createGame.ts             конфиг Phaser (1280×720, FIT, pixelArt, arcade, сцены)
    art/
      placeholders.ts         процедурные текстуры + TEXTURES
    entities/
      Knight.ts               игрок: движение, takeDamage, тень, хпбар, depth, хитбокс ступней
      Slime.ts                враг: преследование, получение урона, смерть, тень, хпбар
    scenes/
      ArenaScene.ts           стартовая арена: комната, ввод, бой, HUD, финал, рестарт
    systems/
      combat.ts               normalize, directionTo, isInMeleeArc
      combat.test.ts          13 юнит-тестов
      health.ts               healthRatio, healthBarColor, HEALTH_COLORS
      health.test.ts          8 юнит-тестов
    ui/
      HealthBar.ts            мировой хпбар (Container): контур, трек, заполнение
      strings.ts              UI (русский)
public/
  favicon.svg
  assets/vendor/kenney-tiny-dungeon/   CC0-пак (см. docs/assets.md)
docs/                         проектная и агентская документация
```

## 3. Поток выполнения

### 3.1. Запуск

1. `main.ts` импортирует `style.css` и вызывает `createGame('game')`.
2. `createGame` создаёт `Phaser.Game` с `scene: [ArenaScene]`, размером 1280×720, `pixelArt: true`, `roundPixels: true`, `scale.mode = FIT`.
3. Phaser вызывает `ArenaScene.create()`.

### 3.2. `ArenaScene.create()`

1. `physics.resume()` — сцена переиспользуется после `scene.restart()`, физика могла быть на паузе.
2. Сброс состояния забега: `slimes = []`, `facing = (0, 1)`, `pointerActive = false`, `nextAttackAt = 0`, `isOver = false`.
3. `createPlaceholderTextures(this)` — создаёт отсутствующие текстуры (повторный вызов безопасен).
4. `buildRoom()` — пол (depth 0) и стены (depth = нижняя граница клетки); `physics.world.setBounds(...)` = внутренняя область комнаты 14×9 клеток.
5. `setupInput()` — клавиши `W A S D R` через `KeyboardPlugin.addKey`.
6. `spawnActors()` — рыцарь в точке `STARTER_KNIGHT_SPAWN`, слизни в `STARTER_SLIME_SPAWNS`; коллайдеры «слизень–рыцарь», overlap «рыцарь–слизень» → `handleContact`, коллайдеры «слизень–слизень».
7. `createHud()` — тексты HP, счётчика врагов, подсказки.
8. Подписка на `pointermove` и `pointerdown` (InputPlugin сцены сам снимает слушатели при shutdown/restart).

### 3.3. Кадр (`update`)

1. `JustDown(R)` → `scene.restart()` (работает и после окончания боя).
2. Если бой окончен — выход.
3. Если мышь уже двигали/кликали — `updateFacing(pointer.x, pointer.y)`: вектор от рыцаря к курсору, `flipX` по знаку `x`.
4. Горизонтальная и вертикальная оси из `WASD` → `knight.move()` (нормализация диагонали).
5. `slime.think(knight.x, knight.y, now)` — скорость к рыцарю, если слизень жив и не оглушён.
6. `syncVisuals()` у рыцаря и живых слизней: `depth = y`, позиция тени и хпбара `(x, y − hpBarOffsetY)`.

### 3.4. Ввод и удар

- `pointerdown` (ЛКМ): `updateFacing` → `tryAttack()`.
- `tryAttack()`: проверка кулдауна → `spawnSlashEffect()` → для каждого живого слизня `isInMeleeArc(...)` → `slime.takeHit(34, knight.x, knight.y, now)`.
- `takeHit`: уменьшение HP и обновление хпбара (`hpBar.setValue`), оглушение 160 мс, отбрасывание 240 px/с, белая вспышка (`setTintFill`, снятие через 70 мс), при HP ≤ 0 — `die()`.
- `die()`: `alive = false`, `body.enable = false`, тень удаляется, хпбар плавно гаснет (120 мс) и уничтожается, вызывается `onDeath` (сцена уменьшает счётчик), твин «сплющивания» и `destroy()`.
- Контактный урон (`handleContact`): `knight.takeDamage(15)` уменьшает HP и обновляет хпбар рыцаря; проверка i-frames и `endGame(false)` остаются в сцене.
- Если в комнате не осталось живых врагов — `endGame(true)`; если HP рыцаря 0 — `endGame(false)`.

### 3.5. Конец боя и рестарт

`endGame(victory)` ставит `isOver = true`, ставит физику на паузу, обнуляет скорости, рисует затемнение и тексты (depth 2000–2001). Рестарт: `R` в `update` или клик в `handlePointerDown` → `this.scene.restart()`. Phaser заново вызывает `create()`, где состояние сбрасывается вручную.

## 4. Система координат и 3/4-рендеринг

Подробно — в `docs/decisions/0004-three-quarter-view-rendering.md`. Кратко:

- Мир = 1280×720 px. Комната: `ROOM.originX = 256`, `ROOM.originY = 96`, `TILE = 48`, 16×11 клеток.
- `cellCenter(col, row) = (originX + col * TILE, originY + row * TILE)`; центры клеток — дробные значения `N + 0.5`.
- Пол: `depth 0`. Стена: текстура 48×72, `origin (0.5, 1)` в точке `(cellX + 24, cellY + 48)`, `depth = cellY + 48`.
- Акторы: `originY ≈ 0.83–0.84` (точка у ног), `depth = y`, тень на `depth = y - 1`.
- Границы арены: `x ∈ [originX + 48, originX + 15*48]`, `y ∈ [originY + 48, originY + 10*48]`, т.е. прямоугольник 672×432 px.
- **Хпбары** — мировые объекты `HealthBar` (Container из `ui/HealthBar.ts`) на полосе глубины `DEPTHS.hpBar = 900`: выше стен и персонажей, ниже HUD (`DEPTHS.hud = 1000`) и оверлеев финала (`DEPTHS.overlay = 2000`). Позиция — `(x, y − offsetY)` из констант сущности; заполнение — прямоугольник с `origin (0, 0.5)`, ширина которого равна `healthRatio(hp, max)`, цвет — `healthBarColor(ratio)` (чистые функции из `systems/health.ts`).

## 5. Боевая математика

`isInMeleeArc(origin, facing, target, range, halfAngleRad)`:

1. `d = target − origin`; если `|d|² > range²` → промах.
2. Если `|d|² = 0` → попадание.
3. `f = normalize(facing)`; нулевой вектор → промах.
4. Попадание, если `(d · f) / |d| ≥ cos(halfAngle) − 1e-9`.

Визуальная дуга `slash` (144×144 px) нарисована с центром дуги в точке `(4, 24)` логических пикселей, то есть на 20 логических px (60 px) левее центра текстуры. Поэтому спрайт ставится в точку:

```
angle = atan2(facing.y, facing.x)
sprite.x = knight.x + cos(angle) * 60
sprite.y = knight.y − 12 + sin(angle) * 60
sprite.rotation = angle
```

и центр дуги совпадает с «грудью» рыцаря `(knight.x, knight.y − 12)`; радиус дуги 28 логических px = 84 px, что согласовано с дальностью удара 92 px.

## 6. Состояние и рестарт

- Состояние забега живёт в полях сцены (`knight.hp`, `slimes`, `remaining`, `isOver`, таймеры атак/неуязвимости). Глобального стора и сохранений нет.
- После `scene.restart()` Phaser переиспользует экземпляр сцены и вызывает `create()`; поэтому все поля сбрасываются в начале `create()`.
- Таймеры и твины сцены (`time.delayedCall`, `tweens.add`) автоматически очищаются при shutdown сцены; колбэки дополнительно проверяют `active`/`alive` у объектов.

## 7. Тестирование

- **Юнит-тесты (Vitest, Node):** `src/game/systems/*.test.ts` — чистая математика и здоровье; сейчас 21 тест в двух файлах (`combat.test.ts` — 13, `health.test.ts` — 8). Запуск: `npm.cmd run test`.
- **Статическая проверка:** `tsc --noEmit` (strict), ESLint, Prettier.
- **Ручная проверка в браузере:** dev-сервер + чек-лист из `docs/ai/skills/playtest/SKILL.md`.
- **Отладка и скриптовые проверки:** в dev-режиме `main.ts` публикует игру как `window.__KNIGHT_QUEST__` (в production отсутствует); примеры и фактические результаты прогона M0 — в `docs/testing.md` §5.
- **Сборка:** `vite build` → `dist/`; `base: './'` позволяет хостить из подкаталога. Phaser даёт чанк ~1.2 МБ (≈320 КБ gzip); лимит предупреждения в `vite.config.ts` поднят до 1600 КБ.

## 8. Целевая архитектура M1 (план, ещё не реализовано)

Цель M1 — несколько комнат с переходами (см. `docs/roadmap.md`, `docs/game-design.md` §8). Предлагаемая структура; детали могут уточняться по ходу реализации.

```
src/game/
  rooms/
    types.ts            RoomDef, DoorDef, EnemySpawnDef, связка id дверей
    dungeon.ts          данные 4 комнат среза (старт, бой A, бой B, финал)
    RoomBuilder.ts      строит пол/стены/двери по RoomDef, возвращает коллайдеры и точки
  entities/
    Door.ts             зона перехода + визуал открытой/закрытой двери
  state/
    RunState.ts         hp, id текущей комнаты, число убийств, время забега
  scenes/
    BootScene.ts        генерация плейсхолдеров/загрузка настроек → PreloadScene
    PreloadScene.ts     загрузка реальных ассетов (CC0) с прогресс-баром
    DungeonScene.ts     заменяет ArenaScene: загружает комнату, спавнит акторов, двери, бой
```

Черновой контракт данных комнаты:

```ts
export interface DoorDef {
  /** Cell on the border wall where the doorway is (col, row). */
  col: number;
  row: number;
  /** Direction the player walks to pass through: 'north' | 'south' | 'east' | 'west'. */
  side: 'north' | 'south' | 'east' | 'west';
  /** Target room id, or null when the door leads outside the slice (kept locked). */
  to: string | null;
  /** Door in the target room the player appears next to. */
  targetDoor?: number;
}

export interface RoomDef {
  id: string;
  kind: 'start' | 'combat' | 'final';
  enemies: Array<{ col: number; row: number; type: 'slime' }>;
  doors: DoorDef[];
  /** Optional blocked interior cells for future wall layouts. */
  walls?: Array<{ col: number; row: number }>;
}
```

Правила M1:

1. Дверь заблокирована, пока в комнате есть живые враги; после зачистки становится активной.
2. Вход в активную дверь меняет `currentRoomId`, перестраивает комнату и помещает рыцаря у соответствующей двери.
3. HP и счётчики переносятся между комнатами в `RunState`; при рестарте `RunState` создаётся заново.
4. Стены/двери, добавленные внутрь комнаты, получают статические тела; внешние границы по-прежнему задаёт `physics.world.setBounds`.
5. `ArenaScene` удаляется после того, как `DungeonScene` покроет её поведение; до этого момента она остаётся рабочей.

## 9. Соглашения об именовании

- Файлы классов — `PascalCase.ts` (`Knight.ts`, `ArenaScene.ts`), модули функций — `camelCase.ts` (`combat.ts`).
- Ключи текстур — `kebab-case` или простое слово (`floor`, `wall`, `knight`, `slime`, `slash`); при добавлении реальных ассетов — единый префикс (`tile-floor`, `sprite-knight`).
- Сцены — суффикс `Scene`; константы — `UPPER_SNAKE_CASE`; экспортируемые типы — `PascalCase`.
- Импорты только типов — `import type ...` (правило ESLint `consistent-type-imports`).
