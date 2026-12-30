import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PERMISSIONS } from '../../common/constants/permissions';
import { FinanceService } from './finance.service';

@Controller('finance')
@RequirePermissions(PERMISSIONS.FINANCE_READ)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('fee-types')
  getFeeTypes() {
    return this.financeService.getFeeTypes();
  }

  @Get('payment-methods')
  getPaymentMethods() {
    return this.financeService.getPaymentMethods();
  }

  @Get('invoices')
  getInvoices(
    @Query('studentId') studentId?: string,
    @Query('guardianId') guardianId?: string,
  ) {
    return this.financeService.getInvoices(studentId, guardianId);
  }

  @Get('payments')
  getPayments(
    @Query('invoiceId') invoiceId?: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.financeService.getPayments(invoiceId, studentId);
  }
}
