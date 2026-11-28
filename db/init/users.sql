-- Тестовые аккаунты для демо. Пароли: password123 и demo123.
-- Хэши настоящие (bcrypt, cost 10), экранирование \$ НЕ нужно.
INSERT INTO users (username, email, password_hash, description)
SELECT 'testuser', 'test@test.com', '$2a$10$e3aoc2klb5exO0.nWWN9GeTp3.hf4IjDEv3rbkKX1/POLO4RuCsiO', 'Тестовый пользователь Smotrub'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'test@test.com');

INSERT INTO users (username, email, password_hash, description)
SELECT 'demouser', 'demo@smotrub.ru', '$2a$10$VLnVutqu20wZ4m4lAqIH3e7H3WXFk60D1nKbe7y8C.plaZN4fXiCC', 'Демо-пользователь Smotrub'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo@smotrub.ru');
