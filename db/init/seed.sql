-- Демо-данные, которые безопасно хранить в git.
-- Видеофайлы намеренно не сидируются: storage/ не отслеживается git,
-- поэтому строки с '/videos/...' давали бы битые карточки после чистого clone.
-- Загрузите видео через /upload — они появятся на главной, в трендах и т.д.

-- 10 пользователей (пароль для всех: password123)
INSERT INTO users (username, email, password_hash, avatar, description)
SELECT demo.username, demo.email, h.password_hash, demo.avatar, demo.description
FROM (VALUES
    ('alex_fisher', 'alex@example.com', '/avatars/default.jpg', 'Рыбалка и природа'),
    ('maria_cook', 'maria@example.com', '/avatars/default.jpg', 'Готовлю дома'),
    ('john_gamer', 'john@example.com', '/avatars/default.jpg', 'Игры и обзоры'),
    ('tech_dmitry', 'dmitry@example.com', '/avatars/default.jpg', 'Технологии'),
    ('anna_music', 'anna@example.com', '/avatars/default.jpg', 'Музыка'),
    ('max_travel', 'max@example.com', '/avatars/default.jpg', 'Путешествия'),
    ('lena_art', 'lena@example.com', '/avatars/default.jpg', 'Рисую'),
    ('igor_sport', 'igor@example.com', '/avatars/default.jpg', 'Спорт'),
    ('olga_beauty', 'olga@example.com', '/avatars/default.jpg', 'Красота'),
    ('peter_code', 'peter@example.com', '/avatars/default.jpg', 'Программирование')
) AS demo(username, email, avatar, description)
CROSS JOIN (SELECT '$2a$10$e3aoc2klb5exO0.nWWN9GeTp3.hf4IjDEv3rbkKX1/POLO4RuCsiO'::varchar AS password_hash) h
WHERE NOT EXISTS (SELECT 1 FROM users WHERE users.email = demo.email);

-- Теги
INSERT INTO tags (name) VALUES
    ('рыбалка'), ('готовка'), ('игры'), ('технологии'), ('музыка'),
    ('путешествия'), ('искусство'), ('спорт'), ('красота'), ('программирование'),
    ('обзор'), ('туториал'), ('развлечение'), ('образование'), ('лайфстайл')
ON CONFLICT (name) DO NOTHING;
