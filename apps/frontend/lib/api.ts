import { quizApi } from './api-modules/quiz-api';
import { counselingApi } from './api-modules/counseling-api';
import { academicApi } from './api-modules/academic-api';
import { authApi } from './api-modules/auth-api';
import { extracurricularApi } from './api-modules/extracurricular-api';
import { gradesApi } from './api-modules/grades-api';
import { importExportApi } from './api-modules/import-export-api';
import { journalApi } from './api-modules/journal-api';
import { notificationApi } from './api-modules/notification-api';
import { operationsApi } from './api-modules/operations-api';
import { parentApi } from './api-modules/parent-api';
import { planningApi } from './api-modules/planning-api';
import { reportingApi } from './api-modules/reporting-api';
import { scheduleApi } from './api-modules/schedule-api';

export type * from './api-types';
export type * from './api-modules/extracurricular-api';

type UnionToIntersection<T> = (T extends unknown ? (value: T) => void : never) extends
  (value: infer I) => void
  ? I
  : never;

/**
 * Gabungkan API berdasarkan domain tanpa membiarkan method dengan nama sama
 * saling menimpa secara diam-diam.
 */
function mergeApiModules<const T extends readonly object[]>(
  ...modules: T
): UnionToIntersection<T[number]> {
  const merged: Record<string, unknown> = {};

  for (const module of modules) {
    for (const [name, implementation] of Object.entries(module)) {
      if (Object.prototype.hasOwnProperty.call(merged, name)) {
        throw new Error(`Duplicate API method "${name}" found while composing API modules.`);
      }

      merged[name] = implementation;
    }
  }

  return merged as UnionToIntersection<T[number]>;
}

export const api = mergeApiModules(
  authApi,
  academicApi,
  planningApi,
  gradesApi,
  scheduleApi,
  notificationApi,
  reportingApi,
  operationsApi,
  importExportApi,
  journalApi,
  parentApi,
  quizApi,
  counselingApi,
  extracurricularApi,
);
