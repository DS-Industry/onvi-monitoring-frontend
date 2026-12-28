import { describe, expect, it } from 'vitest';
import type { Program } from '@/services/api/pos';
import { buildProgramLoad, getShare } from './programLoad';

const program = (
  programName: string,
  totalTime: number,
  counter: number,
  totalProfit = 0
) => ({ programName, totalTime, counter, totalProfit, averageTime: '' });

const devices: Program[] = [
  { id: 1, name: 'Пост 1', programsInfo: [program('Вода', 10, 9)] },
  {
    id: 2,
    name: 'Пост 2',
    programsInfo: [program('Вода', 30, 1), program('Воск', 60, 2, 500)],
  },
  { id: 3, name: 'Терминал', programsInfo: [] },
];

describe('buildProgramLoad', () => {
  it('ranks programs and devices by time and drops unused devices', () => {
    const load = buildProgramLoad(devices, 'minutes');

    expect(load.total).toEqual({ minutes: 100, launches: 12, revenue: 500 });
    expect(load.programs.map(item => [item.name, item.minutes])).toEqual([
      ['Воск', 60],
      ['Вода', 40],
    ]);
    expect(load.devices.map(item => item.name)).toEqual(['Пост 2', 'Пост 1']);
    expect(load.devices[0].byProgram.get('Вода')?.minutes).toBe(30);
  });

  it('ranks by launches for robots', () => {
    const load = buildProgramLoad(devices, 'launches');

    expect(load.programs.map(item => item.name)).toEqual(['Вода', 'Воск']);
    expect(load.devices.map(item => item.name)).toEqual(['Пост 1', 'Пост 2']);
  });

  it('gives a zero share when nothing ran', () => {
    expect(getShare(0, 0)).toBe(0);
  });
});
