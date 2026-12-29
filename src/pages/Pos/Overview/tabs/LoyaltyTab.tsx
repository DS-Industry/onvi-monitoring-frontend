import React from 'react';
import useSWR from 'swr';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { Alert } from 'antd';
import {
  getStationLoyaltyCampaigns,
  getStationLoyaltyComposition,
  getStationLoyaltySummary,
} from '@/services/api/pos/overview';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';
import { formatNumber } from '@/utils/tableUnits';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import ChartPanel from '@/pages/Equipment/charts/ChartPanel';
import OverviewKpiCard from '../components/OverviewKpiCard';
import StackedCompositionBar from '../components/StackedCompositionBar';
import PeriodToggle from '../components/PeriodToggle';
import { formatFullMoney } from '../hooks/useOverviewFilters';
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
  const { convert, displayCurrencySymbol } = useOverviewCurrency();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = (searchParams.get('loyaltyMode') as LoyaltyMode) || 'this';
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
    updateSearchParams(searchParams, setSearchParams, { loyaltyMode: next });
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

  const error = summaryError || compositionError || campaignsError;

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
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-text02">
          —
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
