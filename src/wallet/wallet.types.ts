import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class TransactionType {
  @Field(() => Int) id!: number;
  @Field(() => Float) amount!: number;
  @Field() status!: string;
  @Field() createdAt!: Date;
}

@ObjectType()
export class AccountType {
  @Field(() => Int) id!: number;
  @Field() currency!: string;
  @Field(() => Float) balance!: number;
  @Field(() => Float) available!: number;
  @Field(() => [TransactionType]) transactions!: TransactionType[];
}

@ObjectType()
export class MonthlyStatType {
  @Field() currency!: string;
  @Field() month!: string;
  @Field(() => Float) income!: number;
  @Field(() => Float) expense!: number;
  @Field(() => Int) count!: number;
}

@ObjectType()
export class UserType {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field(() => [AccountType]) accounts!: AccountType[];
  @Field(() => [MonthlyStatType]) monthlyStats!: MonthlyStatType[];
}
