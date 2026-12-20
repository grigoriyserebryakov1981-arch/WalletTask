---
name: architecture
description: Architecture rules for the wallet application.
---

# Application architecture

- Keep one NestJS application with the existing Prisma and PostgreSQL modules.
- Keep data reading in `UserService` and money operations in `WalletService`.
- Do not add separate services, message queues, CQRS, caching or unnecessary layers.
- Do not change working structure for consistency or style. Refactor only to fix a confirmed defect or meet the original task.
- Preserve the existing GraphQL API. Add only fields required by the wallet task.
