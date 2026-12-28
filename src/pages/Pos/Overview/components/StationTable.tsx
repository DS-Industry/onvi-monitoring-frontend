import React from 'react';
import { useTranslation } from 'react-i18next';
import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { formatNumber } from '@/utils/tableUnits';
import type { NetworkCardItem, WeatherItem } from '@/services/api/pos/overview';
import { getGoalStatus } from '../utils/goalStatus';
import { formatPlanPercent } from '../utils/planPercent';
import PlanStatusBadge from './PlanStatusBadge';
import StationWeather from './StationWeather';

type StationTableProps = {
  items: NetworkCardItem[];
  weatherByPos: Map<number, WeatherItem>;
  dateStart: string;
  dateEnd: string;
  currencySymbol?: string;
  onOpen: (item: NetworkCardItem) => void;
};

const StationTable: React.FC<StationTableProps> = ({
  items,
  weatherByPos,
  dateStart,
  dateEnd,
  currencySymbol = '₽',
  onOpen,
}) => {
  const { t } = useTranslation();

  const getGoal = (item: NetworkCardItem) =>
    item.planFulfillmentPercent === null
      ? null
      : getGoalStatus(item.planFulfillmentPercent, dateStart, dateEnd);

  const columns: ColumnsType<NetworkCardItem> = [
    {
      title: t('posOverview.station'),
      dataIndex: 'name',
      render: (name: string) => (
        <button
          type="button"
          className="text-left font-semibold text-primary02 whitespace-nowrap cursor-pointer"
        >
          {name}
        </button>
      ),
    },
    {
      title: t('posOverview.city'),
      dataIndex: 'city',
      render: (city: string) => city || '—',
    },
    {
      title: t('posOverview.statusLabel'),
      key: 'status',
      render: (_value, item) => (
        <PlanStatusBadge
          goal={getGoal(item)}
          monthPlanPercent={item.monthPlanFulfillmentPercent}
        />
      ),
    },
    {
      title: t('posOverview.weatherLabel'),
      key: 'weather',
      render: (_value, item) => (
        <StationWeather weather={weatherByPos.get(item.id)} />
      ),
    },
    {
      title: t('posOverview.carsWashed'),
      dataIndex: 'carsWashed',
      align: 'right',
      render: (value: number) => formatNumber(value),
    },
    {
      title: t('posOverview.revenueMtd'),
      dataIndex: 'revenue',
      align: 'right',
      render: (value: number) => (
        <span className="whitespace-nowrap">
          {formatNumber(value)} {currencySymbol}
        </span>
      ),
    },
    {
      title: t('posOverview.planCompleted'),
      dataIndex: 'planFulfillmentPercent',
      align: 'right',
      render: formatPlanPercent,
    },
    {
      title: t('posOverview.planCompletedMonth'),
      dataIndex: 'monthPlanFulfillmentPercent',
      align: 'right',
      render: formatPlanPercent,
    },
    {
      title: t('posOverview.conversionToGoal'),
      key: 'conversion',
      align: 'right',
      render: (_value, item) =>
        formatPlanPercent(getGoal(item)?.conversionPercent),
    },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <Table
        rowKey="id"
        columns={columns}
        dataSource={items}
        pagination={false}
        scroll={{ x: true }}
        onRow={item => ({
          onClick: () => onOpen(item),
          className: 'cursor-pointer',
        })}
      />
    </div>
  );
};

export default StationTable;
