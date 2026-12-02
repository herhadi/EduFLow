import { request } from '../api-client';
import type { ApiResponse } from '../api-types';
export type QuizOptionDraft = { label: string; isCorrect: boolean };
export type QuizQuestionDraft = { type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'SHORT_ANSWER'; prompt: string; points: number; position: number; options: QuizOptionDraft[] };
export type OnlineQuizDraft = { instructions?: string; durationMinutes?: number | null; opensAt?: string | null; closesAt?: string | null; defaultAttempts: number; gradingPolicy: 'HIGHEST' | 'LATEST' | 'FIRST'; shuffleQuestions: boolean; shuffleOptions: boolean; questions: QuizQuestionDraft[] };
export const quizApi = {
  getAssessmentQuiz: (id: string) => request<ApiResponse<{ assessment: unknown; quiz: any }>>('/student-grades/assessments/' + id + '/quiz'),
  saveAssessmentQuiz: (id: string, payload: OnlineQuizDraft) => request<ApiResponse<any>>('/student-grades/assessments/' + id + '/quiz', { method: 'PUT', body: JSON.stringify(payload) }),
  publishAssessmentQuiz: (id: string) => request<ApiResponse<any>>('/student-grades/assessments/' + id + '/quiz/publish', { method: 'POST' }),
  saveQuizOverrides: (id: string, overrides: Array<{ studentId: string; attemptsAllowed: number; opensAt?: string | null; closesAt?: string | null; reason?: string }>) => request<ApiResponse<unknown>>('/student-grades/assessments/' + id + '/quiz/overrides', { method: 'PATCH', body: JSON.stringify({ overrides }) }),
  getAssessmentQuizResults: (id: string) => request<ApiResponse<any[]>>('/student-grades/assessments/' + id + '/quiz/results'),
  gradeOnlineQuizAttempt: (assessmentId: string, attemptId: string, answers: Array<{ questionId: string; awarded: number }>) => request<ApiResponse<any>>('/student-grades/assessments/' + assessmentId + '/quiz/attempts/' + attemptId + '/grade', { method: 'PATCH', body: JSON.stringify({ answers }) }),
  getMyOnlineQuizzes: () => request<ApiResponse<any[]>>('/student-grades/quizzes/mine'),
  getMyReportCards: () => request<ApiResponse<any>>('/student-grades/rapor/mine'),
  startOnlineQuiz: (id: string) => request<ApiResponse<any>>('/student-grades/quizzes/' + id + '/attempts', { method: 'POST' }),
  getOnlineQuizAttempt: (id: string) => request<ApiResponse<any>>('/student-grades/quiz-attempts/' + id),
  saveOnlineQuizAnswers: (id: string, answers: Array<{ questionId: string; optionIds?: string[]; answerText?: string }>) => request<ApiResponse<unknown>>('/student-grades/quiz-attempts/' + id + '/answers', { method: 'PATCH', body: JSON.stringify({ answers }) }),
  submitOnlineQuizAttempt: (id: string) => request<ApiResponse<any>>('/student-grades/quiz-attempts/' + id + '/submit', { method: 'POST' }),
};
