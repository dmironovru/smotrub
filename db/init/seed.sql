-- 10 пользователей
INSERT INTO users (username, email, avatar_url) VALUES
('alex_fisher', 'alex@example.com', '/avatars/alex.jpg'),
('maria_cook', 'maria@example.com', '/avatars/maria.jpg'),
('john_gamer', 'john@example.com', '/avatars/john.jpg'),
('tech_dmitry', 'dmitry@example.com', '/avatars/dmitry.jpg'),
('anna_music', 'anna@example.com', '/avatars/anna.jpg'),
('max_travel', 'max@example.com', '/avatars/max.jpg'),
('lena_art', 'lena@example.com', '/avatars/lena.jpg'),
('igor_sport', 'igor@example.com', '/avatars/igor.jpg'),
('olga_beauty', 'olga@example.com', '/avatars/olga.jpg'),
('peter_code', 'peter@example.com', '/avatars/peter.jpg');

-- Теги
INSERT INTO tags (name) VALUES
('рыбалка'), ('готовка'), ('игры'), ('технологии'), ('музыка'),
('путешествия'), ('искусство'), ('спорт'), ('красота'), ('программирование'),
('обзор'), ('туториал'), ('развлечение'), ('образование'), ('лайфстайл');

-- 15 обычных видео
INSERT INTO videos (user_id, title, description, file_path, thumbnail_path, duration, views, likes, dislikes, is_short) VALUES
(1, 'Рыбалка на рассвете', 'Ловим щуку на утренней зорьке', '/videos/fishing1.mp4', '/thumbnails/fishing1.jpg', 720, 1500, 120, 5, FALSE),
(1, 'Зимняя рыбалка', 'Подледный лов карася', '/videos/fishing2.mp4', '/thumbnails/fishing2.jpg', 540, 890, 78, 3, FALSE),
(2, 'Борщ за 30 минут', 'Классический рецепт борща', '/videos/cooking1.mp4', '/thumbnails/cooking1.jpg', 1800, 3200, 290, 12, FALSE),
(2, 'Паста карбонара', 'Итальянская кухня дома', '/videos/cooking2.mp4', '/thumbnails/cooking2.jpg', 900, 2100, 185, 8, FALSE),
(3, 'Обзор Cyberpunk 2077', 'Честный обзор игры', '/videos/gaming1.mp4', '/thumbnails/gaming1.jpg', 2400, 5600, 420, 35, FALSE),
(3, 'Лучшие игры 2025', 'Топ 10 игр года', '/videos/gaming2.mp4', '/thumbnails/gaming2.jpg', 1500, 4100, 380, 22, FALSE),
(4, 'Обзор нового iPhone', 'Тест флагмана Apple', '/videos/tech1.mp4', '/thumbnails/tech1.jpg', 1200, 8900, 720, 45, FALSE),
(4, 'Сборка ПК за 50к', 'Бюджетный игровой компьютер', '/videos/tech2.mp4', '/thumbnails/tech2.jpg', 1800, 6700, 590, 28, FALSE),
(5, 'Фортепиано Chopin', 'Исполнение ноктюрна', '/videos/music1.mp4', '/thumbnails/music1.jpg', 420, 2300, 210, 5, FALSE),
(5, 'Гитара для начинающих', 'Урок 1: аккорды', '/videos/music2.mp4', '/thumbnails/music2.jpg', 900, 1800, 165, 7, FALSE),
(6, 'Париж за 3 дня', 'Маршрут по городу', '/videos/travel1.mp4', '/thumbnails/travel1.jpg', 1600, 4500, 390, 18, FALSE),
(6, 'Токио влог', 'Японские приключения', '/videos/travel2.mp4', '/thumbnails/travel2.jpg', 2100, 5200, 445, 21, FALSE),
(7, 'Рисуем портрет', 'Урок по живописи', '/videos/art1.mp4', '/thumbnails/art1.jpg', 1400, 1200, 98, 4, FALSE),
(8, 'Тренировка дома', 'Комплекс упражнений', '/videos/sport1.mp4', '/thumbnails/sport1.jpg', 1100, 3400, 310, 15, FALSE),
(9, 'Макияж за 5 минут', 'Быстрый утренний образ', '/videos/beauty1.mp4', '/thumbnails/beauty1.jpg', 300, 2800, 245, 9, FALSE);

-- 5 шортсов (до 60 секунд)
INSERT INTO videos (user_id, title, description, file_path, thumbnail_path, duration, views, likes, dislikes, is_short) VALUES
(1, 'Клюнула щука!', 'Момент поклевки', '/videos/short1.mp4', '/thumbnails/short1.jpg', 45, 12000, 980, 25, TRUE),
(3, 'Эпичный фейл', 'Смешной момент в игре', '/videos/short2.mp4', '/thumbnails/short2.jpg', 58, 25000, 2100, 85, TRUE),
(4, 'Unboxing за 30 сек', 'Быстрый распаковон', '/videos/short3.mp4', '/thumbnails/short3.jpg', 30, 18000, 1450, 60, TRUE),
(5, 'Музыкальный фрагмент', '30 секунд таланта', '/videos/short4.mp4', '/thumbnails/short4.jpg', 30, 9500, 820, 18, TRUE),
(10, 'Код за минуту', 'Быстрый туториал Python', '/videos/short5.mp4', '/thumbnails/short5.jpg', 55, 15000, 1200, 40, TRUE);

-- Связь видео с тегами
INSERT INTO video_tags (video_id, tag_id) VALUES
(1, 1), (1, 14), (2, 1),
(3, 2), (3, 12), (4, 2), (4, 12),
(5, 3), (5, 11), (6, 3), (6, 13),
(7, 4), (7, 11), (8, 4), (8, 12),
(9, 5), (10, 5), (10, 14),
(11, 6), (11, 13), (12, 6), (12, 13),
(13, 7), (13, 14), (14, 8), (14, 14),
(15, 9), (15, 12),
(16, 1), (16, 13), (17, 3), (17, 13),
(18, 4), (18, 11), (19, 5), (19, 13),
(20, 10), (20, 12), (20, 14);
