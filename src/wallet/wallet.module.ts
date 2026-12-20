import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { WalletService } from './wallet.service.js';

@Module({
  providers: [UserService, WalletService],
  exports: [UserService, WalletService],
})
export class WalletModule {}
