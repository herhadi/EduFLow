import { Controller, Get, Query, Req } from '@nestjs/common';
import { RequestWithUser } from '../../core/http/request-with-user';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuditService } from './audit.service';

@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('calendar')
  getAuditCalendar(@Query('month') month: string) {
    return this.auditService.getAuditCalendar(month);
  }

  @Get('activity')
  getActivityTrail(@Req() request: RequestWithUser, @Query('date') date?: string) {
    return this.auditService.getActivityTrail(date, (request.user.roles ?? []).includes('root'));
  }

  @Get('login')
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  getLoginAudit(@Query('date') date?: string) {
    return this.auditService.getLoginAudit(date);
  }
}
