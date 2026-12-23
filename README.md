# Knight Quest

Браузерная 2D-игра с видом 3/4: рыцарь с мечом бегает по комнатам подземелья и рубит врагов.
Проект строится с помощью агентского ИИ, поэтому половина репозитория — это документация, правила, роли и скиллы для агентов.

> Статус: **M0 — каркас готов**. Играбельная стартовая арена: рыцарь, три слизня, удар мечом по курсору, здоровье, победа/поражение, рестарт.

## Быстрый старт

Требования: Node.js 22+ (проверено на 22.19), npm 11.

```powershell
npm.cmd install
npm.cmd run dev        # http://localhost:5173
```

В PowerShell используйте `npm.cmd`, если выполнение `npm.ps1` заблокировано политикой (`Set-ExecutionPolicy`).

### Управление

| Действие | Клавиши |
| --- | --- |
| Движение | `W` `A` `S` `D` |
| Прицел | мышь |
| Удар мечом | ЛКМ (по направлению от рыцаря к курсору) |
| Начать заново | `R` или клик после окончания боя |

### Скрипты

| Команда | Назначение |
| --- | --- |
| `npm.cmd run dev` | Dev-сервер с горячей перезагрузкой |
| `npm.cmd run build` | Проверка типов + production-сборка в `dist/` |
| `npm.cmd run preview` | Просмотр собранной версии |
| `npm.cmd run test` | Юнит-тесты (Vitest) |
| `npm.cmd run lint` | ESLint |
| `npm.cmd run format` | Форматирование Prettier |
| `npm.cmd run check` | Всё вместе: typecheck → lint → test → build |

## Деплой и CI

- `.github/workflows/ci.yml` — проверки (`npm ci` + `npm run check` на Node.js 22) для pull request'ов.
- `.github/workflows/pages.yml` — проверка, сборка и деплой `dist/` на GitHub Pages при push в `main` или вручную.
- **Сейчас публикация на GitHub Pages недоступна:** репозиторий приватный, а аккаунт на плане GitHub Free (Pages для приватных репозиториев требует GitHub Pro/Team/Enterprise). Workflow проверяет доступность Pages и пропускает деплой, пока Pages не включён.
- Как включить Pages (сделать репозиторий публичным или оформить Pro → Settings → Pages → Source: GitHub Actions), какие есть альтернативы для приватного репозитория и как запускать OpenCode в облаке — см. `docs/deployment.md`.

## Что уже есть

- Phaser 3.90 + TypeScript (strict) + Vite 8, ESLint + Prettier, Vitest.
- Стартовая сцена `ArenaScene`: комната 16×11 клеток, стены с 3/4-перспективой и Y-сортировкой, рыцарь, слизни, бой по сектору, HUD, экраны победы/поражения, рестарт.
- Плейсхолдер-графика рисуется кодом (`src/game/art/placeholders.ts`), чтобы игра работала без бинарных ассетов.
- Вендорен CC0-пак **Kenney Tiny Dungeon** (`public/assets/vendor/kenney-tiny-dungeon/`) — основа для следующего шага с настоящими спрайтами.
- Документация для людей и агентов: см. `docs/index.md`.

## Документация

- `AGENTS.md` — краткая точка входа для ИИ-агентов.
- `docs/index.md` — карта всей документации.
- `docs/game-design.md` — дизайн игры и рамки первого вертикального среза.
- `docs/roadmap.md` — этапы M0–M5.
- `docs/architecture.md` — устройство кода.
- `docs/tooling.md` — какие open-source инструменты зачем нужны и что установлено.
- `docs/assets.md` — пайплайн ассетов и лицензии.
- `docs/answers.md` — ответы заказчика и допущения.
- `docs/ai/` — правила, роли, скиллы, шаблоны для агентской разработки.

## Структура

```
AGENTS.md            вход для агентов
CHANGELOG.md         история изменений
index.html           HTML-оболочка Vite
public/              статика: favicon, ассеты
src/                 исходный код игры
docs/                проектная и агентская документация
```

## Лицензии

- Код игры: лицензия пока не выбрана (см. открытые вопросы в `docs/answers.md`).
- `public/assets/vendor/kenney-tiny-dungeon/` — CC0 1.0, автор Kenney (www.kenney.nl), см. `LICENSE.txt` рядом.
