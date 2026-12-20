---
name: testing
description: Rules for testing the wallet application and fixing defects.
---

# Testing

- Integration tests live in `test/e2e.mjs`.
- Tests send GraphQL requests to the URL in `GRAPHQL_URL`; the default is `http://localhost:3000/graphql`.
- In Docker Compose, route requests through Nginx with `GRAPHQL_URL=http://nginx/graphql` to test both application replicas.
- Cover queries for Alice, Bob and Charlie, money operations, invalid amounts, insufficient funds, currency mismatches and concurrent withdrawals.
- Before fixing a defect, add a test that reproduces it and confirm that it fails against the old code.
- Make the smallest correction, then run the new test and the full `npm test` suite again.
- Also run `npm run lint` and `npm run build` before completion.
- Tests modify database data. Account for the current account balances when rerunning them; do not remove the database volume without a reason.
