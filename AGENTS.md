# AGENTS.md — точка входа для ИИ-агентов

**Knight Quest** (рабочее название) — браузерная 2D-игра с видом 3/4: на экране выбора героя выбирается один из четырёх бойцов (рыцарь с мечом и щитом, двуручник, плут с кинжалами, маг с огненным шаром), который исследует таверну и подвал и рубит крыс.
Стек: **Phaser 3.90 + TypeScript 5.9 (strict) + Vite 8**, тесты Vitest, линтер ESLint + Prettier.

Этот файл читается первым. Остальную документацию подключай по необходимости, а не целиком.

## Быстрый старт

```powershell
npm.cmd install            # зависимости (в PowerShell используй npm.cmd, если npm.ps1 заблокирован)
npm.cmd run dev            # dev-сервер: http://localhost:5173
npm.cmd run check          # typecheck + lint + test + build — обязательная проверка перед коммитом
```

## Что читать перед работой

1. `docs/ai/rules/core.md` — обязательные правила работы.
2. `docs/game-design.md` — что за игра, управление, рамки первого среза.
3. `docs/architecture.md` — как устроен код и куда что добавлять.
4. `docs/workflow.md` — цикл задачи, коммиты, Definition of Done.
5. `docs/roadmap.md` — этапы и текущий приоритет.

Дальше по области: правила — `docs/ai/rules/`, роли — `docs/ai/roles/`, пошаговые процедуры (скиллы) — `docs/ai/skills/*/SKILL.md`, шаблоны — `docs/ai/templates/`.
Ответы пользователя и принятые допущения — `docs/answers.md`; история решений — `docs/decisions/`; инструменты — `docs/tooling.md`; ассеты — `docs/assets.md`.

## Железные правила (кратко)

- **Язык:** документация, планы и отчёты — на русском; код, идентификаторы, комментарии в коде и коммиты — на английском.
- **Скоуп:** делай только то, что нужно для задачи; улучшения «на будущее» — в `docs/roadmap.md`, а не в код.
- **Проверка:** перед коммитом `npm.cmd run check` должен проходить без ошибок; поведение игры проверяй в браузере (см. `docs/ai/skills/playtest/SKILL.md`).
- **Документация = код:** изменил поведение, управление, структуру или инструменты — обнови соответствующий документ и `CHANGELOG.md` в том же коммите.
- **Вопросы и допущения:** ответы пользователя и принятые допущения фиксируй в `docs/answers.md`; значимые технические решения — отдельным ADR в `docs/decisions/`.
- **Ассеты:** только CC0 / явно совместимые лицензии; каждую единицу ассетов заноси в реестр `docs/assets.md` (автор, лицензия, ссылка, файлы).
- **Чистота:** не коммить `node_modules/`, `dist/`, `*.log`, `.env`, временные файлы. Секреты и токены не попадают в репозиторий и в документацию.
- **Git:** маленькие коммиты после каждой работающей итерации, Conventional Commits (`feat(room): ...`). Без явной просьбы не делай `push`, `reset --hard`, `rebase` и не переписывай чужую историю.
- **Чужое не ломай:** не удаляй и не переписывай существующие файлы и правки без понимания их назначения.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm.cmd run dev` | Dev-сервер Vite с HMR на `http://localhost:5173`; редактор контента — `http://localhost:5173/?editor`. |
| `npm.cmd run build` | `tsc --noEmit` + production-сборка в `dist/`. |
| `npm.cmd run preview` | Локальный просмотр production-сборки. |
| `npm.cmd run typecheck` | Проверка типов TypeScript. |
| `npm.cmd run lint` | ESLint. |
| `npm.cmd run test` / `test:watch` | Юнит-тесты Vitest (один прогон / watch). |
| `npm.cmd run format` / `format:check` | Prettier: отформатировать / проверить. |
| `npm.cmd run check` | `typecheck` → `lint` → `test` → `build`. |

## Карта репозитория

```
src/main.ts                 вход: стили + игра или (dev, ?editor) редактор контента
src/editor/                 dev-only редактор контента: main.ts, panels.ts, preview.ts, dom.ts, context.ts, editor.css
src/game/content/           game.json (баланс, комнаты, арт, тексты) + types.ts + index.ts (getContent/setContent)
src/game/constants.ts       раскладка/геометрия: VIEW, TILE, ROOM, DEPTHS, CHARACTER_IDS, KNIGHT/RAT (тела, origin, хпбары), SELECT_SCREEN
src/game/createGame.ts      конфиг Phaser (сцены: PreloadScene → SelectScene → GameScene)
src/game/art/tileArt.ts     SHEETS (kenney 12×11 + own 4×4), ART_RULES, buildRoleCanvas, createArtTextures, loadTileSheets (лист роли — из content.art[role].sheet)
src/game/art/textures.ts    TEXTURES + собственные эффекты (тень, дуга, иконки)
src/game/sfx.ts             SFX, SFX_VOLUME, playSfx (4 звука; OGG грузит PreloadScene)
src/game/scenes/SelectScene.ts выбор героя: 4 карточки, клик или клавиши 1–4
src/game/scenes/PreloadScene.ts загрузка двух тайлшитов (Kenney + own-tiles) и 4 OGG, сборка 15 текстур из content.art и эффектов → Select
src/game/scenes/GameScene.ts  сцена игры: таверна и подвал по content.rooms, квест, бой, HUD
src/game/entities/          Knight (герой по id), Rat (спрайты с физикой и хпбарами)
src/game/systems/           чистая логика без Phaser (combat.ts, characters.ts, health.ts, quest.ts, content.ts, device.ts + тесты)
src/game/ui/                DialogueBox.ts, HealthBar.ts, MobileControls.ts (тач-оверлей), strings.ts (getUi() из content.texts + EDITOR)
public/assets/art/own-tiles.png  собственный тайлшит 64×64 (4×4 тайла 16×16, r0c0 = фаербол), грузится игрой
public/assets/sfx/          4 OGG из jsfxr (ключи = имена файлов)
public/assets/vendor/       kenney-tiny-dungeon — исходный CC0-пак (tilemap_packed.png 12×11 используется в рантайме)
tools/art/generate-own-sheet.mjs  генерация своего тайлшита own-tiles.png (чистый Node: zlib + CRC32)
tools/sfx/                  пресеты *.sfxr.json и generate.mjs (jsfxr + FFmpeg → public/assets/sfx)
docs/                       вся проектная и агентская документация
```

Настройки игры (баланс, комнаты, спрайты, тексты) меняются в `src/game/content/game.json` или в dev-редакторе `http://localhost:5173/?editor`; `docs/architecture.md` §3.10.

## Определение готовности (Definition of Done)

- [ ] Задача решена и не выходит за согласованный скоуп.
- [ ] `npm.cmd run check` зелёный; новая логика покрыта тестами там, где это возможно без Phaser.
- [ ] Игра запущена и проверена вручную по чек-листу плейтеста; в отчёте — что именно проверено.
- [ ] Обновлены затронутые документы и `CHANGELOG.md`; решения и допущения записаны.
- [ ] Изменения закоммичены (один или несколько осмысленных коммитов).

## Если чего-то не хватает

- Требование неоднозначно и влияет на дизайн или архитектуру → задай пользователю 1–3 конкретных вопроса с вариантами и рекомендацией, ответ запиши в `docs/answers.md`.
- Вопрос мелкий и обратимый → прими разумное допущение и запиши его в `docs/answers.md` (раздел «Допущения»).
- Нужна новая зависимость или инструмент → обоснуй в `docs/tooling.md` и, если решение архитектурное, в `docs/decisions/`.
