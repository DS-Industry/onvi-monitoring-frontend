import React, { useMemo, useState } from 'react';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import type { PosChemistryProduction } from '@/services/api/equipment';
import ChartPanel from './ChartPanel';
import {
  buildChemistryChartData,
  shortPeriod,
  type ChemistryPeriod,
  type ChemistryPoint,
} from './chemistryChartData';

type ChemistryChartsProps = {
  productions: PosChemistryProduction[];
  types: { code: string; name: string }[];
};

const ALL = 'ALL';
const FACT_COLOR = '#0B68E1';
const RECALCULATION_COLOR = '#F58A00';

const ChemistryCharts: React.FC<ChemistryChartsProps> = ({
  productions,
  types,
}) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(ALL);

  const { periods, totals, hasRecalculation } = useMemo(
    () =>
      buildChemistryChartData(
        productions,
        types.map(type => type.code)
      ),
    [productions, types]
  );

  const usedTypes = types.filter(({ code }) => {
    const total = totals.get(code);
    return total && (total.fact !== 0 || total.recalculated !== 0);
  });
  // The chosen type may be missing after the wash or the dates change.
  const code = usedTypes.some(type => type.code === selected) ? selected : ALL;

  const toSeries = (points: ChemistryPoint[]) => [
    {
      label: t('chemicalConsumption.fact'),
      data: points.map(point => point.fact),
      color: FACT_COLOR,
    },
    ...(hasRecalculation
      ? [
          {
            label: t('chemicalConsumption.recalculation'),
            data: points.map(point => point.recalculated),
            color: RECALCULATION_COLOR,
          },
        ]
      : []),
  ];

  const getPeriodPoint = ({ byCode }: ChemistryPeriod): ChemistryPoint => {
    const points =
      code === ALL ? [...byCode.values()] : [byCode.get(code)].filter(p => !!p);
    return points.reduce<ChemistryPoint>(
      (sum, point) => ({
        fact: sum.fact + point.fact,
        recalculated: sum.recalculated + point.recalculated,
      }),
      { fact: 0, recalculated: 0 }
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <ChartPanel
        title={t('equipmentCharts.chemistryByType')}
        emptyText={t('table.noData')}
        labels={usedTypes.map(type => type.name)}
        series={toSeries(usedTypes.map(type => totals.get(type.code)!))}
      />
      <ChartPanel
        title={t('equipmentCharts.chemistryDynamics')}
        emptyText={t('table.noData')}
        labels={
          usedTypes.length ? periods.map(item => shortPeriod(item.period)) : []
        }
        tooltipTitles={periods.map(item => item.period)}
        series={toSeries(periods.map(getPeriodPoint))}
        headerRight={
          <Select
            size="small"
            className="min-w-[160px]"
            aria-label={t('chemicalConsumption.type')}
            value={code}
            onChange={setSelected}
            options={[
              { value: ALL, label: t('equipmentCharts.allTypes') },
              ...usedTypes.map(type => ({
                value: type.code,
                label: type.name,
              })),
            ]}
          />
        }
      />
    </div>
  );
};

export default ChemistryCharts;
