import { request } from '../api-client';
import type {
  ApiResponse,
  ParentPortalSummary,
  StudentLeaveRequest,
  StudentLeaveRequestType,
  ParentPortalStudent,
} from '../api-types';

export interface ParentPortalActivationCode {
  guardianId: string;
  name: string;
  code: string;
}

export const parentApi = {
  searchParentPortalRecoveryGuardians: (query: string) =>
    request<ApiResponse<Array<{ id: string; name: string; phone: string | null; email: string | null; telegramLinked: boolean }>>>(`/parent-portal/admin/recovery-search?q=${encodeURIComponent(query)}`),
  recoverParentPortalTelegram: (guardianId: string, verificationNote: string) =>
    request<ApiResponse<ParentPortalActivationCode>>(`/parent-portal/admin/guardians/${guardianId}/recover-telegram`, {
      method: 'POST', body: JSON.stringify({ verificationNote }),
    }),
  generateParentPortalActivationCodes: () =>
    request<ApiResponse<ParentPortalActivationCode[]>>('/parent-portal/admin/activation-codes', {
      method: 'POST',
    }),
  startParentPortalActivation: (code: string) =>
    request<ApiResponse<{ botUrl: string }>>('/parent-portal/activation/start', {
      method: 'POST', body: JSON.stringify({ code }),
    }),
  requestParentPortalOtp: (contact: string) =>
    request<ApiResponse<null>>('/parent-portal/otp/request', {
      method: 'POST', body: JSON.stringify({ contact }),
    }),
  verifyParentPortalOtp: (contact: string, otp: string) =>
    request<ApiResponse<{ accessToken: string }>>('/parent-portal/otp/verify', {
      method: 'POST', body: JSON.stringify({ contact, otp }),
    }),
  getParentPortalSummary: (token: string) =>
    request<ApiResponse<ParentPortalSummary>>('/parent-portal/summary', {
      headers: { 'x-parent-portal-token': token },
    }),
  getMyStudentChildren: () =>
    request<ApiResponse<Array<Pick<ParentPortalStudent, 'id' | 'name' | 'activeClass'>>>>('/student-leaves/children'),
  getMyStudentLeaveRequests: () =>
    request<ApiResponse<StudentLeaveRequest[]>>('/student-leaves/mine'),
  createMyStudentLeaveRequest: (payload: {
    studentId: string;
    dateFrom: string;
    dateTo: string;
    type: StudentLeaveRequestType;
    reason: string;
  }) =>
    request<ApiResponse<StudentLeaveRequest>>('/student-leaves/mine', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStudentLeaveReviewQueue: () =>
    request<ApiResponse<StudentLeaveRequest[]>>('/student-leaves/review'),
  reviewStudentLeaveRequest: (
    id: string,
    payload: { status: 'APPROVED' | 'REJECTED'; reviewNote?: string },
  ) =>
    request<ApiResponse<StudentLeaveRequest>>(`/student-leaves/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
