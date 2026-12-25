# Архитектура

- **Версия:** 0.6 (2026-12-25)
- **Статус:** описывает фактическое состояние (M0 + хпбары + срез «Таверна и подвал» + выбор героя + M2: CC0-графика и звук); планы расширения помечены явно.

## 1. Обзор

Knight Quest — статическое браузерное приложение без бэкенда. Сборка — Vite, рантайм — Phaser 3.90 (WebGL с автоматическим откатом на Canvas), физика — Arcade Physics без гравитации.

```
index.html
  └─ src/main.ts                         импорт стилей + createGame('game')
       └─ src/game/createGame.ts         Phaser.Types.Core.GameConfig → new Phaser.Game(...)
            ├─ PreloadScene (ключ 'Preload') 15 CC0 PNG + 4 OGG → Select
            │    └─ art/textures.ts, sfx.ts, public/assets/art, public/assets/sfx
            ├─ SelectScene (ключ 'Select')  выбор одного из 4 героев (без физики)
            │    └─ art/textures.ts, systems/characters.ts, ui/strings.ts
            └─ GameScene (ключ 'Game')      экраны «таверна» и «подвал» для выбранного героя
                 ├─ art/textures.ts           TEXTURES (ключи; эффекты создаёт Preload)
                 ├─ entities/Knight.ts         игрок: герой, движение, урон, хпбар
                 ├─ entities/Rat.ts            враг подвала: преследование, урон, хпбар
                 ├─ systems/combat.ts          чистые функции боя (без Phaser)
                 ├─ systems/characters.ts      характеристики героев по id (без Phaser)
                 ├─ systems/health.ts          чистые функции здоровья (без Phaser)
                 ├─ systems/quest.ts           чистый автомат квеста (без Phaser)
                 ├─ ui/HealthBar.ts            мировой хпбар (Container)
                 ├─ ui/DialogueBox.ts          панель диалога
                 ├─ ui/strings.ts              все тексты интерфейса и диалогов
                 ├─ sfx.ts                     SFX/SFX_VOLUME/playSfx (4 звука)
                 └─ constants.ts               раскладка, TAVERN/BASEMENT, KNIGHT/RAT, CHARACTERS, FIREBALL, SELECT_SCREEN, DEPTHS
```

### Принципы

1. **Чистая логика отдельно от движка.** Всё, что можно посчитать без Phaser (векторы, сектор удара, здоровье, стадии квеста), живёт в `src/game/systems/` и покрывается Vitest без браузера.
2. **Один источник настроек.** Числа баланса, размеры, координаты таверны и подвала — в `src/game/constants.ts`. Магические числа в сценах и сущностях не приветствуются.
3. **Текстуры по строковым ключам.** `TEXTURES` из `art/textures.ts`; 15 CC0-текстур грузятся файлами `public/assets/art/<key>.png` в `PreloadScene`, 4 собственных эффекта создаются кодом. Замена графики не меняет геймплейный код.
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
    constants.ts              VIEW, PIXEL_SCALE, TILE, ROOM, DEPTHS, INTERACT_RADIUS, KNIGHT, CHARACTERS,
                              CHARACTER_IDS, FIREBALL, SELECT_SCREEN, RAT, RATS_TO_KILL, TAVERN, BASEMENT
    createGame.ts             конфиг Phaser (1280×720, FIT, pixelArt, arcade, scene: [PreloadScene, SelectScene, GameScene])
    art/
      textures.ts             TEXTURES, CC0_TEXTURES, ART_BASE, createEffectTextures (тень, дуга, иконки)
    sfx.ts                    SFX, SFX_BASE, SFX_VOLUME, playSfx
    entities/
      Knight.ts               игрок: герой (характеристики, спрайт), движение, takeDamage, тень, хпбар, depth
      Rat.ts                  враг подвала: преследование, takeHit, смерть, тень, хпбар
    scenes/
      PreloadScene.ts         грузит 15 PNG (assets/art/) и 4 OGG (assets/sfx/), создаёт эффекты → scene.start('Select')
      SelectScene.ts          выбор героя: 4 карточки, hover, клик/клавиши 1–4 → scene.start('Game', { character })
      GameScene.ts            таверна и подвал, квест, диалоги, бой (сектор/огненный шар), HUD, поражение, рестарт
    systems/
      characters.ts           CHARACTER_STATS, characterStats, isCharacterId
      characters.test.ts      7 юнит-тестов
      combat.ts               normalize, directionTo, isInMeleeArc, nearestWithin
      combat.test.ts          17 юнит-тестов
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
  assets/art/                 15 производных CC0 PNG (ключи = имена файлов), см. docs/assets.md
  assets/sfx/                 4 OGG (jsfxr), ключи = имена файлов
  assets/vendor/kenney-tiny-dungeon/   CC0-пак (см. docs/assets.md)
tools/
  art/derive.mjs              нарезка public/assets/art из Kenney (ImageMagick)
  sfx/generate.mjs            синтез public/assets/sfx из tools/sfx/*.sfxr.json (jsfxr + FFmpeg)
docs/                         проектная и агентская документация
```

## 3. Поток выполнения

### 3.1. Запуск

1. `main.ts` импортирует `style.css` и вызывает `createGame('game')`; в dev-режиме игра публикуется как `window.__KNIGHT_QUEST__`.
2. `createGame` создаёт `Phaser.Game` с `scene: [PreloadScene, SelectScene, GameScene]`, размером 1280×720, `pixelArt: true`, `roundPixels: true`, `scale.mode = FIT`.
3. Phaser запускает первую сцену — `PreloadScene`: `preload()` грузит 15 изображений `assets/art/<key>.png` (`CC0_TEXTURES`) и 4 звука `assets/sfx/<key>.ogg` (`SFX`), `create()` создаёт собственные текстуры (`createEffectTextures`) и вызывает `scene.start('Select')`. Базовые пути относительные (`ART_BASE`, `SFX_BASE`), поэтому сборка работает из подкаталога.

### 3.2. `SelectScene.create()`

1. Сбрасывает `chosen = false`, курсор — `default`, фон — `COLORS.background`. Текстуры уже готовы после `PreloadScene`.
2. Рисует заголовок, подзаголовок, 4 карточки по `CHARACTER_IDS` (раскладка — `SELECT_SCREEN`) и подсказку. Карточка: прямоугольник-панель с `setInteractive({ useHandCursor: true })`, превью `TEXTURES[id]` с `origin (0.5, KNIGHT.originY)`, `previewScale: 3` (162×216) и `previewOffsetY: -80`, номер-клавиша, имя и описание из `UI.characters[id]`, строки характеристик из `characterStats(id)` (HP, урон с множителем, скорость атаки, тип атаки).
3. `pointerover` / `pointerout` меняют рамку и заливку панели (золотая рамка `#f0c04a` при наведении); `pointerdown` → `choose(id)`.
4. Клавиши `ONE`–`FOUR` (`keyboard.addKey(...).once('down')`) → `choose(id)` с тем же id по индексу.
5. `choose(id)`: при `chosen` выход (защита от двойного старта); `chosen = true`; `scene.start('Game', { character: id })`.

### 3.3. `GameScene.init()` и `create()`

- `init(data)`: `character = isCharacterId(data?.character) ? data.character : 'knight'` (`isCharacterId` — из `systems/characters.ts`). Сцена переиспользуется при `restart`, поэтому `init` вызывается перед каждым `create()`.
- `create()`:
  1. `physics.resume()` — физика могла быть на паузе после поражения.
  2. Сброс состояния забега: `quest = createQuestState()`, `location = 'tavern'`, `ratsLeft = RATS_TO_KILL`, `doorOpened = false`, `isOver = false`, `transitioning = false`, пустые `rats`, `ratColliders`, `fireballs`, `locationObjects`; `markerText = null`, `doorSprite = null`, `dialogueEffect = 'none'`, `nearby = null`, `facing = (0, 1)`, `pointerActive = false`, `nextAttackAt = 0`.
  3. Текстуры уже загружены `PreloadScene` (повторно не создаются).
  4. `setupInput()` — клавиши `W A S D E R Esc`.
  5. `new Knight(this, TAVERN.spawn.x, TAVERN.spawn.y, this.character)` — герой создаётся один раз и живёт весь забег (переходы между экранами его не пересоздают); текстура — `TEXTURES[character]`, `stats = characterStats(character)`, `hp = stats.maxHp`.
  6. `counterZone` — статическая зона размера стойки (`physics.add.existing(zone, true)`), постоянный коллайдер «герой–зона»; в таверне `body.enable = true`, в подвале `false`.
  7. `createHud()`, `createPrompt()`, `new DialogueBox(this)` — постоянные элементы интерфейса.
  8. Подписка на `pointermove` и `pointerdown` (InputPlugin сцены сам снимает слушатели при shutdown/restart).
  9. `buildLocation('tavern', TAVERN.spawn)` и `cameras.main.fadeIn(180)`.

### 3.4. Кадр (`update(time, delta)`)

1. `JustDown(Esc)` → `scene.start('Select')` (работает в любой момент, в том числе в диалоге и после поражения).
2. `JustDown(R)` → `scene.restart({ character: this.knight.character })` (тот же герой; работает в любой момент, в том числе в диалоге и после поражения).
3. Если `isOver` или `transitioning` — выход.
4. Если открыт диалог: скорость героя обнуляется; `E` (`JustDown`) → `advanceDialogue()`; выход (движение, атака и взаимодействие отключены; огненные шары в полёте замирают).
5. Если мышь уже двигали/кликали — `updateFacing(pointer.x, pointer.y)`: вектор от героя к курсору, `flipX` по знаку `x`.
6. Горизонтальная и вертикальная оси из `WASD` → `knight.move()` (нормализация диагонали).
7. `rat.think(knight.x, knight.y, now)` — скорость к герою и разворот по горизонтали, если крыса жива и не оглушена (в таверне список `rats` пуст).
8. `updateFireballs(now, delta)` — движение огненных шаров и проверка попаданий/границ/времени жизни.
9. `syncVisuals()` у героя и живых крыс: `depth = y`, позиция тени и хпбара.
10. `nearby = findInteractable()`: близость к точке разговора (таверна, `keeper`), к двери (таверна, `door`) или к лестнице (подвал, `exit`) в радиусе `INTERACT_RADIUS = 80 px`. Если что-то доступно — `showPrompt(label)`, иначе `hidePrompt()`.
11. `JustDown(E)` при `nearby` → `interact(nearby)`.

### 3.5. Ввод

- **Клавиатура:** `KeyboardPlugin.addKey` для `W, A, S, D, E, R, Esc`; одноразовые нажатия читаются через `Phaser.Input.Keyboard.JustDown`.
- **Мышь:** `pointermove` выставляет `pointerActive`; `pointerdown` (ЛКМ): если открыт диалог — `advanceDialogue()`; если идёт переход — игнор; если `isOver` — `scene.restart({ character: knight.character })`; иначе прицел и `tryAttack()`.
- Координаты курсора (`pointer.x/y`) совпадают с мировыми, потому что камера неподвижна и не скроллится.

### 3.6. Локации и переходы

- `LocationId = 'tavern' | 'basement'`. `buildLocation(location, spawn)`:
  1. `clearLocation()` — `clearFireballs()`, уничтожает живых/умирающих крыс (`rats`), все коллайдеры крыс (`ratColliders`), убивает твины и уничтожает все объекты текущей локации (`locationObjects`: пол, стены, стойка, тавернщик, маркер, дверь, лестница, баннер); сбрасывает ссылки `markerText`, `doorSprite`.
  2. `buildRoom(isTavern)` — сетка 16×11: пол (`tavern-floor` / `floor`) с шахматным tint’ом, стены (`tavern-wall` / `wall`) с `origin (0.5, 1)` и `depth = нижняя граница клетки`; `physics.world.setBounds` = внутренняя область 14×9 клеток.
  3. Включает/выключает тело `counterZone` в зависимости от локации.
  4. `knight.body.reset(spawn.x, spawn.y)`, скорость 0, сброс tint и таймера неуязвимости, `syncVisuals()`.
  5. `buildTavern()` — стойка (`bar-counter` 240×48, `origin (0.5, 1)` в (784, 290), `depth = 290`), тавернщик (`keeper`, `origin (0.5, 20/24)`, `depth = y`), маркер (`!`/`?`, `y − 60`, `depth = toast`, покачивание твином), дверь (`door-closed` или `door-open` при `doorOpened`, 48×48, `origin (0.5, 1)` в (616, 622), `depth = y + 4`, то есть поверх стены нижнего ряда), `refreshKeeperMarker()`.
  6. `buildBasement()` — лестница (`stairs-up` 48×48 в (616, 622), `depth = y + 4`), затем `ratsLeft` крыс в точках `BASEMENT.ratSpawns` с коллайдерами «крыса–герой» (колбэк → `handleContact`, иначе отдельный overlap не срабатывает после расталкивания тел) и коллайдерами «крыса–крыса».
  7. `refreshHud()`.
- `transitionTo(destination)`: `transitioning = true`, скрыть промпт, обнулить скорость, `camera.fadeOut(160)`; по событию `FADE_OUT_COMPLETE` — `buildLocation(destination, spawn)`, `camera.fadeIn(180)`, `transitioning = false`. Точка появления: подвал — `BASEMENT.spawnFromTavern` (616, 547), таверна — `TAVERN.spawnFromBasement` (та же точка у двери).
- Переход в подвал возможен только через дверь с ключом; обратно — через лестницу в любой момент.

### 3.7. Взаимодействия, диалог и квест

- Чистый автомат квеста — `systems/quest.ts`: `QuestState { stage, hasKey, hasAle }`, стадии `notStarted → accepted → ratsKilled → done`; `keeperMarker(quest)` → `'exclamation' | 'question' | 'none'`; `keeperDialogue(quest)` → `'offer' | 'waiting' | 'reward' | 'thanks'`; переходы `acceptQuest` (даёт ключ), `markRatsKilled`, `serveAle` (даёт эль) — идемпотентны и срабатывают только из ожидаемой стадии; `canOpenBasementDoor(quest) = quest.hasKey`.
- `interact('keeper')` → `startDialogue(keeperDialogue(quest))`: `DialogueBox.open(UI.speakerKeeper, KEEPER_DIALOGUES[id])`, запоминается эффект (`offer → acceptQuest`, `reward → serveAle`, иначе `none`).
- `advanceDialogue()`: `DialogueBox.advance()` показывает следующую реплику или закрывает окно (возвращает `true`). При закрытии применяется эффект: `acceptQuest` → ключ + toast «Получен ключ от подвала»; `serveAle` → эль + toast «Получена кружка эля»; затем `refreshKeeperMarker()` и `refreshHud()`.
- `interact('door')`: без ключа — `showToast('Дверь заперта', …)`; с ключом — `doorOpened = true`, текстура двери меняется на `door-open`, `transitionTo('basement')`.
- `interact('exit')` → `transitionTo('tavern')`.
- `handleRatDied`: `playSfx(this, SFX.ratDeath)`; `ratsLeft = max(0, ratsLeft - 1)`; при `ratsLeft === 0` — `markRatsKilled(quest)`, и если стадия изменилась, `showQuestComplete()` (баннер «Квест выполнен», fade-in, затухание через ~2,4 с, уничтожение); `refreshHud()`.

### 3.8. Бой

- `tryAttack()`: проверка `isOver` и кулдауна `knight.stats.cooldownMs` → `nextAttackAt = now + cooldownMs`, `playSfx(this, SFX.slash)` (для всех типов атаки, включая каст мага).
  - `attackKind === 'melee'` (рыцарь, двуручник, плут): `spawnSlashEffect()` → для каждой живой крысы `isInMeleeArc(...)` → `rat.takeHit(stats.damage, …)`; при попадании хотя бы по одной — `playSfx(this, SFX.hit)` один раз на взмах и тряска камеры.
  - `attackKind === 'fireball'` (маг): `spawnFireball(stats.damage)` — спрайт `fireball` (30×33) в точке `knight + facing * FIREBALL.spawnOffset` по x и `knight.y − FIREBALL.chestOffset + facing.y * spawnOffset` по y, скорость `facing * FIREBALL.speed`, `expiresAt = now + FIREBALL.lifetimeMs`, объект `{ sprite, x, y, vx, vy, damage, expiresAt }` добавляется в `fireballs`.
- `updateFireballs(now, deltaMs)`: `dt = min(deltaMs, 50) / 1000`; для каждого шара — сдвиг `(x, y)`, поиск ближайшей живой крысы в радиусе `FIREBALL.hitRadius` через `nearestWithin` → `target.takeHit(damage, shot.x, shot.y, now)`, `playSfx(this, SFX.hit)`, тряска, спрайт уничтожается; иначе при `now >= expiresAt` или выходе за `physics.world.bounds` — спрайт уничтожается; оставшиеся шары двигают спрайт (`setDepth(y)`) и остаются в `fireballs`. `clearFireballs()` уничтожает спрайты и очищает массив (вызывается в `clearLocation` и `showDefeat`).
- `takeHit`: уменьшение HP и обновление хпбара, оглушение 160 мс, отбрасывание 240 px/с, белая вспышка (`setTintFill`, снятие через 70 мс), при HP ≤ 0 — `die()`.
- `die()`: `alive = false`, `body.enable = false`, тень удаляется, хпбар плавно гаснет (120 мс) и уничтожается, вызывается `onDeath` → `handleRatDied`, твин «сплющивания» и `destroy()`.
- `handleContact(rat)` (колбэк коллайдера «крыса–герой»): игнор при `isOver`, `transitioning`, мёртвой крысе или активных i-frames; `knight.takeDamage(RAT.contactDamage)`, `invulnerableUntil = now + KNIGHT.invulnerableMs`, `playSfx(this, SFX.playerHurt)`, красная вспышка на 140 мс, тряска камеры, `refreshHud()`; при HP ≤ 0 — `showDefeat()`. У героя `body.pushable = false`, поэтому крысы упираются в него и кусают на месте, а не толкают по комнате.

### 3.9. Поражение и рестарт

`showDefeat()` ставит `isOver = true`, очищает огненные шары (`clearFireballs()`), ставит физику на паузу, обнуляет скорости, скрывает промпт, рисует затемнение и тексты «Вы пали...» / «R или клик — сыграть ещё раз» / «Esc — выбрать другого героя» на глубинах `overlay` и `overlay + 1`. Рестарт: `R` в `update` или клик в `handlePointerDown` → `scene.restart({ character })` (тот же герой); `Esc` → `scene.start('Select')` (сцена выбирает героя заново); `create()` заново сбрасывает состояние и собирает таверну.

## 4. Система координат и 3/4-рендеринг

Подробно — в `docs/decisions/0004-three-quarter-view-rendering.md`. Кратко:

- Мир = 1280×720 px. Комната: `ROOM.originX = 256`, `ROOM.originY = 96`, `TILE = 48`, 16×11 клеток.
- `cell(col, row) = (originX + col * TILE, originY + row * TILE)` (в `constants.ts`); центры клеток — дробные значения `N + 0.5`.
- Пол: `depth 0`. Стена: текстура 48×72, `origin (0.5, 1)` в точке `(cellX + 24, cellY + 48)`, `depth = cellY + 48` (у нижнего ряда — 624).
- Акторы: у героя и тавернщика `originY = 20/24 ≈ 0.833`, у крысы — `0.8` (точка у ног), `depth = y`, тень на `depth = y - 1`. Хпбары: герой — `y − 48`, крыса — `y − 46`.
- Дверь таверны и лестница подвала: текстура 48×48, `origin (0.5, 1)` в точке `(616, 622)`, `depth = y + 4 = 626` — поверх стены нижнего ряда.
- Стойка: `bar-counter` 240×48, `origin (0.5, 1)` в `(784, 290)`, `depth = 290`; тавернщик (`depth = 238`) рисуется за стойкой; рыцарь ниже стойки (`y > 290`) — перед ней. Статическая зона стойки: центр `(784, 266)`, размер `240×48`.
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

`nearestWithin(origin, candidates, radius)` (огненный шар): возвращает ближайшего кандидата в радиусе `radius` (включительно) или `null`; при равных расстояниях побеждает первый в списке; кандидаты без `x/y` не рассматриваются. Используется для выбора цели шара среди живых крыс.

## 6. Состояние и рестарт

- Состояние забега живёт в полях сцены: `character`, `quest` (стадия, ключ, эль), `location`, `ratsLeft`, `doorOpened`, `rats`, `fireballs`, `isOver`, `transitioning`, `nextAttackAt`, `knight.hp` / `invulnerableUntil`, таймеры и твины сцены. Глобального стора и сохранений нет; `SelectScene` хранит только флаг `chosen` и передаёт `character` при старте `GameScene`.
- После `scene.restart(...)` Phaser переиспользует экземпляр сцены, вызывает `init(data)` и `create()`; поэтому все поля сбрасываются в начале `create()`, а герой берётся из `this.character`.
- Таймеры и твины сцены (`time.delayedCall`, `tweens.add`) автоматически очищаются при shutdown сцены; колбэки дополнительно проверяют `active`/`alive` у объектов.
- При смене локации (`clearLocation`) явно уничтожаются коллайдеры крыс и твины объектов локации, чтобы накопление сущностей не росло; `counterZone` и её коллайдер создаются один раз.

## 7. Тестирование

- **Юнит-тесты (Vitest, Node):** `src/game/systems/*.test.ts` — чистая математика, характеристики героев, здоровье и квест; сейчас 45 тестов в четырёх файлах (`combat.test.ts` — 17, `characters.test.ts` — 7, `health.test.ts` — 8, `quest.test.ts` — 13). Запуск: `npm.cmd run test`.
- **Статическая проверка:** `tsc --noEmit` (strict), ESLint, Prettier.
- **Ручная проверка в браузере:** dev-сервер + чек-лист из `docs/ai/skills/playtest/SKILL.md` (M2: 29 автопроверок загрузки ассетов, отрисовки CC0-спрайтов и звуковых хуков — см. `docs/testing.md` §5).
- **Отладка и скриптовые проверки:** в dev-режиме `main.ts` публикует игру как `window.__KNIGHT_QUEST__` (в production отсутствует), сцены доступны как `scene.getScene('Select')` и `scene.getScene('Game')`; методика и фактические прогоны — в `docs/testing.md` §5.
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
- Ключи текстур — `kebab-case` или простое слово (`floor`, `wall`, `tavern-floor`, `tavern-wall`, `knight`, `greatsword`, `rogue`, `wizard`, `fireball`, `rat`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`, `key-icon`, `mug-icon`, `slash`); id героя совпадает с ключом его текстуры (`TEXTURES[id]`); у CC0-файлов имя файла равно ключу (`public/assets/art/<key>.png`), у звуков — `public/assets/sfx/<key>.ogg` (`SFX`).
- Сцены — суффикс `Scene`; константы — `UPPER_SNAKE_CASE`; экспортируемые типы — `PascalCase`.
- Импорты только типов — `import type ...` (правило ESLint `consistent-type-imports`).
