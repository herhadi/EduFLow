import { Body, Controller, Get, Headers, Param, Post, Query, Req } from '@nestjs/common';
import { RequestWithUser } from '../../core/http/request-with-user';
import { Public } from '../../common/decorators/public.decorator';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ParentPortalService } from './parent-portal.service';
import { ParentPortalAuthService } from './parent-portal-auth.service';

@Controller('parent-portal')
export class ParentPortalController {
  constructor(private readonly portal: ParentPortalService, private readonly auth: ParentPortalAuthService) {}

  @Public()
  @Post('activation/start')
  startActivation(@Body() body: { code?: string }) { return this.auth.startActivation(body.code ?? ''); }

  @Public()
  @Post('otp/request')
  requestOtp(@Body() body: { contact?: string }) { return this.auth.requestOtp(body.contact ?? ''); }

  @Public()
  @Post('otp/verify')
  verifyOtp(@Body() body: { contact?: string; otp?: string }) { return this.auth.verifyOtp(body.contact ?? '', body.otp ?? ''); }

  @Public()
  @Get('summary')
  async getSummary(@Headers('x-parent-portal-token') token?: string) {
    const guardianId = await this.auth.getGuardianIdFromSession(token);
    return this.portal.getPortalByGuardianId(guardianId);
  }

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Post('admin/activation-codes')
  generateActivationCodes() { return this.auth.generateActivationCodes(); }

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Get('admin/recovery-search')
  searchGuardiansForRecovery(@Query('q') query = '') { return this.auth.searchGuardiansForRecovery(query); }

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Post('admin/guardians/:id/recover-telegram')
  recoverTelegramAccess(@Param('id') id: string, @Body() body: { verificationNote?: string }, @Req() request: RequestWithUser) {
    return this.auth.recoverTelegramAccess(id, body.verificationNote ?? '', request.user.id);
  }
}
