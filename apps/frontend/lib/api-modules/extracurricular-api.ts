import { request } from '../api-client';
import type { ApiResponse } from '../api-types';

// Types (sebaiknya dipindahkan ke api-types.ts nantinya, tapi didefinisikan di sini untuk isolasi)
export type ExtracurricularProgram = {
  id: string;
  name: string;
  code?: string | null;
  category: string;
  description?: string | null;
  location?: string | null;
  scheduleNotes?: string | null;
  isActive: boolean;
  participationPolicy: 'OPTIONAL' | 'MANDATORY_GRADE';
  mandatoryGrades: number[];
  schoolYear: { id: string; name: string };
  advisors: Array<{ teacher: { id: string; name: string } }>;
  _count: { enrollments: number; sessions: number };
};

export type ExtracurricularSession = {
  id: string;
  startsAt: string;
  status: string;
  extracurricular: { name: string };
  attendanceItems: Array<{
    id: string;
    studentId: string;
    status: 'PRESENT' | 'SICK' | 'EXCUSED' | 'ABSENT';
    student: { id: string; name: string; nis?: string | null };
  }>;
};

export const extracurricularApi = {
  // --- Admin / Operator ---
  getPrograms: (schoolYearId?: string) =>
    request<ApiResponse<ExtracurricularProgram[]>>(
      `/extracurricular/programs${schoolYearId ? `?schoolYearId=${encodeURIComponent(schoolYearId)}` : ''}`
    ),
  createProgram: (payload: {
    schoolYearId: string;
    name: string;
    code?: string;
    category: string;
    description?: string;
    location?: string;
    scheduleNotes?: string;
    participationPolicy: 'OPTIONAL' | 'MANDATORY_GRADE';
    mandatoryGrades: number[];
  }) =>
    request<ApiResponse<ExtracurricularProgram>>('/extracurricular/programs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProgram: (id: string, payload: Partial<{ name: string }>) =>
    request<ApiResponse<ExtracurricularProgram>>(`/extracurricular/programs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  archiveProgram: (id: string) =>
    request<ApiResponse<ExtracurricularProgram>>(`/extracurricular/programs/${id}/archive`, {
      method: 'POST',
      body: '{}',
    }),
  getProgramMembers: (id: string) =>
    request<ApiResponse<Array<{ id: string; enrollmentType: 'MANDATORY' | 'VOLUNTARY'; student: { id: string; name: string; nis?: string | null } }>>>(
      `/extracurricular/programs/${id}/members`
    ),
  addProgramMembers: (id: string, members: Array<{ studentId: string; enrollmentType: 'MANDATORY' | 'VOLUNTARY' }>) =>
    request<ApiResponse<unknown>>(`/extracurricular/programs/${id}/members`, {
      method: 'POST',
      body: JSON.stringify({ members }),
    }),
  updateProgramAdvisors: (id: string, teacherIds: string[]) =>
    request<ApiResponse<unknown>>(`/extracurricular/programs/${id}/advisors`, {
      method: 'POST',
      body: JSON.stringify({ teacherIds }),
    }),
  syncMandatoryMembers: (id: string) =>
    request<ApiResponse<unknown>>(`/extracurricular/programs/${id}/sync-mandatory-members`, {
      method: 'POST',
      body: '{}',
    }),
  getExtracurricularReports: () =>
    request<ApiResponse<Array<{ sessionId: string; programName: string; startsAt: string; total: number; present: number; sick: number; excused: number; absent: number }>>>(
      '/extracurricular/reports'
    ),

  // --- Teacher ---
  getMyPrograms: () =>
    request<ApiResponse<Array<{ id: string; name: string; schoolYear?: { name: string } }>>>(
      '/extracurricular/me/programs'
    ),
  createSession: (programId: string, payload: { startsAt: string; location?: string; activityNotes?: string }) =>
    request<ApiResponse<ExtracurricularSession>>(`/extracurricular/programs/${programId}/sessions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveAttendance: (sessionId: string, items: Array<{ studentId: string; status: string }>) =>
    request<ApiResponse<ExtracurricularSession>>(`/extracurricular/sessions/${sessionId}/attendance`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  submitExtracurricularAttendance: (sessionId: string) =>
    request<ApiResponse<ExtracurricularSession>>(`/extracurricular/sessions/${sessionId}/submit`, {
      method: 'POST',
      body: '{}',
    }),
  submitCorrection: (sessionId: string, items: Array<{ studentId: string; status: string; reason: string }>) =>
    request<ApiResponse<ExtracurricularSession>>(`/extracurricular/sessions/${sessionId}/corrections`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
};
