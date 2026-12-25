# Инструменты и зависимости

- **Версия:** 0.4 (2026-12-25)
- **Статус:** npm-стек установлен; системные инструменты установлены (кроме GIMP — см. §3.5); локальная AI-генерация и тяжёлые редакторы отложены.
- **Правила:** новый инструмент/зависимость → обоснование здесь (и ADR, если решение архитектурное); лицензии ассетов — `docs/assets.md`.

## 1. Как анализировали

Потребности пайплайна игры:

| Задача | Чем закрывается | Статус |
| --- | --- | --- |
| Сборка, типы, тесты, линт | Node.js 22 + Vite + TypeScript + Vitest + ESLint + Prettier | Установлено (npm) |
| Игровой движок | Phaser 3.90 (требование пользователя — Phaser 3) | Установлено (npm) |
| Плейсхолдер-графика до появления ассетов | Код: `CanvasTexture` в `src/game/art/textures.ts` (остались только тень, дуга удара, иконки) | Работает |
| Пиксель-арт: спрайты, анимации, спрайт-листы | **Pixelorama** (MIT) | Установлено |
| Карты комнат | **Tiled** (GPL-2.0-or-later) → JSON → Phaser Tilemap | Установлено (в M2/M2.5 не используется: комнаты заданы сеткой в `content/game.json`, редактор — `?editor`) |
| Пакетная обработка изображений: нарезка, обрезка, ресайз, превью, паттерны | **ImageMagick 7** (точечные операции и превью; в игре не участвует — текстуры собираются в canvas из тайлшита) | Установлено |
| Контент-редактор (спрайты, комнаты, баланс, тексты) | Встроенный dev-редактор `src/editor/` → `http://localhost:5173/?editor`; DOM + canvas, без новых зависимостей и бэкенда | Работает (M2.5) |
| Собственный тайлшит (тайлы вне Kenney) | `public/assets/art/own-tiles.png` (4×4 тайла 16×16, `r0c0` = фаербол); генератор `node tools/art/generate-own-sheet.mjs` (чистый Node: `zlib` + CRC32, без зависимостей) | Работает (M2.5) |
| Процедурные текстуры (бесшовные фоны, UI-паттерны, PBR) | Material Maker (MIT) — отложен; сейчас ImageMagick + код | Не установлено (не нужно на M0–M2.5) |
| Звуковые эффекты | **jsfxr** (Unlicense) + FFmpeg (`tools/sfx/generate.mjs` → `public/assets/sfx/`) | Установлено |
| Конвертация аудио/видео, GIF-превью | **FFmpeg 9.1** (сборка Gyan) | Установлено |
| Растровая чистка AI-спрайтов, фоны, UI | GIMP (GPL-3.0) — отложен из-за медленного зеркала; альтернативы: Pixelorama + ImageMagick | Не установлено |
| Музыка/звуковой редактор | Audacity, LMMS, Bosca Ceoil — не нужны до появления музыки | Отложено |
| 3D | Blender — не нужен (игра 2D) | Не требуется |
| Локальная AI-генерация изображений | ComfyUI (GPL-3.0) / InvokeAI (Apache-2.0) — решение на M4; сейчас доступен внешний генератор изображений у агента | Отложено |

Критерии выбора: open source и понятная лицензия; есть Windows-сборка; ставится через winget без ручной возни; CLI-режим для агента (где возможно); не тянет в проект лишние рантайм-зависимости.

Альтернативы, отклонённые осознанно:

- **Aseprite** — не open source (платный, исходники под EULA), в winget отсутствует; **LibreSprite** в winget не найден — Pixelorama закрывает потребность в пиксель-арт редакторе.
- **LDtk** (MIT, `deepnight.LDtk` есть в winget) — современный редактор уровней, но у Phaser 3 нет нативной загрузки LDtk (нужен сторонний плагин), а Tiled поддерживается Phaser «из коробки» (JSON). Оставляем LDtk как альтернативу, если Tiled окажется неудобен.
- **TexturePacker / Free Texture Packer / ShoeBox** — в winget нет подходящих open-source пакетов; нарезка спрайт-листов делается ImageMagick/Pixelorama.
- **Krita** (GPL) — хорошая альтернатива GIMP для растровой живописи, но для пиксель-арта проекта менее полезна; не ставили.

## 2. Node.js и npm-зависимости

Окружение: Node.js v22.19.0, npm 11.11.0.

| Пакет | Версия | Лицензия | Тип | Назначение |
| --- | --- | --- | --- | --- |
| `phaser` | 3.90.0 | MIT | dependency | Игровой движок (ветка 3 по требованию; 4.x не используем) |
| `vite` | 8.4.5 | MIT | dev | Dev-сервер и сборка |
| `typescript` | 5.9.3 | Apache-2.0 | dev | Типы (strict); 7.x не используем из-за typescript-eslint |
| `vitest` | 5.1.2 | MIT | dev | Юнит-тесты |
| `eslint` + `@eslint/js` | 10.17.0 | MIT | dev | Линт (flat config) |
| `typescript-eslint` | 8.77.0 | MIT | dev | Правила TS для ESLint |
| `eslint-config-prettier` | актуальная | MIT | dev | Отключает конфликтующие с Prettier правила |
| `prettier` | 3.10.3 | MIT | dev | Форматирование |
| `jsfxr` | 1.4.1 | Unlicense (public domain) | dev | Генерация ретро-SFX (CLI `sfxr-to-wav` и JS API) |

Установка: `npm.cmd install` (в PowerShell `npm` может быть заблокирован политикой — используем `npm.cmd`). В рантайме игры используется только `phaser`.

## 3. Системные open-source инструменты

Установка выполнялась через `winget install --id <ID> --exact --silent --accept-package-agreements --accept-source-agreements` (права администратора не требовались).

### 3.1. Сводка

| Инструмент | Версия | Лицензия | Статус | Расположение |
| --- | --- | --- | --- | --- |
| ImageMagick (Q16-HDRI) | 7.1.2-38 | ImageMagick License (Apache-2.0-совместимая) | Установлен | `C:\Program Files\ImageMagick-7.1.2-Q16-HDRI\magick.exe` |
| Tiled | 1.12.2 | GPL-2.0-or-later | Установлен | `C:\Program Files\Tiled\tiled.exe` |
| Pixelorama | 1.2.4 | MIT | Установлен | `C:\Users\hugo_\AppData\Roaming\Orama Interactive\Pixelorama\Pixelorama.exe` |
| FFmpeg (сборка Gyan, full) | 9.1 | GPL/LGPL (сборка), инструмент | Установлен | `C:\Users\hugo_\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe` |
| GIMP | 3.2.6 | GPL-3.0-or-later | **Не установлен** (см. §3.5) | — |

> **PATH:** установщики прописали инструменты в системный PATH, но уже запущенные процессы (включая текущий терминал) могут его не видеть. В новых терминалах доступны команды `magick`, `ffmpeg`, `tiled`; до перезапуска используйте абсолютные пути из таблицы.

### 3.2. ImageMagick

Пакетная обработка изображений: обрезка, масштабирование без сглаживания, нарезка спрайт-листов, превью, простые процедурные паттерны.

```powershell
$magick = 'C:\Program Files\ImageMagick-7.1.2-Q16-HDRI\magick.exe'
& $magick -version
& $magick tilemap_packed.png -filter point -resize 400% preview-4x.png
& $magick input.png -trim +repage out.png
& $magick input.png -crop 16x24+0+0 +repage frame-0.png
```

### 3.3. Tiled

Редактор карт и тайлсетов. Планируемый поток: карта комнаты (16×11 клеток, тайл 16×16) → экспорт JSON (`File → Export As → JSON`) → загрузка в Phaser (`this.load.tilemapTiledJSON` + `tileset`). Для Kenney Tiny Dungeon используйте `tilemap.png` (зазор 1 px) как tileset: tile size 16×16, margin 0, spacing 1.

```powershell
& 'C:\Program Files\Tiled\tiled.exe' --version
& 'C:\Program Files\Tiled\tiled.exe' --export-map map.tmx map.json
```

### 3.4. Pixelorama

Пиксель-арт редактор (MIT): рисование спрайтов, покадровая анимация, экспорт спрайт-листов/PNG. Используется человеком или агентом через GUI для правки спрайтов и нарезки анимаций; для автоматических операций предпочтительнее ImageMagick.

### 3.5. GIMP — почему не установлен

- `winget install --id GIMP.GIMP` завис на загрузке: установщик `gimp-3.2.6-setup.exe` (190 МБ) отдаётся зеркалом `mirror.fi.ossplanet.net` со скоростью ~9 КБ/с (проверено: ~180 КБ за 20 с), временный файл winget оставался 0 байт. Процесс winget остановлен, временные файлы удалены.
- Альтернативные зеркала из списка gimp.org при проверке были недоступны или не содержали файл.
- **Решение:** не блокировать M0. Для задач M2 (пиксель-арт) достаточно Pixelorama + ImageMagick. GIMP понадобится на M4 для чистки AI-иллюстраций — к этому моменту его можно поставить вручную (`winget install --id GIMP.GIMP`) при нормальной сети или скачать с https://www.gimp.org/downloads/.
- Если понадобится срочно: альтернатива — Krita (`KDE.Krita`, GPL) или обработка через Pixelorama/ImageMagick.

## 4. Проверка установки

```powershell
& 'C:\Program Files\ImageMagick-7.1.2-Q16-HDRI\magick.exe' -version
& 'C:\Program Files\Tiled\tiled.exe' --version
& 'C:\Users\hugo_\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe' -version
Get-Item 'C:\Users\hugo_\AppData\Roaming\Orama Interactive\Pixelorama\Pixelorama.exe' | Select-Object -ExpandProperty VersionInfo
npm.cmd ls --depth=0
```

Фактические результаты на 2026-12-23: ImageMagick `7.1.2-38 Q16-HDRI x64`, FFmpeg `9.1-full_build-www.gyan.dev`, Tiled `1.12.2` (реестр Windows), Pixelorama `1.2.4`, winget `v1.30.320`.

## 5. Локальная AI-генерация (на будущее, M4)

- На машине есть **NVIDIA GeForce RTX 4060 Laptop GPU** — локальная генерация изображений практически осуществима, но требует установки тяжёлого стека (PyTorch/CUDA, 5–15 ГБ) и проверки объёма видеопамяти.
- Кандидаты: **InvokeAI** (Apache-2.0), **ComfyUI** (GPL-3.0, сам инструмент; сгенерированные изображения не наследуют GPL). Оба не в winget — ставятся отдельно (портируемая сборка/venv) по решению на M4.
- На M0–M3 AI-спрайты (если понадобятся раньше) можно получать внешним генератором, доступным агенту, с ручной чисткой по скиллу `art-pipeline`.

## 6. Обновление и добавление инструментов

- Обновление npm-зависимостей: `npm.cmd outdated`, затем точечное `npm.cmd install <pkg>@<version>`; после — `npm.cmd run check` и запись в `CHANGELOG.md`.
- Обновление системных инструментов: `winget upgrade --id <ID>`; после — проверить команды из §4 и обновить этот документ.
- Новый инструмент добавляем, только если он закрывает конкретную задачу этапа, лицензия допустима (`docs/ai/rules/assets-and-licenses.md`), а установка не ломает воспроизводимость. Каждое изменение — строкой в таблицу §3.1 и в `CHANGELOG.md`.
