import { request, upload } from '../api-client';
import type { ApiResponse, AppUser, Attendance, AttendanceStatus, DailyAgenda, HomeroomOverview, Schedule, SchoolClass, SchoolYear, CloneSchoolYearMasterResult, Semester, Student, Subject, Teacher, TeacherAssignmentStatus, TeacherDashboardSummary, TeacherSchoolYearAssignment, AcademicCalendarEvent, AcademicCalendarEventType, AcademicCalendarWeek } from '../api-types';

export const academicApi = {
  getAcademicCalendarWeeks: (params: { schoolYearId?: string; from?: string; to?: string }) => {
    const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])));
    return request<ApiResponse<AcademicCalendarWeek[]>>(`/academic/calendar/weeks?${query.toString()}`);
  },
  saveAcademicCalendarWeek: (payload: Omit<AcademicCalendarWeek, "id"> & { id?: string }) =>
    request<ApiResponse<AcademicCalendarWeek>>("/academic/calendar/weeks", { method: "POST", body: JSON.stringify(payload) }),
  deleteAcademicCalendarWeek: (id: string) =>
    request<ApiResponse<AcademicCalendarWeek>>(`/academic/calendar/weeks/${id}`, { method: "DELETE" }),
  getAcademicCalendarEvents: (schoolYearId: string) =>
    request<ApiResponse<AcademicCalendarEvent[]>>('/academic/calendar/events?schoolYearId=' + encodeURIComponent(schoolYearId)),
  createAcademicCalendarEvent: (payload: { schoolYearId: string; title: string; type: AcademicCalendarEventType; startsAt: string; endsAt: string; description?: string; blocksAgenda?: boolean }) =>
    request<ApiResponse<AcademicCalendarEvent>>('/academic/calendar/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateAcademicCalendarEvent: (id: string, payload: Partial<{ title: string; type: AcademicCalendarEventType; startsAt: string; endsAt: string; description: string | null; blocksAgenda: boolean }>) =>
    request<ApiResponse<AcademicCalendarEvent>>('/academic/calendar/events/' + id, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAcademicCalendarEvent: (id: string) =>
    request<ApiResponse<AcademicCalendarEvent>>('/academic/calendar/events/' + id, { method: 'DELETE' }),
  getSchoolYears: () =>
    request<ApiResponse<SchoolYear[]>>('/academic/school-years'),
  createSchoolYear: (payload: { name: string }) =>
    request<ApiResponse<SchoolYear>>('/academic/school-years', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMorningAssemblySettings: (id: string, payload: { enabled: boolean; startsAt: string; endsAt: string }) =>
    request<ApiResponse<SchoolYear>>(`/academic/school-years/${id}/morning-assembly`, { method: 'PATCH', body: JSON.stringify(payload) }),
  cloneSchoolYearMaster: (payload: {
    sourceSchoolYearId: string;
    targetSchoolYearId: string;
    includeClasses?: boolean;
    includeTimeSlots?: boolean;
    includeClassActivities?: boolean;
  }) =>
    request<ApiResponse<CloneSchoolYearMasterResult>>('/academic/school-years/clone-master', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSemesters: (schoolYearId?: string) =>
    request<ApiResponse<Semester[]>>(
      `/academic/semesters${schoolYearId ? `?schoolYearId=${schoolYearId}` : ''}`,
    ),
  updateSemesterDates: (id: string, payload: { startsAt: string; endsAt: string }) =>
    request<ApiResponse<Semester>>(`/academic/semesters/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getClasses: (schoolYearId?: string) =>
    request<ApiResponse<SchoolClass[]>>(
      `/academic/classes${schoolYearId ? `?schoolYearId=${schoolYearId}` : ''}`,
    ),
  createClass: (payload: {
    schoolYearId: string;
    name: string;
    code?: string;
    grade?: string;
  }) =>
    request<ApiResponse<SchoolClass>>('/academic/classes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteClass: (id: string) =>
    request<ApiResponse<SchoolClass>>(`/academic/classes/${id}`, {
      method: 'DELETE',
    }),
  getSubjects: () => request<ApiResponse<Subject[]>>('/academic/subjects'),
  createSubject: (payload: { name: string; code?: string }) =>
    request<ApiResponse<Subject>>('/academic/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteSubject: (id: string) =>
    request<ApiResponse<Subject>>(`/academic/subjects/${id}`, {
      method: 'DELETE',
    }),
  getTeachers: () => request<ApiResponse<Teacher[]>>('/academic/teachers'),
  getTeachersForAccess: () => request<ApiResponse<Teacher[]>>('/academic/teachers/access-list'),
  provisionMissingTeacherAccounts: () =>
    request<ApiResponse<{ created: number; remaining: number }>>('/academic/teachers/provision-accounts', { method: 'POST' }),
  createTeacher: (payload: {
    name: string;
    nip?: string;
    phone?: string;
    email?: string;
  }) =>
    request<ApiResponse<Teacher>>('/academic/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTeacher: (id: string, payload: Partial<Pick<Teacher, 'name' | 'nip' | 'nuptk' | 'phone' | 'email' | 'telegramId' | 'photoUrl'>>) =>
    request<ApiResponse<Teacher>>(`/academic/teachers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadTeacherPhoto: (id: string, file: File) =>
    upload<ApiResponse<Teacher>>(`/academic/teachers/${id}/photo`, file),
  configureTeacherAccount: (
    id: string,
    payload: {
      username: string;
      email?: string;
      roles: string[];
    },
  ) =>
    request<ApiResponse<AppUser>>(`/academic/teachers/${id}/account`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetTeacherPassword: (id: string) =>
    request<ApiResponse<{ id: string }>>(`/academic/teachers/${id}/reset-password`, {
      method: 'POST',
    }),
  setTeacherSubjects: (id: string, subjectIds: string[]) =>
    request<ApiResponse<Teacher>>(`/academic/teachers/${id}/subjects`, {
      method: 'PATCH',
      body: JSON.stringify({ subjectIds }),
    }),
  getTeacherSchoolYearAssignments: (id: string) =>
    request<ApiResponse<TeacherSchoolYearAssignment[]>>(`/academic/teachers/${id}/assignments`),
  setTeacherSchoolYearAssignment: (
    id: string,
    schoolYearId: string,
    payload: { status: TeacherAssignmentStatus; subjectIds: string[]; notes?: string },
  ) =>
    request<ApiResponse<TeacherSchoolYearAssignment>>(`/academic/teachers/${id}/assignments/${schoolYearId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  setClassHomeroomTeacher: (id: string, teacherId?: string | null) =>
    request<ApiResponse<SchoolClass>>(`/academic/classes/${id}/homeroom-teacher`, {
      method: 'PATCH',
      body: JSON.stringify({ teacherId }),
    }),
  deleteTeacher: (id: string) =>
    request<ApiResponse<Teacher>>(`/academic/teachers/${id}`, {
      method: 'DELETE',
    }),
  deleteTeacherPermanently: (id: string) =>
    request<ApiResponse<Teacher>>(`/academic/teachers/${id}/permanent`, {
      method: 'DELETE',
    }),
  getStudents: () => request<ApiResponse<Student[]>>('/academic/students'),
  getSchedules: () => request<ApiResponse<Schedule[]>>('/academic/schedules'),
  getScheduleRevisions: (id: string) =>
    request<ApiResponse<NonNullable<Schedule['revisions']>>>(`/academic/schedules/${id}/revisions`),
  cancelScheduleRevision: (id: string, revisionId: string) =>
    request<ApiResponse<Schedule>>(`/academic/schedules/${id}/revisions/${revisionId}`, {
      method: 'DELETE',
    }),
  getMySchedules: () =>
    request<ApiResponse<Schedule[]>>('/academic/me/schedules'),
  getMyAgendas: (date?: string, range?: { from: string; to: string }) => {
    const query = date ? `?date=${date}` : range ? `?from=${range.from}&to=${range.to}` : '';
    return request<ApiResponse<DailyAgenda[]>>(`/academic/me/agendas${query}`);
  },
  getMyDashboard: () => request<ApiResponse<TeacherDashboardSummary>>('/academic/me/dashboard'),
  openClass: (agendaId: string) => request<ApiResponse<Attendance>>('/attendance/open-class', { method: 'POST', body: JSON.stringify({ agendaId }) }),
  getAttendance: (id: string) => request<ApiResponse<Attendance>>(`/attendance/${id}`),
  uploadAttendanceClassPhoto: (id: string, file: File, metadata?: {
    accuracy?: number;
    latitude?: number;
    longitude?: number;
    takenAt?: string;
  }) => upload<ApiResponse<Attendance>>(`/attendance/${id}/class-photo`, file, metadata),
  requestLateAttendanceSubmit: (id: string, reason?: string) =>
    request<ApiResponse<{ attendanceId: string; agendaId: string }>>(`/attendance/${id}/late-submit-request`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  submitAttendance: (payload: {
    attendanceId: string;
    notes?: string;
    teacherPresent?: boolean;
    studentAttendanceDone?: boolean;
    materialFilled?: boolean;
    classPhotoDone?: boolean;
    issueNotes?: string;
    items: Array<{ attendanceItemId: string; status: AttendanceStatus; notes?: string }>;
  }) => request<ApiResponse<Attendance>>('/attendance/submit', { method: 'POST', body: JSON.stringify(payload) }),
  getMySubjects: () => request<ApiResponse<Subject[]>>('/academic/me/subjects'),
  getMyHomeroom: () => request<ApiResponse<HomeroomOverview>>('/academic/me/homeroom'),
  getPromotionRecommendations: (schoolYearId: string) => request<ApiResponse<any[]>>('/academic/promotion/recommendations?schoolYearId=' + encodeURIComponent(schoolYearId)),
  savePromotionRecommendation: (enrollmentId: string, payload: { recommendation: 'PROMOTE' | 'REVIEW' | 'RETAIN'; note?: string }) =>
    request<ApiResponse<any>>('/academic/promotion/recommendations/' + enrollmentId, { method: 'PATCH', body: JSON.stringify(payload) }),
  finalizeStudentPromotion: (payload: { sourceSchoolYearId: string; targetSchoolYearId: string; meetingDate: string; meetingNotes?: string; decisions: Array<{ enrollmentId: string; decision: 'PROMOTED' | 'RETAINED' | 'GRADUATED'; targetClassId?: string; note?: string }> }) =>
    request<ApiResponse<any>>('/academic/promotion/finalize', { method: 'POST', body: JSON.stringify(payload) }),

};
