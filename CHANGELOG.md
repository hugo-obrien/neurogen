# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — по [SemVer](https://semver.org/lang/ru/).
Всё, что меняет поведение игры, инструменты или правила для агентов, попадает сюда.

## [Unreleased]

### Added

- M2.5 — редактор контента и data-driven конфиг:
  - `src/game/content/game.json` (`version: 1`) + `types.ts` + `index.ts` (`DEFAULT_CONTENT`, `getContent()`, `setContent()`): `balance` (interactRadius, герой, 4 героя, крыса, огненный шар), `rooms` (таверна/подвал: сетка 11×16 `#`/`.`, floorRole/wallRole, floorTintAlt, spawn, spawnFromOther, counter, keeper, keeperTalkPoint, keeperMarkerOffsetY, door, doorPoint, exit, exitPoint, ratSpawns), `art` (все 15 ролей → `{ sheet, tile, tint?, tintAlpha? }`; `sheet: "kenney" | "own"`, по умолчанию 14 Kenney + `fireball` на своём листе), `texts` (все строки, имена/описания героев, диалоги);
  - строгий парсер `systems/content.ts::parseContent` (ошибки с путём; проверка `sheet` по `ART_SHEETS`, границы тайлов по `spec.sheet`: Kenney 0..11/0..10, свой 0..3/0..3; при отсутствии `sheet` — `defaultArtSheet(role)`) + 9 тестов в `content.test.ts` (всего 54 теста в пяти файлах);
  - `src/game/art/tileArt.ts`: `SHEETS` (`kenney-tiles` 12×11 + `own-tiles` 4×4), `ART_RULES` (15 ролей), `buildRoleCanvas`, `createArtTextures`, `loadTileSheets`; лист каждой роли берётся из `spec.sheet`; попиксельно совпадает с прежними M2 PNG на 14 Kenney-ролях (0 отличий);
  - отдельный собственный тайлшит `public/assets/art/own-tiles.png` (64×64, 4×4 тайла 16×16): `r0c0` — фаербол (голова-шар с белым ядром + огненный хвост, палитра `#7a1f14 → #c2410c → #f06a1c → #ffb03a → #ffd166 → #fff6d8`), остальные ячейки прозрачные; генератор `tools/art/generate-own-sheet.mjs` (чистый Node: `zlib` + CRC32, без зависимостей); в игре грузится как `own-tiles`, `content.art.fireball = { sheet: "own", tile: { col: 0, row: 0 } }` собирается правилом `tile` в 48×48 и поворачивается по направлению полёта; любую роль можно переключить на этот лист или обратно на Kenney;
  - dev-редактор `src/editor/` по `?editor` (только `import.meta.env.DEV`, в production чанк не загружается): вкладки «Спрайты» (в левом меню под списком ролей — два независимых аккордеона-тайлшита `<details>`: `Kenney Tiny Dungeon (12×11)` и `Свой own-tiles.png (4×4)`, оба открыты по умолчанию и могут быть раскрыты одновременно; клик по тайлу в любом листе назначает роли `sheet` и `tile`, активный тайл подсвечен, текущий лист помечен бейджем «выбран»; бейдж «свой · rXcY»; тонирование), «Комнаты» (таверна/подвал, кисти пол/стена, точки с шагом 12 px, список крыс), «Баланс», «Тексты» (6 групп), «JSON»; canvas-предпросмотр 1280×720; выбор ролей и спрайтов кликом прямо в превью (витрина ролей, а также спрайты/клетки комнаты через инструмент «Выбрать спрайт (роль)» и на вкладках «Баланс»/«Тексты»/«JSON»); черновик в `localStorage` (`knight-quest-editor-draft`); кнопки «Играть» (применяет черновик и запускает игру без перезагрузки), «Скачать game.json», «Загрузить JSON», «Сбросить»; `window.__EDITOR__` в dev;
  - `GameScene`/`SelectScene` data-driven: комнаты по сетке со статическими коллайдерами стен (`wallGroup`, `world.bounds` — вся комната 768×528), число крыс = `basement.ratSpawns.length` (вместо `RATS_TO_KILL`), баланс/точки/тексты из контента, `characterStats(id, content)`, `getUi()` в `ui/strings.ts`;
  - плейтест M2.5: 29 автопроверок в headless Chrome (все вкладки, аккордеоны двух тайлшитов: независимое сворачивание/разворачивание и одновременное открытие, выбор листа и тайла кликом в аккордеоне, выбор ролей и спрайтов в превью, роль fireball с сеткой 4×4 своего листа, тайл/тонирование, кисти, точки, крысы, баланс, тексты, JSON, скачивание/загрузка, «Играть», коллизия внутренней стены, изменённые спрайт/HP/урон/текст в игре, черновик/reset), скриншоты просмотрены (включая крупный кадр фаербола в полёте), ноль ошибок консоли/сети; регрессия M2 — 29/29 (обновлены ожидания: 15 ролей — `CANVAS`, сеть — два тайлшита + 4 OGG, фаербол 48×48 из своего листа); ADR `0007-content-editor.md`, допущения A27–A34, обновлены `assets.md`, `architecture.md`, `testing.md`, `game-design.md`, `tooling.md`, `roadmap.md` (M2.5 готов), `README.md`, `AGENTS.md`, `THIRD-PARTY-NOTICES.txt`.
- M2 — графика CC0 и звук:
  - `PreloadScene` (ключ `Preload`, первая сцена): грузит 15 PNG из `public/assets/art/<key>.png` и 4 OGG из `public/assets/sfx/<key>.ogg` относительными путями (`assets/...`), создаёт собственные текстуры эффектов и передаёт управление `SelectScene`; список сцен — `[PreloadScene, SelectScene, GameScene]`.
  - 15 производных CC0-спрайтов Kenney Tiny Dungeon (`floor`, `wall`, `tavern-floor`, `tavern-wall`, `knight`, `greatsword`, `rogue`, `wizard`, `fireball`, `rat`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`): нарезка ×3 nearest, композит стен 16×24, тёплый `tavern-wall` (colorize `#c48b56` 45%), стойка из 5 тайлов, прозрачный фон `fireball` (10×11); воспроизводится `node tools/art/derive.mjs`.
  - 4 SFX из `jsfxr`: `sfx-slash` (взмах/каст, громкость 0.3), `sfx-hit` (попадание, 0.45), `sfx-rat-death` (смерть крысы, 0.45), `sfx-player-hurt` (урон герою, 0.5); пресеты `tools/sfx/*.sfxr.json`, генерация `node tools/sfx/generate.mjs` (jsfxr → WAV → FFmpeg OGG Vorbis q5), `public/assets/sfx/*.ogg`; модуль `src/game/sfx.ts` (`SFX`, `SFX_BASE`, `playSfx`).
  - Хуки звука: `slash` в начале атаки/каста, `hit` один раз на взмах при попадании и на попадании огненного шара, `rat-death` в `handleRatDied`, `player-hurt` в `handleContact`.
  - `src/game/art/textures.ts` — `TEXTURES`, `CC0_TEXTURES`, `ART_BASE` и собственные CanvasTexture-эффекты (`shadow`, `slash`, `key-icon`, `mug-icon`); `placeholders.ts` удалён, сцены и сущности используют новый модуль.
  - Плейтест M2: 29 автопроверок в headless Chrome (загрузка и размеры 19 текстур, 4 OGG, сеть 15+4 файла, экран выбора ×3, таверна/подвал, полный квест, все 4 SFX и их хуки, мультипопадание, огненный шар, поражение, рестарт, `Esc`), консоль без ошибок; обновлены `docs/assets.md` (реестр, маппинг тайлов, спецификации, звук), `architecture.md`, `testing.md`, `roadmap.md` (M2 готов), `answers.md` (A21–A26), `game-design.md`, `tooling.md`, `README.md`, `AGENTS.md`, `THIRD-PARTY-NOTICES.txt`.
- Выбор героя перед таверной: сцена `SelectScene` (ключ `Select`, стартует первой) с 4 карточками (превью, описание, HP, урон, скорость и тип атаки, подсветка при наведении); выбор кликом по карточке или клавишами `1`–`4`; выбор передаётся в `GameScene` (`init` + `isCharacterId`, по умолчанию `knight`).
- Четыре героя: рыцарь с мечом и щитом (100 HP, 34, 320 мс), двуручник (75 HP, 51 = ×1,5), плут с двумя кинжалами (65 HP, 26 = ×0,75, кулдаун 160 мс = ×2 скорости), маг (50 HP, 43 = ×1,25, огненный шар в сторону курсора). `CHARACTERS`/`CHARACTER_IDS`/`FIREBALL`/`SELECT_SCREEN` в `constants.ts`, чистый `systems/characters.ts` + 7 тестов, `nearestWithin` в `systems/combat.ts` + 4 теста (всего 45 тестов в четырёх файлах).
- Огненный шар мага: летит прямо по прицелу 440 px/с, живёт 1200 мс, спавн в 26 px впереди на высоте груди, попадает в ближайшую живую крысу в радиусе 28 px (43 урона: 68 → 25 → смерть) и исчезает при попадании, выходе за границы комнаты или истечении времени; замирает в диалоге/переходе, очищается при смене локации и поражении.
- Процедурные плейсхолдеры `greatsword`, `rogue`, `wizard` (18×24, точка у ног как у рыцаря) и `fireball` (10×10); `TEXTURES` дополнен, `Knight` получает героя id и его характеристики.
- HUD и экран поражения: «Здоровье: HP/MAX» по герою, подсказка «Esc — выбор героя», строка «Esc — выбрать другого героя» на экране поражения; `R`/клик на поражении перезапускают забег тем же героем, `Esc` возвращает на выбор героя.
- ADR `docs/decisions/0006-character-select.md`, допущения A16–A20 в `docs/answers.md`.
- Проприетарная лицензия на код игры: `LICENSE` (© 2026 Hugo O'Brien, Vain Labor), в `package.json` — `"license": "SEE LICENSE IN LICENSE"` и `"author"`; `public/THIRD-PARTY-NOTICES.txt` (MIT-уведомление Phaser 3.90.0, CC0-пак Kenney, звуки `jsfxr`, список инструментов разработки) копируется Vite в `dist/`; ADR `0005-proprietary-license.md`, ответ в `docs/answers.md`.
- Игровая петля «таверна → подвал → таверна» в новой сцене `GameScene`:
  - **Таверна:** стойка с коллайдером, тавернщик за стойкой с жёлтым «!» над головой (после убийства крыс — жёлтый «?»), диалоги (оффер с ключом, ожидание, похвала с кружкой эля, благодарность), дверь в нижней стене: без ключа `E` показывает «Дверь заперта», с ключом — открывается и ведёт в подвал.
  - **Подвал:** лестница наверх (выход в таверну в любой момент), три крысы, после убийства всех — баннер «Квест выполнен».
  - **Квест:** ключ от подвала после первого диалога, «?» у тавернщика после зачистки подвала, кружка эля и запись в HUD после второго диалога; HP, предметы и прогресс переносятся между экранами; `R` перезапускает забег с тем же героем, `Esc` возвращает к выбору героя.
- Чистая логика квеста `systems/quest.ts` (стадии `notStarted → accepted → ratsKilled → done`, маркер над головой, выбор диалога, выдача ключа и эля) и 13 юнит-тестов к ней.
- UI: `ui/DialogueBox.ts` (панель диалога с постраничным выводом), промпт действия с жёлтой клавишей `E` внизу экрана, всплывающие подсказки (toast), HUD с локацией, целью и предметами (иконки ключа и кружки эля).
- Новые процедурные текстуры: `tavern-floor`, `tavern-wall`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`, `rat`, `key-icon`, `mug-icon`; `DEPTHS` дополнен полосами `toast` (1100), `banner` (1400), `dialogue` (1500).
- Документация: обновлены `game-design.md`, `architecture.md`, `testing.md`, `assets.md`, `roadmap.md`, `answers.md` (A12–A15), `AGENTS.md`, `README.md`, чек-лист плейтеста.
- Хпбары над рыцарем и слизнями: мировые полосы здоровья (`ui/HealthBar.ts`) на глубине 900, следуют за персонажами, уменьшаются справа налево и меняют цвет (зелёный > 50%, жёлтый 25–50%, красный ≤ 25%); у погибшего слизня полоса плавно исчезает, при рестарте всё сбрасывается. Урон рыцарю наносится через `Knight.takeDamage`, у слизня полоса обновляется в `takeHit`.
- Чистые функции здоровья `systems/health.ts` (`healthRatio`, `healthBarColor`, `HEALTH_COLORS`) и 8 юнит-тестов к ним.
- `DEPTHS` в `constants.ts` — единые полосы глубины для хпбаров (900), HUD (1000) и оверлея финала (2000).
- GitHub Actions: `ci.yml` (typecheck, lint, тесты и сборка для pull request'ов) и `pages.yml` (проверка, сборка и деплой `dist/` на GitHub Pages при push в `main`/вручную).
- Защита в `pages.yml`: деплой выполняется только если GitHub Pages включён с источником «GitHub Actions», иначе workflow завершается зелёным с notice и пропускает публикацию.
- `docs/deployment.md`: статус GitHub Pages (репозиторий приватный, план GitHub Free — публикация сейчас недоступна), пошаговое включение, альтернативы для приватного репозитория и справка по облачной разработке с OpenCode.

### Changed

- M2.5: настройки игры вынесены из `constants.ts` в `src/game/content/game.json` и читаются через `getContent()`; в `constants.ts` остались раскладка/геометрия (`VIEW`, `TILE`, `ROOM`, `DEPTHS`, `CHARACTER_IDS`/`CharacterId`, тела/origin/хпбары `KNIGHT`/`RAT`, `SELECT_SCREEN`). `CHARACTERS`, `FIREBALL`, `TAVERN`, `BASEMENT`, `RATS_TO_KILL`, `INTERACT_RADIUS` и игровые поля `KNIGHT`/`RAT` удалены из констант.
- M2.5: тексты игры читаются из `content.texts` через `getUi()` (форму `UI` заменил `getUi()`, `KEEPER_DIALOGUES` — `ui.dialogues`); `fontFamily` и форматтеры остались в `ui/strings.ts`.
- M2.5: стены комнат теперь статические коллайдеры (герой и крысы не проходят сквозь клетки `#`), `physics.world.bounds` расширены на всю комнату; для дефолтных комнат движение героя упирается в те же границы, что и раньше.
- M2.5: старые производные `public/assets/art/*.png` и `tools/art/derive.mjs` удалены; вместо них в `public/assets/art/` лежит только собственный тайлшит `own-tiles.png` (генерируется `tools/art/generate-own-sheet.mjs`), а 14 Kenney-ролей собираются из `tilemap_packed.png` в рантайме (см. Removed/Added). `docs/assets.md`, `docs/architecture.md` и `docs/testing.md` описывают новый пайплайн; в `tsconfig.json` включён `resolveJsonModule`.
- M2: герои, тавернщик, крысы, огненный шар, полы, стены, стойка, дверь и лестница теперь CC0-графика Kenney Tiny Dungeon вместо процедурных плейсхолдеров; собственные эффекты (тень, дуга удара, иконки) остались кодом.
- M2: размеры и отступы под CC0 — крыса 16×16 (`RAT.originY 0.8`, `bodyOffsetY 26`, `hpBarOffsetY 46`), дверь и лестница 16×16 (48×48), стойка 80×16 (`TAVERN.counter` 240×48, центр (784, 266)), хпбар героя `KNIGHT.hpBarOffsetY 48`, маркер тавернщика `TAVERN.keeperMarkerOffsetY 60` (вместо 84), превью героя на выборе ×3 (`SELECT_SCREEN.previewScale 3`, `previewOffsetY −80`). Баланс не менялся.
- M2.5: фаербол заменён собственным тайлом `fireball` (`r0c0` в отдельном тайлшите `public/assets/art/own-tiles.png`, 4×4 тайла, 16×16 → 48×48, поворот по направлению полёта) — тайл Kenney `r2c5`, который на деле оказался флагом/факелом на стене, больше не используется; в `content.art` снова все 15 ролей, и у каждой роли теперь своё поле `sheet: "kenney" | "own"` (`ArtSpec.sheet`, по умолчанию `defaultArtSheet(role)`: `fireball` → `own`, остальные → `kenney`); `parseContent` проверяет `sheet` и границы тайлов по выбранному листу; в левом меню вкладки «Спрайты» оба тайлшита показаны независимыми аккордеонами (`<details>`, оба могут быть открыты одновременно): «Kenney Tiny Dungeon (12×11)» и «Свой own-tiles.png (4×4)»; клик по тайлу в листе назначает роли `sheet` и `tile`, активный тайл подсвечен, текущий лист помечен бейджем «выбран».
- `R` и клик на экране поражения теперь перезапускают забег с **тем же** героем (`scene.restart({ character })`); сменить героя можно клавишей `Esc` в любой момент. Раньше `R` сбрасывал всё, включая выбор героя.
- `createGame.ts` регистрирует сцены `[SelectScene, GameScene]`; точка входа — экран выбора героя.
- `ArenaScene` заменена на `GameScene` (ключ сцены — `Game`, dev-хэндл: `window.__KNIGHT_QUEST__.scene.getScene('Game')`).
- Слизни заменены крысами: `entities/Rat.ts`, `TEXTURES.rat`, константы `RAT`, раскладка `TAVERN`/`BASEMENT` вместо `STARTER_*`; «Врагов осталось» в HUD заменено целями квеста.
- `DEPTHS` в `constants.ts` — единые полосы глубины для хпбаров (900), HUD (1000), toast (1100), баннера (1400), диалога (1500) и оверлея финала (2000).

### Removed

- M2.5: старые `public/assets/art/*.png` (15 производных PNG M2) и `tools/art/derive.mjs` — заменены сборкой 14 Kenney-ролей из `tilemap_packed.png` по `content/game.json` (`art/tileArt.ts`) и отдельным собственным тайлшитом `public/assets/art/own-tiles.png` (генерируется `tools/art/generate-own-sheet.mjs`).

### Fixed

- Крысы снова наносят урон при касании: колбэк `handleContact` перенесён в коллайдер «крыса–рыцарь» (отдельный `overlap` не срабатывал, потому что коллайдер расталкивал тела раньше). Бездействующий рыцарь в подвале теряет 15 HP раз в ~0,75–0,8 с и погибает за ~6–7 с; активно отмахивающийся игрок успевает убить всех трёх крыс без урона.
- Крысы больше не отталкивают рыцаря по комнате (`Knight.body.pushable = false`): они упираются в него и кусают на месте.

## [0.1.0] — 2026-12-23

### Added

- Инициализирован git-репозиторий (ветка `main`).
- Каркас проекта: Phaser 3.90.0, TypeScript 5.9.3 (strict), Vite 8.4.5, Vitest 5.1.2, ESLint 10 + Prettier, jsfxr.
- Стартовая играбельная арена: комната 16×11 с 3/4-стенами и Y-сортировкой, рыцарь (WASD + прицел мышью + удар ЛКМ по сектору), три слизня, здоровье, счётчик врагов, экраны победы/поражения, рестарт по `R` или клику.
- Процедурные плейсхолдер-текстуры: пол, стена, тень, рыцарь, слизень, дуга удара.
- Чистая боевая логика `src/game/systems/combat.ts` и 13 юнит-тестов к ней.
- Отладочный хэндл `window.__KNIGHT_QUEST__` в dev-режиме (в production отсутствует) и автоматизированная проверка игры в браузере (движение, удар, победа, поражение, рестарт).
- Production-сборка проверена в `preview`: относительные пути ассетов, favicon, консоль без ошибок.
- Вендорен CC0-пак Kenney Tiny Dungeon (`public/assets/vendor/kenney-tiny-dungeon/`).
- Документация: `AGENTS.md`, `README.md`, `docs/index.md`, дизайн, архитектура, roadmap, workflow, тестирование, инструменты, ассеты, журнал ответов и ADR.
- Агентская система: 7 правил, 6 ролей, 6 скиллов, 4 шаблона в `docs/ai/`.
- Установлены системные open-source инструменты через winget: ImageMagick 7.1.2, Tiled 1.12.2, Pixelorama 1.2.4, FFmpeg 9.1. GIMP отложен: загрузка с зеркала ~9 КБ/с (подробности в `docs/tooling.md` §3.5).
