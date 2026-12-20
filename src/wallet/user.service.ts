import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccountType, MonthlyStatType, UserType } from './wallet.types.js';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getUser(name: string): Promise<UserType | null> {
    const user = await this.prisma.user.findFirst({
      where: { name },
      include: {
        accounts: {
          orderBy: { id: 'asc' },
          include: {
            incoming: true,
            outgoing: { include: { children: true } },
          },
        },
      },
    });

    if (!user) return null;

    const accountIds = new Set(user.accounts.map((account) => account.id));
    const accountCurrencies = new Map(
      user.accounts.map((account) => [account.id, account.currency] as const),
    );

    const accounts: AccountType[] = user.accounts.map((account) => {
      const transactions = [...account.incoming, ...account.outgoing].sort(
        (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
      );
      const income = account.incoming
        .filter((transaction) => transaction.status === 'COMPLETED')
        .reduce((sum, transaction) => sum + transaction.amount, 0n);
      const expense = account.outgoing
        .filter((transaction) => transaction.status === 'COMPLETED')
        .reduce((sum, transaction) => sum + transaction.amount, 0n);
      const reserved = account.outgoing
        .filter(
          (transaction) =>
            transaction.status === 'HELD' && transaction.children.length === 0,
        )
        .reduce((sum, transaction) => sum + transaction.amount, 0n);

      return Object.assign(new AccountType(), {
        id: account.id,
        currency: account.currency,
        balance: Number(income - expense) / 100,
        available: Number(income - expense - reserved) / 100,
        transactions: transactions.map((transaction) => ({
          ...transaction,
          amount: Number(transaction.amount) / 100,
        })),
      });
    });

    // A transfer between the user's own accounts is neither income nor expense.
    const allTransactions = new Map<
      number,
      (typeof user.accounts)[number]['incoming'][number]
    >();
    for (const account of user.accounts) {
      for (const transaction of [...account.incoming, ...account.outgoing]) {
        allTransactions.set(transaction.id, transaction);
      }
    }

    const monthly = new Map<
      string,
      { currency: string; income: bigint; expense: bigint; count: number }
    >();
    for (const transaction of allTransactions.values()) {
      if (transaction.status !== 'COMPLETED') continue;

      const incoming =
        transaction.accountToId !== null &&
        accountIds.has(transaction.accountToId);
      const outgoing =
        transaction.accountFromId !== null &&
        accountIds.has(transaction.accountFromId);
      if (!incoming && !outgoing) continue;

      const ownAccountId = incoming
        ? transaction.accountToId
        : transaction.accountFromId;
      if (ownAccountId === null) continue;

      const currency = accountCurrencies.get(ownAccountId);
      if (!currency) continue;

      const month = transaction.createdAt.toISOString().slice(0, 7);
      const key = `${month}:${currency}`;
      const stats = monthly.get(key) ?? {
        currency,
        income: 0n,
        expense: 0n,
        count: 0,
      };
      const internalTransfer = incoming && outgoing;

      if (!internalTransfer && incoming) stats.income += transaction.amount;
      if (!internalTransfer && outgoing) stats.expense += transaction.amount;
      stats.count += 1;
      monthly.set(key, stats);
    }

    const monthlyStats: MonthlyStatType[] = [...monthly.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, stats]) =>
        Object.assign(new MonthlyStatType(), {
          month: key.slice(0, 7),
          currency: stats.currency,
          income: Number(stats.income) / 100,
          expense: Number(stats.expense) / 100,
          count: stats.count,
        }),
      );

    return Object.assign(new UserType(), {
      id: user.id,
      name: user.name,
      accounts,
      monthlyStats,
    });
  }
}
