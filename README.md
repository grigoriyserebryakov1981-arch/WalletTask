# WalletTask

Приложение для просмотра счетов и денежных операций. NestJS, GraphQL, Prisma, PostgreSQL.

## Запуск

Нужен Docker Compose. В PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up --build --scale app=2 -d
```

Запускаются PostgreSQL, миграции, две реплики приложения и Nginx.
GraphQL: http://localhost:3000/graphql

## Тесты

В другом окне PowerShell:

```powershell
docker compose exec --index 1 -e GRAPHQL_URL=http://nginx/graphql app npm test
```

Тесты идут через Nginx и обращаются к обеим репликам. Без GRAPHQL_URL запросы из контейнера направляются напрямую в одну реплику.
Тест использует счёт Alice 104 и выполняет переводы между счетами 101 и 201. Операции сохраняются в БД, поэтому после теста меняются балансы, история и статистика.

## Остановка

Остановить контейнеры, сохранив данные:

```powershell
docker compose down
```

Удалить контейнеры, базу и начальные данные:

```powershell
docker compose down --volumes
```

## Запрос данных пользователя

Пример запроса счетов, операций и статистики:

```graphql
query {
  user(name: "Alice") {
    name
    accounts {
      id
      currency
      balance
      available
      transactions { amount createdAt }
    }
    monthlyStats { currency month income expense count }
  }
}
```

Для данных Bob или Charlie соответственно заменяется имя пользователя.

## Денежные операции

```graphql
mutation {
  deposit(accountId: 101, amount: 25.50) { id amount status }
  withdraw(accountId: 101, amount: 10.00) { id amount status }
  transfer(fromAccountId: 101, toAccountId: 201, amount: 5.00) { id amount status }
}
```

Сумма должна быть положительной и содержать не более двух знаков после запятой. Списание не может превышать доступный остаток. Перевод возможен только между счетами в одной валюте.

## Начальные данные

Балансы чистой базы до запуска тестов:

| Пользователь | Счёт | Валюта | Баланс | Доступно |
|---|---:|:---:|---:|---:|
| Alice | 101 | USD | 5723.68 | 5423.68 |
| Alice | 102 | USD | 501.23 | 301.23 |
| Alice | 103 | EUR | 972.62 | 972.62 |
| Alice | 104 | GBP | 0.00 | 0.00 |
| Bob | 201 | USD | 620.57 | 560.57 |
| Bob | 202 | EUR | 309.40 | 309.40 |
| Bob | 203 | EUR | 150.00 | 116.67 |
| Charlie | 301 | USD | 1047.23 | 1047.23 |
| Charlie | 302 | GBP | 0.00 | 0.00 |

Месячная статистика сгруппирована по валютам:

| Пользователь | Месяц | Валюта | Доход | Расход | Операции |
|---|---|:---:|---:|---:|---:|
| Alice | 2025-12 | USD | 2500.10 | 0.00 | 1 |
| Alice | 2026-01 | USD | 2550.40 | 265.66 | 8 |
| Alice | 2026-02 | EUR | 1012.00 | 59.97 | 4 |
| Alice | 2026-02 | USD | 226.77 | 1212.33 | 10 |
| Alice | 2026-03 | EUR | 20.69 | 0.10 | 3 |
| Alice | 2026-03 | USD | 2500.10 | 64.50 | 3 |
| Alice | 2026-12 | USD | 0.00 | 9.97 | 1 |
| Bob | 2026-01 | USD | 1800.00 | 250.00 | 2 |
| Bob | 2026-02 | EUR | 460.00 | 0.00 | 2 |
| Bob | 2026-02 | USD | 125.00 | 575.25 | 3 |
| Bob | 2026-03 | EUR | 0.10 | 0.70 | 3 |
| Bob | 2026-03 | USD | 10.00 | 489.18 | 6 |
| Bob | 2026-04 | USD | 400.00 | 400.00 | 2 |
| Charlie | 2026-01 | USD | 1250.00 | 77.77 | 3 |
| Charlie | 2026-02 | USD | 0.00 | 245.00 | 2 |
| Charlie | 2026-03 | USD | 120.00 | 0.00 | 1 |

## Доступ

Аутентификация и авторизация не входят в исходное задание и не реализованы.
