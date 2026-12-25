# Карта документации

Всё, что нужно знать о проекте Knight Quest: людям — для понимания и игры, агентам — для работы по правилам.

## Быстрый старт

| Документ | О чём |
| --- | --- |
| [`../README.md`](../README.md) | Что это за проект, установка, команды, управление |
| [`../AGENTS.md`](../AGENTS.md) | Точка входа для ИИ-агента: команды, правила, карта репозитория |
| [`../CHANGELOG.md`](../CHANGELOG.md) | История изменений по версиям |

## Продукт и процесс

| Документ | О чём |
| --- | --- |
| [`game-design.md`](game-design.md) | Концепция, столпы, управление, герои и боевая система, огненный шар, комнаты, рамки среза, арт-дирекшн |
| [`roadmap.md`](roadmap.md) | Этапы M0–M5, чек-листы, критерии выхода; текущий приоритет |
| [`answers.md`](answers.md) | Ответы пользователя, допущения по умолчанию, открытые вопросы |
| [`workflow.md`](workflow.md) | Цикл задачи, git, матрица «что менять → что обновить», DoR/DoD, формат отчёта |
| [`testing.md`](testing.md) | Уровни проверки, юнит-тесты, плейтест, чек-лист игры и dev-редактора `?editor` |
| [`decisions/README.md`](decisions/README.md) | Реестр ADR; [0001 стек](decisions/0001-tech-stack.md), [0002 пайплайн графики](decisions/0002-placeholder-first-art.md), [0003 инструменты](decisions/0003-tooling-winget.md), [0004 рендеринг 3/4](decisions/0004-three-quarter-view-rendering.md), [0005 проприетарная лицензия](decisions/0005-proprietary-license.md), [0006 выбор героя](decisions/0006-character-select.md), [0007 контент-редактор](decisions/0007-content-editor.md), [0008 мобильное управление](decisions/0008-mobile-controls.md) |

## Техническая документация

| Документ | О чём |
| --- | --- |
| [`architecture.md`](architecture.md) | Устройство кода, сцены `Preload`/`Select`/`Game`, поток выполнения, контент и dev-редактор `?editor`, координаты и 3/4-рендеринг, боевая математика, план развития |
| [`tooling.md`](tooling.md) | Анализ инструментов, npm-зависимости, установленные системные инструменты, пути и команды |
| [`assets.md`](assets.md) | Пайплайн ассетов (CC0-роли из тайлшита по JSON → AI), реестр, лицензии, спецификации, звук |
| [`deployment.md`](deployment.md) | GitHub Actions, CI, деплой на GitHub Pages (статус и как включить), альтернативы, облачная разработка с OpenCode |

## Агентская система (`docs/ai/`)

| Документ | О чём |
| --- | --- |
| [`ai/README.md`](ai/README.md) | Как устроены правила, роли, скиллы, шаблоны и промпты; полный реестр |
| [`ai/rules/core.md`](ai/rules/core.md) | Главные правила (начинать отсюда) |
| [`ai/rules/`](ai/rules/) | Стиль кода, git, скоуп и DoD, ассеты и лицензии, документация и язык, безопасность |
| [`ai/roles/`](ai/roles/) | Продюсер, гейм-дизайнер, геймплей-программист, теххудожник, QA, код-ревьюер |
| [`ai/skills/`](ai/skills/) | Вертикальный срез, добавить врага, добавить комнату, пайплайн ассетов, плейтест, релизная проверка |
| [`ai/templates/`](ai/templates/) | Задача, ADR, плейтест-отчёт, баг-репорт, отчёт агента |
| [`ai/prompts/`](ai/prompts/) | Готовые промпты: запрос фичи и код-ревью |

## Кому что читать

- **Пользователю:** `README.md` → `game-design.md` → `roadmap.md` → `answers.md` (открытые вопросы).
- **Новому агенту:** `AGENTS.md` → `ai/rules/core.md` → `architecture.md` → `workflow.md` → скилл под задачу.
- **Художнику/звуковику:** `assets.md` → `ai/skills/art-pipeline/SKILL.md` → `tooling.md`.
- **QA:** `testing.md` → `ai/skills/playtest/SKILL.md` → `ai/templates/playtest-report.md`.
