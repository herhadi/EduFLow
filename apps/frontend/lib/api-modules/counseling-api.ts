import { request } from '../api-client';

export interface CounselingReferral {
  id: string;
  reason: string;
  summary: string;
  status: 'OPEN' | 'REVIEWED' | 'CONVERTED' | 'CLOSED';
  createdAt: string;
  student: { id: string; name: string; nis: string | null; enrollments: Array<{ class: { name: string } }> };
  createdBy: { name: string };
}
export interface CounselingCase {
  id: string;
  status: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED';
  openedAt: string;
  updatedAt: string;
  student: {
    id: string; name: string; nis: string | null;
    enrollments: Array<{ class: { name: string; grade: string | null } }>;
  };
  _count: { sessionNotes: number };
}
export interface CounselingCaseHistoryItem {
  id: string; action: string; createdAt: string; actor: string;
  fromStatus: string | null; toStatus: string | null;
  fromStatusLabel: string | null; toStatusLabel: string | null; reason: string | null;
}
export interface CounselingCaseDetail extends CounselingCase {
  closedAt: string | null;
  sessionNotes: Array<{ id: string; sessionDate: string; content: string; createdAt: string }>;
}
export const counselingApi = {
  createCounselingReferral: (payload: { studentId: string; reason: string; summary: string }) =>
    request<{ data: { id: string; status: string; createdAt: string }; message: string }>('/counseling/referrals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCounselingReferrals: () => request<{ data: CounselingReferral[] }>('/counseling/referrals'),
  convertCounselingReferral: (id: string) => request<{ data: { id: string } }>(`/counseling/referrals/${id}/convert`, { method: 'POST' }),
  getMyCounselingCases: () => request<{ data: CounselingCase[] }>('/counseling/cases'),
  getCounselingCase: (id: string) => request<{ data: CounselingCaseDetail }>(`/counseling/cases/${id}`),
  getCounselingCaseHistory: (id: string) => request<{ data: CounselingCaseHistoryItem[] }>('/counseling/cases/' + id + '/history'),
  addCounselingSessionNote: (id: string, payload: { sessionDate: string; content: string }) =>
    request<{ data: { id: string } }>(`/counseling/cases/${id}/notes`, { method: 'POST', body: JSON.stringify(payload) }),
  updateCounselingCase: (id: string, status: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED', reopenReason?: string) =>
    request<{ data: { id: string } }>('/counseling/cases/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(reopenReason ? { reopenReason } : {}) }),
    }),
  getCounselingAggregate: () => request<{ data: { referrals: number; activeCases: number; followUpCases: number; closedCases: number } }>('/counseling/aggregate'),
};
