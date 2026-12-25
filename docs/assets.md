# Ассеты: пайплайн, реестр, лицензии

- **Версия:** 0.7 (2026-12-25)
- **Правила:** `docs/ai/rules/assets-and-licenses.md`; **скилл:** `docs/ai/skills/art-pipeline/SKILL.md`; **инструменты:** `docs/tooling.md`.
- **Текущая стадия:** M2 + M2.5 — 15 ролей-спрайтов описаны в `src/game/content/game.json` (`art`: `{ sheet, tile, tint?, tintAlpha? }`); для каждой роли лист выбирается в редакторе (`kenney` — Kenney Tiny Dungeon 12×11 или `own` — отдельный собственный тайлшит `public/assets/art/own-tiles.png` 4×4, `r0c0` = фаербол, генерируется `tools/art/generate-own-sheet.mjs`). По умолчанию `fireball` — на своём листе, остальные 14 — на Kenney; 4 SFX — `jsfxr`; собственные эффекты (тень, дуга удара, иконки HUD) рисуются кодом; спрайты и точки меняются в dev-редакторе `?editor`; AI-спрайты — M4.

## 1. Три стадии пайплайна

| Стадия | Что используется | Статус | Когда заменяется |
| --- | --- | --- | --- |
| 1. Собственная графика | Свой тайлшит `public/assets/art/own-tiles.png` (64×64, 4×4 тайла 16×16): фаербол `r0c0` грузится в `PreloadScene` и собирается правилом `tile`; эффекты (`src/game/art/textures.ts`, `CanvasTexture`, ×3): тень, дуга удара, иконки ключа и кружки — рисуются кодом | Работает в игре | Не обязательна к замене (эффекты и иконки); фаербол — осознанно свой |
| 2. CC0-паки | Kenney Tiny Dungeon (CC0): `public/assets/vendor/kenney-tiny-dungeon/tilemap_packed.png` (12×11) → 14 текстур-ролей в `PreloadScene` (`art/tileArt.ts`) по `content/game.json` (`art`); тайл и тонирование выбираются в `?editor` → «Спрайты» | Работает в игре | M4: часть → AI-спрайты (если решим) |
| 3. AI-спрайты | Внешний генератор или локальный (ComfyUI/InvokeAI) — решение на M4 | Не начата | — |

Ключи текстур (`TEXTURES` в `art/textures.ts`) — стабильный интерфейс: `floor`, `wall`, `tavern-floor`, `tavern-wall`, `shadow`, `knight`, `greatsword`, `rogue`, `wizard`, `fireball`, `rat`, `keeper`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`, `slash`, `key-icon`, `mug-icon`. Ключи героев совпадают с id из `CHARACTER_IDS` (`TEXTURES[id]`). Все 15 ролей-спрайтов (`ROLE_KEYS` в `content/types.ts`) описаны в `content.art` как `{ sheet, tile, tint?, tintAlpha? }`: `sheet` — `kenney` (лист Kenney 12×11) или `own` (свой лист 4×4); по умолчанию `fireball` — `own`, остальные — `kenney`, но в редакторе лист можно переключить для любой роли. `PreloadScene` грузит оба листа, `createArtTextures()` собирает все 15 текстур по `ART_RULES` (`tile`, `character`, `wall`, `counter`) из листа `spec.sheet`; 4 эффекта (`shadow`, `slash`, `key-icon`, `mug-icon`) создаются в `createEffectTextures()`. Геймплейный код не знает ни путей к файлам, ни координат тайлов. Ключ `slime` удалён в M1 вместе с заменой слизней на крыс (`rat`).

## 2. Реестр ассетов

| ID | Файлы | Автор | Лицензия | Источник | Атрибуция | Добавлено | Примечания |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `kenney-tiny-dungeon` | `public/assets/vendor/kenney-tiny-dungeon/tilemap_packed.png`, `tilemap.png`, `Tilesheet.txt`, `LICENSE.txt`, `SOURCE.md` | Kenney (www.kenney.nl) | CC0 1.0 | https://kenney.nl/assets/tiny-dungeon | не обязательна (указываем) | 2026-12-23, agent | Tiny Dungeon 1.0 (05-07-2022), 130+ ассетов, тайл 16×16; `tilemap_packed.png` 192×176 (12×11 тайлов, без зазоров) — используется игрой в рантайме; `tilemap.png` — с зазорами 1 px (для Tiled) |
| `art-tile-roles` | 14 CanvasTexture в рантайме по умолчанию (`sheet: "kenney"`: `floor`, `wall`, `tavern-floor`, `tavern-wall`, `knight`, `greatsword`, `rogue`, `wizard`, `keeper`, `rat`, `bar-counter`, `door-closed`, `door-open`, `stairs-up`) | Kenney (исходные тайлы), сборка — проект | CC0 1.0 | https://kenney.nl/assets/tiny-dungeon | не обязательна (указываем Kenney) | 2026-12-25, agent (M2.5) | Собираются из `kenney-tiny-dungeon` в `PreloadScene` по `art` из `src/game/content/game.json` (`art/tileArt.ts`): ×3 nearest, правила `tile`/`character`/`wall`/`counter`, тонирование `tint`/`tintAlpha`. Попиксельно совпадают с прежними M2 PNG (0 отличий); старые файлы `public/assets/art/*.png` и `tools/art/derive.mjs` удалены в M2.5. Тайл, лист и цвет редактируются в `?editor` → «Спрайты» (лист можно переключить на `own`) |
| `own-art-tilesheet` | `public/assets/art/own-tiles.png` (64×64, 4×4 тайла 16×16; `r0c0` = фаербол, остальные ячейки прозрачные), генератор `tools/art/generate-own-sheet.mjs` | проект | собственная графика | — | — | 2026-12-25, agent | Отдельный собственный тайлшит: PNG кодируется чистым Node (`zlib`, без зависимостей) из пиксельной сетки 16×16 — голова-шар с белым ядром справа и волнистый огненный хвост слева; палитра `#7a1f14 → #c2410c → #f06a1c → #ffb03a → #ffd166 → #fff6d8`; в игре грузится как ключ `own-tiles` и собирается правилом `tile` ×3 nearest (48×48), поворот по направлению полёта; `content.art.fireball` = `{ sheet: "own", tile: { col: 0, row: 0 } }`; в редакторе — сетка 4×4 с бейджем «свой · r0c0» (лист можно включить для любой роли). Заменил ошибочно выбранный тайл Kenney `r2c5` (флаг/факел на стене). Воспроизводится `node tools/art/generate-own-sheet.mjs` |
| `own-art-effects` | `public/assets/art/own-tiles.png` не используется — код `src/game/art/textures.ts` | проект (код) | собственная графика | — | — | 2026-12-24, agent; обновлено 2026-12-25 | `shadow` (16×6), `slash` (48×48), `key-icon` (12×8), `mug-icon` (10×10) — CanvasTexture ×3, создаются один раз |
| `sfx-jsfxr` | `public/assets/sfx/*.ogg` (4 файла: `sfx-slash`, `sfx-hit`, `sfx-rat-death`, `sfx-player-hurt`) | проект (пресеты), синтез `jsfxr` | собственная генерация / public domain (jsfxr — Unlicense) | пресеты `tools/sfx/*.sfxr.json`, генератор `tools/sfx/generate.mjs` | не требуется | 2026-12-25, agent | OGG Vorbis (`-q:a 5`), длительности 0,19–0,26 с; параметры и громкости — §6 |
| `game-content` | `src/game/content/game.json` (JSON) | проект | собственная (контент игры) | — | — | 2026-12-25, agent (M2.5) | Баланс, комнаты, маппинг 15 ролей (`content.art`: `{ sheet, tile, tint?, tintAlpha? }`; по умолчанию 14 Kenney + `fireball` из своего листа, лист переключается для любой роли) и тексты; валидируется `systems/content.ts::parseContent` (границы тайлов проверяются по `spec.sheet`); редактируется в `?editor` и экспортируется тем же файлом |
| `project-favicon` | `public/favicon.svg` | проект (сгенерировано агентом) | собственная графика | — | — | 2026-12-23, agent | Щит с мечом, SVG, 32×32 viewBox |

Рядом с вендорным паком лежат `LICENSE.txt` и `SOURCE.md` с той же информацией.

### Запланированные ассеты

| Что | Откуда | Этап | Примечания |
| --- | --- | --- | --- |
| Тайлы/карты таверны и подвала (и будущих комнат) | Tiled → JSON | Не раньше data-driven комнат общего вида (M3+) | Сейчас комнаты заданы сеткой `rooms.*.grid` + точками в `game.json` и строятся кодом; `tilemap.png` (зазор 1 px) пригодится для Tiled |
| Дополнительные звуки: шаги, дверь, реплики, награда, музыка таверны | jsfxr / свободные CC0-ассеты / собственный синтез | M3+ | Формат OGG/MP3, громкие пики не выше ~−1 dB, громкость 0.2–0.5 |
| Спрайты/фоны в стиле игры (анимации, портреты, AI-варианты) | AI-генерация + ручная чистка | M4 | Только после решения пользователя; каждый ассет — в журнал AI ниже |

## 3. Технические спецификации

| Объект | Логический размер | Экранный размер (×3) | Точка опоры / примечание |
| --- | --- | --- | --- |
| Пол | 16×16 | 48×48 | Правило `tile`; тайл замощается, `depth = 0`; шахматный оттенок `rooms.*.floorTintAlt` через tint (по умолчанию `#e6d2b8` таверна, `#dde5f2` подвал) |
| Стена | 16×24 | 48×72 | Правило `wall`; `origin (0.5, 1)` в низу клетки; верхняя грань выступает на 24 px; каждая клетка `#` в `grid` даёт спрайт и статический коллайдер 48×48 |
| Герой (`knight`, `greatsword`, `rogue`, `wizard`) | 18×24 | 54×72 | Правило `character`; `originY = 20/24 ≈ 0.833`; арт 16×16 вписан в x=1, y=8 (низ выровнен); хитбокс 28×14 у ступней; хпбар на `y − 48`; на экране выбора превью ×3 (162×216) |
| Огненный шар (`fireball`) | 16×16 | 48×48 | Собственный тайл `r0c0` из `public/assets/art/own-tiles.png`, правило `tile`: голова-шар справа + хвост пламени слева, прозрачный фон; видимая часть ~40×30 px; `rotation = atan2(facing.y, facing.x)` по направлению полёта; летит по `balance.fireball` |
| Тавернщик (`keeper`) | 18×24 | 54×72 | Правило `character`; `originY = 20/24`; стоит в `rooms.tavern.keeper`, без физики; маркер «!»/«?» на `y − rooms.tavern.keeperMarkerOffsetY` (по умолчанию 60) |
| Крыса (`rat`) | 16×16 | 48×48 | Правило `tile`; `originY = 0.8`; хитбокс 24×14 (`bodyOffsetY = 26`); хпбар на `y − 46`; разворот по горизонтали к цели |
| Пол таверны | 16×16 | 48×48 | Роль `tavern-floor` (по умолчанию `r4c1`) |
| Стена таверны | 16×24 | 48×72 | Роль `tavern-wall` (по умолчанию `r3c4` + тонирование `#c48b56`, `tintAlpha 0.45`) |
| Стойка (`bar-counter`) | 80×16 | 240×48 | Правило `counter` (5 копий тайла в ряд); `origin (0.5, 1)` в `counter.y + counter.height / 2`, `depth` = низ; статичный коллайдер `counter.width × counter.height` с центром `(counter.x, counter.y)`; по умолчанию 240×48 в (784, 266), низ 290 |
| Дверь (`door-closed`, `door-open`) | 16×16 | 48×48 | Правило `tile`; `origin (0.5, 1)` в `rooms.tavern.door` (по умолчанию (616, 622)), `depth = y + 4` (поверх стены нижнего ряда) |
| Лестница (`stairs-up`) | 16×16 | 48×48 | Правило `tile`; `origin (0.5, 1)` в `rooms.basement.exit` (по умолчанию (616, 622)), `depth = y + 4` |
| Тень | 16×6 | 48×18 | Эллипс, `alpha 0.35`, `depth = y − 1` |
| Дуга удара (`slash`) | 48×48 | 144×144 | Центр дуги в `(4, 24)` логических px; радиус 28 → 84 px |
| Иконка ключа (`key-icon`) | 12×8 | 36×24 (в HUD 30×20) | HUD-предмет «Ключ от подвала» |
| Иконка кружки (`mug-icon`) | 10×10 | 30×30 | HUD-предмет «Кружка эля» |
| Клетка комнаты | 16×16 | 48×48 | Комната 16×11 клеток = 768×528 px, `world.bounds` — вся комната; координаты и точки — в `rooms` из `game.json` |

Требования: палитра и стиль — `docs/game-design.md` §12; масштаб только целочисленный (×3, nearest, без сглаживания); фон объектных спрайтов прозрачный (тайлы пола/стен — нет); координаты тайлов — в `content/game.json`, не в коде.

## 4. Как использовать Kenney Tiny Dungeon

- **Тайлшит:** `tilemap_packed.png` — 12 колонок × 11 строк тайлов 16×16 без зазоров (индекс `r<row>c<col>`, с нуля; 132 тайла). `tilemap.png` — те же тайлы с зазором 1 px (для Tiled).
- **Сборка текстур:** `src/game/art/tileArt.ts` — `SHEETS` (Kenney 12×11 `kenney-tiles` + свой 4×4 `own-tiles`), `ART_RULES` (роль → правило `tile`/`character`/`wall`/`counter`), `buildRoleCanvas(sheet, rule, spec)` и `createArtTextures(scene, art)` (все 15 ролей в `PreloadScene`; лист берётся из `spec.sheet`). `loadTileSheets()` загружает оба листа для редактора; `buildRoleCanvas` используется и в игре, и в редакторе.
- **Свой тайлшит:** `public/assets/art/own-tiles.png` — 64×64, 4 колонки × 4 строки тайлов 16×16 (1× логический пиксель, как у Kenney); `r0c0` — фаербол, остальные 15 ячеек прозрачные (задел под будущие собственные тайлы). Генерируется `node tools/art/generate-own-sheet.mjs` (чистый Node: `zlib` + CRC32, без зависимостей); чтобы изменить рисунок, поправьте палитру/`flameIntensity` в скрипте и перегенерируйте PNG. В игре файл грузится как `own-tiles`; в редакторе он показан отдельным аккордеоном «Свой own-tiles.png (4×4)» с сеткой 4×4.
- **Как поменять спрайт:** запустите `npm.cmd run dev` → `http://localhost:5173/?editor` → вкладка «Спрайты» → выберите роль; ниже раскройте нужный лист-аккордеон (оба могут быть открыты одновременно) — «Kenney Tiny Dungeon (12×11)» или «Свой own-tiles.png (4×4)» — и кликните тайл (при необходимости включите тонирование `tint`/`tintAlpha`) → «Скачать game.json» → положите файл в `src/game/content/game.json`. Клик по тайлу назначает роли и лист, и тайл; активный тайл подсвечен в аккордеоне, лист текущей роли помечен бейджем «выбран». Ручная правка JSON тоже работает (после правки — «Загрузить JSON» или перезапуск dev-сервера).

| Роль (`content.art`) | Исходник в `tilemap_packed.png` (по умолчанию) | Правило сборки |
| --- | --- | --- |
| `knight` | `r8c0` (рыцарь в полном шлеме) | `character`: 16×16 → слот 18×24 (x=1, y=8) → ×3 |
| `greatsword` | `r8c2` (воин в броне, коричневые волосы) | `character` |
| `rogue` | `r9c3` (капюшон/маска) | `character` |
| `wizard` | `r7c0` (фиолетовая роба, борода) | `character` |
| `keeper` | `r7c2` (лысый бородатый, коричневая туника) | `character` |
| `rat` | `r10c3` (коричневый зверь) | `tile`: 16×16 → ×3 (48×48) |
| `floor` | `r3c1` (сине-серый каменный пол) | `tile` |
| `tavern-floor` | `r4c1` (тёплый песчаный пол) | `tile` |
| `wall` | `r3c4` (сине-серый кирпич) | `wall`: строки 8..15 тайла сверху + полный тайл снизу → 16×24 → ×3 (48×72) |
| `tavern-wall` | `r3c4`, `tint: "#c48b56"`, `tintAlpha: 0.45` | `wall` + тонирование `source-atop` |
| `bar-counter` | `r6c3` (деревянный шкафчик) | `counter`: 5 копий в ряд → 80×16 → ×3 (240×48) |
| `door-closed` | `r3c10` (закрытая дверь) | `tile` (48×48) |
| `door-open` | `r2c10` (проём) | `tile` (48×48) |
| `stairs-up` | `r1c6` (лестница) | `tile` (48×48) |

- **Собственный тайлшит (`own-tiles.png`, 4×4):** `r0c0` — `fireball` (правило `tile`, 16×16 → 48×48, поворот по направлению полёта); остальные ячейки прозрачные и зарезервированы под будущие собственные тайлы. Тайлшит роли задаётся полем `content.art[role].sheet` (`kenney` | `own`); по умолчанию `defaultArtSheet(role)` возвращает `own` для `fireball` и `kenney` для остальных. В левом меню редактора оба листа показаны независимыми аккордеонами (`sheet-kenney` и `sheet-own`, оба могут быть открыты сразу); клик по тайлу в листе назначает роли `sheet` и `tile` этого листа. Валидатор `parseContent` проверяет границы тайла по `spec.sheet`: Kenney — col 0..11, row 0..10; свой — col/row 0..3.
- **Содержимое пака:** тайлы подземелья (полы, кирпичные стены, двери, решётки, сундуки), герои (маг, воин, лучник, рыцарь и др.), монстры, оружие, предметы. Тайл `r2c5` — факел/флаг на стене, поэтому для фаербола он не используется: `fireball` берётся из собственного тайлшита `own-tiles.png` (`r0c0`).
- **Просмотр:** `magick public/assets/vendor/kenney-tiny-dungeon/tilemap_packed.png -filter point -resize 400% preview-4x.png` (во временной папке, не коммитить); для своего листа — `magick public/assets/art/own-tiles.png -filter point -resize 800% own-preview.png`.

## 5. Журнал AI-генерации

Заполняется на этапе M4. Одна строка — один ассет или лист.

| Дата | Ассет (ключ) | Инструмент / модель | Промпт (кратко) | Ручная доработка | Статус |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — |

Правила: только оригинальные образы; без «в стиле <игра/художник>» и узнаваемых персонажей; промпт и инструмент фиксируются; перед интеграцией — чистка (GIMP/Pixelorama) и приведение к логическому пикселю (ImageMagick).

## 6. Звук

- **Генератор:** `node tools/sfx/generate.mjs` — читает `tools/sfx/*.sfxr.json`, синтезирует WAV через JS API `jsfxr` (`SoundEffect(params).generate()`, devDependency, Unlicense) и кодирует FFmpeg в OGG Vorbis (`-c:a libvorbis -q:a 5`) в `public/assets/sfx/`; путь к FFmpeg можно задать в `FFMPEG`.
- **Загрузка:** `PreloadScene` грузит `assets/sfx/<key>.ogg` под ключами `SFX` (`src/game/sfx.ts`); `playSfx(scene, SFX.*)` играет с громкостью из `SFX_VOLUME`.
- **Подключённые звуки (2026-12-25):**

| Ключ / файл | Пресет | Длительность | Громкость | Где играет |
| --- | --- | --- | --- | --- |
| `sfx-slash` | `tools/sfx/sfx-slash.sfxr.json` | 0,23 с | 0.3 | `tryAttack()` — в начале удара/каста (кулдаун ограничивает частоту) |
| `sfx-hit` | `tools/sfx/sfx-hit.sfxr.json` | 0,19 с | 0.45 | ближний бой — один раз на взмах при `hits > 0`; огненный шар — при попадании |
| `sfx-rat-death` | `tools/sfx/sfx-rat-death.sfxr.json` | 0,24 с | 0.45 | `handleRatDied()` — на смерть каждой крысы |
| `sfx-player-hurt` | `tools/sfx/sfx-player-hurt.sfxr.json` | 0,26 с | 0.5 | `handleContact()` — при уроне герою (i-frames 750 мс ограничивают частоту) |

- **Пики:** −1.0…0.0 dB; средняя громкость −14…−10 dB (без резкого высокочастотного писка).
- **Редактор:** звук в `?editor` не редактируется (меняется через пресеты и `sfx.ts`).
- **Позже:** фоновая музыка таверны, шаги, открытие двери, реплики диалога, получение награды.

## 7. Лицензионные итоги

- Код игры: проприетарная лицензия (все права защищены), © 2026 Hugo O'Brien, Vain Labor — см. `LICENSE` и `docs/decisions/0005-proprietary-license.md`.
- `public/assets/vendor/kenney-tiny-dungeon/` (и собираемые из него в рантайме текстуры): CC0 1.0 (исходники Kenney) — можно использовать в личных, образовательных и коммерческих проектах без указания автора; мы указываем автора добровольно.
- `public/assets/sfx/`: сгенерированы `jsfxr` из собственных пресетов проекта (jsfxr — Unlicense/public domain); ограничений на использование нет.
- `src/game/content/game.json`, собственный тайлшит `public/assets/art/own-tiles.png` (фаербол, генератор `tools/art/generate-own-sheet.mjs`), эффекты и иконки в `src/game/art/textures.ts` и `public/favicon.svg` — собственная графика/контент проекта.
- Инструменты (ImageMagick, Tiled, GIMP, FFmpeg, Pixelorama) — см. `docs/tooling.md`; их лицензии не распространяются на созданные с их помощью файлы.
