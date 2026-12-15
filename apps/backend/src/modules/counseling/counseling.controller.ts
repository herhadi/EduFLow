import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequestWithUser } from '../../core/http/request-with-user';
import { CounselingService } from './counseling.service';
import { CreateCounselingReferralDto } from './dto/create-counseling-referral.dto';
import { CreateCounselingNoteDto } from './dto/create-counseling-note.dto';
import { UpdateCounselingCaseDto } from './dto/update-counseling-case.dto';

@Controller('counseling')
export class CounselingController {
  constructor(private readonly counseling: CounselingService) {}

  @Get('referrals')
  @RequirePermissions(PERMISSIONS.COUNSELING_REFERRAL_READ_ASSIGNED)
  getReferrals() {
    return this.counseling.getOpenReferrals();
  }

  @Post('referrals')
  @RequirePermissions(PERMISSIONS.COUNSELING_REFERRAL_CREATE)
  createReferral(@Req() req: RequestWithUser, @Body() dto: CreateCounselingReferralDto) {
    return this.counseling.createReferral(req.user.id, req.user.roles ?? [], dto);
  }

  @Post('referrals/:id/convert')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  convertReferral(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.counseling.convertReferral(id, req.user.id);
  }

  @Get('cases')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  getMyCases(@Req() req: RequestWithUser) {
    return this.counseling.getMyCases(req.user.id);
  }

  @Get('cases/:id')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  getCase(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.counseling.getCase(id, req.user.id);
  }

  @Get('cases/:id/history')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  getCaseHistory(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.counseling.getCaseHistory(id, req.user.id);
  }

  @Post('cases/:id/notes')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  addSessionNote(@Param('id') id: string, @Req() req: RequestWithUser, @Body() dto: CreateCounselingNoteDto) {
    return this.counseling.addSessionNote(id, req.user.id, dto);
  }

  @Patch('cases/:id')
  @RequirePermissions(PERMISSIONS.COUNSELING_CASE_MANAGE_ASSIGNED)
  updateCase(@Param('id') id: string, @Req() req: RequestWithUser, @Body() dto: UpdateCounselingCaseDto) {
    return this.counseling.updateCase(id, req.user.id, dto);
  }

  @Get('aggregate')
  @RequirePermissions(PERMISSIONS.COUNSELING_REPORT_READ_AGGREGATE)
  getAggregate() {
    return this.counseling.getAggregate();
  }
}
