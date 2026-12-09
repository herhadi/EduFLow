import { request } from '../api-client';
import type { ActivityTrailItem, ApiResponse, AttendanceStatus, LoginAuditItem, OperationalDashboardSummary, StudentReportDashboard, SupervisionRecord, SupervisionTeacher, TeacherPerformanceDashboard } from '../api-types';

export const reportingApi = {
  getOperationalDashboard: () =>
    request<ApiResponse<OperationalDashboardSummary>>(
      '/reporting/operational/today',
    ),
  getTeacherPerformance: (from?: string, to?: string) => {
    const params = new URLSearchParams();

    if (from) {
      params.set('from', from);
    }

    if (to) {
      params.set('to', to);
    }

    return request<ApiResponse<TeacherPerformanceDashboard>>(
      `/reporting/teacher-performance${params.size ? `?${params}` : ''}`,
    );
  },
  getSupervisionTeachers: () => request<ApiResponse<SupervisionTeacher[]>>('/reporting/supervision/teachers'),
  getSupervisionRecords: () =>
    request<ApiResponse<SupervisionRecord[]>>('/reporting/supervision'),
  createSupervisionRecord: (payload: {
    teacherId: string; observationDate: string; focus: string; findings: string;
    recommendation: string; followUpOwner?: string; dueDate?: string;
  }) => request<ApiResponse<SupervisionRecord>>('/reporting/supervision', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  updateSupervisionRecord: (id: string, payload: {
    status?: SupervisionRecord['status']; followUpNote?: string; followUpOwner?: string; dueDate?: string | null;
  }) => request<ApiResponse<SupervisionRecord>>('/reporting/supervision/' + id, {
    method: 'PATCH', body: JSON.stringify(payload),
  }),
  getAcademicEvaluation: (schoolYearId?: string, semesterId?: string) => {
    const params = new URLSearchParams();
    if (schoolYearId) params.set('schoolYearId', schoolYearId);
    if (semesterId) params.set('semesterId', semesterId);
    return request<ApiResponse<{
      schoolYears: Array<{ id: string; name: string; startsAt: string; endsAt: string }>;
      semesters: Array<{ id: string; type: 'ODD' | 'EVEN'; startsAt: string; endsAt: string }>;
      selectedSchoolYearId: string | null; selectedSemesterId: string | null; source: string; importedOfficialRapor: boolean;
      semesterComparison: Array<{ semesterId: string; type: "ODD" | "EVEN"; average: number | null; studentCount: number; scoreCount: number }>;
      overall: null | { average: number; studentCount: number; scoreCount: number; classCount: number; subjectCount: number;
        distribution: { below60: number; from60to74: number; from75to89: number; atLeast90: number } };
      classes: Array<{ classId: string; className: string; grade: string | null; subjectCount: number; scoreCount: number; average: number }>;
      subjects: Array<{ classId: string; className: string; grade: string | null; subjectId: string; subjectName: string; scoreCount: number; studentCount: number; average: number; below60: number; from60to74: number; from75to89: number; atLeast90: number }>;
    }>>('/reporting/academic-evaluation' + (params.size ? '?' + params.toString() : ''));
  },
  getStudentReport: (payload: {
    from?: string;
    to?: string;
    classId?: string;
    status?: AttendanceStatus | '';
  }) => {
    const params = new URLSearchParams();

    if (payload.from) {
      params.set('from', payload.from);
    }

    if (payload.to) {
      params.set('to', payload.to);
    }

    if (payload.classId) {
      params.set('classId', payload.classId);
    }

    if (payload.status) {
      params.set('status', payload.status);
    }

    return request<ApiResponse<StudentReportDashboard>>(
      `/reporting/students${params.size ? `?${params}` : ''}`,
    );
  },
  getAuditCalendar: (month: string) => request<ApiResponse<Array<{ date: string; count: number; auditCount: number; loginCount: number; notificationCount: number }>>>(`/audit/calendar?month=${encodeURIComponent(month)}`),
  getActivityTrail: (date?: string) => request<ApiResponse<ActivityTrailItem[]>>(`/audit/activity${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getLoginAudit: (date?: string) => request<ApiResponse<LoginAuditItem[]>>(`/audit/login${date ? `?date=${encodeURIComponent(date)}` : ''}`),
};
