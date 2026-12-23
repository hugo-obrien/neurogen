# Деплой и CI

- **Версия:** 0.1 (2026-12-23)
- **Коротко:** настройки для GitHub Pages готовы, но **включить деплой сейчас нельзя**: репозиторий приватный, а аккаунт на бесплатном плане GitHub. Workflow проверяет доступность Pages и пропускает публикацию, пока Pages не включён (см. §2–3).

## 1. Текущий статус (проверено 2026-12-23)

| Факт | Значение |
| --- | --- |
| Репозиторий | `hugo-obrien/neurogen`, **private** |
| План аккаунта | GitHub **Free** |
| GitHub Pages в репозитории | не включён (`has_pages = false`, `GET /repos/.../pages` → 404) |
| Сайт `https://hugo-obrien.github.io/neurogen/` | 404 (ещё не публиковался) |

Причина: по правилам GitHub **GitHub Pages доступен в публичных репозиториях на GitHub Free, а в приватных — только на GitHub Pro, Team, Enterprise Cloud или Enterprise Server** ([About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)). Пока репозиторий приватный и план Free, включить Pages невозможно — ни через настройки, ни через API.

Поэтому в репозиторий добавлены **готовые workflow** и этот документ: как только Pages станет доступен и будет включён, деплой заработает без правок кода.

## 2. Что добавлено

| Файл | Назначение |
| --- | --- |
| `.github/workflows/pages.yml` | Проверка, сборка и деплой на GitHub Pages при push в `main` и вручную (`workflow_dispatch`). |
| `.github/workflows/ci.yml` | Проверка pull request'ов: `npm ci` + `npm run check` (typecheck → lint → тесты → build). |
| `docs/deployment.md` | Этот документ. |
| `vite.config.ts` | Уже было: `base: './'` — сборка использует относительные пути и работает из подкаталога `/neurogen/`. |

### Как устроен `pages.yml`

1. **Job `build`**: checkout → Node.js 22 (`actions/setup-node@v7`, кэш npm) → `npm ci` → `npm run check` (включая production-сборку в `dist/`).
2. **Проверка доступности Pages**: запрос `GET /repos/{owner}/{repo}/pages` с токеном workflow (`pages: write`). Деплой продолжается, только если Pages включён и источник публикации — **GitHub Actions** (`build_type: "workflow"`). Иначе шаг пишет notice и итог в Summary, а job `deploy` пропускается — workflow остаётся зелёным.
3. **Job `deploy`** (только при `ready == true`): `actions/configure-pages@v6` → `actions/upload-pages-artifact@v5` (`path: ./dist`) → `actions/deploy-pages@v5` в окружении `github-pages`.

Используются актуальные на 2026-12-23 мажорные версии официальных actions: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`.

## 3. Как включить деплой

**Шаг 1. Сделать Pages доступным (выбрать один вариант):**

- **Вариант А (бесплатно):** сделать репозиторий публичным — GitHub → репозиторий → **Settings → General → Danger Zone → Change visibility → Make public**. Код и ассеты станут видны всем; для открытого учебного проекта это обычно приемлемо. Проверьте, нет ли в истории секретов.
- **Вариант Б:** оформить **GitHub Pro** (или Team/Enterprise) — репозиторий останется приватным.

**Шаг 2. Включить Pages с источником «GitHub Actions»:**

- GitHub → репозиторий → **Settings → Pages → Build and deployment → Source → GitHub Actions**. (Не «Deploy from a branch» — при ветке-источнике workflow пропустит деплой, так как `build_type` будет `legacy`.)
- Сохранять какой-либо workflow не нужно; достаточно выбрать источник.

**Шаг 3. Запустить:**

- `git push` в `main` — workflow `Deploy to GitHub Pages` запустится автоматически; или
- вручную: **Actions → Deploy to GitHub Pages → Run workflow**.

**Шаг 4. Проверить:**

- workflow зелёный, job `Deploy` выполнен, в Summary есть ссылка на сайт;
- игра открывается по адресу **https://hugo-obrien.github.io/neurogen/** (project site: `<owner>.github.io/<repo>/`);
- в devtools нет ошибок, звук/управление работают.

После включения Pages повторный push в `main` будет автоматически публиковать свежую сборку. Одновременные деплои не запускаются (`concurrency: pages`, `cancel-in-progress: false`).

## 4. Если репозиторий должен остаться приватным и бесплатным

GitHub Pages не подойдёт; статическую сборку `dist/` можно публиковать на бесплатных тарифах, которые разрешают приватные репозитории:

- **itch.io** — HTML5-игра (zip с содержимым `dist/`), бесплатно и без публикации исходников;
- **Cloudflare Pages**, **Netlify**, **Vercel** — подключают приватный GitHub-репозиторий и собирают `npm run build` / каталог `dist/`.

Эти варианты не настраивались: нужны аккаунты и авторизация на стороне пользователя. Скажите, если выбрать один из них, — подготовлю инструкцию или конфиг.

## 5. Локальная проверка сборки

```powershell
npm.cmd run check        # typecheck + lint + test + build
npm.cmd run preview      # http://localhost:4173 — production-сборка
```

В `dist/` пути к скриптам, стилям и favicon относительные (`./assets/...`, `./favicon.svg`), поэтому сборка работает и из корня домена, и из подкаталога `/neurogen/`.

## 6. CI для pull request'ов

`.github/workflows/ci.yml` запускается на `pull_request` и вручную (`workflow_dispatch`): `npm ci` + `npm run check` на Node.js 22. Нужен, чтобы проверять ветки до слияния в `main`; push в `main` дополнительно проверяется в `pages.yml`.

## 7. Облачная разработка с OpenCode (справка)

Вопрос: можно ли настроить OpenCode так, чтобы он работал в облаке напрямую с GitHub-репозиторием, а не только на локальной машине. По документации OpenCode V2 (состояние на 2026-12-23) есть несколько путей:

| Путь | Что это | Когда подходит | Ограничения |
| --- | --- | --- | --- |
| **OpenCode в GitHub Actions** (`opencode run`) | В workflow на раннере GitHub ставится OpenCode CLI и выполняется `opencode run "<промпт>"` в чекауте репозитория; ключ провайдера — в GitHub Secrets. Результат (ветка, PR, комментарий) публикуется через `git`/`gh`. | Автоматические задачи по репозиторию без своей машины: ревью PR, фиксы по issue, регламентные проверки. | Нужно написать workflow и добавить секреты; каждый запуск тратит минуты Actions и токены модели. `opencode run` документирован в V2 как режим для CI. |
| **Удалённый сервер OpenCode** | `opencode serve --hostname 0.0.0.0 --port 4096` (есть Docker-образ `ghcr.io/anomalyco/opencode:<version>`) на VPS/облачной ВМ/devcontainer; репозиторий клонируется туда из GitHub. Подключение: `opencode --server <url>` или `opencode pair --remote` (туннель OpenTunnel) из локального терминала/приложения. | Полноценная интерактивная работа «в облаке» с любой машины, постоянные сессии. | Нужен сервер (VPS/облако) и его сопровождение; секреты и доступы живут на сервере; трафик моделей идёт с сервера. |
| **Cloudflare Durable Objects SDK** (`@opencode/sdk/workerd`) | Встраивание OpenCode в собственный Worker/Durable Object на Cloudflare. | Разработка собственного облачного продукта/бота на базе OpenCode. | Это SDK для программиста, а не готовая среда «клонируй репозиторий и работай»: локальные файлы и процессы заменены сервисами workerd, нужны плагины/инструменты. |
| **OpenCode Console** | Аккаунт-шлюз: рабочие пространства команды, доступ к моделям, биллинг, бюджеты, политики. | Командная работа, единый биллинг и политики. | Не является облачным рабочим окружением для репозитория: код и агент по-прежнему выполняются там, где запущен OpenCode. |

Важное уточнение про GitHub-интеграцию: страница [opencode.ai/docs/github](https://opencode.ai/docs/github/) (упоминание `/oc` или `/opencode` в комментариях issue/PR, action `anomalyco/opencode/github@latest`, авто-ревью PR, запуск по расписанию) **помечена как документация OpenCode V1**. В актуальном индексе V2-документации (`opencode.ai/docs/llms.txt`) отдельной страницы про GitHub нет, поэтому для V2 следует опираться на `opencode run` в CI и/или удалённый сервер; перед использованием V1-рецепта стоит проверить его актуальность.

Если нужно, могу подготовить в этом репозитории workflow с `opencode run` (например, авто-ревью pull request'ов) — для этого понадобится выбранный провайдер/модель и добавленный вами секрет с API-ключом.
