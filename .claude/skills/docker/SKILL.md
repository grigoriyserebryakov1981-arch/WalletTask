---
name: docker
description: Rules for building and running the wallet with Docker.
---

# Build and run

- Keep the existing multi-stage Dockerfile: build with the full dependency set; run with only the required dependencies.
- Start PostgreSQL first, then use a separate service to apply migrations.
- Run two application replicas behind Nginx.
- Store PostgreSQL data in a named volume. Remove it with `docker compose down --volumes` only when intentionally resetting the data.
