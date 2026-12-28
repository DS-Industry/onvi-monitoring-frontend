import React, { useMemo } from 'react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { Incident } from '@/services/api/equipment';
import OverviewKpiCard from '@/pages/Pos/Overview/components/OverviewKpiCard';
import ChartPanel from './ChartPanel';
import { buildIncidentChartData, type IncidentGroup } from './incidentChartData';

type IncidentChartsProps = {
  incidents: Incident[];
  dateStart: string;
  dateEnd: string;
  loading?: boolean;
};

const OPEN_COLOR = '#F58A00';
const RESOLVED_COLOR = '#00A355';

const IncidentCharts: React.FC<IncidentChartsProps> = ({
  incidents,
  dateStart,
  dateEnd,
  loading = false,
}) => {
  const { t } = useTranslation();
  const data = useMemo(
    () => buildIncidentChartData(incidents, dateStart, dateEnd),
    [incidents, dateStart, dateEnd]
  );

  const toSeries = (groups: IncidentGroup[]) => [
    {
      label: t('equipmentCharts.incidentsNew'),
      data: groups.map(item => item.open),
      color: OPEN_COLOR,
    },
    {
      label: t('equipmentCharts.incidentsResolved'),
      data: groups.map(item => item.resolved),
      color: RESOLVED_COLOR,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <OverviewKpiCard
          label={t('equipmentCharts.incidentsTotal')}
          value={data.total}
          loading={loading}
        />
        <OverviewKpiCard
          label={t('equipmentCharts.incidentsOpen')}
          value={data.open}
          loading={loading}
        />
        <OverviewKpiCard
          label={t('equipmentCharts.incidentsDowntime')}
          value={data.withDowntime}
          loading={loading}
        />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartPanel
          title={t('equipmentCharts.incidentsByDay')}
          emptyText={t('table.noData')}
          labels={data.byDay.map(item => dayjs(item.label).format('DD.MM.YYYY'))}
          series={toSeries(data.byDay)}
          stacked
          integer
        />
        <ChartPanel
          title={t('equipmentCharts.incidentsByKnot')}
          emptyText={t('table.noData')}
          labels={data.byKnot.map(
            item => item.label || t('equipmentCharts.knotNotSet')
          )}
          series={toSeries(data.byKnot)}
          horizontal
          stacked
          integer
        />
      </div>
      {data.outsidePeriod > 0 ? (
        <div className="text-sm text-text02">
          {t('equipmentCharts.outsidePeriod', { count: data.outsidePeriod })}
        </div>
      ) : null}
    </div>
  );
};

export default IncidentCharts;
