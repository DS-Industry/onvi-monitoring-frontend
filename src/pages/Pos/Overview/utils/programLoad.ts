import type { Program } from '@/services/api/pos';

/** Self-service is compared by running time, robots by number of launches. */
export type LoadMetric = 'minutes' | 'launches';

export type LoadTotals = {
  minutes: number;
  launches: number;
  revenue: number;
};

export type ProgramTotals = LoadTotals & { name: string };

export type DeviceLoad = LoadTotals & {
  id: number;
  name: string;
  byProgram: Map<string, LoadTotals>;
};

export type ProgramLoad = {
  total: LoadTotals;
  /** Most used first. */
  programs: ProgramTotals[];
  /** Most loaded first; devices that ran nothing are left out. */
  devices: DeviceLoad[];
};

const emptyTotals = (): LoadTotals => ({ minutes: 0, launches: 0, revenue: 0 });

const add = (target: LoadTotals, value: LoadTotals) => {
  target.minutes += value.minutes;
  target.launches += value.launches;
  target.revenue += value.revenue;
};

export const getShare = (value: number, total: number): number =>
  total > 0 ? (value / total) * 100 : 0;

export function buildProgramLoad(
  source: Program[],
  metric: LoadMetric
): ProgramLoad {
  const total = emptyTotals();
  const programs = new Map<string, ProgramTotals>();
  const devices: DeviceLoad[] = [];

  source.forEach(({ id, name, programsInfo }) => {
    const device: DeviceLoad = {
      id,
      name,
      ...emptyTotals(),
      byProgram: new Map(),
    };

    programsInfo?.forEach(info => {
      const value: LoadTotals = {
        minutes: Number(info.totalTime) || 0,
        launches: Number(info.counter) || 0,
        revenue: Number(info.totalProfit) || 0,
      };
      const program = programs.get(info.programName) ?? {
        name: info.programName,
        ...emptyTotals(),
      };
      const cell = device.byProgram.get(info.programName) ?? emptyTotals();

      add(program, value);
      add(cell, value);
      add(device, value);
      add(total, value);
      programs.set(info.programName, program);
      device.byProgram.set(info.programName, cell);
    });

    if (device[metric] > 0) devices.push(device);
  });

  const byMetric = (a: LoadTotals, b: LoadTotals) => b[metric] - a[metric];

  return {
    total,
    programs: [...programs.values()]
      .filter(program => program[metric] > 0)
      .sort(byMetric),
    devices: devices.sort(byMetric),
  };
}
