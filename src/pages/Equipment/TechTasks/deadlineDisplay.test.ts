/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import dayjs from 'dayjs';
import { getTechTaskDeadlineKind } from './deadlineDisplay';

const now = dayjs('2026-12-30T15:00:00');

describe('getTechTaskDeadlineKind', () => {
  it('should return empty when deadline is missing', () => {
    expect(getTechTaskDeadlineKind(undefined, 'ACTIVE', now)).toEqual({
      kind: 'empty',
    });
  });

  it('should keep a plain date when the task is finished', () => {
    const result = getTechTaskDeadlineKind(
      '2026-12-28T12:00:00',
      'FINISHED',
      now
    );

    expect(result.kind).toBe('date');
  });

  it('should return tomorrow when an open task is due the next day', () => {
    const result = getTechTaskDeadlineKind(
      '2026-12-31T09:00:00',
      'ACTIVE',
      now
    );

    expect(result.kind).toBe('tomorrow');
  });

  it('should return today when an open task is due today', () => {
    const result = getTechTaskDeadlineKind(
      '2026-12-30T23:00:00',
      'PAUSE',
      now
    );

    expect(result.kind).toBe('today');
  });

  it('should return overdue days when an open task deadline has passed', () => {
    const result = getTechTaskDeadlineKind(
      '2026-12-28T08:00:00',
      'ACTIVE',
      now
    );

    expect(result).toMatchObject({ kind: 'overdue', days: 2 });
  });

  it('should keep a plain date when an open task is due later than tomorrow', () => {
    const result = getTechTaskDeadlineKind(
      '2027-01-05T08:00:00',
      'RETURNED',
      now
    );

    expect(result.kind).toBe('date');
  });
});
