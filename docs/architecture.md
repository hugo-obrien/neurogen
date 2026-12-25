# Архитектура

- **Версия:** 0.10 (2026-12-25)
- **Статус:** описывает фактическое состояние (M0 + хпбары + срез «Таверна и подвал» + выбор героя + M2: CC0-графика и звук + M2.5: data-driven контент, dev-редактор `?editor`, свой тайлшит + M2.6: экранные органы управления на мобильных); планы расширения помечены явно.

## 1. Обзор

Knight Quest — статическое браузерное приложение без бэкенда. Сборка — Vite, рантайм — Phaser 3.90 (WebGL с автоматическим откатом на Canvas), физика — Arcade Physics без гравитации. Весь редактируемый контент (баланс, комнаты, маппинг тайлов, тексты) лежит в `src/game/content/game.json`; в dev-режиме его можно менять во встроенном редакторе `?editor` и экспортировать обратно в JSON.

```
index.html
  └─ src/main.ts                         стили + запуск: ?editor (dev) → src/editor, иначе createGame('game')
       ├─ src/editor/*                   dev-only редактор контента (DOM + canvas-предпросмотр, без Phaser)
       │    └─ content/*, art/tileArt.ts, systems/content.ts, ui/strings.ts (EDITOR)
       └─ src/game/createGame.ts         Phaser.Types.Core.GameConfig → new Phaser.Game(...)
            ├─ PreloadScene (ключ 'Preload') тайлшит Kenney + свой тайлшит + 4 OGG → 15 текстур из content.art + 4 эффекта → Select
            │    └─ art/tileArt.ts, art/textures.ts, content/*, sfx.ts, public/assets/vendor, public/assets/art, public/assets/sfx
            ├─ SelectScene (ключ 'Select')   выбор одного из 4 героев (без физики)
            │    └─ content/*, art/textures.ts, systems/characters.ts, ui/strings.ts
            └─ GameScene (ключ 'Game')       экраны «таверна» и «подвал» для выбранного героя
                 ├─ content/*                 активный контент: balance, rooms, art, texts
                 ├─ art/textures.ts           TEXTURES (ключи; эффекты создаёт Preload)
                 ├─ entities/Knight.ts         игрок: герой, движение, урон, хпбар
                 ├─ entities/Rat.ts            враг подвала: преследование, урон, хпбар
                 ├─ systems/combat.ts          чистые функции боя (без Phaser)
                 ├─ systems/characters.ts      характеристики героев по id и контенту (без Phaser)
                 ├─ systems/health.ts          чистые функции здоровья (без Phaser)
                 ├─ systems/quest.ts           чистый автомат квеста (без Phaser)
                 ├─ systems/content.ts         строгая валидация game.json (без Phaser)
                 ├─ systems/device.ts          isMobileDevice/detectMobileDevice (чистая проверка среды, без Phaser)
                 ├─ ui/HealthBar.ts            мировой хпбар (Container)
                 ├─ ui/DialogueBox.ts          панель диалога
                 ├─ ui/MobileControls.ts       DOM-оверлей тач-управления (джойстик + кнопки; только на мобильных)
                 ├─ ui/strings.ts              getUi() (строки из content.texts), FONT_FAMILY, EDITOR (подписи редактора)
                 ├─ sfx.ts                     SFX/SFX_VOLUME/playSfx (4 звука)
                 └─ constants.ts               VIEW, TILE, ROOM, DEPTHS, CHARACTER_IDS/CharacterId, геометрия KNIGHT/RAT, SELECT_SCREEN
```

### Принципы

1. **Чистая логика отдельно от движка.** Всё, что можно посчитать без Phaser (векторы, сектор удара, здоровье, стадии квеста, разбор контента), живёт в `src/game/systems/` и покрывается Vitest без браузера.
2. **Контент — в JSON, движок — в константах.** Баланс, комнаты, маппинг тайлов и тексты — в `src/game/content/game.json`; его можно менять в `?editor`. Геометрия тел, хпбаров, экрана выбора и раскладка UI — в `constants.ts`. Магические числа в сценах и сущностях не приветствуются.
3. **Текстуры по строковым ключам.** `TEXTURES` из `art/textures.ts`; все 15 ролей (`ROLE_KEYS`) описаны в `content.art` как `{ sheet, tile, tint?, tintAlpha? }` и собираются в `PreloadScene` (`art/tileArt.ts`) из листа, указанного в `spec.sheet`: `kenney` (`tilemap_packed.png`, 12×11) или `own` (`public/assets/art/own-tiles.png`, 4×4). По умолчанию `fireball` — на своём листе, остальные — на Kenney; в редакторе лист можно переключить для любой роли. 4 собственных эффекта создаются кодом. Замена графики не меняет геймплейный код.
4. **Тексты — из контента через `getUi()`.** В коде сцены нет литералов, видимых игроку; подписи редактора — в `EDITOR` (`ui/strings.ts`).
5. **Сцена — композитор.** `GameScene` строит локацию, создаёт сущности, HUD, диалог и связывает их обработчиками; сущности не знают о сцене больше необходимого.
6. **Минимум зависимостей.** В рантайме только `phaser`; всё остальное — dev-инструменты; редактор использует DOM и встроенный canvas.

## 2. Структура каталогов

```
src/
  main.ts                     точка входа; в dev публикует window.__KNIGHT_QUEST__; ?editor (dev) → редактор
  style.css                   полноэкранный контейнер, pixelated-канвас
  vite-env.d.ts               типы Vite
  editor/                     dev-only редактор контента (в production не загружается)
    context.ts                EditorContext, EditorState, Tab/RoomKey/RoomTool
    dom.ts                    el, button, selectEl, numberInput, textInput, row, section
    main.ts                   startEditor(): каркас, вкладки, действия, черновик, кисти/точки на canvas
    panels.ts                 buildArtPanel, buildRoomsPanel, buildBalancePanel, buildTextsPanel, buildJsonPanel
    preview.ts                roleCanvas (кэш), drawStage: комната/маркеры и витрина ролей
    editor.css                стили редактора
  game/
    content/
      types.ts                GameContent, BalanceContent, RoomsContent, ArtContent, TextsContent, ROLE_KEYS, ArtSheet, ART_SHEETS, defaultArtSheet, KENNEY_SHEET, OWN_SHEET
      game.json               единственный источник контента (version 1)
      index.ts                DEFAULT_CONTENT, getContent(), setContent()
    constants.ts              VIEW, PIXEL_SCALE, TILE, ROOM, COLORS, DEPTHS, CHARACTER_IDS, CharacterId,
                              геометрия KNIGHT/RAT (тела, origin, хпбары), SELECT_SCREEN
    createGame.ts             конфиг Phaser (1280×720, FIT, pixelArt, arcade, scene: [PreloadScene, SelectScene, GameScene])
    art/
      tileArt.ts              SHEETS (kenney 12×11, own 4×4), ART_RULES (15 ролей), buildRoleCanvas, createArtTextures, loadTileSheets
      textures.ts             TEXTURES, createEffectTextures (тень, дуга, иконки)
    sfx.ts                    SFX, SFX_BASE, SFX_VOLUME, playSfx
    entities/
      Knight.ts               игрок: герой (характеристики, спрайт), движение, takeDamage, тень, хпбар, depth
      Rat.ts                  враг подвала: преследование, takeHit, смерть, тень, хпбар
    scenes/
      PreloadScene.ts         грузит оба тайлшита + 4 OGG, собирает 15 текстур из content.art и эффекты → scene.start('Select')
      SelectScene.ts          выбор героя: 4 карточки, hover, клик/клавиши 1–4 → scene.start('Game', { character })
      GameScene.ts            таверна и подвал по content.rooms, квест, диалоги, бой, HUD, поражение, рестарт
    systems/
      content.ts              parseContent: строгая валидация JSON контента
      content.test.ts         9 юнит-тестов (включая shipped game.json)
      characters.ts           characterStats(id, content), isCharacterId
      characters.test.ts      7 юнит-тестов
      combat.ts               normalize, directionTo, isInMeleeArc, nearestWithin
      combat.test.ts          17 юнит-тестов
      device.ts               isMobileDevice(env), detectMobileDevice(): проверка мобильного устройства
      device.test.ts          5 юнит-тестов
      health.ts               healthRatio, healthBarColor, HEALTH_COLORS
      health.test.ts          8 юнит-тестов
      quest.ts                createQuestState, keeperMarker, keeperDialogue, acceptQuest,
                              markRatsKilled, serveAle, canOpenBasementDoor
      quest.test.ts           13 юнит-тестов
    ui/
      DialogueBox.ts          панель диалога: имя говорящего, текст, «E / ЛКМ — далее»
      HealthBar.ts            мировой хпбар (Container): контур, трек, заполнение
      MobileControls.ts       тач-управление: джойстик (движение+прицел), «Удар», E, «Заново», «Герои»
      strings.ts              FONT_FAMILY, getUi(), EDITOR (русский)
public/
  favicon.svg
  assets/art/own-tiles.png    свой тайлшит 64×64 (4×4 тайла 16×16; r0c0 = фаербол), используется в рантайме
  assets/sfx/                 4 OGG (jsfxr), ключи = имена файлов
  assets/vendor/kenney-tiny-dungeon/   CC0-пак: tilemap_packed.png (используется в рантайме), tilemap.png, Tilesheet.txt, LICENSE.txt, SOURCE.md
tools/
  art/generate-own-sheet.mjs  генерация public/assets/art/own-tiles.png (чистый Node: zlib + CRC32)
  sfx/generate.mjs            синтез public/assets/sfx из tools/sfx/*.sfxr.json (jsfxr + FFmpeg)
docs/                         проектная и агентская документация
```

## 3. Поток выполнения

### 3.1. Запуск

1. `main.ts` импортирует `style.css`, создаёт `Phaser.Game` и в dev-режиме публикует его как `window.__KNIGHT_QUEST__`. Если `import.meta.env.DEV` и в URL есть `?editor`, вместо игры динамически импортируется `src/editor/main.ts` и вызывается `startEditor(launchGame)`; в production ветка редактора не выполняется.
2. `createGame` создаёт `Phaser.Game` с `scene: [PreloadScene, SelectScene, GameScene]`, размером 1280×720, `pixelArt: true`, `roundPixels: true`, `scale.mode = FIT`.
3. Phaser запускает первую сцену — `PreloadScene`: `preload()` грузит тайлшит Kenney (`assets/vendor/kenney-tiny-dungeon/tilemap_packed.png`, ключ `kenney-tiles`), собственный тайлшит (`assets/art/own-tiles.png`, ключ `own-tiles`) и 4 звука `assets/sfx/<key>.ogg` (`SFX`); `create()` вызывает `createArtTextures(this, getContent().art)` (15 ролей → CanvasTexture по `ART_RULES`, лист берётся из `spec.sheet`), `createEffectTextures(this)` и `scene.start('Select')`. Пути относительные (`SHEETS`, `SFX_BASE`), поэтому сборка работает из подкаталога.

### 3.2. `SelectScene.create()`

1. Сбрасывает `chosen = false`, курсор — `default`, фон — `COLORS.background`. Текстуры уже готовы после `PreloadScene`.
2. Берёт `content = getContent()` и `ui = getUi()`; рисует заголовок, подзаголовок, 4 карточки по `CHARACTER_IDS` (раскладка — `SELECT_SCREEN`) и подсказку. Карточка: прямоугольник-панель с `setInteractive({ useHandCursor: true })`, превью `TEXTURES[id]` с `origin (0.5, KNIGHT.originY)`, `previewScale: 3` (162×216) и `previewOffsetY: -80`, номер-клавиша, имя и описание из `content.texts.characters[id]`, строки характеристик из `characterStats(id, content)` (HP, урон с множителем, скорость атаки, тип атаки).
3. `pointerover` / `pointerout` меняют рамку и заливку панели (золотая рамка `#f0c04a` при наведении); `pointerdown` → `choose(id)`.
4. Клавиши `ONE`–`FOUR` (`keyboard.addKey(...).once('down')`) → `choose(id)` с тем же id по индексу.
5. `choose(id)`: при `chosen` выход (защита от двойного старта); `chosen = true`; `scene.start('Game', { character: id })`.

### 3.3. `GameScene.init()` и `create()`

- `init(data)`: `character = isCharacterId(data?.character) ? data.character : 'knight'` (`isCharacterId` — из `systems/characters.ts`). Сцена переиспользуется при `restart`, поэтому `init` вызывается перед каждым `create()`.
- `create()`:
  1. `physics.resume()` — физика могла быть на паузе после поражения; курсор — `crosshair`.
  2. `content = getContent()`; сброс состояния забега: `quest = createQuestState()`, `location = 'tavern'`, `ratsLeft = content.rooms.basement.ratSpawns.length`, `doorOpened = false`, `isOver = false`, `transitioning = false`, пустые `rats`, `ratColliders`, `fireballs`, `locationObjects`; `markerText = null`, `doorSprite = null`, `dialogueEffect = 'none'`, `nearby = null`, `facing = (0, 1)`, `pointerActive = false`, `nextAttackAt = 0`.
  3. Текстуры уже собраны `PreloadScene` (повторно не создаются).
  4. `setupInput()` — клавиши `W A S D E R Esc`.
  5. `new Knight(this, tavern.spawn.x, tavern.spawn.y, this.character)` — герой создаётся один раз и живёт весь забег (переходы между экранами его не пересоздают); текстура — `TEXTURES[character]`, `stats = characterStats(character, content)`, `hp = stats.maxHp`, скорость — `content.balance.hero.speed`.
  6. `counterZone` — статическая зона размера `content.rooms.tavern.counter` (`physics.add.existing(zone, true)`), постоянный коллайдер «герой–зона»; в таверне `body.enable = true`, в подвале `false`.
  7. `wallGroup = physics.add.staticGroup()` и постоянный коллайдер «герой–`wallGroup`»; зоны стен пересоздаются вместе с локацией.
  8. `createHud()`, `createPrompt()`, `new DialogueBox(this)` — постоянные элементы интерфейса.
  9. Подписка на `pointermove` и `pointerdown` (InputPlugin сцены сам снимает слушатели при shutdown/restart).
  10. `setupMobileControls()` — если `detectMobileDevice()` истинно, создаёт DOM-оверлей `MobileControls` поверх канваса (строки `ui.mobile` из контента) и подписывается на `SHUTDOWN` сцены для его удаления; на десктопе оверлей не создаётся.
  11. `buildLocation('tavern', tavern.spawn)` и `cameras.main.fadeIn(180)`.

### 3.4. Кадр (`update(time, delta)`)

1. Считываются мобильные очереди `mobileBackQueued`/`mobileRestartQueued` (сбрасываются); `JustDown(Esc)` или кнопка «Герои» → `scene.start('Select')` (работает в любой момент, в том числе в диалоге и после поражения).
2. `JustDown(R)` или кнопка «Заново» → `scene.restart({ character: this.knight.character })` (тот же герой; работает в любой момент).
3. Считываются `mobileAttackQueued`/`mobileInteractQueued`. Если `isOver`: на мобильном «Удар»/`E` перезапускают забег (как клик по оверлею поражения), иначе выход. Если `transitioning` — выход.
4. `interactPressed = JustDown(E) || mobileInteract`. Если открыт диалог: скорость героя обнуляется; `interactPressed || mobileAttack` → `advanceDialogue()`; выход (движение, атака и взаимодействие отключены; огненные шары в полёте замирают).
5. Если мышь уже двигали/кликали — `updateFacing(pointer.x, pointer.y)`: вектор от героя к курсору, `flipX` по знаку `x`.
6. Горизонтальная и вертикальная оси из `WASD` → `inputX/inputY`; если джойстик `mobileControls.move()` активен (вектор ≠ 0), его вектор заменяет оси, а `facing` и `flipX` выставляются по джойстику (движение + прицел). Затем `knight.move(inputX, inputY)` (нормализация диагонали, скорость из контента).
7. `rat.think(knight.x, knight.y, now)` — скорость к герою и разворот по горизонтали, если крыса жива и не оглушена (в таверне список `rats` пуст).
8. `updateFireballs(now, delta)` — движение огненных шаров и проверка попаданий/границ/времени жизни.
9. `syncVisuals()` у героя и живых крыс: `depth = y`, позиция тени и хпбара.
10. `nearby = findInteractable()`: близость к точке разговора (таверна, `keeper`), к двери (таверна, `door`) или к лестнице (подвал, `exit`) в радиусе `content.balance.interactRadius` (по умолчанию 80 px). Если что-то доступно — `showPrompt(label)`, иначе `hidePrompt()`.
11. `interactPressed` при `nearby` → `interact(nearby)`; иначе `mobileAttack` → `tryAttack()`.

### 3.5. Ввод

- **Клавиатура:** `KeyboardPlugin.addKey` для `W, A, S, D, E, R, Esc`; одноразовые нажатия читаются через `Phaser.Input.Keyboard.JustDown`.
- **Мышь:** `pointermove` выставляет `pointerActive`; `pointerdown` (ЛКМ): если открыт диалог — `advanceDialogue()`; если идёт переход — игнор; если `isOver` — `scene.restart({ character: knight.character })`; иначе прицел и `tryAttack()`.
- **Мобильные (тач):** `MobileControls` — DOM-оверлей, позиционируемый по `canvas.getBoundingClientRect()` (обновляется на `resize`/`orientationchange`), с `pointer-events: none` у корня и `pointer-events: auto` у элементов; поэтому нажатия на элементы не доходят до Phaser-канваса, а тапы по самому канвасу продолжают работать как мышь. Джойстик (слева внизу) отслеживает один `pointerId` через `pointerdown` на зоне и `pointermove/up/cancel` на `window`, отдаёт нормированный вектор (мёртвая зона 12% хода, ход 30% размера зоны) и двигает ручку; кнопки «Удар»/`E` (справа внизу) и «Заново»/«Герои» (сверху по центру) на `pointerdown` лишь выставляют флаги-очереди сцены (`mobileAttackQueued`, `mobileInteractQueued`, `mobileRestartQueued`, `mobileBackQueued`), которые разбираются в `update()` — так мультитач (джойстик + удар одновременно) и порядок действий не зависят от момента DOM-события. При `scene.restart`/переходе на `Select` сцена на `SHUTDOWN` уничтожает оверлей; новый `create()` создаёт его заново.
- Координаты курсора (`pointer.x/y`) совпадают с мировыми, потому что камера неподвижна и не скроллится.

### 3.6. Локации и переходы

- `LocationId = 'tavern' | 'basement'`. `buildLocation(location, spawn)`:
  1. `clearLocation()` — `clearFireballs()`, уничтожает крыс (`rats`), все коллайдеры крыс (`ratColliders`), очищает `wallGroup` (`clear(true, true)` — зоны стен и их тела), убивает твины и уничтожает объекты текущей локации (`locationObjects`: пол, стены, стойка, тавернщик, маркер, дверь, лестница, баннер); сбрасывает `markerText`, `doorSprite`.
  2. `buildRoom(room)` — по `room.grid` (11×16): клетка `#` — спрайт стены (`room.wallRole`, `origin (0.5, 1)`, `depth = нижняя граница клетки`) + невидимая зона 48×48 в `wallGroup`; клетка `.` — пол (`room.floorRole`, `origin (0,0)`, `depth 0`) с tint `room.floorTintAlt` на клетках `(row + col) % 2 === 1`. `physics.world.setBounds(originX, originY, cols * TILE, rows * TILE)` — вся комната 768×528; границы дают коллайдеры стен.
  3. Включает/выключает тело `counterZone` в зависимости от локации.
  4. `knight.body.reset(spawn.x, spawn.y)`, скорость 0, сброс tint и таймера неуязвимости, `syncVisuals()`.
  5. `buildTavern()` — по `content.rooms.tavern`: стойка (`bar-counter`, `origin (0.5, 1)` в `counter.x`, `counter.y + counter.height / 2`, `depth` = низ), тавернщик (`keeper`, `origin (0.5, 20/24)`, `depth = y`), маркер (`!`/`?`, `y − keeperMarkerOffsetY`, `depth = toast`, покачивание твином), дверь (`door-closed` или `door-open` при `doorOpened`, `origin (0.5, 1)` в `door`, `depth = y + 4` — поверх стены нижнего ряда), `refreshKeeperMarker()`.
  6. `buildBasement()` — по `content.rooms.basement`: лестница (`stairs-up` в `exit`, `depth = y + 4`), затем `ratsLeft` крыс в точках `ratSpawns[i % length]` с коллайдерами «крыса–герой» (колбэк → `handleContact`, иначе отдельный overlap не срабатывает после расталкивания тел), «крыса–`wallGroup`» и «крыса–крыса».
  7. `refreshHud()`.
- `transitionTo(destination)`: `transitioning = true`, скрыть промпт, обнулить скорость, `camera.fadeOut(160)`; по событию `FADE_OUT_COMPLETE` — `buildLocation(destination, spawn)`, `camera.fadeIn(180)`, `transitioning = false`. Точка появления: подвал — `rooms.basement.spawnFromOther`, таверна — `rooms.tavern.spawnFromOther` (по умолчанию обе (616, 547.2) у двери).
- Переход в подвал возможен только через дверь с ключом; обратно — через лестницу в любой момент.

### 3.7. Взаимодействия, диалог и квест

- Чистый автомат квеста — `systems/quest.ts`: `QuestState { stage, hasKey, hasAle }`, стадии `notStarted → accepted → ratsKilled → done`; `keeperMarker(quest)` → `'exclamation' | 'question' | 'none'`; `keeperDialogue(quest)` → `'offer' | 'waiting' | 'reward' | 'thanks'`; переходы `acceptQuest` (даёт ключ), `markRatsKilled`, `serveAle` (даёт эль) — идемпотентны и срабатывают только из ожидаемой стадии; `canOpenBasementDoor(quest) = quest.hasKey`.
- `interact('keeper')` → `startDialogue(keeperDialogue(quest))`: `DialogueBox.open(ui.speakerKeeper, ui.dialogues[id])` (строки из `content.texts.dialogues`), запоминается эффект (`offer → acceptQuest`, `reward → serveAle`, иначе `none`).
- `advanceDialogue()`: `DialogueBox.advance()` показывает следующую реплику или закрывает окно (возвращает `true`). При закрытии применяется эффект: `acceptQuest` → ключ + toast `ui.keyReceived`; `serveAle` → эль + toast `ui.aleReceived`; координаты toast — `tavern.keeper.x`, `keeper.y − keeperMarkerOffsetY`; затем `refreshKeeperMarker()` и `refreshHud()`.
- `interact('door')`: без ключа — `showToast(ui.doorLocked, door.x, door.y - 26)`; с ключом — `doorOpened = true`, текстура двери меняется на `door-open`, `transitionTo('basement')`.
- `interact('exit')` → `transitionTo('tavern')`.
- `handleRatDied`: `playSfx(this, SFX.ratDeath)`; `ratsLeft = max(0, ratsLeft - 1)`; при `ratsLeft === 0` — `markRatsKilled(quest)`, и если стадия изменилась, `showQuestComplete()` (баннер `ui.questComplete`, fade-in, затухание через ~2,4 с, уничтожение); `refreshHud()`.

### 3.8. Бой

- `tryAttack()`: проверка `isOver` и кулдауна `knight.stats.cooldownMs` → `nextAttackAt = now + cooldownMs`, `playSfx(this, SFX.slash)` (для всех типов атаки, включая каст мага).
  - `attackKind === 'melee'` (рыцарь, двуручник, плут): `spawnSlashEffect()` → для каждой живой крысы `isInMeleeArc(...)` с `content.balance.hero.attackRange` / `attackHalfAngleDeg` → `rat.takeHit(stats.damage, …)`; при попадании хотя бы по одной — `playSfx(this, SFX.hit)` один раз на взмах и тряска камеры.
  - `attackKind === 'fireball'` (маг): `spawnFireball(stats.damage)` — спрайт `fireball` (48×48, тайл `r0c0` из `own-tiles.png`) в точке `knight + facing * fireball.spawnOffset` по x и `knight.y − fireball.chestOffset + facing.y * spawnOffset` по y, поворот `rotation = atan2(facing.y, facing.x)` (огонь летит «головой» вперёд), скорость `facing * fireball.speed`, `expiresAt = now + fireball.lifetimeMs`, объект `{ sprite, x, y, vx, vy, damage, expiresAt }` добавляется в `fireballs`; параметры — `content.balance.fireball`.
- `updateFireballs(now, deltaMs)`: `dt = min(deltaMs, 50) / 1000`; для каждого шара — сдвиг `(x, y)`, поиск ближайшей живой крысы в радиусе `fireball.hitRadius` через `nearestWithin` → `target.takeHit(damage, shot.x, shot.y, now)`, `playSfx(this, SFX.hit)`, тряска, спрайт уничтожается; иначе при `now >= expiresAt` или выходе за `physics.world.bounds` — спрайт уничтожается; оставшиеся шары двигают спрайт (`setDepth(y)`) и остаются в `fireballs`. `clearFireballs()` уничтожает спрайты и очищает массив (вызывается в `clearLocation` и `showDefeat`).
- `takeHit`: уменьшение HP и обновление хпбара, оглушение `rat.hitStunMs`, отбрасывание `rat.knockback`, белая вспышка (`setTintFill`, снятие через 70 мс), при HP ≤ 0 — `die()`. Параметры крысы — `content.balance.rat`.
- `die()`: `alive = false`, `body.enable = false`, тень удаляется, хпбар плавно гаснет (120 мс) и уничтожается, вызывается `onDeath` → `handleRatDied`, твин «сплющивания» и `destroy()`.
- `handleContact(rat)` (колбэк коллайдера «крыса–герой»): игнор при `isOver`, `transitioning`, мёртвой крысе или активных i-frames; `knight.takeDamage(rat.contactDamage)`, `invulnerableUntil = now + hero.invulnerableMs`, `playSfx(this, SFX.playerHurt)`, красная вспышка на 140 мс, тряска камеры, `refreshHud()`; при HP ≤ 0 — `showDefeat()`. У героя `body.pushable = false`, поэтому крысы упираются в него и кусают на месте, а не толкают по комнате.

### 3.9. Поражение и рестарт

`showDefeat()` ставит `isOver = true`, очищает огненные шары (`clearFireballs()`), ставит физику на паузу, обнуляет скорости, скрывает промпт, рисует затемнение и тексты `ui.defeat` / `ui.restart` / `ui.changeHero` на глубинах `overlay` и `overlay + 1`. Рестарт: `R` в `update` или клик в `handlePointerDown` → `scene.restart({ character })` (тот же герой); `Esc` → `scene.start('Select')` (сцена выбирает героя заново); `create()` заново сбрасывает состояние, перечитывает `getContent()` и собирает таверну.

### 3.10. Контент и dev-редактор `?editor`

- **Схема `game.json`:** см. `content/types.ts`. `parseContent` проверяет `version === 1`, все числа (диапазоны), сетку 11×16 (`#`/`.`, ровно 16 символов в строке), `#rrggbb`-цвета, `tintAlpha ∈ [0,1]`, наличие всех 15 ролей в `content.art` и всех текстов, минимум одну точку спавна крыс в подвале. Каждая роль — `{ sheet, tile, tint?, tintAlpha? }`, где `sheet ∈ ART_SHEETS` (`kenney`/`own`); если поле `sheet` отсутствует (старые черновики/JSON), берётся `defaultArtSheet(role)` (`fireball` → `own`, остальные → `kenney`). Границы координат тайлов зависят от листа: `kenney` — col 0..11, row 0..10; `own` — col/row 0..3. Ошибки — `Error("Content <путь>: ...")`; `getContent()` возвращает активный контент, `setContent()` подменяет его (вызывает редактор перед «Играть»).
- **Запуск:** `npm.cmd run dev` → `http://localhost:5173/?editor`. `startEditor(onPlay)` грузит оба тайлшита (`loadTileSheets`), читает черновик из `localStorage` (`knight-quest-editor-draft`) или берёт `DEFAULT_CONTENT`, строит DOM: сайдбар (заголовок, вкладки, панель, статус, действия) и сцену (`canvas` 1280×720 + подсказка). В dev публикуется `window.__EDITOR__ = ctx` (только на время работы редактора).
- **Вкладки:** «Спрайты» — список 15 ролей с превью и бейджем «свой · rXcY» для ролей на своём листе; ниже — два независимых аккордеона-тайлшита (`<details>` с `data-testid="sheet-kenney"` и `sheet-own`), оба открыты по умолчанию и могут быть раскрыты одновременно: «Kenney Tiny Dungeon (12×11)» (132 тайла) и «Свой own-tiles.png (4×4)» (16 тайлов, пояснение); у листа, из которого сейчас берётся спрайт выбранной роли, в заголовке бейдж «выбран». Клик по тайлу в любом листе назначает роли этот лист и тайл (`spec.sheet`, `spec.tile`); активный тайл подсвечен в соответствующем аккордеоне. Состояние раскрытия аккордеонов — UI-состояние `state.artSheetsOpen` (не пишется в `game.json` и не сбрасывается при выборе роли/тайла). Ниже — тонирование (`tint`, `tintAlpha`) для всех ролей и витрина всех ролей на canvas. Роль выбирается кликом как в списке слева, так и на витрине-превью (подсветка при наведении, курсор `pointer`, список прокручивается к выбранной роли); «Комнаты» — переключатель таверна/подвал, выбор ролей пола/стены, оттенок клеток, инструмент (кисти пол/стена, «Выбрать спрайт (роль)», точки спавна/прихода/тавернщика/разговора/стойки/двери/лестницы/выхода, добавление крысы); клик/протяжка по canvas красит клетки (сетка 16×11, `ROOM`/`TILE`), точки ставятся с шагом 12 px; список крыс с удалением (последнюю удалить нельзя); «Баланс» — числовые поля героя, 4 героев (с пересчётом урона/кулдауна), крысы, шара; «Тексты» — 6 групп полей, диалоги многострочно (строка = реплика); «JSON» — полный JSON, «Применить JSON» с валидацией.
- **Выбор ролей и спрайтов в превью:** в «Спрайтах» клик по ячейке витрины выбирает роль; в «Комнатах» с инструментом «Выбрать спрайт (роль)» клик по спрайту/клетке комнаты (пол, стена, герой, тавернщик, стойка, дверь, крыса, лестница) открывает его роль во вкладке «Спрайты»; на вкладках «Баланс», «Тексты» и «JSON» клик по спрайту в превью комнаты делает то же самое. Наведение на выбираемый спрайт/роль показывает курсор `pointer`.
- **Предпросмотр:** `preview.ts` рисует фон `#0b0e14`, пол/стены по сетке с шахматным оттенком, стойку, тавернщика, героя, дверь/лестницу, крыс, а во вкладке «Комнаты» — маркеры точек и рамку стойки; для вкладки «Спрайты» — витрину 15 ролей с выделением выбранной (и подсветкой наведённой). Роль рисуется тем же `buildRoleCanvas`, что и в игре: лист берётся из `spec.sheet` (`kenney` или `own`), кэш по листу/спеке; `hitTestShowcase` и `hitTestRoom` возвращают роль под курсором по тем же координатам, что и отрисовка.
- **Сохранение и запуск:** любое изменение сохраняет черновик в `localStorage`, обновляет предпросмотр и статус. «Скачать game.json» валидирует черновик и скачивает файл `game.json`; «Загрузить JSON» и «Применить JSON» разбирают через `parseContent` (ошибка показывается в статусе, черновик не меняется); «Сбросить» возвращает `DEFAULT_CONTENT` и очищает `localStorage`; «Играть» валидирует черновик, вызывает `setContent`, убирает DOM редактора и запускает `createGame` без перезагрузки. После перезагрузки `?editor` черновик восстанавливается.
- **Границы:** звук не редактируется; число крыс берётся из `basement.ratSpawns.length`, текст диалога автоматически не меняется; сетка может сделать комнату непроходимой — валидатор проверяет только формат.

### 3.11. Мобильное управление

- **Проверка устройства:** `systems/device.ts::detectMobileDevice()` читает `navigator.userAgent`, `navigator.maxTouchPoints` и `matchMedia('(pointer: coarse)')` и вызывает чистую `isMobileDevice(env)`: мобильный, если User-Agent матчится на `Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Windows Phone` **или** (`coarsePointer && maxTouchPoints > 0` — покрывает iPadOS с десктопным Macintosh-UA и планшеты). Десктоп с тачскрином, но точным указателем (`pointer: fine`) мобильным не считается. Проверка выполняется в `GameScene.create()` (на `SelectScene` оверлея нет).
- **Оверлей:** `ui/MobileControls.ts` создаёт `div[data-testid="mobile-controls"]`, позиционирует его по `canvas.getBoundingClientRect()` (обновление на `resize`/`orientationchange`), чтобы координаты совпадали с `FIT`-масштабированным канвасом. Внутри: зона джойстика `mobile-stick` (слева внизу, база 124 px, ручка 52 px), кнопки `mobile-interact` (`E`) и `mobile-attack` («Удар») справа внизу, `mobile-restart` («Заново») и `mobile-back` («Герои») сверху по центру. Подписи и `aria-label` — из `content.texts.mobile` (`move`, `attack`, `action`, `restart`, `heroes`), поэтому их можно менять в редакторе («Тексты» → «HUD и общие»). Стили — в `src/style.css` (классы `.mobile-*`), `#game canvas` имеет `touch-action: none`.
- **Джойстик:** `pointerdown` на `mobile-stick` запоминает `pointerId` (второй палец на зоне игнорируется); `pointermove/up/cancel` слушаются на `window` (без `setPointerCapture` — работает и для синтетических событий). Вектор от центра зоны ограничивается ходом 30% размера зоны, мёртвая зона — 12% хода; ручка сдвигается через `transform`, `move()` возвращает единичный вектор или `{0,0}`. `update()` при активном джойстике заменяет им оси `WASD` и выставляет `facing`/`flipX` (прицел для удара/огненного шара).
- **Кнопки:** `pointerdown` добавляет класс `is-pressed` и вызывает колбэк сцены, который лишь ставит флаг (`mobileAttackQueued`, `mobileInteractQueued`, `mobileRestartQueued`, `mobileBackQueued`); флаги сбрасываются и обрабатываются в `update()` (см. §3.4): «Удар» = ЛКМ (в диалоге листает реплику, на поражении перезапускает), `E` = взаимодействие/диалог, «Заново»/«Герои» = `R`/`Esc`. Мультитач работает: джойстик и кнопка удара — разные `pointerId` и независимые обработчики.
- **Жизненный цикл:** оверлей создаётся в `create()` и уничтожается по `SHUTDOWN` сцены (`scene.restart` и переход на `Select`), поэтому после рестарта остаётся ровно один экземпляр, а на экране выбора его нет. Синтетические DOM-события с `pointerId` и `pointerType: 'touch'` позволяют проверять управление в headless Chrome (см. `docs/testing.md` §5).

## 4. Система координат и 3/4-рендеринг

Подробно — в `docs/decisions/0004-three-quarter-view-rendering.md`. Кратко:

- Мир = 1280×720 px. Комната: `ROOM.originX = 256`, `ROOM.originY = 96`, `TILE = 48`, 16×11 клеток. `cell(col, row) = (originX + col * TILE, originY + row * TILE)`; центры клеток — дробные значения `N + 0.5`. Координаты точек и сетка комнат — в `content.rooms`.
- Пол: `depth 0`, tint `floorTintAlt` на нечётных клетках. Стена: текстура 48×72, `origin (0.5, 1)` в точке `(cellX + 24, cellY + 48)`, `depth = cellY + 48` (у нижнего ряда — 624). Каждая стена — зона 48×48 в `wallGroup`; `world.bounds` — вся комната `(256, 96, 768, 528)`.
- Акторы: у героя и тавернщика `originY = 20/24 ≈ 0.833`, у крысы — `0.8` (точка у ног), `depth = y`, тень на `depth = y - 1`. Хпбары: герой — `y − 48`, крыса — `y − 46`.
- Дверь таверны и лестница подвала: текстура 48×48, `origin (0.5, 1)` в `rooms.tavern.door` / `rooms.basement.exit` (по умолчанию (616, 622)), `depth = y + 4 = 626` — поверх стены нижнего ряда.
- Стойка: `bar-counter` 240×48, `origin (0.5, 1)` в `(counter.x, counter.y + counter.height / 2)` (по умолчанию (784, 290)), `depth` = низ; тавернщик (`depth = y`, по умолчанию 238) рисуется за стойкой; герой ниже стойки — перед ней. Статическая зона стойки: центр `(counter.x, counter.y)`, размер `counter.width × counter.height` (по умолчанию 240×48 в (784, 266)).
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

- Активный контент — модульная переменная в `content/index.ts` (`DEFAULT_CONTENT` из `game.json`; `setContent` вызывает редактор перед «Играть»). Сцены читают `getContent()` в `create()` (сущности — в конструкторе), поэтому смена контента применяется со следующего запуска сцены.
- Состояние забега живёт в полях сцены: `character`, `quest` (стадия, ключ, эль), `location`, `ratsLeft`, `doorOpened`, `rats`, `fireballs`, `isOver`, `transitioning`, `nextAttackAt`, `knight.hp` / `invulnerableUntil`, `content`, таймеры и твины сцены. Глобального игрового стора и сохранений нет; `SelectScene` хранит только флаг `chosen` и передаёт `character` при старте `GameScene`.
- После `scene.restart(...)` Phaser переиспользует экземпляр сцены, вызывает `init(data)` и `create()`; поэтому все поля сбрасываются в начале `create()`, а герой берётся из `this.character`.
- Таймеры и твины сцены (`time.delayedCall`, `tweens.add`) автоматически очищаются при shutdown сцены; колбэки дополнительно проверяют `active`/`alive` у объектов.
- При смене локации (`clearLocation`) явно уничтожаются коллайдеры крыс, содержимое `wallGroup` и твины объектов локации, чтобы накопление сущностей не росло; `counterZone`, `wallGroup` и постоянные коллайдеры создаются один раз за `create()`.
- Черновик редактора хранится отдельно от игры — в `localStorage` (`knight-quest-editor-draft`); в production редактор и ключ не используются.

## 7. Тестирование

- **Юнит-тесты (Vitest, Node):** `src/game/systems/*.test.ts` — чистая математика, характеристики героев, здоровье, квест, валидация контента и проверка мобильного устройства; сейчас 59 тестов в шести файлах (`combat.test.ts` — 17, `characters.test.ts` — 7, `health.test.ts` — 8, `quest.test.ts` — 13, `content.test.ts` — 9, `device.test.ts` — 5). Запуск: `npm.cmd run test`.
- **Статическая проверка:** `tsc --noEmit` (strict), ESLint, Prettier.
- **Ручная проверка в браузере:** dev-сервер + чек-лист из `docs/ai/skills/playtest/SKILL.md` (M2: 29 автопроверок ассетов и SFX; M2.5: 29 автопроверок редактора и data-driven игры; M2.6: 9 автопроверок мобильного управления — см. `docs/testing.md` §5).
- **Отладка и скриптовые проверки:** в dev-режиме `main.ts` публикует игру как `window.__KNIGHT_QUEST__` (в production отсутствует), сцены доступны как `scene.getScene('Select')` и `scene.getScene('Game')`; в режиме `?editor` до нажатия «Играть» доступен `window.__EDITOR__` (`draft`, `state`, `rerender` и т.д.). Методика и фактические прогоны — в `docs/testing.md` §5.
- **Сборка:** `vite build` → `dist/`; `base: './'` позволяет хостить из подкаталога. Phaser даёт чанк ~1.2 МБ (≈320 КБ gzip); лимит предупреждения в `vite.config.ts` поднят до 1600 КБ. Чанк редактора в production не загружается (динамический импорт под `import.meta.env.DEV`).

## 8. Модель локаций и будущее расширение

С M2.5 комнаты data-driven: `content.rooms.tavern` и `content.rooms.basement` описывают сетку 11×16, роли пола/стены, оттенок клеток и все точки; `GameScene.buildRoom(room)` и `buildTavern()`/`buildBasement()` строят их из контента. Этого достаточно для двух экранов и правок в `?editor`. При росте числа комнат (подземелье из нескольких комнат, волны врагов, двери, запирающиеся до зачистки) предлагается:

```
src/game/
  rooms/
    types.ts            RoomDef, DoorDef, EnemySpawnDef (обобщение текущих rooms.*)
    RoomBuilder.ts      строит комнату по RoomDef, возвращает коллайдеры и точки
  entities/
    Door.ts             зона перехода + визуал открытой/закрытой двери
  state/
    RunState.ts         hp, id текущей комнаты, предметы, стадия квеста, время забега
```

Правила будущих комнат: дверь заблокирована, пока в комнате есть живые враги; вход в открытую дверь меняет `currentRoomId` и перестраивает комнату; прогресс переносится в `RunState` и сбрасывается при рестарте; новые комнаты и двери описываются данными и редактируются тем же редактором. Tiled остаётся альтернативой для больших карт (`tilemap.png` с зазором 1 px уже в вендорном паке).

## 9. Соглашения об именовании

- Файлы классов — `PascalCase.ts` (`Knight.ts`, `Rat.ts`, `GameScene.ts`, `DialogueBox.ts`, `MobileControls.ts`), модули функций — `camelCase.ts` (`combat.ts`, `health.ts`, `quest.ts`, `content.ts`, `device.ts`, `tileArt.ts`), модули редактора — `camelCase.ts` (`main.ts`, `panels.ts`, `preview.ts`, `dom.ts`, `context.ts`).
- Ключи текстур — `kebab-case` или простое слово (`floor`, `wall`, `tavern-floor`, `tavern-wall`, `knight`, `greatsword`, `rogue`, `wizard`, `fireball`, `rat`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`, `key-icon`, `mug-icon`, `slash`); id героя совпадает с ключом его текстуры (`TEXTURES[id]`), роль в `content.art` (все 15, включая `fireball`) — с ключом текстуры; тайлшит роли задаёт `content.art[role].sheet` (`kenney` — `tilemap_packed.png` 12×11 или `own` — `public/assets/art/own-tiles.png` 4×4, генератор `tools/art/generate-own-sheet.mjs`; по умолчанию `fireball` → `own`, остальные → `kenney`); у звуков `public/assets/sfx/<key>.ogg` (`SFX`).
- Сцены — суффикс `Scene`; константы — `UPPER_SNAKE_CASE`; экспортируемые типы — `PascalCase`; `data-testid` в редакторе — `kebab-case` (`role-knight`, `tile-r9c3`, `room-tool`, `bal-hero-damage`).
- Импорты только типов — `import type ...` (правило ESLint `consistent-type-imports`).
