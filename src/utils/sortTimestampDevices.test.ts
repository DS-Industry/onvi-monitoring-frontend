/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import { sortTimestampDevices } from './sortTimestampDevices';

describe('sortTimestampDevices', () => {
  it('should order posts by number, then vacuums, then other types', () => {
    const sorted = sortTimestampDevices([
      { deviceName: 'Пылесос 2' },
      { deviceName: 'Пост 10' },
      { deviceName: 'Сушилка 1' },
      { deviceName: 'Пост 2' },
      { deviceName: 'Пылесос 1' },
      { deviceName: 'Пост 1' },
      { deviceName: 'Портал 1' },
    ]);

    expect(sorted.map(item => item.deviceName)).toEqual([
      'Пост 1',
      'Пост 2',
      'Пост 10',
      'Портал 1',
      'Пылесос 1',
      'Пылесос 2',
      'Сушилка 1',
    ]);
  });

  it('should order compound numbers such as 1-1 before 1-2 and 2-1', () => {
    const sorted = sortTimestampDevices([
      { deviceName: 'Пылесос 2-1' },
      { deviceName: 'Пылесос 1-2' },
      { deviceName: 'Пылесос 1-10' },
      { deviceName: 'Пылесос 1-1' },
    ]);

    expect(sorted.map(item => item.deviceName)).toEqual([
      'Пылесос 1-1',
      'Пылесос 1-2',
      'Пылесос 1-10',
      'Пылесос 2-1',
    ]);
  });

  it('should keep unknown names after known types', () => {
    const sorted = sortTimestampDevices([
      { deviceName: 'Касса' },
      { deviceName: 'Пост 1' },
    ]);

    expect(sorted.map(item => item.deviceName)).toEqual(['Пост 1', 'Касса']);
  });
});
