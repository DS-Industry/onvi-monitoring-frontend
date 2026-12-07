import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import {
  ArrowLeftOutlined,
  LineChartOutlined,
  ReloadOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import { Alert, Card, DatePicker, Spin } from 'antd';
import type { RangePickerProps } from 'antd/es/date-picker';
import dayjs, { Dayjs } from 'dayjs';
import {
  CampaignAnalyticsGranularity,
  getMarketingCampaignAnalytics,
} from '@/services/api/marketing';
import UsagesChart from './UsagesChart';
import TrendBadge from './TrendBadge';
import FinancialCards from './FinancialCards';
import AudienceCard from './AudienceCard';
import UpliftCard from './UpliftCard';
import PromocodeFunnelCard from './PromocodeFunnelCard';
import TopPosesCard from './TopPosesCard';
import UsageHeatmap from './UsageHeatmap';

const { RangePicker } = DatePicker;

const previousCalendarMonth = (): [Dayjs, Dayjs] => [
  dayjs().subtract(1, 'month').startOf('month'),
  dayjs().subtract(1, 'month').endOf('month'),
];

const granularityForRange = (
  start: Dayjs,
  end: Dayjs
): CampaignAnalyticsGranularity => {
  const days = end.startOf('day').diff(start.startOf('day'), 'day') + 1;
  if (days <= 62) {
    return 'day';
  }
  if (days <= 180) {
    return 'week';
  }
  return 'month';
};

const MarketingCampaignStats: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const campaignId = Number(id);
  const fromCampaignsList = searchParams.get('from') === 'campaigns';
  const backPath = fromCampaignsList
    ? '/marketing/campaigns'
    : `/marketing/campaign/${campaignId}`;
  const [range, setRange] = useState<[Dayjs, Dayjs]>(previousCalendarMonth);

  const granularity = useMemo(
    () => granularityForRange(range[0], range[1]),
    [range]
  );

  const analyticsParams = useMemo(
    () => ({
      period: 'custom' as const,
      granularity,
      startDate: range[0].format('YYYY-MM-DD'),
      endDate: range[1].format('YYYY-MM-DD'),
    }),
    [range, granularity]
  );

  const handleRangeChange: RangePickerProps['onChange'] = dates => {
    if (!dates?.[0] || !dates?.[1]) {
      return;
    }
    setRange([dates[0].startOf('day'), dates[1].startOf('day')]);
  };

  const {
    data: analytics,
    error,
    isLoading,
  } = useSWR(
    campaignId
      ? ['get-marketing-campaign-analytics', campaignId, analyticsParams]
      : null,
    () => getMarketingCampaignAnalytics(campaignId, analyticsParams),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const averageCheckValue =
    analytics?.averageOrderSum !== null && analytics?.averageOrderSum !== undefined
      ? `${(analytics.averageOrderSum).toLocaleString()}₽`
      : '—';

  const visitFrequencyValue =
    analytics?.visitFrequency !== null && analytics?.visitFrequency !== undefined
      ? analytics.visitFrequency.toLocaleString()
      : '—';

  const statsCards = [
    {
      icon: <UsergroupAddOutlined className="text-black" />,
      label: t('marketingCampaigns.uniqueParticipants'),
      value: analytics?.uniqueParticipants?.toLocaleString() ?? '—',
      showTrend: false,
      changePercent: null as number | null,
    },
    {
      icon: <LineChartOutlined className="text-black" />,
      label: t('marketingCampaigns.averageCheck'),
      value: averageCheckValue,
      showTrend: true,
      changePercent: analytics?.comparisons.averageOrderSum.changePercent ?? null,
    },
    {
      icon: <ReloadOutlined className="text-black" />,
      label: t('marketingCampaigns.visitFrequency'),
      value: visitFrequencyValue,
      showTrend: true,
      changePercent: analytics?.comparisons.visitFrequency.changePercent ?? null,
    },
  ];

  if (!campaignId) {
    return (
      <div className="px-4 md:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] lg:gap-x-10 lg:gap-y-8">
          <div
            className="mb-4 ml-12 md:ml-0 flex shrink-0 cursor-pointer text-primary02 lg:col-start-1 lg:row-start-1 lg:mb-0 lg:self-center"
            onClick={() => navigate('/marketing/campaigns')}
          >
            <ArrowLeftOutlined />
            <p className="ms-2">{t('login.back')}</p>
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:mr-12 lg:self-center">
            <Alert
              message={t('table.noData')}
              type="warning"
              showIcon
              className="my-4"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-10 px-4 md:px-0">
      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] lg:gap-x-10 lg:gap-y-8">
        <div className="mb-4 flex items-center gap-3 lg:mb-0 lg:contents">
          <div
            className="ml-12 md:ml-0 flex shrink-0 cursor-pointer text-primary02 lg:col-start-1 lg:row-start-1 lg:self-center"
            onClick={() => navigate(backPath)}
          >
            <ArrowLeftOutlined />
            <p className="ms-2">{t('login.back')}</p>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary02 text-white">
              <LineChartOutlined className="text-xl" />
            </div>
            <div className="truncate text-xl font-medium text-text01">
              {t('marketingLoyalty.stats')}
            </div>
          </div>
        </div>

        <div className="mb-6 hidden items-center gap-4 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:flex lg:mr-12 lg:self-center">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary02 text-white">
            <LineChartOutlined className="text-2xl" />
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-normal text-text01">
              {t('marketingLoyalty.stats')}
            </div>
            <div className="text-md text-text02">
              {t('marketingCampaigns.profileStatsSubtitle')}
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-2 lg:mr-12">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-md text-text02 lg:hidden">
              {t('marketingCampaigns.profileStatsSubtitle')}
            </div>
            <div className="flex items-center gap-2 sm:ms-auto">
              <span className="text-sm text-text02">
                {t('marketingCampaigns.analytics.period')}
              </span>
              <RangePicker
                value={range}
                onChange={handleRangeChange}
                allowClear={false}
                format="DD.MM.YYYY"
                disabledDate={current =>
                  Boolean(current && current > dayjs().endOf('day'))
                }
                className="min-w-0 flex-1 sm:w-[260px] sm:flex-none"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex min-h-[400px] items-center justify-center">
              <Spin size="large" />
            </div>
          ) : error ? (
            <Alert
              message={t('table.noData')}
              description={t('marketingCampaigns.statsComingSoon')}
              type="error"
              showIcon
              className="my-4"
            />
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {analytics && (
                <section className="space-y-4">
                  <h2 className="m-0 text-lg font-semibold text-text01">
                    {t('marketingCampaigns.analytics.money')}
                  </h2>
                  <FinancialCards analytics={analytics} />
                </section>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {statsCards.map((card, index) => (
                  <Card
                    key={index}
                    className="shadow-md transition-shadow duration-200 hover:shadow-lg"
                    styles={{ body: { padding: 24 } }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#BFFA00]">
                        <div className="text-lg">{card.icon}</div>
                      </div>

                      <div className="flex flex-col">
                        <p className="mb-1 text-sm font-medium text-gray-500">
                          {card.label}
                        </p>
                        <p className="text-2xl font-bold text-text01">{card.value}</p>
                        {card.showTrend && (
                          <TrendBadge
                            changePercent={card.changePercent}
                            vsPreviousPeriodLabel={t(
                              'marketingCampaigns.vsPreviousPeriod'
                            )}
                          />
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className="shadow-md">
                <h3 className="mb-6 text-lg font-semibold text-text01">
                  {t('marketingCampaigns.uses')}
                </h3>

                {analytics?.usagesOverTime?.length ? (
                  <UsagesChart
                    data={analytics.usagesOverTime}
                    granularity={
                      (analytics.granularity as CampaignAnalyticsGranularity) ??
                      granularity
                    }
                  />
                ) : (
                  <div className="flex h-96 items-center justify-center text-gray-500">
                    {t('table.noData')}
                  </div>
                )}
              </Card>

              {analytics && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                    <AudienceCard audience={analytics.audience} />
                    <UpliftCard uplift={analytics.uplift} />
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-4 sm:gap-6 ${
                      analytics.promocodeFunnel ? 'lg:grid-cols-2' : ''
                    }`}
                  >
                    <TopPosesCard poses={analytics.topPoses} />
                    {analytics.promocodeFunnel && (
                      <PromocodeFunnelCard funnel={analytics.promocodeFunnel} />
                    )}
                  </div>

                  <UsageHeatmap heatmap={analytics.heatmap} />
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketingCampaignStats;
