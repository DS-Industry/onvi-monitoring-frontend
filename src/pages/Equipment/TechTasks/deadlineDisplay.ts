import dayjs, { Dayjs } from 'dayjs';

export type TechTaskDeadlineKind =
  | { kind: 'empty' }
  | { kind: 'date'; date: Dayjs }
  | { kind: 'today'; date: Dayjs }
  | { kind: 'tomorrow'; date: Dayjs }
  | { kind: 'overdue'; date: Dayjs; days: number };

export function getTechTaskDeadlineKind(
  endSpecifiedDate: Date | string | undefined,
  statusCode: string | undefined,
  now: Dayjs = dayjs()
): TechTaskDeadlineKind {
  if (!endSpecifiedDate) {
    return { kind: 'empty' };
  }

  const date = dayjs(endSpecifiedDate);
  if (!date.isValid()) {
    return { kind: 'empty' };
  }

  if (statusCode === 'FINISHED') {
    return { kind: 'date', date };
  }

  const daysUntilDeadline = date.startOf('day').diff(now.startOf('day'), 'day');

  if (daysUntilDeadline < 0) {
    return { kind: 'overdue', date, days: Math.abs(daysUntilDeadline) };
  }

  if (daysUntilDeadline === 0) {
    return { kind: 'today', date };
  }

  if (daysUntilDeadline === 1) {
    return { kind: 'tomorrow', date };
  }

  return { kind: 'date', date };
}
