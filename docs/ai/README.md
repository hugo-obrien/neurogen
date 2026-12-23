# Агентская система проекта

Здесь лежат «рабочие инструменты» ИИ-агента: правила, роли, скиллы (пошаговые процедуры), шаблоны и промпты. Всё написано так, чтобы новый агент без истории чата мог открыть `AGENTS.md`, пройти по ссылкам и работать в том же стиле.

## Из чего состоит

| Слой | Что это | Когда читать |
| --- | --- | --- |
| **Правила** (`rules/`) | Жёсткие договорённости, действуют всегда | Перед любой задачей — минимум `core.md` |
| **Роли** (`roles/`) | «Шляпы»: миссия, обязанности, артефакты, чек-лист | При входе в новую роль или этап задачи |
| **Скиллы** (`skills/*/SKILL.md`) | Пошаговая процедура для типовой задачи | Перед задачей соответствующего типа |
| **Шаблоны** (`templates/`) | Пустые формы для документов | Когда создаёшь задачу, ADR, отчёт, баг |
| **Промпты** (`prompts/`) | Готовые формулировки для пользователя → агенту | Когда пользователь ставит задачу или просит ревью |
| **Журналы** (`docs/answers.md`, `docs/decisions/`, `CHANGELOG.md`) | Память проекта: ответы, допущения, решения, изменения | Перед задачей и после неё |

## Реестр

### Правила

| Файл | О чём |
| --- | --- |
| [`rules/core.md`](rules/core.md) | Главные правила: язык, скоуп, проверка, вопросы, отчётность |
| [`rules/code-style.md`](rules/code-style.md) | Стиль TypeScript/Phaser, структура модулей, тесты |
| [`rules/git-and-commits.md`](rules/git-and-commits.md) | Ветки, Conventional Commits, чистота репозитория |
| [`rules/scope-and-dod.md`](rules/scope-and-dod.md) | Вертикальные срезы, критерии приёмки, Definition of Done |
| [`rules/assets-and-licenses.md`](rules/assets-and-licenses.md) | Лицензии, реестр ассетов, требования к графике и звуку |
| [`rules/docs-and-language.md`](rules/docs-and-language.md) | Язык документации и кода, актуальность, ADR |
| [`rules/security-and-secrets.md`](rules/security-and-secrets.md) | Секреты, зависимости, внешние ссылки и скачивания |

### Роли

| Роль | Файл | Основной выход |
| --- | --- | --- |
| Продюсер / оркестратор | [`roles/producer.md`](roles/producer.md) | План задачи, границы, итоговый отчёт |
| Гейм-дизайнер | [`roles/game-designer.md`](roles/game-designer.md) | Критерии приёмки, правки `game-design.md` |
| Геймплей-программист | [`roles/gameplay-programmer.md`](roles/gameplay-programmer.md) | Код, тесты, зелёный `check` |
| Технический художник | [`roles/tech-artist.md`](roles/tech-artist.md) | Ассеты, пайплайн, реестр `assets.md` |
| QA-инженер | [`roles/qa-engineer.md`](roles/qa-engineer.md) | Плейтест-отчёт, баг-репорты |
| Код-ревьюер | [`roles/code-reviewer.md`](roles/code-reviewer.md) | Ревью-замечания, вердикт |

### Скиллы

| Скилл | Файл | Когда применять |
| --- | --- | --- |
| Вертикальный срез функции | [`skills/vertical-slice-feature/SKILL.md`](skills/vertical-slice-feature/SKILL.md) | Любая новая возможность или заметное изменение поведения |
| Добавить врага | [`skills/add-enemy/SKILL.md`](skills/add-enemy/SKILL.md) | Новый тип противника |
| Добавить комнату | [`skills/add-room/SKILL.md`](skills/add-room/SKILL.md) | Новая комната, дверь, переход |
| Пайплайн ассетов | [`skills/art-pipeline/SKILL.md`](skills/art-pipeline/SKILL.md) | Замена плейсхолдеров на CC0/AI-графику, звук |
| Плейтест | [`skills/playtest/SKILL.md`](skills/playtest/SKILL.md) | Перед коммитом изменений поведения и в конце этапа |
| Релизная проверка | [`skills/release-check/SKILL.md`](skills/release-check/SKILL.md) | Сборка и публикация версии |

### Шаблоны и промпты

| Файл | Назначение |
| --- | --- |
| [`templates/task.md`](templates/task.md) | Постановка задачи агенту |
| [`templates/adr.md`](templates/adr.md) | Архитектурное решение |
| [`templates/playtest-report.md`](templates/playtest-report.md) | Отчёт о плейтесте |
| [`templates/bug-report.md`](templates/bug-report.md) | Баг-репорт |
| [`templates/handoff.md`](templates/handoff.md) | Итоговый отчёт агента пользователю |
| [`prompts/feature-request.md`](prompts/feature-request.md) | Готовый промпт «сделай фичу» |
| [`prompts/code-review.md`](prompts/code-review.md) | Готовый промпт «проверь изменения» |

## Как устроен скилл

Каждый скилл — папка с одним файлом `SKILL.md`:

```markdown
# <Название>
- Когда использовать / Входы / Результат
## Шаги
## Критерии готовности
## Частые ошибки
## Связанные документы
```

Перед задачей данного типа скилл читается целиком и шаги выполняются по порядку; отклонения фиксируются в отчёте.

## Как добавить новый элемент

1. Скопируй подходящий шаблон или существующий файл того же типа.
2. Заполни по-русски, для кода используй английские идентификаторы.
3. Добавь строку в реестр выше; если изменилось «железное правило» — обнови `AGENTS.md`.
4. Обнови `CHANGELOG.md`.

> Примечание: скиллы лежат в `docs/ai/skills/`, а не в служебной папке конкретного агента, чтобы быть общими для любых ИИ-инструментов. Агент читает нужный `SKILL.md` по ссылке из этого реестра.
