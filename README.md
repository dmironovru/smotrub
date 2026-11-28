# 🎬 Ютуб своими руками за 3 дня

> YouTube-подобный видеохостинг (MVP) с авторизацией, загрузкой видео, шортсами, лайками, комментариями, подписками и трендами.

![Главная страница](data/screenshots/1-home.png)

---

## 📖 О проекте

**Smotrub** — это видеоплатформа, которую я разработал за 3 дня, используя современный стек технологий и активно взаимодействуя с AI для написания кода, отладки и решения архитектурных задач.

Проект включает все ключевые функции YouTube:
- ✅ Авторизация (JWT + bcrypt)
- ✅ Загрузка видео с генерацией обложек (ffmpeg)
- ✅ Шортсы (вертикальные видео)
- ✅ Лайки, дизлайки, комментарии
- ✅ Подписки на каналы
- ✅ Понравившиеся видео и список "Смотреть позже"
- ✅ Тренды (популярное за 7 дней)
- ✅ Поиск по названию, описанию и тегам
- ✅ YouTube-подобный интерфейс с боковой панелью

---

## 🛠️ Технологический стек

### Бэкенд
- **Go 1.22+** — основной язык
- **Gin** — веб-фреймворк
- **go test / go vet** — юнит-тесты и статический анализ
- **JWT** — авторизация
- **bcrypt** — хэширование паролей
- **PostgreSQL 15** — база данных
- **ffmpeg / ffprobe** — генерация обложек и длительность видео
- **Docker** — контейнеризация

### Фронтенд
- **Next.js 16 (App Router)** — React-фреймворк
- **TypeScript** — типобезопасность
- **Tailwind CSS** — стилизация
- **Turbopack** — быстрая разработка

---

## 🚀 Быстрый старт

### 1. Клонирование репозитория

```bash
git clone https://github.com/dmironovru/smotrub.git
cd smotrub
```

### 2. Настройка окружения

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

Обязательно задайте в корневом `.env` длинные `POSTGRES_PASSWORD` и `JWT_SECRET`
(минимум 16 символов). Compose читает именно корневой `.env`; `backend/.env` нужен
только для локального запуска через `go run`.

Демо-аккаунты (создаются при первом старте БД): `test@test.com / password123`
и `demo@smotrub.ru / demo123`.

> Если у вас уже есть старый volume `pgdata` от предыдущей версии проекта, схему нужно
> пересоздать: `docker compose down -v`. Автоматических миграций между старой и новой
> схемой нет — `CREATE TABLE IF NOT EXISTS` не меняет уже существующие колонки.

### 3. Запуск бэкенда (Docker)

```bash
docker compose up -d
```

Проверьте, что бэкенд работает:

```bash
curl http://localhost:8080/api/health
# {"db":"connected","status":"ok"}
```

### 4. Запуск фронтенда

```bash
cd frontend
npm install
npm run dev
```

### 5. Открыть в браузере

- **Главная:** http://localhost:3000
- **Регистрация:** http://localhost:3000/register
- **Вход:** http://localhost:3000/login

> Бинарные видео не хранятся в git. После чистого запуска в базе есть пользователи и теги,
> но нет готовых роликов: загрузите пару видео через `/upload` — они попадут на главную, в тренды,
> в «Понравившиеся» и «Смотреть позже». Frontend ходит на бэкенд через rewrite-прокси Next.js,
> адрес бэкенда задаётся переменной `BACKEND_URL` в `frontend/.env.local`.

---

## ✅ Разработка и проверки

Локально перед коммитом можно прогнать тот же набор, что и CI:

```bash
cd backend
go vet ./...
go test ./...
go build ./...

cd ../frontend
npm ci
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) запускает эти шаги при каждом `push`
и `pull_request`: бэкенд на Go 1.22, фронтенд на Node 20 с кешем npm. Тесты бэкенда
не требуют запущенной БД — проверяются хелперы, разбор env, безопасность путей,
`requestIP`, маскировка ошибок и отказ `authMiddleware` на невалидных токенах.

---

## 📸 Скриншоты

### Главная страница
![Главная](data/screenshots/1-home.png)

### Страница видео
![Видео](data/screenshots/5-similar-video.png)

### Лента шортсов
![Shorts](data/screenshots/9-shorts.png)

### Профиль пользователя
![Профиль](data/screenshots/3-profile.png)

### Тренды
![Тренды](data/screenshots/2-trends.png)

---

## 📋 Функциональность

### 👤 Авторизация
- Регистрация
- Вход (JWT токен)
- Выход (токен отзывается в таблице сессий на сервере)
- Токен живёт 7 дней и хранится в `localStorage`; после выхода нужно войти заново
- Восстановление пароля намеренно не реализовано: нет отправки email и сброса пароля по публичному эндпоинту

### 📹 Видео
- Загрузка видео (только для авторизованных), до 500 МБ, форматы MP4/WebM/MOV/MKV
- Файлы сохраняются под случайными именами: пользовательский заголовок не влияет на путь
- Автоматическая генерация обложек через ffmpeg
- Счётчик просмотров
- Лайки/дизлайки
- Редактирование и удаление

### 📱 Шортсы
- Вертикальный формат (9:16)
- Отдельная лента с автоплеем
- Случайный порядок (как в TikTok)

### 💬 Комментарии
- Добавление комментариев
- Удаление своих комментариев
- Отображение имени пользователя и даты

### 👥 Социальные функции
- Подписка на каналы (реально вызывает API, состояние хранится в БД)
- Список подписок в боковой панели
- Профиль пользователя со статистикой
- Отдельной страницы ленты подписок `/feed` пока нет: бэкенд предоставляет `/api/subscriptions/feed`, но интерфейса для него нет

### 🎯 Дополнительно
- **Понравившиеся** — все видео, которые вы лайкнули
- **Смотреть позже** — список сохранённых видео
- **Тренды** — популярные видео за последние 7 дней
- **Поиск** — по названию, описанию и тегам
- **Рекомендации** — на основе тегов

---

## 🗄️ Структура базы данных

### Users
| Колонка | Тип | Описание |
|---------|-----|----------|
| `id` | SERIAL | PRIMARY KEY |
| `username` | VARCHAR(100) | UNIQUE NOT NULL |
| `email` | VARCHAR(255) | UNIQUE NOT NULL |
| `password_hash` | VARCHAR(255) | NOT NULL |
| `avatar` | VARCHAR(255) | DEFAULT '/avatars/default.jpg' |
| `description` | TEXT | |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

### Videos
| Колонка | Тип | Описание |
|---------|-----|----------|
| `id` | SERIAL | PRIMARY KEY |
| `user_id` | INTEGER | REFERENCES users(id) |
| `title` | VARCHAR(255) | NOT NULL |
| `description` | TEXT | |
| `file_path` | VARCHAR(500) | NOT NULL |
| `thumbnail_path` | VARCHAR(500) | |
| `duration` | INTEGER | DEFAULT 0 |
| `views` | INTEGER | DEFAULT 0 |
| `likes` | INTEGER | DEFAULT 0 |
| `dislikes` | INTEGER | DEFAULT 0 |
| `is_short` | BOOLEAN | DEFAULT FALSE |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

---

## 📁 Структура проекта

```
smotrub/
├── .github/
│   └── workflows/ci.yml     # Проверки при push/pull_request
├── backend/
│   ├── main.go              # Основной код бэкенда (Go)
│   ├── main_test.go         # Юнит-тесты хелперов и middleware
│   ├── go.mod               # Зависимости Go
│   ├── Dockerfile           # Docker-сборка
│   ├── .dockerignore
│   └── .env.example         # Шаблон переменных окружения
├── frontend/
│   ├── src/
│   │   ├── lib/             # API-хелпер и хранилище авторизации
│   │   ├── app/             # Страницы (Next.js App Router)
│   │   │   ├── login/       # Вход
│   │   │   ├── register/    # Регистрация
│   │   │   ├── profile/     # Профиль
│   │   │   ├── video/       # Страница видео
│   │   │   ├── shorts/      # Лента шортсов
│   │   │   ├── liked/       # Понравившиеся
│   │   │   ├── watch-later/ # Смотреть позже
│   │   │   ├── trending/    # Тренды
│   │   │   └── upload/      # Загрузка видео
│   │   └── components/      # React-компоненты
│   │       ├── Header.tsx
│   │       ├── Sidebar.tsx
│   │       ├── VideoCard.tsx
│   │       ├── ShortCard.tsx
│   │       ├── VideoPlayer.tsx
│   │       ├── SubscribeButton.tsx
│   │       ├── CommentsList.tsx
│   │       └── ...
│   ├── next.config.ts       # Rewrite-прокси на бэкенд
│   ├── package.json
│   └── .env.example
├── data/
│   └── screenshots/         # Скриншоты для README
├── db/
│   └── init/                # schema.sql, users.sql, seed.sql
├── storage/                 # Загруженные видео и обложки
├── .env.example             # Шаблон для docker compose
├── docker-compose.yml
└── README.md
```

---

## ⚠️ Известные ограничения

- Токен хранится в `localStorage`, а не в cookie с `HttpOnly`: это удобно для MVP, но уязвимо для XSS.
- Нет миграций БД: при обновлении со старой схемы volume нужно пересоздать.
- Восстановление пароля и отправка email не реализованы.
- Счётчик просмотров ограничивает только повторы с одного IP в минуту; полноценного rate limiting и модерации нет.
- Демо-ролики не включены в репозиторий — после чистого старта загрузите свои видео через `/upload`.