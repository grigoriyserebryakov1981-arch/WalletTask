---
name: prisma
description: Rules for using Prisma and changing the database.
---

# Prisma

- The generated client lives in `src/generated/prisma` and is created when dependencies are installed.
- Accompany schema changes with a new SQL migration. Do not edit migrations that may already have been applied.
- The `migrate` service in Docker Compose runs `prisma migrate deploy` before the application replicas start.
- Store transaction amounts as integer minor units (`BIGINT`).
