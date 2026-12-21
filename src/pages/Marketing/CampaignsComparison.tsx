import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Alert, Select, Spin, Table, Tag } from 'antd';
import { ColumnsType } from 'antd/es/table';
import {
  CampaignAnalyticsPeriod,
  CampaignComparisonRow,
  getMarketingCampaignsComparison,
} from '@/services/api/marketing';
import { getStatusColor } from '@/utils/tableUnits';
import {
  formatNumber,
  formatRub,
  formatRubRatio,
} from './MarketingCampaignStats/analyticsFormat';

interface CampaignsComparisonProps {
  organizationId: number;
  /** Name filter from the list toolbar, applied on the client. */
  nameFilter?: string;
}

const costOf = (row: Pick<CampaignComparisonRow, 'discountGiven' | 'giftPointsGranted'>) =>
  row.discountGiven + row.giftPointsGranted;

/** All campaigns of the organization side by side for one period. */
const CampaignsComparison: React.FC<CampaignsComparisonProps> = ({
  organizationId,
  nameFilter,
}) => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<CampaignAnalyticsPeriod>('lastMonth');

  const { data, error, isLoading } = useSWR(
    ['get-marketing-campaigns-comparison', organizationId, period],
    () => getMarketingCampaignsComparison({ organizationId, period }),
    { revalidateOnFocus: false, keepPreviousData: true, shouldRetryOnError: false }
  );

  const rows = useMemo(() => {
    const query = nameFilter?.trim().toLowerCase();
    const campaigns = data?.campaigns ?? [];
    return query
      ? campaigns.filter(row => row.name.toLowerCase().includes(query))
      : campaigns;
  }, [data, nameFilter]);

  const columns: ColumnsType<CampaignComparisonRow> = [
    {
      title: t('marketingCampaigns.analytics.campaign'),
      dataIndex: 'name',
      key: 'name',
      fixed: 'left',
      width: 220,
      render: (name: string, row) => (
        <Link
          to={`/marketing/campaign/${row.campaignId}/stats?from=campaigns`}
          className="text-primary02 hover:text-primary02_Hover"
        >
          {name}
        </Link>
      ),
    },
    {
      title: t('marketingCampaigns.analytics.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const label = t(`marketingCampaigns.statuses.${status}`);
        return (
          <Tag bordered color={getStatusColor(t, label)} className="m-0 px-2 text-sm leading-[18px]">
            {label}
          </Tag>
        );
      },
    },
    {
      title: t('marketingCampaigns.analytics.usages'),
      dataIndex: 'usages',
      key: 'usages',
      align: 'right',
      sorter: (a, b) => a.usages - b.usages,
      render: formatNumber,
    },
    {
      title: t('marketingCampaigns.analytics.participants'),
      dataIndex: 'uniqueParticipants',
      key: 'uniqueParticipants',
      align: 'right',
      sorter: (a, b) => a.uniqueParticipants - b.uniqueParticipants,
      render: formatNumber,
    },
    {
      title: t('marketingCampaigns.analytics.revenue'),
      dataIndex: 'revenue',
      key: 'revenue',
      align: 'right',
      defaultSortOrder: 'descend',
      sorter: (a, b) => a.revenue - b.revenue,
      render: formatRub,
    },
    {
      title: t('marketingCampaigns.analytics.cost'),
      key: 'cost',
      align: 'right',
      sorter: (a, b) => costOf(a) - costOf(b),
      render: (_, row) => formatRub(costOf(row)),
    },
    {
      title: t('marketingCampaigns.analytics.revenuePerCost'),
      dataIndex: 'revenuePerCostRuble',
      key: 'revenuePerCostRuble',
      align: 'right',
      sorter: (a, b) => (a.revenuePerCostRuble ?? -1) - (b.revenuePerCostRuble ?? -1),
      render: formatRubRatio,
    },
  ];

  const totals = data?.totals;

  return (
    <div className="mt-2">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 text-sm text-text02">
          {t('marketingCampaigns.analytics.comparisonHint')}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text02">{t('marketingCampaigns.analytics.period')}</span>
          <Select
            value={period}
            onChange={setPeriod}
            className="min-w-0 flex-1 sm:w-[180px] sm:flex-none"
            options={[
              { value: 'lastWeek', label: t('marketingLoyalty.lastWeek') },
              { value: 'lastMonth', label: t('marketingLoyalty.lastMonth') },
              { value: 'lastYear', label: t('marketingLoyalty.lastYear') },
            ]}
          />
        </div>
      </div>

      {error ? (
        <Alert type="error" showIcon message={t('table.noData')} />
      ) : isLoading && !data ? (
        <div className="flex h-[400px] items-center justify-center">
          <Spin />
        </div>
      ) : (
        <div className="overflow-hidden border-b border-borderFill">
          <Table
            rowKey="campaignId"
            dataSource={rows}
            columns={columns}
            loading={isLoading}
            pagination={{ pageSize: 20, showSizeChanger: false, hideOnSinglePage: true }}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: t('table.noData') }}
            summary={() =>
              totals && !nameFilter?.trim() ? (
                <Table.Summary fixed>
                  <Table.Summary.Row className="bg-background05 font-semibold">
                    <Table.Summary.Cell index={0}>
                      {t('marketingCampaigns.analytics.total')}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} />
                    <Table.Summary.Cell index={2} align="right">
                      {formatNumber(totals.usages)}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      {formatNumber(totals.uniqueParticipants)}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      {formatRub(totals.revenue)}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      {formatRub(costOf(totals))}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={6} align="right">
                      {formatRubRatio(totals.revenuePerCostRuble)}
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              ) : null
            }
          />
        </div>
      )}
    </div>
  );
};

export default CampaignsComparison;
