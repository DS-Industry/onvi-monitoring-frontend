import { describe, expect, it } from 'vitest';
import { EIncidentStatus, type Incident } from '@/services/api/equipment';
import { buildChemistryChartData, shortPeriod } from './chemistryChartData';
import { buildIncidentChartData } from './incidentChartData';

const JANUARY = '30.01.2026, 10:00:00 - 05.02.2026, 10:00:00';
const FEBRUARY = '05.02.2026, 10:00:00 - 12.02.2026, 10:00:00';

const rate = (code: string, spent: string, recalculation: string) => ({
  code,
  spent,
  recalculation,
  time: '',
  service: '',
});

describe('buildChemistryChartData', () => {
  it('sums by type and puts periods in date order', () => {
    const data = buildChemistryChartData(
      [
        {
          techTaskId: 2,
          period: FEBRUARY,
          techRateInfos: [rate('SOAP', '10', '12.5'), rate('SALT', '99', '99')],
        },
        {
          techTaskId: 1,
          period: JANUARY,
          techRateInfos: [rate('SOAP', '5,5', '4')],
        },
      ],
      ['SOAP', 'WAX']
    );

    expect(data.periods.map(item => item.period)).toEqual([JANUARY, FEBRUARY]);
    expect([...data.totals]).toEqual([
      ['SOAP', { fact: 15.5, recalculated: 16.5 }],
    ]);
    expect(data.hasRecalculation).toBe(true);
  });

  it('knows when there is no recalculation, as for robots', () => {
    const data = buildChemistryChartData(
      [{ techTaskId: 1, period: JANUARY, techRateInfos: [rate('SOAP', '5', '')] }],
      ['SOAP']
    );

    expect(data.hasRecalculation).toBe(false);
  });

  it('shortens the period for the axis', () => {
    expect(shortPeriod(JANUARY)).toBe('30.01 – 05.02');
  });
});

describe('buildIncidentChartData', () => {
  const incident = (
    appearanceDate: string,
    status: EIncidentStatus,
    equipmentKnot = '',
    downtime = 'Нет'
  ) =>
    ({ appearanceDate, status, equipmentKnot, downtime }) as unknown as Incident;

  it('keeps old unresolved incidents out of the daily chart only', () => {
    const data = buildIncidentChartData(
      [
        incident('2026-01-05T10:00', EIncidentStatus.NEW, 'Насос'),
        incident('2026-02-03T10:00', EIncidentStatus.RESOLVED, 'Насос', 'Да'),
        incident('2026-02-02T10:00', EIncidentStatus.RESOLVED),
      ],
      '2026-02-01T00:00',
      '2026-02-28T23:59'
    );

    expect(data).toEqual({
      total: 3,
      open: 1,
      withDowntime: 1,
      outsidePeriod: 1,
      byDay: [
        { label: '2026-02-02', open: 0, resolved: 1 },
        { label: '2026-02-03', open: 0, resolved: 1 },
      ],
      byKnot: [
        { label: 'Насос', open: 1, resolved: 1 },
        { label: '', open: 0, resolved: 1 },
      ],
    });
  });
});
