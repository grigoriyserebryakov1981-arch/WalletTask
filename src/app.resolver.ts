import { Args, Float, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UserService } from './wallet/user.service.js';
import { WalletService } from './wallet/wallet.service.js';
import { TransactionType, UserType } from './wallet/wallet.types.js';

@Resolver()
export class AppResolver {
  constructor(
    private readonly users: UserService,
    private readonly wallet: WalletService,
  ) {}

  @Query(() => UserType, { nullable: true })
  user(@Args('name') name: string) {
    return this.users.getUser(name);
  }

  @Mutation(() => TransactionType)
  deposit(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ) {
    return this.wallet.deposit(accountId, amount);
  }

  @Mutation(() => TransactionType)
  withdraw(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ) {
    return this.wallet.withdraw(accountId, amount);
  }

  @Mutation(() => TransactionType)
  transfer(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ) {
    return this.wallet.transfer(fromAccountId, toAccountId, amount);
  }
}
