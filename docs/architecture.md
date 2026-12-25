# Архитектура

- **Версия:** 0.4 (2026-12-24)
- **Статус:** описывает фактическое состояние (M0 + хпбары + срез «Таверна и подвал»); планы расширения помечены явно.

## 1. Обзор

Knight Quest — статическое браузерное приложение без бэкенда. Сборка — Vite, рантайм — Phaser 3.90 (WebGL с автоматическим откатом на Canvas), физика — Arcade Physics без гравитации.

```
index.html
  └─ src/main.ts                         импорт стилей + createGame('game')
       └─ src/game/createGame.ts         Phaser.Types.Core.GameConfig → new Phaser.Game(...)
            └─ GameScene (ключ 'Game')   единственная сцена: экраны «таверна» и «подвал»
                 ├─ art/placeholders.ts        createPlaceholderTextures(scene)
                 ├─ entities/Knight.ts         игрок: движение, урон, хпбар
                 ├─ entities/Rat.ts            враг подвала: преследование, урон, хпбар
                 ├─ systems/combat.ts          чистые функции боя (без Phaser)
                 ├─ systems/health.ts          чистые функции здоровья (без Phaser)
                 ├─ systems/quest.ts           чистый автомат квеста (без Phaser)
                 ├─ ui/HealthBar.ts            мировой хпбар (Container)
                 ├─ ui/DialogueBox.ts          панель диалога
                 ├─ ui/strings.ts              все тексты интерфейса и диалогов
                 └─ constants.ts               раскладка, TAVERN/BASEMENT, KNIGHT/RAT, DEPTHS
```

### Принципы

1. **Чистая логика отдельно от движка.** Всё, что можно посчитать без Phaser (векторы, сектор удара, здоровье, стадии квеста), живёт в `src/game/systems/` и покрывается Vitest без браузера.
2. **Один источник настроек.** Числа баланса, размеры, координаты таверны и подвала — в `src/game/constants.ts`. Магические числа в сценах и сущностях не приветствуются.
3. **Текстуры по строковым ключам.** `TEXTURES` из `art/placeholders.ts`; замена плейсхолдеров на ассеты не меняет геймплейный код.
4. **Тексты — только из `ui/strings.ts`.** В коде сцены нет литералов, видимых игроку.
5. **Сцена — композитор.** `GameScene` строит локацию, создаёт сущности, HUD, диалог и связывает их обработчиками; сущности не знают о сцене больше необходимого.
6. **Минимум зависимостей.** В рантайме только `phaser`; всё остальное — dev-инструменты.

## 2. Структура каталогов

```
src/
  main.ts                     точка входа; в dev публикует window.__KNIGHT_QUEST__
  style.css                   полноэкранный контейнер, pixelated-канвас
  vite-env.d.ts               типы Vite
  game/
    constants.ts              VIEW, PIXEL_SCALE, TILE, ROOM, DEPTHS, INTERACT_RADIUS, KNIGHT, RAT,
                              RATS_TO_KILL, TAVERN, BASEMENT
    createGame.ts             конфиг Phaser (1280×720, FIT, pixelArt, arcade, scene: [GameScene])
    art/
      placeholders.ts         процедурные текстуры + TEXTURES
    entities/
      Knight.ts               игрок: движение, takeDamage, тень, хпбар, depth, хитбокс ступней
      Rat.ts                  враг подвала: преследование, takeHit, смерть, тень, хпбар
    scenes/
      GameScene.ts            таверна и подвал, квест, диалоги, бой, HUD, поражение, рестарт
    systems/
      combat.ts               normalize, directionTo, isInMeleeArc
      combat.test.ts          13 юнит-тестов
      health.ts               healthRatio, healthBarColor, HEALTH_COLORS
      health.test.ts          8 юнит-тестов
      quest.ts                createQuestState, keeperMarker, keeperDialogue, acceptQuest,
                              markRatsKilled, serveAle, canOpenBasementDoor
      quest.test.ts           13 юнит-тестов
    ui/
      DialogueBox.ts          панель диалога: имя говорящего, текст, «E / ЛКМ — далее»
      HealthBar.ts            мировой хпбар (Container): контур, трек, заполнение
      strings.ts              UI, KEEPER_DIALOGUES (русский)
public/
  favicon.svg
  assets/vendor/kenney-tiny-dungeon/   CC0-пак (см. docs/assets.md)
docs/                         проектная и агентская документация
```

## 3. Поток выполнения

### 3.1. Запуск

1. `main.ts` импортирует `style.css` и вызывает `createGame('game')`; в dev-режиме игра публикуется как `window.__KNIGHT_QUEST__`.
2. `createGame` создаёт `Phaser.Game` с `scene: [GameScene]`, размером 1280×720, `pixelArt: true`, `roundPixels: true`, `scale.mode = FIT`.
3. Phaser вызывает `GameScene.create()`.

### 3.2. `GameScene.create()`

1. `physics.resume()` — сцена переиспользуется после `scene.restart()`, физика могла быть на паузе.
2. Сброс состояния забега: `quest = createQuestState()`, `location = 'tavern'`, `ratsLeft = RATS_TO_KILL`, `doorOpened = false`, `isOver = false`, `transitioning = false`, пустые `rats`, `ratColliders`, `locationObjects`; `facing = (0, 1)`, `pointerActive = false`, `nextAttackAt = 0`, `nearby = null`, `dialogueEffect = 'none'`.
3. `createPlaceholderTextures(this)` — создаёт отсутствующие текстуры (повторный вызов безопасен).
4. `setupInput()` — клавиши `W A S D E R`.
5. `new Knight(this, TAVERN.spawn.x, TAVERN.spawn.y)` — рыцарь создаётся один раз и живёт весь забег (переходы между экранами его не пересоздают).
6. `counterZone` — статическая зона размера стойки (`physics.add.existing(zone, true)`), постоянный коллайдер «рыцарь–зона»; в таверне `body.enable = true`, в подвале `false`.
7. `createHud()`, `createPrompt()`, `new DialogueBox(this)` — постоянные элементы интерфейса.
8. Подписка на `pointermove` и `pointerdown` (InputPlugin сцены сам снимает слушатели при shutdown/restart).
9. `buildLocation('tavern', TAVERN.spawn)` и `cameras.main.fadeIn(180)`.

### 3.3. Кадр (`update`)

1. `JustDown(R)` → `scene.restart()` (работает в любой момент, в том числе в диалоге и после поражения).
2. Если `isOver` или `transitioning` — выход.
3. Если открыт диалог: скорость рыцаря обнуляется; `E` (`JustDown`) → `advanceDialogue()`; выход (движение, удар и взаимодействие отключены).
4. Если мышь уже двигали/кликали — `updateFacing(pointer.x, pointer.y)`: вектор от рыцаря к курсору, `flipX` по знаку `x`.
5. Горизонтальная и вертикальная оси из `WASD` → `knight.move()` (нормализация диагонали).
6. `rat.think(knight.x, knight.y, now)` — скорость к рыцарю и разворот по горизонтали, если крыса жива и не оглушена (в таверне список `rats` пуст).
7. `syncVisuals()` у рыцаря и живых крыс: `depth = y`, позиция тени и хпбара.
8. `nearby = findInteractable()`: близость к точке разговора (таверна, `keeper`), к двери (таверна, `door`) или к лестнице (подвал, `exit`) в радиусе `INTERACT_RADIUS = 80 px`. Если что-то доступно — `showPrompt(label)`, иначе `hidePrompt()`.
9. `JustDown(E)` при `nearby` → `interact(nearby)`.

### 3.4. Ввод

- **Клавиатура:** `KeyboardPlugin.addKey` для `W, A, S, D, E, R`; одноразовые нажатия читаются через `Phaser.Input.Keyboard.JustDown`.
- **Мышь:** `pointermove` выставляет `pointerActive`; `pointerdown` (ЛКМ): если открыт диалог — `advanceDialogue()`; если идёт переход — игнор; если `isOver` — `scene.restart()`; иначе прицел и `tryAttack()`.
- Координаты курсора (`pointer.x/y`) совпадают с мировыми, потому что камера неподвижна и не скроллится.

### 3.5. Локации и переходы

- `LocationId = 'tavern' | 'basement'`. `buildLocation(location, spawn)`:
  1. `clearLocation()` — уничтожает живых/умирающих крыс (`rats`), все коллайдеры крыс (`ratColliders`), убивает твины и уничтожает все объекты текущей локации (`locationObjects`: пол, стены, стойка, тавернщик, маркер, дверь, лестница, баннер); сбрасывает ссылки `markerText`, `doorSprite`.
  2. `buildRoom(isTavern)` — сетка 16×11: пол (`tavern-floor` / `floor`) с шахматным tint’ом, стены (`tavern-wall` / `wall`) с `origin (0.5, 1)` и `depth = нижняя граница клетки`; `physics.world.setBounds` = внутренняя область 14×9 клеток.
  3. Включает/выключает тело `counterZone` в зависимости от локации.
  4. `knight.body.reset(spawn.x, spawn.y)`, скорость 0, сброс tint и таймера неуязвимости, `syncVisuals()`.
  5. `buildTavern()` — стойка (`bar-counter`, `origin (0.5, 1)`, `depth = нижняя граница стойки`), тавернщик (`keeper`, `origin (0.5, 20/24)`, `depth = y`), маркер (`!`/`?`, `depth = toast`, покачивание твином), дверь (`door-closed` или `door-open` при `doorOpened`, `origin (0.5, 1)`, `depth = y + 4`, то есть поверх стены нижнего ряда), `refreshKeeperMarker()`.
  6. `buildBasement()` — лестница (`stairs-up`, `depth = y + 4`), затем `ratsLeft` крыс в точках `BASEMENT.ratSpawns` с коллайдерами «крыса–рыцарь» (колбэк → `handleContact`, иначе отдельный overlap не срабатывает после расталкивания тел) и коллайдерами «крыса–крыса».
  7. `refreshHud()`.
- `transitionTo(destination)`: `transitioning = true`, скрыть промпт, обнулить скорость, `camera.fadeOut(160)`; по событию `FADE_OUT_COMPLETE` — `buildLocation(destination, spawn)`, `camera.fadeIn(180)`, `transitioning = false`. Точка появления: подвал — `BASEMENT.spawnFromTavern` (616, 547), таверна — `TAVERN.spawnFromBasement` (та же точка у двери).
- Переход в подвал возможен только через дверь с ключом; обратно — через лестницу в любой момент.

### 3.6. Взаимодействия, диалог и квест

- Чистый автомат квеста — `systems/quest.ts`: `QuestState { stage, hasKey, hasAle }`, стадии `notStarted → accepted → ratsKilled → done`; `keeperMarker(quest)` → `'exclamation' | 'question' | 'none'`; `keeperDialogue(quest)` → `'offer' | 'waiting' | 'reward' | 'thanks'`; переходы `acceptQuest` (даёт ключ), `markRatsKilled`, `serveAle` (даёт эль) — идемпотентны и срабатывают только из ожидаемой стадии; `canOpenBasementDoor(quest) = quest.hasKey`.
- `interact('keeper')` → `startDialogue(keeperDialogue(quest))`: `DialogueBox.open(UI.speakerKeeper, KEEPER_DIALOGUES[id])`, запоминается эффект (`offer → acceptQuest`, `reward → serveAle`, иначе `none`).
- `advanceDialogue()`: `DialogueBox.advance()` показывает следующую реплику или закрывает окно (возвращает `true`). При закрытии применяется эффект: `acceptQuest` → ключ + toast «Получен ключ от подвала»; `serveAle` → эль + toast «Получена кружка эля»; затем `refreshKeeperMarker()` и `refreshHud()`.
- `interact('door')`: без ключа — `showToast('Дверь заперта', …)`; с ключом — `doorOpened = true`, текстура двери меняется на `door-open`, `transitionTo('basement')`.
- `interact('exit')` → `transitionTo('tavern')`.
- `handleRatDied`: `ratsLeft = max(0, ratsLeft - 1)`; при `ratsLeft === 0` — `markRatsKilled(quest)`, и если стадия изменилась, `showQuestComplete()` (баннер «Квест выполнен», fade-in, затухание через ~2,4 с, уничтожение); `refreshHud()`.

### 3.7. Бой

- `tryAttack()`: проверка кулдауна → `spawnSlashEffect()` → для каждой живой крысы `isInMeleeArc(...)` → `rat.takeHit(34, knight.x, knight.y, now)`.
- `takeHit`: уменьшение HP и обновление хпбара, оглушение 160 мс, отбрасывание 240 px/с, белая вспышка (`setTintFill`, снятие через 70 мс), при HP ≤ 0 — `die()`.
- `die()`: `alive = false`, `body.enable = false`, тень удаляется, хпбар плавно гаснет (120 мс) и уничтожается, вызывается `onDeath` → `handleRatDied`, твин «сплющивания» и `destroy()`.
- `handleContact(rat)` (колбэк коллайдера «крыса–рыцарь»): игнор при `isOver`, `transitioning`, мёртвой крысе или активных i-frames; `knight.takeDamage(15)`, `invulnerableUntil = now + 750`, красная вспышка на 140 мс, тряска камеры, `refreshHud()`; при HP ≤ 0 — `showDefeat()`. У рыцаря `body.pushable = false`, поэтому крысы упираются в него и кусают на месте, а не толкают по комнате.

### 3.8. Поражение и рестарт

`showDefeat()` ставит `isOver = true`, ставит физику на паузу, обнуляет скорости, скрывает промпт, рисует затемнение и тексты «Вы пали...» / «R или клик — сыграть ещё раз» на глубинах `overlay` и `overlay + 1`. Рестарт: `R` в `update` или клик в `handlePointerDown` → `scene.restart()`; `create()` заново сбрасывает состояние и собирает таверну.

## 4. Система координат и 3/4-рендеринг

Подробно — в `docs/decisions/0004-three-quarter-view-rendering.md`. Кратко:

- Мир = 1280×720 px. Комната: `ROOM.originX = 256`, `ROOM.originY = 96`, `TILE = 48`, 16×11 клеток.
- `cell(col, row) = (originX + col * TILE, originY + row * TILE)` (в `constants.ts`); центры клеток — дробные значения `N + 0.5`.
- Пол: `depth 0`. Стена: текстура 48×72, `origin (0.5, 1)` в точке `(cellX + 24, cellY + 48)`, `depth = cellY + 48` (у нижнего ряда — 624).
- Акторы: `originY ≈ 0.83–0.84` (точка у ног), `depth = y`, тень на `depth = y - 1`.
- Дверь таверны и лестница подвала: текстура 48×60, `origin (0.5, 1)` в точке `(616, 622)`, `depth = y + 4 = 626` — поверх стены нижнего ряда.
- Стойка: `origin (0.5, 1)` в `(784, 290)`, `depth = 290`; тавернщик (`depth = 238`) рисуется за стойкой; рыцарь ниже стойки (`y > 290`) — перед ней. Статическая зона стойки: центр `(784, 263)`, размер `240×54`.
- Границы арены: `x ∈ [originX + 48, originX + 15*48]`, `y ∈ [originY + 48, originY + 10*48]`, т.е. прямоугольник 672×432 px.
- **Полосы глубины (`DEPTHS`):** `hpBar 900` (хпбары), `hud 1000` (тексты HUD, промпт `E`), `toast 1100` (маркер над тавернщиком и всплывающие подсказки), `banner 1400` («Квест выполнен»), `dialogue 1500` (панель диалога), `overlay 2000` (затемнение поражения) и `overlay + 1` (тексты поражения).
- **Хпбары** — мировые объекты `HealthBar` (Container из `ui/HealthBar.ts`): позиция `(x, y − offsetY)` из констант сущности; заполнение — прямоугольник с `origin (0, 0.5)`, ширина которого равна `healthRatio(hp, max)`, цвет — `healthBarColor(ratio)` (чистые функции из `systems/health.ts`).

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

- Состояние забега живёт в полях сцены: `quest` (стадия, ключ, эль), `location`, `ratsLeft`, `doorOpened`, `rats`, `isOver`, `transitioning`, `nextAttackAt`, `knight.hp` / `invulnerableUntil`, таймеры и твины сцены. Глобального стора и сохранений нет.
- После `scene.restart()` Phaser переиспользует экземпляр сцены и вызывает `create()`; поэтому все поля сбрасываются в начале `create()`.
- Таймеры и твины сцены (`time.delayedCall`, `tweens.add`) автоматически очищаются при shutdown сцены; колбэки дополнительно проверяют `active`/`alive` у объектов.
- При смене локации (`clearLocation`) явно уничтожаются коллайдеры крыс и твины объектов локации, чтобы накопление сущностей не росло; `counterZone` и её коллайдер создаются один раз.

## 7. Тестирование

- **Юнит-тесты (Vitest, Node):** `src/game/systems/*.test.ts` — чистая математика, здоровье и квест; сейчас 34 теста в трёх файлах (`combat.test.ts` — 13, `health.test.ts` — 8, `quest.test.ts` — 13). Запуск: `npm.cmd run test`.
- **Статическая проверка:** `tsc --noEmit` (strict), ESLint, Prettier.
- **Ручная проверка в браузере:** dev-сервер + чек-лист из `docs/ai/skills/playtest/SKILL.md`.
- **Отладка и скриптовые проверки:** в dev-режиме `main.ts` публикует игру как `window.__KNIGHT_QUEST__` (в production отсутствует), сцена доступна как `scene.getScene('Game')`; методика и фактические прогоны — в `docs/testing.md` §5.
- **Сборка:** `vite build` → `dist/`; `base: './'` позволяет хостить из подкаталога. Phaser даёт чанк ~1.2 МБ (≈320 КБ gzip); лимит предупреждения в `vite.config.ts` поднят до 1600 КБ.

## 8. Модель локаций и будущее расширение (план)

Сейчас локации описаны константами `TAVERN` и `BASEMENT` и строятся методами сцены `buildTavern()` / `buildBasement()`. Этого достаточно для двух экранов; при росте числа локаций (подземелье из нескольких комнат, волны врагов, двери, запирающиеся до зачистки) предлагается вынести данные:

```
src/game/
  rooms/
    types.ts            RoomDef, DoorDef, EnemySpawnDef
    dungeon.ts          данные комнат
    RoomBuilder.ts      строит пол/стены/двери по RoomDef, возвращает коллайдеры и точки
  entities/
    Door.ts             зона перехода + визуал открытой/закрытой двери
  state/
    RunState.ts         hp, id текущей комнаты, предметы, стадия квеста, время забега
```

Правила будущих комнат: дверь заблокирована, пока в комнате есть живые враги; вход в открытую дверь меняет `currentRoomId` и перестраивает комнату; прогресс переносится в `RunState` и сбрасывается при рестарте; расположение и параметры комнат не хардкодятся в сцене. Текущая `GameScene` при этом остаётся рабочей до перехода на data-driven комнаты.

## 9. Соглашения об именовании

- Файлы классов — `PascalCase.ts` (`Knight.ts`, `Rat.ts`, `GameScene.ts`, `DialogueBox.ts`), модули функций — `camelCase.ts` (`combat.ts`, `health.ts`, `quest.ts`).
- Ключи текстур — `kebab-case` или простое слово (`floor`, `wall`, `tavern-floor`, `knight`, `rat`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`, `key-icon`, `mug-icon`, `slash`); при добавлении реальных ассетов — единый префикс (`tile-floor`, `sprite-knight`).
- Сцены — суффикс `Scene`; константы — `UPPER_SNAKE_CASE`; экспортируемые типы — `PascalCase`.
- Импорты только типов — `import type ...` (правило ESLint `consistent-type-imports`).
