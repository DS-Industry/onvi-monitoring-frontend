import React from 'react';
import { Card } from 'antd';
import { useTranslation } from 'react-i18next';
import type { CampaignPromocodeFunnel } from '@/services/api/marketing';
import { formatNumber, formatPercent } from './analyticsFormat';

interface PromocodeFunnelCardProps {
  funnel: CampaignPromocodeFunnel;
}

/** Personal codes the campaign handed out, and how many got used. */
const PromocodeFunnelCard: React.FC<PromocodeFunnelCardProps> = ({ funnel }) => {
  const { t } = useTranslation();
  const redeemedWidth = funnel.issued > 0 ? (funnel.redeemed / funnel.issued) * 100 : 0;

  const steps = [
    { label: t('marketingCampaigns.analytics.issued'), value: funnel.issued, width: 100 },
    { label: t('marketingCampaigns.analytics.redeemed'), value: funnel.redeemed, width: redeemedWidth },
  ];

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingCampaigns.analytics.funnel')}
      </h3>
      <p className="mb-0 mt-1 text-xs text-text02">
        {t('marketingCampaigns.analytics.funnelHint')}
      </p>

      <div className="mt-4 space-y-3">
        {steps.map(step => (
          <div key={step.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-text01">{step.label}</span>
              <span className="font-semibold text-text01">{formatNumber(step.value)}</span>
            </div>
            <div className="mt-1.5 h-6 rounded-md bg-borderFill">
              <div
                className="h-full rounded-md bg-primary02/80"
                style={{ width: `${Math.max(step.width, step.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-borderFill pt-4">
        <div className="text-xs text-text02">{t('marketingCampaigns.analytics.redemptionRate')}</div>
        <div className="mt-1 text-xl font-semibold text-text01">
          {formatPercent(funnel.redemptionRatePercent)}
        </div>
      </div>
    </Card>
  );
};

export default PromocodeFunnelCard;
