# Правило: git и коммиты

- **Область действия:** все изменения в репозитории.

## Ветки

- `main` — всегда рабочая: `npm.cmd run check` зелёный, игра запускается.
- Крупные задачи — короткоживущие ветки от `main`: `feat/<topic>`, `fix/<topic>`, `art/<topic>`, `docs/<topic>`, `chore/<topic>`.
- После завершения ветка сливается в `main` (fast-forward или обычный merge — как удобнее); без явной просьбы не пушим в `origin`.

## Сообщения коммитов

Формат Conventional Commits, язык — английский, повелительное наклонение, первая строка до ~72 символов:

```
<type>(<scope>): <summary>
```

| Тип | Назначение | Пример |
| --- | --- | --- |
| `feat` | новая возможность | `feat(rooms): add locked doors and room transitions` |
| `fix` | исправление | `fix(combat): stop dead slimes from dealing contact damage` |
| `balance` | числа баланса | `balance(knight): raise attack cooldown to 320 ms` |
| `art` | графика, звук | `art(sprites): replace slime placeholder with CC0 sprite` |
| `docs` | документация | `docs(agents): add add-enemy skill` |
| `test` | тесты | `test(combat): cover cone border cases` |
| `refactor` | без изменения поведения | `refactor(art): extract texture keys into TEXTURES` |
| `chore` | зависимости, конфиги, инструменты | `chore(deps): add jsfxr for retro sound effects` |
| `build` | сборка, деплой | `build(vite): set relative base for static hosting` |
| `ci` | CI/CD-конфигурация (workflows) | `ci(pages): add guarded GitHub Pages deploy workflow` |

Scope — по модулю/теме: `combat`, `rooms`, `ui`, `art`, `agents`, `docs`, `deps`, `audio`, `balance`. Тело коммита (по желанию) объясняет **зачем**, а не дублирует diff.

## Размер и содержание коммита

- Один коммит — одна логическая единица (фича + её тесты + её документация + запись в `CHANGELOG.md`).
- Не смешивай в одном коммите рефакторинг и изменение поведения.
- Перед коммитом: `git status` и `git diff --staged` — убедись, что не попало лишнее.

## Что не коммитим

`node_modules/`, `dist/`, `coverage/`, `*.log`, `.env*` (кроме `.env.example`), временные файлы, локальные настройки IDE, скачанные архивы. Секреты — никогда (см. `security-and-secrets.md`).

## Если проверка упала

- Не коммить с `--no-verify` и не отключай правила, чтобы «прошло».
- Исправь причину; если тест устарел из-за намеренного изменения поведения — обнови тест в том же коммите и поясни это в отчёте.

## Запрещено без явной просьбы пользователя

`git push`, `git reset --hard`, `git rebase` опубликованных веток, `git commit --amend` уже запушенных коммитов, удаление веток и файлов, переписывание истории.

## Теги

Релизные версии — аннотированные теги `vMAJOR.MINOR.PATCH` по SemVer (например, `v1.0.0`); версия в `package.json` и `CHANGELOG.md` совпадает с тегом.
