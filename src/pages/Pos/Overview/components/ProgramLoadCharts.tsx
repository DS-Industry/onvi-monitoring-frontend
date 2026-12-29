import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Program } from '@/services/api/pos';
import { formatNumber } from '@/utils/tableUnits';
import { useOverviewCurrency } from '../hooks/OverviewCurrencyContext';
import { formatFullMoney } from '../hooks/useOverviewFilters';
import {
  buildProgramLoad,
  getShare,
  type DeviceLoad,
  type LoadTotals,
} from '../utils/programLoad';
import HorizontalBarList from './HorizontalBarList';
import OverviewKpiCard from './OverviewKpiCard';

type ProgramLoadChartsProps = {
  devices: Program[];
  isRobot: boolean;
  loading?: boolean;
  /** Link to the full table, shown next to the comparison by bay. */
  tableLink?: React.ReactNode;
};

const ROBOT_COLOR = '#5E5FCD';
const REVENUE_COLOR = '#00A355';

const ProgramLoadCharts: React.FC<ProgramLoadChartsProps> = ({
  devices: source,
  isRobot,
  loading = false,
  tableLink,
}) => {
  const { t } = useTranslation();
  const { convert, displayCurrencySymbol } = useOverviewCurrency();
  const metric = isRobot ? 'launches' : 'minutes';

  const { total, programs, devices } = useMemo(
    () => buildProgramLoad(source, metric),
    [source, metric]
  );

  const formatMinutes = (minutes: number) => {
    if (minutes > 0 && minutes < 1) return `< 1 ${t('posOverview.min')}`;
    const rounded = Math.round(minutes);
    const hours = Math.floor(rounded / 60);
    const rest = `${rounded % 60} ${t('posOverview.min')}`;
    return hours > 0
      ? `${formatNumber(hours)} ${t('posOverview.hour')} ${rest}`
      : rest;
  };
  const formatMoney = (value: number) =>
    formatFullMoney(convert(value), displayCurrencySymbol);
  const formatShare = (value: number, whole: number) =>
    `${Math.round(getShare(value, whole))}%`;
  const formatLoad = (item: LoadTotals) =>
    isRobot ? formatNumber(item.launches) : formatMinutes(item.minutes);

  const toBars = (items: (LoadTotals & { name: string; id?: number })[]) =>
    items.map(item => ({
      key: String(item.id ?? item.name),
      label: item.name,
      value: item[metric],
      displayValue: `${formatLoad(item)} · ${formatShare(item[metric], total[metric])}`,
    }));

  const matrixColumns: ColumnsType<DeviceLoad> = [
    {
      title: isRobot ? t('posOverview.robot') : t('posOverview.bay'),
      dataIndex: 'name',
      fixed: 'left',
      render: (name: string) => <span className="font-semibold">{name}</span>,
    },
    ...programs.map(program => ({
      title: program.name,
      key: `program-${program.name}`,
      align: 'right' as const,
      render: (_value: unknown, device: DeviceLoad) => {
        const cell = device.byProgram.get(program.name);
        if (!cell || cell[metric] <= 0) return '—';
        const isTop = devices.every(
          other =>
            (other.byProgram.get(program.name)?.[metric] ?? 0) <= cell[metric]
        );
        return (
          <span
            data-top={isTop || undefined}
            className={`whitespace-nowrap rounded px-1.5 py-0.5 ${
              isTop ? 'bg-[#E6F7EF] font-semibold' : ''
            }`}
          >
            {formatLoad(cell)}
          </span>
        );
      },
    })),
    {
      title: t('finance.total'),
      key: 'total',
      align: 'right',
      render: (_value, device) => (
        <span className="whitespace-nowrap font-semibold">
          {formatLoad(device)} · {formatShare(device[metric], total[metric])}
        </span>
      ),
    },
  ];

  const emptyText = t('table.noData');
  const topProgram = programs[0]?.name ?? '—';
  // Names are longer than figures: smaller text, and wrap rather than overflow.
  const renderName = (name: string) => (
    <span className="text-xl sm:text-2xl [overflow-wrap:anywhere]">{name}</span>
  );

  return (
    <div className="mb-6 space-y-4">
      {isRobot ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <OverviewKpiCard
            label={t('posOverview.robotLaunches')}
            value={formatNumber(total.launches)}
            loading={loading}
          />
          <OverviewKpiCard
            label={t('posOverview.revenueByProgram')}
            value={formatMoney(total.revenue)}
            loading={loading}
          />
          <OverviewKpiCard
            label={t('posOverview.averageCheck')}
            value={
              total.launches > 0
                ? formatMoney(Math.round(total.revenue / total.launches))
                : '—'
            }
            loading={loading}
          />
          <OverviewKpiCard
            label={t('posOverview.topProgram')}
            value={renderName(topProgram)}
            loading={loading}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <OverviewKpiCard
            label={t('posOverview.programsTime')}
            value={formatMinutes(total.minutes)}
            loading={loading}
          />
          <OverviewKpiCard
            label={t('posOverview.topProgram')}
            value={renderName(topProgram)}
            loading={loading}
          />
          <OverviewKpiCard
            label={t('posOverview.topBay')}
            value={renderName(devices[0]?.name ?? '—')}
            loading={loading}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HorizontalBarList
          title={
            isRobot
              ? t('posOverview.launchesByProgram')
              : t('posOverview.loadByProgram')
          }
          emptyText={emptyText}
          barColor={isRobot ? ROBOT_COLOR : undefined}
          items={toBars(programs)}
        />
        {isRobot ? (
          <HorizontalBarList
            title={t('posOverview.revenueByProgram')}
            emptyText={emptyText}
            barColor={REVENUE_COLOR}
            items={programs.map(item => ({
              key: item.name,
              label: item.name,
              value: item.revenue,
              displayValue: `${formatMoney(item.revenue)} · ${formatShare(item.revenue, total.revenue)}`,
            }))}
          />
        ) : (
          <HorizontalBarList
            title={t('posOverview.loadByBay')}
            emptyText={emptyText}
            items={toBars(devices)}
          />
        )}
      </div>

      {devices.length > 1 ? (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="text-base font-semibold text-text01">
              {t('posOverview.whereUsedMost')}
            </div>
            {tableLink}
          </div>
          <div className="mb-4 mt-1 text-sm text-text02">
            {t('posOverview.whereUsedMostHint')}
          </div>
          <Table
            rowKey="id"
            size="small"
            columns={matrixColumns}
            dataSource={devices}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        </div>
      ) : tableLink ? (
        // Nothing to compare with one bay, but the table must stay reachable.
        <div className="flex justify-end">{tableLink}</div>
      ) : null}
    </div>
  );
};

export default ProgramLoadCharts;
