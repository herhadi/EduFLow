import { Module } from '@nestjs/common';
import { TelegramModule } from '../../infrastructure/telegram/telegram.module';
import { ParentPortalController } from './parent-portal.controller';
import { ParentPortalService } from './parent-portal.service';
import { ParentPortalAuthService } from './parent-portal-auth.service';

@Module({
  imports: [TelegramModule],
  controllers: [ParentPortalController],
  providers: [ParentPortalService, ParentPortalAuthService],
  exports: [ParentPortalAuthService],
})
export class ParentPortalModule {}
