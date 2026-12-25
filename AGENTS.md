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
| `npm.cmd run dev` | Dev-сервер Vite с HMR на `http://localhost:5173`. |
| `npm.cmd run build` | `tsc --noEmit` + production-сборка в `dist/`. |
| `npm.cmd run preview` | Локальный просмотр production-сборки. |
| `npm.cmd run typecheck` | Проверка типов TypeScript. |
| `npm.cmd run lint` | ESLint. |
| `npm.cmd run test` / `test:watch` | Юнит-тесты Vitest (один прогон / watch). |
| `npm.cmd run format` / `format:check` | Prettier: отформатировать / проверить. |
| `npm.cmd run check` | `typecheck` → `lint` → `test` → `build`. |

## Карта репозитория

```
src/main.ts                 вход: стили + createGame('game')
src/game/constants.ts       все настройки, раскладка комнаты, TAVERN/BASEMENT, KNIGHT/RAT, CHARACTERS, FIREBALL, SELECT_SCREEN
src/game/createGame.ts      конфиг Phaser (сцены: PreloadScene → SelectScene → GameScene)
src/game/art/textures.ts   TEXTURES, CC0_TEXTURES, ART_BASE + собственные эффекты (тень, дуга, иконки)
src/game/sfx.ts             SFX, SFX_VOLUME, playSfx (4 звука; OGG грузит PreloadScene)
src/game/scenes/SelectScene.ts выбор героя: 4 карточки, клик или клавиши 1–4
src/game/scenes/PreloadScene.ts загрузка 15 CC0 PNG + 4 OGG, создание эффектов → Select
src/game/scenes/GameScene.ts  сцена игры: экраны «таверна» и «подвал», квест, бой (сектор и огненный шар), HUD
src/game/entities/          Knight (герой по id), Rat (спрайты с физикой и хпбарами)
src/game/systems/           чистая логика без Phaser (combat.ts, characters.ts, health.ts, quest.ts + тесты)
src/game/art/               textures.ts (ключи и собственные эффекты); CC0-спрайты — в public/assets/art
src/game/ui/                DialogueBox.ts, HealthBar.ts, strings.ts (все тексты)
public/assets/art/          15 производных CC0 PNG из Kenney Tiny Dungeon (ключи = имена файлов)
public/assets/sfx/          4 OGG из jsfxr (ключи = имена файлов)
public/assets/vendor/       kenney-tiny-dungeon — исходный CC0-пак
tools/art/derive.mjs        нарезка public/assets/art (ImageMagick)
tools/sfx/                  пресеты *.sfxr.json и generate.mjs (jsfxr + FFmpeg → public/assets/sfx)
docs/                       вся проектная и агентская документация
```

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
