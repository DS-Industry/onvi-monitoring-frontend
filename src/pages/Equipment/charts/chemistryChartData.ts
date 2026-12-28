import type { PosChemistryProduction } from '@/services/api/equipment';

export type ChemistryPoint = { fact: number; recalculated: number };

export type ChemistryPeriod = {
  period: string;
  byCode: Map<string, ChemistryPoint>;
};

export type ChemistryChartData = {
  /** Oldest first. */
  periods: ChemistryPeriod[];
  totals: Map<string, ChemistryPoint>;
  /** False for robots: the API sends no recalculation for them. */
  hasRecalculation: boolean;
};

const toNumber = (value: string | number | null | undefined): number =>
  parseFloat(String(value ?? '').replace(',', '.')) || 0;

const round = (value: number) => Math.round(value * 100) / 100;

/** "dd.MM.yyyy, HH:mm:ss - ..." to a string that sorts by date. */
const sortKey = (period: string) =>
  period.replace(/^(\d{2})\.(\d{2})\.(\d{4})/, '$3$2$1');

export const shortPeriod = (period: string) => {
  const dates = period.match(/\d{2}\.\d{2}(?=\.\d{4})/g);
  return dates?.length === 2 ? `${dates[0]} – ${dates[1]}` : period;
};

export function buildChemistryChartData(
  productions: PosChemistryProduction[],
  codes: readonly string[]
): ChemistryChartData {
  const totals = new Map<string, ChemistryPoint>();
  let hasRecalculation = false;

  const periods = productions
    .map(({ period, techRateInfos }) => {
      const byCode = new Map<string, ChemistryPoint>();

      techRateInfos.forEach(info => {
        if (!codes.includes(info.code)) return;
        if (info.recalculation) hasRecalculation = true;

        const point = {
          fact: toNumber(info.spent),
          recalculated: toNumber(info.recalculation),
        };
        [byCode, totals].forEach(target => {
          const previous = target.get(info.code);
          target.set(info.code, {
            fact: round((previous?.fact ?? 0) + point.fact),
            recalculated: round(
              (previous?.recalculated ?? 0) + point.recalculated
            ),
          });
        });
      });

      return { period, byCode };
    })
    .sort((a, b) => sortKey(a.period).localeCompare(sortKey(b.period)));

  return { periods, totals, hasRecalculation };
}
