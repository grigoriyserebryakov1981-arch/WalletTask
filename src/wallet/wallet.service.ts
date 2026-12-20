import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TransactionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

function toMinorUnits(amount: number): bigint {
  const minorUnits = Math.round(amount * 100);

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    minorUnits <= 0 ||
    !Number.isSafeInteger(minorUnits) ||
    Number(amount.toFixed(2)) !== amount
  ) {
    throw new BadRequestException(
      'Amount must be positive, finite, and have at most two decimal places',
    );
  }

  return BigInt(minorUnits);
}

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  private async lock(
    transaction: Prisma.TransactionClient,
    accountIds: number[],
  ): Promise<void> {
    for (const accountId of [...new Set(accountIds)].sort(
      (left, right) => left - right,
    )) {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(319, ${accountId})::text AS locked`;
    }
  }

  private async balance(
    transaction: Prisma.TransactionClient,
    accountId: number,
  ): Promise<bigint> {
    const operations = await transaction.transaction.findMany({
      where: {
        status: TransactionStatus.COMPLETED,
        OR: [{ accountFromId: accountId }, { accountToId: accountId }],
      },
    });

    return operations.reduce(
      (total, operation) =>
        total +
        (operation.accountToId === accountId ? operation.amount : 0n) -
        (operation.accountFromId === accountId ? operation.amount : 0n),
      0n,
    );
  }

  async deposit(accountId: number, amount: number) {
    const amountInMinorUnits = toMinorUnits(amount);

    return this.prisma.$transaction(async (transaction) => {
      await this.lock(transaction, [accountId]);

      const account = await transaction.account.findUnique({
        where: { id: accountId },
      });
      if (!account) throw new NotFoundException('Account not found');

      const created = await transaction.transaction.create({
        data: {
          accountToId: accountId,
          amount: amountInMinorUnits,
          status: TransactionStatus.COMPLETED,
          createdAt: new Date(),
        },
      });

      return { ...created, amount };
    });
  }

  async withdraw(accountId: number, amount: number) {
    const amountInMinorUnits = toMinorUnits(amount);

    return this.prisma.$transaction(async (transaction) => {
      await this.lock(transaction, [accountId]);

      const account = await transaction.account.findUnique({
        where: { id: accountId },
      });
      if (!account) throw new NotFoundException('Account not found');

      const balance = await this.balance(transaction, accountId);
      const holds = await transaction.transaction.aggregate({
        where: {
          accountFromId: accountId,
          status: TransactionStatus.HELD,
          children: { none: {} },
        },
        _sum: { amount: true },
      });
      const available = balance - (holds._sum.amount ?? 0n);

      if (available < amountInMinorUnits) {
        throw new BadRequestException('Insufficient available funds');
      }

      const created = await transaction.transaction.create({
        data: {
          accountFromId: accountId,
          amount: amountInMinorUnits,
          status: TransactionStatus.COMPLETED,
          createdAt: new Date(),
        },
      });

      return { ...created, amount };
    });
  }

  async transfer(fromAccountId: number, toAccountId: number, amount: number) {
    const amountInMinorUnits = toMinorUnits(amount);
    if (fromAccountId === toAccountId) {
      throw new BadRequestException('Source and destination must differ');
    }

    return this.prisma.$transaction(async (transaction) => {
      await this.lock(transaction, [fromAccountId, toAccountId]);

      const [fromAccount, toAccount] = await Promise.all([
        transaction.account.findUnique({ where: { id: fromAccountId } }),
        transaction.account.findUnique({ where: { id: toAccountId } }),
      ]);
      if (!fromAccount || !toAccount) {
        throw new NotFoundException('Source or destination account not found');
      }
      if (fromAccount.currency !== toAccount.currency) {
        throw new BadRequestException('Currency mismatch');
      }

      const balance = await this.balance(transaction, fromAccountId);
      const holds = await transaction.transaction.aggregate({
        where: {
          accountFromId: fromAccountId,
          status: TransactionStatus.HELD,
          children: { none: {} },
        },
        _sum: { amount: true },
      });
      const available = balance - (holds._sum.amount ?? 0n);

      if (available < amountInMinorUnits) {
        throw new BadRequestException('Insufficient available funds');
      }

      const created = await transaction.transaction.create({
        data: {
          accountFromId: fromAccountId,
          accountToId: toAccountId,
          amount: amountInMinorUnits,
          status: TransactionStatus.COMPLETED,
          createdAt: new Date(),
        },
      });

      return { ...created, amount };
    });
  }
}
