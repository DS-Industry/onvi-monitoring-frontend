import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Table, Select, Typography } from 'antd';
import type { ColumnsType, TableProps } from 'antd/es/table';
import type { SortOrder } from 'antd/es/table/interface';

import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import CityFilterMulti from '@/components/ui/Filter/CityFilterMulti';
import PosFilterMulti from '@/components/ui/Filter/PosFilterMulti';
import { updateSearchParams, parseIdsParam } from '@/utils/searchParamsUtils';
import { ALL_PAGE_SIZES, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '@/utils/constants';
import { useUser } from '@/hooks/useUserStore';
import { getDowntime, DowntimeDevice, DowntimePos, DowntimeType, GetDowntimeParams } from '@/services/api/equipment';

const { Text } = Typography;

const downtimeTypeLabels: Record<DowntimeType, string> = {
  [DowntimeType.COIN]: 'downtime.coin',
  [DowntimeType.PAPER]: 'downtime.paper',
  [DowntimeType.POS]: 'downtime.pos',
  [DowntimeType.DEVICE]: 'downtime.device',
};

type FlatDevice = DowntimeDevice & {
  posName: string;
  posId: number;
};

type ChildHoursSort = 'none' | 'ascend' | 'descend';

function sumIdlePeriodHours(device: FlatDevice): number {
  return (device.idlePeriods ?? []).reduce((sum, p) => sum + p.durationHours, 0);
}

/** Parent sort key for the filter: sum of child channel «Время простоя». */
function sumChannelHours(device: FlatDevice): number {
  return (device.channels ?? []).reduce((sum, ch) => sum + ch.durationHours, 0);
}

/**
 * Soft cell tint for downtime hours: ≤12 green, ≤36 orange, else red.
 * No tint when value is missing / not a number (dash cell).
 */
function downtimeHoursCellStyle(hours: number | null | undefined): React.CSSProperties {
  if (hours == null || Number.isNaN(hours)) {
    return {};
  }
  if (hours <= 12) {
    return { backgroundColor: '#eefbe3' };
  }
  if (hours <= 36) {
    return { backgroundColor: '#fff1d6' };
  }
  return { backgroundColor: '#ffe8e6' };
}

const IdlePaymentDevices: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useUser();

  const dateStart = searchParams.get('dateStart') || dayjs().startOf('day').format('YYYY-MM-DDTHH:mm');
  const dateEnd = searchParams.get('dateEnd') || dayjs().endOf('day').format('YYYY-MM-DDTHH:mm');
  const cityIds = useMemo(() => parseIdsParam(searchParams, 'cityIds'), [searchParams.get('cityIds')]);
  const posIds = useMemo(() => parseIdsParam(searchParams, 'posIds'), [searchParams.get('posIds')]);
  const downtimeTypeParam = searchParams.get('downtimeType');
  const downtimeType =
    downtimeTypeParam && downtimeTypeParam !== 'all'
      ? (downtimeTypeParam as DowntimeType)
      : downtimeTypeParam === 'all'
        ? undefined
        : DowntimeType.COIN;
  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);

  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);
  /** Sorts parents by child channels' downtime; mutually exclusive with column sorter. */
  const [childHoursSort, setChildHoursSort] = useState<ChildHoursSort>('none');
  const [columnSortOrder, setColumnSortOrder] = useState<SortOrder>(null);

  useEffect(() => {
    const currentType = searchParams.get('downtimeType');
    if (!currentType) {
      updateSearchParams(searchParams, setSearchParams, {
        downtimeType: DowntimeType.COIN,
        page: String(DEFAULT_PAGE),
      });
    }
  }, []);

  const queryParams: GetDowntimeParams = useMemo(() => {
    const params: GetDowntimeParams = {
      dateStart,
      dateEnd,
      organizationId: user.organizationId,
      downtimeType,
    };
    if (cityIds.length) params.placementIds = cityIds;
    if (posIds.length) params.posIds = posIds;
    return params;
  }, [dateStart, dateEnd, cityIds, posIds, downtimeType, user.organizationId]);

  const { data: response, isLoading } = useSWR(
    ['idle-payment-devices', queryParams],
    () => getDowntime(queryParams),
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  const flatDevices: FlatDevice[] = useMemo(() => {
    if (!response?.pos) return [];
    const result: FlatDevice[] = [];
    response.pos.forEach((pos: DowntimePos) => {
      pos.devices.forEach((device: DowntimeDevice) => {
        result.push({
          ...device,
          posName: pos.posName,
          posId: pos.posId,
        });
      });
    });
    return result;
  }, [response]);

  const handleDowntimeTypeChange = (value: DowntimeType | undefined) => {
    // «Пост» has no child-channel sort — hide filter and clear its state.
    if (value === DowntimeType.DEVICE) {
      setChildHoursSort('none');
    }
    updateSearchParams(searchParams, setSearchParams, {
      downtimeType: value ?? 'all',
      page: String(DEFAULT_PAGE),
    });
  };

  const showChildHoursSort = downtimeType !== DowntimeType.DEVICE;

  const handlePageChange = (page: number, size: number) => {
    updateSearchParams(searchParams, setSearchParams, {
      page: String(page),
      size: String(size),
    });
  };

  const expandableDeviceIds = useMemo(
    () =>
      flatDevices
        .filter(device => device.channels && device.channels.length > 0)
        .map(device => device.deviceId),
    [flatDevices]
  );

  const allExpandableExpanded =
    expandableDeviceIds.length > 0 &&
    expandableDeviceIds.every(id => expandedRowKeys.includes(id));

  const handleExpand = (expanded: boolean, record: FlatDevice) => {
    const key = record.deviceId;
    if (expanded) {
      setExpandedRowKeys([...expandedRowKeys, key]);
    } else {
      setExpandedRowKeys(expandedRowKeys.filter(k => k !== key));
    }
  };

  const handleExpandAllToggle = () => {
    if (allExpandableExpanded) {
      setExpandedRowKeys([]);
      return;
    }
    setExpandedRowKeys(expandableDeviceIds);
  };

  const handleChildHoursSortChange = (value: ChildHoursSort | undefined) => {
    setChildHoursSort(value ?? 'none');
    setColumnSortOrder(null);
  };

  const sortedDevices = useMemo(() => {
    if (childHoursSort === 'none') {
      return flatDevices;
    }
    const direction = childHoursSort === 'ascend' ? 1 : -1;
    return [...flatDevices].sort(
      (a, b) => (sumChannelHours(a) - sumChannelHours(b)) * direction
    );
  }, [flatDevices, childHoursSort]);

  const handleTableChange: TableProps<FlatDevice>['onChange'] = (
    pagination,
    _filters,
    sorter,
    extra
  ) => {
    const nextPage = pagination.current ?? DEFAULT_PAGE;
    const nextSize = pagination.pageSize ?? DEFAULT_PAGE_SIZE;
    if (nextPage !== currentPage || nextSize !== pageSize) {
      handlePageChange(nextPage, nextSize);
    }

    if (extra.action !== 'sort') {
      return;
    }

    // Only «Время простоя, ч» is sortable. On the 3rd click antd may omit
    // columnKey when cancelling — still clear controlled sortOrder.
    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    setChildHoursSort('none');
    setColumnSortOrder(activeSorter?.order ?? null);
  };

  const columns: ColumnsType<FlatDevice> = [
    {
      title: t('equipment.carWash'),
      dataIndex: 'posName',
      key: 'posName',
      render: (value: string) => value || '—',
    },
    {
      title: t('equipment.device'),
      dataIndex: 'deviceName',
      key: 'deviceName',
      render: (value: string) => value || '—',
    },
    {
      title: t('downtime.idlePeriods'),
      dataIndex: 'idlePeriods',
      key: 'idlePeriods',
      render: (periods: DowntimeDevice['idlePeriods']) => {
        if (!periods || periods.length === 0) return '—';
        return periods.map((p, idx) => (
          <div key={idx}>
            {dayjs(p.idleFrom).format('YYYY-MM-DD HH:mm')} – {dayjs(p.idleTo).format('YYYY-MM-DD HH:mm')}
          </div>
        ));
      },
    },
    {
      title: t('downtime.totalHours'),
      dataIndex: 'idlePeriods',
      key: 'totalHours',
      sorter: (a, b) => sumIdlePeriodHours(a) - sumIdlePeriodHours(b),
      sortOrder: childHoursSort === 'none' ? columnSortOrder : null,
      onCell: (record: FlatDevice) => {
        const periods = record.idlePeriods;
        if (!periods || periods.length === 0) {
          return {};
        }
        return { style: downtimeHoursCellStyle(sumIdlePeriodHours(record)) };
      },
      render: (periods: DowntimeDevice['idlePeriods']) => {
        if (!periods || periods.length === 0) return '—';
        const total = periods.reduce((sum, p) => sum + p.durationHours, 0);
        return total.toFixed(1);
      },
    },
    {
      title: t('downtime.neighborOperCount'),
      dataIndex: 'idlePeriods',
      key: 'neighborOperCount',
      render: (periods: DowntimeDevice['idlePeriods']) => {
        if (!periods || periods.length === 0) return '—';
        const total = periods.reduce((sum, p) => sum + p.neighborOperCount, 0);
        return total;
      },
    },
  ];

  const expandedRowRender = (record: FlatDevice) => {
    if (!record.channels || record.channels.length === 0) {
      return <Text type="secondary">{t('downtime.noChannels')}</Text>;
    }

    const channelColumns = [
      {
        title: t('downtime.channelType'),
        dataIndex: 'type',
        key: 'type',
        render: (type: DowntimeType) => t(downtimeTypeLabels[type]),
      },
      {
        title: t('downtime.idlePeriods'),
        dataIndex: 'idleFrom',
        key: 'idlePeriod',
        render: (_: any, record: any) =>
          `${dayjs(record.idleFrom).format('YYYY-MM-DD HH:mm')} – ${dayjs(record.idleTo).format('YYYY-MM-DD HH:mm')}`,
      },
      {
        title: t('downtime.totalHours'),
        dataIndex: 'durationHours',
        key: 'durationHours',
        onCell: (channel: { durationHours?: number | null }) => {
          const hours = channel.durationHours;
          if (hours == null || Number.isNaN(Number(hours))) {
            return {};
          }
          return { style: downtimeHoursCellStyle(hours) };
        },
        render: (val: number | null | undefined) => {
          if (val == null || Number.isNaN(Number(val))) return '—';
          return Number(val).toFixed(1);
        },
      },
      {
        title: t('downtime.neighborOperCount'),
        dataIndex: 'neighborOperCount',
        key: 'neighborOperCount',
        render: (val: number | null | undefined) =>
          val == null || Number.isNaN(Number(val)) ? '—' : val,
      },
    ];

    return (
      <Table
        rowKey={(_, idx) => `${record.deviceId}-channel-${idx}`}
        dataSource={record.channels}
        columns={channelColumns}
        pagination={false}
        size="small"
        bordered
      />
    );
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5 xs:flex xs:items-start xs:justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.idlePaymentDevices')}
          </span>
        </div>
      </div>

      <GeneralFilters
        display={['dateTime', 'reset', 'count']}
        persistKeys={['cityIds', 'posIds']}
        count={flatDevices.length}
      >
        <CityFilterMulti />
        <PosFilterMulti />
        <div className="flex w-full flex-wrap items-end gap-4 sm:w-auto">
          <div className="w-full sm:w-64">
            <label className="block mb-1 text-sm font-medium text-gray-700">
              {t('downtime.downtimeType')}
            </label>
            <Select
              allowClear
              placeholder={t('constants.all')}
              className="w-full"
              value={downtimeType}
              onChange={handleDowntimeTypeChange}
              options={[
                { label: t('downtime.coin'), value: DowntimeType.COIN },
                { label: t('downtime.paper'), value: DowntimeType.PAPER },
                { label: t('downtime.pos'), value: DowntimeType.POS },
                { label: t('downtime.device'), value: DowntimeType.DEVICE },
              ]}
            />
          </div>
          {showChildHoursSort ? (
            <div className="w-full sm:w-56">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {t('downtime.sortLabel')}
              </label>
              <Select
                className="w-full"
                allowClear={childHoursSort !== 'none'}
                value={childHoursSort}
                onChange={handleChildHoursSortChange}
                options={[
                  { label: t('downtime.sortNone'), value: 'none' },
                  { label: t('downtime.sortAsc'), value: 'ascend' },
                  { label: t('downtime.sortDesc'), value: 'descend' },
                ]}
              />
            </div>
          ) : null}
        </div>
      </GeneralFilters>

      <div className="mt-8">
        <Table
          rowKey="deviceId"
          dataSource={sortedDevices}
          columns={columns}
          loading={isLoading}
          onChange={handleTableChange}
          pagination={{
            current: currentPage,
            pageSize,
            total: sortedDevices.length,
            pageSizeOptions: ALL_PAGE_SIZES,
            showTotal: (total, range) =>
              `${range[0]}–${range[1]} ${t('equipment.of')} ${total}`,
          }}
          expandable={{
            expandedRowRender,
            expandedRowKeys,
            onExpand: handleExpand,
            rowExpandable: (record) => !!(record.channels && record.channels.length > 0),
            columnTitle: (
              <div className="flex w-full justify-center">
                <button
                  type="button"
                  disabled={expandableDeviceIds.length === 0}
                  aria-label={
                    allExpandableExpanded
                      ? t('downtime.collapseAll')
                      : t('downtime.expandAll')
                  }
                  className={
                    allExpandableExpanded
                      ? 'ant-table-row-expand-icon ant-table-row-expand-icon-expanded'
                      : 'ant-table-row-expand-icon ant-table-row-expand-icon-collapsed'
                  }
                  onClick={handleExpandAllToggle}
                />
              </div>
            ),
            columnWidth: 48,
          }}
          scroll={{ x: 'max-content' }} 
        />
      </div>
    </>
  );
};

export default IdlePaymentDevices;