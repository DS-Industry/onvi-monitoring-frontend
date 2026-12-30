import React, { useMemo } from 'react';
import useSWR from 'swr';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { Alert, Empty, Pagination, Spin, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  getLoyaltyTable,
  getStationLoyaltyCampaigns,
  getStationLoyaltyComposition,
  getStationLoyaltySummary,
  LoyaltyTableItem,
} from '@/services/api/pos/overview';
import { usePermissions } from '@/hooks/useAuthStore';
import { useUser } from '@/hooks/useUserStore';
import hasPermission from '@/permissions/hasPermission';
import { formatNumber } from '@/utils/tableUnits';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import ChartPanel from '@/pages/Equipment/charts/ChartPanel';
import OverviewKpiCard from '../components/OverviewKpiCard';
import StackedCompositionBar from '../components/StackedCompositionBar';
import PeriodToggle from '../components/PeriodToggle';
import {
  formatFullMoney,
  useOverviewNetworkFilters,
} from '../hooks/useOverviewFilters';
import { useOverviewCurrency } from '../hooks/OverviewCurrencyContext';

type LoyaltyTabProps = {
  posId: number;
  dateStart: string;
  dateEnd: string;
};

// Fixed look for the types we know. Any other type sent by the backend is still
// shown: under its directory name or raw code, with a color from FALLBACK_COLORS.
const DEPOSIT_TYPES: Record<string, { labelKey: string; color: string }> = {
  ONVI: { labelKey: 'posOverview.onvi', color: '#9C42B1' },
  YANDEX: { labelKey: 'posOverview.yandex', color: '#00B35D' },
  CORPORATE: { labelKey: 'deposit.columns.legalOperSum', color: '#2563EB' },
  LOCAL_LOYALTY: { labelKey: 'posOverview.loyaltyCards', color: '#F59E0B' },
  LUKOIL: { labelKey: 'posOverview.lukoil', color: '#DC2626' },
  OPTI: { labelKey: 'posOverview.opti', color: '#0891B2' },
};

const FALLBACK_COLORS = ['#7C2D12', '#DB2777', '#65A30D', '#78716C', '#EA580C'];

type LoyaltyMode = 'this' | 'comparison';

const LoyaltyTab: React.FC<LoyaltyTabProps> = ({
  posId,
  dateStart,
  dateEnd,
}) => {
  const { t } = useTranslation();
  const user = useUser();
  const { convert, displayCurrencySymbol } = useOverviewCurrency();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = (searchParams.get('loyaltyMode') as LoyaltyMode) || 'this';
  const networkFilters = useOverviewNetworkFilters(user.organizationId);
  const page = Number(searchParams.get('loyaltyPage') || DEFAULT_PAGE);
  const size = Number(searchParams.get('loyaltySize') || DEFAULT_PAGE_SIZE);
  const dateRange = { dateStart, dateEnd };
  const userPermissions = usePermissions();
  const canReadCampaigns = hasPermission(
    [{ action: 'read', subject: 'LTYProgram' }],
    userPermissions
  );
  // The campaign page itself requires the update permission.
  const canOpenCampaign = hasPermission(
    [{ action: 'update', subject: 'LTYProgram' }],
    userPermissions
  );

  const setMode = (next: LoyaltyMode) => {
    updateSearchParams(searchParams, setSearchParams, {
      loyaltyMode: next,
      loyaltyPage: DEFAULT_PAGE,
    });
  };

  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
  } = useSWR(
    ['pos-overview-loyalty-summary', posId, dateStart, dateEnd],
    () => getStationLoyaltySummary(posId, dateRange),
    { shouldRetryOnError: false, revalidateOnFocus: false }
  );

  const {
    data: composition,
    isLoading: compositionLoading,
    error: compositionError,
  } = useSWR(
    ['pos-overview-loyalty-composition', posId, dateStart, dateEnd],
    () => getStationLoyaltyComposition(posId, dateRange),
    { shouldRetryOnError: false, revalidateOnFocus: false }
  );

  const {
    data: campaigns,
    isLoading: campaignsLoading,
    error: campaignsError,
  } = useSWR(
    canReadCampaigns ? ['pos-overview-loyalty-campaigns', posId] : null,
    () => getStationLoyaltyCampaigns(posId),
    { shouldRetryOnError: false, revalidateOnFocus: false }
  );

  let unknownCount = 0;
  const segments = (composition?.items ?? []).map(({ type, name, sum }) => {
    const known = DEPOSIT_TYPES[type];
    return {
      key: type,
      label: known ? t(known.labelKey) : name || type,
      value: convert(sum) ?? 0,
      color:
        known?.color ??
        FALLBACK_COLORS[unknownCount++ % FALLBACK_COLORS.length],
    };
  });

  const points = composition?.points ?? [];
  // The date part only: the server groups by its own day, not the browser's.
  const formatDay = (date: string) =>
    dayjs(date.slice(0, 10)).format('DD.MM.YYYY');

  const tableParams = useMemo(
    () => ({
      ...networkFilters,
      dateStart,
      dateEnd,
      page,
      size,
      search: undefined,
    }),
    [networkFilters, dateStart, dateEnd, page, size]
  );

  const {
    data: tableData,
    isLoading: tableLoading,
    error: tableError,
  } = useSWR(
    mode === 'comparison'
      ? [
          'pos-overview-loyalty-table',
          dateStart,
          dateEnd,
          networkFilters.organizationId,
          networkFilters.countryId,
          networkFilters.placementIds?.join(','),
          page,
          size,
        ]
      : null,
    () => getLoyaltyTable(tableParams),
    { shouldRetryOnError: false, revalidateOnFocus: false, keepPreviousData: true }
  );

  const columns: ColumnsType<LoyaltyTableItem> = [
    {
      title: t('posOverview.station'),
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: t('posOverview.city'),
      dataIndex: 'city',
      key: 'city',
    },
    {
      title: t('posOverview.onviPurchasedPoints'),
      dataIndex: 'onviBonusPurchasedSum',
      key: 'onviBonusPurchasedSum',
      render: (value: number) => formatNumber(value),
    },
  ];

  const error =
    summaryError || compositionError || campaignsError || tableError;

  const underlineTab = (active: boolean) =>
    `pb-2 text-sm border-b-2 transition-colors ${
      active
        ? 'text-text01 border-primary02 font-medium'
        : 'text-text02 border-transparent hover:text-text01'
    }`;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-borderFill">
        <div className="flex gap-6">
          <button
            type="button"
            onClick={() => setMode('this')}
            className={underlineTab(mode === 'this')}
          >
            {t('posOverview.thisWash')}
          </button>
          <button
            type="button"
            onClick={() => setMode('comparison')}
            className={underlineTab(mode === 'comparison')}
          >
            {t('posOverview.compareAll')}
          </button>
        </div>
        <span className="hidden sm:inline text-sm text-primary02 pb-2 opacity-50 cursor-default">
          {t('posOverview.goToFullTable')}
        </span>
      </div>

      <div className="mb-5">
        <PeriodToggle />
      </div>

      {error ? (
        <Alert
          type="error"
          showIcon
          message={t('posOverview.loadError')}
          className="mb-4"
        />
      ) : null}

      {mode === 'comparison' ? (
        <div className="space-y-4">
          <Spin spinning={tableLoading}>
            {!tableData?.items?.length && !tableLoading ? (
              <Empty description={t('table.noData')} />
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-5 overflow-x-auto">
                <Table
                  rowKey="posId"
                  columns={columns}
                  dataSource={tableData?.items ?? []}
                  pagination={false}
                  scroll={{ x: true }}
                />
              </div>
            )}
          </Spin>

          {(tableData?.totalCount ?? 0) > 0 ? (
            <div className="flex justify-end">
              <Pagination
                current={page}
                pageSize={size}
                total={tableData?.totalCount ?? 0}
                showSizeChanger
                pageSizeOptions={ALL_PAGE_SIZES}
                onChange={(nextPage, nextSize) => {
                  updateSearchParams(searchParams, setSearchParams, {
                    loyaltyPage: nextPage,
                    loyaltySize: nextSize,
                  });
                }}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <OverviewKpiCard
              label={t('posOverview.depositsSum')}
              value={formatFullMoney(
                convert(summary?.totalSum),
                displayCurrencySymbol
              )}
              loading={summaryLoading}
            />
            <OverviewKpiCard
              label={t('posOverview.operations')}
              value={formatNumber(summary?.operationsCount)}
              loading={summaryLoading}
            />
            <OverviewKpiCard
              label={t('posOverview.averageCheck')}
              value={`${formatNumber(convert(summary?.averageCheck))} ${displayCurrencySymbol}`}
              loading={summaryLoading}
            />
            <OverviewKpiCard
              label={t('posOverview.loyaltyShare')}
              value={
                summary?.sharePercent == null
                  ? '—'
                  : `${formatNumber(summary.sharePercent, 'double')}%`
              }
              loading={summaryLoading}
            />
            <OverviewKpiCard
              label={t('posOverview.onviPurchasedPoints')}
              value={formatNumber(summary?.onviBonusPurchasedSum)}
              loading={summaryLoading}
            />
          </div>

          <StackedCompositionBar
            title={t('posOverview.depositsComposition')}
            emptyText={compositionLoading ? '…' : t('table.noData')}
            currencySymbol={displayCurrencySymbol}
            segments={segments}
          />

          <ChartPanel
            title={t('posOverview.loyaltyRevenueByDay')}
            emptyText={compositionLoading ? '…' : t('table.noData')}
            labels={points.map(point => formatDay(point.date))}
            series={segments.map(({ key, label, color }) => ({
              label,
              color,
              data: points.map(
                point =>
                  convert(point.items.find(item => item.type === key)?.sum) ?? 0
              ),
            }))}
            stacked
          />

          {canReadCampaigns ? (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="mb-3 text-base font-semibold text-text01">
                {t('posOverview.activeCampaigns')}
                {campaigns?.items.length ? ` (${campaigns.items.length})` : ''}
              </div>
              {campaigns?.items.length ? (
                <ul className="m-0 p-0 list-none divide-y divide-borderFill">
                  {campaigns.items.map(campaign => (
                    <li
                      key={campaign.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      {canOpenCampaign ? (
                        <Link
                          to={`/marketing/campaign/${campaign.id}`}
                          className="font-medium text-primary02 hover:underline"
                        >
                          {campaign.name}
                        </Link>
                      ) : (
                        <span className="font-medium text-text01">
                          {campaign.name}
                        </span>
                      )}
                      <span className="text-text02">
                        {dayjs(campaign.launchDate).format('DD.MM.YYYY')} –{' '}
                        {campaign.endDate
                          ? dayjs(campaign.endDate).format('DD.MM.YYYY')
                          : t('posOverview.noEndDate')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-2 text-text02">
                  {campaignsLoading ? '…' : t('posOverview.noActiveCampaigns')}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default LoyaltyTab;
