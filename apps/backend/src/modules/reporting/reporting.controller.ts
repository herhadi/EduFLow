import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req, Res } from '@nestjs/common';
import { Response } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ReportingService } from './reporting.service';
import { RequestWithUser } from '../../core/http/request-with-user';

@RequirePermissions(PERMISSIONS.REPORTING_READ)
@Controller('reporting')
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Get('operational/today')
  getOperationalToday() {
    return this.reportingService.getOperationalToday();
  }

  @Get('teacher-performance')
  getTeacherPerformance(
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
  ) {
    return this.reportingService.getTeacherPerformance({ from, to });
  }

  @Get('supervision/teachers')
  @RequirePermissions(PERMISSIONS.PRINCIPAL_SUPERVISION_READ)
  getSupervisionTeachers() { return this.reportingService.getSupervisionTeachers(); }

  @Get('supervision')
  @RequirePermissions(PERMISSIONS.PRINCIPAL_SUPERVISION_READ)
  getSupervisionRecords() { return this.reportingService.getSupervisionRecords(); }

  @Post('supervision')
  @RequirePermissions(PERMISSIONS.PRINCIPAL_SUPERVISION_MANAGE)
  createSupervisionRecord(@Req() request: RequestWithUser, @Body() body: {
    teacherId: string; observationDate: string; focus: string; findings: string;
    recommendation: string; followUpOwner?: string; dueDate?: string;
  }) { return this.reportingService.createSupervisionRecord(request.user.id, body); }

  @Patch('supervision/:id')
  @RequirePermissions(PERMISSIONS.PRINCIPAL_SUPERVISION_MANAGE)
  updateSupervisionRecord(@Req() request: RequestWithUser, @Param('id') id: string, @Body() body: {
    status?: string; followUpNote?: string; followUpOwner?: string; dueDate?: string | null;
  }) { return this.reportingService.updateSupervisionRecord(request.user.id, id, body); }

  @Get('report-period-options')
  getReportPeriodOptions(@Query('schoolYearId') schoolYearId?: string) {
    return this.reportingService.getReportPeriodOptions(schoolYearId);
  }

  @Get('academic-evaluation')
  getAcademicEvaluation(@Req() request: RequestWithUser, @Query('schoolYearId') schoolYearId?: string, @Query('semesterId') semesterId?: string) {
    if (!(request.user.roles ?? []).includes('kepala_sekolah')) throw new ForbiddenException('Laporan evaluasi akademik hanya tersedia untuk Kepala Sekolah.');
    return this.reportingService.getAcademicEvaluation(schoolYearId, semesterId);
  }

  @Get('students')
  getStudentReport(
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('classId') classId: string | undefined,
    @Query('status') status: string | undefined,
  ) {
    return this.reportingService.getStudentReport({ classId, from, status, to });
  }

  @Get('exports/:reportType/data')
  async getReportData(
    @Param('reportType') reportType: string,
    @Query('date') date: string | undefined,
    @Query('month') month: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
  ) {
    return this.reportingService.getReportData({ reportType, date, month, from, to });
  }

  @Get('exports/:reportType')
  async exportReport(
    @Param('reportType') reportType: string,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Query('date') date: string | undefined,
    @Query('month') month: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('paper') paper: string | undefined,
    @Query('orientation') orientation: string | undefined,
    @Query('inline') inline: string | undefined,
    @Res() response: Response,
  ) {
    const exportedReport = await this.reportingService.exportReport({
      reportType,
      format,
      date,
      month,
      from,
      to,
      paper,
      orientation,
    });

    response.setHeader('Content-Type', exportedReport.contentType);
    response.setHeader(
      'Content-Disposition',
      (format === 'pdf' && inline === 'true' ? 'inline; filename="' : 'attachment; filename="') + exportedReport.filename + '"',
    );
    response.send(exportedReport.buffer);
  }
}
