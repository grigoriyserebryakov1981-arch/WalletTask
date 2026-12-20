---
name: nestjs-graphql
description: GraphQL API rules for the wallet application.
---

# GraphQL

- Preserve the existing NestJS code-first schema and declare field types explicitly.
- Pass monetary amounts in GraphQL as numbers in major currency units.
- Load the user, accounts and transactions with one Prisma query in `UserService`.
- Calculate balances and monthly statistics from the loaded data. Do not add separate field resolvers without a demonstrated need.
- Keep money operation validation and atomic writes in `WalletService`.
