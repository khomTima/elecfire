# Elecfire Photo Gallery

Статический минималистичный сайт-портфолио для GitHub Pages: Home, страницы серий и About. Без сборки, без бэкенда, без аналитики.

## Структура репозитория

```text
/
├── index.html
├── about.html
├── README.md
├── data/
│   └── gallery.json
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── about.js
│       ├── gallery-api.js
│       ├── home.js
│       ├── lightbox.js
│       ├── series.js
│       └── theme.js
├── series/
│   ├── city-light.html
│   ├── rainy-travel.html
│   └── quiet-atmosphere.html
└── images/
    ├── city-light/
    │   ├── thumbs/
    │   └── full/
    ├── rainy-travel/
    │   ├── thumbs/
    │   └── full/
    └── quiet-atmosphere/
        ├── thumbs/
        └── full/
```

## Как запустить локально

1. Откройте терминал в корне репозитория.
2. Запустите локальный сервер:

```bash
python -m http.server 8000
```

3. Откройте в браузере: `http://localhost:8000`.

Важно: открывайте через сервер, а не `file://`, чтобы `data/gallery.json` загружался корректно.

## Как добавить новую серию

1. Создайте папки для изображений:

```bash
mkdir -p images/<new-slug>/thumbs images/<new-slug>/full
```

2. Добавьте фото в обе папки:
- `thumbs/` — облегченные превью.
- `full/` — полноразмерные кадры для lightbox.

3. Добавьте новую серию в `data/gallery.json` в массив `series`:
- `slug`, `title`, `description`, `note`, `location`, `date`, `tags`.
- `cover`.
- массив `photos` (`thumb`, `full`, `alt`, `title`, `width`, `height`).

4. Создайте страницу серии `series/<new-slug>.html`:
- Скопируйте любую существующую страницу из `series/`.
- Измените у `<body>` атрибут `data-series-slug="<new-slug>"`.
- Обновите `<title>`.

После этого серия появится на Home автоматически (из `gallery.json`).

## Как добавить новые фото в существующую серию

1. Положите новые файлы в:
- `images/<slug>/thumbs/`
- `images/<slug>/full/`

2. Добавьте объект фото в `photos` нужной серии в `data/gallery.json`.

Ничего больше править не нужно: сетка и lightbox строятся из JSON.

## GitHub Pages

1. Залейте репозиторий в GitHub.
2. В репозитории откройте `Settings` → `Pages`.
3. В `Build and deployment` выберите:
- `Source`: `Deploy from a branch`
- `Branch`: `main` (или ваш default branch), папка `/ (root)`
4. Сохраните.
5. Подождите публикацию и откройте выданный URL.

## Что реализовано

- Home: hero + список серий + поиск + фильтр по тегам.
- About: короткое описание проекта.
- Series pages: адаптивная сетка превью + lightbox fullscreen.
- Lightbox:
  - клавиши `←` `→` `Esc`
  - свайп на мобильном
  - `Play/Pause` с интервалом 6 секунд
  - `Dim UI`: скрытие элементов управления через 2 секунды бездействия
  - deep-link `#photo=N` (например `series/city-light.html#photo=3`)
  - preload следующего/предыдущего кадра
- Темы: dark/light toggle с сохранением в `localStorage`.
- Превью: `loading="lazy"`.

## Приватность

В проекте нет аналитики, трекеров, социальных кнопок и внешнего бэкенда.
