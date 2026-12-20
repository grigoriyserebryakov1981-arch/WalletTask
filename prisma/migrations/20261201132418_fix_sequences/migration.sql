-- Сдвигаем последовательности после вставки тестовых записей с явными ID.
SELECT setval(pg_get_serial_sequence('"users"', 'id'), (SELECT MAX(id) FROM "users"));
SELECT setval(pg_get_serial_sequence('"accounts"', 'id'), (SELECT MAX(id) FROM "accounts"));
SELECT setval(pg_get_serial_sequence('"transactions"', 'id'), (SELECT MAX(id) FROM "transactions"));
