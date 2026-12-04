import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LoyaltyProgramInsightsResponse } from '@/services/api/marketing';
import {
  formatNumber,
  formatPercent,
  formatRub,
} from '@/pages/Marketing/MarketingCampaignStats/analyticsFormat';
import KpiCard from './KpiCard';
import LiabilityCard from './LiabilityCard';
import TiersCard from './TiersCard';
import OrganizationsTable from './OrganizationsTable';
import RetentionTable from './RetentionTable';

interface ProgramInsightsProps {
  insights: LoyaltyProgramInsightsResponse;
  /** The accruals/debits chart, shown inside the points flow section. */
  flowChart?: React.ReactNode;
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="space-y-4">
    <h2 className="m-0 text-lg font-semibold text-text01">{title}</h2>
    {children}
  </section>
);

const KPI_GRID = 'grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4';

/** Program analytics: points owed, their flow, clients, money, network. */
const ProgramInsights: React.FC<ProgramInsightsProps> = ({ insights, flowChart }) => {
  const { t } = useTranslation();
  const { liability, flow, flowComparisons, clients, clientsComparisons, economy, economyComparisons } =
    insights;
  const tr = (key: string, options?: Record<string, unknown>) =>
    t(`marketingLoyalty.insights.${key}`, options);

  return (
    <div className="space-y-8">
      <Section title={tr('points')}>
        <LiabilityCard liability={liability} />
      </Section>

      <Section title={tr('flow')}>
        <div className={KPI_GRID}>
          <KpiCard
            label={tr('accrued')}
            value={formatNumber(flow.accrued)}
            changePercent={flowComparisons.accrued.changePercent}
          />
          <KpiCard label={tr('purchasedPeriod')} value={formatNumber(flow.purchased)} />
          <KpiCard
            label={tr('spent')}
            value={formatNumber(flow.spent)}
            hint={tr('spentShareHint')}
            note={`${tr('spentShare')}: ${formatPercent(flow.spentToReceivedPercent)}`}
            changePercent={flowComparisons.spent.changePercent}
          />
          <KpiCard
            label={tr('burned')}
            value={formatNumber(flow.burned)}
            changePercent={flowComparisons.burned.changePercent}
            invertTrend
          />
        </div>
        {flowChart}
      </Section>

      <Section title={tr('clients')}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <KpiCard
              label={tr('activeCards')}
              hint={tr('activeHint')}
              value={formatNumber(clients.activeCards)}
              note={`${formatPercent(clients.activeSharePercent)} · ${tr('totalCards')}: ${formatNumber(clients.totalCards)}`}
              changePercent={clientsComparisons.activeCards.changePercent}
            />
            <KpiCard
              label={tr('newCards')}
              value={formatNumber(clients.newCards)}
              changePercent={clientsComparisons.newCards.changePercent}
            />
            <KpiCard
              label={tr('dormantCards')}
              hint={tr('dormantHint', { days: clients.dormantAfterDays })}
              value={formatNumber(clients.dormantCards)}
            />
          </div>
          {clients.tiers.length > 0 && <TiersCard tiers={clients.tiers} />}
        </div>
      </Section>

      <Section title={tr('economy')}>
        <div className={KPI_GRID}>
          <KpiCard
            label={tr('revenue')}
            value={formatRub(economy.revenue)}
            note={`${tr('orders')}: ${formatNumber(economy.orders)} · ${tr('ordersPerCard')}: ${formatNumber(economy.ordersPerActiveCard)}`}
            changePercent={economyComparisons.revenue.changePercent}
          />
          <KpiCard
            label={tr('averageCheck')}
            value={formatRub(economy.averageOrderSum)}
            changePercent={economyComparisons.averageOrderSum.changePercent}
          />
          <KpiCard
            label={tr('pointsShare')}
            hint={tr('pointsShareHint')}
            value={formatPercent(economy.pointsPaymentSharePercent)}
            note={formatNumber(economy.paidWithPoints)}
          />
          <KpiCard
            label={tr('cashbackRate')}
            value={formatPercent(economy.cashbackRatePercent)}
            note={formatNumber(economy.cashback)}
          />
        </div>
      </Section>

      <OrganizationsTable
        rows={insights.organizations.rows}
        isFullView={insights.organizations.isFullView}
      />

      <RetentionTable cohorts={insights.cohorts} />
    </div>
  );
};

export default ProgramInsights;
