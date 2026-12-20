---
name: wallet
description: Rules for money operations, amounts, balances, available funds and locking.
---

# Wallet

## Amounts

- Store amounts in the database as integer minor units (`BIGINT`, cents).
- Accept and return regular numbers in GraphQL.
- Input amounts must be positive, finite and have no more than two decimal places.
- Convert input amounts to cents once. Calculate balances and comparisons using integers.

## Operations

- Run deposits, withdrawals and transfers in a single PostgreSQL transaction.
- Acquire a transaction-level lock for each account before changing it.
- For transfers, acquire locks in ascending account ID order to avoid deadlocks.
- Read the balance and active holds from the database after acquiring the locks.
- An active hold is an outgoing transaction with status `HELD` and no child transaction.

## Reading data

- The balance includes completed transactions only.
- Available funds equal the balance minus active holds.
- Load the user, accounts and transactions with one Prisma query.
