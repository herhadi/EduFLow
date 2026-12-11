import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { CounselingController } from './counseling.controller';
import { CounselingService } from './counseling.service';

@Module({
  imports: [AuditModule],
  controllers: [CounselingController],
  providers: [CounselingService],
})
export class CounselingModule {}
