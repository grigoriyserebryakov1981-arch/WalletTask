---
name: nestjs
description: Rules for NestJS startup and modules.
---

# NestJS

- Keep one application and the existing `AppModule`, `PrismaModule` and `WalletModule`.
- Configure the HTTP port with the `PORT` environment variable; default to 3000.
- Keep startup simple. Add shutdown handlers only when there are resources that need to be released.
