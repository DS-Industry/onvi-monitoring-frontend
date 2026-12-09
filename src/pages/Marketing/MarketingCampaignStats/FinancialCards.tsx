import React from 'react';
import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { CampaignAnalyticsResponse } from '@/services/api/marketing';
import TrendBadge from './TrendBadge';
import { formatNumber, formatPercent, formatRub, formatRubRatio } from './analyticsFormat';

interface FinancialCardsProps {
  analytics: CampaignAnalyticsResponse;
}

/** Revenue against what the campaign gave away. */
const FinancialCards: React.FC<FinancialCardsProps> = ({ analytics }) => {
  const { t } = useTranslation();
  const { financials, financialComparisons } = analytics;
  const vsPrevious = t('marketingCampaigns.vsPreviousPeriod');
  const cost = financials.discountGiven + financials.giftPointsGranted;

  const cards = [
    {
      label: t('marketingCampaigns.analytics.revenue'),
      value: formatRub(financials.revenue),
      note: `${t('marketingCampaigns.analytics.orders')}: ${formatNumber(financials.ordersCount)}`,
      trend: (
        <TrendBadge
          changePercent={financialComparisons.revenue.changePercent}
          vsPreviousPeriodLabel={vsPrevious}
        />
      ),
    },
    {
      label: t('marketingCampaigns.analytics.cost'),
      hint: t('marketingCampaigns.analytics.costHint'),
      value: formatRub(cost),
      note:
        financials.giftPointsGranted > 0
          ? `${t('marketingCampaigns.analytics.giftPoints')}: ${formatRub(financials.giftPointsGranted)}`
          : `${t('marketingCampaigns.analytics.bonusPaid')}: ${formatRub(financials.bonusPaid)}`,
      trend: (
        <TrendBadge
          invert
          changePercent={financialComparisons.discountGiven.changePercent}
          vsPreviousPeriodLabel={vsPrevious}
        />
      ),
    },
    {
      label: t('marketingCampaigns.analytics.revenuePerCost'),
      value: formatRubRatio(financials.revenuePerCostRuble),
      trend: (
        <TrendBadge
          changePercent={financialComparisons.revenuePerCostRuble.changePercent}
          vsPreviousPeriodLabel={vsPrevious}
        />
      ),
    },
    {
      label: t('marketingCampaigns.analytics.averageDiscount'),
      value: formatRub(financials.averageDiscount),
      note: `${t('marketingCampaigns.analytics.discountShare')}: ${formatPercent(financials.discountSharePercent)}`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(card => (
        <Card key={card.label} className="shadow-md" styles={{ body: { padding: 20 } }}>
          <div className="flex items-center gap-1 text-sm font-medium text-gray-500">
            <span>{card.label}</span>
            {card.hint && (
              <Tooltip title={card.hint}>
                <InfoCircleOutlined className="text-xs text-base03" />
              </Tooltip>
            )}
          </div>
          <div className="mt-1 text-2xl font-bold text-text01">{card.value}</div>
          {card.note && <div className="mt-1 text-xs text-text02">{card.note}</div>}
          {card.trend}
        </Card>
      ))}
    </div>
  );
};

export default FinancialCards;
