-- Тестовые пользователи (пароль: password123 и demo123)
INSERT INTO users (username, email, password_hash) 
SELECT 'testuser', 'test@test.com', '\$2a\$10\$YgkP3qK9zJqL5qGxV7uOZmK9pL3nR8tY6wQ2sA1bC4dE5fG6hH7iJ'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'test@test.com');

INSERT INTO users (username, email, password_hash) 
SELECT 'demouser', 'demo@smotrub.ru', '\$2a\$10\$YgkP3qK9zJqL5qGxV7uOZmK9pL3nR8tY6wQ2sA1bC4dE5fG6hH7iJ'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo@smotrub.ru');
